
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const MemoryStore = require('../src/memory/memory-store');

const METADATA = {
    actor: 'system',
    source: 'memory-persistence-lifecycle-test',
    reason: 'Проверка сохранения и повторной загрузки'
};

async function createDirectory(t) {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'karina-persist-')
    );

    t.after(() => fs.rm(directory, { recursive: true, force: true }));

    return directory;
}

function isTemporaryFile(file, filePath) {
    return file.startsWith(`${filePath}.`) && file.endsWith('.tmp');
}

async function captureState(store) {
    const entries = await store.list();
    const integrity = await store.verifyIntegrity();

    return {
        entryIds: entries.map(entry => entry.id).sort(),
        statistics: integrity.statistics
    };
}

async function assertPersistenceUnchanged(
    store,
    filePath,
    originalFile,
    originalState
) {
    assert.equal(
        await fs.readFile(filePath, 'utf8'),
        originalFile,
        'Основной файл должен остаться неизменным'
    );

    assert.deepEqual(
        await captureState(store),
        originalState,
        'Внутреннее состояние MemoryStore не должно измениться'
    );
}

async function createInitializedStore(directory) {
    const filePath = path.join(directory, 'store.json');
    const store = new MemoryStore({ filePath });

    await store.initialize();

    return { filePath, store };
}

test(
    'link/unlink и каскадное удаление сохраняют корректную историю после перезапуска',
    async t => {
        const directory = await createDirectory(t);
        const { filePath, store } = await createInitializedStore(directory);

        const a = await store.add(
            { type: 'fact', content: 'A', source: 'test' },
            METADATA
        );

        const b = await store.add(
            { type: 'fact', content: 'B', source: 'test' },
            METADATA
        );

        const c = await store.add(
            { type: 'fact', content: 'C', source: 'test' },
            METADATA
        );

        const ab = await store.link(
            a.id,
            b.id,
            'related',
            'test',
            METADATA
        );

        await store.link(a.id, c.id, 'supports', 'test', METADATA);
        await store.unlink(ab.id, METADATA);

        const beforeDelete = await store.verifyIntegrity();

        assert.equal(
            beforeDelete.isValid,
            true,
            beforeDelete.errors.join('\n')
        );

        await store.delete(a.id, METADATA);

        const reopened = new MemoryStore({ filePath });
        await reopened.initialize();

        const integrity = await reopened.verifyIntegrity();

        assert.equal(
            integrity.isValid,
            true,
            integrity.errors.join('\n')
        );

        assert.deepEqual(
            (await reopened.list()).map(entry => entry.id).sort(),
            [b.id, c.id].sort()
        );

        assert.equal(integrity.statistics.relations, 0);
        assert.equal(integrity.statistics.historyEvents, 8);
    }
);

test(
    'реальная замена существующего store.json работает и сохраняется после перезапуска',
    async t => {
        const directory = await createDirectory(t);
        const { filePath, store } = await createInitializedStore(directory);

        await store.add(
            { type: 'fact', content: 'Первая запись', source: 'test' },
            METADATA
        );

        const before = await fs.readFile(filePath, 'utf8');

        await store.add(
            { type: 'note', content: 'Вторая запись', source: 'test' },
            METADATA
        );

        const after = await fs.readFile(filePath, 'utf8');

        assert.notEqual(after, before);

        const reopened = new MemoryStore({ filePath });
        await reopened.initialize();

        const integrity = await reopened.verifyIntegrity();

        assert.equal(integrity.isValid, true, integrity.errors.join('\n'));
        assert.equal(integrity.statistics.entries, 2);
    }
);

test(
    'ошибка создания временного файла не меняет состояние, повторная запись проходит',
    async t => {
        const directory = await createDirectory(t);
        const { filePath, store } = await createInitializedStore(directory);

        const stable = await store.add(
            { type: 'fact', content: 'Стабильная запись', source: 'test' },
            METADATA
        );

        const originalFile = await fs.readFile(filePath, 'utf8');
        const originalState = await captureState(store);
        const originalWriteFile = fs.writeFile;

        let failNextWrite = true;

        t.mock.method(fs, 'writeFile', async (...args) => {
            const [target] = args;

            if (failNextWrite && isTemporaryFile(target, filePath)) {
                failNextWrite = false;

                const error = new Error(
                    'Имитация ошибки создания временного файла'
                );
                error.code = 'EACCES';
                throw error;
            }

            return originalWriteFile(...args);
        });

        await assert.rejects(
            () => store.add(
                { type: 'note', content: 'Не должна сохраниться', source: 'test' },
                METADATA
            ),
            error => error.code === 'EACCES'
        );

        await assertPersistenceUnchanged(
            store,
            filePath,
            originalFile,
            originalState
        );

        assert.deepEqual(await fs.readdir(directory), ['store.json']);

        const recovered = await store.add(
            { type: 'note', content: 'Повторная запись', source: 'test' },
            METADATA
        );

        assert.ok(recovered.id);
        assert.notEqual(recovered.id, stable.id);
    }
);

test(
    'частичная запись временного файла очищается, повторная запись проходит',
    async t => {
        const directory = await createDirectory(t);
        const { filePath, store } = await createInitializedStore(directory);

        await store.add(
            { type: 'fact', content: 'Стабильная запись', source: 'test' },
            METADATA
        );

        const originalFile = await fs.readFile(filePath, 'utf8');
        const originalState = await captureState(store);
        const originalWriteFile = fs.writeFile;

        let failNextWrite = true;

        t.mock.method(fs, 'writeFile', async (...args) => {
            const [target, data, options] = args;

            if (failNextWrite && isTemporaryFile(target, filePath)) {
                failNextWrite = false;

                const partialData = String(data).slice(
                    0,
                    Math.max(1, Math.floor(String(data).length / 2))
                );

                await originalWriteFile(target, partialData, options);

                const error = new Error(
                    'Имитация ошибки после частичной записи'
                );
                error.code = 'EIO';
                throw error;
            }

            return originalWriteFile(...args);
        });

        await assert.rejects(
            () => store.add(
                { type: 'note', content: 'Не должна сохраниться', source: 'test' },
                METADATA
            ),
            error => error.code === 'EIO'
        );

        await assertPersistenceUnchanged(
            store,
            filePath,
            originalFile,
            originalState
        );

        assert.deepEqual(await fs.readdir(directory), ['store.json']);

        const recovered = await store.add(
            { type: 'note', content: 'Повторная запись', source: 'test' },
            METADATA
        );

        assert.ok(recovered.id);
    }
);

test(
    'ошибка rename не меняет файл и внутреннее состояние, повторная запись проходит',
    async t => {
        const directory = await createDirectory(t);
        const { filePath, store } = await createInitializedStore(directory);

        await store.add(
            { type: 'fact', content: 'Стабильная запись', source: 'test' },
            METADATA
        );

        const originalFile = await fs.readFile(filePath, 'utf8');
        const originalState = await captureState(store);

        const originalRename = fs.rename;
        let failNextRename = true;

        t.mock.method(fs, 'rename', async (...args) => {
            if (failNextRename) {
                failNextRename = false;

                const error = new Error('Имитация ошибки rename');
                error.code = 'EIO';
                throw error;
            }

            return originalRename(...args);
        });

        await assert.rejects(
            () => store.add(
                { type: 'note', content: 'Не должна сохраниться', source: 'test' },
                METADATA
            ),
            error => error.code === 'EIO'
        );

        await assertPersistenceUnchanged(
            store,
            filePath,
            originalFile,
            originalState
        );

        assert.deepEqual(await fs.readdir(directory), ['store.json']);

        const recovered = await store.add(
            { type: 'note', content: 'Повторная запись', source: 'test' },
            METADATA
        );

        assert.ok(recovered.id);

        const reopened = new MemoryStore({ filePath });
        await reopened.initialize();

        const integrity = await reopened.verifyIntegrity();

        assert.equal(integrity.isValid, true, integrity.errors.join('\n'));
        assert.equal(integrity.statistics.entries, 2);
    }
);

test(
    'отсутствие временного файла перед rename не повреждает основной файл',
    async t => {
        const directory = await createDirectory(t);
        const { filePath, store } = await createInitializedStore(directory);

        await store.add(
            { type: 'fact', content: 'Стабильная запись', source: 'test' },
            METADATA
        );

        const originalFile = await fs.readFile(filePath, 'utf8');
        const originalState = await captureState(store);

        const originalRename = fs.rename;
        const originalUnlink = fs.unlink;
        let removeNextTemporaryFile = true;

        t.mock.method(fs, 'rename', async (source, destination) => {
            if (
                removeNextTemporaryFile &&
                isTemporaryFile(source, filePath)
            ) {
                removeNextTemporaryFile = false;
                await originalUnlink(source);
            }

            return originalRename(source, destination);
        });

        await assert.rejects(
            () => store.add(
                { type: 'note', content: 'Не должна сохраниться', source: 'test' },
                METADATA
            ),
            error => error.code === 'ENOENT'
        );

        await assertPersistenceUnchanged(
            store,
            filePath,
            originalFile,
            originalState
        );

        assert.deepEqual(await fs.readdir(directory), ['store.json']);

        const recovered = await store.add(
            { type: 'note', content: 'Повторная запись', source: 'test' },
            METADATA
        );

        assert.ok(recovered.id);
    }
);

test(
    'ошибка очистки временного файла не маскирует исходную ошибку rename',
    async t => {
        const directory = await createDirectory(t);
        const { filePath, store } = await createInitializedStore(directory);

        await store.add(
            { type: 'fact', content: 'Стабильная запись', source: 'test' },
            METADATA
        );

        const originalFile = await fs.readFile(filePath, 'utf8');
        const originalState = await captureState(store);

        const originalRename = fs.rename;
        const originalUnlink = fs.unlink;

        let failNextRename = true;
        let failNextCleanup = true;

        t.mock.method(fs, 'rename', async (...args) => {
            if (failNextRename) {
                failNextRename = false;

                const error = new Error('Исходная ошибка rename');
                error.code = 'EIO';
                throw error;
            }

            return originalRename(...args);
        });

        t.mock.method(fs, 'unlink', async target => {
            if (
                failNextCleanup &&
                isTemporaryFile(target, filePath)
            ) {
                failNextCleanup = false;

                const error = new Error('Ошибка очистки временного файла');
                error.code = 'EACCES';
                throw error;
            }

            return originalUnlink(target);
        });

        let caughtError;

        try {
            await store.add(
                { type: 'note', content: 'Не должна сохраниться', source: 'test' },
                METADATA
            );

            assert.fail('Ожидалась ошибка rename');
        } catch (error) {
            caughtError = error;
        }

        assert.equal(caughtError.code, 'EIO');
        assert.equal(caughtError.cleanupError?.code, 'EACCES');

        await assertPersistenceUnchanged(
            store,
            filePath,
            originalFile,
            originalState
        );

        const filesAfterFailure = await fs.readdir(directory);

        const temporaryFiles = filesAfterFailure.filter(
            file => isTemporaryFile(path.join(directory, file), filePath)
        );

        assert.equal(
            temporaryFiles.length,
            1,
            'При ошибке очистки временный файл должен остаться обнаруживаемым'
        );

        const recovered = await store.add(
            { type: 'note', content: 'Повторная запись', source: 'test' },
            METADATA
        );

        assert.ok(recovered.id);

        // Удаляем оставшийся временный файл оригинальным fs.unlink.
        for (const file of temporaryFiles) {
            await originalUnlink(path.join(directory, file));
        }

        const reopened = new MemoryStore({ filePath });
        await reopened.initialize();

        const integrity = await reopened.verifyIntegrity();

        assert.equal(integrity.isValid, true, integrity.errors.join('\n'));
        assert.equal(integrity.statistics.entries, 2);
    }
);

test(
    'аварийное завершение дочернего процесса до rename сохраняет исходную память и допускает безопасное восстановление',
    { timeout: 30000 },
    async t => {
        const directory = await createDirectory(t);
        const { filePath, store } = await createInitializedStore(directory);

        const stable = await store.add(
            { type: 'fact', content: 'Стабильная запись до сбоя', source: 'test' },
            METADATA
        );
        const originalFile = await fs.readFile(filePath, 'utf8');
        const lockPath = `${filePath}.lock`;

        const childScript = `
            'use strict';
            const fs = require('node:fs/promises');
            const MemoryStore = require('./src/memory/memory-store');
            fs.rename = async () => {
                process.exit(86);
            };
            (async () => {
                const childStore = new MemoryStore({ filePath: process.argv[1] });
                await childStore.initialize();
                await childStore.add(
                    { type: 'note', content: 'Запись прервана до rename', source: 'child-crash-test' },
                    { actor: 'system', source: 'child-crash-test', reason: 'Контролируемое аварийное завершение' }
                );
                process.exit(0);
            })().catch(error => {
                console.error(error);
                process.exit(1);
            });
        `;

        const child = spawn(
            process.execPath,
            ['-e', childScript, filePath],
            {
                cwd: path.join(__dirname, '..'),
                stdio: ['ignore', 'ignore', 'pipe']
            }
        );

        let childStderr = '';
        child.stderr.setEncoding('utf8');
        child.stderr.on('data', chunk => {
            childStderr += chunk;
        });

        const exit = await new Promise((resolve, reject) => {
            child.once('error', reject);
            child.once('exit', (code, signal) => resolve({ code, signal }));
        });

        assert.equal(
            exit.code,
            86,
            `Дочерний процесс должен завершиться в точке перед rename. stderr: ${childStderr}`
        );

        assert.equal(
            await fs.readFile(filePath, 'utf8'),
            originalFile,
            'Аварийное завершение до rename не должно менять основной файл.'
        );

        const lockOwner = JSON.parse(await fs.readFile(lockPath, 'utf8'));
        assert.equal(lockOwner.pid, child.pid);
        assert.equal(lockOwner.hostname, os.hostname());

        const files = await fs.readdir(directory);
        const temporaryFiles = files.filter(name =>
            isTemporaryFile(path.join(directory, name), filePath)
        );
        assert.equal(
            temporaryFiles.length,
            1,
            'Прерывание после записи временного файла должно оставить один обнаруживаемый orphan-файл.'
        );

        // Удаляем блокировку только после подтверждённого завершения именно её владельца.
        await fs.unlink(lockPath);
        await fs.unlink(path.join(directory, temporaryFiles[0]));

        const reopened = new MemoryStore({ filePath });
        await reopened.initialize();
        const integrity = await reopened.verifyIntegrity();

        assert.equal(integrity.isValid, true, integrity.errors.join('\\n'));
        assert.deepEqual(
            (await reopened.list()).map(entry => entry.id),
            [stable.id],
            'Незавершённая запись не должна появиться в восстановленном состоянии.'
        );

        const recovered = await reopened.add(
            { type: 'note', content: 'Запись после восстановления', source: 'test' },
            METADATA
        );
        assert.ok(recovered.id);
        assert.equal(await fs.stat(lockPath).then(() => false, error => error.code === 'ENOENT'), true);
        assert.deepEqual(
            (await fs.readdir(directory)).filter(name => name.endsWith('.tmp')),
            [],
            'После успешного восстановления не должно остаться временных файлов.'
        );
    }
);


test(
    'временный снимок синхронизируется и закрывается до атомарной замены основного файла',
    async t => {
        const directory = await createDirectory(t);
        const { filePath, store } = await createInitializedStore(directory);
        const originalOpen = fs.open;
        const originalRename = fs.rename;
        const operations = [];

        t.mock.method(fs, 'open', async (...args) => {
            const [target, flags] = args;
            const handle = await originalOpen(...args);

            if (flags === 'r+' && isTemporaryFile(target, filePath)) {
                return {
                    sync: async () => {
                        operations.push('sync');
                        return handle.sync();
                    },
                    close: async () => {
                        operations.push('close');
                        return handle.close();
                    }
                };
            }

            return handle;
        });

        t.mock.method(fs, 'rename', async (...args) => {
            operations.push('rename');
            return originalRename(...args);
        });

        await store.add(
            { type: 'fact', content: 'Данные перед rename должны быть сброшены', source: 'test' },
            METADATA
        );

        assert.deepEqual(
            operations,
            ['sync', 'close', 'rename'],
            'Содержимое временного файла должно быть синхронизировано, а handle закрыт до rename.'
        );
    }
);

test(
    'ошибка sync временного снимка сохраняет старое хранилище, очищает временные файлы и допускает повтор',
    async t => {
        const directory = await createDirectory(t);
        const { filePath, store } = await createInitializedStore(directory);
        const stable = await store.add(
            { type: 'fact', content: 'Стабильная запись до sync', source: 'test' },
            METADATA
        );
        const originalFile = await fs.readFile(filePath, 'utf8');
        const originalState = await captureState(store);
        const originalOpen = fs.open;
        let failNextSync = true;

        t.mock.method(fs, 'open', async (...args) => {
            const [target, flags] = args;
            const handle = await originalOpen(...args);

            if (flags === 'r+' && isTemporaryFile(target, filePath)) {
                return {
                    sync: async () => {
                        if (failNextSync) {
                            failNextSync = false;
                            const error = new Error('Имитация ошибки sync временного снимка');
                            error.code = 'EIO';
                            throw error;
                        }
                        return handle.sync();
                    },
                    close: (...closeArgs) => handle.close(...closeArgs)
                };
            }

            return handle;
        });

        await assert.rejects(
            () => store.add(
                { type: 'note', content: 'Не должна сохраниться', source: 'test' },
                METADATA
            ),
            error => error.code === 'EIO'
        );

        await assertPersistenceUnchanged(store, filePath, originalFile, originalState);
        assert.deepEqual(await fs.readdir(directory), ['store.json']);

        const recovered = await store.add(
            { type: 'note', content: 'Повтор после sync failure', source: 'test' },
            METADATA
        );

        assert.ok(recovered.id);
        assert.notEqual(recovered.id, stable.id);
        assert.equal((await store.verifyIntegrity()).isValid, true);
        assert.deepEqual(await fs.readdir(directory), ['store.json']);
    }
);
