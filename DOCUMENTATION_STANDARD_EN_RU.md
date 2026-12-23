# Documentation Standard / Стандарт документации

[English version](#english-version) | [Русская версия](#русская-версия)

## English version

### Purpose

This standard makes Kapuna_Core understandable to readers who speak Russian or English, including beginners. Documentation must explain what a file or component does, why it exists, how it is used, its dependencies, safety boundaries, and important limitations.

### Required languages

- Human-facing documentation must contain both Russian and English versions unless the file is explicitly language-specific or is a standard legal/source artifact.
- The two versions must communicate equivalent facts, warnings, examples, steps, and limitations. A short summary in one language is not an adequate replacement for a detailed explanation in the other.
- Separate language files are acceptable only when each file clearly links to its counterpart and project navigation makes both versions easy to find.
- Put one complete language version first and the other complete version last; do not interleave paragraphs or alternate languages line by line. Add language navigation near the top.
- Exact technical material may remain unchanged in both versions: paths, identifiers, commands, code, configuration keys, API names, protocol values, hashes, URLs, and quoted source text.

### Minimum content for file guides

Where applicable, a file guide should include:
1. File path and purpose.
2. Responsibilities and non-responsibilities.
3. Main exports, functions, classes, or configuration fields.
4. Inputs, outputs, side effects, and dependencies.
5. How the file interacts with neighbouring components.
6. Security and privacy considerations.
7. Usage examples and verification commands.
8. Known limitations and links to related documentation.

### Accuracy and maintenance

Documentation must describe the current implementation, not an earlier checkpoint or a planned feature as if it already existed. State whether behaviour is implemented, tested, experimental, planned, or unavailable. Never claim that tests, CI, security reviews, or platform checks passed unless the corresponding result was actually observed.

### Accessibility and safety

Use plain language, expand uncommon abbreviations on first use, provide safe defaults, and explain potentially destructive actions before showing commands. Do not include real credentials, personal runtime data, private logs, or machine-specific absolute paths in public documentation.

### Review checklist

- [ ] Russian and English versions are both present where required.
- [ ] Both versions are semantically equivalent and occupy separate language blocks.
- [ ] One language version begins the document and the other completes it; language navigation is available near the top.
- [ ] File paths and technical identifiers are accurate.
- [ ] Examples and commands match the current implementation.
- [ ] Safety warnings and limitations are included in both languages.
- [ ] No secrets or private runtime data are included.

### File naming and language contract

- Human-facing information and file-guide documents use Markdown (.md). Do not create new .txt information guides.
- A filename ending in `_RU.md`, `_Ru.md`, or `.ru.md` means the document contains Russian prose only. Technical identifiers, commands, code, product names, and quoted source text may remain unchanged.
- A filename ending in `_EN.md`, `_En.md`, or `.en.md` means the document contains English prose only, with the same exception for exact technical identifiers and quoted source text.
- A filename marked `RU_EN`, `Ru_En`, `RU-EN`, or an equivalent bilingual marker must contain complete Russian and English versions. Each version must cover the same facts, steps, examples, warnings, and limitations. A translated title or short summary is not enough.
- Do not infer language compliance from filenames, headings, or a few Cyrillic characters. Review the actual prose in both sections.
- Update links and tests whenever a documentation file is renamed or its extension changes.

## Русская версия

### Назначение

Этот стандарт делает Kapuna_Core понятным читателям, говорящим на русском или английском языках, в том числе новичкам. Документация должна объяснять, что делает файл или компонент, зачем он нужен, как используется, от чего зависит, где проходят границы безопасности и какие ограничения важно учитывать.

### Обязательные языки

- Документация, предназначенная для людей, должна содержать версии на русском и английском языках, если файл явно не обозначен как одноязычный и не является стандартным юридическим или исходным артефактом.
- Обе версии должны передавать равнозначные факты, предупреждения, примеры, шаги и ограничения. Краткое резюме на одном языке не заменяет подробное объяснение на другом.
- Отдельные языковые файлы допустимы только при наличии явных ссылок друг на друга и понятной навигации между версиями.
- Сначала размещается одна полная языковая версия, в конце — вторая полная версия. Нельзя перемежать абзацы или чередовать языки построчно. В начале добавляется навигация между версиями.
- В обеих версиях без перевода могут оставаться точные технические элементы: пути, идентификаторы, команды, код, ключи конфигурации, имена API, значения протоколов, хеши, URL и цитаты исходного текста.

### Минимальное содержание справок к файлам

Когда это применимо, справка к файлу должна включать:
1. Путь к файлу и его назначение.
2. Обязанности файла и то, за что он не отвечает.
3. Основные экспорты, функции, классы или поля конфигурации.
4. Входные данные, результаты, побочные эффекты и зависимости.
5. Взаимодействие с соседними компонентами.
6. Вопросы безопасности и конфиденциальности.
7. Примеры использования и команды проверки.
8. Известные ограничения и ссылки на связанную документацию.

### Точность и сопровождение

Документация должна описывать текущую реализацию, а не прежнюю контрольную точку или планируемую функцию так, будто она уже существует. Указывайте, реализовано ли поведение, проверено, является экспериментальным, запланировано или недоступно. Нельзя утверждать, что тесты, CI, проверки безопасности или платформ прошли успешно, если соответствующий результат фактически не был получен.

### Доступность и безопасность

Используйте простой язык, расшифровывайте редкие сокращения при первом упоминании, выбирайте безопасные настройки по умолчанию и объясняйте потенциально разрушительные действия до показа команд. Не включайте в общедоступную документацию реальные секреты, личные рабочие данные, приватные журналы или абсолютные пути конкретного компьютера.

### Контрольный список

- [ ] Там, где это требуется, присутствуют обе языковые версии — русская и английская.
- [ ] Обе версии равнозначны по смыслу и размещены отдельными языковыми блоками.
- [ ] Одна языковая версия находится в начале документа, другая завершает его; вверху есть навигация между версиями.
- [ ] Пути и технические идентификаторы указаны верно.
- [ ] Примеры и команды соответствуют текущей реализации.
- [ ] Предупреждения и ограничения безопасности присутствуют на обоих языках.
- [ ] Секреты и приватные рабочие данные отсутствуют.

### Правила имён файлов и языков

- Информационные документы и справки к файлам, предназначенные для людей, ведутся в Markdown (.md). Новые информационные справки в .txt не создавать.
- Имя с окончанием `_RU.md`, `_Ru.md` или `.ru.md` означает, что основной текст документа должен быть только на русском языке. Технические идентификаторы, команды, код, названия продуктов и цитируемый исходный текст сохраняются без перевода.
- Имя с окончанием `_EN.md`, `_En.md` или `.en.md` означает, что основной текст документа должен быть только на английском языке; исключения для точных технических идентификаторов и цитат те же.
- Имя с маркировкой `RU_EN`, `Ru_En`, `RU-EN` или аналогичным двуязычным обозначением означает, что документ содержит полноценные версии на русском и английском. Каждая версия должна охватывать одинаковые факты, шаги, примеры, предупреждения и ограничения. Переведённого заголовка или краткого резюме недостаточно.
- Нельзя определять соответствие стандарту только по имени файла, заголовкам или нескольким кириллическим символам. Нужно проверять фактический текст обеих версий.
- При переименовании документа или смене расширения необходимо обновлять ссылки и тесты.
