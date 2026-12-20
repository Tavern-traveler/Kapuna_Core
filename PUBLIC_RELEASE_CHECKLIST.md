# Public Release Checklist / Контрольный список публичного выпуска

## English

This checklist is a release gate, not a statement that the repository is already public. The repository must remain private until every applicable item is reviewed and approved by the maintainer.

### 1. Source and Git history

- [ ] Review the current source tree for credentials, tokens, private keys, personal data, runtime memory, logs, local archives, and workstation-specific paths.
- [ ] Review every branch, tag, release, and commit reachable from refs that will remain in the public repository.
- [ ] Review deleted files in history, not only the current working tree.
- [ ] Decide whether to publish a clean export/new public repository or perform an explicitly approved history rewrite.
- [ ] Do not force-push, delete backup refs, or change repository visibility without the maintainer's explicit approval.
- [ ] Confirm that no private research material or internal-only notes remain in public history.

### 2. Licensing and provenance

- [ ] Confirm the project licence and copyright notices.
- [ ] Review `THIRD_PARTY_NOTICES.md` against the exact lockfile.
- [ ] Check direct and transitive dependency licences.
- [ ] Review model, dataset, voice, image, font, and media licences before adding them.
- [ ] Preserve upstream notices and clearly distinguish original project work from third-party material.
- [ ] Confirm that contributor terms are clear and do not claim copyright assignment.

### 3. Security and privacy

- [ ] Run secret scanning on the current tree and the full history intended for publication.
- [ ] Verify that runtime memory, logs, backups, archives, and credentials are ignored and absent from history.
- [ ] Enable GitHub private vulnerability reporting or configure a reliable private reporting channel.
- [ ] Review repository permissions, branch protection, Actions permissions, and Dependabot settings.
- [ ] Verify that optional remote providers are disabled by default and disclose the data they receive.
- [ ] Check that no hidden telemetry, forced cloud account, subscription gate, or artificial feature lock has been introduced.

### 4. Documentation and accessibility

- [ ] Verify Russian/English semantic parity in human-facing documentation.
- [ ] Run the bilingual `*_info.txt` documentation test.
- [ ] Verify installation instructions on supported platforms.
- [ ] Clearly separate implemented, experimental, planned, and unavailable features.
- [ ] Explain hardware requirements, external provider costs, model licences, and privacy boundaries.
- [ ] Keep child-safety statements accurate; do not describe an experimental mode as suitable for unsupervised child use without dedicated evaluation.

### 5. Verification and publication

- [ ] Run `npm ci` and `npm test` on the exact candidate commit.
- [ ] Require green CI on Ubuntu and Windows for that exact commit.
- [ ] Review warnings, skipped tests, dependency changes, and known limitations.
- [ ] Update the changelog and checkpoint manifest.
- [ ] Publish a tagged release only after the release requirements are met.
- [ ] Make repository visibility public only after the history and privacy review is complete.

## Русский

Этот список является обязательным шлюзом выпуска, а не утверждением, что репозиторий уже открыт. Репозиторий должен оставаться приватным, пока сопровождающий не проверит и не подтвердит все применимые пункты.

### 1. Исходный код и Git-история

- [ ] Проверить текущее дерево исходников на наличие секретов, токенов, закрытых ключей, персональных данных, рабочей памяти, журналов, локальных архивов и путей конкретного компьютера.
- [ ] Проверить каждую ветку, тег, релиз и коммит, доступный через ссылки, которые останутся в публичном репозитории.
- [ ] Проверить удалённые файлы в истории, а не только текущее рабочее дерево.
- [ ] Выбрать между публикацией чистого экспорта/нового публичного репозитория и отдельно согласованной переписью истории.
- [ ] Не выполнять force-push, не удалять резервные ссылки и не менять видимость репозитория без явного согласия сопровождающего.
- [ ] Убедиться, что в публичной истории не осталось приватных исследовательских материалов и внутренних заметок.

### 2. Лицензии и происхождение материалов

- [ ] Подтвердить лицензию проекта и уведомления об авторстве.
- [ ] Сверить `THIRD_PARTY_NOTICES.md` с точным lockfile.
- [ ] Проверить лицензии прямых и транзитивных зависимостей.
- [ ] Проверять лицензии моделей, наборов данных, голосов, изображений, шрифтов и медиа до их добавления.
- [ ] Сохранять уведомления исходных авторов и ясно отделять оригинальные материалы проекта от сторонних.
- [ ] Убедиться, что условия участия разработчиков понятны и не подразумевают передачу авторских прав.

### 3. Безопасность и конфиденциальность

- [ ] Выполнить поиск секретов в текущем дереве и во всей истории, предназначенной для публикации.
- [ ] Убедиться, что рабочая память, журналы, резервные копии, архивы и учётные секреты исключены из Git и отсутствуют в истории.
- [ ] Включить GitHub Private Vulnerability Reporting или настроить надёжный приватный канал сообщений.
- [ ] Проверить права доступа к репозиторию, защиту веток, разрешения GitHub Actions и настройки Dependabot.
- [ ] Убедиться, что необязательные внешние провайдеры по умолчанию отключены и понятно описано, какие данные они получают.
- [ ] Проверить отсутствие скрытой телеметрии, принудительных облачных аккаунтов, обязательных подписок и искусственных блокировок функций.

### 4. Документация и доступность

- [ ] Проверить смысловую равнозначность русской и английской документации для пользователей.
- [ ] Запустить тест двуязычности справок `*_info.txt`.
- [ ] Проверить инструкции установки на поддерживаемых платформах.
- [ ] Чётко разделить реализованные, экспериментальные, планируемые и недоступные функции.
- [ ] Объяснить требования к оборудованию, стоимость внешних провайдеров, лицензии моделей и границы конфиденциальности.
- [ ] Сохранять точные предупреждения о безопасности детей; не объявлять экспериментальный режим пригодным для самостоятельного использования ребёнком без отдельной проверки.

### 5. Проверки и публикация

- [ ] Выполнить `npm ci` и `npm test` на точном коммите-кандидате.
- [ ] Требовать успешный CI на Ubuntu и Windows именно для этого коммита.
- [ ] Проверить предупреждения, пропущенные тесты, изменения зависимостей и известные ограничения.
- [ ] Обновить журнал изменений и манифест контрольной точки.
- [ ] Публиковать релиз с тегом только после выполнения требований выпуска.
- [ ] Открывать репозиторий публично только после завершения проверки истории и конфиденциальности.
