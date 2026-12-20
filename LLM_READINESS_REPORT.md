# Отчёт о готовности Kapuna_Core к подключению LLM

[🇷🇺 Русский](LLM_READINESS_REPORT.md) | [🇬🇧 English](LLM_READINESS_REPORT.en.md)


Дата контрольной проверки: 2026-12-20
Статус: **LLM boundary v1 реализован; проект ещё не готов к подключению реальных провайдеров.**

## Проверенная среда

- Node.js: 22.16.0
- npm: 10.9.2
- Последний локальный Windows-запуск до добавления проверки документации: **519/519**. GitHub Actions на контрольном коммите `cb33f9d` прошёл на Ubuntu и Windows: **520/520 на каждой платформе**, 0 ошибок и 0 пропусков. Последующие изменения документации требуют нового CI.
- Это число тестов, а не процент покрытия кода.
- Исходные ZIP и пользовательские файлы памяти не изменялись.

## Реализовано

- Provider-independent контракт запроса/ответа.
- Приватный реестр провайдеров и декларация capabilities.
- Локальный mock adapter; он не вызывает внешние сервисы.
- Строгая проверка конфигурации, запросов и ответов.
- Ограничения размера входа/выхода, timeout и AbortSignal cancellation.
- Нормализация категорий ошибок.
- Tool calls возвращаются только как недоверенные предложения; LLMClient их не исполняет.
- `LLMToolProposalValidator` проверяет предложения по allowlist запроса и схемам ActionRegistry.
- `LLMToolApprovalGate` реализует короткоживущие pending proposals, явное подтверждение доверенным host-кодом, синхронный audit до исполнения, одноразовое выполнение, expiry, replay protection и повторную проверку разрешения через ActionRegistry.
- LLM выключена по умолчанию; зарегистрирован только mock provider.
- В конфигурации запрещены специальные имена провайдеров `__proto__`, `prototype` и `constructor`.
- Реализована `LLMConversationSession` для первого text-only диалога: только оперативная история, фиксированная системная инструкция, ограничение размера истории, последовательная отправка, отсутствие объявленных инструментов и отказ от tool-call ответов.
- CLI-команда `диалог <сообщение>` использует только эту безопасную сессию; `диалог очистить` сбрасывает историю. При `enabled: false` команда не вызывает провайдер и сообщает об отключении.
- Первый интеграционный диалог успешно пройден через локальный mock provider; реальная модель и сеть не использовались.
- Добавлен `MemoryRecallEngine`: read-only lexical recall по подтверждённым и неподтверждённым записям; rejected записи исключены, совпадения объясняются, embeddings и сеть не используются.
- Добавлен отдельный `WorkingMemoryStore` для краткосрочных задач, обещаний, напоминаний и контекста: сроки истечения, статусы, hash-chain history, before/after, межпроцессная защита. Модель не может напрямую создавать/изменять/закрывать такие записи; чтение доступно через read-only `working-memory.list`. End-to-end тест подтверждает, что модельный вызов только создаёт предложение, до `подтвердить ID` память не читается, а повторное подтверждение не выполняет действие второй раз.
- Добавлено действие `memory.recall` с разрешением `memory.read`.
- Добавлен `LLMToolRequestOrchestrator`: фиксированный read-only allowlist строится из ActionRegistry; один и тот же неизменяемый список объявлений используется в запросе и проверке ответа. Вызывающий код не может передать свои tools или заменить системную инструкцию.
- CLI-команда `инструменты <сообщение>` ставит вызовы модели в Gate как предложения. Gate остаётся закрытым; выполнение доступно только через одноразовое подтверждение CLI. Write/delete действия модели не объявляются.
- Добавлен отдельный `config/llm.mock.json` и `npm run start:mock` для ручного локального тестирования только Mock. Обычный `npm start` по-прежнему использует `enabled: false`.
- Проверен полный запуск CLI через `npm run start:mock`: ядро, хранилище, разрешения, командная строка и Mock-запрос прошли. Во время проверки обнаружен и исправлен default-path bug: `null` больше не передаётся `loadPermissionConfig`; добавлен регрессионный тест штатной загрузки `config/permissions.json`. Рабочие журналы после smoke-test восстановлены из предыдущего контрольного архива и сверены по SHA-256.
- Новые npm-зависимости и изменения package-lock.json не требовались.

## Оставшиеся блокирующие задачи перед реальными LLM

1. Первичный аудит actor context и путей вызова действий выполнен: CLI выставляет `user`, модельные аргументы не могут подменить actor, `assistant`/`system` отклоняются. Окончательная аутентификация остаётся обязанностью доверенного host/composition root; строковая метка сама по себе не является криптографическим доказательством.
2. CLI approval bridge и trusted tool request orchestration реализованы: `инструменты`, `предложения`, `подтвердить ID`, `отклонить ID`. Подтверждение выдаётся только одноразовым внутренним разрешением, создаваемым обработчиком явно введённой CLI-команды. Настоящий UI и интерактивные диалоги для GUI остаются будущим этапом.
3. Проверить атомарную замену существующего файла и аварийное восстановление MemoryStore и WorkingMemoryStore на Windows.
4. Подтвердить поведение межпроцессных lock-файлов обоих хранилищ на Windows и локальных файловых системах, используемых проектом.
5. CI для коммита `cb33f9d` подтверждён на Windows и Ubuntu (520/520 на каждой платформе); после последующих изменений документации требуется новый запуск CI.
6. Укрепить модель разрешений: текущий PermissionManager принимает любое непустое имя и не проверяет его по строгому каталогу; до расширения точек входа нужен проверяемый allowlist для grant/revoke и конфигурации.
7. Выбрать конкретный первый provider только отдельным решением; заранее определить источник секретов и политику сетевого доступа.

## Проверка и подтверждение предложений инструментов

`LLMToolProposalValidator` принимает tool calls и allowlist, сформированный доверенным кодом из исходного запроса. Проверяет ID и имена вызовов, отсутствие дубликатов, наличие инструмента в allowlist и валидность аргументов через `ActionRegistry.validate()`. Возвращает замороженные предложения с `requiresApproval: true`.

`LLMToolApprovalGate` хранит pending proposals в памяти с TTL, требует явный `approve(proposalId)` через доверенный `approvalAuthorizer`, записывает синхронное событие аудита до выполнения, назначает `actor: "user"` только внутри доверенного кода и передаёт действие в ActionRegistry, который повторно проверяет схему и разрешение. Сам ActionRegistry отклоняет caller-selected `assistant` и `system` actors. Повторные и параллельные подтверждения отклоняются. Отказ от аудита блокирует выполнение. Pending proposals не сохраняются на диск и исчезают при рестарте. Одновременно хранится не более 128 pending proposals; за время жизни gate допускается не более 10 000 уникальных proposal ID.

Gate подключён к CLI через `src/llm/cli-approval-bridge.js`. Команда `предложения` показывает точное действие, аргументы, разрешение и срок действия. Команда `подтвердить ID` создаёт одноразовое внутреннее разрешение только на этот ID; `отклонить ID` завершает предложение без выполнения. Сам gate и его callback не доступны модели и provider adapters. Это CLI-подтверждение — явное действие пользователя, но не криптографическая аутентификация операционной системы. Контекст ActionRegistry остаётся структурно проверяемой меткой, а не доказательством личности процесса.

## Межпроцессная защита MemoryStore

Два процесса с устаревшим снимком больше не могут молча перезаписать изменения друг друга: запись защищена эксклюзивным lock-файлом и сравнением SHA-256 ревизии. Второй писатель получает `MEMORY_CONFLICT`; автоматического слияния нет. Аварийно оставшийся lock не удаляется автоматически, чтобы не снять чужую активную блокировку. Добавлен отдельный тест с двумя Node.js процессами.

## Что намеренно не реализовано

- Реальные LLM SDK, HTTP-клиенты, API-ключи и внешние вызовы.
- Автоматическое исполнение tool calls.
- Автоматические повторы запросов.
- Streaming, vision, embeddings.
- Автоматическая LLM-консолидация долгосрочной памяти; будущая консолидация должна быть proposal/diff с owner approval и rollback.
- Multi-task planner и multi-agent orchestration.

## Последний дополнительный security-аудит

При проверке конфигурации обнаружены специальные имена JavaScript-объектов, которые не следует принимать как provider ID. В `src/config/llm-config.js` добавлен отказ для `__proto__`, `prototype` и `constructor`; в `testes/llm-config.test.js` добавлены негативные тесты. Целевой набор конфигурации прошёл 9/9 тестов; после этого межпроцессная защита памяти, проверка tool proposals и approval gate расширили набор до 470/470; text-only conversation session, MemoryRecallEngine, trusted tool orchestration и WorkingMemoryStore довели локальный набор до 519/519; добавленный затем тест двуязычной документации довёл CI-набор до 520/520. Provider adapter получает только неизменяемый нормализованный запрос и внутренний AbortSignal.

## Вывод

Kapuna_Core имеет локально проверенную provider-independent LLM boundary v1, text-only mock dialogue scenario, read-only memory recall и доверенный tool proposal path с фиксированным allowlist. Это позволяет продолжать тестирование контрактов без реальной модели, но **не является разрешением на подключение или автоматическое исполнение действий**. Сначала необходимо закрыть перечисленные блокирующие задачи, особенно Windows CI и Windows-специфичное поведение обоих файловых хранилищ. Реальный провайдер и API credentials не подключались.


## Очистка релизного дерева

При подготовке публичного исходного дерева удалён диагностический `test-actual-text.js`: Node.js автоматически обнаруживал его по префиксу `test-` и учитывал как один тестовый файл, хотя он не содержал тестовых утверждений. Это не удалило проверку функциональности. После удаления диагностического файла осталось 519 функциональных тестов. Затем добавлен тест двуязычной документации; GitHub Actions на контрольном коммите `cb33f9d` подтвердил 520/520 на Ubuntu и Windows.


## English summary

As of the documented checkpoint, the provider-independent LLM boundary v1 is implemented, but no real LLM provider is connected. The default configuration keeps LLM disabled and registers only the local Mock adapter. No API key, HTTP client, or live network integration is part of this preparation stage.

The client validates bounded requests and responses, handles cancellation/timeouts, and normalizes provider errors. Model tool calls are treated as untrusted proposals, validated against the exact declared read-only tool set, and require explicit trusted approval before execution. ActionRegistry and PermissionManager revalidate inputs and permissions at execution time.

The text-only conversation session stores successful turns in process memory and has no access to core memory or actions. The tool-request orchestrator creates its own fixed request structure and binds the same immutable read-only declarations to the outbound request and proposal validation.

The project is at a preparation milestone, not a production-ready assistant release. Real provider integration, platform-specific verification, and further safety review remain future work. See the current checkpoint manifest for the latest test and CI status.


## Free software, providers, and future media modules / Свободное ПО, провайдеры и будущие медиа-модули

**English:** Kapuna_Core is intended to remain free to use, self-host, inspect, modify, and improve under Apache License 2.0. The core must not require a paid subscription, account, cloud service, or feature unlock. A real model provider is a separate adapter chosen by the user. Provider fees, model-weight licences, hardware requirements, and hosting costs are not controlled by Kapuna_Core and must be disclosed separately. Text, image, audio, and video generation are future optional modules, not current capabilities. Each module needs its own model/licence review, privacy controls, resource limits, safety tests, and explicit user consent before external processing.

**Русский:** Kapuna_Core задуман как бесплатный проект, который можно использовать, самостоятельно развёртывать, изучать, изменять и улучшать на условиях Apache License 2.0. Для работы ядра не должны требоваться платная подписка, аккаунт, облачный сервис или разблокировка функций. Реальный провайдер модели — отдельный адаптер, который выбирает пользователь. Стоимость провайдера, лицензии весов моделей, требования к оборудованию и расходы на хостинг не контролируются Kapuna_Core и должны описываться отдельно. Генерация текста, изображений, аудио и видео — будущие необязательные модули, а не текущие возможности. Для каждого модуля потребуются отдельная проверка лицензий моделей, защита конфиденциальности, ограничения ресурсов, тесты безопасности и явное согласие пользователя перед внешней обработкой.

## Проверка конфигурации разрешений после аудита документации

При полной сверке обнаружено, что действия `memory.confirm` и `memory.reject` требуют разрешение `memory.confirm`, которого не было в начальном `config/permissions.json`. Оно добавлено в начальный набор. Регрессионный тест проверяет весь набор разрешений и подтверждает, что PermissionManager действительно загружает `memory.confirm`. GitHub Actions на коммите `5719a65` завершился успешно: **521/521 на Ubuntu и 521/521 на Windows**, без ошибок и пропусков. После этого в PR были внесены только изменения Markdown-документации.

## Permission configuration audit after documentation review

A full cross-check found that `memory.confirm` and `memory.reject` actions require the `memory.confirm` permission, which was missing from the initial `config/permissions.json`. The permission has been added to the initial set. A regression test checks the complete default permission set and verifies that PermissionManager loads `memory.confirm`. GitHub Actions at commit `5719a65` completed successfully: **521/521 on Ubuntu and 521/521 on Windows**, with no failures or skipped tests. Only Markdown documentation changes were made to the PR after that tested source/configuration state.

The review also confirmed that PermissionManager currently accepts any non-empty permission name and the configuration loader does not enforce a strict allowlist. This remains a security-hardening task before adding more host entry points or real provider capabilities.
