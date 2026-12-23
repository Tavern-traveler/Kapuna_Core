# Checkpoint Manifest / Манифест контрольной точки

[🇬🇧 English](#english) | [🇷🇺 Русский](#русский)

**Checkpoint date / Дата контрольной точки:** 2026-12-23  
**Repository / Репозиторий:** [Tavern-traveler/Kapuna_Core](https://github.com/Tavern-traveler/Kapuna_Core)  
**Target branch / Целевая ветка:** `main`  
**Last CI-verified HEAD before this documentation update / Последний HEAD, проверенный CI до этого документационного обновления:** `f5d3fc2f6bc2ab664c3d59814f8f4299a4209fe5`  
**Latest completed CI before this documentation update / Последний завершённый CI до этого документационного обновления:** [GitHub Actions Tests #491](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51258238886) — success.

## English

### 1. Current verification

- Verified branch: GitHub `main`. No branch was created or switched for this documentation work.
- Last CI-verified HEAD before this documentation update: `f5d3fc2f6bc2ab664c3d59814f8f4299a4209fe5`.
- Tests #491 completed successfully on 2026-12-23:
  - Windows / Node.js 22: **664/664 passed, 0 failed, 0 skipped**.
  - Ubuntu / Node.js 22: **664/664 passed, 0 failed, 0 skipped**.
- The original Tekken 343-case token-ID parity diagnostic passed **343/343** on both CI platforms against the pinned Mistral Common reference.
- The native compatibility-regex differential is informational and configured with `continue-on-error: true`; it does not determine the workflow conclusion.
- The CI result is a GitHub-hosted Windows/Linux result. It is not a claim that the user ran `npm test` locally in Windows PowerShell.
- The latest CI workflow: [Tests #491](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51258238886).

### 2. Runtime and code boundaries

- Stage 1 is complete for the currently implemented CLI, approval-bridge, command, logger lifecycle, and controlled MemoryStore interruption/recovery scope.
- Stage 2 remains in progress.
- MemoryStore synchronizes its temporary snapshot file before rename. This does not claim full power-loss durability: the parent directory is not synchronized after rename. WorkingMemoryStore temporary-file synchronization remains a separate open item.
- Stale or unknown MemoryStore locks remain fail-closed. Automatic deletion of such locks is not implemented.
- The logger has no rotation or explicit close API.
- Real LLM integration through the Kapuna_Core application remains deferred. The default LLM configuration is disabled.
- Multi-task planning/orchestration, streaming, embeddings, and native Anthropic/Gemini adapters remain deferred or unimplemented.
- Vision is an independent subsystem. Desktop capture is one-shot, user-initiated, and requires the explicit `desktop.capture` permission, which is not granted by default. Background capture and mouse/keyboard control are not implemented.

### 3. Tokenizer and context calibration

- Model/runtime used for the confirmed local comparison: `ministral-3:3b`, Ollama `0.32.6`, context size `num_ctx=4096`. Do not change this context size.
- The user's Tokenizer Lab comparison against the active Ollama llama.cpp runner achieved **343/343 exact token-ID matches** on the diagnostic corpus.
- Four explicit-System prompt fixtures also matched exactly against the active runner: **4/4** (29, 25, 204, 113 tokens).
- These direct user-run results are distinct from CI's 343-case Mistral Common reference comparison.
- Production prompt counting remains unresolved:
  - Short explicit-System fixtures match.
  - Long-System fixture: Karina JavaScript counter 206 vs Ollama 204 (+2).
  - Multiline-User fixture: Karina JavaScript counter 120 vs Ollama 113 (+7).
  - User-only fallback: the production counter fails closed without an explicit System message; Ollama inserts its model-level fallback and reports 563 tokens.
- The explicit-System template branch ends with a terminal LF; the no-System fallback branch does not.
- The production tokenizer has not been changed to conceal the remaining prompt-rendering/counting differences.
- Tekken asset SHA-256: `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`.
- GGUF merge-table SHA-256: `7663C1C25DB059ED473AB21D85BA53F3DF50C48747296737990F0CFABE58AE30`.
- The merge-table export contains 269,443 validated records. The exact diagnostic parity result does not establish universal parity for arbitrary prompts, tools, images, histories, model versions, or the full Kapuna_Core application path.

### 4. Prepared capabilities

- Provider-independent LLM boundary with Mock, Ollama, and OpenAI-compatible adapters.
- Native tool-call transport and response validation. Model proposals are untrusted and must pass the declared-tool allowlist, schema validation, permission checks, and explicit CLI approval before execution.
- ContextManager is connected to ordinary dialogue and the tool-request path. Runtime context exposes only bounded trusted configuration metadata.
- MemoryStore, WorkingMemoryStore, KnowledgeEngine, and KnowledgeContextBuilder remain separate components. The model does not receive unrestricted direct mutation access.
- Independent VisionService, provider registry, Ollama image-analysis adapter, and one-shot Windows desktop capture.
- Documentation includes the CLI command reference, provider guide, readiness report, roadmap, and Tokenizer Lab research records.

### 5. Data handling and publication gates

- Do not commit runtime memory stores, logs, local model weights, archives, credentials, secrets, or local provider profiles.
- Keep only safe configuration templates and documentation in the public repository. Do not commit `node_modules`, Python virtual environments, `__pycache__`, user memory stores, or local Ollama profiles.
- Preserve unique public documents already present on GitHub `main`.
- Before each publication update, inspect the current `main` HEAD and the exact target paths. Use the current blob SHA and expected branch SHA; do not overwrite concurrent changes.
- All changes must be committed directly to `main`. Do not create branches or pull requests for this workflow. Do not force-push.
- Run GitHub Actions against the exact resulting commit and record the actual result. A GitHub-hosted Windows job must not be described as a local Windows PowerShell test.

## Русский

### 1. Текущая проверка

- Проверенная ветка: GitHub `main`. Для этой документационной работы новые ветки не создавались и переключения веток не выполнялись.
- Последний HEAD, проверенный GitHub Actions до этого документационного обновления: `f5d3fc2f6bc2ab664c3d59814f8f4299a4209fe5`.
- Запуск Tests #491 завершился успешно 23 декабря 2026 года:
  - Windows / Node.js 22: **664/664 пройдено, 0 ошибок, 0 пропусков**.
  - Ubuntu / Node.js 22: **664/664 пройдено, 0 ошибок, 0 пропусков**.
- Исходная проверка совпадения token ID Tekken на 343 сценариях прошла **343/343** на обеих CI-платформах относительно закреплённой версии Mistral Common.
- Диагностика различий native compatibility-regex носит информационный характер и настроена через `continue-on-error: true`; она не определяет итоговый статус workflow.
- Результат получен на Windows/Linux runner GitHub Actions. Он не означает, что пользователь запускал `npm test` локально в Windows PowerShell.
- Последний CI: [GitHub Actions Tests #491](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51258238886).

### 2. Границы runtime и кода

- Stage 1 завершён в пределах существующих CLI, approval bridge, команд, жизненного цикла logger и контролируемого тестирования прерывания/восстановления MemoryStore.
- Stage 2 остаётся в процессе.
- MemoryStore синхронизирует временный файл снимка перед rename. Это не является гарантией полной устойчивости при потере питания: родительская директория после rename не синхронизируется. Синхронизация временного файла WorkingMemoryStore остаётся отдельной незакрытой задачей.
- Устаревшие или неизвестные блокировки MemoryStore обрабатываются по принципу fail-closed. Автоматическое удаление таких блокировок не реализовано.
- У logger нет API ротации или явного закрытия.
- Реальная LLM-интеграция через приложение Kapuna_Core по-прежнему отложена. В конфигурации по умолчанию LLM выключена.
- Планирование и оркестрация нескольких задач, streaming, embeddings и нативные адаптеры Anthropic/Gemini отложены или ещё не реализованы.
- Vision является независимой подсистемой. Захват рабочего стола выполняется однократно по инициативе пользователя и требует явного разрешения `desktop.capture`, которое по умолчанию не выдано. Фоновый захват, управление мышью и клавиатурой не реализованы.

### 3. Калибровка токенизатора и контекста

- Модель и runtime подтверждённого локального сравнения: `ministral-3:3b`, Ollama `0.32.6`, размер контекста `num_ctx=4096`. Не менять этот размер контекста.
- Сравнение Tokenizer Lab, выполненное пользователем против активного llama.cpp runner Ollama, достигло **343/343 точных совпадений token ID** на диагностическом корпусе.
- Четыре контрольных prompt-сценария с явным System также совпали с активным runner: **4/4** (29, 25, 204, 113 токенов).
- Эти прямые пользовательские проверки отличаются от CI-проверки 343 сценариев относительно Mistral Common.
- Подсчёт токенов production prompt остаётся незакрытым:
  - Короткие сценарии с явным System совпадают.
  - Сценарий с длинным System: счётчик Karina на JavaScript — 206, Ollama — 204 (+2).
  - Сценарий с многострочным User: счётчик Karina — 120, Ollama — 113 (+7).
  - Сценарий только с User: production-счётчик отказывает в обработке без явного System; Ollama подставляет системный fallback модели и сообщает 563 токена.
- Ветка шаблона с явным System заканчивается завершающим LF; ветка fallback без System такого завершающего LF не содержит.
- Production-токенизатор не менялся ради сокрытия оставшихся расхождений рендеринга и подсчёта prompt.
- SHA-256 Tekken asset: `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`.
- SHA-256 GGUF merge table: `7663C1C25DB059ED473AB21D85BA53F3DF50C48747296737990F0CFABE58AE30`.
- Экспорт merge table содержит 269 443 проверенные записи. Успешное совпадение на диагностическом корпусе не доказывает универсальную совместимость для произвольных prompt, инструментов, изображений, историй диалога, версий модели или полного пути приложения Kapuna_Core.

### 4. Подготовленные возможности

- Независимая от провайдера LLM boundary с адаптерами Mock, Ollama и OpenAI-compatible.
- Нативная передача вызовов инструментов и проверка ответов. Предложения модели считаются недоверенными и перед выполнением проходят allowlist объявленных инструментов, проверку схем, проверку разрешений и явное подтверждение через CLI.
- ContextManager подключён к обычному диалогу и пути запросов инструментов. Runtime-контекст раскрывает только ограниченные доверенные сведения о конфигурации.
- MemoryStore, WorkingMemoryStore, KnowledgeEngine и KnowledgeContextBuilder остаются отдельными компонентами. Модель не получает неограниченного прямого доступа к изменению данных.
- Независимые VisionService, реестр провайдеров, адаптер анализа изображений Ollama и однократный захват рабочего стола Windows.
- В документации присутствуют справочник CLI-команд, руководство по провайдерам, отчёт о готовности, дорожная карта и исследовательские материалы Tokenizer Lab.

### 5. Обращение с данными и условия публикации

- Не добавлять в Git рабочие хранилища памяти, runtime-журналы, локальные веса моделей, архивы, учётные данные, секреты и локальные профили провайдеров.
- В публичном репозитории должны оставаться только безопасные шаблоны конфигурации и документация. Не добавлять `node_modules`, виртуальные окружения Python, `__pycache__`, пользовательские хранилища памяти и локальные профили Ollama.
- Сохранять уникальные публичные документы, уже находящиеся в GitHub `main`.
- Перед каждой публикацией проверять актуальный HEAD ветки `main` и точные целевые файлы. Использовать текущий blob SHA и ожидаемый SHA ветки; не перезаписывать параллельные изменения.
- Все изменения фиксировать непосредственно в `main`. Не создавать ветки и pull request для этого процесса. Не использовать force-push.
- Запускать GitHub Actions для точного итогового коммита и записывать фактический результат. Windows runner GitHub Actions нельзя выдавать за локальный запуск Windows PowerShell.
