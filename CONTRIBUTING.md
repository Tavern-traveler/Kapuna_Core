# Contributing / Участие в проекте

## English

Thank you for your interest in Kapuna_Core. The project is experimental, so small, reviewable contributions are especially valuable.

### Before opening a change

1. Read the [README](README.md), [Getting Started](GETTING_STARTED.md), [Safety Notes](SAFETY.md), and [Code of Conduct](CODE_OF_CONDUCT.md).
2. Check existing Issues and Pull Requests to avoid duplicating work.
3. Keep changes focused. Explain the problem and the intended behaviour.
4. Do not include real credentials, personal runtime memory, private logs, local archives, or machine-specific absolute paths.
5. Do not add donor research archives, copied third-party source, or attribution claims without a separate licensing and provenance review.

### Development checks

Use Node.js 22 or later.

```sh
npm ci
npm test
```

If you change documentation, keep Russian and English sections semantically equivalent. All `*_info.txt` guides must contain Russian text and an explicit English section. The automated test suite checks this rule.

### Pull requests

- Use a clear title in English and Russian.
- Describe the change in both languages.
- List tests actually run and their results.
- Call out breaking changes, security implications, data migrations, and platform-specific limitations.
- Do not merge a change merely because the test count increased; review what the tests assert.

## Русский

Спасибо за интерес к Kapuna_Core. Проект экспериментальный, поэтому особенно полезны небольшие изменения, которые легко проверить и обсудить.

### Перед отправкой изменений

1. Прочитайте [README](README.md), [руководство для начинающих](GETTING_STARTED.md), [правила безопасности](SAFETY.md) и [кодекс сообщества](CODE_OF_CONDUCT.md).
2. Проверьте существующие Issues и Pull Requests, чтобы не дублировать работу.
3. Делайте изменения целевыми. Объясняйте проблему и ожидаемое поведение.
4. Не добавляйте реальные учётные секреты, личные данные рабочей памяти, приватные журналы, локальные архивы или абсолютные пути конкретного компьютера.
5. Не добавляйте исследовательские архивы сторонних проектов, скопированный чужой исходный код или утверждения об авторстве без отдельной проверки лицензии и происхождения.

### Проверки разработки

Используйте Node.js версии 22 или новее.

```sh
npm ci
npm test
```

При изменении документации сохраняйте смысловую равнозначность русской и английской версий. Все справки `*_info.txt` должны содержать русский текст и явно обозначенный английский раздел. Автоматический набор тестов проверяет это правило.

### Pull Requests

- Используйте понятное название на русском и английском языках.
- Описывайте изменения на обоих языках.
- Перечисляйте только те тесты, которые действительно запускались, и их результаты.
- Отмечайте несовместимые изменения, последствия для безопасности, миграции данных и ограничения отдельных платформ.
- Не считайте изменение успешным только потому, что увеличилось количество тестов; проверяйте, что именно они подтверждают.
