# Karina Hitori / Kapuna_Core — Development Roadmap
# План развития Карины Хитори / Kapuna_Core

Checkpoint / Контрольная точка: 2026-12-20

## English

### Product vision

Kapuna_Core is intended to become a friendly, modular, privacy-respecting personal assistant that people can run themselves, inspect, adapt, and improve. It should be useful to adults, young people under appropriate safeguards, beginners, older adults, and people who benefit from accessible interaction.

The project is intended to remain free to use and self-host under Apache License 2.0. There must be no mandatory subscription, forced cloud account, artificial feature lock, or undisclosed telemetry in the core. Optional third-party providers, model weights, hosting, and compute resources may have separate licences or costs; these must be disclosed and must never be presented as a mandatory Kapuna_Core payment.

### Core principles

- Keep Kapuna_Core independent from Mukku_Core; do not mix source, configuration, memory, or project history.
- Local-first operation and data minimization. Remote processing must be explicit, documented, and opt-in.
- No real LLM provider or external service is enabled automatically.
- Treat model output and retrieved content as untrusted data.
- Require trusted validation and explicit human approval for consequential actions.
- Preserve author notices, licence obligations, and third-party provenance.
- Document features as implemented, tested, experimental, planned, or unavailable.
- Keep Russian and English documentation semantically equivalent.
- Test safety, accessibility, privacy, and platform-specific behaviour rather than relying on test counts alone.

### Stage 0 — Inventory and baseline audit (completed)

- Initial archive and repository structure were inventoried.
- The initial source test baseline was 408/408.
- A separate working branch was created for the preparation work; the work is published through PR #10 and has not been merged into `main`.
- The duplicate repository was not treated as a backup because it had not been populated and verified.
- Runtime memory, logs, local archives, and personal data are not intended for source control.

### Stage 1 — Identity, application lifecycle, and security foundation (implemented; further review remains)

Implemented:
- Assistant identity is loaded from configuration.
- Application lifecycle, command handling, logging, action registration, and permission checks have dedicated components and tests.
- ActionRegistry and PermissionManager keep their internal registries private.
- ActionRegistry validates input and rechecks permissions at execution.
- Security audit failures block protected permission changes.

Remaining:
- Continue reviewing every host entry point and trusted actor boundary.
- A string actor label is not cryptographic authentication.
- Test shutdown, logger lifecycle, file replacement, and process interruption on supported platforms.

### Stage 2 — Persistent and working memory (implemented; platform and recovery review remains)

Implemented:
- MemoryStore v4 separates modern hash-chain history, preserved legacy history, and baseline state.
- Entry and relation operations, replay, migration, and integrity checks have automated tests.
- Concurrent writers use a lock/revision check; stale writers fail with a conflict instead of silently overwriting newer data.
- WorkingMemoryStore is a separate short-lived store for tasks, promises, reminders, and temporary context.
- Runtime user memory is kept out of the repository.

Remaining:
- Complete Windows-specific durability and recovery testing.
- Define a documented user-data backup and migration procedure.
- Do not automatically select backups or invent historical events.
- Hash chains detect inconsistencies; they are not a digital signature against an attacker who can rewrite the complete store.

### Stage 3 — Knowledge and retrieval (initial implementation completed)

Implemented:
- KnowledgeEngine distinguishes confirmed, unverified, and rejected information.
- KnowledgeContextBuilder preserves sources, confidence, and contradictions while enforcing size limits.
- MemoryRecallEngine provides bounded, read-only lexical retrieval.

Remaining:
- Review provenance, temporal validity, and trust metadata before changing the memory schema.
- Do not add embeddings or external retrieval services without a separate privacy, licensing, and resource review.

### Stage 4 — Actions, permissions, and audit (initial implementation completed; continued hardening)

Implemented:
- ActionRegistry performs schema validation and permission checks.
- Model tool requests are validated against the exact allowlist declared for the originating request.
- Tool requests remain proposals; trusted approval, synchronous audit, and execution-time permission checks are separate.
- The CLI approval bridge requires a human-entered one-time confirmation.

Remaining:
- Design a robust host authentication/authorization boundary before real provider integration.
- Add a clear, accessible confirmation interface for consequential actions.
- Review trusted-host authentication and every future UI/plugin/service entry point before expanding access. The production permission catalogue is implemented and enforced; unknown identifiers are rejected during loading, grant, revoke, and checks.
- Continue testing bypasses as new UI, plugin, and service entry points are added.

### Stage 5 — Multi-task planning and execution (deferred)

A future planner may split independent tasks for parallel work, sequence dependent tasks, combine results, and check contradictions. It must include dry-run previews, cancellation, timeouts, resource limits, audit records, and explicit confirmation for consequential operations. This is deliberately outside the first LLM Ready milestone.

### Stage 6 — Provider-independent LLM boundary (v1 implemented; LLM Ready infrastructure milestone reached)

Implemented:
- Provider-independent client and private provider registry.
- Request/response validation, timeout, cancellation, and normalized errors.
- Registered Mock, Ollama, and OpenAI-compatible adapters; network providers remain disabled by default.
- Bounded text-only in-memory conversation session.
- Model tool requests are untrusted proposals and are not executed by the LLM client.
- Read-only tool declarations are bound to the originating request and validated against that same declaration set.
- Default configuration leaves LLM disabled; no real provider, API key, or live network integration is included.

Verification checkpoint:
- The latest prepared source snapshot passed **569/569 locally on Windows** (user-provided PowerShell output) and **569/569 in the Linux environment**.
- GitHub Actions [#50645138427](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/50645138427) for commit `469027f` passed 569/569 on Ubuntu and 569/569 on Windows, with no failures or skipped tests. Later documentation commits require their own CI run.

### Stage 7 — Real LLM provider integration (not started)

Begin only after:
- host authentication and authorization boundaries are reviewed;
- approval UX and cancellation behaviour are clear;
- Windows memory and file durability checks are satisfactory;
- provider terms, privacy, model licence, costs, and secret storage are reviewed;
- the user explicitly selects the provider and opts in.

Provider adapters must not gain direct access to core memory, permissions, or action internals. External requests must disclose the data being sent. A local provider path should remain possible where hardware and model licences permit.

### Stage 8 — Text creation and creative assistance (future optional module)

Explore writing, poetry, stories, rewriting, translation, brainstorming, and structured drafting. The module should distinguish user-provided material from generated suggestions, respect copyright and model terms, support content controls, and avoid claiming that generated work is automatically free of third-party rights.

### Stage 9 — Image generation and understanding (future optional module)

Evaluate local and external image models separately. Document model licences, hardware needs, input/output privacy, safety controls, provenance, and restrictions involving real people, minors, and copyrighted material. Image features must be independently optional and disableable.

### Stage 10 — Audio and speech (future optional module)

Explore speech recognition, text-to-speech, and audio generation as separate capabilities. Include clear recording indicators, user-controlled microphone access, consent before recording other people, local deletion controls, and safeguards against impersonation or deceptive voice cloning.

### Stage 11 — Video (future optional module)

Treat video understanding and generation as resource-intensive, separately licensed capabilities. Require clear disclosure of source material, processing location, resource use, and synthetic-media status. Add safeguards against deceptive impersonation and non-consensual content.

### Stage 12 — Learning, accessibility, and supportive interaction (future design and evaluation)

Potential directions:
- a learning mode that explains steps and encourages understanding rather than merely doing homework for a student;
- age-appropriate language and guardian/teacher-supervised controls for younger users;
- accessible text size, contrast, speech options, simple navigation, and repeatable instructions;
- a respectful, easy-to-use mode for older adults, including veterans;
- clear uncertainty, source checking, and referral to trusted human or official services for medical, legal, financial, benefits, and emergency matters.

No child-facing mode is currently implemented. It must not be described as suitable for unsupervised use until a dedicated safety, privacy, and age-appropriateness review has been completed. No older-adult accessibility mode is currently implemented or user-tested. Do not impersonate a relative, veteran, teacher, clinician, or public official.

### Stage 13 — Public repository maintenance and community governance (public; ongoing)

Before making the repository public or publishing a stable release:
- review all branches, tags, and reachable Git history for secrets, personal data, private archives, and material that should not be public;
- verify all licences and provenance, including transitive dependencies and model assets;
- ensure security reporting and moderation processes are workable;
- verify documentation links, bilingual parity, installation instructions, and supported platforms;
- run CI on the exact commit intended for publication;
- keep a clear changelog and release notes.

The current Apache 2.0 licence permits broad reuse and redistribution subject to its terms, but does not require downstream forks to publish their changes. Do not change the project's licence without a separate, explicit decision.

## Русский

### Видение продукта

Kapuna_Core задуман как доброжелательный, модульный и уважающий конфиденциальность персональный помощник, который люди смогут самостоятельно развёртывать, изучать, настраивать и улучшать. Он должен быть полезен взрослым, молодым пользователям при наличии соответствующих мер защиты, новичкам, пожилым людям и тем, кому необходим доступный интерфейс.

Проект предполагается сохранять бесплатным для использования и самостоятельного развёртывания на условиях Apache License 2.0. В ядре не должно быть обязательной подписки, принудительного облачного аккаунта, искусственных блокировок функций или нераскрытой телеметрии. У сторонних провайдеров, весов моделей, хостинга и вычислительных ресурсов могут быть отдельные лицензии и расходы; их необходимо раскрывать и никогда не выдавать за обязательную оплату Kapuna_Core.

### Основные принципы

- Сохранять независимость Kapuna_Core от Mukku_Core; не смешивать исходный код, конфигурацию, память и историю проектов.
- Предпочитать локальную работу и минимизацию данных. Внешняя обработка должна быть явной, документированной и включаться по желанию пользователя.
- Не включать автоматически реальные LLM-провайдеры и внешние сервисы.
- Считать ответы модели и полученные сведения недоверенными данными.
- Для значимых действий требовать доверенную проверку и явное подтверждение человека.
- Сохранять уведомления об авторстве, лицензионные обязательства и сведения о происхождении сторонних компонентов.
- Разделять реализованные, проверенные, экспериментальные, планируемые и недоступные функции.
- Поддерживать смысловую равнозначность русской и английской документации.
- Проверять безопасность, доступность, конфиденциальность и особенности платформ, а не ориентироваться только на число тестов.

### Этап 0 — Инвентаризация и исходный аудит (выполнен)

- Проведена инвентаризация исходного архива и структуры репозитория.
- Исходный набор тестов проекта составлял 408/408.
- Для подготовительных изменений создана отдельная рабочая ветка; работа опубликована через PR №10 и ещё не слита в `main`.
- Дублирующий репозиторий не считался резервной копией, поскольку он не был заполнен и проверен.
- Рабочая память, журналы, локальные архивы и личные данные не должны попадать в систему контроля версий.

### Этап 1 — Идентичность, жизненный цикл приложения и основа безопасности (реализовано; требуется дальнейшая проверка)

Реализовано:
- Идентичность помощника загружается из конфигурации.
- Жизненный цикл приложения, обработка команд, журналирование, регистрация действий и проверка разрешений вынесены в отдельные компоненты и тесты.
- ActionRegistry и PermissionManager хранят внутренние реестры в приватных полях.
- ActionRegistry проверяет входные данные и повторно проверяет разрешения при выполнении.
- Ошибки аудита блокируют защищённые изменения разрешений.

Осталось:
- Продолжать проверку всех точек входа и границ доверенного actor context.
- Строковая метка actor не является криптографической аутентификацией.
- Проверить завершение работы, жизненный цикл журналов, замену файлов и прерывание процессов на поддерживаемых платформах.

### Этап 2 — Постоянная и рабочая память (реализовано; остаются платформенные проверки и восстановление)

Реализовано:
- MemoryStore v4 разделяет современную историю с hash-chain, сохранённую legacy-историю и baseline.
- Операции с записями и отношениями, воспроизведение, миграция и проверки целостности покрыты автоматическими тестами.
- Параллельные записи используют блокировку и проверку ревизии; устаревший экземпляр получает конфликт вместо молчаливой перезаписи новых данных.
- WorkingMemoryStore — отдельное краткосрочное хранилище задач, обещаний, напоминаний и временного контекста.
- Личные рабочие данные памяти не включаются в репозиторий.

Осталось:
- Завершить проверки надёжности и восстановления на Windows.
- Описать процедуру резервного копирования и миграции пользовательских данных.
- Не выбирать резервные копии автоматически и не создавать исторические события задним числом.
- Hash-chain помогает обнаруживать несоответствия, но не является цифровой подписью против злоумышленника, способного переписать всё хранилище.

### Этап 3 — Знания и поиск (первичная реализация завершена)

Реализовано:
- KnowledgeEngine различает подтверждённые, неподтверждённые и отклонённые сведения.
- KnowledgeContextBuilder сохраняет источники, уровень уверенности и противоречия, ограничивая размер результата.
- MemoryRecallEngine выполняет ограниченный лексический поиск только для чтения.

Осталось:
- Изучить происхождение сведений, временную актуальность и метаданные доверия до изменения схемы памяти.
- Не добавлять embeddings или внешние сервисы поиска без отдельной проверки конфиденциальности, лицензий и ресурсов.

### Этап 4 — Действия, разрешения и аудит (первичная реализация завершена; укрепление продолжается)

Реализовано:
- ActionRegistry проверяет схемы и разрешения.
- Запросы инструментов от модели проверяются по точному списку разрешений, объявленному для исходного запроса.
- Запросы инструментов остаются предложениями; доверенное подтверждение, синхронный аудит и проверка разрешений при выполнении разделены.
- CLI-мост подтверждения требует однократного подтверждения, введённого человеком.

Осталось:
- Разработать надёжную границу аутентификации и авторизации host до подключения реального провайдера.
- Создать понятный и доступный интерфейс подтверждения значимых действий.
- Проверить аутентификацию доверенного host и все будущие точки входа UI/плагинов/сервисов до расширения доступа. Производственный каталог разрешений реализован и проверяется при загрузке, выдаче, отзыве и проверке прав; неизвестные идентификаторы отклоняются.
- Продолжать проверять обходы при появлении новых точек входа UI, плагинов и сервисов.

### Этап 5 — Планирование и выполнение нескольких задач (отложено)

Будущий планировщик сможет разделять независимые задачи для параллельной работы, выстраивать зависимые последовательности, объединять результаты и проверять противоречия. Ему потребуются предварительный просмотр действий, отмена, тайм-ауты, ограничения ресурсов, аудит и явное подтверждение значимых операций. Этот этап намеренно не входит в первый этап LLM Ready.

### Этап 6 — Независимая от провайдера граница LLM (v1 реализована; инфраструктурный рубеж LLM Ready достигнут)

Реализовано:
- Клиент и приватный реестр провайдеров, независимые от конкретной модели.
- Проверка запросов и ответов, тайм-ауты, отмена и нормализованные ошибки.
- Зарегистрированы адаптеры Mock, Ollama и OpenAI-compatible; сетевые провайдеры по умолчанию выключены.
- Ограниченная текстовая сессия диалога с хранением истории в памяти процесса.
- Запросы инструментов от модели считаются недоверенными предложениями и не выполняются LLM-клиентом.
- Список инструментов только для чтения привязан к исходному запросу и проверяется по тому же списку объявлений.
- По умолчанию LLM отключена; реальный провайдер, API-ключи и действующая сетевая интеграция отсутствуют.

Контрольная проверка:
- Подготовленный актуальный исходный снимок прошёл **569/569 локально на Windows** (вывод PowerShell пользователя) и **569/569 в Linux-среде**.
- GitHub Actions [№50645138427](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/50645138427) для коммита `469027f` подтвердил 569/569 на Ubuntu и 569/569 на Windows, без ошибок и пропусков. Для последующих коммитов документации требуется собственный CI.

### Этап 7 — Подключение реального LLM-провайдера (не начат)

Начинать только после того, как:
- проверены границы аутентификации и авторизации host;
- понятны интерфейс подтверждения и поведение отмены;
- удовлетворительно проверены память Windows и надёжность работы с файлами;
- изучены условия провайдера, конфиденциальность, лицензия модели, расходы и способ хранения секретов;
- пользователь явно выбрал провайдера и согласился на подключение.

Адаптеры провайдеров не должны получать прямой доступ к внутренним объектам памяти, разрешений или действий. Перед внешними запросами необходимо раскрывать передаваемые данные. По возможности должна сохраняться возможность локального провайдера с учётом оборудования и лицензий моделей.

### Этап 8 — Создание текстов и творческая помощь (будущий необязательный модуль)

Исследовать написание текстов, стихов, историй, редактирование, перевод, генерацию идей и структурированных черновиков. Модуль должен различать пользовательский материал и предложения модели, соблюдать авторские права и условия моделей, поддерживать настройки содержания и не обещать, что созданный текст автоматически свободен от прав третьих лиц.

### Этап 9 — Генерация и понимание изображений (будущий необязательный модуль)

Отдельно оценить локальные и внешние модели изображений. Документировать лицензии моделей, требования к оборудованию, конфиденциальность входных и выходных данных, меры безопасности, происхождение материалов и ограничения в отношении реальных людей, несовершеннолетних и материалов, защищённых авторским правом. Модуль должен быть независимым и отключаемым.

### Этап 10 — Аудио и речь (будущий необязательный модуль)

Изучить распознавание речи, синтез речи и генерацию аудио как отдельные возможности. Нужны видимые индикаторы записи, управляемый пользователем доступ к микрофону, согласие перед записью других людей, возможность локального удаления и защита от выдачи себя за другого человека и обманного клонирования голоса.

### Этап 11 — Видео (будущий необязательный модуль)

Рассматривать понимание и генерацию видео как ресурсоёмкие возможности с отдельными лицензиями. Требовать ясного раскрытия исходных материалов, места обработки, расхода ресурсов и синтетического характера результата. Предусмотреть защиту от обманной имитации личности и материалов без согласия участников.

### Этап 12 — Обучение, доступность и поддержка пользователей (будущий этап проектирования и оценки)

Возможные направления:
- учебный режим, который объясняет ход решения и помогает понять материал, а не просто выполняет домашнюю работу вместо ученика;
- соответствующий возрасту язык и настройки под присмотром родителей или учителей для младших пользователей;
- доступный размер текста, контрастность, голосовые возможности, простая навигация и повторяемые инструкции;
- уважительный и простой режим для пожилых людей, включая ветеранов;
- ясное обозначение неопределённости, проверка источников и направление к доверенным людям или официальным службам по медицинским, юридическим, финансовым вопросам, льготам и чрезвычайным ситуациям.

Детский режим пока не реализован. Его нельзя называть пригодным для самостоятельного использования, пока не проведена отдельная проверка безопасности, конфиденциальности и соответствия возрасту. Специальный режим доступности для пожилых пользователей также пока не реализован и не проверен с участием пользователей. Помощник не должен выдавать себя за родственника, ветерана, учителя, медицинского работника или государственного служащего.

### Этап 13 — Сопровождение публичного репозитория и управление сообществом (репозиторий открыт; работа продолжается)

Репозиторий уже открыт. Для дальнейшего сопровождения публичного проекта необходимо:
- проверить все ветки, теги и доступную Git-историю на наличие секретов, личных данных, приватных архивов и материалов, которые не должны публиковаться;
- проверить лицензии и происхождение компонентов, включая транзитивные зависимости и материалы моделей;
- убедиться, что процедуры сообщений об уязвимостях и модерации действительно работают;
- проверить ссылки документации, равнозначность языковых версий, инструкции установки и поддерживаемые платформы;
- запустить CI для точного коммита, предназначенного к публикации;
- поддерживать понятный журнал изменений и заметки к релизам.

Действующая Apache 2.0 разрешает широкое повторное использование и распространение при соблюдении её условий, но не требует от производных проектов публиковать свои изменения. Не менять лицензию проекта без отдельного явного решения.

## Related documents / Связанные документы

- [Public Project Policy / Политика открытого проекта](PUBLIC_PROJECT_POLICY.md)
- [Public Release Checklist / Контрольный список публичного выпуска](PUBLIC_RELEASE_CHECKLIST.md)
- [Accessibility and Assistive Use / Доступность и помощь пользователям](ACCESSIBILITY_AND_ASSISTIVE_USE.md)
- [Assistant Behaviour Guidelines / Принципы поведения помощника](ASSISTANT_BEHAVIOUR_GUIDELINES.md)
- [Documentation Standard / Стандарт документации](DOCUMENTATION_STANDARD.md)
- [Safety Notes / Правила безопасности](SAFETY.md)
- [Getting Started / Начало работы](GETTING_STARTED.md)
