# Kapuna_Core model-agnostic preparation patch / Универсальная подготовительная правка Kapuna_Core

**Target base / Целевая база:** `main` at `1f5a72ff7bfe96f9b9b6b5ffcdfc636ea205e4f9`
**Date / Дата:** 2026-12-20
**Type / Тип:** overlay patch; not a full repository export / набор файлов для наложения; не полный экспорт репозитория.

## Purpose / Назначение

Prepare Kapuna_Core to test and later connect different LLM models without binding the core to Phi-4-mini or any other family. The core stays provider-independent; protocol differences belong in adapters. / Подготовить Kapuna_Core к испытаниям и последующему подключению разных LLM без привязки ядра к Phi-4-mini или любому другому семейству. Ядро остаётся независимым от провайдера; различия протоколов изолированы в адаптерах.

## Included / Состав

- Ollama `/api/chat` adapter for any installed compatible text model selected by exact trusted tag. / Адаптер Ollama `/api/chat` для любой установленной совместимой текстовой модели по точному доверенному тегу.
- OpenAI-compatible `/v1/chat/completions` adapter for compatible local servers and HTTPS endpoints. / OpenAI-compatible адаптер `/v1/chat/completions` для совместимых локальных серверов и HTTPS endpoint.
- Shared bounded HTTP response reader; numeric loopback-only HTTP for Ollama; HTTPS or numeric loopback HTTP for OpenAI-compatible; no remote plaintext HTTP. / Общий ограниченный reader HTTP-ответов; только числовой loopback HTTP для Ollama; HTTPS или числовой loopback HTTP для OpenAI-compatible; удалённый незашифрованный HTTP запрещён.
- API key values are never stored in JSON; OpenAI-compatible config contains only an environment-variable name. / Значения API-ключей не хранятся в JSON; конфигурация OpenAI-compatible содержит только имя переменной окружения.
- Both network adapters are text-only and reject tool calls. / Оба сетевых адаптера работают только с текстом и отклоняют вызовы инструментов.
- Default LLM and all real providers remain disabled; registration makes no network request. / LLM и все реальные провайдеры по умолчанию выключены; регистрация не делает сетевых запросов.
- Updated bilingual provider/model compatibility and setup documentation, file index, and regression tests. / Обновлены двуязычные документы о совместимости моделей и провайдеров, руководства, каталог файлов и регрессионные тесты.

## Not included / Не входит

Native Anthropic/Gemini adapters, streaming, vision, embeddings, automatic retries, provider tool calling, model benchmarking through Kapuna_Core, and real model activation. These require later explicit stages. / Нативные Anthropic/Gemini адаптеры, streaming, vision, embeddings, автоматические повторы, вызов инструментов сетевыми провайдерами, тестирование моделей через Kapuna_Core и реальное включение моделей. Это требует последующих отдельных этапов.

## Verification / Проверка

**Superseded status / Актуализация:** this file records an earlier overlay checkpoint. The later complete source snapshot in `Kapuna_Core_Last` includes the reliability fix and passes 569/569 locally on Windows and Linux; fresh GitHub CI remains pending. / Этот файл описывает более раннюю контрольную точку подготовительного набора. Более поздний полный исходный снимок `Kapuna_Core_Last` включает исправление надёжности и проходит 569/569 локально на Windows и Linux; новый GitHub CI ещё ожидается.


- All JS files in the reconstructed recovery working copy passed `node --check`. / Все JS-файлы восстановленной рабочей копии прошли `node --check`.
- 565/565 tests passed on the reconstructed recovery working copy after overlaying the patch and synchronizing `config/permissions.json` from current `main`. This is not an exact current-main checkout. / 565/565 тестов пройдено на восстановленной рабочей копии после наложения правки и синхронизации `config/permissions.json` с текущим `main`. Это не точная копия текущего `main`.
- `npm ci` could not complete because outbound network/DNS access was unavailable. No dependencies were added. / `npm ci` не завершился из-за недоступности внешней сети/DNS. Новые зависимости не добавлялись.
- Fresh tests on exact `main`, the bilingual documentation guard, and Ubuntu/Windows CI remain release gates. / Полный запуск на точном `main`, проверка двуязычной документации и CI на Ubuntu/Windows остаются условиями выпуска.

## Safety / Безопасность

No model is downloaded, imported, or invoked by this patch. No API key or credential is added. No commit, push, branch, or pull request is created by this preparation. / Эта правка не скачивает, не импортирует и не вызывает модели. API-ключи и учётные данные не добавляются. В ходе подготовки не создаются коммиты, push, ветки или pull request.

## Apply / Применение

Apply these files over a clean checkout of the exact target base commit. Review the diff, run `npm ci`, `npm test`, and cross-platform CI before publication. Do not apply this overlay to r7; r7 is a recovery snapshot, not the target base. / Накладывайте файлы на чистую копию точного целевого коммита. Перед публикацией проверьте diff, выполните `npm ci`, `npm test` и кроссплатформенный CI. Не накладывайте набор на r7: r7 — восстановленный снимок, а не целевая база.
