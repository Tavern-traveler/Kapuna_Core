# Stage 2 — MemoryStore Integrity and Compatibility
# Этап 2 — целостность и совместимость MemoryStore

[🇬🇧 English](#english) | [🇷🇺 Русский](#русский)

## English

This document records the implementation direction and engineering checks for the memory-store stage. It intentionally excludes private user memory contents and machine-specific data.

### Implemented design

1. `verifyIntegrity()` replays the modern history as a sequence of state transitions for entries and relations.
2. It validates `before` state, duplicate creation, deletion of missing relations, relation endpoints at creation time, and cascading relation deletion.
3. It checks the hash chain, event sequence, unique event IDs, and consistency between replayed and current state.
4. The current storage format is v4.
5. `legacyHistory` preserves older events without inventing missing transitions.
6. `baseline` records pre-existing entries and relations not represented in modern history and has a SHA-256 checksum.
7. Reading v3 data does not rewrite it; migration to v4 occurs on a later actual write.
8. Mixed legacy/current histories are rejected rather than silently merged.
9. `getLegacyHistory()` exposes preserved legacy history; integrity verification reports legacy/baseline warnings separately.

### Concurrent writer protection

Two MemoryStore instances can load the same revision. Without coordination, a later write could silently overwrite an earlier one. The implementation uses:
- an exclusive lock file created with exclusive file creation;
- a SHA-256 revision comparison while holding the lock;
- `MEMORY_CONFLICT` for stale writers;
- ownership tokens so a process removes only its own lock;
- fail-closed behaviour for unknown or stale locks.

A multi-process integration test checks that one writer succeeds and a stale writer receives a conflict, then reopens the resulting store and verifies integrity. Automatic merging is not implemented. A stale instance must be replaced with a fresh one before a deliberate retry. A lock left after a crash requires manual inspection.

### Limitations and remaining work

- Windows-specific replacement, locking, and durability behaviour must be tested on the target platform.
- Recovery and migration of real user data require a separate documented procedure and backup.
- Backups and temporary files must never be selected automatically.
- Historical events must never be fabricated.
- A hash chain detects certain changes but is not a digital signature against an attacker able to rewrite the complete store.

### Verification history

Test counts in older entries referred to their own checkpoints and are not current totals. The later CI checkpoint at commit `cb33f9d` passed 520/520 tests on both Ubuntu and Windows. Subsequent documentation changes require a fresh CI run before merge.

## Stage 2 current implementation checkpoint

- Stage 1 was closed on 2026-12-22. Its code/test commit `48cec0783b1769e3581d14b4b9b8a80135c44cd1` passed GitHub Actions #438 with 660/660 tests on Windows and Ubuntu.
- MemoryStore persistence now flushes the completed temporary snapshot with `FileHandle.sync()` before renaming it over the primary file. The temporary handle is closed before rename.
- This improves the durability boundary for file contents, but does not sync the containing directory after rename and must not be described as a complete power-loss guarantee.
- Deterministic tests cover sync-before-close-before-rename ordering and a sync failure that preserves the previous snapshot, cleans temporary/lock files, and allows a later write.
- Windows-specific validation on the user's target volume is still required. Do not simulate physical power loss or risk real runtime memory during calibration.
- The backup/migration/restore procedure remains open. No automatic backup creator or automatic backup selection has been implemented.

## Stage 2 update after MemoryStore snapshot flush

- Current main code/test commit: `2a467d153438abd1e57c24bb381c592cce99b542`.
- GitHub Actions [Tests #440](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51133922443) completed successfully: **662/662 on Windows and 662/662 on Ubuntu**, 0 failures, 0 skipped.
- MemoryStore now calls `FileHandle.sync()` on the completed temporary snapshot before rename. This flushes file contents but does not sync the containing directory after replacement; do not describe it as a complete power-loss guarantee.
- WorkingMemoryStore still writes its temporary data file with `fs.writeFile()` and renames it without a separate data-file sync. Its lock metadata is synced. Decide whether to apply the same file-content flush contract after reviewing its lifecycle and short-lived data requirements.
- `memory/README.md` previously described `store.json.backup` as application-created. No automatic backup creator exists in the source; the documentation is being corrected to describe manual backups only.
- Remaining Stage 2 work: target-volume Windows validation, backup/restore/migration procedure, and the explicit hash-chain-not-signature security note in user-facing memory documentation.

## 2026-12-23 — latest full-suite verification

The documentation checkpoint `f5d3fc2f6bc2ab664c3d59814f8f4299a4209fe5` passed GitHub Actions [Tests #491](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51258238886): **664/664 on Windows and 664/664 on Ubuntu**, with zero failures and skipped tests. The original Tekken/Mistral Common 343-case token-ID diagnostic passed 343/343 on both platforms. This full-suite result does not replace the pending target-volume Windows durability check or establish power-loss durability.

## Русский

Документ описывает направление реализации и инженерные проверки этапа хранилища памяти. Содержимое личной памяти пользователей и данные конкретных компьютеров намеренно не публикуются.

### Реализованная конструкция

1. `verifyIntegrity()` воспроизводит современную историю как последовательность переходов состояния записей и связей.
2. Проверяются состояние `before`, повторное создание, удаление отсутствующих связей, наличие концов связи в момент создания и каскадное удаление отношений.
3. Проверяются hash-chain, последовательность событий, уникальность ID и соответствие воспроизведённого состояния текущему.
4. Текущий формат хранилища — v4.
5. `legacyHistory` сохраняет старые события, не выдумывая отсутствующие переходы.
6. `baseline` фиксирует исходные записи и связи, не представленные в современной истории, и имеет SHA-256 контрольную сумму.
7. Чтение данных v3 не переписывает файл; переход на v4 выполняется при следующей реальной записи.
8. Смешанная старая и современная история отклоняется вместо молчаливого объединения.
9. `getLegacyHistory()` предоставляет доступ к сохранённой старой истории; проверка целостности отдельно сообщает предупреждения о legacy/baseline.

### Защита от параллельной записи

Два экземпляра MemoryStore могут загрузить одну и ту же ревизию. Без координации более поздняя запись могла бы молча затереть результат предыдущей. Реализация использует:
- эксклюзивный lock-файл, создаваемый с запретом повторного открытия;
- сравнение SHA-256 ревизии под блокировкой;
- ошибку `MEMORY_CONFLICT` для устаревших экземпляров;
- токены владения, чтобы процесс удалял только собственную блокировку;
- безопасный отказ при неизвестной или устаревшей блокировке.

Межпроцессный интеграционный тест проверяет, что одна запись проходит, а устаревший писатель получает конфликт; затем хранилище открывается повторно и проверяется его целостность. Автоматического слияния нет. Перед осознанным повтором устаревший экземпляр нужно заменить новым. Блокировка, оставшаяся после сбоя, требует ручной проверки.

### Ограничения и оставшаяся работа

- Поведение замены файлов, блокировок и надёжности записи на Windows необходимо проверять на целевой платформе.
- Восстановление и миграция реальных пользовательских данных требуют отдельной документированной процедуры и резервной копии.
- Резервные и временные файлы нельзя выбирать автоматически.
- Исторические события нельзя создавать задним числом.
- Hash-chain обнаруживает некоторые изменения, но не является цифровой подписью против злоумышленника, способного переписать всё хранилище.

### История проверок

Число тестов в старых записях относится к соответствующим контрольным точкам и не является текущим итогом. Более поздняя контрольная точка CI на коммите `cb33f9d` прошла с результатом 520/520 на Ubuntu и Windows. После последующих изменений документации перед слиянием требуется новый запуск CI.

## Русская версия дополнительных обновлений Stage 2

### Текущая контрольная точка реализации Stage 2

- Stage 1 был закрыт 22.12.2026. Его commit кода/тестов 48cec0783b1769e3581d14b4b9b8a80135c44cd1 прошёл GitHub Actions #438 с результатом 660/660 на Windows и Ubuntu.
- Теперь MemoryStore синхронизирует готовый временный снимок через FileHandle.sync() до его переименования поверх основного файла. Временный handle закрывается до rename.
- Это повышает надёжность записи содержимого файла, но не синхронизирует родительский каталог после rename. Нельзя описывать это как полную гарантию сохранности при отключении питания.
- Детерминированные тесты проверяют порядок sync → close → rename и ошибку sync: прежний снимок сохраняется, временные/lock-файлы очищаются, последующая запись возможна.
- Требуется отдельная Windows-проверка на целевом томе пользователя. Не нужно симулировать физическое отключение питания или рисковать реальными runtime-данными памяти.
- Процедура backup/migration/restore остаётся открытой. Автоматическое создание резервной копии и автоматический выбор backup не реализованы.

### Обновление после синхронизации снимка MemoryStore

- Текущий на тот момент commit кода/тестов main: 2a467d153438abd1e57c24bb381c592cce99b542.
- GitHub Actions [Tests #440](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51133922443) завершился успешно: 662/662 на Windows и 662/662 на Ubuntu, 0 ошибок, 0 пропусков.
- MemoryStore вызывает FileHandle.sync() для готового временного снимка до rename. Это сбрасывает содержимое файла, но не синхронизирует родительский каталог после замены; это не полная гарантия при отключении питания.
- WorkingMemoryStore по-прежнему записывает временный файл данных через fs.writeFile() и переименовывает его без отдельного sync самого файла данных. Метаданные блокировки синхронизируются. Решение о распространении такого же контракта flush на временные данные нужно принимать после проверки жизненного цикла и требований к краткосрочным данным.
- Ранее memory/README.md описывал store.json.backup как файл, создаваемый приложением. В исходном коде нет автоматического создателя резервной копии; документация исправляется так, чтобы описывать только ручное создание.
- Оставшаяся работа Stage 2: Windows-проверка на целевом томе, процедура резервного копирования/восстановления/миграции и явное предупреждение в пользовательской документации, что hash-chain не является цифровой подписью.


### Последняя полная проверка набора тестов — 23.12.2026

Документационная контрольная точка `f5d3fc2f6bc2ab664c3d59814f8f4299a4209fe5` прошла GitHub Actions [Tests #491](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51258238886): **664/664 на Windows и 664/664 на Ubuntu**, ошибок и пропусков нет. Исходная диагностика Tekken/Mistral Common на 343 сценариях прошла 343/343 на обеих платформах. Этот результат полного набора тестов не заменяет ожидающую Windows-проверку целевого тома и не доказывает устойчивость при потере питания.
