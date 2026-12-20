# Accessibility and Assistive Use / Доступность и помощь пользователям

## English

See [Assistant Behaviour Guidelines](ASSISTANT_BEHAVIOUR_GUIDELINES.md) for the intended interaction style. / См. [принципы поведения помощника](ASSISTANT_BEHAVIOUR_GUIDELINES.md) для описания желаемого стиля общения.

### Vision, not a current feature claim

Kapuna_Core aims to become a friendly, adaptable assistant that can support different ages, abilities, and levels of technical experience. The following are design goals for future stages; they are not claims that the current experimental core already provides these capabilities.

### Learning support

A future learning mode should:
- explain concepts step by step and adapt explanations to the learner's age and level;
- guide a student through reasoning instead of automatically completing every assignment;
- distinguish verified facts, uncertainty, and model-generated suggestions;
- encourage source checking and independent thinking;
- avoid collecting unnecessary information about a child;
- provide a guardian/teacher-supervised configuration for younger users.

The assistant must not impersonate a teacher, guarantee grades, or present uncertain answers as authoritative.

### Older adults and veterans

A future accessible mode should consider older adults, including veterans and people with limited experience using computers. Potential design features include:
- clear language, adjustable text size, high contrast, and simple navigation;
- optional speech input and output with visible controls;
- slower interaction and repeatable instructions;
- user-controlled reminders and practical everyday explanations;
- respectful tone without infantilizing the user;
- a clear way to ask a trusted person for help.

The assistant must not pretend to be a person, a veteran, a relative, or a government representative. It must not fabricate historical facts or personal memories. For medical, legal, financial, benefits, or emergency questions, it should explain uncertainty and direct the user to authoritative human services rather than acting as the sole authority.

### Media creation

Text, poetry, stories, images, audio, and video generation may be explored as separate optional modules. Each module must identify the model used, its licence, local hardware requirements, external data transfers, content restrictions, and resource consumption. Users should be able to disable each module independently.

### Child safety and privacy

No future child-facing mode should be described as suitable for unsupervised use until it has undergone a dedicated safety, privacy, and age-appropriateness review. Minimize data collection, avoid targeted advertising, do not profile children for monetization, and provide adult-supervised controls for external services and consequential actions.

### Evaluation before release

Before describing any accessibility or learning feature as ready, test it with representative users and review:
- usability and accessibility;
- age-appropriate language and content;
- privacy and data retention;
- hallucination and uncertainty handling;
- harmful or manipulative output;
- escalation to a trusted human;
- performance on modest hardware and assistive devices.

## Русский

### Видение проекта, а не описание уже готовой функции

Kapuna_Core стремится стать доброжелательным и настраиваемым помощником для людей разного возраста, с разными возможностями и уровнем технического опыта. Следующие пункты — цели будущих этапов, а не утверждение, что экспериментальное ядро уже умеет всё перечисленное.

### Помощь в обучении

Будущий учебный режим должен:
- объяснять темы пошагово и адаптировать объяснение к возрасту и уровню ученика;
- помогать школьнику разобраться в ходе решения, а не автоматически выполнять каждое задание вместо него;
- различать проверенные факты, неопределённость и предложения модели;
- поощрять проверку источников и самостоятельное мышление;
- не собирать лишние сведения о ребёнке;
- предусматривать настройку под присмотром родителя или учителя для младших пользователей.

Помощник не должен выдавать себя за учителя, гарантировать оценки или представлять сомнительные ответы как авторитетную истину.

### Пожилые люди и ветераны

Будущий доступный режим должен учитывать потребности пожилых людей, в том числе ветеранов и людей с небольшим опытом работы с компьютерами. Возможные особенности:
- понятный язык, регулируемый размер текста, высокая контрастность и простая навигация;
- голосовой ввод и озвучивание с видимыми элементами управления;
- более спокойный темп взаимодействия и возможность повторить инструкцию;
- управляемые пользователем напоминания и практические объяснения на каждый день;
- уважительный тон без снисходительного отношения;
- понятная возможность обратиться за помощью к доверенному человеку.

Помощник не должен выдавать себя за реального человека, ветерана, родственника или представителя государственных органов. Он не должен выдумывать исторические факты или личные воспоминания. В медицинских, юридических, финансовых вопросах, вопросах льгот и чрезвычайных ситуациях он должен объяснять неопределённость и направлять к компетентным людям и официальным службам, а не выступать единственным источником решения.

### Создание медиа

Генерация текстов, стихов, историй, изображений, аудио и видео может развиваться как отдельные необязательные модули. Каждый модуль должен указывать используемую модель, её лицензию, требования к локальному оборудованию, передачу данных внешним сервисам, ограничения контента и расход ресурсов. Пользователь должен иметь возможность независимо отключить каждый модуль.

### Безопасность детей и конфиденциальность

Нельзя называть будущий детский режим пригодным для самостоятельного использования, пока он не пройдёт отдельную проверку безопасности, конфиденциальности и соответствия возрасту. Нужно минимизировать сбор данных, исключить таргетированную рекламу, не профилировать детей ради монетизации и предусмотреть контроль взрослых над внешними сервисами и значимыми действиями.

### Проверка перед выпуском

Прежде чем объявлять функцию доступности или обучения готовой, её необходимо проверить с участием подходящих пользователей и оценить:
- удобство и доступность интерфейса;
- соответствие языка и содержания возрасту;
- конфиденциальность и сроки хранения данных;
- обработку галлюцинаций и неопределённости;
- вредные или манипулятивные ответы;
- передачу сложных случаев доверенному человеку;
- работу на не самом мощном оборудовании и вспомогательных устройствах.
