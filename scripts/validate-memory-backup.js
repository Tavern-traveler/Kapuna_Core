'use strict';

const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { createReadStream } = require('node:fs');

const MemoryStore = require('../src/memory/memory-store');
const WorkingMemoryStore = require('../src/memory/working-memory-store');

function parseArguments(args) {
    const values = new Map();
    for (let index = 0; index < args.length; index += 1) {
        const key = args[index];
        if (key !== '--memory' && key !== '--working-memory') {
            throw new Error(`Неизвестный аргумент: ${key}`);
        }
        if (values.has(key) || !args[index + 1] || args[index + 1].startsWith('--')) {
            throw new Error(`Для ${key} требуется один уникальный путь.`);
        }
        values.set(key, args[index + 1]);
        index += 1;
    }
    if (!values.has('--memory') || !values.has('--working-memory')) {
        throw new Error(
            'Укажите оба файла: --memory <store.json> --working-memory <working-memory.json>.'
        );
    }
    return {
        memory: path.resolve(values.get('--memory')),
        workingMemory: path.resolve(values.get('--working-memory'))
    };
}

async function hashFile(filePath) {
    const hash = crypto.createHash('sha256');
    for await (const chunk of createReadStream(filePath)) hash.update(chunk);
    return hash.digest('hex');
}

async function copyVerifiedSource(sourcePath, targetPath, label) {
    const sourceInfo = await fs.lstat(sourcePath, { bigint: true });
    if (!sourceInfo.isFile()) {
        throw new Error(`${label}: путь должен указывать на обычный файл, не на каталог или ссылку.`);
    }

    await fs.copyFile(sourcePath, targetPath, require('node:fs').constants.COPYFILE_EXCL);

    const [sourceAfter, sourceHash, copiedHash] = await Promise.all([
        fs.stat(sourcePath, { bigint: true }),
        hashFile(sourcePath),
        hashFile(targetPath)
    ]);

    if (
        sourceInfo.size !== sourceAfter.size ||
        sourceInfo.mtimeNs !== sourceAfter.mtimeNs ||
        sourceHash !== copiedHash
    ) {
        throw new Error(
            `${label}: исходный файл изменился во время копирования или копия не совпадает с источником. Остановите приложение и повторите проверку.`
        );
    }
}

async function main() {
    const paths = parseArguments(process.argv.slice(2));
    const temporaryDirectory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'kapuna-memory-backup-check-')
    );

    try {
        const memoryCopy = path.join(temporaryDirectory, 'store.json');
        const workingMemoryCopy = path.join(temporaryDirectory, 'working-memory.json');

        await copyVerifiedSource(paths.memory, memoryCopy, 'MemoryStore backup');
        await copyVerifiedSource(paths.workingMemory, workingMemoryCopy, 'WorkingMemoryStore backup');

        const memory = new MemoryStore({ filePath: memoryCopy });
        await memory.initialize();
        const memoryIntegrity = await memory.verifyIntegrity();
        if (!memoryIntegrity.isValid) {
            throw new Error(
                `MemoryStore backup не прошёл проверку целостности: ${memoryIntegrity.errors.join('; ')}`
            );
        }

        const workingMemory = new WorkingMemoryStore({ filePath: workingMemoryCopy });
        await workingMemory.initialize();
        const workingIntegrity = workingMemory.verifyIntegrity();
        if (!workingIntegrity.isValid) {
            throw new Error(
                `WorkingMemoryStore backup не прошёл проверку целостности: ${workingIntegrity.errors.join('; ')}`
            );
        }

        const memoryWarnings = memoryIntegrity.warnings ?? [];
        console.log('Резервная копия MemoryStore: VALID');
        console.log(`  Записей: ${memoryIntegrity.statistics.entries}; связей: ${memoryIntegrity.statistics.relations}; событий современной истории: ${memoryIntegrity.statistics.historyEvents}`);
        console.log(`  Предупреждений legacy/baseline: ${memoryWarnings.length}`);
        for (const warning of memoryWarnings) console.log(`  - ${warning}`);

        console.log('Резервная копия WorkingMemoryStore: VALID');
        console.log(`  Элементов: ${workingIntegrity.statistics.items}; событий истории: ${workingIntegrity.statistics.events}`);
        console.log('Исходные файлы не изменялись: проверка выполнялась на изолированных временных копиях.');
    } finally {
        await fs.rm(temporaryDirectory, { recursive: true, force: true });
    }
}

main().catch(error => {
    console.error(`Проверка резервной копии не пройдена: ${error.message}`);
    process.exitCode = 1;
});
