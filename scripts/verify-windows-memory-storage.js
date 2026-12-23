'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

const MemoryStore = require('../src/memory/memory-store');
const WorkingMemoryStore = require('../src/memory/working-memory-store');

const MEMORY_METADATA = {
    actor: 'system',
    source: 'stage2-windows-volume-check',
    reason: 'Проверка надёжности файловой замены на целевом томе'
};
const WORKING_MEMORY_METADATA = {
    actor: 'system',
    reason: 'Проверка надёжности файловой замены на целевом томе'
};

async function requireValid(label, result) {
    if (!result.isValid) {
        throw new Error(`${label}: ${result.errors.join('; ')}`);
    }
}

async function main() {
    if (process.platform !== 'win32') {
        throw new Error('Эта проверка предназначена только для Windows.');
    }

    const requestedRoot = process.argv[2];
    if (!requestedRoot) {
        throw new Error(
            'Укажите существующий каталог на целевом томе: node scripts/verify-windows-memory-storage.js <directory>'
        );
    }

    const root = path.resolve(requestedRoot);
    const rootInfo = await fs.stat(root);
    if (!rootInfo.isDirectory()) throw new Error('Указанный путь не является каталогом.');

    const probeDirectory = await fs.mkdtemp(
        path.join(root, '.kapuna-stage2-storage-check-')
    );

    try {
        const memoryPath = path.join(probeDirectory, 'store.json');
        const workingMemoryPath = path.join(probeDirectory, 'working-memory.json');

        const memory = new MemoryStore({ filePath: memoryPath });
        await memory.initialize();
        const entry = await memory.add({
            type: 'fact',
            content: 'Initial Windows durability probe.',
            source: 'Stage 2 verification'
        }, MEMORY_METADATA);
        await memory.update(entry.id, {
            content: 'Replacement Windows durability probe.'
        }, MEMORY_METADATA);
        await requireValid('MemoryStore', await memory.verifyIntegrity());

        const reopenedMemory = new MemoryStore({ filePath: memoryPath });
        await reopenedMemory.initialize();
        await requireValid('MemoryStore after restart', await reopenedMemory.verifyIntegrity());
        const persistedEntry = await reopenedMemory.get(entry.id);
        if (!persistedEntry || persistedEntry.content !== 'Replacement Windows durability probe.') {
            throw new Error('MemoryStore replacement was not preserved after reopening.');
        }

        const workingMemory = new WorkingMemoryStore({ filePath: workingMemoryPath });
        await workingMemory.initialize();
        const item = await workingMemory.add({
            kind: 'task',
            content: 'Initial working-memory durability probe.',
            source: 'Stage 2 verification'
        }, WORKING_MEMORY_METADATA);
        await workingMemory.update(item.id, {
            content: 'Replacement working-memory durability probe.'
        }, WORKING_MEMORY_METADATA);
        await requireValid('WorkingMemoryStore', workingMemory.verifyIntegrity());

        const reopenedWorkingMemory = new WorkingMemoryStore({ filePath: workingMemoryPath });
        await reopenedWorkingMemory.initialize();
        await requireValid('WorkingMemoryStore after restart', reopenedWorkingMemory.verifyIntegrity());
        const persistedItem = await reopenedWorkingMemory.get(item.id);
        if (!persistedItem || persistedItem.content !== 'Replacement working-memory durability probe.') {
            throw new Error('WorkingMemoryStore replacement was not preserved after reopening.');
        }

        const names = await fs.readdir(probeDirectory);
        const leftovers = names.filter(name =>
            name.endsWith('.tmp') || name.endsWith('.lock')
        );
        if (leftovers.length > 0) {
            throw new Error(`Temporary or lock files remain: ${leftovers.join(', ')}`);
        }

        console.log('Windows target-volume storage check: PASSED');
        console.log(`Node.js: ${process.version}`);
        console.log(`Target directory: ${root}`);
        console.log('Both stores replaced existing files, reopened, and passed integrity checks.');
        console.log('No temporary or lock files remained.');
        console.log('This check does not simulate power loss or prove directory-metadata durability.');
    } finally {
        await fs.rm(probeDirectory, { recursive: true, force: true });
    }
}

main().catch(error => {
    console.error(`Windows target-volume storage check failed: ${error.message}`);
    process.exitCode = 1;
});
