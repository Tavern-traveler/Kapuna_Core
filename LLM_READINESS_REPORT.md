# Отчёт о готовности Kapuna_Core к подключению LLM

**Текущая контрольная точка / 2026-12-22:** текущая ветка [main](https://github.com/Tavern-traveler/Kapuna_Core/tree/main); проверенная база runtime/исходников/тестов — `ff718147f4c3ed909dc1562c19133a7e0d12c94c`, GitHub Actions [Tests #421](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51108178925) успешно завершился (657/657 на Ubuntu и Windows, 0 ошибок и пропусков). Последующие коммиты этой сверки меняют только документацию. Лабораторная token-ID parity подтверждена на корпусе 343 случаев против активного Ollama 0.32.6 runner. Production prompt counter совпадает на двух коротких сценариях, но расходится на +2 (длинный System) и +7 (многострочный User); fallback без явного System намеренно отклоняется. Production-токенизатор не изменён, реальная LLM-интеграция отложена.


[🇷🇺 Русский](LLM_READINESS_REPORT.md) | [🇬🇧 English](LLM_READINESS_REPORT.en.md)


Дата контрольной проверки: 2026-12-22
Статус: **Нативная передача tool calls и цикл подтверждения с последующим ходом модели реализованы; live-проверка реальной модели через адаптер приложения и интерактивная Windows Vision-проверка остаются. Автоматизированный Windows CI пройден.**

## Проверенная среда

- Node.js: 22.16.0
- npm: 10.9.2
- На предыдущем интеграционном checkpoint пользовательский Windows-запуск прошёл **569/569**, 0 ошибок, 0 пропусков (PowerShell, Node.js test runner). `npm ci` завершился успешно; npm установил 2 пакета из lock-файла. Независимый прогон того же подготовленного архива в Linux-среде также завершился **569/569**. Свежий GitHub Actions для этого контрольного состояния ещё не запускался.
- Это число тестов, а не процент покрытия кода.
- Исходные ZIP и пользовательские файлы памяти не изменялись.

## Реализовано

- Provider-independent контракт запроса/ответа.
- Приватный реестр провайдеров и декларация capabilities.
- Локальный mock adapter; он не вызывает внешние сервисы.
- Строгая проверка конфигурации, запросов и ответов.
- Ограничения размера входа/выхода, timeout и AbortSignal cancellation.
- Нормализация категорий ошибок.
- Tool calls возвращаются только как недоверенные предложения; LLMClient их не исполняет.
- `LLMToolProposalValidator` проверяет предложения по allowlist запроса и схемам ActionRegistry.
- `LLMToolApprovalGate` реализует короткоживущие pending proposals, явное подтверждение доверенным host-кодом, синхронный audit до исполнения, одноразовое выполнение, expiry, replay protection и повторную проверку разрешения через ActionRegistry.
- LLM выключена по умолчанию. Mock, Ollama и OpenAI-compatible адаптеры зарегистрированы, но сетевые провайдеры выключены в стандартной конфигурации и не имеют выбранных моделей.
- В конфигурации запрещены специальные имена провайдеров `__proto__`, `prototype` и `constructor`.
- `runtime-context.js` передаёт в модель доверенные provider/model-tag метаданные, не раскрывает секреты и запрещает выводить разработчика или архитектуру из имени адаптера.
- Реализована `LLMConversationSession` для первого text-only диалога: только оперативная история, фиксированная системная инструкция, ограничение размера истории, последовательная отправка, отсутствие объявленных инструментов и отказ от tool-call ответов.
- CLI-команда `диалог <сообщение>` использует только эту безопасную сессию; `диалог очистить` сбрасывает историю. При `enabled: false` команда не вызывает провайдер и сообщает об отключении.
- Первый интеграционный диалог успешно пройден через локальный mock provider; реальная модель и сеть не использовались.
- Добавлен `MemoryRecallEngine`: read-only lexical recall по подтверждённым и неподтверждённым записям; rejected записи исключены, совпадения объясняются, embeddings и сеть не используются.
- Добавлен отдельный `WorkingMemoryStore` для краткосрочных задач, обещаний, напоминаний и контекста: сроки истечения, статусы, hash-chain history, before/after, межпроцессная защита. Модель не может напрямую создавать/изменять/закрывать такие записи; чтение доступно через read-only `working-memory.list`. End-to-end тест подтверждает, что модельный вызов только создаёт предложение, до `подтвердить ID` память не читается, а повторное подтверждение не выполняет действие второй раз.
- Добавлено действие `memory.recall` с разрешением `memory.read`.
- Добавлен `LLMToolRequestOrchestrator`: фиксированный allowlist чтения и узких предложений добавления (`memory.add`, `working-memory.add`) строится из ActionRegistry; один и тот же неизменяемый список объявлений используется в запросе и проверке ответа. Вызывающий код не может передать свои tools или заменить системную инструкцию.
- CLI-команда `инструменты <сообщение>` ставит вызовы модели в Gate как предложения. Gate остаётся закрытым; выполнение доступно только через одноразовое подтверждение CLI. Write/delete действия модели не объявляются.
- Добавлен отдельный `config/llm.mock.json` и `npm run start:mock` для ручного локального тестирования только Mock. Обычный `npm start` по-прежнему использует `enabled: false`.
- Проверен полный запуск CLI через `npm run start:mock`: ядро, хранилище, разрешения, командная строка и Mock-запрос прошли. Во время проверки обнаружен и исправлен default-path bug: `null` больше не передаётся `loadPermissionConfig`; добавлен регрессионный тест штатной загрузки `config/permissions.json`. Рабочие журналы после smoke-test восстановлены из предыдущего контрольного архива и сверены по SHA-256.
- Новые npm-зависимости и изменения package-lock.json не требовались.

## Оставшиеся проверки для расширения поддержки моделей и провайдеров

1. Первичный аудит actor context и путей вызова действий выполнен: CLI выставляет `user`, модельные аргументы не могут подменить actor, `assistant`/`system` отклоняются. Окончательная аутентификация остаётся обязанностью доверенного host/composition root; строковая метка сама по себе не является криптографическим доказательством.
2. CLI approval bridge и trusted tool request orchestration реализованы: `инструменты`, `предложения`, `подтвердить ID`, `отклонить ID`. Подтверждение выдаётся только одноразовым внутренним разрешением, создаваемым обработчиком явно введённой CLI-команды. Настоящий UI и интерактивные диалоги для GUI остаются будущим этапом.
3. Предыдущий набор тестов прошёл локально на Windows и Linux (569/569 на каждой среде); тесты включают ошибки временной записи, rename, очистку lock после сбоя создания метаданных и конкуренцию процессов. Это не заменяет проверку на всех целевых файловых системах.
4. Запустить свежий GitHub Actions на Ubuntu и Windows для опубликованного коммита; этот CI ещё не выполнялся.
5. Завершить review аутентификации доверенного host и определить доступный интерфейс подтверждения до расширения CLI-моста.
6. Определить резервное копирование, восстановление и миграцию пользовательских данных.
7. Дополнительные реальные провайдеры подключать только отдельным решением; заранее определить источник секретов и политику сетевого доступа. Для текущего локального Ollama-профиля отдельно подтвердить tool calling выбранной моделью.

## Проверка и подтверждение предложений инструментов

`LLMToolProposalValidator` принимает tool calls и allowlist, сформированный доверенным кодом из исходного запроса. Проверяет ID и имена вызовов, отсутствие дубликатов, наличие инструмента в allowlist и валидность аргументов через `ActionRegistry.validate()`. Возвращает замороженные предложения с `requiresApproval: true`.

`LLMToolApprovalGate` хранит pending proposals в памяти с TTL, требует явный `approve(proposalId)` через доверенный `approvalAuthorizer`, записывает синхронное событие аудита до выполнения, назначает `actor: "user"` только внутри доверенного кода и передаёт действие в ActionRegistry, который повторно проверяет схему и разрешение. Сам ActionRegistry отклоняет caller-selected `assistant` и `system` actors. Повторные и параллельные подтверждения отклоняются. Отказ от аудита блокирует выполнение. Pending proposals не сохраняются на диск и исчезают при рестарте. Одновременно хранится не более 128 pending proposals; за время жизни gate допускается не более 10 000 уникальных proposal ID.

Gate подключён к CLI через `src/llm/cli-approval-bridge.js`. Команда `предложения` показывает точное действие, аргументы, разрешение и срок действия. Команда `подтвердить ID` создаёт одноразовое внутреннее разрешение только на этот ID; `отклонить ID` завершает предложение без выполнения. Сам gate и его callback не доступны модели и provider adapters. Это CLI-подтверждение — явное действие пользователя, но не криптографическая аутентификация операционной системы. Контекст ActionRegistry остаётся структурно проверяемой меткой, а не доказательством личности процесса.

## Межпроцессная защита MemoryStore

Два процесса с устаревшим снимком больше не могут молча перезаписать изменения друг друга: запись защищена эксклюзивным lock-файлом и сравнением SHA-256 ревизии. Второй писатель получает `MEMORY_CONFLICT`; автоматического слияния нет. Аварийно оставшийся lock не удаляется автоматически, чтобы не снять чужую активную блокировку. Добавлен отдельный тест с двумя Node.js процессами.

## Что намеренно не реализовано

- Нативные адаптеры Anthropic/Gemini.
- Автоматическое исполнение tool calls без подтверждения пользователя.
- Автоматические повторы запросов.
- Streaming и embeddings. Vision реализован как отдельная подсистема; chat LLM adapters остаются текстовыми.
- Автоматическая LLM-консолидация долгосрочной памяти; будущая консолидация должна быть proposal/diff с owner approval и rollback.
- Multi-task planner и multi-agent orchestration.

## Последний дополнительный security-аудит

Историческая последовательность тестовых контрольных точек: проверка конфигурации провайдера — 9/9; затем межпроцессная защита памяти, tool proposal validation и approval gate — 470/470; text-only session, MemoryRecallEngine, trusted tool orchestration и WorkingMemoryStore — 519/519; далее документационный guard — 520/520; последующие изменения довели актуальный набор до **569/569**. Текущий результат подтверждён локально на Windows и Linux; GitHub Actions для этого нового состояния ещё не запускался. Provider adapters получают только неизменяемый нормализованный запрос и внутренний AbortSignal.

## Вывод

Kapuna_Core имеет provider-independent LLM boundary, native tool-call transport в адаптерах Ollama и OpenAI-compatible и доверенный многоходовый цикл предложений/подтверждений. Вызовы модели никогда не исполняются автоматически. Проверенная база runtime/исходников/тестов `ff718147f4c3ed909dc1562c19133a7e0d12c94c` прошла GitHub Actions [Tests #421](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51108178925): 657/657 на Ubuntu и 657/657 на Windows; последующие изменения main в этом проходе документальные. Прямые испытания Ministral 3:3B через Ollama не являются live-проверкой адаптера Kapuna_Core; реальная LLM-интеграция отложена. Штатный `config/llm.json` остаётся выключенным; реальный профиль выбирается явно.


## Очистка релизного дерева

Историческая очистка исходного дерева удалила диагностический `test-actual-text.js`, который Node.js обнаруживал как тестовый файл без утверждений. Это не удалило функциональную проверку. Последующие тесты и исправления расширили набор до 569 функциональных проверок.


## English summary

As of the documented checkpoint, the provider-independent LLM boundary v1 is implemented, but no real LLM provider is connected. The default configuration keeps LLM disabled and registers only the local Mock adapter. No API key, HTTP client, or live network integration is part of this preparation stage.

The client validates bounded requests and responses, handles cancellation/timeouts, and normalizes provider errors. Model tool calls are treated as untrusted proposals, validated against the exact declared read-only tool set, and require explicit trusted approval before execution. ActionRegistry and PermissionManager revalidate inputs and permissions at execution time.

The text-only conversation session stores successful turns in process memory and has no access to core memory or actions. The tool-request orchestrator creates its own fixed request structure and binds the same immutable read-only declarations to the outbound request and proposal validation.

The project is at a preparation milestone, not a production-ready assistant release. Real provider integration, platform-specific verification, and further safety review remain future work. See the current checkpoint manifest for the latest test and CI status.


## Free software, providers, and future media modules / Свободное ПО, провайдеры и будущие медиа-модули

**English:** Kapuna_Core is intended to remain free to use, self-host, inspect, modify, and improve under Apache License 2.0. The core must not require a paid subscription, account, cloud service, or feature unlock. A real model provider is a separate adapter chosen by the user. Provider fees, model-weight licences, hardware requirements, and hosting costs are not controlled by Kapuna_Core and must be disclosed separately. Text, image, audio, and video generation are future optional modules, not current capabilities. Each module needs its own model/licence review, privacy controls, resource limits, safety tests, and explicit user consent before external processing.

**Русский:** Kapuna_Core задуман как бесплатный проект, который можно использовать, самостоятельно развёртывать, изучать, изменять и улучшать на условиях Apache License 2.0. Для работы ядра не должны требоваться платная подписка, аккаунт, облачный сервис или разблокировка функций. Реальный провайдер модели — отдельный адаптер, который выбирает пользователь. Стоимость провайдера, лицензии весов моделей, требования к оборудованию и расходы на хостинг не контролируются Kapuna_Core и должны описываться отдельно. Генерация текста, изображений, аудио и видео — будущие необязательные модули, а не текущие возможности. Для каждого модуля потребуются отдельная проверка лицензий моделей, защита конфиденциальности, ограничения ресурсов, тесты безопасности и явное согласие пользователя перед внешней обработкой.

## Проверка конфигурации разрешений после аудита документации

При полной сверке обнаружено, что действия `memory.confirm` и `memory.reject` требуют разрешение `memory.confirm`, которого не было в начальном `config/permissions.json`. Оно добавлено в начальный набор. Регрессионный тест проверяет весь набор разрешений и подтверждает, что PermissionManager действительно загружает `memory.confirm`. GitHub Actions на коммите `5719a65` завершился успешно: **521/521 на Ubuntu и 521/521 на Windows**, без ошибок и пропусков. После этого в PR были внесены только изменения Markdown-документации.

## Permission configuration audit after documentation review

A full cross-check found that `memory.confirm` and `memory.reject` actions require the `memory.confirm` permission, which was missing from the initial `config/permissions.json`. The permission has been added to the initial set. A regression test checks the complete default permission set and verifies that PermissionManager loads `memory.confirm`. GitHub Actions at commit `5719a65` completed successfully: **521/521 on Ubuntu and 521/521 on Windows**, with no failures or skipped tests. Only Markdown documentation changes were made to the PR after that tested source/configuration state.

The trusted permission catalogue is now enforced by `PermissionManager` during initial loading, grant, revoke, and permission checks. Unknown and duplicate configured permissions are rejected; the permission set, catalogue, and audit logger are held in private fields. Audit logging is synchronous and must succeed before a grant or revocation is applied. Trusted-host authentication and future UI entry points still require separate review.


## 2026-12-21 — native tool-calling integration checkpoint

The Ollama `/api/chat` and OpenAI-compatible `/v1/chat/completions` adapters now transport native function tools, normalize returned calls, and preserve assistant tool-call/tool-result messages for follow-up turns. Tool-call arguments are validated as JSON objects; missing Ollama IDs receive local correlation IDs. Explicit model/server rejection maps to `LLM_CAPABILITY_UNSUPPORTED`.

`LLMToolRequestOrchestrator` now completes the approval round trip: model calls are validated against the fixed allowlist, staged in the private Gate, and never executed by adapters or the model. Each proposal requires a one-use CLI confirmation. After all proposals in a batch are approved or rejected, bounded results are returned to the model; the model can then produce a final answer or a new approval-gated batch. Only `memory.add` and `working-memory.add` are exposed as narrowly scoped mutations; other mutation/confirmation/deletion actions remain unavailable to the model. Pending orchestration state is in-process only and short-lived.

The automated suite now passes **605/605** in the current Node.js 22.16.0 Linux container. These are deterministic adapter, client, orchestrator, and integration tests. The user directly tested Ministral 3:3B through Ollama, including structured tool calls and a complete manual round trip; the application adapter still needs a live test. Windows PowerShell verification and fresh GitHub Actions remain pending. Real-provider defaults remain disabled in `config/llm.json`.

## Актуальное дополнение — проверка архива и исправления (2026-12-21)

Нынешний архив `repo_canonical(1).zip` проверен как единая рабочая копия. Исходный ZIP не изменялся; пользовательские файлы памяти и журналы не редактировались. Базовый `npm test` прошёл 591/591. После внесённых ниже исправлений на той промежуточной контрольной точке набор прошёл **605/605** в Node.js 22.16.0 Linux-контейнере; этот исторический результат позднее был заменён 649/649; проверка предыдущего документального checkpoint `12e5da571c2bdba13ec14a386b3b8805ae1bec53` — 657/657 на Ubuntu и Windows (Tests #390); последующая CI-проверка неизменённого дерева кода и тестов выполнена в Tests #421.

В этом проходе исправлено и покрыто тестами:
- Ollama `/api/chat`: результат инструмента теперь сериализуется с native-полем `tool_name`; общий `toolCallId` проверяется на общей границе и не подменяется несовместимым OpenAI-полем.
- Обычный диалог: контекст памяти/знаний передаётся как отдельное user-level сообщение, а не как второе системное сообщение. История сессии по-прежнему хранит только пользовательский ввод и ответы модели; контекст обновляется на каждом ходе.
- Оркестратор: повторно переданный результат предложения теперь получает стабильный `LLM_TOOL_PROPOSAL_ALREADY_USED`, в том числе после завершения партии, в пределах короткого TTL.
- Совокупный лимит результатов инструментов теперь соблюдается для всей партии: бюджет резервируется для каждого ещё не обработанного вызова, чтобы поздний результат не превысил общий предел.
- Gate: отклонение просроченного предложения возвращает `LLM_TOOL_PROPOSAL_EXPIRED`, не выдавая его за обычный отказ.
- Имена провайдеров и `defaultProvider` требуют канонический нижний регистр; поддержка дополнительных пользовательских адаптеров сохранена.
- CLI-сообщения об имени помощника используют загруженную идентичность, а не имя Микки.

Добавлен сквозной детерминированный тест, который проходит через `LLMClient`, Ollama adapter, approval gate, CLI bridge, исполнение действия и продолжение модели. Он использует подменённый HTTP transport и **не является live-тестом реальной Ollama**.
Отдельный source-only coverage run (`node --test --experimental-test-coverage --test-coverage-include='src/**/*.js'`) показал 88.33% line, 80.96% branch и 94.17% function coverage. Это диагностический показатель, а не критерий готовности; самые заметные пробелы остаются в CLI-обработчиках и части failure branches.

### Прямые испытания Ministral через Ollama, выполненные пользователем

Для дальнейшей диагностики выбрана `ministral-3:3b`; Qwen3 оставлена резервной для сравнительных тестов. По выводу `ollama show` модель имеет архитектуру `mistral3`, 3.8B параметров, контекст 262144, квантование Q4_K_M и заявленные capabilities `completion`, `vision`, `tools`. Пользователь проверил прямой запрос, структурированный tool call и полный ручной tool round-trip через Ollama. Это подтверждает работу модели и API на уровне прямых запросов, но ещё не подтверждает её работу через запущенное приложение Kapuna_Core.

Русское понимание на простых вопросах подтверждено; следование строгому однословному формату оказалось нестабильным. Поэтому качество русского языка не объявляется полностью оценённым. Установленная у пользователя Ollama — 0.32.6; совместимость новых параметров более поздних версий не предполагается автоматически. Thinking не включён и остаётся отложенной конфигурационной возможностью. Vision заявлена моделью, но текущий Ollama adapter остаётся text-only.

### Что ещё не подтверждено

- Реальный запуск Ministral через адаптер Kapuna_Core на машине пользователя.
- Повторный `npm test` в Windows PowerShell и свежий GitHub Actions для этого состояния.
- Проверка актуального поведения Ollama 0.32.6 на всех границах payload/timeout/cancellation.
- Оценка prompt-template: прямые короткие запросы пользователя давали необычно высокий расход входных токенов; требуется отдельная диагностика шаблона, без преждевременного вывода о дефекте модели.

## 2026-12-21 — separate Vision subsystem (superseding the earlier text-only note)

The chat LLM adapters remain text-only, but the application now has a separate provider-independent Vision service. `config/vision.json` configures a local Ollama image-analysis model independently from the active chat LLM. `DesktopCapture` performs one-shot Windows virtual-desktop capture only after explicit CLI permission. Vision returns a bounded textual description which is passed as ephemeral untrusted supplemental context to the active chat LLM; switching the conversational provider does not require changing the Vision provider. Screenshots are temporary and are not written to memory or logs. Background capture and mouse/keyboard control are not implemented. Current automated suite: **625/625** in Node.js 22.16.0 Linux. Live Windows capture and live Ollama Vision inference remain unverified.

## 2026-12-21 — Tekken v13 и ContextManager: текущее состояние калибровки

Официальный Tekken v13 asset для `ministral-3:3b` включён; SHA-256: `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`. JavaScript-счётчик без внешних runtime-зависимостей и `ContextManager` подключены к обычному диалогу и tool-request пути. `providers.ollama.contextWindowTokens` остаётся необязательным и по умолчанию не задан; активное runtime-окно не выводится из заявленного максимума модели, `num_ctx` Ollama не менялся.

Совместимость подсчёта токенов ещё не завершена. В четырёх контролируемых System-сценариях Mistral Common chat насчитала 28, 24, 203 и 112 токенов. Исходный Tekken pre-tokenizer pattern совпал с этими значениями. Текущий production JavaScript counter вернул 29, 25, 206 и 120; Ollama 0.32.6 `prompt_eval_count` вернула 29, 25, 204 и 113. Все четыре последовательности token ID Mistral начинаются с BOS ID 1 и заканчиваются ID 4, поэтому простое добавление BOS не объясняет смещение. Завершающий newline шаблона — одна из проверяемых гипотез, а не подтверждённое исправление.

Для User-only запроса Mistral Common насчитала 13 токенов, а Ollama сообщила 563. В изученном шаблоне Ollama есть встроенный длинный fallback `SYSTEM_PROMPT`, если SystemMessage отсутствует. Это объясняет, почему запросы не эквивалентны, но точное воспроизведение fallback token-by-token ещё не завершено. SHA-256 шаблона: `24c6226aca35b16350187fb9125e7cb4e746795c78edd3cb1de45654c7e77181`.

Проверенная база runtime/исходников/тестов `ff718147f4c3ed909dc1562c19133a7e0d12c94c` прошла GitHub Actions [Tests #421](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51108178925): **657/657 на Ubuntu и 657/657 на Windows**, без ошибок и пропусков; последующие изменения main документальные. Live `prompt_eval_count` теперь измерен для пяти сценариев: production JS совпадает с Ollama на коротких случаях (29 и 25), расходится на +2 для длинного System и +7 для многострочного User; при User-only Ollama добавляет fallback (563), а production counter безопасно отказывается считать без явного System. Лабораторная реализация отдельно подтвердила 343/343 exact token-ID parity против активного Ollama runner. Не менять production tokenizer до локализации расхождений.

## 2026-12-22 — latest tokenizer calibration / Последняя калибровка токенизатора

The terminal LF in the exact Ollama template is confirmed to account for the +1 prompt-count delta over Mistral Common in the four controlled explicit-System cases. Ollama v0.32.6 may change GGUF `default` to effective Tekken selection in its Mistral 3 compatibility handler. llama.cpp b10242 uses the original merge-table pair index as BPE priority, not the output token's vocabulary rank.

The production JavaScript tokenizer remains unchanged and is not certified as equivalent to the lab implementation. The separate Tokenizer Lab implementation has corrected merge-table pair priorities, whole-fragment lookup, and the pinned compatibility path, then passed 343/343 exact token-ID comparison against the active Ollama runner. The remaining work is exact prompt rendering/token-ID localization for the production counter's +2 long-System and +7 multi-line-User deltas. Real LLM integration remains deferred. See `Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md` and `Tokenizer_Lab/STAGE2_SOURCE_FINDINGS_RU_EN.md`.


## GitHub Actions verification — 2026-12-22

The follow-up commit `01fd5978af7dad838a0832c35684bba9ec1a5d60` passed the full GitHub Actions matrix after adding the path-specific `.gitattributes` rule for `Tokenizer_Lab/tekken.json`: **649/649 passed, 0 failed on Windows; 649/649 passed, 0 failed on Ubuntu**. Workflow run: [Tests #257](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51001202241). This confirms the Windows line-ending conversion was the cause of the tokenizer asset SHA mismatch in the earlier run.


## Final GitHub Actions verification — 2026-12-22

The complete research-data commit `02df573375b834d70cdc5c8e6fc21ef432fe2da3` passed the GitHub Actions matrix: **649/649 passed, 0 failed on Ubuntu; 649/649 passed, 0 failed on Windows**. Workflow run: [Tests #258](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51001803641). The byte-exact merge-table parts, restoration script, provenance note, and documentation updates are included in this tested commit.

## 2026-12-22 — Stage 2 live tokenizer parity / Runtime parity токенизатора

**PASS: 343/343 exact token-ID matches, 0 mismatches** against the active Ollama 0.32.6 llama.cpp runner for ministral-3:3b. The full 343-case diagnostic used POST /tokenize with add_special=false and parse_special=true; native compatibility code compiled with MSVC cl 19.52.37032. The runner was at 127.0.0.1:62345 for this run (dynamic port).

Four separate explicit-System prompt fixtures also matched exactly (29, 25, 204, 113 token IDs) using add_special=true and parse_special=true. Verified Tekken SHA-256: 600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843. Verified merge-table SHA-256: 7663c1c25db059ed473ab21d85ba53f3df50c48747296737990f0cfabe58ae30.

This closes the Stage 2 tokenization parity gate only for the tested corpus and pinned runtime configuration. It does not prove universal input parity, full fallback-system/tool/image/multi-turn chat-template parity, or live execution through the Kapuna_Core application. Production tokenizer remains unchanged; real LLM activation remains deferred; runtime context stayed 4096 and num_ctx was not changed. See Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md and Tokenizer_Lab/STAGE2_SOURCE_FINDINGS_RU_EN.md.


## 2026-12-22 — Readiness gate update

The laboratory Tekken implementation has passed a 343-case exact token-ID comparison against the active Ollama 0.32.6 llama.cpp runner. This is a bounded corpus/runtime result, not a universal guarantee.

The production prompt counter is **not yet fully calibrated**. A live five-case Ollama run matched two short explicit-System fixtures exactly (29 and 25 tokens), but differed by +2 on a long-System fixture (206 JS vs 204 Ollama) and +7 on a multi-line-User fixture (120 JS vs 113 Ollama). The user-only fallback control produced 563 tokens in Ollama; production JS intentionally fails closed without an explicit System message.

**Readiness decision:** do not mark tokenizer/prompt handling fully ready and do not start real LLM integration yet. First compare exact Ollama-template rendered bytes and token-ID arrays for the divergent fixtures. Keep `num_ctx=4096`; no production tokenizer changes until the discrepancy is localized.

