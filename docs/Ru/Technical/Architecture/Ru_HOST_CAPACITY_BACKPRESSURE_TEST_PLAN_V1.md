# План испытаний ёмкости, backpressure и rate limits Runtime Host v1

[English version](../../../En/Technical/Architecture/En_HOST_CAPACITY_BACKPRESSURE_TEST_PLAN_V1.md)


## 2026-12-26 — частичная проверка capacity и rate limits

В live HTTP-проверке начального Client API подтверждены: 8 одновременных sessions принимаются, 9-я отклоняется HTTP 429; read rate limit допускает 60 запросов в окне, 61-й возвращает HTTP 429; тело 70 000 bytes отклоняется HTTP 413; user text 16 385 UTF-8 bytes отклоняется HTTP 413. Это подтверждает только эти конкретные границы и не является нагрузочным тестом.

Не проверены: 10 message submissions/minute, 64 conversations, 4 Host-wide active requests, 32 proposals/session, response-byte caps, JSON nesting/header/URL limits, fairness, slow-client backpressure, memory pressure, recovery under load и cross-platform load. CAP acceptance остаётся частичным / NOT PASSED; значения из proposal не следует считать всецело валидированными.

## Дополнение от 2026-12-25 — test plan v1

**Статус: TEST PLAN / DESIGN ONLY.** Документ задаёт будущую проверочную матрицу. Он не утверждает лимиты, не меняет runtime/config и не разрешает реализацию или нагрузочные испытания на пользовательской среде.

## 1. Цель и область

Определить, как проверять ограниченность ресурсов локального single-user Runtime Host и предсказуемое поведение при достижении лимитов. Главная цель — исключить неограниченный рост памяти, скрытые очереди/retry, starvation отдельных клиентов и потерю управляемости Host под нагрузкой.

План охватывает:
- caps на уровне client session, conversation и всего Host;
- конкуренцию и fairness между сессиями;
- pending proposals, active requests и SSE streams;
- replay, историю и idempotency stores по count и bytes;
- HTTP body/header/URL, JSON depth/fields и DTO response;
- rate limits, burst, Retry-After и отдельный health/status budget;
- backpressure, безопасные ошибки и восстановление после освобождения ресурсов;
- shutdown при насыщенной системе;
- отдельную проверку Windows и Ubuntu.

Вне scope: удалённые/LAN-клиенты, multi-user сервер, распределённая очередь, autoscaling и production load testing. Для них требуется отдельная архитектура и threat review.

## 2. Принципы и инварианты

1. Ограничения действуют одновременно на уровне ресурса, session и Host. Per-session cap не заменяет Host-wide cap.
2. Проверка размера выполняется до дорогостоящего parsing, DTO mapping, помещения в очередь или runtime dispatch, где это технически возможно.
3. При достижении лимита Host возвращает согласованный явный отказ: 413, 429, 409 или 503. Не допускаются скрытая очередь, бесконечный retry или обход лимита.
4. Отказ из-за capacity не должен исполнять действие частично и не должен создавать proposal/request, который клиенту выглядит принятым.
5. Переполнение одного клиента не должно лишать ресурсов остальные сессии и не должно блокировать health/status.
6. Все временные коллекции ограничены одновременно количеством записей, размером одного элемента и суммарным объёмом.
7. Replay overflow не должен молча терять события: применяется согласованная reset/snapshot semantics.
8. История не обрезается молча; клиент получает явный статус и согласованное поведение retention.
9. Rate limit и capacity limit — разные механизмы; увеличение rate budget не отменяет caps активных ресурсов.
10. Освобождение ресурса возвращает Host в рабочее состояние без рестарта, если это предусмотрено контрактом.
11. Ошибка, timeout, overload и неизвестный результат не считаются успехом, отменой или согласием.
12. Ни один тест не использует реальную пользовательскую память, credentials или production-профиль.

Эти инварианты являются требованиями к будущей реализации, а не утверждением, что они уже обеспечены.

## 3. Кандидатные значения

Все числа ниже взяты из Host/Client API Resource Limits Proposal v1.1 и остаются кандидатами:

| Ресурс | Кандидат |
|---|---:|
| Client sessions на Host | 8 |
| Conversations на session / Host | 16 / 64 |
| Active requests на conversation / Host | 1 / 4 |
| Pending proposals на conversation / Host | 8 / 32 |
| SSE streams на session / Host | 4 / 16 |
| Replay events на conversation / Host | 256 / 2,048 |
| Replay bytes на conversation / Host | 1 MiB / 8 MiB |
| Conversation history на conversation / Host | 4 MiB / 64 MiB |
| Idempotency records на session / Host | 128 / 1,024 |
| Request body | 64 KiB |
| User text UTF-8 | 16 KiB |
| Aggregate request headers | 16 KiB |
| URL/request target | 4 KiB |
| JSON nesting depth | 16 |
| JSON object fields | 64 на объект |
| Нормализованный DTO response | 256 KiB |
| History page | до 50 сообщений и 256 KiB |
| Safe proposal projection | 16 KiB на предложение |
| Message submissions | 10/minute/session, burst 3; 60/minute Host-wide |
| Read requests | 60/minute/session, burst 10 |
| SSE event payload | 16 KiB |
| Reconnect | не более 6 попыток за 2 минуты на session |

Значения не являются утверждёнными defaults и не должны переноситься в runtime config до отдельного решения. Если другие существующие границы строже, приоритет имеет более строгая граница.

## 4. Модель нагрузки и измерения

Будущая реализация должна измеряться по отдельным измерениям:
- count: количество объектов;
- bytes: сериализованный и удерживаемый объём;
- concurrency: число одновременно выполняемых операций;
- rate: число операций в интервале и burst;
- latency: время ответа при нормальной нагрузке и overload;
- fairness: возможность независимой session продолжать работу;
- recovery: поведение после освобождения ресурса.

Для каждого теста фиксируются commit, ОС, runtime version, профиль, параметры, входная нагрузка, пиковые count/bytes, latency, HTTP/error code, число выполненных side effects и безопасно отредактированные логи. Нагрузочный генератор должен быть детерминированным и не использовать реальные пользовательские данные.

## 5. Матрица обязательных испытаний

| ID | Сценарий | Критерий PASS |
|---|---|---|
| CAP-01 | Session Host-wide cap | При достижении cap новая session отклоняется; существующие остаются работоспособны |
| CAP-02 | Conversation per-session cap | Лимит одной session не позволяет ей занять весь Host capacity |
| CAP-03 | Conversation Host-wide cap | Новая conversation отклоняется предсказуемо без частичного создания |
| CAP-04 | Active request per-conversation cap | Второй конкурентный request отклоняется/конфликтует; двойного исполнения нет |
| CAP-05 | Active request Host-wide cap | При исчерпании общего cap новые запросы получают согласованный отказ |
| CAP-06 | Fairness между sessions | Насыщенная session не блокирует допустимые операции другой session |
| CAP-07 | Pending proposal cap | Переполнение fail-closed; action не исполняется и gate не обходится |
| CAP-08 | SSE stream caps | Превышение session/Host cap закрывает или отклоняет только лишний stream |
| CAP-09 | Replay event count cap | Срабатывает согласованный reset/snapshot; память не растёт сверх cap |
| CAP-10 | Replay byte cap | Byte cap соблюдается даже при малом числе крупных событий |
| CAP-11 | Максимальный SSE event | Событие сверх payload cap отклоняется или безопасно обрабатывается без усечения, меняющего смысл |
| CAP-12 | History per-conversation/Host bytes | Новая запись не приводит к неограниченному росту; поведение явно сообщается клиенту |
| CAP-13 | Idempotency record caps | Per-session и Host-wide caps соблюдаются; повтор не создаёт side effect |
| CAP-14 | Request body boundary | Тело в пределах лимита принимается; превышение получает 413 до runtime dispatch |
| CAP-15 | User text UTF-8 boundary | Проверяется байтовый UTF-8 размер, а не количество символов; превышение отклоняется |
| CAP-16 | Headers and URL boundary | Превышение aggregate headers или request target отклоняется до обработки |
| CAP-17 | JSON structural limits | Depth/field-count overflow отклоняется до DTO/runtime dispatch; parser не падает процессом |
| CAP-18 | DTO/proposal response cap | Большой response/projection ограничивается согласованным отказом; секреты не попадают в ошибку |
| CAP-19 | History pagination | Page size и response bytes соблюдаются; cursor не даёт пропусков/дубликатов по принятому ordering |
| CAP-20 | Message rate and burst | Лимит и burst работают по согласованному алгоритму; превышение получает 429/Retry-After |
| CAP-21 | Read rate and burst | Read budget ограничен отдельно; health/status не вытесняются обычными reads |
| CAP-22 | Reconnect rate | Превышение reconnect budget вызывает backoff/явное состояние, а не бесконечные подключения |
| CAP-23 | Recovery after capacity release | После освобождения ресурса допустимый новый запрос проходит без рестарта Host |
| CAP-24 | Overload and shutdown | Host прекращает admission и соблюдает принятый shutdown contract; неизвестные операции не объявляются успешными |
| CAP-25 | Cross-platform repeatability | Применимые проверки проходят отдельно на Windows и Ubuntu с зафиксированными различиями |

## 6. Backpressure и поведение отказа

До реализации требуется утвердить для каждого ресурса:
- точный статус и стабильный error code;
- является ли отказ немедленным или допустима ограниченная очередь;
- можно ли повторить запрос и по какому сигналу;
- как клиент узнаёт, что request/proposal не был создан;
- освобождается ли частично выделенный ресурс;
- какой статус health/status показывает при деградации;
- какие ресурсы остаются зарезервированными для управления Host.

Базовое требование: очередь по умолчанию отсутствует. Если конкретная очередь будет отдельно одобрена, она должна иметь жёсткие count/byte caps, deadline и fairness policy. Не допускается скрытое ожидание без видимого состояния.

Ошибки overload должны быть нормализованы и не содержать request body, credentials, stack trace, provider response или внутренних путей. Retry-After выдаётся только если сервер может обоснованно указать интервал; клиент не должен превращать 429/503 в агрессивный цикл повторов.

## 7. Алгоритм rate limiting и fairness — открытые решения

Resource Limits Proposal v1.1 предлагает token bucket для burst, но алгоритм пока не утверждён. До реализации нужно решить:
1. monotonic clock и точность временного окна;
2. token bucket или другой алгоритм для каждого класса операций;
3. отдельные budgets для health/status, reads, message submission, reconnect и SSE;
4. как учитываются одновременные запросы и несколько вкладок одной session;
5. ключи изоляции и fairness между sessions;
6. поведение при перезапуске Host и очистке счётчиков;
7. Retry-After rounding и отсутствие скрытого client retry;
8. защита от обхода через параллельные соединения.

Тесты должны проверять семантику, а не подгонять реализацию под заранее выбранный алгоритм до принятия решения.

## 8. Безопасная тестовая процедура

- Использовать отдельные временные профили и синтетические данные.
- Запускать нагрузку только после отдельного допуска и на изолированной тестовой машине.
- Не использовать production provider credentials, пользовательскую память или реальные proposals.
- Установить внешний предел времени, CPU и памяти самого тестового процесса.
- Проверить остановку генератора нагрузки и завершение дочерних процессов после каждого сценария.
- Не считать успешный HTTP ответ доказательством отсутствия лишних side effects: проверять количество созданных request/proposal/action.
- Отдельно фиксировать результаты Windows и Ubuntu.
- При сбое сохранять минимальный безопасный диагностический пакет без секретов и тел запросов.

## 9. Открытые решения перед реализацией

1. Принять или изменить count/byte caps для каждого уровня.
2. Утвердить точные error codes и retry semantics для каждого отказа.
3. Утвердить алгоритм rate limiting и fairness.
4. Определить резерв capacity для health/status, shutdown и management operations.
5. Утвердить политику replay overflow и snapshot consistency.
6. Утвердить поведение history при достижении byte cap — отказ, retention или архивирование.
7. Утвердить политику pending proposal overflow без обхода approval gate.
8. Определить, какие ресурсы и счётчики сбрасываются при Host restart.
9. Определить, какие показатели допустимо раскрывать в status без утечки внутренних деталей.
10. Увязать capacity limits с TTL/cleanup и lifecycle test plan.
11. Утвердить минимальные характеристики тестовой машины и повторяемую нагрузочную методику.
12. Подтвердить отдельные Windows/Ubuntu критерии.

## 10. Доказательства и текущий статус

Каждый CAP-сценарий получает отдельный статус:
- **PASS** — критерий воспроизводимо выполнен;
- **FAIL** — зафиксировано нарушение;
- **NOT TESTED** — нет запуска или достаточного доказательства.

**Текущий статус: NOT TESTED / IMPLEMENTATION NOT AUTHORIZED.** Это план будущих проверок. Ни один CAP-сценарий не запускался; численные пределы остаются кандидатами; Host/Client API runtime не реализованы. CI репозитория не заменяет capacity/load tests.

Связанные документы:
- [Предложение ресурсных лимитов Host/Client API v1.1](./Ru_HOST_CLIENT_RESOURCE_LIMITS_PROPOSAL_V1_1.md)
- [Спецификация Client API v1](./Ru_CLIENT_API_PROTOCOL_SPEC.md)
- [Контракт взаимодействия пользовательских поверхностей](./Ru_CLIENT_SURFACE_INTERACTION_CONTRACT.md)
- [План испытаний жизненного цикла сессий и разговоров Host v1](./Ru_HOST_SESSION_CONVERSATION_LIFECYCLE_TEST_PLAN_V1.md)
- [План испытаний блокировки и восстановления Host v1](./Ru_HOST_LOCK_RECOVERY_TEST_PLAN_V1.md)
- [Модель угроз Runtime Host и Client API v1](../Security/Ru_RUNTIME_HOST_CLIENT_API_THREAT_MODEL_V1.md)
- [Implementation Gate Runtime Host / Client API v1](./Ru_RUNTIME_HOST_CLIENT_API_IMPLEMENTATION_GATE_V1.md)
