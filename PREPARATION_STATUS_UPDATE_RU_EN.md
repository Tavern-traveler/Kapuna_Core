# Preparation status update / Обновление статуса подготовки

**Date / Дата:** 2026-12-22
**Current main branch / Текущая ветка main:** [main](https://github.com/Tavern-traveler/Kapuna_Core/tree/main); verified code/test commit / проверенный коммит кода и тестов: `48cec0783b1769e3581d14b4b9b8a80135c44cd1`.
**Status / Статус:** Stage 1 is complete for the current implementation scope. GitHub Actions [Tests #438](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51130570699) passed 660/660 on Windows and Ubuntu, 0 failures, 0 skips. Production prompt-count calibration remains open; real LLM activation remains deferred. / Этап 1 завершён в рамках текущего объёма реализации. GitHub Actions [Tests #438](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51130570699) прошёл: 660/660 на Windows и Ubuntu, 0 ошибок и 0 пропусков. Калибровка production prompt counter остаётся открытой; реальная LLM-интеграция отложена.

## Superseding verification / Актуальная проверка (2026-12-22)

The verified runtime/source/test baseline is `ff718147f4c3ed909dc1562c19133a7e0d12c94c`. GitHub Actions [Tests #421](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51108178925) passed for that exact commit: 657/657 tests on Windows and 657/657 on Ubuntu, with zero failures and zero skipped tests. PR #13 has been merged into main; this documentation reconciliation is no longer in review. Earlier #330, #366, and #390 results remain historical checkpoints.

The Tokenizer Lab's separate user-run direct comparison against the active Ollama 0.32.6 runner matched all 343 diagnostic cases exactly. The production prompt counter is still not fully calibrated: 29/29 and 25/25 on short explicit-System cases; 206 vs 204 for long System; 120 vs 113 for multi-line User; user-only fallback is fail-closed in production JS while Ollama reports 563.

The remote repository currently has four branches: `main`, `docs/public-readiness-refresh`, `docs/stage1-documentation-reconciliation`, and `fix/karina-khitory-name`. PR #13 merged the documentation branch into main; that remote branch remains present. The other non-main branches were not merged or deleted. The GitHub Branch API reports main as protected, but detailed rules could not be read with the available integration permissions. Full-history secret scanning was not performed in this review.

This update supersedes earlier status notes that describe the project as mock-only, text-only, or report older test totals as current. Historical totals remain historical and are not evidence for the current snapshot. / Это обновление заменяет более ранние статусы, где проект описан как mock-only или text-only либо старые количества тестов представлены как актуальные. Исторические результаты остаются историческими и не подтверждают текущий снимок.

## Model-agnostic architecture / Архитектура без привязки к модели

Kapuna_Core uses a provider-independent `LLMClient`; adapters translate the normalized chat contract to provider protocols. Model and provider selection remain trusted host configuration. / Kapuna_Core использует независимый от провайдера `LLMClient`; адаптеры преобразуют общий контракт чата в протоколы провайдеров. Выбор модели и провайдера остаётся доверенной конфигурацией host.

Prepared adapters / Подготовленные адаптеры:
- `mock`: deterministic local tests, no network. / Детерминированные локальные тесты без сети.
- `ollama`: `/api/chat`, compatible locally installed text models selected by exact local tag; numeric loopback HTTP only. / Совместимые локально установленные текстовые модели через `/api/chat` по точному тегу; только numeric loopback HTTP.
- `openai-compatible`: `/v1/chat/completions`, compatible local servers and HTTPS endpoints; remote HTTP rejected; API key values are read from a configured environment variable. / Совместимые локальные серверы и HTTPS endpoints; удалённый HTTP отклоняется; значение API-ключа читается из заданной переменной окружения.

Native Anthropic/Gemini protocols require dedicated adapters. Streaming and embeddings are not implemented. / Для нативных протоколов Anthropic/Gemini нужны отдельные адаптеры. Streaming и embeddings не реализованы.

## Security and activation boundary / Безопасность и граница включения

- Standard `config/llm.json` keeps global `enabled: false`; real providers are not enabled by default. / Стандартная `config/llm.json` сохраняет глобальное `enabled: false`; реальные провайдеры по умолчанию выключены.
- Adapter construction and registration make no network request. / Создание и регистрация адаптеров не отправляют сетевых запросов.
- Ollama accepts numeric loopback HTTP hosts (`127.0.0.1` and `::1`); `localhost` is rejected. / Ollama принимает numeric loopback HTTP (`127.0.0.1` и `::1`); `localhost` отклоняется.
- OpenAI-compatible accepts loopback HTTP or HTTPS. API secrets are not stored as JSON values; configuration names an environment variable. / OpenAI-compatible принимает loopback HTTP или HTTPS. Секреты не хранятся в JSON; конфигурация задаёт имя переменной окружения.
- Native tool calls are transported by Ollama and OpenAI-compatible adapters where supported by the model/server. Calls remain untrusted proposals and require allowlist/schema/permission checks plus explicit one-time CLI approval. / Адаптеры Ollama и OpenAI-compatible передают native tool calls при поддержке моделью/сервером. Вызовы остаются недоверенными предложениями и требуют allowlist/schema/permission checks и отдельного одноразового CLI-подтверждения.
- No real LLM has been connected or invoked through the Kapuna_Core application in this checkpoint. / Реальная LLM через приложение Kapuna_Core в этой контрольной точке не подключалась и не запускалась.

## Context and Vision / Контекст и зрение

- `ContextManager` is connected to ordinary dialogue and the tool-request path. It applies bounded context handling; the active runtime context window is not inferred from a model-card maximum. / `ContextManager` подключён к обычному диалогу и пути tool requests. Он управляет ограниченным контекстом; активное runtime-окно не выводится из максимума в карточке модели.
- `providers.ollama.contextWindowTokens` remains optional and unset by default. Ollama `num_ctx` was not changed. / `providers.ollama.contextWindowTokens` остаётся необязательным и по умолчанию не задан. `num_ctx` Ollama не менялся.
- A separate Vision subsystem includes `VisionService`, provider registry, Ollama image adapter, and permission-gated one-shot Windows desktop capture. Visual output is untrusted ephemeral context; screenshots are temporary. Live Windows capture and live Vision inference still require direct verification. / Отдельная Vision-подсистема включает `VisionService`, реестр провайдеров, Ollama image adapter и одноразовый захват рабочего стола Windows с проверкой разрешения. Визуальный результат — недоверенный временный контекст; снимки временные. Реальный Windows capture и live Vision inference ещё требуют прямой проверки.

## Tokenizer calibration / Калибровка токенизатора

The official Tekken v13 asset is included and its SHA-256 is `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`. The separate Tokenizer Lab implementation passed 343/343 exact token-ID comparisons against the active Ollama 0.32.6 runner on the tested corpus. The terminal LF in the explicit-System template branch is confirmed; the no-System fallback branch has no terminal LF. This explains the +1 delta in the four controlled explicit-System comparisons, but production prompt counting still differs by +2 for long System and +7 for multi-line User. User-only requests remain intentionally fail-closed in production JS while Ollama inserts its built-in SYSTEM_PROMPT fallback (563 tokens). The lab parity result does not certify universal prompt/template parity or production counter correctness. See Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md; do not change production behaviour until the remaining deltas are localized. / Официальный Tekken v13 asset включён, его SHA-256: `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`. Отдельная реализация Tokenizer Lab прошла 343/343 точных сравнений token ID против активного Ollama 0.32.6 runner на проверенном корпусе. Terminal LF в ветке шаблона с явным System подтверждён; ветка fallback без System не содержит terminal LF. Это объясняет +1 в четырёх контролируемых explicit-System сравнениях, но production prompt counter всё ещё расходится на +2 для длинного System и +7 для многострочного User. User-only запросы намеренно отклоняются production JS, тогда как Ollama добавляет встроенный SYSTEM_PROMPT fallback (563 токена). Результат лабораторной parity не доказывает универсальное совпадение prompt/template и не сертифицирует production counter. Подробности — в Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md; не менять production-поведение до локализации оставшихся расхождений.

## Historical local verification / Историческая локальная проверка (2026-12-21)

- **649/649 tests passed** under Node.js 22.16.0 in the Linux environment. / **649/649 тестов пройдено** под Node.js 22.16.0 в Linux-среде.
- The user independently ran **649/649** in Windows PowerShell from the publication copy `Kapuna_Core_GitPublish`. / Пользователь независимо запустил **649/649** в Windows PowerShell из публикационной копии `Kapuna_Core_GitPublish`.
- All 47 transferred code/test/tokenizer files matched source SHA-256 hashes in the publication copy. / SHA-256 всех 47 перенесённых файлов кода, тестов и tokenizer assets совпали с исходными.
- `git diff --check` reported no whitespace errors. LF/CRLF notices are line-ending conversion warnings, not hash mismatches. / `git diff --check` не обнаружил ошибок whitespace. Предупреждения LF/CRLF относятся к преобразованию окончаний строк, а не к несовпадению хешей.
- Fresh GitHub Actions for the current snapshot have not run. Historical CI evidence for commit `469027f` (569/569 on Ubuntu and Windows) must not be presented as current CI. / Свежий GitHub Actions для текущего снимка ещё не запускался. Исторический CI для коммита `469027f` (569/569 на Ubuntu и Windows) нельзя выдавать за текущий CI.

## Deferred / Отложено

The multi-task planner, multi-agent orchestration, real LLM activation, live application-adapter tests, broader model benchmarking, native Anthropic/Gemini adapters, streaming, embeddings, automatic retries, and any automatic execution of model tool calls remain deferred or unimplemented. / Планировщик составных задач, мультиагентная оркестрация, включение реальной LLM, live-тесты адаптера приложения, расширенное сравнение моделей, нативные Anthropic/Gemini adapters, streaming, embeddings, автоматические повторы и автоматическое выполнение вызовов модели остаются отложенными или нереализованными.

## Children, older adults, and accessibility / Дети, пожилые люди и доступность

The project is experimental and not designed or evaluated for independent child use; no child mode exists. Any future child-facing mode requires age-appropriate design, guardian/teacher safeguards, data minimisation, and a dedicated safety/privacy review. Older adults and veterans are intended audiences for future accessible interaction, but no dedicated mode has been implemented or user-tested. The assistant is not a substitute for medical, legal, financial, emergency, or other professional services. / Проект экспериментальный, не разработан и не проверен для самостоятельного использования детьми; детского режима нет. Любой будущий режим для детей потребует возрастного проектирования, safeguards для родителей/педагогов, минимизации данных и отдельного аудита безопасности/конфиденциальности. Пожилые люди и ветераны входят в предполагаемую аудиторию будущих доступных сценариев, но отдельный режим не реализован и не проверен с пользователями. Помощник не заменяет медицинские, юридические, финансовые, экстренные и другие профессиональные службы.


## Stage 1 closure / Закрытие Stage 1 (2026-12-22)

The logger now flushes as part of Application.stop(); deterministic tests cover pending writes, flush waiting, and flush-error propagation. A controlled child-process interruption test exercises the persistence boundary before rename, confirms the old snapshot remains valid, verifies the terminated lock owner, performs owner-verified cleanup, and confirms MemoryStore can reopen and accept a subsequent write without leftover temporary or lock files.

GitHub Actions #438 passed 660/660 on Windows and Ubuntu. Stale/unknown MemoryStore locks remain fail-closed and are not automatically deleted. Logger rotation/close APIs remain unimplemented.

Журнал теперь сбрасывает очередь в рамках Application.stop(); детерминированные тесты проверяют ожидающие записи, ожидание flush и передачу ошибок flush. Контролируемый тест аварийно завершает дочерний процесс до rename, подтверждает сохранность прежнего снимка, проверяет владельца оставшейся блокировки, выполняет безопасную очистку и убеждается, что MemoryStore снова открывается и принимает запись без оставшихся временных файлов и lock-файла.

GitHub Actions #438 прошёл: 660/660 на Windows и Ubuntu. Устаревшие/неизвестные блокировки MemoryStore остаются fail-closed и автоматически не удаляются. API ротации/закрытия logger не реализованы.
