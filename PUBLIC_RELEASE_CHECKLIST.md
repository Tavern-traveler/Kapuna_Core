# Public project review and maintenance checklist / Проверка и сопровождение публичного проекта

**Repository status / Статус репозитория:** Public / Публичный  
**Default branch / Основная ветка:** `main`  
**Current main branch / Текущая ветка main:** [main](https://github.com/Tavern-traveler/Kapuna_Core/tree/main); verified runtime/source/test baseline `ff718147f4c3ed909dc1562c19133a7e0d12c94c` (the subsequent changes are documentation-only).
**Last reviewed / Последняя проверка:** 2026-12-22

This is a continuing maintenance checklist, not a claim that every security, legal, accessibility, or release review is complete. Checked items are limited to facts verified for the stated checkpoint. Revisit it whenever source code, dependencies, repository settings, or public-facing features change.

Это постоянный список сопровождения, а не утверждение, что завершены все проверки безопасности, лицензий, доступности или выпуска. Отмечены только факты, подтверждённые для указанной контрольной точки. Пересматривайте список при изменении кода, зависимостей, настроек репозитория или публичных функций.

## English

### 1. Confirmed repository and CI facts
- [x] Repository visibility is public; `main` is the default branch.
- [x] Remote branch inventory checked on 2026-12-22: `main`, `docs/public-readiness-refresh`, `docs/stage1-documentation-reconciliation`, and `fix/karina-khitory-name` exist. PR #13 merged the documentation branch into main; that remote branch remains present and is not the active development branch. The two older non-main branches (`docs/public-readiness-refresh` and `fix/karina-khitory-name`) diverge from current main and require maintainer review; they were not merged or deleted. The third non-main branch is the documentation branch merged by PR #13 and retained remotely.
- [x] The GitHub Branch API currently reports `main` as protected. Detailed protection/ruleset settings could not be read with the available integration permissions.
- [x] GitHub Actions [#50645138427](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/50645138427) for commit `469027f` passed 569/569 tests on Ubuntu and 569/569 on Windows, with zero failures and zero skipped tests.
- [x] Previous completed exact-head CI before this documentation-only follow-up: [Tests #424](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51110069418) passed 657/657 on Ubuntu and Windows, with 0 failures and 0 skipped tests, for main commit `922b9caad7090689affc649bf0f3e1d0438c8ff3`. Runtime/source/test baseline `ff718147f4c3ed909dc1562c19133a7e0d12c94c` was separately verified by Tests #421.
- [ ] Run and review CI for each subsequent source or documentation commit before calling that later commit verified.

### 2. Security and privacy — continuing review
- [ ] Re-run secret scanning on the current tree and the complete Git history reachable from public refs.
- [ ] Review deleted historical files and reachable tags/refs for credentials, personal data, private archives, runtime memory, and logs.
- [ ] Reconfirm repository permissions, branch-protection details, Actions permissions, Dependabot, and vulnerability-reporting settings.
- [ ] Confirm runtime memory, logs, backups, archives, local model weights, and provider credentials remain excluded from Git.
- [ ] Review provider data flows and consent before enabling any external service.

### 3. Licensing and provenance
- [ ] Reconcile `THIRD_PARTY_NOTICES.md` with the current lockfile whenever dependencies change.
- [ ] Review direct and transitive dependency licences after dependency updates.
- [ ] Review provenance and licence terms before adding model weights, datasets, voices, images, fonts, or media.
- [ ] Preserve upstream notices and distinguish project-authored material from third-party material.

### 4. Children, older adults, and accessibility
- [x] Documentation distinguishes independent use of the experimental assistant by children from minors' participation as contributors.
- [x] Documentation states that no child-facing mode is implemented or approved for unsupervised use.
- [x] Older adults and veterans are described as future accessibility audiences, not as users of an existing dedicated mode.
- [ ] Before any child-facing release, complete age-appropriate design, child-safety, privacy, data-minimisation, and guardian/teacher-control reviews.
- [ ] Before claiming older-adult accessibility, conduct usability testing with older adults and review readability, contrast, navigation, speech controls, error recovery, and respectful non-infantilising interaction.
- [ ] Test learning and accessibility features with representative users; document limitations and escalation to trusted human support.
- [ ] Do not present the assistant as a substitute for medical, legal, financial, emergency, care, or other professional services.

### 5. Bilingual documentation
- [ ] Review Russian/English semantic parity for every human-facing document changed in a pull request.
- [ ] Run the bilingual `*_info.txt` documentation test and review files it does not cover.
- [ ] Check internal links, command examples, paths, and platform-specific instructions in both languages.
- [ ] Keep implemented, experimental, planned, and unavailable features clearly separated in both languages.

### 6. Release and change management
- [ ] Run `npm ci` and `npm test` on the exact candidate commit.
- [ ] Require green CI on Ubuntu and Windows for that exact commit.
- [ ] Review warnings, skipped tests, dependency changes, and known limitations.
- [ ] Update changelog, checkpoint manifest, roadmap, and file index when their facts change.
- [ ] Publish a tagged stable release only after release-specific checks and user-facing documentation are complete.

## Русский

### 1. Подтверждённые сведения о репозитории и CI
- [x] Репозиторий публичный; основная ветка — `main`.
- [x] Инвентаризация удалённых веток от 2026-12-22: существуют `main`, `docs/public-readiness-refresh`, `docs/stage1-documentation-reconciliation` и `fix/karina-khitory-name`. PR #13 объединил документационную ветку в main; ветка остаётся на сервере и не используется для текущей разработки. Две старые ветки помимо main (`docs/public-readiness-refresh` и `fix/karina-khitory-name`) расходятся с текущей main и требуют проверки сопровождающим; они не объединялись и не удалялись. Третья немейн-ветка — документационная, уже объединённая через PR #13 и оставленная на сервере.
- [x] GitHub Branch API сейчас сообщает, что `main` защищена. Подробные настройки защиты/rulesets прочитать не удалось из-за ограничений прав интеграции.
- [x] GitHub Actions [№50645138427](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/50645138427) для коммита `469027f` прошёл успешно: 569/569 тестов на Ubuntu и 569/569 на Windows, ошибок и пропусков — ноль.
- [x] Последний завершённый точный CI перед этим документационным обновлением: [Tests #424](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51110069418) прошёл 657/657 на Ubuntu и 657/657 на Windows, ошибок и пропусков нет, для коммита main `922b9caad7090689affc649bf0f3e1d0438c8ff3`. База runtime/исходников/тестов `ff718147f4c3ed909dc1562c19133a7e0d12c94c` отдельно проверена Tests #421.
- [ ] Запускать и проверять CI для каждого следующего коммита с кодом или документацией, прежде чем называть именно его проверенным.

### 2. Безопасность и конфиденциальность — постоянная проверка
- [ ] Повторно выполнить поиск секретов в текущем дереве и во всей Git-истории, доступной через публичные ссылки.
- [ ] Проверить удалённые исторические файлы и все доступные теги/ссылки на учётные секреты, личные данные, приватные архивы, рабочую память и журналы.
- [ ] Повторно проверить права доступа к репозиторию, параметры защиты ветки, разрешения Actions, Dependabot и настройки сообщений об уязвимостях.
- [ ] Подтвердить, что рабочая память, журналы, резервные копии, архивы, локальные веса моделей и секреты провайдеров по-прежнему исключены из Git.
- [ ] Проверять потоки данных и согласие пользователя до включения любого внешнего сервиса.

### 3. Лицензии и происхождение материалов
- [ ] Сверять `THIRD_PARTY_NOTICES.md` с текущим lockfile при каждом изменении зависимостей.
- [ ] Проверять лицензии прямых и транзитивных зависимостей после обновления пакетов.
- [ ] Проверять происхождение и лицензии весов моделей, наборов данных, голосов, изображений, шрифтов и медиа до их добавления.
- [ ] Сохранять уведомления исходных авторов и отделять материалы проекта от сторонних.

### 4. Дети, пожилые люди и доступность
- [x] Документация различает самостоятельное использование экспериментального помощника детьми и участие несовершеннолетних в разработке.
- [x] Указано, что детский режим пока не реализован и не одобрен для самостоятельного использования.
- [x] Пожилые люди и ветераны обозначены как будущая аудитория доступных функций, а не как пользователи готового специального режима.
- [ ] До выпуска функций для детей провести адаптацию по возрасту и отдельные проверки детской безопасности, конфиденциальности, минимизации данных и контроля родителей/учителей.
- [ ] До заявления о доступности для пожилых людей провести тестирование с их участием и проверить читаемость, контрастность, навигацию, голосовые элементы управления, восстановление после ошибок и уважительный стиль общения без инфантилизации.
- [ ] Проверять учебные функции и доступность с участием подходящих пользователей; документировать ограничения и передачу сложных случаев доверенным людям.
- [ ] Не представлять помощника как замену медицинским, юридическим, финансовым, экстренным, социальным или другим профессиональным службам.

### 5. Двуязычная документация
- [ ] Проверять смысловую равнозначность русской и английской версий каждого пользовательского документа, изменённого в pull request.
- [ ] Запускать тест двуязычности справок `*_info.txt` и отдельно проверять документы, которые этот тест не охватывает.
- [ ] Проверять внутренние ссылки, примеры команд, пути и инструкции для платформ на обоих языках.
- [ ] Чётко разделять реализованные, экспериментальные, планируемые и недоступные функции в обеих языковых версиях.

### 6. Выпуски и управление изменениями
- [ ] Выполнять `npm ci` и `npm test` на точном коммите-кандидате.
- [ ] Требовать успешный CI на Ubuntu и Windows именно для этого коммита.
- [ ] Проверять предупреждения, пропущенные тесты, изменения зависимостей и известные ограничения.
- [ ] Обновлять журнал изменений, манифест контрольной точки, дорожную карту и каталог файлов при изменении соответствующих сведений.
- [ ] Публиковать стабильный релиз с тегом только после выполнения проверок конкретного релиза и подготовки пользовательской документации.
