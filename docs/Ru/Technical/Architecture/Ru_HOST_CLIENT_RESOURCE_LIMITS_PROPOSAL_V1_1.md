# Предложение: ресурсные лимиты и сроки жизни Host/Client API v1.1

[English version](../../../En/Technical/Architecture/En_HOST_CLIENT_RESOURCE_LIMITS_PROPOSAL_V1_1.md)

## 2026-12-25 — проектные значения для согласования

**Статус:** только проектная документация. Это не принятые настройки, не runtime-конфигурация и не разрешение на реализацию. Все численные значения — стартовые кандидаты для обсуждения и проверки на Windows и Ubuntu. Более строгие существующие границы безопасности имеют приоритет.

### 1. Принципы

1. Ограничения действуют одновременно на уровне ресурса, клиента и всего Host. Per-session лимит не заменяет Host-wide лимит.
2. Размер проверяется до JSON parsing, DTO mapping, помещения в очередь или передачи в runtime, где это технически возможно.
3. При исчерпании ресурса Host отказывает предсказуемо: 413, 429, 409 или 503 по причине; скрытый retry запрещён.
4. Heartbeat, polling и чтение не должны бесконечно продлевать пользовательские TTL.
5. Активный request не отменяется только из-за истечения session/conversation TTL или потери соединения. Отмена и остановка Host остаются отдельными событиями.
6. Временные данные принадлежат одному Host instance и очищаются при его остановке. Автоматический replay после restart запрещён.

### 2. Предлагаемые TTL

| Ресурс | Предлагаемый предел | Правило обновления |
|---|---:|---|
| Client session idle | 30 минут | Только после успешного пользовательского действия; не по heartbeat/polling |
| Client session absolute | 12 часов | Не продлевать; требуется новый bootstrap |
| Conversation idle | 60 минут | После принятого пользовательского сообщения |
| Conversation absolute | 24 часа | Не продлевать; затем завершить временную conversation |
| Idempotency record | 10 минут | Повторные запросы не продлевают срок |
| SSE connection idle | 2 минуты без полезного обмена | Закрыть поток; request не отменять |
| Proposal expiry | По существующему approval gate | Client API не продлевает срок |

Истечение session отклоняет новые mutation с 401 SESSION_EXPIRED; UI выполняет новый bootstrap. Это не cancel активного request и не approve/reject. Если просмотр conversation после bootstrap должен сохраняться, владение conversation требует отдельного правила.

Истечение conversation запрещает новые сообщения, помечает ресурс к очистке и позволяет уже активному request достичь терминального состояния в пределах Host-owned deadline. После этого очищаются история и связанные временные события. Активность request не продлевает absolute TTL.

Эти сроки — рекомендации. До принятия проверить длительные диалоги, idle-вкладки, несколько клиентов одного профиля и активный request на границе expiry.

### 3. Предлагаемая модель ограниченных ресурсов

| Ресурс | На client session | На conversation | На весь Host |
|---|---:|---:|---:|
| Client sessions | — | — | 8 |
| Conversations | 16 | — | 64 |
| Active requests | 4 | 1 | 4 |
| Pending proposals | — | 8 | 32 |
| SSE streams | 4 | — | 16 |
| Replay events | — | 256 | 2,048 |
| Replay bytes | — | 1 MiB | 8 MiB |
| Conversation history | — | 4 MiB | 64 MiB |
| Idempotency records | 128 | — | 1,024 |

Это начальные пределы для нагрузочной проверки. Для каждой коллекции нужны ограничения байтов и длины отдельных полей: число записей само по себе не ограничивает память.

При переполнении:
- Новая session/conversation/request/proposal не создаётся, если Host-wide cap исчерпан.
- Очередь запросов по умолчанию отсутствует; backpressure выражается явным 503 HOST_CAPACITY или 429 RATE_LIMITED.
- Replay buffer удаляет старые события только в рамках объявленной политики; при утрате cursor отправляется stream.reset, затем клиент загружает snapshot.
- История не обрезается молча. При достижении cap Host отказывает в новой записи либо применяет заранее определённую retention policy; UI получает явный статус.
- Proposal overflow — fail-closed: действие не исполняется без существующего gate и точного proposal ID.

### 4. HTTP, JSON и пагинация — предлагаемые пределы

| Область | Кандидат |
|---|---:|
| Request body | 64 KiB |
| User text UTF-8 | 16 KiB |
| Aggregate request headers | 16 KiB |
| URL/request target | 4 KiB |
| JSON nesting depth | 16 |
| JSON object fields | 64 на объект |
| Нормализованный DTO response | 256 KiB |
| History page | до 50 сообщений и 256 KiB |
| Safe proposal projection | 16 KiB на предложение |

Ограничения применяются до runtime dispatch. Content-Type и UTF-8 проверяются явно; неизвестные поля отклоняются. Ошибка лимита не возвращает тело запроса, секреты, stack trace или provider response.

Пагинация: cursor непрозрачен клиенту, ограничен текущей conversation и Host instance; порядок фиксирован от старых сообщений к новым. Cursor другого Host, некорректный или истёкший cursor требует нового snapshot. limit не может превышать 50. Полная история без pagination запрещена.

### 5. SSE и rate limits — предлагаемые пределы

- Replay: максимум 256 events и 1 MiB на conversation; 8 MiB Host-wide.
- Один event: максимум 16 KiB сериализованного UTF-8 payload.
- Heartbeat: каждые 25 секунд; он не продлевает session/conversation TTL.
- Idle stream: закрытие после 2 минут без полезного обмена; клиент может подключиться заново.
- Reconnect: не более 6 попыток за 2 минуты на session; затем backoff и явное сообщение UI.
- Message submissions: 10 в минуту на session, burst 3; дополнительно 60 в минуту Host-wide.
- Read requests: 60 в минуту на session, burst 10; health/status получают отдельный небольшой бюджет.
- 429 включает Retry-After, если время восстановления известно.

Алгоритм rate limit должен быть определён; token bucket предпочтителен для burst. Счётчики ограничены по памяти и очищаются при expiry session. Rate limit не должен блокировать status/health настолько, чтобы клиент потерял возможность понять состояние Host.

### 6. Shutdown budget — кандидат 15 секунд

| Этап | Бюджет |
|---|---:|
| Прекратить admission новых операций | 1 s |
| Закрыть/завершить SSE и listener admission | 2 s |
| Ожидание терминального состояния активных requests | 9 s |
| Flush обязательных журналов и runtime cleanup | 2 s |
| Освободить lock и удалить descriptor владельцем | 1 s |

Это части одного общего deadline. При его исчерпании процесс завершает работу как unclean; graceful shutdown не заявляется. Нельзя подменять незавершённый request состоянием cancelled, повторять его после restart или считать отсутствие ответа согласием.

### 7. Lock/discovery

- PID-файл сам по себе не является lock.
- Lock обеспечивает атомарное исключительное владение через OS primitive или проверенную библиотеку.
- PID, process start time, instance ID и profile fingerprint — metadata проверки владельца; PID без проверки времени запуска недостаточен.
- Descriptor публикуется атомарно после bind/readiness и содержит только instance ID, PID, время запуска, loopback address/port и protocol major version.
- Descriptor не содержит session credentials, CSRF token, provider keys или другие секреты.
- Каталог и файлы доступны только текущему OS user по ACL/permissions.
- Неоднозначный stale lock означает fail-closed и ручное восстановление; удаление только по возрасту запрещено.

**Открытый блокер:** конкретный lock primitive/library не выбран. Нужен прототип и тесты на Windows/NTFS и Ubuntu/Linux: crash, PID reuse, параллельный запуск, повреждённый descriptor, ACL и stale recovery.

### 8. Проверочная матрица

| Сценарий | Ожидаемый результат |
|---|---|
| Два одновременных запуска одного профиля | Только один lock owner; второй attach или безопасный отказ |
| Crash между bind и descriptor publish | Нет ложного ready; descriptor не считается доверенным |
| PID reuse / stale descriptor | Instance handshake не проходит; fail-closed |
| Idle/absolute session expiry | Новые mutation отклонены; нет скрытого cancel/approval |
| Conversation expiry во время request | Новые сообщения запрещены; активный request не replay |
| Host-wide cap достигнут | Предсказуемый отказ; процесс остаётся управляемым |
| Превышен body/header/JSON depth | Отказ до runtime dispatch |
| Replay byte cap и stale Last-Event-ID | stream.reset и ограниченный snapshot |
| History pagination при новых сообщениях | Нет дубликатов/пропусков по cursor contract |
| Rate burst и несколько sessions | Справедливое ограничение; health/status доступны |
| Shutdown с зависшим provider/action | Deadline соблюдён; unclean отмечен честно |
| Windows/Ubuntu permissions | Descriptor и lock недоступны другим OS users |

### 9. Что остаётся открытым

1. Явное принятие или изменение TTL и численных лимитов владельцем проекта.
2. Конкретный OS lock/library после прототипа.
3. Измерения памяти и latency для выбранных caps.
4. Точный cursor format и retention при одновременном добавлении истории.
5. Host-wide rate limit и fairness для нескольких локальных клиентов.
6. Security/threat model и implementation gate.

**Итог:** разрозненные пробелы превращены в проверяемый набор стартовых предложений. Architecture review не закрыт полностью, реализация не разрешена. Ни один кандидат не считается принятым до явного решения и тестов.

Документ не меняет config/llm.json, approval policy, audio settings, Stage 7 или Stage 10. Runtime Host, Client API, Web и Electron не реализованы.
