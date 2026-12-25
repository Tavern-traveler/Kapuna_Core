# Спецификация Client API v1 — локальный протокол поверхностей

[English version](../../../En/Technical/Architecture/En_CLIENT_API_PROTOCOL_SPEC.md)

## Статус и область решения

**Проектная спецификация; только документация, без реализации.** Документ развивает [ADR Client API / host boundary](./Ru_CLIENT_API_HOST_BOUNDARY_DESIGN.md) и задаёт первый прикладной контракт для Web и Electron через единый Runtime Host.

Спецификация не добавляет маршруты, сервер, транспортный код, сессии, UI, конфигурацию или тесты. Все приведённые ниже маршруты и схемы — целевой контракт, а не доступные сейчас endpoints. Реализация допускается только после отдельного согласования этапа и проверок безопасности.

## 1. Основные решения

- Версионированный префикс: `/api/v1`.
- Транспорт команд и снимков состояния: HTTP + JSON.
- Доставка изменений состояния: Server-Sent Events (SSE) по отдельному read-only event endpoint.
- Web UI и API в первой desktop/web конфигурации размещаются на одном loopback origin. Wildcard CORS не используется.
- Electron renderer не обращается к API напрямую: Electron main process использует Client API и передаёт ограниченные данные через allowlisted preload/IPC.
- Один Runtime Host обслуживает один пользовательский профиль. Все поверхности используют одну host-owned модель сессий, запросов и approval.
- В первой версии нет token-by-token streaming: текущие provider adapters не предоставляют общий streaming-контракт. UI получает состояние выполнения и финальный текст; потоковые фрагменты могут появиться только после отдельного provider/API решения.

## 2. Ресурсы и жизненный цикл

### Conversation

Conversation — временная runtime-сессия с отдельной историей сообщений и состоянием запросов. История первой версии хранится в памяти Host и не является долговременной памятью пользователя. Перезапуск Host завершает все conversations; сохранённые записи MemoryStore остаются отдельным механизмом.

Для каждой conversation используется непрозрачный случайный ID. Клиент не назначает внутренние IDs сессии и не передаёт host objects.

### Request

Каждое принятое сообщение создаёт request с уникальным request ID. Целевые состояния:
- `accepted` — Host принял запрос и готовит его к началу обработки;
- `running` — выполняется обработка;
- `awaiting_approval` — есть предложения, ожидающие решения;
- `cancelling` — отмена запрошена, завершение ещё не подтверждено;
- `completed` — получен конечный ответ;
- `cancelled` — Host подтвердил отмену;
- `timed_out` — истёк deadline;
- `failed` — запрос завершился нормализованной ошибкой.

В одной conversation одновременно допускается не более одного активного request. Второе сообщение при активном request получает конфликт состояния, а не скрытую параллельную обработку. Очередь сообщений не создаётся автоматически.

### Proposal

Proposal — недоверенное предложение модели, прошедшее host-side validation и ожидающее решения. Клиент получает только безопасную проекцию: proposal ID, отображаемое имя действия, разрешённые к показу существенные аргументы, статус и срок действия. Внутренние call IDs, permits, authorizer state, tool schemas и приватные объекты не передаются.

## 3. Целевые endpoints

| Метод и путь | Назначение | Результат |
|---|---|---|
| `GET /api/v1/health` | Минимальная проверка доступности процесса | `ok`, версия протокола, состояние readiness без секретов |
| `GET /api/v1/status` | Безопасный статус runtime | allowlisted state, uptime и безопасные capability flags |
| `POST /api/v1/conversations` | Создать временную conversation | `conversationId`, `createdAt`, `state` |
| `GET /api/v1/conversations/{id}` | Получить метаданные conversation | состояние и временные метки |
| `GET /api/v1/conversations/{id}/messages` | Получить ограниченную историю текущей conversation | упорядоченные user/assistant messages |
| `POST /api/v1/conversations/{id}/messages` | Передать пользовательский текст | `202 Accepted`, `requestId`, начальное состояние |
| `GET /api/v1/requests/{id}` | Получить снимок request | состояние и доступный финальный результат/ошибка |
| `POST /api/v1/requests/{id}/cancel` | Запросить отмену активного request | подтверждение принятия запроса на отмену |
| `GET /api/v1/conversations/{id}/proposals` | Просмотреть pending proposals | безопасные проекции предложений |
| `POST /api/v1/proposals/{id}/decision` | Передать явное решение по одному proposal | результат обработки решения через host gate |
| `GET /api/v1/events?conversationId={id}` | Получать события жизненного цикла | SSE event stream |

`POST /messages` принимает JSON вида `{"text":"..."}`. Пустой текст, неизвестные поля, некорректная кодировка и превышение настроенных лимитов отклоняются до вызова runtime.

Решение по proposal принимает только `{"decision":"approve"}` или `{"decision":"reject"}`. Дополнительные поля, включая actor, permission, action name, arguments и execution result, запрещены.

`POST /requests/{id}/cancel` не означает, что запрос уже отменён. Клиент получает отдельное терминальное состояние через request snapshot или событие. Если request уже завершён, API возвращает его фактическое состояние и не меняет результат задним числом.

## 4. События SSE

Первоначальный event contract:
- `request.accepted`;
- `request.started`;
- `request.awaiting_approval`;
- `proposal.created`;
- `proposal.resolved`;
- `request.completed`;
- `request.cancelled`;
- `request.timed_out`;
- `request.failed`;
- `runtime.status_changed`.

Каждое событие содержит `eventId`, `type`, `occurredAt`, необязательные `conversationId` и `requestId`, а также минимальный type-specific payload. События не содержат system prompt, скрытый context, chain-of-thought, provider credentials, внутренние объекты или чувствительные аргументы.

SSE используется для статусов и готовых результатов, а не для токенов. Клиент может восстановить актуальное состояние через GET endpoints после reconnect. Гарантия replay через перезапуск Host не предоставляется; in-memory event history ограничивается реализационным лимитом.

## 5. Единая модель диалога и tool proposals

До реализации нужен host-owned Conversation Service, который координирует:
- независимую временную историю каждой conversation;
- текстовый запрос к LLM;
- ограниченный tool-request flow;
- связь request с pending proposals;
- продолжение диалога после approve/reject;
- отмену и timeout;
- формирование безопасных событий и проекций.

Текущие `LLMConversationSession` и `LLMToolRequestOrchestrator` существуют как отдельные компоненты с разными моделями истории. Текущая композиция создаёт один экземпляр `LLMConversationSession`, а orchestrator начинает tool-request turn с собственного набора сообщений. Это не готовый multi-client conversation service. Нельзя подключать Web/Electron напрямую к этим объектам или считать, что их текущая история уже объединена.

Conversation Service должен использовать существующий approval gate. Явное решение клиента передаётся по точному proposal ID через host-owned facade; только gate повторно проверяет срок, статус, схему, permission и допустимость исполнения. Client API не исполняет actions самостоятельно.

## 6. Отмена и конкурирующие операции

Отмена адресуется request ID и принадлежит Host. Повторный cancel должен быть безопасным и идемпотентным. Решение о proposal, поступившее после истечения или разрешения proposal, не может повторно исполнить действие. Одновременные approve/reject для одного ID должны приводить максимум к одному принятому решению через существующий gate.

Отмена не является откатом уже завершённого действия. API обязан различать `cancelling`, `cancelled` и `completed`; отсутствие терминального подтверждения не трактуется как успех отмены. Гарантии прекращения вычислений или побочных эффектов конкретного provider/action определяются их собственными контрактами и тестами.

## 7. Формат ответов и ошибок

Успешный синхронный ответ использует envelope `{"ok":true,"data":{...}}`. Ошибка использует `{"ok":false,"error":{"code":"...","message":"...","retryable":false}}`. Асинхронное принятие request возвращает HTTP 202 и request ID.

Коды ошибок должны быть стабильными и машинно-читаемыми: например, `INVALID_INPUT`, `NOT_FOUND`, `CONFLICT`, `PROPOSAL_EXPIRED`, `PROPOSAL_ALREADY_RESOLVED`, `RATE_LIMITED`, `HOST_STOPPING`, `REQUEST_CANCELLED`, `REQUEST_TIMEOUT`, `INTERNAL_ERROR`. Внешний ответ не раскрывает stack trace, абсолютные пути, внутренние аргументы, тела provider errors или секреты.

Повторяемые POST-операции используют `Idempotency-Key`. Для отправки сообщения повтор ключа возвращает исходный request, а не создаёт вторую генерацию. Для approve/reject повтор ключа возвращает исходный результат и не повторяет исполнение.

## 8. Безопасность и ограничения

- Только loopback; запрет LAN/WAN и внешнего bind.
- Web UI и API используют один origin; wildcard CORS запрещён.
- Проверяются Host и Origin; запросы, не соответствующие локальному UI origin, отклоняются.
- До реализации определяются CSRF и session bootstrap. Секреты сессии нельзя помещать в URL, query string, fragment или localStorage.
- Loopback и session token не являются OS-level authentication и не доказывают личность локального процесса.
- Все body, headers, IDs, строки, история, число предложений и частота запросов имеют конечные лимиты. Конкретные значения должны быть выбраны и проверены до реализации, а не подразумеваться этим ADR.
- Не логируются cookies, session/CSRF tokens, Authorization headers, secrets, provider credentials и чувствительные значения arguments.
- Клиент не может выбирать provider, менять конфигурацию, выдавать permissions, вызывать action или читать/писать persistent memory напрямую.

## 9. Совместимость и границы первой версии

Первая версия предназначена для локального текстового диалога и review/approve/reject tool proposals. Она не включает:
- долговременное хранение conversation transcripts;
- синхронизацию истории между разными устройствами;
- remote/multi-user доступ;
- загрузку файлов и изображений;
- Vision capture и управление рабочим столом;
- STT/TTS, microphone capture, voice UI или voice approval;
- streaming token deltas;
- произвольные действия и прямые API для MemoryStore/ActionRegistry.

Будущие возможности добавляются через новую версию или совместимое расширение контракта, а не через скрытое изменение семантики v1.

## 10. Условия перехода к реализации

До реализации должны быть готовы:
1. Runtime Host lifecycle ADR и решение о безопасном discovery/bootstrap.
2. Conversation Service/session registry и правила нескольких клиентов.
3. Проверка browser origin/CSRF/session threat model.
4. Численные лимиты, rate limits и shutdown deadline.
5. Набор contract tests для request lifecycle, cancellation, proposals, idempotency, reconnect и fail-closed ошибок.
6. Security review и подтверждение, что ни одна поверхность не получает прямого доступа к runtime internals.

## Явно не реализовано

Все перечисленные endpoints, SSE, Conversation Service, session registry, host adapter и UI contract остаются проектом. Текущие CLI-команды продолжают работать через существующую композицию и не мигрировали на Client API.
