# Preparation status update / Обновление статуса подготовки

**Date / Дата:** 2026-12-20
**Base / Основа:** `main` commit `1f5a72ff7bfe96f9b9b6b5ffcdfc636ea205e4f9`
**State / Статус:** prepared source snapshot for `Kapuna_Core_Last`; local Windows and Linux verification complete, GitHub CI pending / подготовленный исходный снимок `Kapuna_Core_Last`; локальная проверка Windows и Linux завершена, GitHub CI ожидается.

This update supersedes earlier LLM status statements that describe the project as mock-only or imply that Phi-4-mini is the only intended model. / Это обновление заменяет более ранние статусы LLM, где проект описан как mock-only или создаётся впечатление, что планируется только Phi-4-mini.

## Model-agnostic architecture / Архитектура без привязки к модели

Kapuna_Core does not select or hard-code a preferred model family. The core uses a provider-independent `LLMClient`; adapters translate the normalized chat contract to a specific provider protocol. Model and provider selection remain trusted host configuration. / Kapuna_Core не выбирает и не зашивает в код предпочтительное семейство моделей. Ядро использует независимый от провайдера `LLMClient`; адаптеры преобразуют общий контракт чата в протокол конкретного провайдера. Выбор модели и провайдера остаётся доверенной конфигурацией host.

Prepared adapters / Подготовленные адаптеры:
- `mock`: deterministic local tests, no network. / Детерминированные локальные тесты без сети.
- `ollama`: `/api/chat`, any installed compatible text-chat model selected by its exact local tag; loopback HTTP only. / `/api/chat`, любая установленная совместимая текстовая модель по точному локальному тегу; только loopback HTTP.
- `openai-compatible`: `/v1/chat/completions`, compatible local servers and HTTPS endpoints; remote HTTP rejected; API key values are read from an environment variable named in config. / `/v1/chat/completions`, совместимые локальные серверы и HTTPS endpoint; удалённый HTTP отклоняется; значение API-ключа читается из переменной окружения, имя которой задано в конфигурации.

Native Anthropic/Gemini protocols require dedicated adapters. Streaming, vision, embeddings, automatic retries, and network-provider tool calling remain unsupported. / Нативные протоколы Anthropic/Gemini требуют отдельных адаптеров. Streaming, vision, embeddings, автоматические повторы и вызов инструментов через сетевые провайдеры пока не поддерживаются.

## Security and activation boundary / Безопасность и граница включения

- `config/llm.json` keeps global `enabled: false`; Ollama and OpenAI-compatible providers are disabled and have no selected model. / `config/llm.json` сохраняет общий `enabled: false`; Ollama и OpenAI-compatible выключены, имена моделей не заданы.
- Adapter construction and registration make no network request. / Создание и регистрация адаптеров не отправляют сетевых запросов.
- Ollama accepts only numeric loopback HTTP hosts (`127.0.0.1` and `::1`); `localhost` is rejected to avoid relying on local name resolution. / Ollama принимает только числовые loopback HTTP-адреса (`127.0.0.1` и `::1`); `localhost` отклоняется, чтобы не полагаться на локальное разрешение имён.
- OpenAI-compatible accepts loopback HTTP or HTTPS. API secrets are never accepted as JSON fields; only an environment-variable name is configured. / OpenAI-compatible принимает loopback HTTP или HTTPS. API-секреты не принимаются в JSON; задаётся только имя переменной окружения.
- Both network adapters are text-only and reject tool calls. / Оба сетевых адаптера работают только с текстом и отклоняют вызовы инструментов.
- No real model has been invoked through Kapuna_Core. / Реальная модель через Kapuna_Core не вызывалась.

## Local verification / Локальная проверка

- All JavaScript files in `src/` and `testes/` passed `node --check`. / Все JavaScript-файлы в `src/` и `testes/` прошли `node --check`.
- **569/569 tests passed** on the prepared source archive in the Linux environment. The user independently ran `npm ci` and `npm test` on Windows: `npm ci` completed (2 packages installed) and **569/569 tests passed**, with 0 failures and 0 skipped. / **569/569 тестов пройдено** на подготовленном исходном архиве в Linux-среде. Пользователь независимо выполнил `npm ci` и `npm test` в Windows: `npm ci` завершился (установлено 2 пакета), **569/569 тестов пройдено**, 0 ошибок и 0 пропусков.
- The two runs verify the prepared archive, not a byte-for-byte checkout of the older `main` branch. / Оба запуска проверяют подготовленный архив, а не побайтно точную копию старой ветки `main`.
- No new npm dependency was added by the latest WorkingMemoryStore reliability patch; `npm ci` restored the dependencies already declared in the lockfile. / Последняя правка надёжности WorkingMemoryStore не добавляла новых npm-зависимостей; `npm ci` восстановил зависимости, уже указанные в lock-файле.
- Fresh GitHub Actions for the published snapshot have not yet run. The workflow is configured for Ubuntu and Windows and remains the next CI checkpoint. / Новый GitHub Actions для публикуемого снимка ещё не запускался. Workflow настроен на Ubuntu и Windows и остаётся следующей контрольной точкой CI.

## Deferred / Отложено

The multi-task planner remains deferred. Real LLM activation, model benchmarking through Kapuna_Core, native Anthropic/Gemini adapters, streaming, vision, embeddings, automatic retries, and tool calling require separate explicit stages. / Планировщик составных задач остаётся отложенным. Реальное включение LLM, тестирование моделей через Kapuna_Core, нативные Anthropic/Gemini адаптеры, streaming, vision, embeddings, автоматические повторы и вызов инструментов требуют отдельных явно согласованных этапов.
