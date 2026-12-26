# Модель угроз Runtime Host и Client API v1

[English version](../../../En/Technical/Security/En_RUNTIME_HOST_CLIENT_API_THREAT_MODEL_V1.md)


## 2026-12-26 — результаты начальных loopback boundary checks

Начальный Client API subset локально проверен на 127.0.0.1. Host mismatch вернул 403 HOST_REJECTED; Origin mismatch — 403 ORIGIN_REJECTED; token из query string без auth header не принят (401); token одной session не даёт доступа к другой session (401). Тело сверх body limit вернуло 413, неверный Content-Type — 415, некорректный JSON — 400. Прямой POST /memory/write отсутствует (404). Read rate limit и session cap вернули 429 при превышении соответствующих лимитов.

Это положительные проверки конкретных loopback HTTP boundary сценариев, но не полный threat-model acceptance. Не проверены header/URL/JSON-depth/response-byte limits, CSRF token/browser cookie model, DNS rebinding из реального browser origin, secrets в полном наборе логов/ошибок, SSE replay, idempotency/replay API, DoS/backpressure, Host lock/recovery, OS authentication, secret vault, TLS и remote/multi-user. Capability token не является OS authentication. Implementation Gate остаётся NOT PASSED.

## Дополнение от 2026-12-25 — модель угроз v1

**Статус:** проектная оценка угроз и требований к проверке; реализация не добавляется. Документ объединяет существующие решения Runtime Host, Client API v1, локальной границы Web/Electron и approval gate. Он не утверждает невыбранные механизмы, не принимает кандидатные численные лимиты и не объявляет проверки выполненными.

## Цель и границы

Модель рассматривает локальный однопользовательский Host, доступный через loopback, и будущие поверхности Web и Electron. В область входят запуск и обнаружение Host, bootstrap и сессии клиентов, HTTP/JSON/SSE, DTO, Electron main/preload/renderer, предложения действий, подтверждение и отказ, журналы и ограничение ресурсов.

Текущая CLI/TUI остаётся отдельной интеграцией через существующие команды и CLI approval bridge. Её нельзя считать уже переведённой на Client API. Remote, LAN, multi-user, background service, plugin authentication и voice/tactile approval не входят в v1.

Модель не является аудитом исходного кода, сертификацией безопасности или разрешением на реализацию. Существующие ADR и спецификации остаются источниками проектных контрактов; при расхождении требуется отдельное согласование, а не молчаливое изменение решения.

## Активы и цели защиты

- **Целостность исполнения:** только зарегистрированные действия, проверенные схемы и permissions; consequential actions проходят через единственный host-owned approval gate.
- **Секреты:** provider credentials, bootstrap/session credentials, CSRF token, переменные окружения, содержимое secret storage и чувствительные значения аргументов.
- **Данные пользователя:** persistent и working memory, conversation content, proposals, результаты и диагностические сведения.
- **Состояние Host:** единственный экземпляр на профиль, корректный lifecycle, session ownership, request state, proposal state, event buffers и lock/discovery metadata.
- **Доступность:** ограниченные CPU, память, файловый ввод-вывод, соединения, очереди, активные запросы и журналы.
- **Достоверность интерфейса:** пользователь должен видеть точное действие и существенные аргументы; состояние policy approval нельзя выдавать за человеческое подтверждение.

## Нарушители и предположения

Рассматриваются следующие источники угроз:

1. Вредоносная или скомпрометированная веб-страница, пытающаяся обращаться к loopback Host через браузер пользователя.
2. Локальный процесс с правами того же OS user, который сканирует порт, обращается к API, пытается похитить credential или исчерпать ресурсы.
3. Скомпрометированный или ошибочный renderer, который отправляет неожиданные данные через IPC или пытается получить привилегированные возможности.
4. Недоверенный пользовательский ввод, внешние данные и ответы модели, включая поддельные tool proposals и аргументы.
5. Случайные гонки, повторы, обрывы соединения, рестарт Host и ошибки сериализации/логирования.
6. Злоумышленник с правами администратора/root или полный захват учётной записи пользователя.

Первая версия предполагает один доверенный OS user и локальный профиль. Процесс с теми же правами может обращаться к loopback и потенциально читать доступные этому пользователю файлы или память процесса. Администратор/root, компрометация ОС, физический доступ с возможностью обхода защиты и вредоносное ПО с эквивалентными правами не считаются устранимыми средствами Client API.

## Границы доверия и потоки данных

- **Runtime Host:** доверенный владелец runtime, внутренних объектов, provider credentials, PermissionManager, ActionRegistry, MemoryStore и approval gate. Внешние данные остаются недоверенными даже после транспортной проверки.
- **Web browser:** недоверенная поверхность. Получает только минимальные сериализованные DTO; браузерный origin и loopback не доказывают OS identity.
- **Electron main:** доверенный адаптер запуска/подключения Host и Client API. Данные renderer и ответы IPC всё равно валидируются.
- **Electron preload:** узкий типизированный мост с фиксированным allowlist методов; не предоставляет универсальный IPC, Node API или файловый доступ.
- **Electron renderer:** недоверенная презентационная поверхность. Не получает Host bootstrap secret, provider credentials, permit, actor, permission manager, внутренние proposal objects или доступ к MemoryStore.
- **Модель и tool proposal:** полностью недоверенный источник намерения. Имя действия, аргументы, actor, permission и контекст от модели не являются полномочием.
- **Другие локальные процессы:** находятся вне доверенной границы приложения, даже если работают под тем же OS user.

Целевой поток: клиент → проверка транспорта и сессии → валидация DTO → host-owned orchestration → schema/permission checks → approval gate → действие. Ответ и события возвращаются как ограниченные DTO. Клиент не может перепрыгнуть ни один внутренний этап.

## Сценарии угроз и обязательные меры

### Подмена Origin, CSRF и DNS rebinding

**Угроза:** чужой сайт инициирует запрос к локальному API, использует доверие браузера к cookie или перенаправляет имя хоста на loopback.

**Меры до реализации Web:**
- bind только к loopback; фактический authority сверяется с точным allowlist;
- проверять Host и Origin на каждом browser request, отклонять неожиданные значения и cross-site mutations;
- не включать wildcard CORS; не считать CORS самостоятельной CSRF-защитой;
- использовать host-only HttpOnly SameSite=Strict cookie и отдельный случайный CSRF token в custom header для изменяющих запросов;
- проверять Fetch Metadata как дополнительный сигнал, а не как единственную защиту;
- выдавать bootstrap только со страницы, обслуживаемой тем же Host/origin;
- не помещать credential в URL, fragment, localStorage, sessionStorage, referrer или диагностические сообщения.

**Остаточный риск:** браузерные меры не защищают от локального процесса с теми же правами пользователя и не создают OS-level authentication.

### Кража сессии и повтор запросов

**Угроза:** похищенный session credential, replay старого запроса, перенос credential между Host instances или попытка продолжить сессию после рестарта.

**Меры:**
- session credential ограничен одной client session и одним Host instance; conversation ID не является credential;
- Web credential — только cookie с указанными атрибутами; Electron credential доступен только main и Host через контролируемый канал запуска;
- секреты не передаются renderer/preload, не записываются в URL/descriptor и редактируются в логах;
- после Host restart все временные sessions/conversations отзываются; автоматическое восстановление credential и replay незавершённых запросов запрещены;
- Idempotency-Key ограничивается session и типом операции; тот же ключ с иным payload даёт конфликт;
- неизвестная, истёкшая или чужая сессия отклоняется fail-closed.

Кандидатные формат и retention Idempotency-Key остаются кандидатами из Client API specification; эта модель их не утверждает.

### Гонки и повтор approve/reject

**Угроза:** два клиента одновременно подтверждают и отклоняют одно предложение, повторяют запрос после timeout или пытаются подменить proposal ID/аргументы.

**Меры:**
- решение адресуется точному proposal ID; клиент передаёт только decision и необходимые транспортные метаданные;
- actor, action name, arguments, permission, context и permit назначаются/проверяются доверенным Host, а не клиентом;
- переход proposal state выполняется атомарно внутри единственного approval gate;
- повторное/конкурирующее решение не исполняет действие повторно; идемпотентный ответ не обходит gate;
- expiry, permission, schema и актуальное состояние проверяются непосредственно перед исполнением;
- timeout, disconnect, отсутствие ответа и транспортная ошибка не означают approve;
- UI показывает безопасное представление действия и существенных аргументов до решения; policy-approved read-only действие явно отделено от человеческого подтверждения.

### Утечка секретов через DTO, IPC, ошибки и журналы

**Угроза:** привилегированные внутренние объекты или секреты попадают в renderer, браузер, IPC, JSON-ответ, stack trace, SSE, URL или лог.

**Меры:**
- DTO строятся по allowlist полей, а не сериализацией внутренних объектов;
- запрещены provider credentials, environment, filesystem paths, внутренние registries/stores, permits, authorizer state и полные execution contexts;
- ошибки нормализуются в стабильные безопасные коды; stack trace и внутренние пути не возвращаются клиенту;
- заголовки авторизации, cookies, CSRF/session credentials, ключи и чувствительные аргументы редактируются перед логированием;
- SSE передаёт только ограниченные события и безопасные snapshots; никакой mutation не выполняется через SSE;
- preload экспортирует фиксированные операции, а renderer не выбирает произвольный URL, HTTP method, headers или IPC channel.

### Локальные процессы и доверие к loopback

**Угроза:** другой процесс пользователя обнаруживает порт и обращается к API напрямую, читает descriptor или пытается использовать bootstrap endpoint.

**Меры:**
- loopback ограничивает сетевую экспозицию, но никогда не рассматривается как аутентификация;
- descriptor содержит только диагностические instance metadata и не содержит session/bootstrap secrets;
- bootstrap credential передаётся по контролируемому каналу и не выводится в stdout/stderr;
- session validation, origin checks, CSRF и rate/resource limits обязательны; случайный порт не является секретом;
- права runtime-каталога и lock/discovery files ограничиваются текущим OS user; конкретный lock primitive остаётся открытым до прототипа;
- remote/LAN и multi-user режим запрещены до отдельной модели principal, OS authentication, secret vault, TLS и новой оценки угроз.

**Остаточный риск:** вредоносный процесс с теми же правами пользователя остаётся существенной угрозой. Session/CSRF не создают sandbox и не защищают от полного захвата пользовательской учётной записи.

### Отказ в обслуживании и исчерпание ресурсов

**Угроза:** чрезмерные HTTP тела/заголовки/URL, множество сессий, conversations, requests, proposals, SSE streams, reconnect loops, медленные клиенты или переполнение журналов исчерпывают ресурсы Host.

**Меры:**
- применять согласованные лимиты размера до полного чтения/парсинга тела; отклонять неподдерживаемые типы и malformed input;
- ограничивать число сессий, conversations, активных requests, pending proposals, SSE streams и событий replay buffer;
- использовать rate limits с ограниченной памятью и определённым поведением при переполнении;
- пагинация и верхние границы обязательны для списков и snapshots;
- таймауты и backpressure должны ограничивать медленные клиенты и долгие операции;
- Host-wide лимиты должны действовать совместно с лимитами на conversation, а не только на отдельное соединение;
- shutdown и cleanup освобождают принадлежащие текущему instance ресурсы и не воспроизводят side effects.

Численные значения из Resource Limits Proposal v1.1 — кандидаты, не утверждённые настройки. До принятия нужны нагрузочные и граничные тесты на Windows и Ubuntu.

### Lock, discovery и подмена экземпляра Host

**Угроза:** два Host запускаются для одного профиля, stale descriptor указывает на чужой процесс/порт, PID повторно используется или endpoint подменяется.

**Меры:**
- один Host на профиль; lock должен быть реальным эксклюзивным механизмом, PID-файл сам по себе недостаточен;
- descriptor публикуется атомарно после bind и readiness check, содержит instance ID и фактический loopback authority;
- клиент сверяет instance ID и выполняет health/readiness handshake; открытый порт или наличие файла не доказывают личность Host;
- удалять descriptor/освобождать lock может только владелец текущего instance ID;
- stale lock не удаляется автоматически только по возрасту или отсутствию PID; неразрешимая неопределённость приводит к fail-closed;
- выбор механизма lock остаётся открытым до прототипа, crash recovery и тестов Windows/Ubuntu.

## Реестр рисков и остаточные ограничения

| Риск | Приоритет до проверки | Основная защита | Остаточный риск |
|---|---|---|---|
| CSRF / DNS rebinding | Высокий | точный Host/Origin allowlist, CSRF, same-origin bootstrap | локальный процесс обходит browser boundary |
| Кража session credential | Высокий | host-only cookie / main-only secret, короткая сессия, redaction | компрометация процесса/учётной записи |
| Approval replay/race | Критический | атомарный gate, точный proposal ID, idempotency | ошибка реализации или некорректный action handler |
| Утечка DTO/IPC/logs | Высокий | allowlist DTO, узкий preload, безопасные ошибки и redaction | неучтённое поле/новый канал |
| Локальный процесс того же пользователя | Высокий | ограниченный bootstrap, сессии, лимиты, ACL | loopback не изолирует процессы одного пользователя |
| DoS/resource exhaustion | Высокий | лимиты, rate limiting, backpressure, pagination | корректные лимиты ещё не измерены |
| Подмена Host/lock descriptor | Высокий | exclusive lock, атомарный descriptor, instance handshake | lock primitive и recovery ещё не выбраны |

Приоритеты являются качественной оценкой для планирования проверок, а не количественной оценкой вероятности/ущерба и не доказательством приемлемости риска.

## Матрица обязательной проверки

| Проверка | Ожидаемый результат | Состояние |
|---|---|---|
| Cross-origin form/fetch mutation | отклонено до изменения состояния | Не выполнено; требуется тест |
| Host/Origin mismatch и DNS rebinding | fail-closed, listener не расширяет bind | Не выполнено; требуется тест |
| Cookie/CSRF absence, mismatch, expiry | запрос отклонён | Не выполнено; требуется тест |
| Session theft/replay across Host restart | старая сессия недействительна, replay отсутствует | Не выполнено; требуется тест |
| Idempotency same key/same payload | исходный результат без повторного side effect | Не выполнено; требуется тест |
| Idempotency same key/different payload | 409 conflict | Не выполнено; требуется тест |
| Concurrent approve vs reject | ровно одно атомарное решение; максимум одно исполнение | Не выполнено; требуется тест |
| Expired/unknown/foreign proposal ID | отказ без исполнения | Не выполнено; требуется тест |
| DTO/IPC/error/log secret scan | секреты и внутренние объекты отсутствуют | Не выполнено; требуется тест |
| Renderer IPC abuse | неизвестный канал/аргумент отклонён main/preload | Не выполнено; требуется тест |
| Oversized body/header/URL and slow client | ограниченный отказ без роста ресурсов | Не выполнено; требуется тест |
| Session/request/proposal/SSE floods | лимиты соблюдаются и Host остаётся доступен | Не выполнено; требуется нагрузочный тест |
| Concurrent Host startup/crash/stale lock | один владелец; безопасный fail-closed recovery | Не выполнено; требуется тест |
| Windows и Ubuntu parity | одинаковые security invariants на обеих платформах | Не выполнено; требуется тест |

Проверки должны охватывать положительные и отрицательные случаи, конкурентность, рестарт, границы размеров и реальные платформенные особенности. Прохождение общих unit tests не заменяет интеграционные browser/Electron/Host tests.

## Условия допуска и открытые решения

До реализации Host/Client API/Web/Electron необходимо:
1. Утвердить точные TTL и лимиты после измерений, а не принимать предложенные значения автоматически.
2. Выбрать и проверить single-instance lock, discovery, ACL и stale recovery на Windows и Ubuntu.
3. Зафиксировать точный bootstrap/session lifecycle и безопасное хранение credentials для Web и Electron.
4. Утвердить схемы DTO, error mapping, log redaction, SSE event allowlist и HTTP limits.
5. Проверить атомарность approval, идемпотентность и отсутствие повторного исполнения на реальном host adapter.
6. Реализовать и пройти матрицу browser, Electron IPC, DoS, lock/recovery и cross-platform security tests.
7. Выполнить повторный threat review после появления конкретной реализации и до включения любых новых surface.

**Итог:** проектная база определяет сильные границы Host и approval gate, но не устраняет риск локальных процессов того же пользователя и не доказывает безопасность будущего транспорта. До прохождения проверок модель остаётся незакрытой, а implementation gate — не пройденным.

## Связанные документы

- [Client API и граница Host](../Architecture/Ru_CLIENT_API_HOST_BOUNDARY_DESIGN.md)
- [Спецификация Client API v1](../Architecture/Ru_CLIENT_API_PROTOCOL_SPEC.md)
- [Жизненный цикл Runtime Host](../Architecture/Ru_RUNTIME_HOST_LIFECYCLE_DESIGN.md)
- [Предложение лимитов Host/Client API v1.1](../Architecture/Ru_HOST_CLIENT_RESOURCE_LIMITS_PROPOSAL_V1_1.md)
- [Варианты блокировки единственного Host](../Architecture/Ru_HOST_SINGLE_INSTANCE_LOCK_OPTIONS_V1.md)
- [Политика подтверждения](./Ru_APPROVAL_POLICY_DESIGN.md)
- [Граница доверия Host и выполнения действий](./Ru_TRUST_BOUNDARY_DESIGN.md)
- [Реестр точек входа](./Ru_ENTRY_POINT_INVENTORY.md)
