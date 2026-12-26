(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const ui = {
    connection: byId('connection-status'), detail: byId('detail-status'),
    form: byId('message-form'), input: byId('message-input'), send: byId('send-button'),
    counter: byId('message-counter'), messages: byId('messages'), proposals: byId('proposals'),
    refresh: byId('refresh-proposals'), refreshStatus: byId('refresh-status'),
    lifetimes: byId('lifetimes'), close: byId('close-session'), retry: byId('retry-connection')
  };
  let sessionId = null, sessionToken = null, csrfToken = null, busy = false, connecting = false;
  const proposalButtons = new Set();
  const MAX_TEXT_BYTES = 16384;
  function setConnection(value, state) {
    ui.connection.textContent = value;
    ui.connection.dataset.state = state || '';
  }
  function appendMessage(kind, text) {
    const item = document.createElement('li');
    item.className = kind;
    item.textContent = text;
    ui.messages.append(item);
    if (typeof item.scrollIntoView === 'function') item.scrollIntoView({ block: 'nearest' });
  }
  function formatTime(value) {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
  }
  function textBytes(value) { return new TextEncoder().encode(value).length; }
  function updateComposer() {
    const bytes = textBytes(ui.input.value);
    ui.counter.textContent = bytes + ' / ' + MAX_TEXT_BYTES + ' байт UTF-8';
    ui.counter.dataset.state = bytes > MAX_TEXT_BYTES ? 'error' : '';
    ui.send.disabled = !sessionId || busy || !ui.input.value.trim() || bytes > MAX_TEXT_BYTES;
  }
  function setControls(enabled) {
    ui.input.disabled = !enabled || busy;
    ui.refresh.disabled = !enabled || busy;
    ui.refreshStatus.disabled = !enabled || busy;
    ui.close.disabled = !enabled || busy;
    for (const button of proposalButtons) button.disabled = !enabled || busy;
    updateComposer();
  }
  async function request(path, options = {}) {
    const headers = new Headers();
    if (sessionToken) headers.set('Authorization', 'Bearer ' + sessionToken);
    if (options.json !== undefined) headers.set('Content-Type', 'application/json');
    if (options.mutating && csrfToken) headers.set('X-CSRF-Token', csrfToken);
    const response = await fetch(path, {
      method: options.method || 'GET', headers,
      body: options.json === undefined ? undefined : JSON.stringify(options.json),
      mode: 'same-origin', credentials: 'omit', cache: 'no-store', redirect: 'error'
    });
    let payload;
    try { payload = await response.json(); }
    catch { throw Object.assign(new Error('INVALID_RESPONSE'), { status: response.status, code: 'INVALID_RESPONSE' }); }
    if (!response.ok || !payload || payload.ok !== true) {
      const code = payload && payload.error && payload.error.code ? payload.error.code : 'HTTP_' + response.status;
      throw Object.assign(new Error(code), {
        status: response.status, code,
        retryAfter: response.headers.get('Retry-After')
      });
    }
    return payload.data;
  }
  function invalidateSession(message) {
    sessionId = null; sessionToken = null; csrfToken = null;
    setControls(false);
    setConnection('Сессия завершена', 'error');
    ui.detail.textContent = message;
    ui.retry.hidden = false;
  }
  function showError(error) {
    const code = error && error.code ? String(error.code).replace(/[^A-Z0-9_]/g, '').slice(0, 64) : 'NETWORK_ERROR';
    if (error && error.status === 401) {
      invalidateSession('Сессия истекла или закрыта. Создайте новую сессию.');
      return;
    }
    if (code === 'LLM_DISABLED') {
      ui.detail.textContent = 'LLM отключена в конфигурации. Запрос к провайдеру не выполнялся.';
      appendMessage('system-message', 'LLM_DISABLED: реальная языковая модель не вызывалась.');
      return;
    }
    if (error && error.status === 403) {
      ui.detail.textContent = 'Запрос отклонён проверкой локальной browser boundary (Origin/CSRF).';
      return;
    }
    if (error && error.status === 409) {
      ui.detail.textContent = 'Состояние изменилось на Host. Обновляю доступные снимки.';
      void refreshAll();
      return;
    }
    if (error && error.status === 429) {
      ui.detail.textContent = error.retryAfter
        ? 'Достигнут локальный лимит. Повторите вручную через ' + error.retryAfter + ' сек.'
        : 'Достигнут локальный лимит запросов. Подождите и повторите действие вручную.';
      return;
    }
    if (error && error.status === 503) {
      ui.detail.textContent = 'Локальный Host временно не может выполнить запрос (' + code + '). Ничего не отправлялось повторно.';
      return;
    }
    ui.detail.textContent = 'Ошибка: ' + code + '. Действие не повторялось автоматически.';
  }
  async function refreshStatus() {
    if (!sessionId || !sessionToken) return;
    const data = await request('/session/' + encodeURIComponent(sessionId) + '/status');
    const s = data.session, c = data.conversation;
    ui.lifetimes.replaceChildren();
    const rows = [
      ['Сессия создана', formatTime(s.created)], ['Сессия: idle до', formatTime(s.idleExpiresAt)],
      ['Сессия: absolute до', formatTime(s.absoluteExpiresAt)], ['Разговор создан', formatTime(c.created)],
      ['Разговор: idle до', formatTime(c.idleExpiresAt)], ['Разговор: absolute до', formatTime(c.absoluteExpiresAt)]
    ];
    for (const row of rows) {
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = row[0]; dd.textContent = row[1]; ui.lifetimes.append(dt, dd);
    }
  }
  function renderProposals(items) {
    proposalButtons.clear();
    ui.proposals.replaceChildren();
    if (!items.length) {
      const empty = document.createElement('p');
      empty.className = 'muted'; empty.textContent = 'Ожидающих предложений нет.';
      ui.proposals.append(empty); return;
    }
    for (const proposal of items) {
      const card = document.createElement('article'); card.className = 'proposal-card';
      const title = document.createElement('h3'); title.textContent = proposal.action || 'Действие';
      const meta = document.createElement('p'); meta.className = 'muted';
      meta.textContent = 'Разрешение: ' + (proposal.permission || 'не указано') + ' · Истекает: ' + formatTime(proposal.expiresAt);
      const args = document.createElement('pre'); args.textContent = JSON.stringify(proposal.arguments || {}, null, 2);
      const actions = document.createElement('div'); actions.className = 'proposal-actions';
      const approve = document.createElement('button'); approve.type = 'button'; approve.textContent = 'Подтвердить';
      approve.addEventListener('click', () => decide(proposal.proposalId, 'approve'));
      const reject = document.createElement('button'); reject.type = 'button'; reject.className = 'secondary'; reject.textContent = 'Отклонить';
      reject.addEventListener('click', () => decide(proposal.proposalId, 'reject'));
      proposalButtons.add(approve); proposalButtons.add(reject);
      approve.disabled = busy; reject.disabled = busy;
      actions.append(approve, reject); card.append(title, meta, args, actions); ui.proposals.append(card);
    }
  }
  async function refreshProposals() {
    if (!sessionId || !sessionToken) return;
    renderProposals(await request('/session/' + encodeURIComponent(sessionId) + '/proposals'));
  }
  async function refreshAll() {
    try {
      await Promise.all([refreshStatus(), refreshProposals()]);
      ui.detail.textContent = 'Состояние обновлено.';
    } catch (error) { showError(error); }
  }
  async function decide(proposalId, decision) {
    if (busy || !sessionId) return;
    busy = true; setControls(true);
    ui.detail.textContent = decision === 'approve' ? 'Передаётся подтверждение…' : 'Передаётся отклонение…';
    try {
      await request('/session/' + encodeURIComponent(sessionId) + '/proposals/' + encodeURIComponent(proposalId) + '/' + decision, {
        method: 'POST', json: {}, mutating: true
      });
      appendMessage('system-message', decision === 'approve' ? 'Предложение подтверждено Host.' : 'Предложение отклонено Host.');
      await refreshAll();
    } catch (error) { showError(error); }
    finally { busy = false; setControls(Boolean(sessionId)); }
  }
  ui.input.addEventListener('input', updateComposer);
  ui.form.addEventListener('submit', async event => {
    event.preventDefault();
    const text = ui.input.value.trim();
    if (!text || textBytes(text) > MAX_TEXT_BYTES || busy || !sessionId) return;
    busy = true; setControls(true); ui.detail.textContent = 'Отправка сообщения…';
    try {
      const data = await request('/session/' + encodeURIComponent(sessionId) + '/message', {
        method: 'POST', json: { text }, mutating: true
      });
      appendMessage('user-message', text);
      if (typeof data.content === 'string' && data.content) appendMessage('assistant-message', data.content);
      if (data.awaitingApproval) appendMessage('system-message', 'Host ожидает решения по предложению. Проверьте список ниже.');
      ui.input.value = '';
      await refreshAll();
      ui.input.focus();
    } catch (error) { showError(error); }
    finally { busy = false; setControls(Boolean(sessionId)); }
  });
  ui.refresh.addEventListener('click', () => { void refreshProposals().catch(showError); });
  ui.refreshStatus.addEventListener('click', () => { void refreshAll(); });
  ui.close.addEventListener('click', async () => {
    if (!sessionId || busy || !window.confirm('Закрыть текущую локальную сессию?')) return;
    busy = true; setControls(true);
    try {
      await request('/session/' + encodeURIComponent(sessionId) + '/close', { method: 'POST', json: {}, mutating: true });
      invalidateSession('Сессия закрыта на Host. Для новой сессии подключитесь повторно.');
    } catch (error) { showError(error); }
    finally { busy = false; setControls(Boolean(sessionId)); }
  });
  async function bootstrap() {
    if (connecting) return;
    if (window.location.protocol !== 'http:' || window.location.hostname !== '127.0.0.1') {
      setConnection('Неверный адрес', 'error');
      ui.detail.textContent = 'Откройте интерфейс по loopback-адресу http://127.0.0.1:3210/.';
      ui.retry.hidden = true;
      return;
    }
    connecting = true; ui.retry.disabled = true;
    setConnection('Подключение…', 'pending');
    ui.detail.textContent = 'Создаётся временная сессия локального Host.';
    try {
      const data = await request('/session/bootstrap', { method: 'POST', json: {} });
      sessionId = data.sessionId; sessionToken = data.sessionToken; csrfToken = data.csrfToken || null;
      if (!sessionId || !sessionToken || !csrfToken) throw Object.assign(new Error('BOOTSTRAP_INCOMPLETE'), { code: 'BOOTSTRAP_INCOMPLETE' });
      ui.retry.hidden = true;
      setConnection('Подключено к локальному Host', 'ready');
      setControls(true);
      ui.detail.textContent = 'Создана новая временная сессия. История не восстанавливается после перезапуска Host.';
      await refreshAll();
      updateComposer();
    } catch (error) {
      setConnection('Нет подключения', 'error');
      ui.detail.textContent = 'Не удалось подключиться к локальному Host.';
      ui.retry.hidden = false;
      showError(error);
    } finally { connecting = false; ui.retry.disabled = false; }
  }
  ui.retry.addEventListener('click', () => { void bootstrap(); });
  ui.retry.hidden = true;
  setControls(false);
  updateComposer();
  void bootstrap();
})();