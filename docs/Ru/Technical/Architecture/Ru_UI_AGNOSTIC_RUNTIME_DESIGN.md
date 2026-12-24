# ADR: UI-agnostic runtime and pluggable client surfaces

[English version](../../../En/Technical/Architecture/En_UI_AGNOSTIC_RUNTIME_DESIGN.md)

## Статус и область решения

**Архитектурное решение записано; реализация не добавляется.** Kapuna_Core рассматривает runtime как независимое от пользовательского интерфейса ядро. Этот ADR задаёт границу между runtime и поверхностями/клиентами. Он не вводит новый runtime API, GUI, сервер, bot, voice service, команды, действия, конфигурацию или approval policy. Ни одна из будущих поверхностей, перечисленных ниже, не объявляется реализованной.

## Решение

Runtime Kapuna_Core является **UI-agnostic**. К нему относятся core/application services, MemoryStore и working memory, LLM boundary и conversation/context handling, ActionRegistry, PermissionManager, approval gate и audit. Пользовательские поверхности — CLI/TUI, будущие Electron desktop, web, Discord bot и voice front-end — являются подключаемыми клиентами одного и того же runtime. Они передают ввод в runtime и отображают его результаты; они не создают отдельные копии core logic и не обходят approval gate.

Поверхность — это клиент, который:
1. принимает пользовательский ввод и передаёт его runtime;
2. получает и отображает текстовый ответ runtime;
3. отображает ожидающие предложения действий и их существенные сведения;
4. передаёт явное решение пользователя approve/reject в предусмотренный runtime approval path;
5. показывает результат исполнения или отказа, возвращённый runtime.

Поверхность **не является** вторым runtime, местом принятия решений о permissions или источником actor identity. Она не назначает actor, не создаёт доверенный principal, не выполняет действия напрямую и не трактует предложение модели как разрешение. Назначение actor остаётся в runtime/trusted host code; разрешения, проверка предложений, подтверждение, аудит и execution-time checks остаются в runtime.

## Граница поверхности и runtime

Поверхность должна обращаться к ограниченному runtime-facing интерфейсу/методам. Она не должна владеть или напрямую получать внутренние объекты **MemoryStore, WorkingMemoryStore, ActionRegistry, PermissionManager или approval gate**, их приватное состояние либо внутренние authorizer/permit-механизмы. Поверхность не выполняет собственную проверку разрешений вместо runtime. Runtime повторно проверяет схему и permissions на пути исполнения и пропускает consequential action только через approval gate.

Текущая композиция в `src/index.js` создаёт runtime-компоненты через `initializeComponents()`, регистрирует команды через `registerCoreCommands()` и подключает `CommandLine`. Gate и CLI approval bridge остаются закрытыми внутри командных closures; публичный фасад tool-request orchestrator ограничен `requestUserMessage()`. При этом текущий privileged composition object также возвращает host-коду внутренние stores/registries. Этот объект является доверенным in-process composition API, **не** интерфейсом для произвольных поверхностей или недоверенных клиентов. До подключения новых поверхностей им потребуется отдельный ограниченный client-facing adapter/API; этот ADR не утверждает, что такой универсальный API уже реализован.

## Текущее состояние: CLI / terminal surface

CLI — первая реализованная пользовательская поверхность (terminal/TUI-style interaction). Команды диалога, просмотра инструментов и предложений, подтверждения и отклонения зарегистрированы в `src/commands/core-commands.js`. Явное подтверждение/отклонение проходит через `src/llm/cli-approval-bridge.js` к `LLMToolApprovalGate`; bridge не передаётся LLM-клиенту или provider adapter. Это существующая CLI-интеграция, а не доказательство готовности GUI или общего публичного API поверхностей.

## Планируемые поверхности — не реализованы

- **Electron desktop:** будущий desktop-клиент для чата, просмотра предложений, явных approve/reject и, позднее, управления voice-функциями. Подтверждение должно передаваться runtime approval path; Electron не получает внутренности gate или permission manager.
- **Web:** будущий локальный server + browser client. HTTP/service boundary требует отдельного review аутентификации, авторизации, сессий и раскрытия данных до использования; браузер не становится доверенным host.
- **Discord bot:** будущая chat surface. Любое consequential action должно иметь явный, атрибутируемый и аудируемый approval flow; реакция, сообщение или наличие пользователя в Discord не должны автоматически трактоваться как implicit approval. Remote/multi-user authentication review требуется до реального использования.
- **Voice front-end:** будущая отдельная поверхность речи. STT/TTS работают как отдельные локальные сервисы: STT (например, Whisper) преобразует речь пользователя в текст для runtime; runtime возвращает текст; TTS (например, локальный Chatterbox TTS Server, предоставляющий OpenAI-compatible API) озвучивает только текстовый результат runtime. Voice service не является GUI, не принимает решения о permissions/approvals и не выполняет actions. Голосовой вывод может создаваться только из содержимого, уже сформированного runtime; аудиосервис не получает обходного пути к ActionRegistry или approval gate.

Эти варианты являются целевыми направлениями, а не утверждением о выбранном окончательном протоколе, runtime API, сетевой топологии или готовности к эксплуатации.

## Единая модель доверия и подтверждения

Будущие поверхности используют ту же базовую модель доверия, что и CLI: структурная actor-метка + явное действие подтверждения пользователя, переданное через runtime approval gate. Поверхность может отобразить запрос и передать выбор, но не может самостоятельно одобрить предложение, назначить actor или ослабить правила gate.

Actor/context остаётся структурной меткой, а не криптографической аутентификацией или доказательством личности. CLI confirmation выражает явное намерение, но не проверяет OS identity. OS-level authentication отложена до remote/multi-user сценариев. Поэтому web и Discord, а также plugin/service boundaries не должны считаться готовыми к реальному использованию только на основании этого ADR: до подключения таких границ необходимы отдельные authentication/authorization review и принятые меры. Сам approval gate не заменяет установление личности remote principal.

## Доступность и безопасное использование

Каждая поверхность должна учитывать разные потребности пользователей: настраиваемый размер текста, контрастность, поддержку речи, простую и предсказуемую навигацию, доступные состояния ожидания/ошибки и понятное подтверждение значимых действий. Требования к возрастной уместности и assistive use должны оцениваться по существующей [документации доступности](../../../Guides/Ru_ACCESSIBILITY_AND_ASSISTIVE_USE.md) для каждой поверхности и сценария.

Никакой child-facing mode не объявляется безопасным для самостоятельного использования без отдельной проверки безопасности, конфиденциальности и соответствия возрасту; наличие voice, Discord или другого интерфейса не меняет это требование.

## Почему граница фиксируется сейчас

Разделение runtime и поверхности до разработки новых клиентов предотвращает дублирование core logic и расхождение permission/approval поведения. Оно задаёт общий путь для улучшения CLI/TUI confirmation, последующего Electron desktop, web/Discord и voice front-end. Новые поверхности должны добавлять presentation и transport, а не альтернативные реализации памяти, инструментов, разрешений или исполнения.

## Явно не реализовано и не решено

- Electron desktop, web server/browser client и Discord bot.
- Voice front-end, STT/TTS services, их deployment и API configuration.
- Универсальный публичный client-facing runtime API/adapter.
- GUI confirmation и любые изменения approval policy.
- OS-level authentication, remote/multi-user principal establishment и secret vault.
- Plugin/service authentication and authorization implementation.
- Новые команды, действия, конфигурация или environment variables для перечисленных поверхностей.

Stage 4 остаётся незавершённым; Stage 5 planner implementation остаётся deferred. Этот ADR не доказывает universal prompt parity или production token-ID parity и не включает real LLM provider.

