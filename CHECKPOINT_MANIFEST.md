# Checkpoint Manifest / Манифест контрольной точки

Date / Дата: 2026-12-20

## Current GitHub state / Текущее состояние GitHub

- Repository / Репозиторий: https://github.com/Tavern-traveler/Kapuna_Core
- Visibility at the time of this check / Видимость на момент проверки: **private / приватный**. This repository has not yet been made publicly accessible. / Репозиторий пока не открыт для публичного доступа.
- Base branch / Основная ветка: `main`
- Working branch / Рабочая ветка: `work/llm-readiness-2026-12-20`
- Pull request / Запрос на слияние: https://github.com/Tavern-traveler/Kapuna_Core/pull/10
- PR state / Состояние PR: open, not merged / открыт, не слит.
- Current PR head / Текущий коммит PR: see the [PR page](https://github.com/Tavern-traveler/Kapuna_Core/pull/10); this reference is intentionally dynamic. / см. [страницу PR](https://github.com/Tavern-traveler/Kapuna_Core/pull/10); ссылка намеренно динамическая.
- Original baseline commit / Исходный базовый коммит: `bc74e020b623e7d623320e53c9b426a3305cc544`
- Current `main` head / Текущий коммит `main`: `d8b661ce3fc2e66d5fc80c9a569d3219d1706499`
- The working branch includes the latest `main` history through merge commit `26e84bb`; its reviewed tree keeps the bilingual, research-reference-free documentation. / Рабочая ветка включает последнюю историю `main` через merge-коммит `26e84bb`; в её проверенном дереве сохранена двуязычная документация без внутренних исследовательских упоминаний.
- The original local publish commit `d36c014` has the same source tree as the initial PR commit and is now retained as an ancestor of the working branch. A clean local clone at `d36c014` can fast-forward to the remote branch. / Исходный локальный коммит публикации `d36c014` имеет то же дерево исходников, что и первый коммит PR, и теперь сохранён в истории рабочей ветки. Чистый локальный клон на `d36c014` сможет перейти на удалённую ветку fast-forward без force-push.
- The PR branch contains the prepared LLM-readiness work. The old statement that no work had been published is obsolete. / Ветка PR содержит подготовленные изменения этапа LLM Ready. Прежнее утверждение об отсутствии опубликованных изменений устарело.
- This preparation did not modify `main`; two independent maintainer documentation commits moved it from the original baseline to `d8b661c`. / В рамках этой подготовки `main` не изменялась; два независимых коммита сопровождающего с правками документации передвинули её с исходной базовой точки на `d8b661c`.

## Verification / Проверки

- Local Windows verification reported by the project maintainer before the bilingual documentation guard and permission-config regression test: `npm ci` succeeded; `npm test`: **519 passed, 0 failed, 0 skipped**. / Локальная проверка Windows, выполненная сопровождающим до теста двуязычной документации и регрессионного теста конфигурации разрешений: `npm ci` завершилась успешно; `npm test`: **519 пройдено, 0 ошибок, 0 пропусков**.
- GitHub Actions at the earlier checkpoint commit `cb33f9d` passed **520/520** on Ubuntu and Windows. The latest PR head listed above has no completed CI result yet. GitHub reports the PR as mergeable. Ubuntu and Windows CI jobs for the latest head are queued or in progress; no final conclusion is available yet. The recent `memory.confirm` permission/configuration change, npm lockfile registry change, and bilingual documentation rewrites must be tested before merge. The added permission regression test means the next test count is expected to be 521, but this is not yet verified. / GitHub Actions на предыдущем контрольном коммите `cb33f9d` прошёл с результатом **520/520** на Ubuntu и Windows. Для последнего коммита PR, указанного выше, завершённого результата CI пока нет. GitHub считает PR совместимым для слияния. Задания CI для Ubuntu и Windows на последнем коммите находятся в очереди или выполняются; итогового результата пока нет. Недавние изменения разрешения `memory.confirm`, адресов npm-реестра в lockfile и двуязычной документации необходимо проверить до слияния. Добавленный регрессионный тест разрешений означает, что следующий набор ожидается в количестве 521 теста, но это ещё не подтверждено.
- The current `config/permissions.json` includes `memory.confirm`, required by `memory.confirm` and `memory.reject` actions. A regression test checks the default permission set and PermissionManager loading. / Текущий `config/permissions.json` включает `memory.confirm`, необходимое действиям `memory.confirm` и `memory.reject`. Регрессионный тест проверяет набор разрешений по умолчанию и загрузку PermissionManager.
- Test count is a count of tests, not a code-coverage percentage. / Количество тестов не является процентом покрытия кода.

## LLM integration boundary / Граница интеграции LLM

- LLM is disabled by default. / По умолчанию LLM отключена.
- Only the local mock provider is configured. / Настроен только локальный mock-провайдер.
- No real provider, API key, or live network integration is included. / Реальный провайдер, API-ключи и сетевое взаимодействие не добавлены.
- Model-generated tool requests remain proposals and require trusted explicit approval before execution. / Запросы инструментов от модели остаются предложениями и требуют явного подтверждения доверенной стороной до выполнения.
- Real provider integration remains the next major milestone after review. / Подключение реального провайдера остаётся следующим крупным этапом после проверки.

## Public release gate / Условия публичного открытия

- The repository remains private. Do not change visibility until all branches, tags, and reachable Git history have been reviewed for private archives, historical user-data references, credentials, and obsolete internal research references. / Репозиторий остаётся приватным. Не открывать его публично до проверки всех веток, тегов и доступной Git-истории на наличие приватных архивов, исторических ссылок на пользовательские данные, секретов и устаревших внутренних исследовательских упоминаний.
- `main` now points to `d8b661c`; `backup/pre-work-2026-12-20` still points to the original baseline commit. Both refs retain historical documentation and internal research references in their reachable history. A clean public-history strategy (for example, a reviewed clean export/new public repository or an explicitly approved history rewrite) is required before public visibility. / `main` теперь указывает на `d8b661c`; `backup/pre-work-2026-12-20` всё ещё указывает на исходный базовый коммит. В истории обеих ссылок остаются старая документация и внутренние исследовательские упоминания. До публичного открытия необходима стратегия чистой истории (например, проверенный чистый экспорт/новый публичный репозиторий или отдельно согласованная перепись истории).

## Data handling / Обращение с данными

- Runtime memory, logs, local archives, and credentials must not be committed. / Рабочая память, журналы, локальные архивы и учётные секреты нельзя добавлять в Git.
- Keep local recovery archives private. / Локальные резервные архивы должны оставаться приватными.
- Do not place API keys, passwords, tokens, or private certificates in tracked files. / Не размещайте API-ключи, пароли, токены и закрытые сертификаты в отслеживаемых Git файлах.

## Documentation status / Состояние документации

- Documentation intended for people must provide equivalent Russian and English information. / Документация для людей должна содержать равнозначную информацию на русском и английском языках.
- Technical identifiers, source code symbols, commands, and API names remain unchanged where translation would break compatibility. / Технические идентификаторы, символы исходного кода, команды и имена API не переводятся, если перевод нарушит совместимость.
- This manifest describes the current PR state; update it whenever branch, PR, verification, or integration status changes. / Этот манифест описывает текущее состояние PR; обновляйте его при изменении ветки, PR, результатов проверок или статуса интеграции.
