# Preparation status update / Обновление статуса подготовки

[🇷🇺 Русский](PREPARATION_STATUS_UPDATE_RU_EN.md) | [🇬🇧 English](PREPARATION_STATUS_UPDATE_RU_EN.md)

**Date / Дата:** 2026-12-20  
**Verified code checkpoint / Проверенная контрольная точка кода:** `469027fe5f7d5756fc62485e9adc34d33d456825`  
**Repository / Репозиторий:** public / публичный; default branch / основная ветка: `main`.

## English

### Current milestone
The LLM infrastructure milestone is prepared: the core has a provider-neutral client boundary, configuration validation, Mock/Ollama/OpenAI-compatible adapters, and a guarded proposal/approval path. This does **not** mean that a real model is connected, that the project is production-ready, or that all host-authentication and safety reviews are complete.

### Verification
- GitHub Actions [run #50645138427](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/50645138427) for code commit `469027f` passed **569/569 tests on Ubuntu and 569/569 on Windows**, with zero failures and zero skipped tests.
- This verifies that exact code checkpoint. Documentation changes after it need their own CI result before that newer commit is described as CI-verified.
- The workflow uses Node.js 22 and runs `npm ci` followed by `npm test`.
- Test counts are discovered test cases, not code-coverage percentages.

### Implemented
- Application lifecycle, commands, actions, permissions, and security logging.
- MemoryStore v4, WorkingMemoryStore, KnowledgeEngine, KnowledgeContextBuilder, and read-only memory recall.
- Provider-independent LLM client and registry; local Mock, Ollama, and OpenAI-compatible adapters.
- LLM and real network providers disabled in the default configuration.
- Text-only Mock conversation and read-only tool-request orchestration. Model-originated calls remain proposals; consequential actions require separate trusted approval.

### Not connected / not enabled
- No real LLM provider has been connected or invoked through Kapuna_Core.
- No API credentials are included in the repository.
- Network-provider tool calling, streaming, vision, embeddings, and automatic retries are not enabled or supported.
- Multi-task planning and multi-agent orchestration remain deferred.

### Remaining gates before real-provider activation
1. Complete trusted-host authentication review; a string actor label is not cryptographic identity proof.
2. Decide and test the user-facing approval interface beyond the current CLI bridge before widening consequential tool access.
3. Define backup, restore, and migration procedures for user data.
4. Select a first real provider only through a separate explicit decision; document data flows, secret storage, provider terms, licence, costs, and network policy.
5. Run CI on the exact documentation-updated commit and review warnings or failures.

### Children, older adults, and accessibility
Kapuna_Core is intended to grow into a respectful and accessible assistant. These are design goals, not current product capabilities.
- **Children:** the experimental core is not designed, evaluated, or certified for independent child use. No child mode is available. Any future child-facing mode requires age-appropriate design, data minimisation, guardian/teacher controls, and a dedicated safety and privacy review before unsupervised use can be considered.
- **Older adults and veterans:** future accessibility work should consider readable text, high contrast, simple navigation, repeatable instructions, optional speech, and respectful non-infantilising interaction. No dedicated older-adult mode has been implemented or user-tested.
- **Learning and support:** the assistant must not impersonate a teacher, relative, veteran, clinician, or public official. It is not the sole authority for medical, legal, financial, benefits, or emergency decisions. Direct users to trusted people and authoritative services when appropriate.
- **Young contributors:** development participation is separate from using the assistant. Minors may contribute only where platform rules and applicable law permit; see [MINOR_CONTRIBUTORS_POLICY_RU_EN.md](MINOR_CONTRIBUTORS_POLICY_RU_EN.md).

See [ACCESSIBILITY_AND_ASSISTIVE_USE.md](ACCESSIBILITY_AND_ASSISTIVE_USE.md), [SAFETY.md](SAFETY.md), and [MINOR_CONTRIBUTORS_POLICY_RU_EN.md](MINOR_CONTRIBUTORS_POLICY_RU_EN.md).

## Русский

### Текущий рубеж
Инфраструктурный этап подготовки к LLM завершён: в ядре есть независимая от провайдера граница клиента, проверка конфигурации, адаптеры Mock/Ollama/OpenAI-compatible и защищённый путь проверки предложений и подтверждения действий. Это **не означает**, что реальная модель уже подключена, что проект готов к промышленному использованию или что завершены все проверки безопасности и доверенной аутентификации host.

### Проверка
- GitHub Actions [№50645138427](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/50645138427) для коммита кода `469027f` прошёл успешно: **569/569 тестов на Ubuntu и 569/569 на Windows**, ошибок и пропусков — ноль.
- Этот запуск подтверждает указанную контрольную точку кода. Последующие изменения документации должны получить собственный результат CI, прежде чем новый коммит можно будет назвать проверенным CI.
- Workflow использует Node.js 22 и выполняет `npm ci`, затем `npm test`.
- Количество тестов — число обнаруженных тестов, а не процент покрытия кода.

### Реализовано
- Жизненный цикл приложения, команды, действия, разрешения и журналирование безопасности.
- MemoryStore v4, WorkingMemoryStore, KnowledgeEngine, KnowledgeContextBuilder и чтение памяти без изменения данных.
- Независимый от провайдера LLM-клиент и реестр; локальные адаптеры Mock, Ollama и OpenAI-compatible.
- По умолчанию LLM и реальные сетевые провайдеры выключены.
- Текстовый Mock-диалог и оркестрация read-only запросов инструментов. Вызовы модели остаются предложениями; значимые действия требуют отдельного доверенного подтверждения.

### Не подключено и не включено
- Реальный LLM-провайдер через Kapuna_Core не подключался и не запускался.
- API-учётные данные в репозитории отсутствуют.
- Вызов инструментов сетевыми провайдерами, streaming, vision, embeddings и автоматические повторы не включены или не поддерживаются.
- Планировщик составных задач и мультиагентная оркестрация отложены.

### Оставшиеся условия перед включением реального провайдера
1. Завершить проверку аутентификации доверенного host: строковая метка actor не является криптографическим доказательством личности.
2. Определить и проверить пользовательский интерфейс подтверждения за пределами текущего CLI-моста, прежде чем расширять доступ к значимым действиям.
3. Определить процедуры резервного копирования, восстановления и миграции пользовательских данных.
4. Выбрать первый реальный провайдер отдельным явным решением; документировать потоки данных, хранение секретов, условия провайдера, лицензию, стоимость и сетевую политику.
5. Выполнить CI для точного коммита с обновлённой документацией и проверить предупреждения и ошибки.

### Дети, пожилые люди и доступность
Kapuna_Core планируется как уважительный и доступный помощник. Пока это цели проектирования, а не готовые возможности продукта.
- **Дети:** экспериментальное ядро не разработано, не проверено и не сертифицировано для самостоятельного использования детьми. Детского режима нет. Для будущего режима необходимы адаптация по возрасту, минимизация данных, контроль родителей/учителей и отдельная проверка безопасности и конфиденциальности до рассмотрения самостоятельного использования.
- **Пожилые люди и ветераны:** будущая работа над доступностью должна учитывать читаемый текст, высокую контрастность, простую навигацию, возможность повторить инструкцию, необязательный голосовой ввод/вывод и уважительное общение без инфантилизации. Специальный режим для пожилых пользователей пока не реализован и не проверен с пользователями.
- **Обучение и поддержка:** помощник не должен выдавать себя за учителя, родственника, ветерана, медицинского работника или государственного служащего. Его нельзя считать единственным авторитетом в медицинских, юридических, финансовых вопросах, вопросах льгот или чрезвычайных ситуациях. При необходимости следует обращаться к доверенным людям и официальным службам.
- **Молодые участники:** участие в разработке — не то же самое, что использование помощника. Несовершеннолетние могут участвовать только в рамках правил платформы и применимого законодательства; см. [MINOR_CONTRIBUTORS_POLICY_RU_EN.md](MINOR_CONTRIBUTORS_POLICY_RU_EN.md).

См. [ACCESSIBILITY_AND_ASSISTIVE_USE.md](ACCESSIBILITY_AND_ASSISTIVE_USE.md), [SAFETY.md](SAFETY.md) и [MINOR_CONTRIBUTORS_POLICY_RU_EN.md](MINOR_CONTRIBUTORS_POLICY_RU_EN.md).
