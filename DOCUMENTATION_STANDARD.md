# Documentation Standard / Стандарт документации

## Purpose / Назначение

**English:** This standard makes Kapuna_Core understandable to readers who speak Russian or English, including beginners. Documentation must explain what a file or component does, why it exists, how it is used, its dependencies, safety boundaries, and any important limitations.

**Русский:** Этот стандарт делает Kapuna_Core понятным читателям, говорящим на русском или английском, в том числе новичкам. Документация должна объяснять назначение файла или компонента, причину его существования, способы использования, зависимости, границы безопасности и важные ограничения.

## Required languages / Обязательные языки

**English:**
- Human-facing documentation must contain both Russian and English versions.
- The two versions must communicate equivalent facts, warnings, examples, and limitations.
- A short summary in one language is not an adequate replacement for a detailed explanation in the other.
- Separate language files are acceptable only when each file clearly links to its counterpart and the project navigation makes both versions easy to find.
- File names, code identifiers, commands, configuration keys, API names, and protocol values must remain exact when translating them would break compatibility.

**Русский:**
- Документация, предназначенная для людей, должна содержать версии на русском и английском языках.
- Обе версии должны передавать равнозначные факты, предупреждения, примеры и ограничения.
- Краткое резюме на одном языке не заменяет подробное объяснение на другом.
- Отдельные языковые файлы допустимы только при наличии явных ссылок друг на друга и понятной навигации между версиями.
- Имена файлов, идентификаторы кода, команды, ключи конфигурации, имена API и значения протоколов должны сохраняться без изменений, если их перевод нарушит совместимость.

## Minimum content for file guides / Минимальное содержание справки к файлу

**English:** Where applicable, a file guide should include:
1. File path and purpose.
2. Responsibilities and non-responsibilities.
3. Main exports, functions, classes, or configuration fields.
4. Inputs, outputs, side effects, and dependencies.
5. How the file interacts with neighbouring components.
6. Security and privacy considerations.
7. Usage examples and verification commands.
8. Known limitations and links to related documentation.

**Русский:** Когда это применимо, справка к файлу должна включать:
1. Путь к файлу и его назначение.
2. Обязанности и то, за что файл не отвечает.
3. Основные экспорты, функции, классы или поля конфигурации.
4. Входные данные, результаты, побочные эффекты и зависимости.
5. Взаимодействие с соседними компонентами.
6. Вопросы безопасности и конфиденциальности.
7. Примеры использования и команды проверки.
8. Известные ограничения и ссылки на связанную документацию.

## Accuracy and maintenance / Точность и сопровождение

**English:** Documentation must describe the current implementation, not an earlier checkpoint or a planned feature as if it already existed. State whether a behaviour is implemented, tested, experimental, planned, or unavailable. Never claim that tests, CI, security reviews, or platform checks passed unless the corresponding result was actually observed.

**Русский:** Документация должна описывать текущую реализацию, а не прежнюю контрольную точку или планируемую функцию так, будто она уже существует. Указывайте, реализовано ли поведение, проверено, экспериментально, запланировано или недоступно. Нельзя утверждать, что тесты, CI, проверки безопасности или платформ прошли успешно, если соответствующий результат фактически не был получен.

## Accessibility and safety / Доступность и безопасность

**English:** Use plain language, expand uncommon abbreviations on first use, provide safe defaults, and explain potentially destructive actions before showing commands. Do not include real credentials, personal runtime data, private logs, or machine-specific absolute paths in public documentation.

**Русский:** Используйте простой язык, расшифровывайте редкие сокращения при первом упоминании, выбирайте безопасные настройки по умолчанию и объясняйте потенциально разрушительные действия до показа команд. Не включайте в общедоступную документацию реальные секреты, личные рабочие данные, приватные журналы или абсолютные пути конкретного компьютера.

## Review checklist / Контрольный список

- [ ] Russian and English sections are both present. / Присутствуют разделы на русском и английском.
- [ ] Both versions are semantically equivalent. / Обе версии равнозначны по смыслу.
- [ ] File paths and technical identifiers are accurate. / Пути и технические идентификаторы указаны верно.
- [ ] Examples and commands match the current implementation. / Примеры и команды соответствуют текущей реализации.
- [ ] Safety warnings and limitations are included in both languages. / Предупреждения и ограничения присутствуют на обоих языках.
- [ ] No secrets or private runtime data are included. / Секреты и приватные рабочие данные отсутствуют.
