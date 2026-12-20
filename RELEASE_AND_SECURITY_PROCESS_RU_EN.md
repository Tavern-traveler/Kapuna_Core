# Release and Security Process / Процесс релизов и безопасности

## English

### Releases

When a release is ready, use GitHub Releases as the distribution record:

- create a version tag and release notes for the exact reviewed commit;
- list changes, known limitations, compatibility notes, and third-party requirements;
- publish SHA-256 checksums for release archives;
- keep `CHANGELOG_PREP.md` or the maintained changelog accurate;
- do not describe an unverified build or unpublished release as released.

A release must not be published until the release checklist, applicable tests, dependency review, and privacy/security checks are complete. This document describes the intended process; it does not claim that a public release or checksum publication has already occurred.

### Security reports

Use GitHub's private vulnerability reporting or Security Advisories when enabled for the repository. Until a private channel is available, follow the current instructions in [SECURITY.md](SECURITY.md). Do not ask reporters to disclose exploitable details in public issues.

Maintainers should acknowledge reports, assess impact, coordinate a fix, and publish an advisory when disclosure is appropriate. Do not publish sensitive exploit details before users have a reasonable opportunity to update.

## Русский

### Релизы

Когда версия будет готова, используйте GitHub Releases как официальный источник сведений о выпуске:

- создайте тег версии и описание релиза для конкретного проверенного коммита;
- перечислите изменения, известные ограничения, вопросы совместимости и требования сторонних компонентов;
- публикуйте контрольные суммы SHA-256 архивов релиза;
- поддерживайте `CHANGELOG_PREP.md` или актуальный журнал изменений;
- не называйте непроверенную сборку или неопубликованный выпуск состоявшимся релизом.

Релиз нельзя публиковать до завершения контрольного списка, необходимых тестов, проверки зависимостей, конфиденциальности и безопасности. Этот документ описывает предполагаемый процесс, а не утверждает, что публичный релиз или публикация контрольных сумм уже состоялись.

### Сообщения об уязвимостях

Используйте приватное сообщение об уязвимости GitHub или GitHub Security Advisories, когда эта возможность включена для репозитория. Пока приватный канал недоступен, следуйте действующим инструкциям в [SECURITY.md](SECURITY.md). Не просите сообщать детали, позволяющие использовать уязвимость, в публичных Issues.

Сопровождающие должны подтвердить получение сообщения, оценить последствия, согласовать исправление и опубликовать уведомление, когда раскрытие станет уместным. Не публикуйте чувствительные детали эксплуатации до того, как пользователи получат разумную возможность обновиться.
