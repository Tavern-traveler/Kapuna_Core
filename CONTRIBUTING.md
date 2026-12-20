# Contributing / Участие в проекте

## English

Thank you for your interest in Kapuna_Core. The project is experimental, so small, reviewable contributions are especially valuable.

### Before opening a change

1. Read the [README](README.md), [Getting Started](GETTING_STARTED.md), [Safety Notes](SAFETY.md), and [Code of Conduct](CODE_OF_CONDUCT.md).
2. Check existing Issues and Pull Requests to avoid duplicating work.
3. Keep changes focused. Explain the problem and the intended behaviour.
4. Do not include real credentials, personal runtime memory, private logs, local archives, or machine-specific absolute paths.
5. Check the licence and provenance of every third-party dependency, model, dataset, media asset, and code sample before adding it. Follow [THIRD_PARTY_MATERIALS_POLICY_RU_EN.md](THIRD_PARTY_MATERIALS_POLICY_RU_EN.md), update [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), preserve required upstream notices, and do not imply that third-party work was authored by this project.
6. Follow the [DCO contribution process](CONTRIBUTOR_DCO_RU_EN.md). Young contributors are welcome subject to the [Young Contributors Policy](MINOR_CONTRIBUTORS_POLICY_RU_EN.md) and platform rules.

### Free and open development

Kapuna_Core is intended to remain free to use, self-host, inspect, modify, and improve under the Apache License 2.0. The project does not require a paid subscription, account, hosted service, or feature unlock to use its own core. Optional third-party providers, models, hosting, storage, or hardware may have separate costs and terms; disclose those clearly and never present them as a mandatory Kapuna_Core payment.

Contributions submitted for inclusion are offered under Apache License 2.0 as described by that licence; contributors retain their copyright. Do not submit material you do not have the right to license. Contributions must not add hidden telemetry, forced cloud accounts, artificial feature locks, or undisclosed data collection. Any optional remote service must be disabled or clearly opt-in by default, documented in both languages, and accompanied by a privacy and security review.

### Development checks

Use Node.js 22 or later.

```sh
npm ci
npm test
```

If you change documentation, keep Russian and English sections semantically equivalent. All `*_info.txt` guides must contain Russian text and an explicit English section. The automated test suite checks the presence of both languages; reviewers must still check semantic parity.

### DCO sign-off

Sign off each commit intended for inclusion with `git commit -s`. The DCO process records contributor certification; it does not transfer copyright. See [CONTRIBUTOR_DCO_RU_EN.md](CONTRIBUTOR_DCO_RU_EN.md). Do not claim that automated DCO enforcement is enabled unless it has actually been configured.

### Pull requests

- Use a clear title in English and Russian.
- Describe the change in both languages.
- List tests actually run and their results.
- Call out breaking changes, security implications, data migrations, external services, and platform-specific limitations.
- Do not merge a change merely because the test count increased; review what the tests assert.

## Русский

Спасибо за интерес к Kapuna_Core. Проект экспериментальный, поэтому особенно полезны небольшие изменения, которые легко проверить и обсудить.

### Перед отправкой изменений

1. Прочитайте [README](README.md), [руководство для начинающих](GETTING_STARTED.md), [правила безопасности](SAFETY.md) и [кодекс сообщества](CODE_OF_CONDUCT.md).
2. Проверьте существующие Issues и Pull Requests, чтобы не дублировать работу.
3. Делайте изменения целевыми. Объясняйте проблему и ожидаемое поведение.
4. Не добавляйте реальные учётные секреты, личные данные рабочей памяти, приватные журналы, локальные архивы или абсолютные пути конкретного компьютера.
5. Проверяйте лицензию и происхождение каждой сторонней зависимости, модели, выборки данных, медиаматериала и примера кода. Следуйте [политике сторонних материалов](THIRD_PARTY_MATERIALS_POLICY_RU_EN.md), обновляйте [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), сохраняйте обязательные уведомления авторов и не создавайте впечатление, будто сторонняя работа принадлежит этому проекту.
6. Соблюдайте [порядок внесения вкладов с DCO](CONTRIBUTOR_DCO_RU_EN.md). Участие несовершеннолетних приветствуется при соблюдении [политики их участия](MINOR_CONTRIBUTORS_POLICY_RU_EN.md) и правил платформы.

### Свободная и открытая разработка

Kapuna_Core задуман как бесплатный проект, который можно использовать, самостоятельно развёртывать, изучать, изменять и улучшать на условиях Apache License 2.0. Для использования самого ядра не требуется платная подписка, аккаунт, облачный сервис или покупка разблокировки функций. У сторонних провайдеров, моделей, хостинга, хранилищ и оборудования могут быть отдельные расходы и условия; их необходимо ясно описывать и никогда не выдавать за обязательную оплату Kapuna_Core.

Вклады, отправленные для включения в проект, предоставляются на условиях Apache License 2.0 в соответствии с этой лицензией; авторы сохраняют свои авторские права. Не отправляйте материалы, на лицензирование которых у вас нет прав. В изменения нельзя добавлять скрытую телеметрию, обязательные облачные аккаунты, искусственные блокировки функций или нераскрытый сбор данных. Любой необязательный удалённый сервис по умолчанию должен быть отключён или явно включаться пользователем, документироваться на обоих языках и проходить проверку конфиденциальности и безопасности.

### Проверки разработки

Используйте Node.js версии 22 или новее.

```sh
npm ci
npm test
```

При изменении документации сохраняйте смысловую равнозначность русской и английской версий. Все справки `*_info.txt` должны содержать русский текст и явно обозначенный английский раздел. Автоматический набор тестов проверяет наличие обоих языков; смысловую равнозначность всё равно должны проверять сопровождающие.

### Подтверждение DCO

Подписывайте каждый коммит, предназначенный для включения в проект, командой `git commit -s`. Процесс DCO фиксирует подтверждение участника и не передаёт авторские права. См. [CONTRIBUTOR_DCO_RU_EN.md](CONTRIBUTOR_DCO_RU_EN.md). Не утверждайте, что автоматическая проверка DCO включена, пока она действительно не настроена.

### Pull Requests

- Используйте понятное название на русском и английском языках.
- Описывайте изменения на обоих языках.
- Перечисляйте только те тесты, которые действительно запускались, и их результаты.
- Отмечайте несовместимые изменения, последствия для безопасности, миграции данных, внешние сервисы и ограничения отдельных платформ.
- Не считайте изменение успешным только потому, что увеличилось количество тестов; проверяйте, что именно они подтверждают.
