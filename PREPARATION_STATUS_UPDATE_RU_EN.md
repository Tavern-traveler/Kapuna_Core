# Preparation status update / Обновление статуса подготовки

**Date / Дата:** 2026-12-22
**Audited code/CI baseline / Проверенная база кода и CI:** `d93f648d642f3eef102dff072a4bd6fabcd5b515`; subsequent current-main commits in this audit are documentation-only.
**Status / Статус:** repository documentation has been reconciled against the verified code/CI baseline; the documentation checkpoint `fdd7535d032e4cbe8330979b15ec7b2d5d3a0dac` passed exact-head CI #366; later audit-record commits are documentation-only and have no separate exact-head run exposed; production prompt-count calibration remains open / документация сверена с проверенной базой кода и CI; документационный checkpoint `fdd7535d032e4cbe8330979b15ec7b2d5d3a0dac` прошёл точный CI #366; последующие коммиты записи аудита меняют только документацию и отдельный exact-head run для них пока не отображён; калибровка production prompt counter остаётся открытой.

## Superseding verification / Актуальная проверка (2026-12-22)

The audited code/CI baseline on main was `d93f648d642f3eef102dff072a4bd6fabcd5b515`; the documentation-only audit commits follow that baseline. GitHub Actions #330 passed the code baseline; final documentation commit `fdd7535d032e4cbe8330979b15ec7b2d5d3a0dac` also passed [Tests #366](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51085275923): 657/657 tests on Windows and 657/657 on Ubuntu, with zero failures and zero skipped tests. This supersedes the earlier local 649/649 checkpoint below; that earlier count remains historical.

The Tokenizer Lab's separate user-run direct comparison against the active Ollama 0.32.6 runner matched all 343 diagnostic cases exactly. The production prompt counter is still not fully calibrated: 29/29 and 25/25 on short explicit-System cases; 206 vs 204 for long System; 120 vs 113 for multi-line User; user-only fallback is fail-closed in production JS while Ollama reports 563.

The repository currently has three remote branches: `main`, `docs/public-readiness-refresh`, and `fix/karina-khitory-name`. The latter two have diverged from main and were not merged or deleted. Branch-protection settings and full-history secret scanning were not verified in this remote audit.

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

The official Tekken v13 asset is included and its SHA-256 is `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`. The JavaScript counter is available for preflight, but exact parity with Mistral Common and Ollama is not complete. Four controlled System-present scenarios produced Mistral Common counts `28, 24, 203, 112`; original Tekken-pattern counts matched those values; the current production JS counter returned `29, 25, 206, 120`; Ollama `prompt_eval_count` returned `29, 25, 204, 113`. A template-ending-newline explanation for Ollama's +1 is under investigation, not proven. User-only requests are especially different because the Ollama template injects a built-in `SYSTEM_PROMPT` fallback when there is no SystemMessage (Mistral Common: 13; Ollama: 563). See `Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md`; do not treat tokenizer parity as solved or change production behaviour without reproducible evidence. / Официальный Tekken v13 asset включён, его SHA-256: `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`. JavaScript-счётчик доступен для preflight, но точное совпадение с Mistral Common и Ollama ещё не достигнуто. В четырёх System-сценариях Mistral Common дала `28, 24, 203, 112`; исходный Tekken pattern совпал с этими значениями; production JS counter вернул `29, 25, 206, 120`; Ollama `prompt_eval_count` — `29, 25, 204, 113`. Гипотеза о завершающем newline шаблона как причине +1 в Ollama проверяется, но не доказана. User-only запросы отличаются особенно сильно: при отсутствии SystemMessage шаблон Ollama добавляет встроенный fallback `SYSTEM_PROMPT` (Mistral Common: 13; Ollama: 563). Подробности — в `Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md`; не считать parity решённой и не менять production-поведение без воспроизводимых доказательств.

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
