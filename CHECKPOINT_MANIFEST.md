# Checkpoint manifest / Манифест контрольной точки

**Date / Дата:** 2026-12-20  
**Repository visibility / Видимость репозитория:** Public / Публичный  
**Default branch / Основная ветка:** `main`

## Verified code checkpoint / Проверенная контрольная точка кода

- Repository / Репозиторий: [Tavern-traveler/Kapuna_Core](https://github.com/Tavern-traveler/Kapuna_Core).
- Verified code commit / Проверенный коммит кода: `469027fe5f7d5756fc62485e9adc34d33d456825`.
- GitHub Actions / Запуск GitHub Actions: [#50645138427](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/50645138427).
- Ubuntu: **569/569 passed**, 0 failures, 0 skipped. / Ubuntu: **569/569 пройдено**, 0 ошибок, 0 пропусков.
- Windows: **569/569 passed**, 0 failures, 0 skipped. / Windows: **569/569 пройдено**, 0 ошибок, 0 пропусков.
- Workflow uses Node.js 22, runs `npm ci` and `npm test`. / Workflow использует Node.js 22, выполняет `npm ci` и `npm test`.
- Evidence applies to commit `469027f`; later documentation or source commits need their own CI. / Эти данные относятся к коммиту `469027f`; для последующих коммитов документации или кода нужен собственный CI.

## Prepared capabilities / Подготовленные возможности

- Provider-independent LLM client boundary and private provider registry. / Независимая от провайдера граница LLM-клиента и приватный реестр провайдеров.
- Local Mock, Ollama, and OpenAI-compatible adapters. / Локальные адаптеры Mock, Ollama и OpenAI-compatible.
- Default configuration keeps global LLM and real network providers disabled. / Стандартная конфигурация оставляет LLM и реальные сетевые провайдеры выключенными.
- MemoryStore v4, WorkingMemoryStore, KnowledgeEngine, KnowledgeContextBuilder, and read-only memory recall. / MemoryStore v4, WorkingMemoryStore, KnowledgeEngine, KnowledgeContextBuilder и чтение памяти без изменения данных.
- Model-originated tool calls remain untrusted proposals; execution requires separate trusted approval. / Вызовы инструментов от модели остаются недоверенными предложениями; выполнение требует отдельного доверенного подтверждения.

## LLM boundary / Граница LLM

- No real model has been connected, imported, or invoked through Kapuna_Core. / Реальная модель через Kapuna_Core не подключалась, не импортировалась и не запускалась.
- No API key or provider credential is included in the repository. / API-ключи и учётные секреты провайдеров в репозитории отсутствуют.
- Network-provider tool calling, streaming, vision, and embeddings are not enabled. / Вызов инструментов сетевыми провайдерами, streaming, vision и embeddings не включены.
- Multi-task planning and multi-agent orchestration remain deferred. / Планировщик составных задач и мультиагентная оркестрация отложены.

## Children, older adults, and accessibility / Дети, пожилые люди и доступность

- The project is experimental and not designed or evaluated for independent child use; no child mode is implemented. / Проект экспериментальный, не разработан и не проверен для самостоятельного использования детьми; детский режим не реализован.
- Any future child-facing mode requires age-appropriate design, guardian/teacher safeguards, data minimisation, and a dedicated safety/privacy review. / Для будущего детского режима потребуются адаптация по возрасту, контроль родителей/учителей, минимизация данных и отдельная проверка безопасности и конфиденциальности.
- Older adults and veterans are intended audiences for future accessible interaction, but no dedicated mode has been implemented or user-tested. / Пожилые люди и ветераны входят в предполагаемую аудиторию будущих доступных режимов, но специальный режим пока не реализован и не проверен с пользователями.
- The assistant is not a substitute for medical, legal, financial, emergency, or other professional services. / Помощник не заменяет медицинские, юридические, финансовые, экстренные и другие профессиональные службы.

## Data handling / Обращение с данными

Keep runtime memory, logs, local model weights, archives, credentials, and private provider configuration outside Git. The repository is public; never place personal runtime data or secrets in tracked files. / Не добавляйте в Git рабочую память, журналы, локальные веса моделей, архивы, учётные секреты и приватные конфигурации провайдеров. Репозиторий публичный; не помещайте личные рабочие данные и секреты в отслеживаемые файлы.

## Documentation state / Состояние документации

This manifest describes the verified code checkpoint above. Documentation refresh changes must receive CI on their exact commit. / Этот манифест описывает указанную проверенную контрольную точку кода. Изменения документации должны получить CI на точном коммите, в который они включены.
