# LLMToolRequestOrchestrator — справка / file guide

Implementation / Файл реализации: `src/llm/tool-request-orchestrator.js`.

## Русский

### Назначение
Оркестратор принимает текст пользователя, добавляет фиксированную системную инструкцию, получает ограниченный allowlist действий из ActionRegistry и передаёт его провайдеру. Вызовы модели рассматриваются как недоверенные предложения. Оркестратор передаёт их приватному approval gate и возвращает модели результаты только после решения пользователя по всей партии.

### Граница доверия
- Модель получает только ограниченные операции чтения и два предложения добавления: `memory.add` и `working-memory.add`.
- Чтение выполняется через проверяемые действия и требует `memory.read`.
- Предложения добавления требуют `memory.write` и отдельного подтверждения в CLI.
- Другие операции изменения, подтверждения достоверности, удаления и управления отношениями модели не объявляются.
- Оркестратор сам не исполняет действия и не передаёт модели Gate, approval bridge, ActionRegistry, MemoryStore или PermissionManager.

### Ограничения
Партии и предложения хранятся только в памяти процесса и теряются при перезапуске. Поддержка native tool calling зависит от выбранной модели и сервера. Подробный поток взаимодействия описан в `TOOL_CALLING_INTEGRATION_RU_EN.md`; пользовательские команды и разрешения перечислены в `COMMANDS_REFERENCE_RU_EN.md`.

## English

### Purpose
The orchestrator accepts user text, adds a fixed system instruction, obtains a restricted action allowlist from ActionRegistry, and passes it to the provider. Model calls are treated as untrusted proposals. The orchestrator sends them through the private approval gate and returns results to the model only after the user has resolved the entire batch.

### Trust boundary
- The model receives only bounded read operations and two add proposals: `memory.add` and `working-memory.add`.
- Reads use permission-checked actions and require `memory.read`.
- Add proposals require `memory.write` and separate CLI approval.
- Other mutation, confidence-decision, deletion, and relation-management operations are not advertised to the model.
- The orchestrator never executes actions itself and does not expose the Gate, approval bridge, ActionRegistry, MemoryStore, or PermissionManager to the model.

### Limitations
Batches and proposals exist only in process memory and are lost on restart. Native tool-calling support depends on the selected model and server. The detailed interaction flow is documented in `TOOL_CALLING_INTEGRATION_RU_EN.md`; user-facing commands and permissions are listed in `COMMANDS_REFERENCE_RU_EN.md`.
