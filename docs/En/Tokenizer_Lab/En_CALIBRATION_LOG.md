# Tokenizer calibration log

## Scope

This log records reproducible tokenizer and Ollama prompt-count experiments for the `ministral-3:3b` tag. It separates user-run measurements, independent repository tests, and hypotheses. No model settings or `num_ctx` values are changed by the calibration work.

Этот журнал фиксирует воспроизводимые проверки токенизатора и подсчёта prompt для тега `ministral-3:3b`. Измерения пользователя, независимые тесты репозитория и гипотезы разделены. В ходе калибровки настройки модели и `num_ctx` не изменяются.

## Pinned environment

| Item | Value |
|---|---|
| Model tag | `ministral-3:3b` |
| Ollama | `0.32.6` (user-reported local runtime) |
| Mistral Common | `1.12.0` (bundled environment metadata) |
| Tekken asset | `Tokenizer_Lab/tekken.json` |
| Tekken asset SHA-256 | `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843` |
| Repository baseline | `repo_canonical_3.zip` |
| Repository ZIP SHA-256 | `1bdb5e5706940b89939a4928f064b192b7ffdd64fb4b5692719b44ccc78de056` |

## Baseline test record

| Run | Runtime | Tests | Result |
|---|---|---:|---|
| User run, 2026-12-21 | Windows, Node.js `v22.16.0` | 649 | **649 passed, 0 failed**; 29.86 s |
| Independent run from `repo_canonical_3.zip` | Linux, Node.js `v22.16.0` | 649 | **649 passed, 0 failed**; 9.18 s |

The full suite was run before calibration changes. No production source files have been modified in this investigation.

Полный набор тестов выполнен до изменений калибровки. В ходе этого исследования рабочие файлы приложения пока не изменялись.

## Previously measured prompt counts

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

## Independent JS counter check

Using the exact two system-present inputs above, the JavaScript counter in `src/llm/tokenizers/tekken-v13.js` returned:

| Scenario | Karina JS prompt count | Previously measured Ollama count |
|---|---:|---:|
| System + `Привет! Расскажи о себе.` | 29 | 29 |
| System + `Назови своё имя.` | 25 | 25 |

This is evidence that the repository's llama.cpp-default pre-tokenization path matches the two recorded Ollama counts. It does not by itself prove parity for every prompt, history shape, tool schema, or runtime build.

Для двух точных запросов с SystemMessage JS-счётчик совпал с ранее полученными значениями Ollama. Это подтверждает совпадение на этих двух примерах, но не доказывает универсальное совпадение для любых prompt, истории, схем инструментов или сборки runtime.

## Working hypothesis

The earlier interpretation of `tokenizer.ggml.pre=default` as proof that the hand-written JavaScript `default` split pipeline was correct is superseded by the differential run below. The metadata value is real, but the diagnostic comparison shows that the current JS implementation of that path does not reproduce the Tekken text counts on the extended samples. Metadata alone does not validate the custom port.

Ранее сделанная трактовка `tokenizer.ggml.pre=default` как доказательства корректности написанного вручную JS-пайплайна `default` заменяется результатами дифференциального запуска ниже. Значение метаданных действительно присутствует, однако сравнение показывает, что текущая JS-реализация этого пути не воспроизводит подсчёты Tekken на расширенных примерах. Одних метаданных недостаточно для подтверждения корректности собственного порта.

**Status: superseded hypothesis.** The precise relationship between GGUF's `default` label, llama.cpp's actual selected tokenizer implementation, the Tekken JSON regex, and Ollama's final prompt rendering still requires source-level verification. No production correction is accepted yet.

**Статус: прежняя гипотеза заменена.** Точная связь между меткой `default` в GGUF, фактически выбранной реализацией токенизатора llama.cpp, regex из Tekken JSON и итоговым рендерингом prompt в Ollama всё ещё требует проверки по исходному коду. Исправление production-кода пока не принимается.

## Next controlled run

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

## Current limitations

- Live Ollama results still require execution on the user's Windows machine.
- The user-only `+550` condition is not used to calibrate the normal explicit-System path.
- No context-window size is inferred from model metadata or these prompt-count experiments.
- No real LLM integration or `num_ctx` change is part of this calibration stage.

- Результаты реальной Ollama требуют запуска на Windows-компьютере пользователя.
- Условие `+550` без SystemMessage не используется для калибровки обычного пути с явным SystemMessage.
- Размер контекстного окна не выводится из метаданных модели или этих экспериментов с подсчётом prompt.
- Подключение реальной LLM и изменение `num_ctx` не входят в этот этап калибровки.

## Diagnostic bridge verification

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


## Extended prompt-shape calibration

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

### Extended JS harness smoke check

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

## Extended calibration results — user Windows run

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

### Raw text breakdown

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

### Findings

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

### Calibration status

**Status: extended calibration completed; tokenizer parity is not yet established.** The current JS counter is confirmed against live Ollama for the two short explicit-System controls, but it does not match the two extended prompt shapes. Mistral Common's full chat count remains consistently one token below Ollama in the four explicit-System cases. The results point to a prompt-shape-dependent discrepancy in the JS text-tokenization path; the precise technical cause has not yet been isolated. The pre-tokenizer hypothesis remains a hypothesis and must be tested with targeted differential inputs before any code change or correction is accepted.

**Статус: расширенная калибровка выполнена; эквивалентность токенизаторов пока не доказана.** Текущий JS-счётчик подтверждён реальной Ollama на двух коротких сценариях с явным System, но не совпадает на двух расширенных формах prompt. Полный подсчёт Mistral Common остаётся стабильно на один токен ниже Ollama во всех четырёх сценариях с явным System. Результаты указывают на зависимое от формы prompt расхождение в JS-пути токенизации текста; точная техническая причина пока не установлена. Гипотеза о pre-tokenizer остаётся гипотезой и должна быть проверена адресными дифференциальными тестами до принятия любых изменений кода или поправок.

**Next action / Следующее действие:** build minimal differential test strings from the observed mismatch classes (long Russian System text and multi-line User text), compare token boundaries/IDs between the JS implementation and a trusted Tekken implementation, and only then patch the tokenizer if the cause is demonstrated. Preserve the current five-case fixture and results as a regression baseline. Do not add a fixed `+1`, `-2`, or `-7` adjustment; do not change `num_ctx`; do not connect the production LLM as part of this calibration task.

**Следующее действие:** собрать минимальные дифференциальные строки из классов, на которых обнаружено расхождение (длинный русский System и многострочный User), сравнить границы разбиения и ID токенов JS-реализации с доверенной реализацией Tekken и только после доказательства причины исправлять токенизатор. Сохранить текущие пять сценариев и их результаты как регрессионную базу. Не вводить фиксированные поправки `+1`, `-2` или `-7`; не менять `num_ctx`; не подключать production LLM в рамках этой калибровки.

This section records user-supplied live Windows measurements. It does not claim that the live Ollama requests were reproduced in the Linux container. No production source code was changed by this documentation update.

Этот раздел фиксирует переданные пользователем реальные измерения на Windows. Он не утверждает, что запросы к локальной Ollama были воспроизведены в Linux-контейнере. Это обновление документации не изменяло рабочий исходный код.


## Pretokenizer differential result — user Windows run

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

### Interpretation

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

### Next diagnostic

The next diagnostic revision records the complete template returned by Ollama `/api/show`, a SHA-256 of that template, all `tokenizer.*` model metadata, and the Mistral Common chat token ID sequence. This is intended to identify whether the persistent +1 comes from the rendered prompt/template or from tokenizer behavior. It remains diagnostic-only and does not alter production code or model settings.

Следующая версия диагностики сохраняет полный шаблон из Ollama `/api/show`, SHA-256 шаблона, все метаданные модели `tokenizer.*` и последовательность ID токенов Mistral Common для полного chat. Это позволит проверить, связана ли постоянная разница +1 с рендерингом prompt/шаблоном или с поведением токенизатора. Изменения остаются диагностическими: production-код и настройки модели не затрагиваются.

## Template terminal-newline differential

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

### Updated interpretation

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

### Disposition

**Status: template-framing delta isolated to a high-confidence explanation; production tokenizer parity still not established.** No production source changes were made. No fixed correction was added. No Ollama settings or `num_ctx` were changed. The four live Windows results remain the authoritative runtime observations; the Go template render and Tekken-pattern-plus-newline calculations were independently reproduced in the local analysis container.

**Статус: для разницы форматирования шаблона найдено объяснение с высокой степенью уверенности; эквивалентность production-токенизатора всё ещё не доказана.** Рабочий исходный код не менялся. Фиксированная поправка не добавлялась. Настройки Ollama и `num_ctx` не менялись. Четыре результата Windows остаются авторитетными наблюдениями runtime; рендеринг Go-шаблона и подсчёты Tekken-pattern плюс завершающий перевод строки независимо воспроизведены в локальном аналитическом контейнере.

**Source notes / Примечания к исходникам:** Ollama v0.32.6 `template/template.go` executes the Go template for message-based templates; llama.cpp b10242 `src/llama-vocab.cpp` defines the `default` BPE pre-tokenizer pipeline, and `src/unicode.cpp` implements its Unicode splitting. These sources are relevant to the still-open default-path comparison.
- https://raw.githubusercontent.com/ollama/ollama/v0.32.6/template/template.go
- https://raw.githubusercontent.com/ggml-org/llama.cpp/b10242/src/llama-vocab.cpp
- https://raw.githubusercontent.com/ggml-org/llama.cpp/b10242/src/unicode.cpp


## 2026-12-22 — Confirmed template LF and source-level BPE findings

This update supersedes earlier entries in this log that described the final-newline explanation as unproven. For the four controlled explicit-System prompts, the user directly compared the same rendered bytes with and without the final LF. The counts were 29/28 (166 bytes), 25/24 (152 bytes), 204/203 (1419 bytes), and 113/112 (595 bytes). Every rendered prompt ended with LF; removing only that LF reduced the count by exactly one. With-LF counts match live Ollama; without-LF counts match Mistral Common. The template SHA-256 is `24c6226aca35b16350187fb9125e7cb4e746795c78edd3cb1de45654c7e77181`. This is a template-specific formatting token, not a universal tokenizer correction.

Пользователь напрямую сравнил четыре одинаковых rendered prompt с завершающим LF и без него. Получены пары 29/28, 25/24, 204/203 и 113/112. Во всех случаях удаление только конечного LF уменьшило подсчёт ровно на один токен. Значения с LF совпадают с Ollama, без LF — с Mistral Common. Это особенность конкретного шаблона, а не универсальная поправка токенизатора.

Source inspection against Ollama `v0.32.6` and its pinned llama.cpp `b10242` established that Ollama's Mistral 3 compatibility handler can replace GGUF `tokenizer.ggml.pre=default` with `tekken` before tokenizer loading. Thus `/api/show` metadata alone does not identify the effective loaded pre-tokenizer. The Tekken path uses `clean_spaces=false`, `ignore_merges=true`, `add_bos=true` and first checks whether the complete pre-tokenized fragment exists in the vocabulary.

Проверка исходников показала, что compatibility handler Ollama для Mistral 3 может заменить GGUF `default` на `tekken` до загрузки токенизатора. Поэтому метаданные `/api/show` сами по себе не показывают фактически выбранный runtime pre-tokenizer. Tekken path использует `clean_spaces=false`, `ignore_merges=true`, `add_bos=true` и сначала проверяет целый pre-tokenized fragment в словаре.

The exported merge table contains 269,443 well-formed unique pairs (3,680,903 bytes; SHA-256 `7663C1C25DB059ED473AB21D85BA53F3DF50C48747296737990F0CFABE58AE30`). Every decoded operand and merged output exists in the 131,072-entry Tekken vocabulary. In llama.cpp, the original merge-array index is the BPE pair priority. Vocabulary token rank is a separate identifier; equality was found for only 4 of 269,443 records. The inspected JS implementation currently uses output-token vocabulary rank as pair priority and lacks the Tekken whole-fragment lookup. These are concrete lab implementation gaps, not permission to patch production without regression evidence.

Экспортированная merge-таблица содержит 269 443 корректные уникальные пары; все декодированные операнды и результаты присутствуют в словаре Tekken из 131 072 записи. В llama.cpp приоритет пары — исходный индекс в merge-массиве. Rank итогового токена — отдельный идентификатор; совпадение найдено только у 4 из 269 443 записей. Проверенная JS-реализация использует rank итогового токена как приоритет и не выполняет раннюю проверку целого фрагмента. Исправления пока относятся только к лабораторной реализации.

See [STAGE2_SOURCE_FINDINGS_RU_EN.md](En_STAGE2_SOURCE_FINDINGS.md) for detailed source findings, validation statistics, and next steps. Production tokenizer, Ollama configuration, `num_ctx`, and real LLM activation remain unchanged.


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

## 2026-12-22 — Live Ollama runner parity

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


## 2026-12-22 — Live prompt-count comparison (five cases)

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



## 2026-12-22 — Current GitHub CI and production prompt-counter audit

At the time of this historical audit entry, the inspected code baseline was `d93f648d642f3eef102dff072a4bd6fabcd5b515`. GitHub Actions [Tests #330](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51082002575) completed successfully on that exact commit: Windows **657/657 passed, 0 failed, 0 skipped**; Ubuntu **657/657 passed, 0 failed, 0 skipped**. CI runs the Node.js 22 test matrix, compiles the native regex harness, checks selected Python diagnostic scripts, and runs the original Tekken 343-case diagnostic against Mistral Common. The CI 343-case result must not be described as a live Ollama runner test.

The user separately ran the lab tokenizer against the active Ollama 0.32.6 llama.cpp runner and obtained 343/343 exact token-ID matches. This is a local runtime result, separate from CI.

The latest live `diagnose_prompt_parity.py` run measured Ollama `prompt_eval_count`: short explicit-System cases 29 and 25; long-System 204; multi-line-User 113; user-only fallback 563. Production JS returned 29, 25, 206, and 120 for the four explicit-System cases and intentionally failed closed for user-only input. Thus production JS differs by +2 for long System and +7 for multi-line User. These deltas remain unresolved; do not modify production tokenizer/count logic until exact rendered bytes and token-ID arrays are compared.

The template's rendered terminal LF is branch-dependent: explicit-System output has a final LF; the no-System fallback output does not. Keep `num_ctx=4096`. Real LLM integration remains deferred.


## 2026-12-22 — Post-audit documentation checkpoint CI

GitHub Actions [Tests #366](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51085275923) completed successfully for documentation checkpoint `fdd7535d032e4cbe8330979b15ec7b2d5d3a0dac`. Both matrix jobs ran the full suite: Windows **657 passed, 0 failed, 0 skipped**; Ubuntu **657 passed, 0 failed, 0 skipped**. The workflow also ran the original Tekken 343-case comparison against Mistral Common and reported 343/343 exact token-ID matches on both OS jobs.

The separate native b10242 compatibility-regex differential reported 308/343 exact cases and 35 differences on both compiler families. This diagnostic is explicitly informational with `continue-on-error: true`; its non-zero script exit is not a failed CI job. It compares a different pinned compatibility regex with the original Tekken/Mistral Common reference and must not be conflated with the user's separate 343/343 direct active-runner comparison.

This CI result verifies the tested documentation checkpoint and unchanged code/test tree. Subsequent commits that only record audit evidence are documentation-only; the current main head should be checked independently before claiming exact-head CI.


## 2026-12-22 — Current main-head CI correction

The unchanged runtime/source/test baseline on GitHub `main` is `ff718147f4c3ed909dc1562c19133a7e0d12c94c`. GitHub Actions [Tests #421](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51108178925) completed successfully for this exact commit: **657/657 tests on Windows and 657/657 on Ubuntu**, with zero failures and zero skips. The subsequent main commits in this reconciliation are documentation-only. The last completed exact-head CI before this documentation-only follow-up was [Tests #424](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51110069418) on main commit `922b9caad7090689affc649bf0f3e1d0438c8ff3`: 657/657 on Windows and Ubuntu, 0 failures and 0 skips. The runtime/source/test baseline remains `ff718147f4c3ed909dc1562c19133a7e0d12c94c`. Earlier #330, #366, and #390 references in this log are historical checkpoints.

The lab's 343/343 exact token-ID result against the active Ollama 0.32.6 runner remains separate from the CI diagnostic against Mistral Common. The production prompt counter remains open: short explicit-System fixtures match (29 and 25), long-System differs by +2 (206 vs 204), multi-line-User differs by +7 (120 vs 113), and the user-only fallback remains intentionally fail-closed in production. No production tokenizer change or real LLM activation is implied by the lab parity result.


## 2026-12-23 — documentation checkpoint CI

The current documentation commit under review is `f5d3fc2f6bc2ab664c3d59814f8f4299a4209fe5`. GitHub Actions [Tests #491](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51258238886) passed **664/664 on Windows and 664/664 on Ubuntu**, with zero failures and skipped tests. The CI's 343-case original Tekken/Mistral Common token-ID diagnostic also passed 343/343 on both platforms. This is separate from the user's direct 343/343 comparison against the active Ollama runner. The production prompt counter remains unresolved at +2 for the long-System fixture and +7 for the multi-line-User fixture; the laboratory token-ID parity result does not close that production prompt-count gate.


## 2026-12-23 — Diagnostic for production prompt-counter +2/+7 deltas

Added the local diagnostic `Tokenizer_Lab/diagnose_production_prompt_delta.py`. It uses the exact `long_system_plus_user` and `system_plus_multiline_user` fixtures from `diagnose_prompt_parity.py`, and the same pinned explicit-System renderer as `diagnose_ollama_token_id_parity.py`. Before comparing, it fails closed unless Ollama is `0.32.6` and the Go-template SHA-256 is `24c6226aca35b16350187fb9125e7cb4e746795c78edd3cb1de45654c7e77181`.

For each fixture, it requests the active local runner's token-ID array through `POST /tokenize` with `add_special=true` and `parse_special=true`; obtains the complete lab prompt ID array through `TekkenBpeLab.encodeOllamaMinistral3Prompt()`; and separately obtains the production prompt count through `TekkenV13Tokenizer.countOllamaMinistral3Prompt()`. The production Tekken API still exposes counts only, not token-ID arrays. Therefore, lab IDs are used only as a verified proxy/reference for Ollama, not as production IDs or proof of production parity.

Output includes the escaped prompt and exact UTF-8 bytes in hex, both complete ID arrays and their lengths, the first differing index with surrounding IDs (if they differ), the production count, and `production count - lab ID length`. The breakdown reports the System body, User body, and terminal LF separately, comparing each lab-ID length with production `countText()`. BOS and the four special control markers are reported separately: production `countText()` does not interpret their spellings as special tokens, so production framing overhead is derived from the full prompt count and body/LF counts rather than misrepresented as a direct `countText()` result.

The script contacts only local `127.0.0.1` endpoints, accepts `--runner-port` or uses Windows auto-detection, does not call `/api/chat`, does not generate tokens, does not change `num_ctx`, and is not run in CI. The new file can be checked locally with `python -m py_compile Tokenizer_Lab/diagnose_production_prompt_delta.py` (Python 3.11+). The CI workflow was intentionally left unchanged.

The previous laboratory parity result of **343/343** remains a proxy result for the tested corpus, not proof that the production prompt counter is correct. The observed production deltas of **+2** for long System and **+7** for multi-line User remain open. No production tokenizer or prompt-count logic was changed. The next step is a local user run; actual results will be recorded separately after the output is available.


### 2026-12-23 — Production countText read-only analysis

- Added paired RU/EN analysis documents covering production pre-tokenization, Unicode handling, vocabulary-rank BPE priority, missing whole-fragment lookup, and lab differences.
- Corrected the previous breakdown: production prompt assembly counts BOS + four control special tokens (5 framing tokens), but does not append terminal LF. The previous “framing 4” was incorrectly derived from a separate LF count; −1 belongs to the missing terminal LF.
- Local results: lab ↔ active Ollama exact 204/204 and 113/113; production prompt counts 206 (+2) and 120 (+7). Lab IDs are a proxy, not production IDs.
- Added offline chunk diagnostic \`Tokenizer_Lab/analyze_production_count_delta.py\`: line/lexical chunks, lab/production counts, first positive delta and context. Chunk counts need not sum to whole-body counts because boundaries reset tokenization.
- Causal contributions from priority source, whole-fragment lookup, and pre-tokenizer segmentation remain hypotheses. Production tokenizer unchanged; prompt counter open; \`config/llm.json\` remains \`enabled: false\`.


## 2026-12-23 — chunk localization complete; production spans unavailable

- The user's local run of `analyze_production_count_delta.py` completed successfully. For long System, the first line showed +3 and the second 0; lexical fragments showed 0. For multiline User, lines showed +1, +1, +1, +1, +2, 0, 0; independent-line sum +5 versus whole-body +7; lexical fragments showed 0.
- The production tokenizer's public surface was audited. `splitPreservingMatches` and `splitGpt2Custom` are exported helpers, but there is no public method returning the output of the complete pre-tokenization sequence. `#preTokenizerPatterns` and `#countPiece` are private; `countText()` returns only a count.
- `compare_pretokenization_spans.py` was not created: assembling an external copy of the full pipeline would not invoke production directly and would violate the guardrail against imitating hidden implementation. Actual production span lists and independent BPE counts were not obtained.
- Chunk boundaries affect the measurement, but the +2/+7 cause is not proven. Without actual production spans, segmentation mismatch cannot be separated from BPE merge-priority mismatch.
- The next step requires a separate decision about a public diagnostic spans interface (and, if needed, BPE counting for one already-segmented piece). Production tokenizer and `config/llm.json` were not changed; `enabled: false`.


### 2026-12-23 — Lab-only BPE priority experiment published; local run pending

Added `Tokenizer_Lab/experiment_bpe_priority.cjs`. The script compares two BPE priority modes on identical Lab pre-tokenization fragments: `merge-index` (the default Lab ordering) and `vocab-rank` (the vocabulary rank of the merged token). Both modes retain the same whole-fragment lookup and the same eligible merge-pair set; only the numeric priority key changes. A check against `TekkenBpeLab.countText()` guards the default mode.

The script has been published but has not yet been run locally. No experimental numbers are recorded, and no conclusion about the contribution of the priority source has been established. Results are pending the user's local run. This is a Lab-only comparison, not production spans or production token IDs. The production tokenizer and its default behavior were not changed; `config/llm.json` remains `enabled: false`; the prompt-counter +2/+7 discrepancy remains open.


### 2026-12-23 — BPE merge-priority experiment measured; next lookup test added

The user ran `Tokenizer_Lab/experiment_bpe_priority.cjs` locally twice; both runs returned the same result. On all five Lab fragments, `merge-index` and `vocab-rank` produced equal counts: full long-fixture System 188/188 (delta 0); full long-fixture User 10/10 (0); full multiline-fixture System 13/13 (0); full multiline-fixture User 94/94 (0); first line of long System 162/162 (0). The default Lab baseline passed on all five fragments.

This measured result means that changing the merge-priority source alone did not explain the observed count differences on these fragments while Lab pre-tokenization and whole-fragment lookup were held constant. This is a bounded negative result, not universal proof that priority can never matter. Previously measured production `countText` values for the corresponding fragments were 191, 10, 14, 101, and 165 respectively; those values are not output from the new Lab experiment.

The next isolated factor is whole-fragment vocabulary lookup. A separate script, `Tokenizer_Lab/experiment_whole_fragment_lookup.cjs`, has been added with `with-lookup` (current Lab behavior) and `without-lookup` (skip lookup before byte-level BPE) modes. Both modes retain the same Lab pre-tokenizer, eligible merge candidates, and `merge-index` priority; the `with-lookup` baseline is checked against `TekkenBpeLab.countText()`. The script is published but has not yet been run locally. No numeric results for it are recorded pending the user's run.

This remains Lab-only: its counts are not production spans or production token IDs. The pre-tokenization path remains a separate candidate; the cause of +2/+7 is not established. The production tokenizer and default Lab behavior were not changed; `config/llm.json` remains `enabled: false`.


## 2026-12-23 — whole-fragment lookup measured; pre-tokenization comparison added

The user ran `Tokenizer_Lab/experiment_whole_fragment_lookup.cjs` locally. All five fragments returned equal counts in `with-lookup` and `without-lookup`, with delta 0; the built-in Lab default-baseline check passed in every case:

- Full System body, long fixture: 188/188.
- Full User body, long fixture: 10/10.
- Full System body, multiline fixture: 13/13.
- Full User body, multiline fixture: 94/94.
- First line of long System: 162/162.

This is a bounded negative result: whole-fragment lookup does not explain the production count differences on these five fragments under the experiment's conditions. Together with the previously measured merge-priority delta 0 on the same five fragments, both factors are excluded as standalone explanations for these observations. This is not universal proof for all inputs. The confirmed implementation difference remains in the pre-tokenization path; its causal contribution to +2/+7 is not yet proven.

The exports of `src/llm/tokenizers/tekken-v13.js` were checked again:

- `splitPreservingMatches(text, pattern)` is exported and returns an array of non-empty text pieces while preserving the original text.
- `splitGpt2Custom(text)` is exported and also returns an array of pieces.
- There is no public function that returns the final spans from the complete production pipeline. `#preTokenizerPatterns` and `#countPiece()` remain private; `countText()` returns a count only.
- The new script composes the actual exported production helper functions in the same order used by `countText()`, with the three regex stages checked against the constructor's private source literals. This is a composition of real production helpers with source-verified pattern constants, not a call to a public full-pipeline spans method. The resulting pieces are not represented as output from a public production spans API.
- BPE for those pieces is performed by Lab through `encodeTextWithPattern()`, one span per call. This is Lab BPE with merge-index priority, not production BPE and not production token IDs.

Added `Tokenizer_Lab/experiment_pretokenization_compare.cjs`. For the same five prior fragments, it prints production `countText()`, production-helper composition + Lab BPE, and three Lab-only variants: original `asset.config.pattern` without collapse, compatibility pattern without collapse, and compatibility pattern with category collapse. Each mode prints its count and delta against the production count; raw compatibility mode is also checked against `TekkenBpeLab.countText()`.

The new experiment is published but has not yet been run locally by the user. No numbers are recorded until actual output is provided. The script makes no Ollama request, performs no generation, and does not change `num_ctx`. No Lab variant result is production spans or production token IDs. The +2/+7 cause is not claimed as proven. The production tokenizer and default Lab behavior were not changed; `config/llm.json` remains `enabled: false`.

## 2026-12-23 — pre-tokenization comparison measured: body-delta cause confirmed on five fragments

The user ran `Tokenizer_Lab/experiment_pretokenization_compare.cjs` locally. The values below are the measurements from that run. Production `countText()` was compared with a composition of exported production helpers plus Lab BPE; the three alternatives were Lab-only variants.

| Fragment | Production `countText()` | Production helpers + Lab BPE | Delta | Production spans / Lab spans (corresponding paths) |
|---|---:|---:|---:|---:|
| Full System body, long fixture | 191 | 191 | 0 | 109 / 106 |
| Full User body, long fixture | 10 | 10 | 0 | 6 / 6 |
| Full System body, multiline fixture | 14 | 14 | 0 | 9 / 8 |
| Full User body, multiline fixture | 101 | 101 | 0 | 61 / 58 |
| First line of long System | 164 | 164 | 0 | 92 / 90 |

All three Lab variants — original Tekken pattern without collapse, compatibility pattern without collapse, and compatibility pattern with category collapse — returned the same counts on these five fragments: **188, 10, 13, 94, 162**. Their deltas against production `countText()` were **−3, 0, −1, −7, −2**. Their span counts were **106, 6, 8, 58, 90**. The built-in Lab baseline passed for all five cases.

**Bounded conclusion for the measured body fragments:** pre-tokenization is the confirmed cause of the body-count difference on these five fragments. The composition of exported production helpers with Lab BPE exactly reproduced production `countText()` (5/5, delta 0), while the three alternative Lab pre-tokenization variants returned lower counts wherever a difference was observed. Earlier experiments measured delta 0 for merge priority and whole-fragment lookup on the same five fragments; within those tests, they are excluded as standalone explanations for the body delta. This conclusion is limited to this fixture set and is not a universal guarantee for arbitrary inputs.

Methodological boundary: the production tokenizer exposes no public API for the complete pre-tokenization span array. The zero-delta result came from composing the actually exported production helpers with regex stages verified against source literals, then running Lab BPE over those pieces. This is not a direct call to a public production spans API; Lab spans and Lab BPE counts are not production token IDs.

A separate full-prompt factor remains unchanged: production prompt assembly does not append the terminal LF that is present in the compared Lab/Ollama prompt. That missing terminal LF contributes a separate **−1 on the full prompt** and is not part of the body-fragment counts above. It must not be conflated with the body pre-tokenization delta established here.

Chunk-boundary observation: an earlier chunk diagnostic reported **165** for the first line of long System, while this run reports **164**. A likely explanation is whether the trailing newline at the chunk boundary is included, but this comparison did not independently establish the exact cause. The table records the directly measured current-run value, **164**. This discrepancy does not change the pre-tokenization conclusion for the five body fragments.

Neither the production tokenizer nor the production prompt counter was changed. No fix was applied or proposed in this record; a fix requires a separate, explicitly agreed step. The production prompt counter remains an open issue until a separately agreed fix is made. `config/llm.json` remains `enabled: false`; Ollama settings and `num_ctx` were not changed.


### 2026-12-23 — local span-by-span pre-tokenization diff

The user ran `Tokenizer_Lab/experiment_span_diff.cjs` locally. The script compared span sequences by index for five fragments. The measured results are:

| Fragment | Production-helper composition spans | Lab spans | First differing index |
|---|---:|---:|---:|
| Full System, long fixture | 109 | 106 | 1 |
| Full System, multiline fixture | 9 | 8 | 1 |
| First line of long System | 92 | 90 | 1 |
| Full User, multiline fixture | 61 | 58 | 9 |
| Full User, long fixture | 6 | 6 | sequences identical |

Concrete differences at the beginning of the System fragments (index 0 matches: `"Ты"`):

- Index 1: production-helper composition returns `" "`; Lab returns `" —"`.
- Index 2: production-helper composition returns `"—"`; Lab returns `" Карина"`.

In multiline User (index 8 matches: `" корректно"`):

- Index 9: production-helper composition returns `"."`; Lab returns `".\\n"`.
- Index 10: production-helper composition returns `"\\n"`; Lab returns `"Список"`.

**Localized difference pattern:** the production-side composition splits space + em dash (`" —"`) into separate spans `" "` and `"—"`, and period + LF (`".\\n"`) into `"."` and `"\\n"`. The Lab compatibility pattern with category collapse keeps each sequence in one span; in the measured Lab/Ollama comparison they remain joined. The full User fragment of the long fixture matches completely (6/6 spans).

For the measured fragments, this pre-tokenization segmentation difference explains the body count deltas of **+3** for the full long System and **+7** for the full multiline User observed in the previous comparison. This conclusion is bounded to these fixtures and this diagnostic comparison; it is not a universal guarantee for arbitrary text.

Methodological boundary: production-side spans are a diagnostic composition of exported production helpers and source-verified private regex stages. This is not a public full-production-pipeline API and does not directly read internal production spans. Lab spans are not production spans or production token IDs.

The earlier chunk diagnostic reported 165 for the first line of long System, while the subsequent countText comparison reported 164. The current span-diff reports 92 production-helper composition spans and 90 Lab spans for that first line. The 165/164 difference belongs to the earlier chunk count and does not change the localized segmentation pattern.

Neither the production tokenizer nor the production prompt counter was changed. No fix was applied; implementing one requires a separate, explicitly agreed step. The production prompt counter remains open until a separately agreed fix is made. `config/llm.json` remains `enabled: false`; Ollama settings and `num_ctx` were not changed.


## 2026-12-24 — production pre-tokenization and terminal-LF fix

Production \`countText()\` now uses the pinned llama.cpp b10242 Tekken compatibility pattern over a category-collapsed representation, matching the Lab algorithm: ASCII code points remain unchanged; non-ASCII letters, numbers, combining marks, and whitespace are mapped to one-code-unit markers/classes before applying the compatibility regex. The exported \`splitPreservingMatches()\` and \`splitGpt2Custom()\` helpers remain available, but are no longer used by the production counting pipeline.

The production BPE merge procedure and vocabulary-rank priority are unchanged. Lab's 343/343 token-ID parity continues to describe the Lab encoder, which uses pinned merge-table index priorities; this change does not claim that production exposes or matches Lab token IDs. The earlier priority-source experiment measured equal counts for both variants on the five investigated fragments, so no BPE-priority change or whole-fragment lookup was introduced.

Explicit-System prompt assembly now adds the single terminal LF rendered by the pinned Ollama template. The no-System model-fallback path remains fail-closed.

Regression tests cover the localized fragments \`" —"\` and \`".\\n"\` against Lab \`countText()\`, plus all four controlled prompt fixtures: **29, 25, 204, and 113**. The production prompt counter is closed for the two previously failing fixtures (204/113) and the two short controls (29/25), within these exact fixtures and pinned assets/runtime. Lab parity remains **343/343**; universal prompt or token-ID parity is not claimed. The real LLM remains disabled in \`config/llm.json\`; no Ollama settings or \`num_ctx\` values were changed.
