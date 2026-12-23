# Политика безопасности / Security Policy

## 🇷🇺 Русский

### Поддерживаемые версии

Kapuna_Core находится в активной разработке. Стабильный релиз пока не опубликован.

| Версия | Поддержка |
| ------- | --------- |
| Ветка `main` | Проверка сообщений об уязвимостях |
| Предварительные версии | По мере возможностей |
| Старые снимки проекта | Поддержка не гарантируется |

### Сообщение об уязвимости

Если вы обнаружили потенциальную уязвимость безопасности в Kapuna_Core, пожалуйста, сообщите о ней конфиденциально.

**Не публикуйте подробности уязвимостей в открытых Issues или Discussions.**

Пока отдельный канал для сообщений об уязвимостях не настроен, свяжитесь с владельцем репозитория через GitHub, используя приватный способ связи. Дополнительный порядок описан в [процессе релизов и безопасности](docs/En/En_RELEASE_AND_SECURITY_PROCESS.md).

По возможности укажите:
- Краткое и понятное описание проблемы.
- Затронутый компонент или файл.
- Шаги для воспроизведения проблемы.
- Возможные последствия.

Пожалуйста, предоставьте сопровождающим разумное время для изучения сообщения и ответа.

Сообщения будут рассмотрены, их влияние будет оценено, после чего будет принято решение об исправлении или дополнительных мерах безопасности.

### Захват рабочего стола и Vision

Просмотр рабочего стола выполняется только по явной CLI-команде `экран посмотреть`. Разрешение `desktop.capture` не выдаётся конфигурацией по умолчанию; команда `экран разрешить` выдаёт его только до завершения текущего процесса. Снимок хранится во временном каталоге, удаляется после обработки и не записывается в журналы или память. Фоновый захват и управление мышью/клавиатурой не реализованы. Содержимое экрана и визуальные описания считаются недоверенными данными.

### Граница доверенного actor context

Строковое значение actor или связанный с ним контекст — это метка для маршрутизации и аудита, а не криптографическая аутентификация и не доказательство личности вызывающего субъекта. Код, который может самостоятельно сформировать такой контекст, потенциально может подделать метку. Доверенный host/composition root обязан установить аутентифицированного субъекта на внешней границе и не позволять недоверенному вызывающему коду самостоятельно назначать себе доверенный actor. Проверка строки actor сама по себе не заменяет эту границу.

### Область действия

Эта политика распространяется на репозиторий Kapuna_Core.

Kapuna_Core является независимым проектом и должен оставаться изолированным от Mukku_Core, включая исходный код, конфигурацию, память и документацию.

### Ответственное раскрытие информации

Просим не раскрывать сведения об уязвимостях публично до того, как сопровождающие получат разумную возможность изучить проблему и принять необходимые меры.

---

## 🇬🇧 English

### Supported Versions

Kapuna_Core is currently under active development. No stable release has been published yet.

| Version | Support |
| ------- | ------- |
| `main` branch | Vulnerability reports are reviewed |
| Pre-release versions | Best-effort support |
| Older snapshots | Support is not guaranteed |

### Reporting a Vulnerability

If you discover a potential security vulnerability in Kapuna_Core, please report it privately.

**Do not publish vulnerability details in public Issues or Discussions.**

Until a dedicated vulnerability reporting channel is configured, contact the repository owner through GitHub using a private communication method. See the [release and security process](docs/En/En_RELEASE_AND_SECURITY_PROCESS.md) for additional guidance.

Where possible, include:
- A clear description of the issue.
- The affected component or file.
- Steps to reproduce the issue.
- The potential impact.

Please allow maintainers reasonable time to investigate the report and respond.

Reports will be reviewed and their impact assessed. The maintainers will then determine whether a fix or additional security measures are required.

### Desktop Capture and Vision

Desktop viewing is available only through the explicit `экран посмотреть` CLI command. The `desktop.capture` permission is not granted by default; `экран разрешить` grants it only for the current process. Screenshots are held in a temporary directory, removed after processing, and are not written to logs or memory. Background capture and mouse/keyboard control are not implemented. Screen contents and visual descriptions are treated as untrusted data.

### Trusted actor-context boundary

A string actor value or related context is a routing and audit label, not cryptographic authentication and not proof of the caller's identity. Code that can construct the context may be able to forge the label. The trusted host/composition root must establish the authenticated principal at the outer boundary and must not allow untrusted callers to assign themselves a trusted actor. Checking the actor string alone does not provide that boundary.

### Scope

This policy applies to the Kapuna_Core repository.

Kapuna_Core is an independent project and must remain isolated from Mukku_Core, including its source code, configuration, memory, and documentation.

### Responsible Disclosure

Please do not publicly disclose vulnerability details until the maintainers have had a reasonable opportunity to investigate the issue and take appropriate action.
