# Stage 7 — результаты контролируемого smoke test Ollama adapter

**Дата локального запуска:** 2026-12-24  
**Проверенный Git HEAD во время запуска:** `2986ec4ced73786f234501dc51914806162cc182`  
**Ветка:** `main`  
**Статус:** контролируемый smoke test через application adapter выполнен; результаты ниже получены в локальном запуске пользователя.

## 1. Среда и конфигурация

- Ollama **0.32.6**.
- Модель **`ministral-3:3b`**.
- `num_ctx=4096`; значение и настройки Ollama не менялись.
- CLI запущен из GitPublish через `npm start -- --llm-config ...`.
- Основной репозиторный `config/llm.json` оставался выключенным: `enabled: false`, `defaultProvider: "mock"`, `providers.ollama.enabled: false`.
- Включённые профили хранились вне репозитория:
  - `D:\Kapuna_Smoke\llm.ollama.json` — `timeoutMs: 120000`, Ollama enabled, модель `ministral-3:3b`, loopback `http://127.0.0.1:11434`.
  - `D:\Kapuna_Smoke\llm.timeout.json` — те же provider/model/endpoint, `timeoutMs: 1`.
- Timeout-профиль сначала не загрузился из-за UTF-8 BOM, добавленного PowerShell при записи JSON. После перезаписи в UTF-8 без BOM файл прошёл JSON validation (первые байты `7B 0D 0A`) и CLI запустился. Это особенность локальной записи файла PowerShell, а не дефект Karina.
- Модельный tokenizer загрузился: Tekken v13, vocab size 131072, asset SHA-256 `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`; диагностированная конфигурация pre-tokenizer — llama.cpp b10242 compatibility pattern + category collapse.

## 2. Сценарии и измеренные результаты

### A. Запуск CLI и обычный диалог — PASS

CLI успешно загрузил временный Ollama profile, tokenizer, MemoryStore и WorkingMemoryStore, зарегистрировал 23 системных действия и запустил ядро.

Команда `диалог` вернула реальный ответ модели. Наблюдавшийся ответ начинался: «Я работаю на основе модели Ministral-3 (3B)…» и далее предлагал помощь с вопросами и объяснениями. В этом text-only сценарии model tool calls не наблюдались.

Ограничение доказательства: точного сравнения SHA-256 файлов памяти до и после обычного диалога не было. Поэтому отсутствие записей в этом конкретном сценарии отражает наблюдение transcript, но не отдельную hash-проверку.

### B. Предложение read-only действия и явное подтверждение — PASS

Запрос через `инструменты` подготовил ровно одно предложение:
- ID: `cd8ed170-4633-47a6-9b18-524443b63ea7`;
- действие: `memory.recall`;
- разрешение: `memory.read`;
- аргументы: запрос о результатах проверки токенизатора Karina_Core для `ministral-3:3b`.

До команды подтверждения предложение оставалось staged и не исполнялось. После явной команды `подтвердить cd8ed170-4633-47a6-9b18-524443b63ea7` действие выполнилось один раз, результат вернулся модели, и модель ответила, что соответствующих сохранённых результатов в доступной памяти не найдено. Результат не следует трактовать как доказательство, что исторические тесты не проводились; проверялось только наличие подходящих фактов в сохранённой памяти.

### C. Проверка неизменности памяти после read-only recall — PASS

Контрольные SHA-256 до и после `memory.recall` совпали для всех трёх файлов; финальная проверка после timeout также показала те же значения:

| Файл | SHA-256 |
|---|---|
| `memory\.gitkeep` | `01BA4719C80B6FE911B091A7C05124B64EEECE964E09C058EF8F9805DACA546B` |
| `memory\store.json` | `E07059BA0D61F686AD82635CE65FF25BD26AD48CA2CB929BCA12596E17552069` |
| `memory\working-memory.json` | `E5F5EE40602B3063282F47BBFF15FE977FFD582F1CB9D232D125C97A0C1EF3BE` |

Это подтверждает неизменность этих файлов в интервале от baseline перед `memory.recall` до финальной проверки. Baseline был снят после обычного диалога, поэтому он не доказывает неизменность файлов относительно состояния до диалога.

### D. Отклонение предложения — PASS

В первой попытке запрос на запись фразы `SMOKE_REJECTION_TEST_20261224` не создал write-предложение: модель попросила дополнительный контекст. Это безопасное поведение модели, но не тест отклонения write-действия.

Следующий read-only запрос подготовил одно предложение:
- ID: `24d54232-ca7e-48f6-92fa-21ab1b2ca1b0`;
- действие: `memory.recall`;
- разрешение: `memory.read`.

Команда `отклонить 24d54232-ca7e-48f6-92fa-21ab1b2ca1b0` вернула подтверждение, что предложение отклонено и действие не выполнялось. Модель получила отказ. Таким образом, проверено отклонение read-only предложения, не write-предложения.

### E. Timeout и восстановление CLI — PASS

Профиль `D:\Kapuna_Smoke\llm.timeout.json` с `timeoutMs: 1` успешно загрузился после удаления BOM. Запрос через `диалог` вернул точный наблюдавшийся результат:

```text
Диалог не выполнен (LLM_TIMEOUT): Превышено время ожидания диалоговой сессии (1 мс).
```

CLI не завис и вернул приглашение `Карина Хитори>`, после чего принял команду завершения.

### F. Завершение и финальное состояние — PASS

Команда `выход` штатно остановила ядро. Последующая проверка показала:
- соответствующий процесс Node/Karina не обнаружен;
- `config/llm.json` остался `enabled: false`, `defaultProvider: "mock"`, `providers.ollama.enabled: false`;
- Git branch — `main`, HEAD — `2986ec4ced73786f234501dc51914806162cc182`;
- tracked/staged изменений в Git не было; единственная запись `?? .vs/` — ранее существовавшая неотслеживаемая папка;
- SHA-256 трёх файлов памяти остались равны baseline перед recall.

## 3. Последующая автоматизированная проверка — CI #921

GitHub Actions [Tests #921](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51749817495) для коммита `99fbb979c32b72cd2c52f034a1814786049d5f1a` завершился **success**; оба задания Node.js 22 на Windows и Ubuntu завершились успешно.

Автоматические тесты подтверждают:
- Ctrl+C отменяет активную CLI-команду через AbortSignal, не закрывая CLI; Ctrl+C без активной команды завершает CLI.
- Сигнал передаётся через команды диалога и инструментов, а также через screen/vision flow.
- Ollama и OpenAI-compatible адаптеры передают активный AbortSignal в HTTP `fetch`; in-flight abort нормализуется в `ABORTED`.
- Для `working-memory.add` тесты с контролируемым тестовым провайдером подтверждают: предложение остаётся pending без записи до approval; явное CLI-подтверждение выполняет запись ровно один раз; rejection оставляет записи и историю без изменений.
- Lab token-ID parity — **343/343** на Windows и Ubuntu. Windows memory-storage replacement check прошёл; на Ubuntu он пропущен как Windows-only. Информационные native compatibility-regex harness checks завершились успешно; диагностические расхождения не являются production token-ID parity.

CI #921 — hosted CI, а не локальный запуск PowerShell/Ollama. Lifecycle-тесты write proposal используют тестовый provider, а не реальную модель. Они не доказывают остановку серверных вычислений после HTTP abort.

## 4. Ограничения и оговорки

- После первоначального smoke test CLI получил request-scoped cancellation: Ctrl+C при активной команде вызывает `AbortController.abort()` и передаёт `AbortSignal` в слой команды. Автотесты покрывают отмену без закрытия CLI, idle/повторный Ctrl+C для завершения и передачу сигнала через `диалог`, `инструменты` и screen/vision flow. **Новое интерактивное поведение ещё не проверено локальным Ollama smoke test.**
- Автотесты обоих HTTP-адаптеров подтверждают передачу активного `AbortSignal` в `fetch` и нормализацию in-flight abort в `ABORTED`. Это подтверждает клиентскую обработку отмены, но не прекращение вычислений на стороне Ollama или удалённого сервера.
- Для обычного диалога нет точного сравнения SHA-256 до/после; hash baseline снят после него.
- Production token-ID parity не подтверждена. Проверялись ответы/счётчики на конкретных сценариях; production API не предоставил массивы token ID.
- Universal prompt parity не заявляется. Совпадение prompt counts на ранее зафиксированных четырёх fixtures — ограниченное fixture-specific свидетельство, не универсальная гарантия.
- Lab token-ID parity остаётся **343/343**; это результат Lab diagnostic и не доказывает production token-ID parity.
- Remote provider и GUI confirmation не тестировались.
- Отклонено read-only предложение; write-предложение для проверки rejection модель не сформировала.
- Timeout проверен через application path; отмена HTTP-запроса и прекращение вычисления на стороне Ollama не проверялись.
- Первичная ошибка timeout-профиля была вызвана BOM в JSON; после записи без BOM запуск и timeout-проверка прошли.

## 5. Итоговая граница результата

Это контролируемый smoke test реального локального Ollama provider **через application adapter и CLI**, а не benchmark и не прямой тест Ollama API. Он подтверждает работоспособность проверенных сценариев на указанной локальной среде и HEAD. Он **не** доказывает universal prompt parity, production token-ID parity, remote-provider readiness, GUI approval или request cancellation.

Production code, tests, tokenizer assets, permissions, memory schema, workflows и Ollama settings в рамках локального smoke test не менялись. В закоммиченном состоянии `config/llm.json` остаётся выключенным (`enabled: false`).
