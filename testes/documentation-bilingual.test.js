'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..');

function collectInfoFiles(directory) {
    const found = [];

    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        if (entry.name === 'node_modules' || entry.name === '.git') {
            continue;
        }

        const absolutePath = path.join(directory, entry.name);

        if (entry.isDirectory()) {
            found.push(...collectInfoFiles(absolutePath));
        } else if (entry.isFile() && entry.name.endsWith('_info.txt')) {
            found.push(absolutePath);
        }
    }

    return found;
}

test('all *_info.txt guides contain Russian and English documentation', () => {
    const files = collectInfoFiles(projectRoot);

    assert.ok(files.length > 0, 'At least one *_info.txt guide should exist.');

    const hasRussianText = /[А-Яа-яЁё]/;
    const hasEnglishSection =
        /ENGLISH GUIDE|##\s*English|English guide|🇬🇧\s*English/i;

    const failures = [];

    for (const file of files) {
        const content = fs.readFileSync(file, 'utf8');
        const relativePath = path.relative(projectRoot, file);

        if (!hasRussianText.test(content)) {
            failures.push(`${relativePath}: missing Russian text`);
        }

        if (!hasEnglishSection.test(content)) {
            failures.push(`${relativePath}: missing an explicit English section marker`);
        }
    }

    assert.deepEqual(
        failures,
        [],
        `Bilingual documentation requirements were not met:\n${failures.join('\n')}`
    );
});
