'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..');

function collectFilesBySuffix(directory, suffix) {
    const found = [];

    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        if (entry.name === 'node_modules' || entry.name === '.git') {
            continue;
        }

        const absolutePath = path.join(directory, entry.name);

        if (entry.isDirectory()) {
            found.push(...collectFilesBySuffix(absolutePath, suffix));
        } else if (entry.isFile() && entry.name.endsWith(suffix)) {
            found.push(absolutePath);
        }
    }

    return found;
}

test('all *_info.md guides contain explicit Russian and English sections', () => {
    const files = collectFilesBySuffix(projectRoot, '_info.md');

    assert.ok(files.length > 0, 'At least one *_info.md guide should exist.');

    const hasRussianSection =
        /##\s*Русский|RUSSIAN GUIDE|🇷🇺\s*Русский/i;
    const hasEnglishSection =
        /##\s*English|ENGLISH GUIDE|🇬🇧\s*English/i;

    const failures = [];

    for (const file of files) {
        const content = fs.readFileSync(file, 'utf8');
        const relativePath = path.relative(projectRoot, file);

        if (!hasRussianSection.test(content)) {
            failures.push(`${relativePath}: missing an explicit Russian section marker`);
        }

        if (!hasEnglishSection.test(content)) {
            failures.push(`${relativePath}: missing an explicit English section marker`);
        }
    }

    assert.deepEqual(
        failures,
        [],
        `Bilingual Markdown information-guide requirements were not met:\n${failures.join('\n')}`
    );
});


test('no legacy *_info.txt documentation guides remain', () => {
    const files = collectFilesBySuffix(projectRoot, '_info.txt');

    assert.deepEqual(
        files,
        [],
        `Legacy .txt information guides must be migrated to Markdown:\n${files.map(file => path.relative(projectRoot, file)).join('\n')}`
    );
});
