# Checkpoint Manifest / Манифест контрольной точки

Date / Дата: 2026-12-20

## Current GitHub state / Текущее состояние GitHub

- Repository / Репозиторий: https://github.com/Tavern-traveler/Kapuna_Core
- Visibility at the time of this check / Видимость на момент проверки: **private / приватный**. This repository has not yet been made publicly accessible. / Репозиторий пока не открыт для публичного доступа.
- Base branch / Основная ветка: `main`
- Working branch / Рабочая ветка: `work/llm-readiness-2026-12-20`
- Pull request / Запрос на слияние: https://github.com/Tavern-traveler/Kapuna_Core/pull/10
- PR state / Состояние PR: open, not merged / открыт, не слит.
- Current PR head / Текущий коммит PR: see the PR page; the value changes with each push. / см. страницу PR; значение меняется при каждом push.
- Baseline commit / Базовый коммит: `bc74e020b623e7d623320e53c9b426a3305cc544`
- The PR branch contains the prepared LLM-readiness work. The old statement that no work had been published is obsolete. / Ветка PR содержит подготовленные изменения этапа LLM Ready. Прежнее утверждение об отсутствии опубликованных изменений устарело.
- The canonical `main` branch has not been changed by this preparation work. / Основная ветка `main` не изменялась в рамках этой подготовки.

## Verification / Проверки

- Local Windows verification reported by the project maintainer: `npm ci` completed successfully; `npm test`: **519 passed, 0 failed, 0 skipped**. / По результатам локальной проверки сопровождающего проекта в Windows: `npm ci` завершилась успешно; `npm test`: **519 пройдено, 0 ошибок, 0 пропусков**.
- The latest documentation-only commits include a new bilingual-documentation test; CI for the newest PR head has not yet reported a result at this checkpoint. / В последние коммиты, затрагивающие только документацию и тест её двуязычности, добавлена проверка; на момент этой контрольной точки CI для последнего коммита PR ещё не сообщил результат.
- A green workflow run does not replace a fresh local test run after subsequent code changes. / Успешный workflow не заменяет повторный локальный запуск тестов после последующих изменений кода.
- Test count is a count of tests, not a code-coverage percentage. / Количество тестов не является процентом покрытия кода.

## LLM integration boundary / Граница интеграции LLM

- LLM is disabled by default. / По умолчанию LLM отключена.
- Only the local mock provider is configured. / Настроен только локальный mock-провайдер.
- No real provider, API key, or live network integration is included. / Реальный провайдер, API-ключи и сетевое взаимодействие не добавлены.
- Model-generated tool requests remain proposals and require trusted explicit approval before execution. / Запросы инструментов от модели остаются предложениями и требуют явного подтверждения доверенной стороной до выполнения.
- Real provider integration remains the next major milestone after review. / Подключение реального провайдера остаётся следующим крупным этапом после проверки.

## Data handling / Обращение с данными

- Runtime memory, logs, local archives, and credentials must not be committed. / Рабочая память, журналы, локальные архивы и учётные секреты нельзя добавлять в Git.
- Keep local recovery archives private. / Локальные резервные архивы должны оставаться приватными.
- Do not place API keys, passwords, tokens, or private certificates in tracked files. / Не размещайте API-ключи, пароли, токены и закрытые сертификаты в отслеживаемых Git файлах.

## Source archive fingerprints / Контрольные суммы исходных архивов

- Original `Kapuna_Core(3).zip` SHA-256: `9ae2d6056b0b8187a41117a9dbeff7cbc039f688e2efea99304e01ee9be23fce`
- The original archives were preserved unchanged. / Исходные архивы сохранены без изменений.

## Documentation status / Состояние документации

- Documentation intended for people must provide equivalent Russian and English information. / Документация для людей должна содержать равнозначную информацию на русском и английском языках.
- Technical identifiers, source code symbols, commands, and API names remain unchanged where translation would break compatibility. / Технические идентификаторы, символы исходного кода, команды и имена API не переводятся, если перевод нарушит совместимость.
- This manifest describes the current PR state; update it whenever branch, PR, verification, or integration status changes. / Этот манифест описывает текущее состояние PR; обновляйте его при изменении ветки, PR, результатов проверок или статуса интеграции.
