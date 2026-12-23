# Результаты исследования исходников — Stage 2

**Обновлено:** 22.12.2026. **Модель:** ministral-3:3b. **Среда:** Ollama 0.32.6; закреплённая ревизия llama.cpp b10242. **Область:** только диагностическое исследование; production tokenizer и активация LLM этим исследованием не менялись.

### 1. Завершающий LF зависит от ветки шаблона

Точный шаблон Ollama, полученный через ollama show ministral-3:3b --template, имеет SHA-256 24c6226aca35b16350187fb9125e7cb4e746795c78edd3cb1de45654c7e77181 и заканчивается буквальным LF. Обрезка пробелов Go-template делает результат зависимым от ветки: путь с явными System и User заканчивается одним LF, а fallback-ветка без System не имеет завершающего LF. Последний байт исходного файла нельзя автоматически переносить на все варианты рендеринга.

Пользователь сравнил четыре одинаковых prompt с завершающим LF и без него:

| Сценарий | Байты | С LF | Без LF | Разница |
|---|---:|---:|---:|---:|
| Короткий основной | 166 | 29 | 28 | 1 |
| Короткий альтернативный | 152 | 25 | 24 | 1 |
| Длинный System | 1419 | 204 | 203 | 1 |
| Многострочный User | 595 | 113 | 112 | 1 |

Подсчёты с LF совпадают с live Ollama prompt_eval_count, а без LF — с Mistral Common. Последовательности Mistral Common уже включают BOS (первый ID равен 1), поэтому это не поправка на дополнительный BOS.

**Вывод:** для этих четырёх конкретных prompt и данного шаблона конечный LF объясняет разницу +1 между Mistral Common и Ollama. Он не объясняет отдельное завышение production JS на длинном System (+2) и многострочном User (+7). Fallback без System — другая ветка рендеринга, в которой конечного LF нет. Универсальную поправку +1 вводить нельзя.

### 2. Фактический выбор токенизатора Mistral 3

Проверка исходников Ollama 0.32.6 и llama.cpp b10242 установила:
- compatibility path handle_mistral3() в Ollama меняет tokenizer.ggml.pre на tekken, если метаданные GGUF отсутствуют или содержат default;
- /api/show показывает исходные метаданные GGUF. Поэтому значение tokenizer.ggml.pre=default в ответе не доказывает, что после compatibility handling runtime использует общий default path;
- Tekken path в llama.cpp задаёт clean_spaces=false, ignore_merges=true и add_bos=true;
- при ignore_merges каждый предварительно разделённый фрагмент сначала проверяется как целый токен словаря. Если он существует, выдаётся одним токеном; иначе он разбивается на байтовые символы и проходит BPE.

### 3. Merge-таблица GGUF

Экспортированный пользователем файл прошёл локальную проверку:
- файл: Tokenizer_Lab/ollama-ministral-3-3b-merges.json;
- размер: 3 680 903 байта;
- SHA-256: 7663C1C25DB059ED473AB21D85BA53F3DF50C48747296737990F0CFABE58AE30;
- записей: 269 443;
- некорректных записей: 0;
- повторяющихся разобранных пар (left, right): 0;
- все декодированные левые и правые операнды и их конкатенации присутствуют в словаре Tekken из 131 072 записи;
- rank словаря совпадает с индексом merge-таблицы только для 4 из 269 443 записей;
- уникальных результирующих байтовых строк: 129 816; у 87 408 результатов есть несколько разложений на пары; максимум разложений одного результата — 57.

В llama.cpp b10242 каждая строка GPT-2 merge разбирается на пару байтовых строк, а исходный индекс массива i сохраняется как BPE-приоритет. find_bpe_rank(left, right) обращается к таблице пар. Rank результирующего токена словаря — отдельный идентификатор, а не приоритет слияния.

Точный экспорт JSON сохранён упорядоченными частями в Tokenizer_Lab/merge-table-parts/. Команда node Tokenizer_Lab/assemble-merge-table.cjs восстанавливает исходный файл размером 3 680 903 байта и проверяет исходный SHA-256. Происхождение и лицензия описаны в Tokenizer_Lab/MERGE_TABLE_PROVENANCE.md. Нельзя незаметно подменять этот экспорт заново сгенерированным.

### 4. Последствия для JavaScript-реализации

Проверенная реализация src/llm/tokenizers/tekken-v13.js использует vocabulary rank токена left + right как приоритет кандидата BPE. Это не соответствует таблице приоритетов пар llama.cpp. Также отсутствует ранняя проверка целого фрагмента Tekken ignore_merges.

Лабораторной реализации нужны два независимых индекса:
1. байтовая строка токена → token ID/rank, для проверки наличия в словаре и итогового определения токена;
2. пара (left byte string, right byte string) → исходный индекс merge-таблицы, для BPE-приоритета.

Ключ пары должен быть однозначным: нельзя склеивать произвольные байтовые строки неэкранированным разделителем. Перед принятием реализации нужно сопоставить порядок heap, разрешение равных приоритетов, проверку устаревших пар и поведение Unicode pre-tokenizer с llama.cpp.

### 5. Шаблон и сериализация инструментов

Проверенный шаблон Ollama 0.32.6:
- вставляет встроенный длинный SYSTEM_PROMPT, если явного System-сообщения нет;
- вставляет [AVAILABLE_TOOLS]... в последнее User-сообщение, если переданы инструменты;
- рендерит User-сообщения как [INST]...[/INST];
- вызовы инструментов выводит под [TOOL_CALLS], результаты — под [TOOL_RESULTS];
- сохраняет конечный LF в проверенном пути с явным System.

Выполнение шаблона Ollama передаёт convertToolsForTemplate(v.Tools); templateTools.String() сериализует компактный JSON через json.Marshal. Аргументы функций в tool calls используют ordered map и сериализуются в компактный JSON с сохранением порядка вставки ключей. Это снимает прежнюю неопределённость относительно пробелов и порядка ключей в этих полях.

Сценарий только с User (Mistral Common 13; Ollama 563) относится к отдельной fallback-ветке. Большой встроенный system prompt объясняет, почему запросы неэквивалентны, но точное воспроизведение полного fallback по токенам ещё не завершено.

### 6. Статус калибровки

**Подтверждено:**
- конечный LF объясняет +1 для четырёх контролируемых prompt с явным System;
- compatibility handler Ollama для Mistral 3 может переключить GGUF default на фактический Tekken;
- индексы merge-таблицы GGUF, а не vocabulary ranks, задают BPE-приоритеты пар;
- проверенный JS priority lookup и отсутствие whole-fragment check не воспроизводят семантику llama.cpp;
- структура merge-таблицы и ссылки на словарь прошли описанную выше проверку.

**Пока не установлено:**
- точное совпадение token ID исправленной JS-реализации на широком корпусе;
- все Unicode/pre-tokenizer крайние случаи и условия разрешения равных BPE-приоритетов;
- полное совпадение prompt для всех ролей, форм истории, схем инструментов и fallback;
- фактически выделенный работающим процессом Ollama объём контекста.

### 7. Следующие шаги исследования

1. Оставлять изменения только в лаборатории; пока не менять production.
2. Построить lookup BPE-приоритетов пар по проверенной merge-таблице и реализовать Tekken whole-fragment lookup.
3. Сравнить поведение heap, разрешение равных приоритетов и отбрасывание устаревших узлов с llama.cpp.
4. Создать дифференциальные fixtures для пунктуации, Unicode-букв, цифр, пробелов, CR/LF и многострочного текста.
5. Сравнивать точные token ID, а не только количество, с доверенным эталоном и закреплённым поведением llama.cpp.
6. Повторить четыре prompt-сценария с сохранением конечного LF и добавить регрессионные fixtures.
7. Не включать реальную LLM, пока калибровка токенизатора/контекста и подготовительные рубежи явно не завершены.

### 8. Источники исходного кода

- Ollama v0.32.6: llama/compat/llama-ollama-compat.cpp — совместимость Mistral 3 и выбор Tekken.
- Ollama v0.32.6: template/template.go — выполнение шаблона и сериализация инструментов.
- Ollama v0.32.6: api/types.go — упорядоченные аргументы tool calls и JSON-сериализация.
- llama.cpp b10242: src/llama-vocab.cpp — выбор Tekken, разбор merge, приоритеты пар и whole-fragment lookup.
- llama.cpp b10242: src/unicode.cpp — Unicode pre-tokenizer splitting.

Это исследование не меняло production source code, конфигурацию модели, Ollama num_ctx или реальную активацию LLM.

### 9. Сохранение merge-таблицы

Полный исходный экспорт merge-таблицы зафиксирован в репозитории как побайтно точные упорядоченные части. Скрипт сборки проверяет SHA-256 7663C1C25DB059ED473AB21D85BA53F3DF50C48747296737990F0CFABE58AE30 и 269 443 записи перед записью восстановленного JSON. Подробности — в Tokenizer_Lab/MERGE_TABLE_PROVENANCE.md.

### 10. Первая изолированная лабораторная реализация

Отдельная реализация только для лаборатории добавлена в Tokenizer_Lab/tekken-bpe-lab.cjs; production tokenizer src/llm/tokenizers/tekken-v13.js не менялся. Загрузчик лаборатории проверяет SHA-256 обоих закреплённых assets перед построением индексов.

Реализация строит два индекса: raw token bytes → vocabulary token ID и декодированная пара (left bytes, right bytes) → исходный индекс merge-массива. Merge-записи декодируются через GPT-2 byte alphabet и разделяются тем же правилом первого пробела начиная со смещения 1, что и llama.cpp b10242. Ключи пар используют JSON-кодированные кортежи, поэтому произвольные байтовые строки не сталкиваются из-за разделителя. BPE heap упорядочивает элементы по приоритету merge-таблицы, затем по индексу левого символа; устаревшие кандидаты отбрасываются по проверкам живых символов и конкатенированного текста. Используется compatibility pre-tokenizer expression из закреплённого llama.cpp b10242, а не предполагается буквальное исполнение исходного tokenizer.json. До BPE весь предварительно разделённый фрагмент проверяется в словаре, как требует ignore_merges=true.

Первые Node-тесты проверяют целостность assets, известную пару (" ", "a") (приоритет merge 7 против vocabulary ID результата 261), whole-fragment lookup и побайтно сохраняющие round-trip проверки для ASCII, кириллицы, пунктуации, цифр, пробелов, CR/LF, combining marks, emoji, арабского письма и CJK.

Ограничение области: это первая лабораторная реализация; её тесты проверяют внутреннюю согласованность, но ещё не доказывают точное совпадение token ID с llama.cpp или live Ollama. В частности, Unicode regex engine JavaScript нужно дифференциально проверить относительно собственного Unicode splitter llama.cpp. Production source, настройки модели и Ollama не менялись.

### 11. Независимый дифференциальный harness token ID

Добавлен Tokenizer_Lab/diagnose_token_id_parity.py. Он сравнивает полную последовательность token ID из изолированной JavaScript-реализации лаборатории с исходным Tekken tokenizer, предоставленным Mistral Common; BOS и EOS отключены с обеих сторон. Детерминированный корпус охватывает английский и русский языки, пунктуацию, последовательности цифр, табуляцию, повторные пробелы, LF/CRLF, combining marks, несколько письменностей, emoji, символы и смешанные строки с фиксированным seed.

Диагностика не обращается к Ollama. Она предназначена для подтверждения или опровержения точного совпадения на уровне токенизатора с независимым эталоном Mistral Common до отдельной проверки prompt против live runtime. Любое несовпадение выводится вместе с входом и начальными token ID; ненулевой код завершения предотвращает ложный pass.

Первая лабораторная реализация и тесты прошли Node.js 22 CI на Ubuntu и Windows (workflow run 263, commit 553bdcd). Этот CI подтверждает тестовый набор и кроссплатформенное выполнение, но не точное совпадение с внешним эталоном.

### 12. Уточнение Tekken pre-tokenizer по закреплённому исходнику

Повторная проверка исходников показала, что llama.cpp b10242 не исполняет regex из исходного Tekken tokenizer.json буквально. Ветка LLAMA_VOCAB_PRE_TYPE_TEKKEN устанавливает compatibility expression из src/llama-vocab.cpp. Лабораторная реализация была исправлена на использование именно этого выражения. Исходный pattern tokenizer.json по-прежнему структурно проверяется как часть asset, но не считается фактическим runtime regex llama.cpp.

Unicode regex engine JavaScript остаётся только кандидатом на порт поведения закреплённого C++ regex. Точное разбиение и совпадение token ID всё ещё требуют независимого дифференциального результата; само исправление ещё не доказывает parity.

### 13. Поправка смещения обычных token ID Tekken

Вторая проверка исходников llama.cpp b10242, gguf-py/gguf/vocab.py, установила, что первые 1 000 token ID GGUF занимают специальные токены Tekken, после которых идут обычные mergeable tokens. Поэтому vocabulary rank JSON не является окончательным GGUF token ID: обычный token ID = vocabulary rank + num_special_tokens (для этого asset — 1 000). Лабораторная реализация применяет это смещение при возврате token ID и сохраняет отдельный accessor для vocabulary rank.

Регрессионный fixture проверяет известную пару (" ", "a"): приоритет merge 7, обычный vocabulary rank 261, итоговый GGUF token ID 1261. Это различие обязательно для точного сравнения ID; прежние лабораторные значения до исправления были ranks, а не model token IDs.

### 14. Исправленная четырёхсценарная проверка Ollama token ID

Ранняя версия diagnose_ollama_token_id_parity.py ошибочно принимала context[:prompt_eval_count] из /api/generate за исходную последовательность токенов prompt. Это было неверно: Ollama 0.32.6 заново токенизирует prompt вместе с сгенерированным ответом, формируя устаревшее поле context. Текущая версия исправлена: она обнаруживает активный runner и напрямую вызывает его endpoint /tokenize с add_special=true и parse_special=true для четырёх откалиброванных fixtures с явным System. Отдельный diagnose_llama_runner_343_parity.py расширяет прямое сравнение на все 343 случая. Обе исправленные диагностики не используют устаревшее поле context и не меняют num_ctx.

### 15. Исторический статус кроссплатформенных тестов и строгий preflight

Историческая контрольная точка CI: workflow Node.js 22 завершился на ubuntu-latest и windows-latest для commit 6cd759144e17d82fa578005cfe4d0a41fc0019dd (run 270). На тот момент Python differential diagnostics и локальные сравнения с Ollama ещё ожидали запуска. Более поздние результаты приведены ниже.

Перед generation requests Ollama token-ID probe выполняет строгую предварительную проверку: требует Ollama 0.32.6 и точный SHA-256 шаблона модели, зафиксированный во время калибровки. При несовпадении скрипт отказывается от сравнения, чтобы изменение шаблона или runtime не было ошибочно принято за регрессию токенизатора.

### 16. Контролируемые prompt-count regression fixtures

Добавлены четыре prompt-ID encoder fixtures с точными строками сообщений из калибровки пользователя на Windows. Ожидаемые полные подсчёты включают конечный LF и равны ранее измеренным live-значениям Ollama: 29, 25, 204 и 113. Fixtures входят в кроссплатформенный Node test suite. Live Windows probe был завершён позднее; итог указан в разделах о runtime parity.

Workflow репозитория также выполняет проверку синтаксиса Python 3.11 для двух tokenizer diagnostic scripts на Ubuntu и Windows до Node.js test suite. Это проверяет целостность исходников диагностик без установки Mistral Common и без обращения к Ollama.

### 17. Точный путь исполнения Tekken regex в llama.cpp b10242

Проверка закреплённой ревизии b10242 уточнила важный момент. Ветка LLAMA_VOCAB_PRE_TYPE_TEKKEN в src/llama-vocab.cpp устанавливает compatibility regex TEKKEN_LLAMA_CPP_PATTERN. Это выражение не обрабатывается отдельным вручную написанным Tekken splitter в src/unicode.cpp.

Универсальный диспетчер unicode_regex_split_custom() содержит специальные реализации для нескольких точных pattern (включая GPT-2, Llama 3, Qwen2/Qwen3.5, Kimi K2 и другие), но отдельной ветки Tekken там нет. Поэтому Tekken expression передаётся в unicode_regex_split().

Для regex с Unicode property classes закреплённая реализация:
1. декодирует вход в Unicode code points;
2. создаёт строку с одним байтом на code point, оставляя ASCII без изменений;
3. отображает не-ASCII whitespace в vertical tab (0x0B), а Unicode-категории — в marker bytes (Letter 0xD2, Number 0xD1, Mark 0xD4; для остальных категорий используются собственные маркеры или fallback);
4. переписывает каждое свойство \p{...} в regex в соответствующий marker и нужный ASCII-диапазон (например, \p{L} превращается в класс с маркером Letter и A-Za-z);
5. применяет преобразованное выражение через C++ std::regex с синтаксисом ECMAScript.

Следовательно, JavaScript regex, применённый напрямую к исходной Unicode-строке, не является точной копией закреплённого поведения, даже если использует Unicode property escapes. Диагностика diagnose_pretokenizer_collapsed.py имитирует свёртывание категорий и переписывание свойств перед запуском преобразованного pattern в JavaScript. Она сравнивает закреплённый pattern и экспериментальный вариант combining-mark lookahead с Mistral Common.

Отдельная ручная реализация разбиения по регистру unicode_split_flint_words() в текущем master относится к Flint pre-tokenizer, а не Tekken. Её нельзя использовать как Tekken implementation. Более новый regex DSL из current master также нельзя смешивать с закреплённым b10242 compatibility path.

Ограничения: диагностика использует Unicode property tables и ECMAScript regex engine JavaScript как приближение к C++ Unicode table и std::regex закреплённой версии. Точное совпадение требует дифференциального результата и, в конечном счёте, сравнения с реальным pinned C++ runtime или live Ollama token IDs. Production tokenizer, модель и num_ctx не менялись.

Источники:
- llama.cpp b10242/src/llama-vocab.cpp — выбор Tekken regex: https://github.com/ggml-org/llama.cpp/blob/b10242/src/llama-vocab.cpp
- llama.cpp b10242/src/unicode.cpp — unicode_regex_split_custom, свёртывание категорий, переписывание regex и fallback на std::regex: https://github.com/ggml-org/llama.cpp/blob/b10242/src/unicode.cpp
- llama.cpp current master/src/unicode.cpp — unicode_split_flint_words() относится к Flint: https://github.com/ggml-org/llama.cpp/blob/master/src/unicode.cpp

### 18. Нативное сворачивание категорий по закреплённым Unicode-таблицам

Нативная диагностика была усилена, чтобы не использовать Unicode property database JavaScript для определения категорий. Лаборатория содержит сгенерированные таблицы Unicode из llama.cpp b10242 (src/unicode-data.h и src/unicode-data.cpp) под явно закреплёнными именами. C++ harness декодирует исходный UTF-8, применяет те же category flags и набор whitespace, сворачивает каждый code point в соответствующий однобайтовый marker, а затем выполняет платформенную ветку std::regex из закреплённого исходника (MSVC ECMAScript; non-MSVC optimize|nosubs).

Это убирает приближение классификации Unicode через JS из нативного пути. Python-скрипт передаёт исходные UTF-8 bytes в hex и преобразованный regex; Unicode collapse выполняет C++. JS используется только для преобразования известных Unicode property escapes закреплённого regex в marker-byte expression. Для установления поведения MSVC на полном корпусе 343 случаев нативную диагностику нужно запускать на Windows-компьютере пользователя; одна лишь компиляция в CI не доказывает token-ID parity.

Закреплённые upstream inputs:
- https://github.com/ggml-org/llama.cpp/blob/b10242/src/unicode-data.h
- https://github.com/ggml-org/llama.cpp/blob/b10242/src/unicode-data.cpp

### 19. Нативный дифференциальный результат на двух семействах компиляторов

Полная нативная диагностика на 343 случаях была выполнена в GitHub Actions с закреплёнными Unicode-таблицами и нативными компиляторами:
- Ubuntu runner: clang++, std::regex_constants::optimize | nosubs — 308/343 точных совпадения, 35 различий.
- Windows runner: MSVC cl, std::regex_constants::ECMAScript — 308/343 точных совпадения, 35 различий.

Обе платформы дали одинаковое количество точных совпадений. Первые различия включали арабские и деванагарские последовательности с combining marks, затем примеры со смешанными письменностями и границами регистра. Это подтверждает, что результат 308/343 не вызван прежним приближением JavaScript Unicode categories: нативный harness использует закреплённые сгенерированные таблицы и реальный std::regex.

Отдельный исходный Tekken tokenizer pattern по-прежнему даёт 343/343 против Mistral Common 1.12.0. Это разные определения pre-tokenizer, их нужно маркировать отдельно. Результат 308/343 нельзя называть провалом реализации или исправлять закреплённое выражение ради искусственного 343/343. Главный runtime-эталон для модели — локальная диагностика пользователя против Ollama; совпадение с исходниками llama.cpp и совпадение с Mistral Common — разные утверждения.

### 20. Корректный runtime-эталон token ID Ollama

Ранняя diagnose_ollama_token_id_parity.py сравнивала лабораторные prompt IDs с context[:prompt_eval_count] из /api/generate. Метод был некорректным и заменён.

В Ollama 0.32.6 маршрут /api/generate формирует устаревший response context вызовом r.Tokenize(prompt + generated response). Метод runner Tokenize обращается к внутреннему llama-server /tokenize с add_special=false. Следовательно, context содержит новую токенизацию объединённых prompt и сгенерированного текста, а не точную последовательность, которую модель получила на вход. Обрезка до prompt_eval_count не восстанавливает исходный prompt token sequence и также не добавляет автоматический BOS.

Исправленная диагностика обнаруживает активный локальный Ollama runner на Windows, извлекает --port и напрямую вызывает endpoint /tokenize. Она передаёт явный System/User prompt, отрендеренный закреплённым шаблоном Ministral, включая конечный LF, и запрашивает add_special=true, parse_special=true. Результат лабораторного encoder сравнивается с полученными ID. Сохраняются строгие preflight-проверки версии Ollama 0.32.6 и SHA-256 шаблона. Generation не вызывается, num_ctx не меняется.

Это более надёжный runtime-эталон, потому что используется тот же загруженный llama.cpp runner и словарь модели. Endpoint runner локальный и не является публичным API Ollama; порт определяется из командной строки процесса Windows. При неоднозначном обнаружении скрипт безопасно прекращает работу и принимает явный --runner-port.

### 21. Полное сравнение корпуса с работающим runner

Добавлен diagnose_llama_runner_343_parity.py. Он повторно использует нативный compatibility-regex pipeline и отправляет все 343 диагностических текста в endpoint /tokenize активного Ollama llama.cpp runner. Запросы используют add_special=false и parse_special=true, что соответствует собственному вызову Ollama v0.32.6 Tokenize(content). Возвращённые ID сравниваются с лабораторными ID, построенными с использованием Unicode collapse b10242, нативного platform std::regex и откалиброванных Tekken BPE tables.

Пользователь выполнил diagnose_llama_runner_343_parity.py --runner-port 62345 против активного Windows runner модели ministral-3:3b, Ollama 0.32.6. Итог: 343 случая, 343 точных совпадения token ID, 0 различий. Четыре prompt fixtures с явным System также совпали точно: 29, 25, 204 и 113. Порт динамический и должен обнаруживаться заново при следующем запуске.

Скрипт требует загруженную в Ollama модель, активный локальный runner, запрос PowerShell к процессу Windows (или явный --runner-port) и C++17 compiler. Используется ограниченный пул workers; generation не вызывается, num_ctx не меняется. Результат закрывает parity gate лабораторного token ID для данного корпуса/runtime, но не доказывает production prompt-count parity или универсальное совпадение.

### 22. Сверка нативного Tekken splitter с llama.cpp b10242

Построчная проверка tekken-std-regex-harness.cpp и diagnose_pretokenizer_cpp_std_regex.py относительно src/unicode.cpp и src/llama-vocab.cpp подтвердила, что harness моделирует соответствующий single-regex Tekken path:
- llama-vocab.cpp задаёт Tekken одно compatibility regex и параметры clean_spaces=false, ignore_merges=true, add_bos=true;
- unicode_regex_split() начинает с одного offset на всю последовательность code points; выражение Tekken содержит \p{L}, \p{N} и \s, поэтому исходник строит однобайтовую строку, отображает не-ASCII whitespace в VT, Letter в 0xD2, Number в 0xD1, остальные категории в 0xD0;
- исходник переписывает классы Letter/Number в соответствующие marker и ASCII ranges; диагностика выполняет ту же трансформацию для свойств, присутствующих в закреплённом Tekken expression;
- unicode_regex_split_stl() применяет платформенные flags std::regex, перебирает совпадения в каждом offset и выдаёт пропуски и длины совпадений. C++ harness повторяет это для одного начального offset; длина collapsed bytes равна числу Unicode code points, поэтому длины восстанавливают границы исходных code points;
- лаборатория отображает эти границы на исходные UTF-8 fragments и применяет откалиброванный Tekken BPE. Runtime 343-case diagnostic сравнивает ID напрямую с активным runner и не предполагает, что оригинальный regex Mistral Common является compatibility reference llama.cpp.

Аудит подтверждает изолированный порт соответствующего b10242 splitting path для закреплённого Tekken expression, но не утверждает, что harness связывается с полной бинарной сборкой llama.cpp. Решающее подтверждение runtime — прямое сравнение с активным runner.

### 23. Итог live runner — parity gate Stage 2 пройден

22.12.2026 пользователь выполнил обе runtime-диагностики против активного Windows Ollama runner для ministral-3:3b (Ollama 0.32.6).

Контролируемая prompt-диагностика diagnose_ollama_token_id_parity.py --runner-port 62345 прошла все четыре fixtures с точными массивами token ID: 29, 25, 204 и 113. Использовался POST /tokenize с add_special=true и parse_special=true. Preflight подтвердил SHA-256 шаблона 24c6226aca35b16350187fb9125e7cb4e746795c78edd3cb1de45654c7e77181.

Полный корпус diagnose_llama_runner_343_parity.py --runner-port 62345:
- cases: 343;
- exact_token_id_matches: 343;
- mismatches: 0;
- endpoint runner: http://127.0.0.1:62345/tokenize;
- native compiler: cl.

Health endpoint runner вернул status=ok. Harness собран MSVC cl 19.52.37032 из Visual Studio 2026 Developer Command Prompt. Загруженная модель — ministral-3:3b; активная команда сервера сохраняла -c 4096. Generation не использовался, num_ctx не менялся.

Проверенные assets:
- tekken.json SHA-256: 600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843;
- merge table SHA-256: 7663c1c25db059ed473ab21d85ba53f3df50c48747296737990f0cfabe58ae30.

Интерпретация: точное совпадение подтверждено для конкретного корпуса из 343 случаев и четырёх fixtures при данной конфигурации Ollama 0.32.6 / Ministral 3. Это не универсальная гарантия для произвольного текста, всех версий runtime, fallback system prompt, инструментов, изображений, многоходовых историй, полного chat-template parity или интеграции через приложение Kapuna_Core.

Production tokenizer не менялся. Реальная LLM activation остаётся отложенной. Runtime context оставался 4096. Порт 62345 был динамическим и не является постоянной настройкой.

### 24. Последующая проверка production prompt counter

Свежий запуск пользователя diagnose_prompt_parity.py против реального Ollama /api/chat вернул следующие authoritative prompt_eval_count для ministral-3:3b на Ollama 0.32.6:

| Сценарий | Mistral Common | Karina JS | Ollama |
|---|---:|---:|---:|
| Короткий явный System + основной User | 28 | 29 | 29 |
| Короткий явный System + альтернативный User | 24 | 25 | 25 |
| Длинный System + User | 203 | 206 | 204 |
| Явный System + многострочный User | 112 | 120 | 113 |
| Только User (model fallback) | 13 | fail-closed | 563 |

Production counter точен на двух коротких контрольных сценариях, но отличается на +2 для длинного System и +7 для многострочного User. Разбивка сырых JS/Mistral Common counts указывает на длинный System и многострочный User как направления дальнейшей диагностики. Она не доказывает конкретную ошибку пробелов или переводов строк.

Сценарий fallback намеренно отклоняется production JS, поскольку явного System message нет и точный model-level fallback пока не представлен. Значение Ollama 563 подтверждает, что это принципиально другой prompt path.

**Разделение доказательств:** лабораторное совпадение 343/343 token ID с активным Ollama runner остаётся действительным для его корпуса. Оно не сертифицирует production prompt counter или все ветки chat-template.

Следующий рубеж: получить точный rendered prompt каждого fixture через закреплённый Go template Ollama; сравнить байты и полные token-ID arrays с endpoint /tokenize активного runner. Production tokenizer/count code не менять, пока не найден первый отличающийся byte/token. Ветка с явным System заканчивается LF; fallback без System — нет. Нельзя распространять whitespace-поведение одной ветки на другую.


### 25. Текущая контрольная точка документации и CI — 23.12.2026

Документационная контрольная точка `f5d3fc2f6bc2ab664c3d59814f8f4299a4209fe5` прошла GitHub Actions [Tests #491](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51258238886): **664/664 на Windows и 664/664 на Ubuntu**, ошибок и пропусков нет. Исходная диагностика Tekken/Mistral Common на 343 сценариях прошла 343/343 на обеих CI-платформах. Это сравнение с эталоном CI отличается от пользовательского прямого теста 343/343 против активного Ollama runner. Результаты анализа исходников и лабораторная token-ID parity подтверждены для закреплённых версий и проверенного корпуса; production prompt counter по-прежнему имеет отдельные расхождения +2/+7, описанные в разделе 24.
