# План развития Karina Core

Контрольная точка: 2026-12-20.

## Принципы

- `Kapuna_Core` остаётся независимым проектом; данные `Mukku_Core` не смешиваются с ним.
- Доноры используются для архитектурных идей, а не для слепого копирования.
- Исходные ZIP, память, журналы и пользовательские данные не переписываются без отдельного согласования и проверяемой резервной копии.
- LLM подключается только после подготовки и проверки не-LLM фундамента.
- Тесты подтверждают проверенные сценарии, но число тестов не является процентом покрытия.
- Реальные провайдеры, API-ключи и внешние вызовы не добавляются автоматически.

## Этап 0. Инвентаризация и исходный аудит — выполнен

- Проверены `Kapuna_Core(3).zip` и `AI_Donors.zip`.
- Среда: Node.js 22.16.0, npm 10.9.2.
- Исходный набор Kapuna: 408/408 тестов.
- Проверены структура, конфигурация, реестры, разрешения, память, журналы и четыре донора.
- Основной GitHub-репозиторий доступен; ключевые исходники совпадают с архивом.
- Созданы ветки `backup/pre-work-2026-12-20` и `work/llm-readiness-2026-12-20`; обе пока указывают на исходный commit `main`. Рабочие изменения в GitHub ещё не опубликованы; `main` не изменялась.
- `Kapuna_Core_Dublicate_for_GTP` повторно проверен: репозиторий всё ещё пуст (`size: 0`); исследовательские отчёты и исходники туда не загружены. Не считать его резервной копией до фактической загрузки и проверки.

## Этап 1. Идентичность и безопасность базового ядра — частично выполнен

Выполнено:
- CLI prompt берёт имя из `assistant.json`.
- Внутренние структуры ActionRegistry и PermissionManager закрыты приватными полями.
- ActionRegistry проверяет схему входа и обязательные разрешения.
- Application имеет тесты жизненного цикла.
- Audit logger PermissionManager закреплён как синхронный; ошибки аудита блокируют изменение разрешений.

Осталось:
- CLI-команды передают `actor: 'user'` из доверенного кода; ActionRegistry валидирует контекст и отклоняет неизвестные поля.
- Для будущего LLM-оркестратора обязательно назначать actor из доверенного кода, не копируя его из аргументов модели.
- Проверить дополнительные точки входа при их появлении.
- Завершить проверку жизненного цикла логгеров и аварийного завершения на Windows.

## Этап 2. Память и совместимость форматов — в основном выполнен, Windows-проверки остаются

- MemoryStore v4 разделяет современную hash-chain history, legacyHistory и baseline.
- Проверены операции записей и связей, воспроизведение истории, миграция v3 и сохранение при ошибках.
- Три пользовательских файла проверены на отдельных копиях:
  - `store.json`: валиден, 20 записей, 20 legacy-событий;
  - `store.json.backup`: валиден, 20 записей, 22 современных события;
  - `store.json.temp`: отклонён из-за неверного хеша события 23.
- Исходные файлы не изменены; backup не выбирался автоматически.
- Полный набор после проверки специальных имён провайдеров: 446/446; после межпроцессной защиты памяти: 447/447; после проверки tool proposals, CLI approval bridge и actor-context hardening: 470/470; после безопасной text-only conversation session: 481/481; после Kuni/Mara lexical recall и trusted tool request orchestration: 520/520.

Осталось:
- Workflow GitHub Actions подготовлен для Node.js 22 на Ubuntu и Windows; требуется подтвердить успешный Windows run после публикации рабочей ветки.
- Добавлена межпроцессная эксклюзивная блокировка и проверка ревизии файла перед записью. Устаревший экземпляр получает `MEMORY_CONFLICT`, вместо того чтобы молча перезаписать новые данные.
- Добавлен интеграционный тест с двумя отдельными Node.js процессами: один сохраняет запись, второй получает конфликт; целостность итогового файла проверяется после перезапуска.
- Автоматического слияния параллельных изменений нет; после конфликта нужен новый экземпляр MemoryStore и осознанный повтор операции.
- Согласовать отдельный план миграции реальных пользовательских данных.
- Не выбирать backup/temp автоматически и не создавать исторические события задним числом.

## Этап 3. Контекст знаний и поиск — текущая основа проверена

- KnowledgeEngine разделяет подтверждённые, неподтверждённые и отклонённые сведения.
- KnowledgeContextBuilder проверяет структуру записей и связей, сохраняет источники, показывает противоречия и ограничивает размер результата.
- Подтверждённые знания имеют приоритет; противоречия и неподтверждённые сведения не маскируются под подтверждённые.
- Из OpenSelf изучены provenance, trust/sensitivity, temporal validity и explainable context compiler.

Осталось:
- Отдельно оценить минимальные поля provenance/trust/temporal lifecycle для будущего развития MemoryStore.
- Не менять схему памяти без миграционного плана и тестов обратной совместимости.
- Не подключать embeddings до отдельного решения.

## Этап 4. Действия, разрешения и аудит — частично выполнен

- ActionRegistry хранит действия и сервисы приватно.
- Проверяет входные схемы и permission gates.
- PermissionManager хранит разрешения приватно.
- Ошибки синхронного аудита блокируют выдачу/отзыв разрешения.
- LLMClient не имеет прямого доступа к памяти, действиям или менеджеру разрешений.
- `LLMToolProposalValidator` проверяет предложения модели по allowlist запроса и схемам ActionRegistry.
- `LLMToolApprovalGate` хранит короткоживущие предложения, требует явное подтверждение, пишет audit до исполнения, назначает actor внутри доверенного кода и повторно проверяет разрешение при вызове ActionRegistry.

Осталось:
- Первичный аудит actor context выполнен; host должен сохранять ActionRegistry и approval callback за доверенной границей. Строковый actor не является криптографической аутентификацией.
- CLI approval bridge реализован: `предложения`, `подтвердить ID`, `отклонить ID`. GUI-подтверждение и отдельный интерактивный диалог остаются будущим этапом.
- Для рискованных действий предусмотреть явное подтверждение.
- Добавлены негативные тесты на подмену `assistant`/`system` actor и model-supplied actor arguments; дальнейшие тесты обхода разрешений добавлять по мере появления новых host entry points.

## Этап 5. Планирование задач и исполнение — отложен

- Multi-task planner не реализуется в рамках первого LLM Ready.
- В будущем: разделять независимые задачи и последовательности с зависимостями; проверять результаты и противоречия; использовать dry-run, отмену, тайм-ауты, лимиты и аудит.
- Идеи Chandra/Svoi сохранены в `research/donors/Reusable_Architecture_Ideas.md`.

## Этап 6. LLM-контракты без подключения провайдера — выполнен v1; первый mock-диалог проверен

Реализовано:
- Provider-independent LLM boundary.
- Приватный реестр адаптеров и capabilities.
- Строгая проверка запросов и ответов.
- Mock provider.
- Явный выбор разрешённого и зарегистрированного провайдера.
- Timeout, cancellation и нормализованные ошибки.
- Tool calls возвращаются только как предложения; клиент их не исполняет.
- LLM выключена в конфигурации по умолчанию.
- `LLMConversationSession` реализует ограниченный текстовый диалог: доверенная системная инструкция, ограниченная оперативная история, защита от параллельных отправок, отсутствие tool declarations, отказ от tool-call ответов, отсутствие записи неуспешных запросов.
- CLI-команда `диалог <сообщение>` направляет текст только в безопасную сессию; `диалог очистить` очищает её оперативную историю. При штатном `enabled: false` команда сообщает, что LLM отключена.
- Интеграционные тесты успешно провели первый диалог через mock provider и проверили CLI-путь; это не реальная LLM-интеграция.
- API-ключи и реальные сетевые вызовы отсутствуют.
- Полный набор после межпроцессной защиты памяти: 447/447; после проверки tool proposals, CLI approval bridge и actor-context hardening: 470/470; после безопасной text-only conversation session: 481/481; после Kuni/Mara lexical recall и trusted tool request orchestration: 520/520.

Документы:
- `LLM_PROVIDER_GUIDE.md`
- `LLM_READINESS_REPORT.md`
- `research/donors/Donor_Comparison.md`
- `research/donors/Reusable_Architecture_Ideas.md`

Дополнительная проверка конфигурации (2026-12-20): специальные имена `__proto__`, `prototype` и `constructor` запрещены для provider ID; добавлены негативные тесты.

## Этап 7. Подключение реального LLM-провайдера — отложен

Первый безопасный сценарий с mock provider уже реализован и проверен. Реальный провайдер подключать только после:
- реализации доверенного host authentication/authorization boundary;
- разработки GUI-подтверждения и удобного диалога для рискованных действий;
- проверки Windows-поведения памяти;
- отдельного решения о конкретных провайдерах и источнике секретов.

Mock-сценарий текстового диалога уже проверен. Следующий реальный провайдер подключается только отдельным решением; ни один внешний сервис или API-ключ не добавляется автоматически.

## Этап 8. Мультимодальность и внешние интеграции — отложен

Vision, hearing, speech, video, web tools, proxy, Telegram, мониторинг и сетевые серверы рассматриваются как отдельные адаптеры с самостоятельной моделью угроз, аутентификацией и тестами.


## Kuni/Mara research adaptation

The Kuni/Mara research archive is preserved under `research/donors/Kuni/original/`. Its supplied archive contains no project-wide license file, so no donor source is copied. The independently implemented lexical `MemoryRecallEngine` is read-only and excludes rejected memories. Short-term `WorkingMemoryStore` is now implemented as a separate expiring, audited layer. Embedding retrieval and consolidation remain planned; consolidation must be proposal-only with owner approval and rollback. See `research/donors/Kuni/Kuni_Architecture_Audit.md` and `Kuni_Adaptation_Plan.md`.


## Trusted tool request path

The initial tool-capable request path now binds the exact immutable read-only ActionRegistry allowlist to the outbound LLM request and reuses that same declaration list for proposal validation. The CLI can request read-only tools, list proposals, and require explicit one-time human confirmation. Write/delete actions are not advertised to the model.


## Kuni/Mara memory-layer adaptation

The independently implemented `WorkingMemoryStore` now separates short-term tasks/promises/reminders from long-term MemoryStore. Items expire deterministically (default 3 days), are retained for audit after expiry/completion/cancellation, and are protected by a hash-chained event log and file revision lock. Model writes are forbidden; only the read-only list action is exposed in the LLM tool allowlist. Automatic memory consolidation and embeddings remain deferred.
