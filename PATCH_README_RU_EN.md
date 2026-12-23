# Kapuna_Core model-agnostic preparation patch / Универсальная подготовительная правка Kapuna_Core

[English version](#english-version) | [Русская версия](#русская-версия)

## English version

**Target base:** `main` at `1f5a72ff7bfe96f9b9b6b5ffcdfc636ea205e4f9`  
**Date:** 2026-12-20  
**Type:** Overlay patch; not a full repository export.

### Purpose

Prepare Kapuna_Core to test and later connect different LLM models without binding the core to Phi-4-mini or any other model family. The core remains provider-independent; protocol differences belong in adapters.

### Included

- An Ollama `/api/chat` adapter for any installed compatible text model selected by its exact trusted tag.
- An OpenAI-compatible `/v1/chat/completions` adapter for compatible local servers and HTTPS endpoints.
- A shared bounded HTTP response reader; numeric loopback-only HTTP for Ollama; HTTPS or numeric loopback HTTP for OpenAI-compatible endpoints; no remote plaintext HTTP.
- API key values are never stored in JSON; OpenAI-compatible configuration contains only an environment-variable name.
- Both network adapters are text-only and reject tool calls.
- The default LLM and all real providers remain disabled; adapter registration makes no network request.
- Bilingual provider/model compatibility and setup documentation, the repository file index, and regression tests were updated.

### Not included

Native Anthropic/Gemini adapters, streaming, vision, embeddings, automatic retries, provider tool calling, model benchmarking through Kapuna_Core, and real model activation. These require later explicit stages.

### Verification

**Superseded status:** This file records an earlier overlay checkpoint. The later complete source snapshot in `Kapuna_Core_Last` includes the reliability fix and passed 569/569 tests locally on Windows and Linux; fresh GitHub CI was still pending at the time of that snapshot.

- All JavaScript files in the reconstructed recovery working copy passed `node --check`.
- 565/565 tests passed on the reconstructed recovery working copy after overlaying the patch and synchronizing `config/permissions.json` from current `main`. This was not an exact current-main checkout.
- `npm ci` could not complete because outbound network/DNS access was unavailable. No dependencies were added.
- Fresh tests on exact `main`, the bilingual documentation guard, and Ubuntu/Windows CI remained release gates.

### Safety

No model is downloaded, imported, or invoked by this patch. No API key or credential is added. This preparation itself did not create a commit, push, branch, or pull request.

### Apply

Apply these files over a clean checkout of the exact target base commit. Review the diff, run `npm ci`, `npm test`, and cross-platform CI before publication. Do not apply this overlay to r7; r7 is a recovery snapshot, not the target base.

## Русская версия

**Целевая база:** `main` на коммите `1f5a72ff7bfe96f9b9b6b5ffcdfc636ea205e4f9`  
**Дата:** 2026-12-20  
**Тип:** набор файлов для наложения; не полный экспорт репозитория.

### Назначение

Подготовить Kapuna_Core к испытаниям и последующему подключению разных языковых моделей без привязки ядра к Phi-4-mini или любому другому семейству моделей. Ядро остаётся независимым от провайдера; различия протоколов изолируются в адаптерах.

### Что входит

- Адаптер Ollama `/api/chat` для любой установленной совместимой текстовой модели, выбранной по точному доверенному тегу.
- Адаптер OpenAI-compatible `/v1/chat/completions` для совместимых локальных серверов и HTTPS endpoint.
- Общий механизм ограниченного чтения HTTP-ответов; для Ollama разрешён только HTTP через числовой loopback-адрес; для OpenAI-compatible — HTTPS или HTTP через числовой loopback-адрес. Удалённый незашифрованный HTTP запрещён.
- Значения API-ключей не хранятся в JSON; конфигурация OpenAI-compatible содержит только имя переменной окружения.
- Оба сетевых адаптера работают только с текстом и отклоняют вызовы инструментов.
- LLM и все реальные провайдеры по умолчанию выключены; регистрация адаптера не отправляет сетевых запросов.
- Обновлены двуязычные документы о совместимости моделей и провайдеров, руководства по настройке, каталог файлов репозитория и регрессионные тесты.

### Что не входит

Нативные адаптеры Anthropic/Gemini, потоковая передача данных, зрение, embeddings, автоматические повторы запросов, вызов инструментов сетевыми провайдерами, тестирование моделей через Kapuna_Core и реальное включение модели. Для этого потребуются отдельные последующие этапы.

### Проверка

**Устаревшая контрольная точка:** этот файл описывает более ранний набор для наложения. Более поздний полный исходный снимок в `Kapuna_Core_Last` уже включал исправление надёжности и прошёл 569/569 тестов локально на Windows и Linux; на момент той проверки новый GitHub CI ещё ожидался.

- Все JavaScript-файлы восстановленной рабочей копии прошли `node --check`.
- На восстановленной рабочей копии после наложения правки и синхронизации `config/permissions.json` с текущей `main` прошли 565/565 тестов. Эта копия не являлась точным checkout текущей `main`.
- `npm ci` не удалось завершить из-за отсутствия доступа к внешней сети/DNS. Новые зависимости не добавлялись.
- Полный запуск тестов на точной копии `main`, проверка двуязычности документации и CI на Ubuntu/Windows оставались условиями выпуска.

### Безопасность

Эта правка не скачивает, не импортирует и не запускает модели. API-ключи и другие учётные данные не добавляются. В рамках описанной подготовки не создавались коммиты, push, ветки или pull request.

### Применение

Накладывайте эти файлы на чистую копию точного целевого коммита. Перед публикацией проверьте diff, выполните `npm ci`, `npm test` и кроссплатформенный CI. Не накладывайте этот набор на r7: r7 — восстановленный снимок, а не целевая база.
