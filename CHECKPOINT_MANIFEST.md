# Checkpoint manifest / Манифест контрольной точки

Date / Дата: 2026-12-20

## Verified base / Проверенная основа

- Repository / Репозиторий: `Tavern-traveler/Kapuna_Core` (private / приватный).
- Base branch / Основная ветка: `main`.
- Current `main` commit checked during this work / Коммит `main`, проверенный в ходе работы: `1f5a72ff7bfe96f9b9b6b5ffcdfc636ea205e4f9`.
- The current `main` pointer still resolves to this exact commit. / Указатель текущего `main` по-прежнему указывает на этот коммит.
- Base GitHub Actions run #224 succeeded with 521/521 tests on Ubuntu and 521/521 on Windows. This is evidence for the base commit only, not for this preparation overlay. / Базовый запуск GitHub Actions №224 завершился успешно: 521/521 на Ubuntu и 521/521 на Windows. Это подтверждает только базовый коммит, но не текущий подготовительный набор.

## Preparation overlay / Подготовительный набор

This is an overlay to apply to the exact base commit above; it is not a full repository export and must never be copied over `main` from the r7 recovery archive. / Это набор файлов для наложения на точный базовый коммит выше; он не является полным экспортом репозитория и не должен переноситься поверх `main` из восстановленного архива r7.

Prepared changes / Подготовленные изменения:
- Local Ollama `/api/chat` adapter accepts any installed compatible text model by trusted model tag; loopback HTTP only. / Локальный адаптер Ollama `/api/chat` принимает любую установленную совместимую текстовую модель по доверенному тегу; только loopback HTTP.
- OpenAI-compatible `/v1/chat/completions` adapter supports compatible local servers and HTTPS endpoints, with environment-only API key lookup and bounded response-body reading. / OpenAI-compatible адаптер `/v1/chat/completions` поддерживает совместимые локальные серверы и HTTPS endpoint, получает ключ только из переменной окружения и ограничивает чтение тела ответа.
- Both network adapters declare `toolCalling: false`; no streaming, vision, or embeddings are claimed. / Оба сетевых адаптера объявляют `toolCalling: false`; streaming, vision и embeddings не заявляются как поддерживаемые.
- Provider-neutral model selection and configuration remain outside the model-generated output. / Выбор модели и провайдера остаётся вне ответа, сгенерированного моделью.
- Default configuration leaves global LLM and all real providers disabled. / Стандартная конфигурация оставляет LLM и все реальные провайдеры выключенными.
- Added provider compatibility matrix, updated Ollama guide, provider guides, tests, and bilingual `_info.txt` files. / Добавлены матрица совместимости, обновлённое руководство Ollama, руководства провайдеров, тесты и двуязычные `_info.txt`.

## Verification evidence / Данные проверки

**Superseded status / Актуализация:** this manifest records the earlier 565-test preparation checkpoint. The complete `Kapuna_Core_Last` snapshot subsequently passed 569/569 on Windows and Linux; fresh GitHub Actions for that snapshot is pending. / Этот манифест описывает более раннюю контрольную точку подготовки на 565 тестах. Последующий полный снимок `Kapuna_Core_Last` прошёл 569/569 на Windows и Linux; новый GitHub Actions для этого снимка ещё ожидается.


- `node --check` passed for all JavaScript files in the reconstructed working copy. / `node --check` пройден для всех JavaScript-файлов восстановленной рабочей копии.
- 565/565 tests passed on the reconstructed recovery working copy after applying the overlay and synchronizing `config/permissions.json` from current `main`. / 565/565 тестов пройдено на восстановленной рабочей копии после наложения правки и синхронизации `config/permissions.json` с текущим `main`.
- The recovery archive is not an exact checkout of `main`; this local test result is therefore not a substitute for testing the overlay on a byte-for-byte checkout of the base. / Архив восстановления не является точной копией `main`; поэтому локальный результат не заменяет тестирование набора на побайтно точной копии базы.
- `npm ci` could not complete because outbound network/DNS access was unavailable. No dependencies were added. / `npm ci` не завершился из-за недоступности внешней сети/DNS. Новые зависимости не добавлялись.
- Fresh full test run, current-main bilingual documentation guard, and Ubuntu/Windows CI on the final overlay remain required before publication. / До публикации необходимы полный тестовый запуск на точной копии `main`, проверка двуязычной документации и CI на Ubuntu/Windows.

## LLM boundary / Граница LLM

- No real model has been connected, imported, or invoked through Kapuna_Core. / Реальная модель не подключалась, не импортировалась и не вызывалась через Kapuna_Core.
- No API key, credential, or provider secret is included. / API-ключи, учётные данные и секреты провайдеров не включены.
- Adapter registration makes no network request. / Регистрация адаптеров не отправляет сетевых запросов.
- Tool calling remains disabled in network adapters; model output remains untrusted. / Вызов инструментов сетевыми адаптерами выключен; ответ модели остаётся недоверенным.
- Multi-task planner remains deferred. / Планировщик составных задач остаётся отложенным.

## Data handling / Обращение с данными

Keep memory stores, logs, local model weights, archives, credentials, and local provider configuration outside Git. The repository remains private. / Не добавляйте в Git хранилища памяти, журналы, локальные веса моделей, архивы, секреты и локальные конфигурации провайдеров. Репозиторий остаётся приватным.
