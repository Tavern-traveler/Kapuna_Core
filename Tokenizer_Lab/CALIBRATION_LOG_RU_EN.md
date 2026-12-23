# Tokenizer calibration log / Журнал калибровки токенизатора

## English version / Английская версия

## Scope / Назначение

This log records reproducible tokenizer and Ollama prompt-count experiments for the `ministral-3:3b` tag. It separates user-run measurements, independent repository tests, and hypotheses. No model settings or `num_ctx` values are changed by the calibration work.

Этот журнал фиксирует воспроизводимые проверки токенизатора и подсчёта prompt для тега `ministral-3:3b`. Измерения пользователя, независимые тесты репозитория и гипотезы разделены. В ходе калибровки настройки модели и `num_ctx` не изменяются.

## Pinned environment / Зафиксированная среда

| Item | Value |
|---|---|
| Model tag | `ministral-3:3b` |
| Ollama | `0.32.6` (user-reported local runtime) |
| Mistral Common | `1.12.0` (bundled environment metadata) |
| Tekken asset | `Tokenizer_Lab/tekken.json` |
| Tekken asset SHA-256 | `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843` |
| Repository baseline | `repo_canonical_3.zip` |
| Repository ZIP SHA-256 | `1bdb5e5706940b89939a4928f064b192b7ffdd64fb4b5692719b44ccc78de056` |

## Baseline test record / Исходная запись тестов

| Run | Runtime | Tests | Result |
|---|---|---:|---|
| User run, 2026-12-21 | Windows, Node.js `v22.16.0` | 649 | **649 passed, 0 failed**; 29.86 s |
| Independent run from `repo_canonical_3.zip` | Linux, Node.js `v22.16.0` | 649 | **649 passed, 0 failed**; 9.18 s |

The full suite was run before calibration changes. No production source files have been modified in this investigation.

Полный набор тестов выполнен до изменений калибровки. В ходе этого исследования рабочие файлы приложения пока не изменялись.

## Previously measured prompt counts / Ранее полученные значения

The following values were reported from the user's local `MistralTokenizer` and Ollama runs on 2026-12-21. The positive delta means Ollama reported one more prompt token.

Следующие значения получены в локальных запусках пользователя через `MistralTokenizer` и Ollama 21.12.2026. Положительная разница означает, что Ollama сообщила на один токен больше.

| Scenario | MistralTokenizer | Ollama `prompt_eval_count` | Delta |
|---|---:|---:|---:|
| One exchange | 21 | 22 | +1 |
| Two exchanges | 40 | 41 | +1 |
| Three exchanges | 52 | 53 | +1 |
| System: `Ты — Карина Хитори, персональный помощник.`; user: `Привет! Расскажи о себе.` | 28 | 29 | +1 |
| Same system; user: `Назови своё имя.` | 24 | 25 | +1 |
| User only: `Привет! Расскажи о себе.` | 13 | 563 | +550 |

Six system-present checks were reported as showing the same non-accumulating `+1` delta. Five concrete rows are preserved above; the sixth input/count pair is not present in the recovered record and is intentionally not reconstructed.

Пользователь сообщил о шести проверках с SystemMessage, во всех наблюдалась одинаковая, не накапливающаяся разница `+1`. Выше сохранены пять конкретных пар; входные данные и значения шестой проверки в восстановленной записи отсутствуют и не реконструируются.

The `+550` user-only result is a separate condition. It is consistent with Ollama applying a model-level `SYSTEM` fallback when no explicit system message is sent, but the exact fallback content and its token contribution have not yet been isolated by this experiment.

Результат `+550` без SystemMessage — отдельное условие. Он согласуется с применением Ollama встроенного в модель `SYSTEM` fallback при отсутствии явного system-сообщения, однако точное содержимое fallback и его вклад в число токенов этим экспериментом ещё не изолированы.

## Independent JS counter check / Независимая проверка JS-счётчика

Using the exact two system-present inputs above, the JavaScript counter in `src/llm/tokenizers/tekken-v13.js` returned:

| Scenario | Karina JS prompt count | Previously measured Ollama count |
|---|---:|---:|
| System + `Привет! Расскажи о себе.` | 29 | 29 |
| System + `Назови своё имя.` | 25 | 25 |

This is evidence that the repository's llama.cpp-default pre-tokenization path matches the two recorded Ollama counts. It does not by itself prove parity for every prompt, history shape, tool schema, or runtime build.

Для двух точных запросов с SystemMessage JS-счётчик совпал с ранее полученными значениями Ollama. Это подтверждает совпадение на этих двух примерах, но не доказывает универсальное совпадение для любых prompt, истории, схем инструментов или сборки runtime.

## Working hypothesis / Рабочая гипотеза

The earlier interpretation of `tokenizer.ggml.pre=default` as proof that the hand-written JavaScript `default` split pipeline was correct is superseded by the differential run below. The metadata value is real, but the diagnostic comparison shows that the current JS implementation of that path does not reproduce the Tekken text counts on the extended samples. Metadata alone does not validate the custom port.

Ранее сделанная трактовка `tokenizer.ggml.pre=default` как доказательства корректности написанного вручную JS-пайплайна `default` заменяется результатами дифференциального запуска ниже. Значение метаданных действительно присутствует, однако сравнение показывает, что текущая JS-реализация этого пути не воспроизводит подсчёты Tekken на расширенных примерах. Одних метаданных недостаточно для подтверждения корректности собственного порта.

**Status: superseded hypothesis.** The precise relationship between GGUF's `default` label, llama.cpp's actual selected tokenizer implementation, the Tekken JSON regex, and Ollama's final prompt rendering still requires source-level verification. No production correction is accepted yet.

**Статус: прежняя гипотеза заменена.** Точная связь между меткой `default` в GGUF, фактически выбранной реализацией токенизатора llama.cpp, regex из Tekken JSON и итоговым рендерингом prompt в Ollama всё ещё требует проверки по исходному коду. Исправление production-кода пока не принимается.

## Next controlled run / Следующий контролируемый запуск

Run from the repository root in the bundled Windows environment:

```powershell
.\Tokenizer_Lab\.venv\Scripts\python.exe .\Tokenizer_Lab\diagnose_prompt_parity.py
```

The script uses the existing `tekken.json`, Mistral Common, Node.js counter, and local `http://127.0.0.1:11434/api/chat`. It sends three requests with `num_predict=1` and `temperature=0`:

1. Explicit System + primary User message.
2. The same System + alternate User message.
3. User-only control, to observe the model-level fallback condition.

The script does not change `num_ctx`, model configuration, or repository runtime configuration. It prints raw text-token counts from Mistral Common and Karina JS, complete prompt counts, and Ollama's returned `prompt_eval_count`.

Скрипт не меняет `num_ctx`, настройки модели или runtime-конфигурацию репозитория. Он выводит сырые текстовые подсчёты Mistral Common и JS-счётчика Карины, полные подсчёты prompt и фактический `prompt_eval_count` Ollama.

## Current limitations / Текущие ограничения

- Live Ollama results still require execution on the user's Windows machine.
- The user-only `+550` condition is not used to calibrate the normal explicit-System path.
- No context-window size is inferred from model metadata or these prompt-count experiments.
- No real LLM integration or `num_ctx` change is part of this calibration stage.

- Результаты реальной Ollama требуют запуска на Windows-компьютере пользователя.
- Условие `+550` без SystemMessage не используется для калибровки обычного пути с явным SystemMessage.
- Размер контекстного окна не выводится из метаданных модели или этих экспериментов с подсчётом prompt.
- Подключение реальной LLM и изменение `num_ctx` не входят в этот этап калибровки.

## Diagnostic bridge verification / Проверка диагностического канала

The diagnostic script in the inspected repository snapshot explicitly configures the Python↔Node subprocess bridge with `encoding="utf-8"` and `errors="strict"`. Its Node harness also explicitly decodes stdin as UTF-8. Running that exact embedded harness from Python with the exact diagnostic strings produced:

| Input | Karina JS raw text count |
|---|---:|
| `Ты — Карина Хитори, персональный помощник.` | 14 |
| `Привет! Расскажи о себе.` | 10 |
| `Назови своё имя.` | 6 |

The full prompt counts from the same harness were **29** and **25** for the two explicit-System cases. The user-only case correctly failed closed with the intended Russian error. A direct Node check independently returned the same raw text counts. Replacing the em dash (`—`) in the system string with an ASCII hyphen (`-`) also returned 14, so punctuation variation does not explain the earlier inflated count in this test.

В проверенном снимке репозитория диагностический скрипт явно задаёт `encoding="utf-8"` и `errors="strict"` для канала Python↔Node; Node-harness также явно декодирует stdin как UTF-8. Запуск именно встроенного в скрипт harness из Python с теми же диагностическими строками дал значения **14 / 10 / 6**. Полные подсчёты prompt составили **29 / 25**. Случай без SystemMessage корректно отклонён с ожидаемым русским сообщением. Прямая проверка Node независимо вернула те же значения. Замена длинного тире (`—`) на обычный дефис (`-`) в system-строке также дала 14, поэтому различие пунктуации не объясняет прежние завышенные значения.

**Important limitation / Важное ограничение:** the earlier user-provided run reported JS text counts `29/17/10` and prompt counts `51/44`. Those values cannot be reproduced from the diagnostic script currently inspected. A Windows locale-encoding mismatch is a plausible explanation for mojibake in that earlier output, but the exact earlier script version and byte stream are not available here; therefore the transport-encoding cause is **not proven**. Do not treat the old JS counts as valid calibration data. The corrected/current script should be rerun on Windows to confirm its output in the user's actual environment.

**Важное ограничение:** в ранее присланном результате пользователя JS-счётчики составляли `29/17/10`, а prompt-счётчики — `51/44`. Воспроизвести эти значения из проверенной сейчас версии диагностического скрипта не удалось. Несовпадение системной кодировки Windows — правдоподобное объяснение прежней «кракозябры», но точная версия старого скрипта и фактический поток байтов недоступны; следовательно, причина через кодировку **не доказана**. Старые JS-значения нельзя использовать как калибровочные. Нужно повторно запустить текущую версию скрипта на Windows и подтвердить результат в реальной среде пользователя.

**Disposition / Вывод:** retain the independently reported Mistral Common chat counts (28/24) and Ollama counts (29/25) as observations from the earlier run, but keep the one-token delta unresolved. The current JS counter reproduces Ollama's two prompt counts in the local harness check; live Ollama parity still needs a fresh Windows run. No production source changes were made.

**Вывод:** ранее полученные значения Mistral Common (28/24) и Ollama (29/25) сохраняются как независимые наблюдения, но причина разницы в один токен остаётся открытой. Текущий JS-счётчик воспроизводит оба значения prompt Ollama в локальной проверке harness; совпадение с реальной Ollama ещё нужно подтвердить повторным запуском на Windows. Рабочие файлы приложения не изменялись.


## Extended prompt-shape calibration / Расширенная калибровка форм prompt

The next diagnostic revision adds two explicit-System cases while retaining the two short controls and the user-only fallback control:

1. A longer, multi-sentence Russian system instruction followed by the primary user message.
2. The original short system instruction followed by a multi-line user message containing list markers, digits, Cyrillic characters, punctuation, a currency symbol, and an emoji.

The diagnostic still compares Mistral Common raw text/chat counts, Karina JS raw text/full-prompt counts, and live Ollama `prompt_eval_count`. It continues to use `num_predict=1`, `temperature=0`, and `keep_alive=5m`; it does not set `num_ctx` or alter model configuration.

Следующая версия диагностики добавляет два сценария с явным SystemMessage, сохраняя два коротких контрольных сценария и проверку model-level fallback:

1. Более длинная системная инструкция на русском языке из нескольких предложений с последующим основным сообщением пользователя.
2. Исходная короткая системная инструкция и многострочное сообщение пользователя со списком, цифрами, кириллицей, пунктуацией, символом валюты и эмодзи.

Диагностика по-прежнему сопоставляет сырые текстовые и полные chat/prompt-подсчёты Mistral Common и Karina JS с фактическим `prompt_eval_count` Ollama. Используются `num_predict=1`, `temperature=0` и `keep_alive=5m`; `num_ctx` и конфигурация модели не меняются.

**Expected interpretation / Интерпретация:** each live Ollama result is an observation for this exact input and local runtime. A match across these cases increases confidence in the JS prompt counter but does not establish universal parity for all message roles, tool calls, or other Ollama/llama.cpp builds.

**Ожидаемая интерпретация:** каждый результат Ollama является наблюдением для конкретного входа и локальной сборки runtime. Совпадение на этих сценариях повысит уверенность в JS-счётчике prompt, но не докажет универсальное совпадение для всех ролей сообщений, вызовов инструментов или других сборок Ollama/llama.cpp.

### Extended JS harness smoke check / Проверка расширенного JS-harness

The expanded five-case payload was passed through the exact embedded Node.js harness on Linux (Node.js v22.16.0). The JS counter returned:

| Case | JS prompt tokens | JS raw text counts (system / user) |
|---|---:|---:|
| Short primary | 29 | 14 / 10 |
| Short alternate | 25 | 14 / 6 |
| Long system | 206 | 191 / 10 |
| Multi-line user | 120 | 14 / 101 |
| User-only fallback control | fail-closed | user 10 |

This is a local JS-harness smoke check only. No `mistral_common` or live Ollama result is available from the Linux container, so the three new/retained prompt totals must still be compared against the user's Windows run before they are treated as Ollama parity measurements.

Расширенный набор из пяти сценариев прошёл через тот же встроенный Node.js-harness в Linux (Node.js v22.16.0). JS-счётчик вернул значения из таблицы. Это только локальная проверка JS-harness: в Linux-контейнере нет `mistral_common` и доступа к локальной Ollama пользователя. Поэтому новые подсчёты ещё нужно сопоставить с результатами Windows-запуска, прежде чем считать их подтверждённым совпадением с Ollama.

The full repository suite was rerun after the diagnostic-only change: **649 passed, 0 failed** (Node.js v22.16.0, Linux). No production source files were changed.

После изменения только диагностического скрипта полный набор тестов репозитория запущен повторно: **649 пройдено, 0 ошибок** (Node.js v22.16.0, Linux). Рабочие файлы приложения не изменялись.

## Extended calibration results — user Windows run / Результаты расширенной калибровки — запуск пользователя на Windows

**Run date / Дата запуска:** 2026-12-21  
**Runtime / Среда:** Windows PowerShell; repository root `E:\Mukku_AI\Kapuna_Core_GitUpload\repo_canonical_3`; local Ollama endpoint `http://127.0.0.1:11434/api/chat`; model `ministral-3:3b`; Mistral Common `1.12.0`. The user reports Ollama `0.32.6` for this calibration series.  
**Request options / Параметры запроса:** `num_predict=1`, `temperature=0`; `num_ctx` was not changed. Tekken asset SHA-256 matches the pinned value above.

The user reran the extended five-case diagnostic on Windows and supplied the complete output. The observed counts are:

| Case | Mistral Common chat | Karina JS prompt | Ollama `prompt_eval_count` | JS − Ollama | Ollama − Mistral Common |
|---|---:|---:|---:|---:|---:|
| Short primary: explicit System + primary User | 28 | 29 | 29 | 0 | +1 |
| Short alternate: explicit System + alternate User | 24 | 25 | 25 | 0 | +1 |
| Long System + primary User | 203 | 206 | 204 | +2 | +1 |
| Short System + multi-line User | 112 | 120 | 113 | +7 | +1 |
| User-only model-fallback control | 13 | fail-closed | 563 | n/a | +550* |

`*` The `+550` difference is an observed count difference, not a measured token contribution of the model fallback. The exact fallback content and its tokenization remain unisolated.

### Raw text breakdown / Разбивка сырых текстовых подсчётов

| Case / Сценарий | Role | Mistral Common raw text | Karina JS raw text | JS − Mistral Common |
|---|---|---:|---:|---:|
| Short primary | System | 13 | 14 | +1 |
| Short primary | User | 10 | 10 | 0 |
| Short alternate | System | 13 | 14 | +1 |
| Short alternate | User | 6 | 6 | 0 |
| Long System | System | 188 | 191 | +3 |
| Long System | User | 10 | 10 | 0 |
| Multi-line User | System | 13 | 14 | +1 |
| Multi-line User | User | 94 | 101 | +7 |
| User-only control | User | 10 | 10 | 0 |

### Findings / Наблюдения

1. **Exact JS↔Ollama prompt-count match on both short explicit-System controls.** The JS prompt counter returned 29 and 25, exactly matching Ollama.
2. **JS overcounts the two extended prompt shapes relative to live Ollama.** It returned 206 versus 204 for the long-System case (+2), and 120 versus 113 for the multi-line-User case (+7). These are measured mismatches; no correction factor is justified by this small sample.
3. **Mistral Common chat count is consistently one token below Ollama in all four explicit-System cases.** The observed Ollama − Mistral Common delta is +1 for 28/29, 24/25, 203/204, and 112/113.
4. **The extended mismatch is visible in raw text counts.** In the long-System case, JS counts the System text as 191 versus Mistral Common's 188 (+3). In the multi-line-User case, JS counts the User text as 101 versus 94 (+7). The corresponding other message text counts match in those cases.
5. **The user-only control remains a distinct fallback condition.** Karina JS correctly refuses to estimate without an explicit System message; Ollama reports 563 prompt tokens. This case is not suitable for calibrating the explicit-System prompt path until the model-level fallback is isolated.

1. **Полное совпадение JS↔Ollama на двух коротких контрольных сценариях с явным System.** JS вернул 29 и 25 токенов — ровно столько же, сколько Ollama.
2. **На двух расширенных формах prompt JS завышает результат относительно реальной Ollama.** Для длинного System получено 206 против 204 (+2), для многострочного User — 120 против 113 (+7). Эти несовпадения измерены; по такой небольшой выборке нельзя обоснованно вводить поправочный коэффициент.
3. **Подсчёт Mistral Common стабильно на один токен ниже Ollama во всех четырёх сценариях с явным System.** Наблюдаемая разница Ollama − Mistral Common равна +1 для пар 28/29, 24/25, 203/204 и 112/113.
4. **Расхождение на расширенных сценариях видно уже в подсчёте сырого текста.** В длинном System JS считает 191 против 188 у Mistral Common (+3). В многострочном User JS считает 101 против 94 (+7). Подсчёты остальных сообщений в этих сценариях совпадают.
5. **Контроль без System остаётся отдельным условием fallback.** Karina JS корректно отказывается от оценки без явного System-сообщения; Ollama сообщает 563 prompt-токена. Этот случай нельзя использовать для калибровки обычного пути с явным System, пока model-level fallback не изолирован.

### Calibration status / Статус калибровки

**Status: extended calibration completed; tokenizer parity is not yet established.** The current JS counter is confirmed against live Ollama for the two short explicit-System controls, but it does not match the two extended prompt shapes. Mistral Common's full chat count remains consistently one token below Ollama in the four explicit-System cases. The results point to a prompt-shape-dependent discrepancy in the JS text-tokenization path; the precise technical cause has not yet been isolated. The pre-tokenizer hypothesis remains a hypothesis and must be tested with targeted differential inputs before any code change or correction is accepted.

**Статус: расширенная калибровка выполнена; эквивалентность токенизаторов пока не доказана.** Текущий JS-счётчик подтверждён реальной Ollama на двух коротких сценариях с явным System, но не совпадает на двух расширенных формах prompt. Полный подсчёт Mistral Common остаётся стабильно на один токен ниже Ollama во всех четырёх сценариях с явным System. Результаты указывают на зависимое от формы prompt расхождение в JS-пути токенизации текста; точная техническая причина пока не установлена. Гипотеза о pre-tokenizer остаётся гипотезой и должна быть проверена адресными дифференциальными тестами до принятия любых изменений кода или поправок.

**Next action / Следующее действие:** build minimal differential test strings from the observed mismatch classes (long Russian System text and multi-line User text), compare token boundaries/IDs between the JS implementation and a trusted Tekken implementation, and only then patch the tokenizer if the cause is demonstrated. Preserve the current five-case fixture and results as a regression baseline. Do not add a fixed `+1`, `-2`, or `-7` adjustment; do not change `num_ctx`; do not connect the production LLM as part of this calibration task.

**Следующее действие:** собрать минимальные дифференциальные строки из классов, на которых обнаружено расхождение (длинный русский System и многострочный User), сравнить границы разбиения и ID токенов JS-реализации с доверенной реализацией Tekken и только после доказательства причины исправлять токенизатор. Сохранить текущие пять сценариев и их результаты как регрессионную базу. Не вводить фиксированные поправки `+1`, `-2` или `-7`; не менять `num_ctx`; не подключать production LLM в рамках этой калибровки.

This section records user-supplied live Windows measurements. It does not claim that the live Ollama requests were reproduced in the Linux container. No production source code was changed by this documentation update.

Этот раздел фиксирует переданные пользователем реальные измерения на Windows. Он не утверждает, что запросы к локальной Ollama были воспроизведены в Linux-контейнере. Это обновление документации не изменяло рабочий исходный код.


## Pretokenizer differential result — user Windows run / Дифференциальная проверка pre-tokenizer — запуск пользователя на Windows

**Run date / Дата запуска:** 2026-12-21. The user ran `Tokenizer_Lab/diagnose_pretokenizer_paths.py` against the same local `ministral-3:3b` model and Ollama `0.32.6`. The Tekken asset hash remained `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`; Mistral Common remained `1.12.0`.

The Ollama `/api/show` response reported `tokenizer.ggml.pre=default` and `tokenizer.ggml.add_bos_token=true`. The model family was `mistral3`, format `gguf`, parameter size `3.8B`, quantization `Q4_K_M`. The diagnostic did not preserve the actual model template text, so prompt-rendering whitespace/control-token differences remain unexamined.

| Case | Mistral Common chat | JS default path | JS original Tekken pattern | Current production JS | Ollama | Tekken-pattern − Ollama |
|---|---:|---:|---:|---:|---:|---:|
| Short primary | 28 | 29 | 28 | 29 | 29 | -1 |
| Short alternate | 24 | 25 | 24 | 25 | 25 | -1 |
| Long System | 203 | 206 | 203 | 206 | 204 | -1 |
| Multi-line User | 112 | 120 | 112 | 120 | 113 | -1 |

Raw text counts show exact agreement between the original Tekken regex path and Mistral Common for all eight explicit-System message bodies:

| Case / role | Mistral Common raw text | JS Tekken pattern | JS default path |
|---|---:|---:|---:|
| Short primary / System | 13 | 13 | 14 |
| Short primary / User | 10 | 10 | 10 |
| Short alternate / System | 13 | 13 | 14 |
| Short alternate / User | 6 | 6 | 6 |
| Long System / System | 188 | 188 | 191 |
| Long System / User | 10 | 10 | 10 |
| Multi-line User / System | 13 | 13 | 14 |
| Multi-line User / User | 94 | 94 | 101 |

### Interpretation / Интерпретация

1. The original `config.pattern` from `tekken.json`, applied in the JS diagnostic with the same byte-BPE rank algorithm, matches Mistral Common's raw text counts in every tested body and its full chat counts in all four explicit-System cases.
2. The current JS `default` pre-tokenizer path overcounts text on the extended System and multi-line User inputs: 191 instead of 188 for the long System and 101 instead of 94 for the multi-line User. Therefore, the `default` metadata label alone does not validate the current custom split pipeline.
3. Ollama remains exactly one token above the Tekken-pattern/Mistral Common full-chat count in all four explicit-System cases. This persistent +1 is separate from the JS default-path overcount and is not yet explained.
4. These results strongly localize the extended JS overcount to the current pre-tokenization path, but do not yet prove that switching production to the Tekken JSON pattern is correct for Ollama. The model's `default` metadata and the live +1 require inspection of the exact Ollama template and the pinned llama.cpp tokenizer selection logic.
5. The user-only fallback remains separate: Mistral Common 13, Ollama 563, and the JS prompt counter fails closed without an explicit System message.

1. Исходный `config.pattern` из `tekken.json`, применённый в JS-диагностике с тем же byte-BPE rank algorithm, совпал с сырыми текстовыми подсчётами Mistral Common во всех проверенных сообщениях, а также с полными chat-подсчётами во всех четырёх сценариях с явным System.
2. Текущий JS-путь pre-tokenizer `default` завышает подсчёт на расширенных System и многострочном User: 191 вместо 188 и 101 вместо 94 соответственно. Следовательно, одна лишь метка `default` в метаданных не подтверждает корректность текущего самописного пайплайна.
3. Ollama по-прежнему показывает ровно на один токен больше полного подсчёта Tekken-pattern/Mistral Common во всех четырёх сценариях с явным System. Эта постоянная разница +1 отдельна от завышения текущего JS default-path и пока не объяснена.
4. Результаты убедительно локализуют расширенное завышение JS в текущем пути предварительного разбиения, но пока не доказывают, что переключение production на regex из Tekken JSON будет корректно именно для Ollama. Необходимо проверить метаданные `default`, фактический выбор токенизатора в закреплённой версии llama.cpp и реальный шаблон Ollama.
5. Контроль без System остаётся отдельным: Mistral Common 13, Ollama 563, JS prompt-счётчик безопасно отказывается считать без явного System.

### Next diagnostic / Следующая диагностика

The next diagnostic revision records the complete template returned by Ollama `/api/show`, a SHA-256 of that template, all `tokenizer.*` model metadata, and the Mistral Common chat token ID sequence. This is intended to identify whether the persistent +1 comes from the rendered prompt/template or from tokenizer behavior. It remains diagnostic-only and does not alter production code or model settings.

Следующая версия диагностики сохраняет полный шаблон из Ollama `/api/show`, SHA-256 шаблона, все метаданные модели `tokenizer.*` и последовательность ID токенов Mistral Common для полного chat. Это позволит проверить, связана ли постоянная разница +1 с рендерингом prompt/шаблоном или с поведением токенизатора. Изменения остаются диагностическими: production-код и настройки модели не затрагиваются.

## Template terminal-newline differential / Дифференциальная проверка завершающего перевода строки шаблона

**Run basis / Основание:** user-provided Windows diagnostic output dated 2026-12-21, including the complete Ollama `/api/show` template and Mistral Common chat token ID sequences. Template SHA-256: `24c6226aca35b16350187fb9125e7cb4e746795c78edd3cb1de45654c7e77181`.

The returned template string ends with a literal newline after its final `{{- end }}` action. The action uses Go template's left-trim marker (`{{-`), which trims whitespace before the action; it does not use a right-trim marker (`-}}`) to remove following whitespace. I extracted the exact template string from the supplied output and rendered it with Go `text/template` (Go 1.23.2) using the explicit short System + User messages. The rendered prompt ended with `[/INST]\n` (`ends_newline=true`). This independently confirms that the template's final newline survives rendering for the tested explicit-System path.

The diagnostic Node harness was extended locally (without changing repository source) to count that final newline using the original Tekken `config.pattern`. The newline contributes exactly one token. Adding that one terminal-newline token to the original Tekken-pattern full-prompt counts produces an exact match with all four live Ollama counts:

| Case | Mistral Common chat | Tekken-pattern prompt body | Terminal newline | Candidate total | Ollama `prompt_eval_count` |
|---|---:|---:|---:|---:|---:|
| Short primary | 28 | 28 | +1 | 29 | 29 |
| Short alternate | 24 | 24 | +1 | 25 | 25 |
| Long System | 203 | 203 | +1 | 204 | 204 |
| Multi-line User | 112 | 112 | +1 | 113 | 113 |

The same local harness measured the final newline as one token under both the original Tekken pattern and the JS default splitter. The important distinction is that the default-path body counts already overcount the long-System and multi-line-User cases (206 and 120 respectively); appending another newline to those default-path totals would make them 207 and 121, not Ollama's 204 and 113.

### Updated interpretation / Обновлённая интерпретация

1. **The persistent Ollama − Mistral Common `+1` is now strongly explained by template rendering, not by an extra BOS.** The Mistral Common token ID sequences already begin with ID `1` (BOS). The exact Ollama template renders one trailing newline, and that newline contributes one token. The predicted totals match the four independent live Ollama counts exactly.
2. **This also explains why the earlier `+1` looked invariant across message lengths.** It is a fixed terminal formatting token emitted by this exact template, not a universal tokenizer correction. Do not add a generic `+1` to other models/templates.
3. **The JS default-path overcount remains a separate unresolved issue.** Its 29/25/206/120 prompt-body counts happen to match Ollama on the two short controls, but diverge on the long and multi-line cases. The candidate Tekken-pattern body count plus the observed template newline matches all four live counts.
4. **The tokenizer selection question is not fully closed.** `/api/show` reports `tokenizer.ggml.pre=default`, while the candidate body counts that match the live runtime use the original Tekken pattern. The exact C++ implementation in the pinned llama.cpp source must be compared more deeply with the JS default-path port, or verified by actual token IDs from Ollama, before changing production tokenization.
5. The user-only fallback remains separate: the model template inserts a substantial built-in system prompt when no System message is present. The 563-token result is not a one-token framing case and remains outside the explicit-System calibration.

1. **Постоянная разница Ollama − Mistral Common `+1` теперь убедительно объясняется рендерингом шаблона, а не дополнительным BOS.** Последовательности ID Mistral Common уже начинаются с ID `1` (BOS). Точный шаблон Ollama при рендеринге добавляет завершающий перевод строки, который даёт один токен. Предсказанные суммы точно совпали с четырьмя независимыми значениями Ollama.
2. **Это объясняет, почему прежняя разница `+1` не менялась с длиной сообщения.** Это фиксированный токен форматирования конкретного шаблона, а не универсальная поправка токенизатора. Нельзя автоматически прибавлять `+1` для других моделей и шаблонов.
3. **Завышение JS default-path остаётся отдельной нерешённой проблемой.** Подсчёты тела prompt `29/25/206/120` случайно совпадают с Ollama на двух коротких контролях, но расходятся на длинном System и многострочном User. Кандидатный подсчёт по исходному Tekken pattern плюс наблюдаемый завершающий перевод строки совпал со всеми четырьмя live-значениями.
4. **Вопрос выбора pre-tokenizer пока не закрыт полностью.** `/api/show` сообщает `tokenizer.ggml.pre=default`, тогда как совпадающие с live-runtime подсчёты тела prompt получены с исходным Tekken pattern. Перед изменением production-токенизации нужно глубже сопоставить точную C++-реализацию из закреплённой версии llama.cpp с JS-портом default-path либо получить реальные token IDs непосредственно от Ollama.
5. Контроль без System остаётся отдельным: шаблон модели вставляет большой встроенный system prompt, если SystemMessage отсутствует. Результат в 563 токена не относится к разнице в один токен и остаётся вне калибровки пути с явным System.

### Disposition / Решение

**Status: template-framing delta isolated to a high-confidence explanation; production tokenizer parity still not established.** No production source changes were made. No fixed correction was added. No Ollama settings or `num_ctx` were changed. The four live Windows results remain the authoritative runtime observations; the Go template render and Tekken-pattern-plus-newline calculations were independently reproduced in the local analysis container.

**Статус: для разницы форматирования шаблона найдено объяснение с высокой степенью уверенности; эквивалентность production-токенизатора всё ещё не доказана.** Рабочий исходный код не менялся. Фиксированная поправка не добавлялась. Настройки Ollama и `num_ctx` не менялись. Четыре результата Windows остаются авторитетными наблюдениями runtime; рендеринг Go-шаблона и подсчёты Tekken-pattern плюс завершающий перевод строки независимо воспроизведены в локальном аналитическом контейнере.

**Source notes / Примечания к исходникам:** Ollama v0.32.6 `template/template.go` executes the Go template for message-based templates; llama.cpp b10242 `src/llama-vocab.cpp` defines the `default` BPE pre-tokenizer pipeline, and `src/unicode.cpp` implements its Unicode splitting. These sources are relevant to the still-open default-path comparison.
- https://raw.githubusercontent.com/ollama/ollama/v0.32.6/template/template.go
- https://raw.githubusercontent.com/ggml-org/llama.cpp/b10242/src/llama-vocab.cpp
- https://raw.githubusercontent.com/ggml-org/llama.cpp/b10242/src/unicode.cpp


## 2026-12-22 — Confirmed template LF and source-level BPE findings / Подтверждённый LF шаблона и анализ BPE по исходникам

This update supersedes earlier entries in this log that described the final-newline explanation as unproven. For the four controlled explicit-System prompts, the user directly compared the same rendered bytes with and without the final LF. The counts were 29/28 (166 bytes), 25/24 (152 bytes), 204/203 (1419 bytes), and 113/112 (595 bytes). Every rendered prompt ended with LF; removing only that LF reduced the count by exactly one. With-LF counts match live Ollama; without-LF counts match Mistral Common. The template SHA-256 is `24c6226aca35b16350187fb9125e7cb4e746795c78edd3cb1de45654c7e77181`. This is a template-specific formatting token, not a universal tokenizer correction.

Пользователь напрямую сравнил четыре одинаковых rendered prompt с завершающим LF и без него. Получены пары 29/28, 25/24, 204/203 и 113/112. Во всех случаях удаление только конечного LF уменьшило подсчёт ровно на один токен. Значения с LF совпадают с Ollama, без LF — с Mistral Common. Это особенность конкретного шаблона, а не универсальная поправка токенизатора.

Source inspection against Ollama `v0.32.6` and its pinned llama.cpp `b10242` established that Ollama's Mistral 3 compatibility handler can replace GGUF `tokenizer.ggml.pre=default` with `tekken` before tokenizer loading. Thus `/api/show` metadata alone does not identify the effective loaded pre-tokenizer. The Tekken path uses `clean_spaces=false`, `ignore_merges=true`, `add_bos=true` and first checks whether the complete pre-tokenized fragment exists in the vocabulary.

Проверка исходников показала, что compatibility handler Ollama для Mistral 3 может заменить GGUF `default` на `tekken` до загрузки токенизатора. Поэтому метаданные `/api/show` сами по себе не показывают фактически выбранный runtime pre-tokenizer. Tekken path использует `clean_spaces=false`, `ignore_merges=true`, `add_bos=true` и сначала проверяет целый pre-tokenized fragment в словаре.

The exported merge table contains 269,443 well-formed unique pairs (3,680,903 bytes; SHA-256 `7663C1C25DB059ED473AB21D85BA53F3DF50C48747296737990F0CFABE58AE30`). Every decoded operand and merged output exists in the 131,072-entry Tekken vocabulary. In llama.cpp, the original merge-array index is the BPE pair priority. Vocabulary token rank is a separate identifier; equality was found for only 4 of 269,443 records. The inspected JS implementation currently uses output-token vocabulary rank as pair priority and lacks the Tekken whole-fragment lookup. These are concrete lab implementation gaps, not permission to patch production without regression evidence.

Экспортированная merge-таблица содержит 269 443 корректные уникальные пары; все декодированные операнды и результаты присутствуют в словаре Tekken из 131 072 записи. В llama.cpp приоритет пары — исходный индекс в merge-массиве. Rank итогового токена — отдельный идентификатор; совпадение найдено только у 4 из 269 443 записей. Проверенная JS-реализация использует rank итогового токена как приоритет и не выполняет раннюю проверку целого фрагмента. Исправления пока относятся только к лабораторной реализации.

See [STAGE2_SOURCE_FINDINGS_RU_EN.md](STAGE2_SOURCE_FINDINGS_RU_EN.md) for detailed source findings, validation statistics, and next steps. Production tokenizer, Ollama configuration, `num_ctx`, and real LLM activation remain unchanged.


## 2026-12-22 — Isolated Tekken BPE lab implementation

Added Tokenizer_Lab/tekken-bpe-lab.cjs and testes/tekken-bpe-lab.test.js without modifying the production tokenizer. The lab verifies the pinned Tekken and merge-table hashes, decodes merge operands through the GPT-2 byte alphabet, stores original merge-table indices as pair priorities, uses an unambiguous tuple key, mirrors the llama.cpp b10242 heap ordering/stale-candidate checks, and applies the Tekken whole-fragment vocabulary lookup before BPE.

The initial tests assert the known (" ", "a") pair priority of 7 independently of output vocabulary ID 261, verify direct whole-fragment lookup, and check byte-preserving reconstruction across multilingual and whitespace edge cases. These tests are a first implementation gate only; exact token-ID parity against a trusted llama.cpp reference and live Ollama remains outstanding.


The repository Node.js 22 CI matrix completed successfully on both ubuntu-latest and windows-latest for commit 553bdcd (workflow run 263). Added a separate deterministic differential harness, diagnose_token_id_parity.py, to compare exact JavaScript lab token-ID arrays with Mistral Common raw Tekken token IDs. It is prepared for the local Python environment and does not call Ollama. Its result has not yet been run; no external parity claim is made.


Follow-up source review corrected the lab pre-tokenizer selection: llama.cpp b10242's Tekken compatibility branch uses its own regex expression, not the original tokenizer.json regex verbatim. The lab now uses the exact expression from the pinned source. JavaScript-versus-C++ Unicode segmentation remains unverified and is explicitly left as a differential-test gate.


Follow-up audit of the pinned llama.cpp GGUF conversion source found that Tekken special tokens occupy the first 1,000 token IDs. Ordinary vocabulary rank must therefore be offset by 1,000 to obtain the final GGUF token ID. The lab now stores/returns offset IDs while exposing vocabulary rank separately. Regression: pair (" ", "a") has merge priority 7, vocabulary rank 261, and GGUF token ID 1261. Any earlier lab outputs before this correction were vocabulary ranks, not final model token IDs.


Added the final Windows-only exact prompt-ID diagnostic. It uses Ollama v0.32.6 /api/generate response context token IDs and prompt_eval_count to extract the prompt prefix, then compares it to the lab encoder for the four controlled explicit-System cases. It uses num_predict=1 and temperature=0, leaves num_ctx unchanged, and has not yet been run against the user's local Ollama.


The Node.js 22 CI matrix passed on Ubuntu and Windows for commit 6cd759144e17d82fa578005cfe4d0a41fc0019dd (workflow run 270), including the lab BPE and prompt-ID encoder tests. Python diagnostics have not been executed in CI or on the user's machine.


The local Ollama token-ID diagnostic now checks /api/version and /api/show before testing. It requires Ollama 0.32.6 and the exact template SHA-256 24c6226aca35b16350187fb9125e7cb4e746795c78edd3cb1de45654c7e77181, and fails closed if either does not match the pinned calibration environment.


Added four fixed prompt-shape regression tests using the exact strings from the earlier Windows calibration. Expected full-prompt token counts, including the final template LF, are 29, 25, 204, and 113. The tests now check whether the isolated lab encoder reproduces these observed Ollama counts before the live token-ID probe.


Updated .github/workflows/tests.yml to compile both Python tokenizer diagnostics with Python 3.11 on Ubuntu and Windows before running npm test. This validates Python syntax in CI without installing the Mistral Common package or contacting Ollama.


## 2026-12-22 — Native pre-tokenizer differential

The native C++ diagnostic now uses the exact generated Unicode category/whitespace tables from llama.cpp b10242 and the platform-specific `std::regex` flags. CI executed the 343-case corpus on both Ubuntu/clang++ and Windows/MSVC:
- Native pinned compatibility path: 308/343 exact on both platforms (35 mismatches).
- Original Tekken pattern + lab BPE vs Mistral Common 1.12.0: 343/343 exact, separately verified.
This is a genuine distinction between the original Tekken pattern and llama.cpp's pinned compatibility regex, not a reason to force one pattern to imitate the other. **This pending status was superseded by the following 2026-12-22 local runner test, which passed 343/343 exact token-ID matches against the active Ollama runner.**

## 2026-12-22 — Live Ollama runner parity / Точная parity с активным Ollama runner

**Результат / Result: PASS — 343/343 exact token-ID matches, 0 mismatches.**

Пользователь выполнил проверку на Windows против реально работающего llama-server.exe модели ministral-3:3b, Ollama 0.32.6. Во время проверки runner слушал 127.0.0.1:62345; запросы отправлялись непосредственно на POST /tokenize, а не на deprecated /api/generate.context.

- Полный корпус: diagnose_llama_runner_343_parity.py --runner-port 62345.
- Параметры reference endpoint: add_special=false, parse_special=true.
- Результат: cases=343, exact_token_id_matches=343, mismatches=0.
- Нативный splitter собран MSVC cl, compiler 19.52.37032 (Visual Studio 2026 Developer Command Prompt).
- Runner health: status=ok; Ollama 0.32.6; модель ministral-3:3b; runtime context 4096.
- Отдельная prompt-ID проверка с add_special=true, parse_special=true: четыре из четырёх fixture совпали точно — 29/29, 25/25, 204/204, 113/113.

Закреплённые assets:
- Tekken asset SHA-256: 600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843.
- Merge table SHA-256: 7663c1c25db059ed473ab21d85ba53f3df50c48747296737990f0cfabe58ae30.

**Границы результата:** подтверждено точное совпадение token ID для данного корпуса из 343 случаев и четырёх контролируемых prompt fixtures с данной конфигурацией Ollama/llama.cpp. Это не доказывает совпадение для всех возможных входов, всех версий runtime, fallback system prompt, tool calling, изображений или произвольных multi-turn histories. Это не полная проверка chat-template parity и не live-интеграционный тест Kapuna_Core application path.

**Решение:** Stage 2 tokenization parity gate закрыт для проверенного корпуса и runtime-конфигурации. Production tokenizer не изменён; реальная LLM-интеграция остаётся отложенной; num_ctx не менялся и оставался 4096. Порт 62345 динамический и не должен считаться постоянным.

## 2026-12-22 — Live Ollama runner parity (English)

**Result: PASS — 343/343 exact token-ID matches, 0 mismatches.**

The user ran the diagnostic on Windows against the active llama-server.exe for ministral-3:3b, Ollama 0.32.6. The runner listened on 127.0.0.1:62345 during the test; requests went directly to POST /tokenize, not the deprecated /api/generate.context field.

- Full corpus command: diagnose_llama_runner_343_parity.py --runner-port 62345.
- Reference endpoint parameters: add_special=false, parse_special=true.
- Result: cases=343, exact_token_id_matches=343, mismatches=0.
- Native splitter compiled with MSVC cl, compiler 19.52.37032 (Visual Studio 2026 Developer Command Prompt).
- Runner health: status=ok; Ollama 0.32.6; model ministral-3:3b; runtime context 4096.
- Separate prompt-ID diagnostic with add_special=true, parse_special=true: all four fixtures matched exactly — 29/29, 25/25, 204/204, and 113/113.

Pinned assets:
- Tekken asset SHA-256: 600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843.
- Merge table SHA-256: 7663c1c25db059ed473ab21d85ba53f3df50c48747296737990f0cfabe58ae30.

**Scope:** this confirms exact token-ID parity for this 343-case corpus and four controlled prompt fixtures against this Ollama/llama.cpp runtime configuration. It does not prove parity for every possible input, runtime version, fallback system prompt, tool calling, images, or arbitrary multi-turn histories. It is not complete chat-template parity and is not a live integration test of the Kapuna_Core application path.

**Decision:** the Stage 2 tokenization parity gate is closed for the tested corpus and runtime configuration. The production tokenizer remains unchanged; real LLM integration remains deferred; num_ctx was not changed and remained 4096. Port 62345 is dynamic and must not be treated as permanent.


## 2026-12-22 — Live prompt-count comparison (five cases) / Сравнение prompt counts с реальной Ollama (пять случаев)

User-run command: `python Tokenizer_Lab/diagnose_prompt_parity.py`. Runtime: Ollama `0.32.6`, model `ministral-3:3b`, endpoint `http://127.0.0.1:11434/api/chat`, `num_predict=1`, `temperature=0`. The script did not set or modify `num_ctx`; the configured context remains 4096.

| Case | Mistral Common chat | Karina JS prompt | Ollama `prompt_eval_count` | JS − Ollama |
|---|---:|---:|---:|---:|
| `system_plus_user_primary` | 28 | 29 | **29** | 0 |
| `system_plus_user_alternate` | 24 | 25 | **25** | 0 |
| `long_system_plus_user` | 203 | 206 | **204** | +2 |
| `system_plus_multiline_user` | 112 | 120 | **113** | +7 |
| `user_only_model_fallback_control` | 13 | fail-closed | **563** | not comparable |

Raw text breakdown from the same run:
- Long System: Mistral Common 188, Karina JS 191; User: 10 vs 10.
- Multi-line case: System 13 vs 14; User 94 vs 101.
- User-only: production JS intentionally rejects counting without an explicit System message; Ollama supplies its model-level fallback and reports 563.

Interpretation: the production counter matches Ollama on the two short explicit-System controls, but is not yet calibrated for the longer System and multi-line User cases. The observed deltas are +2 and +7. The breakdown narrows the areas to investigate but does not prove that LF/newline handling is the cause. The fallback rejection is intentional fail-closed behavior until the exact fallback rendering is implemented and tested.

This result does not invalidate the separate 343/343 exact token-ID comparison of the laboratory encoder against the active Ollama llama.cpp runner. The 343-case result validates the lab tokenizer on that diagnostic corpus; this new experiment exposes remaining production prompt-count/rendering differences.

**Next action:** render each exact message set with the pinned Ollama v0.32.6 Go template, then compare full rendered bytes and exact token-ID sequences against the active runner `/tokenize` endpoint and the production counter. Inspect message boundaries, whitespace trimming, LF, multi-line text, and control-token placement. Do not change production code until the discrepancy is localized.



## 2026-12-22 — Current GitHub CI and production prompt-counter audit / Текущий GitHub CI и аудит production prompt counter

At the time of this historical audit entry, the inspected code baseline was `d93f648d642f3eef102dff072a4bd6fabcd5b515`. GitHub Actions [Tests #330](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51082002575) completed successfully on that exact commit: Windows **657/657 passed, 0 failed, 0 skipped**; Ubuntu **657/657 passed, 0 failed, 0 skipped**. CI runs the Node.js 22 test matrix, compiles the native regex harness, checks selected Python diagnostic scripts, and runs the original Tekken 343-case diagnostic against Mistral Common. The CI 343-case result must not be described as a live Ollama runner test.

The user separately ran the lab tokenizer against the active Ollama 0.32.6 llama.cpp runner and obtained 343/343 exact token-ID matches. This is a local runtime result, separate from CI.

The latest live `diagnose_prompt_parity.py` run measured Ollama `prompt_eval_count`: short explicit-System cases 29 and 25; long-System 204; multi-line-User 113; user-only fallback 563. Production JS returned 29, 25, 206, and 120 for the four explicit-System cases and intentionally failed closed for user-only input. Thus production JS differs by +2 for long System and +7 for multi-line User. These deltas remain unresolved; do not modify production tokenizer/count logic until exact rendered bytes and token-ID arrays are compared.

The template's rendered terminal LF is branch-dependent: explicit-System output has a final LF; the no-System fallback output does not. Keep `num_ctx=4096`. Real LLM integration remains deferred.


## 2026-12-22 — Post-audit documentation checkpoint CI / CI документационного checkpoint после аудита

GitHub Actions [Tests #366](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51085275923) completed successfully for documentation checkpoint `fdd7535d032e4cbe8330979b15ec7b2d5d3a0dac`. Both matrix jobs ran the full suite: Windows **657 passed, 0 failed, 0 skipped**; Ubuntu **657 passed, 0 failed, 0 skipped**. The workflow also ran the original Tekken 343-case comparison against Mistral Common and reported 343/343 exact token-ID matches on both OS jobs.

The separate native b10242 compatibility-regex differential reported 308/343 exact cases and 35 differences on both compiler families. This diagnostic is explicitly informational with `continue-on-error: true`; its non-zero script exit is not a failed CI job. It compares a different pinned compatibility regex with the original Tekken/Mistral Common reference and must not be conflated with the user's separate 343/343 direct active-runner comparison.

This CI result verifies the tested documentation checkpoint and unchanged code/test tree. Subsequent commits that only record audit evidence are documentation-only; the current main head should be checked independently before claiming exact-head CI.


## 2026-12-22 — Current main-head CI correction / Исправление текущей CI-контрольной точки

The unchanged runtime/source/test baseline on GitHub `main` is `ff718147f4c3ed909dc1562c19133a7e0d12c94c`. GitHub Actions [Tests #421](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51108178925) completed successfully for this exact commit: **657/657 tests on Windows and 657/657 on Ubuntu**, with zero failures and zero skips. The subsequent main commits in this reconciliation are documentation-only. The last completed exact-head CI before this documentation-only follow-up was [Tests #424](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51110069418) on main commit `922b9caad7090689affc649bf0f3e1d0438c8ff3`: 657/657 on Windows and Ubuntu, 0 failures and 0 skips. The runtime/source/test baseline remains `ff718147f4c3ed909dc1562c19133a7e0d12c94c`. Earlier #330, #366, and #390 references in this log are historical checkpoints.

The lab's 343/343 exact token-ID result against the active Ollama 0.32.6 runner remains separate from the CI diagnostic against Mistral Common. The production prompt counter remains open: short explicit-System fixtures match (29 and 25), long-System differs by +2 (206 vs 204), multi-line-User differs by +7 (120 vs 113), and the user-only fallback remains intentionally fail-closed in production. No production tokenizer change or real LLM activation is implied by the lab parity result.


## 2026-12-23 — documentation checkpoint CI

The current documentation commit under review is `f5d3fc2f6bc2ab664c3d59814f8f4299a4209fe5`. GitHub Actions [Tests #491](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51258238886) passed **664/664 on Windows and 664/664 on Ubuntu**, with zero failures and skipped tests. The CI's 343-case original Tekken/Mistral Common token-ID diagnostic also passed 343/343 on both platforms. This is separate from the user's direct 343/343 comparison against the active Ollama runner. The production prompt counter remains unresolved at +2 for the long-System fixture and +7 for the multi-line-User fixture; the laboratory token-ID parity result does not close that production prompt-count gate.

## Дополнение: русские версии поздних записей от 22.12.2026

### Изолированная лабораторная реализация Tekken BPE

Добавлены Tokenizer_Lab/tekken-bpe-lab.cjs и testes/tekken-bpe-lab.test.js без изменения production tokenizer. Лаборатория проверяет закреплённые хеши Tekken и merge-таблицы, декодирует операнды merge через GPT-2 byte alphabet, сохраняет исходные индексы merge-массива как приоритеты пар, использует однозначный ключ кортежа, повторяет порядок heap и проверки устаревших кандидатов llama.cpp b10242, а перед BPE выполняет Tekken whole-fragment vocabulary lookup.

Первые тесты независимо проверяют приоритет известной пары (" ", "a"), равный 7, отдельно от vocabulary ID результата 261; проверяют прямой whole-fragment lookup и побайтное восстановление для многоязычных текстов и сложных пробельных последовательностей. Эти тесты являются только первым рубежом реализации: точное совпадение token ID с доверенным llama.cpp reference и live Ollama на тот момент ещё ожидало проверки.

Матрица CI Node.js 22 прошла на ubuntu-latest и windows-latest для commit 553bdcd (workflow run 263). Добавлен отдельный детерминированный harness diagnose_token_id_parity.py для сравнения полных массивов token ID лабораторной JS-реализации с исходным Tekken tokenizer Mistral Common. Он подготовлен для локального Python-окружения и не обращается к Ollama. До запуска этого harness внешнее parity не заявлялось.

Последующая проверка исходников уточнила выбор pre-tokenizer: Tekken compatibility branch llama.cpp b10242 использует собственное regex-выражение, а не исходный regex tokenizer.json буквально. Лабораторная реализация была переведена на выражение из закреплённого исходника. Сегментация Unicode между JavaScript и C++ оставалась непроверенной и была обозначена как отдельный дифференциальный рубеж.

Аудит исходников GGUF conversion установил, что специальные токены Tekken занимают первые 1 000 token ID. Поэтому для получения окончательного GGUF token ID к обычному vocabulary rank нужно прибавлять 1 000. Лабораторная реализация стала возвращать смещённые ID и отдельно предоставлять vocabulary rank. Регрессия для пары (" ", "a"): merge priority 7, vocabulary rank 261, GGUF token ID 1261. Более ранние результаты лаборатории до этого исправления были ranks, а не окончательными model token IDs.

Ранняя Windows-диагностика prompt ID использовала устаревшее поле context ответа /api/generate и считала его префикс исходными prompt ID. Позже выяснилось, что этот подход методологически неверен: Ollama заново токенизирует объединённые prompt и сгенерированный ответ. Исправленная диагностика обращается к активному runner endpoint /tokenize и проверяет версию Ollama 0.32.6 и точный SHA-256 шаблона перед сравнением. Старый метод не следует использовать как доказательство ошибки токенизатора.

### Нативная дифференциальная проверка pre-tokenizer

Нативная C++-диагностика использует точные сгенерированные Unicode category/whitespace tables из llama.cpp b10242 и платформенные флаги std::regex. CI выполнил корпус из 343 случаев на Ubuntu/clang++ и Windows/MSVC:
- нативный pinned compatibility path: 308/343 точных совпадений на обеих платформах, 35 различий;
- original Tekken pattern + lab BPE против Mistral Common 1.12.0: отдельно подтверждено 343/343.

Это различие между оригинальным Tekken pattern и закреплённым compatibility regex llama.cpp, а не причина принудительно менять одно выражение под другое. Статус 308/343 был впоследствии дополнен прямой проверкой с активным Ollama runner, которая дала 343/343.

### Сравнение production prompt counter с реальной Ollama: пять случаев

Пользователь запустил diagnose_prompt_parity.py против Ollama 0.32.6, модели ministral-3:3b и endpoint /api/chat. Использовались num_predict=1 и temperature=0; num_ctx не задавался и не менялся, значение контекста оставалось 4096.

| Сценарий | Mistral Common chat | Karina JS prompt | Ollama prompt_eval_count | JS − Ollama |
|---|---:|---:|---:|---:|
| system_plus_user_primary | 28 | 29 | 29 | 0 |
| system_plus_user_alternate | 24 | 25 | 25 | 0 |
| long_system_plus_user | 203 | 206 | 204 | +2 |
| system_plus_multiline_user | 112 | 120 | 113 | +7 |
| user_only_model_fallback_control | 13 | fail-closed | 563 | не сравнивается |

Разбивка сырых подсчётов: для длинного System Mistral Common насчитал 188, Karina JS — 191; User — 10 против 10. Для многострочного случая System — 13 против 14, User — 94 против 101. Production JS намеренно отказывается считать запрос без явного System; Ollama использует model-level fallback и возвращает 563.

Вывод: production counter совпадает с Ollama на двух коротких контрольных сценариях, но ещё не откалиброван для длинного System и многострочного User. Разницы +2 и +7 измерены, но не доказывают конкретную ошибку обработки LF или newline. Отдельное совпадение лабораторного encoder 343/343 с активным runner этим результатом не опровергается. Следующий шаг — отрендерить точные сообщения через Go-template Ollama v0.32.6 и сравнить полные байты и token-ID arrays с endpoint /tokenize. Production-код не менять до локализации расхождения.

### Текущий GitHub CI и аудит production prompt counter

На момент исторической записи проверенная база кода была d93f648d642f3eef102dff072a4bd6fabcd5b515. GitHub Actions Tests #330 успешно завершился: Windows — 657/657, Ubuntu — 657/657, без ошибок и пропусков. CI запускал Node.js 22 matrix, компилировал native regex harness, проверял выбранные Python-скрипты и выполнял исходный Tekken 343-case diagnostic против Mistral Common. Этот CI нельзя описывать как live-тест Ollama runner.

Пользователь отдельно сравнил лабораторный tokenizer с активным Ollama 0.32.6 llama.cpp runner и получил 343/343 точных token-ID совпадений. Live prompt parity при этом оставалась частичной: короткие System — 29 и 25; длинный System — Ollama 204 против JS 206; многострочный User — Ollama 113 против JS 120; user-only fallback — Ollama 563, а production JS безопасно отказал в подсчёте.

Конечный LF зависит от ветки: рендеринг с явным System заканчивается LF, fallback без System — нет. Сохранять num_ctx=4096. Реальная LLM-интеграция остаётся отложенной.

### CI документационного checkpoint после аудита

GitHub Actions Tests #366 успешно завершился для документационного checkpoint fdd7535d032e4cbe8330979b15ec7b2d5d3a0dac: Windows — 657/657, Ubuntu — 657/657, ошибок и пропусков нет. Оба задания выполнили исходное сравнение Tekken с Mistral Common: 343/343.

Отдельная нативная диагностика compatibility-regex b10242 показала 308/343 и 35 различий на обеих платформах. Шаг настроен как информационный через continue-on-error, поэтому ненулевой код скрипта не провалил CI. Это другой regex и другой эталон, не тот же результат, что локальное 343/343 сравнение с активным Ollama runner.

Этот CI подтверждает указанный документационный checkpoint и неизменённое дерево кода/тестов. Последующие коммиты, только записывающие результаты аудита, меняли документацию; точный текущий HEAD следовало проверять отдельно.

### Исправление CI-контрольной точки текущей main

Неизменённая база runtime/исходников/тестов в GitHub main — ff718147f4c3ed909dc1562c19133a7e0d12c94c. GitHub Actions Tests #421 успешно завершился для этого коммита: 657/657 на Windows и Ubuntu, ошибок и пропусков нет. Последующие коммиты в этой сверке меняли только документацию. Последним завершённым точным CI до последующего документационного обновления был Tests #424 на main commit 922b9caad7090689affc649bf0f3e1d0438c8ff3: 657/657 на обеих ОС. Ссылки #330, #366 и #390 в журнале относятся к историческим checkpoint.

Результат лабораторного сравнения 343/343 с активным Ollama 0.32.6 runner нужно отделять от CI-диагностики против Mistral Common. Production prompt counter остаётся открытым: короткие явные System совпадают (29 и 25), длинный System отличается на +2 (206 против 204), многострочный User — на +7 (120 против 113), а fallback только с User намеренно отклоняется production counter. Лабораторный parity не разрешает менять production tokenizer и не означает включение реальной LLM.


### Текущая контрольная точка документации и CI — 23.12.2026

Документационный коммит `f5d3fc2f6bc2ab664c3d59814f8f4299a4209fe5` прошёл GitHub Actions [Tests #491](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51258238886): **664/664 на Windows и 664/664 на Ubuntu**, ошибок и пропусков нет. CI-диагностика исходного Tekken/Mistral Common на 343 сценариях также прошла 343/343 на обеих платформах. Это отдельная проверка от пользовательского сравнения 343/343 с активным Ollama runner. Расхождения production prompt counter остаются открытыми: +2 для длинного System и +7 для многострочного User. Лабораторная token-ID parity не закрывает этот рубеж подсчёта production prompt.


## Русская версия недостающих записей

### Следующий контролируемый запуск

Запускать из корня репозитория в подготовленной среде Windows:

```powershell
.\Tokenizer_Lab\.venv\Scripts\python.exe .\Tokenizer_Lab\diagnose_prompt_parity.py
```

Скрипт использует существующий `tekken.json`, Mistral Common, JS-счётчик Node.js и локальный endpoint Ollama `http://127.0.0.1:11434/api/chat`. Он отправляет три запроса с `num_predict=1` и `temperature=0`:

1. Явные сообщения System и основной User.
2. Те же System и альтернативный User.
3. Контрольный запрос только с User, чтобы наблюдать поведение системного fallback на уровне модели.

Скрипт не изменяет `num_ctx`, конфигурацию модели или runtime-настройки репозитория. Он выводит количество токенов в исходном тексте по Mistral Common и JS-счётчику Karina, полный размер prompt и фактическое значение `prompt_eval_count`, возвращённое Ollama.

### Результаты расширенной калибровки — запуск пользователя на Windows

**Дата запуска:** 2026-12-21.  
**Среда:** Windows PowerShell; корень репозитория `E:\Mukku_AI\Kapuna_Core_GitUpload\repo_canonical_3`; локальный endpoint Ollama `http://127.0.0.1:11434/api/chat`; модель `ministral-3:3b`; Mistral Common `1.12.0`. Для этой серии пользователь сообщил версию Ollama `0.32.6`.  
**Параметры запроса:** `num_predict=1`, `temperature=0`; `num_ctx` не изменялся. SHA-256 asset Tekken совпадает с закреплённым значением выше.

Пользователь повторно запустил расширенную диагностику пяти сценариев в Windows и предоставил полный вывод. Получены следующие значения:

| Сценарий | Mistral Common chat | Karina JS prompt | Ollama `prompt_eval_count` | JS − Ollama | Ollama − Mistral Common |
|---|---:|---:|---:|---:|---:|
| Короткий основной: явные System + основной User | 28 | 29 | 29 | 0 | +1 |
| Короткий альтернативный: явные System + альтернативный User | 24 | 25 | 25 | 0 | +1 |
| Длинный System + основной User | 203 | 206 | 204 | +2 | +1 |
| Короткий System + многострочный User | 112 | 120 | 113 | +7 | +1 |
| Только User, контроль model-fallback | 13 | fail-closed | 563 | н/п | +550* |

`*` Разница `+550` — наблюдаемая разница подсчётов, а не измеренный токенный вклад системного fallback модели. Точное содержимое fallback и его токенизация отдельно не изолированы.

### Дифференциальная проверка pre-tokenizer — запуск пользователя на Windows

**Дата запуска:** 2026-12-21. Пользователь запустил `Tokenizer_Lab/diagnose_pretokenizer_paths.py` против той же локальной модели `ministral-3:3b` и Ollama `0.32.6`. Хеш asset Tekken оставался `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`; версия Mistral Common — `1.12.0`.

Ответ Ollama `/api/show` сообщил `tokenizer.ggml.pre=default` и `tokenizer.ggml.add_bos_token=true`. Семейство модели — `mistral3`, формат — `gguf`, размер — `3.8B`, квантование — `Q4_K_M`. Диагностика не сохранила фактический текст шаблона модели, поэтому различия пробелов и управляющих токенов при рендеринге prompt остались неисследованными.

| Сценарий | Mistral Common chat | JS default path | JS original Tekken pattern | Текущий production JS | Ollama | Tekken-pattern − Ollama |
|---|---:|---:|---:|---:|---:|---:|
| Короткий основной | 28 | 29 | 28 | 29 | 29 | -1 |
| Короткий альтернативный | 24 | 25 | 24 | 25 | 25 | -1 |
| Длинный System | 203 | 206 | 203 | 206 | 204 | -1 |
| Многострочный User | 112 | 120 | 112 | 120 | 113 | -1 |

Сырые подсчёты текста показывают точное совпадение исходного Tekken regex path и Mistral Common для всех восьми тел сообщений с явным System. Это сравнение относится к текстовым фрагментам сообщений, а не к полному отрендеренному prompt.

### Дифференциальная проверка завершающего перевода строки шаблона

**Основание:** предоставленный пользователем вывод диагностики Windows от 2026-12-21, включая полный шаблон Ollama `/api/show` и последовательности token ID Mistral Common chat. SHA-256 шаблона: `24c6226aca35b16350187fb9125e7cb4e746795c78edd3cb1de45654c7e77181`.

Возвращённая строка шаблона заканчивается буквальным переводом строки после последнего действия `{{- end }}`. Маркер `{{-` удаляет пробелы перед действием; маркера правой обрезки `-}}`, который удалил бы последующие пробелы, здесь нет. Точная строка шаблона была извлечена из предоставленного вывода и обработана Go `text/template` (Go 1.23.2) с явными сообщениями System и User. Отрендеренный prompt завершился строкой `[/INST]\n` (`ends_newline=true`). Для проверенного пути с явным System это независимо подтверждает сохранение конечного перевода строки.

Локальный Node harness был расширен без изменения исходников репозитория, чтобы учитывать этот конечный перевод строки с исходным Tekken `config.pattern`. Он добавляет ровно один токен. Прибавление этого токена к подсчётам полного prompt по исходному Tekken pattern даёт точное совпадение со всеми четырьмя фактическими значениями Ollama:

| Сценарий | Mistral Common chat | Тело prompt по Tekken-pattern | Конечный LF | Кандидатный итог | Ollama `prompt_eval_count` |
|---|---:|---:|---:|---:|---:|
| Короткий основной | 28 | 28 | +1 | 29 | 29 |
| Короткий альтернативный | 24 | 24 | +1 | 25 | 25 |
| Длинный System | 203 | 203 | +1 | 204 | 204 |
| Многострочный User | 112 | 112 | +1 | 113 | 113 |

Тот же локальный harness измерил конечный перевод строки как один токен и для исходного Tekken pattern, и для JS default splitter. Важно: подсчёты тела prompt по default path уже завышают длинный System и многострочный User (206 и 120 соответственно); добавление ещё одного токена к этим значениям не объясняет расхождение.

### 2026-12-22 — Изолированная лабораторная реализация Tekken BPE

Добавлены `Tokenizer_Lab/tekken-bpe-lab.cjs` и `testes/tekken-bpe-lab.test.js`, не изменяющие production tokenizer. Лабораторная реализация проверяет закреплённые хеши Tekken и merge-table, декодирует операнды merge через GPT-2 byte alphabet, сохраняет исходные индексы merge-table как приоритеты пар, использует однозначный tuple key, повторяет порядок heap и проверки устаревших кандидатов из llama.cpp b10242 и выполняет поиск полного фрагмента в словаре Tekken до BPE.

Первые тесты независимо проверяют известный приоритет пары `(" ", "a")`, равный 7, отдельно от выходного ID словаря 261; проверяют прямой поиск полного фрагмента и побайтно точную реконструкцию для многоязычных текстов и граничных случаев с пробелами. Это был только первый этап реализации: точное совпадение token ID с доверенным llama.cpp reference и активной Ollama на тот момент ещё не было подтверждено.

Матрица CI Node.js 22 успешно завершилась на `ubuntu-latest` и `windows-latest` для коммита `553bdcd` (workflow run 263). Добавлен отдельный детерминированный differential harness `diagnose_token_id_parity.py`, сравнивающий точные массивы token ID лабораторной JS-реализации с исходными Tekken token ID из Mistral Common. Скрипт подготовлен для локальной Python-среды и не обращается к Ollama. На момент этой записи он ещё не запускался; утверждение о parity не делалось.

Последующая проверка исходников исправила выбор pre-tokenizer в лабораторной реализации: compatibility branch Tekken в llama.cpp b10242 использует собственное regex-выражение, а не исходный regex из tokenizer.json без изменений. Лабораторная реализация теперь использует точное выражение из закреплённого исходника. Сегментация Unicode между JavaScript и C++ оставалась непроверенной и была явно оставлена как задача для differential test.

Дополнительная проверка исходника преобразования GGUF в закреплённой версии llama.cpp показала, что специальные токены Tekken занимают первые 1 000 token ID. Поэтому к рангу обычного словаря необходимо прибавлять 1 000, чтобы получить итоговый GGUF token ID. Лабораторная реализация теперь хранит и возвращает ID со смещением, одновременно предоставляя исходный индекс словаря для диагностики.

### 2026-12-22 — Дифференциальная проверка нативного pre-tokenizer

Нативная C++ диагностика теперь использует точные сгенерированные таблицы категорий Unicode и пробелов из llama.cpp b10242, а также платформенные флаги `std::regex`. CI выполнил корпус из 343 сценариев на Ubuntu/clang++ и Windows/MSVC:

- Нативный закреплённый compatibility path: 308/343 точных совпадения на обеих платформах (35 несовпадений).
- Исходный Tekken pattern вместе с лабораторным BPE против Mistral Common 1.12.0: отдельно подтверждено 343/343.

Это реальное различие между исходным Tekken pattern и закреплённым compatibility regex llama.cpp, а не основание заставлять один шаблон имитировать другой. Статус 308/343 был позднее перекрыт следующим локальным тестом runner от 22.12.2026, который дал 343/343 точных совпадения token ID против активного Ollama runner.

### 2026-12-22 — Точная parity с активным Ollama runner

**Результат: PASS — 343/343 точных совпадения token ID, 0 несовпадений.**

Пользователь запустил диагностику в Windows против активного `llama-server.exe` для `ministral-3:3b`, Ollama 0.32.6. Во время теста runner слушал `127.0.0.1:62345`; запросы отправлялись напрямую в `POST /tokenize`, а не в устаревшее поле `/api/generate.context`.

- Команда полного корпуса: `diagnose_llama_runner_343_parity.py --runner-port 62345`.
- Параметры reference endpoint: `add_special=false`, `parse_special=true`.
- Результат: `cases=343`, `exact_token_id_matches=343`, `mismatches=0`.
- Нативный splitter собран MSVC cl, compiler 19.52.37032 (Visual Studio 2026 Developer Command Prompt).
- Состояние runner: `status=ok`; Ollama 0.32.6; модель `ministral-3:3b`; runtime context 4096.
- Отдельная диагностика prompt ID с `add_special=true`, `parse_special=true`: все четыре fixture совпали точно — 29/29, 25/25, 204/204 и 113/113.

Закреплённые assets:

- SHA-256 Tekken asset: `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`.
- SHA-256 merge table: `7663c1c25db059ed473ab21d85ba53f3df50c48747296737990f0cfabe58ae30`.

**Границы результата:** подтверждено точное совпадение token ID для данного корпуса из 343 случаев и четырёх контролируемых prompt fixture против этой конфигурации Ollama/llama.cpp. Это не доказывает parity для любого возможного ввода, версии runtime, fallback system prompt, tool calling, изображений или произвольной многоходовой истории. Это не полная parity chat template и не live-интеграционный тест пути приложения Kapuna_Core.

**Решение:** контрольная точка Stage 2 по tokenization parity закрыта для проверенного корпуса и конфигурации runtime. Production tokenizer не изменялся; реальная LLM-интеграция остаётся отложенной; `num_ctx` не менялся и оставался 4096. Порт 62345 динамический и не должен считаться постоянным.

### 2026-12-22 — Сравнение prompt counts с реальной Ollama: пять случаев

Команда пользователя: `python Tokenizer_Lab/diagnose_prompt_parity.py`. Среда: Ollama `0.32.6`, модель `ministral-3:3b`, endpoint `http://127.0.0.1:11434/api/chat`, `num_predict=1`, `temperature=0`. Скрипт не задавал и не изменял `num_ctx`; настроенный контекст оставался 4096.

| Сценарий | Mistral Common chat | Karina JS prompt | Ollama `prompt_eval_count` | JS − Ollama |
|---|---:|---:|---:|---:|
| `system_plus_user_primary` | 28 | 29 | **29** | 0 |
| `system_plus_user_alternate` | 24 | 25 | **25** | 0 |
| `long_system_plus_user` | 203 | 206 | **204** | +2 |
| `system_plus_multiline_user` | 112 | 120 | **113** | +7 |
| `user_only_model_fallback_control` | 13 | fail-closed | **563** | несопоставимо |

Разбивка исходного текста из того же запуска:

- Длинный System: Mistral Common 188, Karina JS 191; User: 10 против 10.
- Многострочный сценарий: System 13 против 14; User 94 против 101.
- Только User: production JS намеренно отказывается от подсчёта без явного сообщения System; Ollama подставляет системный fallback модели и сообщает 563.

Интерпретация: production counter совпадает с Ollama на двух коротких контрольных сценариях с явным System, но ещё не откалиброван для длинного System и многострочного User. Наблюдаемые расхождения — +2 и +7. Разбивка сужает области дальнейшего исследования, но сама по себе не доказывает, что причина заключается в обработке LF/переводов строк. Отказ считать prompt без явного System — намеренное fail-closed поведение до реализации и тестирования точного fallback rendering.

Этот результат не опровергает отдельное точное совпадение 343/343 token ID лабораторного encoder против активного Ollama llama.cpp runner. Результат на 343 случаях проверяет лабораторный tokenizer на данном диагностическом корпусе; этот эксперимент отдельно показывает остающиеся различия production prompt counting/rendering.

### 2026-12-23 — Документационная контрольная точка CI

Документационный коммит, проверявшийся в этой исторической записи: `f5d3fc2f6bc2ab664c3d59814f8f4299a4209fe5`. GitHub Actions [Tests #491](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51258238886) завершился успешно: **664/664 на Windows и 664/664 на Ubuntu**, ошибок и пропусков нет. CI-проверка исходного Tekken/Mistral Common на 343 сценариях также прошла 343/343 на обеих платформах. Это отдельная проверка от пользовательского прямого сравнения 343/343 против активного Ollama runner.

Расхождения production prompt counter оставались открытыми: +2 для fixture с длинным System и +7 для fixture с многострочным User. Лабораторный результат token-ID parity не закрывает контрольную точку production prompt counting.
