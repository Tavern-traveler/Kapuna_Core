# Журнал калибровки токенизатора

> Примечание о полноте: этот файл содержит русскоязычные разделы и дополнения, уже присутствовавшие в исходном смешанном документе. Ранние разделы, для которых в источнике был только английский текст, здесь не переводились; полный английский журнал находится в `../../En/Tokenizer_Lab/En_CALIBRATION_LOG.md`.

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

### 2026-12-23 — Диагностика расхождений production prompt counter +2/+7

Добавлен локальный скрипт `Tokenizer_Lab/diagnose_production_prompt_delta.py`. Он использует точные fixtures `long_system_plus_user` и `system_plus_multiline_user` из `diagnose_prompt_parity.py`, а также тот же pinned explicit-System renderer, что и `diagnose_ollama_token_id_parity.py`. До сравнения скрипт fail-closed проверяет Ollama `0.32.6` и SHA-256 Go template `24c6226aca35b16350187fb9125e7cb4e746795c78edd3cb1de45654c7e77181`.

Для каждого fixture он запрашивает token-ID array у активного локального runner `POST /tokenize` с `add_special=true`, `parse_special=true`; получает полный prompt ID array лаборатории через `TekkenBpeLab.encodeOllamaMinistral3Prompt()`; и отдельно получает production prompt count через `TekkenV13Tokenizer.countOllamaMinistral3Prompt()`. Production Tekken API по-прежнему возвращает только количества, не token-ID arrays. Поэтому лабораторные ID используются только как проверенный proxy/reference для Ollama, а не как production ID или доказательство production parity.

Вывод включает escaped prompt и точные UTF-8 bytes в hex, оба полных ID массива и их длины, первый различающийся индекс с соседними ID (если массивы не совпали), production count и разницу `production count - lab ID length`. Разбивка отдельно показывает System body, User body и конечный LF: для каждой части сравниваются длина lab ID и production `countText()`. BOS и четыре special control markers выводятся отдельной строкой: production `countText()` не интерпретирует их как special tokens, поэтому production framing overhead вычисляется из полного prompt count и body/LF counts, а не выдаётся за прямой `countText()` результат.

Скрипт обращается только к локальным адресам `127.0.0.1`, использует runner port через `--runner-port` или Windows auto-detection, не вызывает `/api/chat`, не генерирует токены, не меняет `num_ctx` и не запускается в CI. Новый файл можно проверить локально через `python -m py_compile Tokenizer_Lab/diagnose_production_prompt_delta.py` (Python 3.11+). CI workflow намеренно не изменялся.

Предыдущая laboratory parity **343/343** остаётся proxy-результатом для проверенного корпуса, а не доказательством правильности production prompt counter. Наблюдаемые production deltas **+2** для длинного System и **+7** для многострочного User остаются открытыми. Production tokenizer и prompt-count logic не изменялись. Следующий шаг — локальный запуск пользователем; фактические результаты будут записаны отдельной записью после получения вывода.

### 2026-12-23 — анализ production countText только для чтения

- Добавлены парные RU/EN документы с анализом production pre-tokenization, Unicode handling, vocabulary-rank BPE priority, отсутствия whole-fragment lookup и отличий lab.
- Исправлен предыдущий breakdown: production prompt assembly считает BOS + четыре control special tokens (5 framing tokens), но не добавляет terminal LF. Прежнее «framing 4» было ошибочно выведено из отдельного count LF; −1 относится к отсутствующему terminal LF.
- Локальные результаты: lab ↔ active Ollama exact 204/204 и 113/113; production prompt count 206 (+2) и 120 (+7). Lab IDs — proxy, не production IDs.
- Добавлен offline chunk diagnostic \`Tokenizer_Lab/analyze_production_count_delta.py\`: line/lexical chunks, lab/production counts, first positive delta and context. Суммы chunk counts не равны обязательно whole-body count: chunk boundaries reset tokenization.
- Причинный вклад priority source, whole-fragment lookup и pre-tokenizer segmentation пока гипотетический. Production tokenizer unchanged; prompt counter open; \`config/llm.json\` остаётся \`enabled: false\`.

### 2026-12-23 — локализация фрагментов завершена; production spans недоступны

- Пользовательский локальный запуск `analyze_production_count_delta.py` завершился успешно. Для длинного System первая строка дала +3, вторая 0; лексические фрагменты — 0. Для многострочного User строки дали +1, +1, +1, +1, +2, 0, 0; сумма независимых строк +5, целое тело +7; лексические фрагменты — 0.
- Проверен публичный интерфейс production tokenizer. `splitPreservingMatches` и `splitGpt2Custom` экспортируются как вспомогательные функции, но полного публичного метода, возвращающего результат всей последовательности pre-tokenization, нет. `#preTokenizerPatterns` и `#countPiece` приватны; `countText()` возвращает только количество.
- Не создан `compare_pretokenization_spans.py`: сборка внешней копии полного pipeline не была бы прямым вызовом production и нарушила бы условие не имитировать скрытую реализацию. Списки production spans и независимые BPE counts не получены.
- Chunk boundaries влияют на измерение, но причина +2/+7 не доказана. Нельзя выбрать между различием segmentation и BPE merge priority без настоящих production spans.
- Следующий шаг требует отдельного решения о диагностическом публичном интерфейсе spans (и, при необходимости, BPE для одной готовой части). Production tokenizer и `config/llm.json` не изменялись; `enabled: false`.

### 2026-12-23 — Lab-only BPE priority experiment опубликован; локальный запуск ожидается

Добавлен `Tokenizer_Lab/experiment_bpe_priority.cjs`. Скрипт сравнивает два режима приоритета BPE на одинаковых Lab pre-tokenization-фрагментах: `merge-index` (обычный порядок Lab) и `vocab-rank` (ранг объединённого токена в словаре). В обоих режимах сохранены одна и та же проверка целого фрагмента и один набор допустимых merge-пар; меняется только числовой ключ приоритета. Проверка обычного режима против `TekkenBpeLab.countText()` встроена как контроль.

Скрипт подготовлен, но ещё не запускался локально. Экспериментальные числа не записываются; выводы о вкладе источника приоритета не сделаны. Результаты остаются ожидающими локального запуска пользователем. Это лабораторное сравнение, не production spans и не production token IDs. Production tokenizer и его стандартное поведение не изменялись; `config/llm.json` остаётся `enabled: false`; расхождение prompt counter +2/+7 остаётся открытым.

### 2026-12-23 — измерен эксперимент BPE merge-priority; добавлен следующий lookup-тест

Пользователь локально запустил `Tokenizer_Lab/experiment_bpe_priority.cjs` два раза; оба запуска дали одинаковый результат. На пяти Lab-фрагментах режимы `merge-index` и `vocab-rank` совпали по количеству: полный System длинного fixture — 188/188 (delta 0); полный User длинного fixture — 10/10 (0); полный System multiline fixture — 13/13 (0); полный User multiline fixture — 94/94 (0); первая строка длинного System — 162/162 (0). Проверка стандартного Lab baseline прошла на всех пяти фрагментах.

Измеренный результат означает, что замена источника merge priority сама по себе не объяснила наблюдавшиеся расхождения на этих фрагментах при одинаковых Lab pre-tokenization и whole-fragment lookup. Это ограниченный отрицательный результат, а не универсальное доказательство отсутствия влияния приоритета. Ранее измеренные production `countText` для соответствующих фрагментов: 191, 10, 14, 101 и 165 соответственно; эти значения не являются выводом нового Lab-эксперимента.

Следующим изолированным фактором выбран whole-fragment vocabulary lookup. Добавлен отдельный скрипт `Tokenizer_Lab/experiment_whole_fragment_lookup.cjs`: режимы `with-lookup` (обычное поведение Lab) и `without-lookup` (пропуск lookup перед byte-level BPE). Оба режима сохраняют один Lab pre-tokenizer, один набор merge candidates и приоритет `merge-index`; baseline `with-lookup` сравнивается с `TekkenBpeLab.countText()`. Скрипт опубликован, но локально ещё не запускался. Его численные результаты не записываются до пользовательского запуска.

Эксперимент остаётся Lab-only: его количества не являются production spans или production token IDs. Pre-tokenization path остаётся отдельным кандидатом; причинность +2/+7 не считается установленной. Production tokenizer и стандартное поведение Lab не менялись; `config/llm.json` остаётся `enabled: false`.

### 2026-12-23 — измерен whole-fragment lookup; добавлен pre-tokenization comparison

Пользователь локально запустил `Tokenizer_Lab/experiment_whole_fragment_lookup.cjs`. Во всех пяти фрагментах `with-lookup` и `without-lookup` дали одинаковое количество, delta 0; встроенная проверка стандартного Lab baseline прошла во всех случаях:

- Полный System длинного fixture: 188/188.
- Полный User длинного fixture: 10/10.
- Полный System multiline fixture: 13/13.
- Полный User multiline fixture: 94/94.
- Первая строка длинного System: 162/162.

Это ограниченный отрицательный результат: whole-fragment lookup не объясняет production count differences на этих пяти фрагментах в условиях эксперимента. Вместе с ранее измеренным merge-priority результатом delta 0 на тех же пяти фрагментах оба фактора исключены как самостоятельное объяснение именно этих наблюдений. Это не универсальное доказательство для всех входов. Подтверждённое различие реализаций остаётся в pre-tokenization path; его причинный вклад в +2/+7 пока не доказан.

Отдельно повторно проверен экспорт `src/llm/tokenizers/tekken-v13.js`:

- `splitPreservingMatches(text, pattern)` экспортируется и возвращает массив непустых текстовых частей, сохраняя исходный текст.
- `splitGpt2Custom(text)` экспортируется и также возвращает массив частей.
- Полной публичной функции для получения итоговых spans всего production pipeline нет. `#preTokenizerPatterns` и `#countPiece()` остаются приватными; `countText()` возвращает только число.
- Новый скрипт использует сами экспортированные production helper-функции в том же порядке, что и `countText()`, вместе с тремя regex-стадиями, сверенными с приватными литералами конструктора в исходнике. Поэтому это композиция реальных production helpers с source-verified pattern constants, а не вызов готового публичного метода полного pipeline. Полученные части явно не называются результатом публичного production spans API.
- BPE для этих частей выполняет Lab через `encodeTextWithPattern()` с одним span на вызов. Это Lab BPE с merge-index priority, а не production BPE и не production token IDs.

Добавлен `Tokenizer_Lab/experiment_pretokenization_compare.cjs`. Для пяти прежних фрагментов он выводит production `countText()`, результат production-helper composition + Lab BPE, а также три Lab-only варианта: исходный `asset.config.pattern` без collapse, compatibility pattern без collapse и compatibility pattern с category collapse. Для каждого режима выводится count и delta относительно production count; raw compatibility mode дополнительно проверяется против `TekkenBpeLab.countText()`.

Новый эксперимент опубликован, но ещё не запускался пользователем локально. Его числа не записываются до получения реального вывода. Скрипт не вызывает Ollama, не выполняет generation и не меняет `num_ctx`. Ни один результат Lab-вариантов не является production spans или production token IDs. Причина +2/+7 не считается доказанной. Production tokenizer и стандартное поведение Lab не менялись; `config/llm.json` остаётся `enabled: false`.

### 2026-12-23 — измерено сравнение pre-tokenization: причина body delta подтверждена на пяти фрагментах

Пользователь локально запустил `Tokenizer_Lab/experiment_pretokenization_compare.cjs`. Ниже записаны фактические значения именно этого запуска. Production `countText()` сравнивался с композицией экспортированных production helpers и Lab BPE; три альтернативы были Lab-only вариантами.

| Фрагмент | Production `countText()` | Production helpers + Lab BPE | Delta | Production spans / Lab spans (для соответствующих путей) |
|---|---:|---:|---:|---:|
| Полный System, long fixture | 191 | 191 | 0 | 109 / 106 |
| Полный User, long fixture | 10 | 10 | 0 | 6 / 6 |
| Полный System, multiline fixture | 14 | 14 | 0 | 9 / 8 |
| Полный User, multiline fixture | 101 | 101 | 0 | 61 / 58 |
| Первая строка long System | 164 | 164 | 0 | 92 / 90 |

Три Lab-варианта — исходный Tekken pattern без collapse, compatibility pattern без collapse и compatibility pattern с category collapse — дали одинаковые количества на этих пяти фрагментах: **188, 10, 13, 94, 162**. Их delta относительно production `countText()`: **−3, 0, −1, −7, −2**. Число spans для этих Lab-вариантов: **106, 6, 8, 58, 90**. Встроенный Lab baseline прошёл для всех пяти случаев.

**Ограниченный вывод по измеренным body fragments:** pre-tokenization является подтверждённой причиной различия количества токенов на этих пяти фрагментах. Композиция экспортированных production helpers с Lab BPE воспроизвела production `countText()` точно (5/5, delta 0), тогда как три альтернативных Lab pre-tokenization variants дали меньшие количества там, где различия наблюдались. Ранее проведённые эксперименты дали delta 0 для merge-priority и whole-fragment lookup на тех же пяти фрагментах; в пределах этих проверок они исключены как самостоятельные объяснения body delta. Это вывод по данному набору фрагментов, а не универсальная гарантия для любых входов.

Методологическая граница: production tokenizer не предоставляет публичный API полного массива pre-tokenization spans. Результат с нулевой delta получен композицией реально экспортированных production helpers и source-verified regex stages, после чего BPE для частей выполнил Lab. Это не прямой вызов публичного production spans API; Lab spans и Lab BPE counts не являются production token IDs.

Отдельный фактор полного prompt остаётся прежним: production prompt assembly не добавляет завершающий LF, который присутствует в сравниваемом Lab/Ollama prompt. Этот отсутствующий terminal LF даёт отдельную разницу **−1 на полном prompt** и не относится к подсчётам приведённых body fragments. Его не следует смешивать с установленным здесь body pre-tokenization delta.

Наблюдение о границе фрагмента: более ранняя chunk-диагностика сообщала **165** для первой строки long System, тогда как текущий запуск сообщает **164**. Вероятное объяснение — включение или исключение завершающего перевода строки на границе chunk; точная причина этим сравнением отдельно не установлена. Для текущей таблицы сохранено непосредственно измеренное значение **164**. Это расхождение не меняет вывода по pre-tokenization для пяти body fragments.

Production tokenizer и production prompt counter не изменялись. Исправление не выполнялось и не предлагается в рамках этой записи; оно требует отдельного явно согласованного шага. Production prompt counter остаётся открытой задачей до отдельного согласованного исправления. `config/llm.json` остаётся с `enabled: false`; настройки Ollama и `num_ctx` не менялись.

### 2026-12-23 — локальный span-by-span diff pre-tokenization

Пользователь локально запустил `Tokenizer_Lab/experiment_span_diff.cjs`. Скрипт сравнил последовательности spans по индексам для пяти фрагментов. Зафиксированы следующие результаты:

| Фрагмент | Production-helper composition spans | Lab spans | Первый различающийся индекс |
|---|---:|---:|---:|
| Полный System, long fixture | 109 | 106 | 1 |
| Полный System, multiline fixture | 9 | 8 | 1 |
| Первая строка long System | 92 | 90 | 1 |
| Полный User, multiline fixture | 61 | 58 | 9 |
| Полный User, long fixture | 6 | 6 | последовательности идентичны |

Конкретные различия в начале System-фрагментов (индекс 0 совпадает: `"Ты"`):

- Индекс 1: production-helper composition возвращает `" "`, Lab — `" —"`.
- Индекс 2: production-helper composition возвращает `"—"`, Lab — `" Карина"`.

В multiline User (индекс 8 совпадает: `" корректно"`):

- Индекс 9: production-helper composition возвращает `"."`, Lab — `".\\n"`.
- Индекс 10: production-helper composition возвращает `"\\n"`, Lab — `"Список"`.

**Локализованный шаблон различия:** production-side composition разделяет последовательность пробел + em dash (`" —"`) на отдельные spans `" "` и `"—"`, а точку + LF (`".\\n"`) — на `"."` и `"\\n"`. Lab compatibility pattern с category collapse сохраняет каждую из этих последовательностей в одном span; в измеренном сравнении Lab/Ollama они остаются объединёнными. Полный User длинного fixture совпал полностью (6/6 spans).

На измеренных фрагментах это различие pre-tokenization segmentation объясняет body count delta **+3** для полного long System и **+7** для полного multiline User, наблюдавшиеся в предыдущем сравнении. Вывод ограничен этими fixtures и данным диагностическим сравнением; он не является универсальной гарантией для любых текстов.

Методологическая граница: production-side spans — диагностическая композиция экспортированных production helpers и source-verified private regex stages. Это не публичный API полного production pipeline и не прямое чтение внутренних production spans. Lab spans не являются production spans или production token IDs.

Отдельно сохраняется прежнее наблюдение: более ранняя chunk-диагностика сообщала 165 для первой строки long System, а последующее сравнение countText — 164. Текущий span-diff выводит 92 production-helper composition spans и 90 Lab spans для первой строки. Разница 165/164 относится к прежнему подсчёту chunk и не меняет локализованный шаблон segmentation.

Production tokenizer и production prompt counter не изменялись. Исправление не применялось; его реализация требует отдельного явно согласованного шага. Production prompt counter остаётся открытой задачей до отдельного согласованного исправления. `config/llm.json` остаётся с `enabled: false`; настройки Ollama и `num_ctx` не менялись.

### 2026-12-24 — исправление production pre-tokenization и terminal-LF

Production \`countText()\` теперь использует закреплённый compatibility pattern Tekken из llama.cpp b10242 поверх представления с category collapse, повторяя алгоритм Lab: ASCII code points остаются без изменений; не-ASCII буквы, числа, combining marks и пробельные символы отображаются в односимвольные маркеры/классы перед применением compatibility regex. Исходные экспортированные helpers \`splitPreservingMatches()\` и \`splitGpt2Custom()\` остаются доступными, но больше не используются в production pipeline подсчёта.

Процедура production BPE merge и приоритет vocabulary-rank не менялись. Результат Lab token-ID parity 343/343 по-прежнему характеризует кодировщик Lab, использующий закреплённые приоритеты индексов merge table; это изменение не утверждает, что production предоставляет или совпадает с token IDs Lab. Ранее измеренный эксперимент с источником приоритета показал одинаковые количества для обоих вариантов на пяти исследованных фрагментах, поэтому изменение BPE priority или whole-fragment lookup не вводилось.

Сборка prompt с явным System теперь добавляет единственный конечный LF, который выводит закреплённый шаблон Ollama. Путь fallback модели без System по-прежнему fail-closed.

Регрессионное покрытие проверяет локализованные фрагменты \`" —"\` и \`".\\n"\` относительно Lab \`countText()\`, а также все четыре контролируемых prompt fixture: **29, 25, 204 и 113**. Production prompt counter закрывает два ранее не проходивших fixture (204/113) и два коротких контрольных fixture (29/25) в рамках закреплённых assets/runtime и именно этих входных данных. Lab parity остаётся **343/343**; универсальная prompt parity или token-ID parity не заявляется. Реальная LLM остаётся выключенной в \`config/llm.json\`; настройки Ollama и значения \`num_ctx\` не менялись.