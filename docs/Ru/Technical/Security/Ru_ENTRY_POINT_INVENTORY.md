# Инвентаризация точек входа и проверок безопасности

[English version](../../../En/Technical/Security/En_ENTRY_POINT_INVENTORY.md)

## Назначение и границы

Документ фиксирует существующие точки входа, места проверок разрешений и фактическое тестовое покрытие на текущем HEAD. «Covered» означает, что поведение имеет прямые тесты; это не доказывает OS-аутентификацию, криптографическую идентичность или защиту от произвольного кода внутри процесса.

## Инвентаризация

| Точка входа | Где проверяется разрешение / доверие | Существующий тест | Статус |
|---|---|---|---|
| CLI — \`src/core/command-line.js\` | Сам CommandLine не проверяет разрешения: разбирает строку и вызывает CommandRegistry.execute(). Реестр проверяет разрешение, если у команды оно объявлено; делегированные действия дополнительно проверяются ActionRegistry. | \`testes/command-line.test.js\` проверяет передачу команды и контекста; \`testes/command-registry.test.js\` проверяет отказ до обработчика. | partial — нет сквозного теста запрета через настоящий CLI-путь. |
| CLI approval bridge — \`src/llm/cli-approval-bridge.js\` | CLI/TUI показывает ожидающие предложения нумерованным списком и позволяет просмотреть и подтвердить/отклонить предложение по индексу или полному UUID. Индекс разрешается в точный proposal ID; затем gate проверяет одноразовый permit, срок, синхронный аудит и ActionRegistry.execute() с повторной проверкой разрешения. | \`testes/cli-approval-bridge.test.js\`; \`testes/llm-tool-approval-gate.test.js\`. | partial — нет GUI и OS-подтверждения личности оператора. |
| CommandRegistry — \`src/commands/command-registry.js\` | PermissionManager.require() вызывается до обработчика, если команда зарегистрирована с permission. | \`testes/command-registry.test.js\`; новый \`testes/trust-boundary-bypass.test.js\`. | covered для команд с объявленным permission; команды без permission не получают автоматический deny. |
| ActionRegistry — \`src/actions/action-registry.js\` | Проверяются actor-метка, input schema и PermissionManager.require() для действий с объявленным permission. | \`testes/action-registry.test.js\`; \`testes/llm-tool-proposal-validator.test.js\`; новый bypass-тест. | partial — actor является структурной меткой, а не аутентификацией; permission не обязателен для каждой регистрации. |
| Tool request orchestrator — \`src/llm/tool-request-orchestrator.js\` | Host задаёт фиксированный allowlist; ProposalValidator проверяет объявленные инструменты и схемы; gate требует подтверждение, аудит и execution-time permission check. | \`testes/llm-tool-request-orchestrator.test.js\`; \`testes/llm-tool-proposal-validator.test.js\`; \`testes/llm-tool-approval-gate.test.js\`; новый bypass-тест. | covered для mock/model-proposal пути; реальный LLM выключен, поэтому live provider path не проверен. |
| PermissionManager — \`src/security/permission-manager.js\` | Trusted catalogue проверяется при grant, revoke, isAllowed и require; неизвестный ID отклоняется. | \`testes/permission-manager.test.js\`; новый bypass-тест. | covered для каталога и операций разрешений; не устанавливает личность вызывающего. |
| Будущее GUI-подтверждение | Не реализовано. По принятому решению использует ту же модель, что CLI: структурная метка actor + явное подтверждение через approval gate; более сильная проверка личности не заявляется. | Нет — GUI не реализован. | future / gap — модель доверия определена, реализация и тесты отсутствуют; actor не является аутентификацией. |
| Будущие plugin/service entry points | Не реализованы. Базовая модель — структурная метка actor + явное подтверждение через approval gate; OS-level authentication отложена до remote/multi-user сценариев и должна быть отдельно рассмотрена до использования таких границ. | Нет — точки входа не реализованы. | future / gap — нет реализации и тестового покрытия; требуется отдельный review до добавления или расширения доступа. |

| Будущие поверхности: Electron, web, Discord и voice | Не реализованы. По архитектурному решению являются клиентами того же runtime; ввод, вывод и явное решение approve/reject передаются через общий runtime path и approval gate. Поверхность не владеет stores/registries и не назначает actor. Для remote/multi-user границ требуется отдельный authentication/authorization review. | Нет — клиенты не реализованы. | future / gap — нет реализации и тестового покрытия; универсальный client-facing API не заявлен. |

## Будущие голосовые и тактильные точки входа

Голосовые и тактильные поверхности рассматриваются как будущие точки входа. Они должны передавать решения пользователя через тот же runtime и тот же approval path; отдельный обход gate не допускается. Голосовое подтверждение, вибрация/код Морзе и поддержка Брайля не реализованы. Брайль и вибрация/код Морзе — разные способы взаимодействия; эта запись не означает тестового покрытия, готовности или универсальной доступности. Для этих будущих точек входа нет реализации и тестового покрытия.

## Будущие поверхности

CLI остаётся первой реализованной terminal surface. Electron, web, Discord и voice — будущие entry points, а не существующее покрытие. Каждый клиент должен использовать один runtime и тот же approval path; он не должен напрямую обращаться к MemoryStore, ActionRegistry, PermissionManager или approval gate internals. Предложения модели не становятся разрешениями на выполнение. Для web/Discord и других remote/multi-user границ требуется отдельный review до реального использования.

## Итоги покрытия

- Текущие CLI и in-process реестры имеют тесты на отказ при отсутствии объявленного разрешения.
- Путь предложения модели проверяется на фиксированный allowlist, схему, подтверждение, replay, конкуренцию и обязательный аудит.
- Actor \`user\` не является доказательством личности; прямой доступ к внутренним объектам остаётся доверенным host API.
- CLI approval bridge не является GUI и не выполняет OS-level authentication. Для будущего GUI зафиксирована та же модель подтверждения, что и для CLI; реализации и тестового покрытия пока нет.
- Тесты не доказывают безопасность будущих UI, plugin или service entry points; таких точек входа пока нет.

Эта инвентаризация не объявляет Stage 4 полностью завершённым.


## Будущая проверка approval policy — не реализована

Если approval policy будет реализована, её проверка выполняется только доверенным host-кодом внутри существующей runtime/approval boundary. Она не создаёт новую точку входа. Пользовательские поверхности передают ввод и отображают результат, но не выбирают, не изменяют и не применяют политику самостоятельно. Модель не определяет, какие действия разрешено auto-approve. Политика задумана только для явно утверждённых read-only действий; write, delete и external/side-effecting действия сохраняют требование явного подтверждения человека. Сейчас политика и её проверка не реализованы; этот раздел не утверждает никакого дополнительного покрытия.
