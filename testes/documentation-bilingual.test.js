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



test('all *_RU_EN.md documents contain substantial Russian and English blocks at opposite ends', () => {
    const files = collectFilesBySuffix(projectRoot, '_RU_EN.md');

    assert.ok(files.length > 0, 'At least one *_RU_EN.md document should exist.');

    const languageHeading = /^##\s*(English(?: version| summary)?|🇬🇧\s*English|Русский|Русская версия|Полная русская версия|Дополнение:\s*русские версии поздних записей)(?=\s|$|\/)/gim;
    const failures = [];

    for (const file of files) {
        const content = fs.readFileSync(file, 'utf8');
        const relativePath = path.relative(projectRoot, file);
        const markers = Array.from(content.matchAll(languageHeading));

        if (markers.length < 2) {
            failures.push(relativePath + ': expected distinct Russian and English language blocks');
            continue;
        }

        const languageOf = (marker) => /English|🇬🇧/i.test(marker[1]) ? 'English' : 'Russian';
        const firstLanguage = languageOf(markers[0]);
        const secondLanguage = languageOf(markers[1]);
        const lastLanguage = languageOf(markers[markers.length - 1]);

        if (firstLanguage === secondLanguage || firstLanguage === lastLanguage) {
            failures.push(relativePath + ': one language version must begin the document and the other must complete it');
        }

        const firstBlock = content.slice(markers[0].index, markers[1].index);
        const lastBlock = content.slice(markers[markers.length - 1].index);
        const firstLatin = (firstBlock.match(/[A-Za-z]/g) || []).length;
        const firstCyrillic = (firstBlock.match(/[А-Яа-яЁё]/g) || []).length;
        const lastLatin = (lastBlock.match(/[A-Za-z]/g) || []).length;
        const lastCyrillic = (lastBlock.match(/[А-Яа-яЁё]/g) || []).length;

        const firstCount = firstLanguage === 'English' ? firstLatin : firstCyrillic;
        const firstOtherCount = firstLanguage === 'English' ? firstCyrillic : firstLatin;
        const lastCount = lastLanguage === 'English' ? lastLatin : lastCyrillic;
        const lastOtherCount = lastLanguage === 'English' ? lastCyrillic : lastLatin;

        if (firstCount < 100 || lastCount < 100) {
            failures.push(relativePath + ': one language block appears to contain only a title or a short note');
        }

        if (firstCount <= firstOtherCount) {
            failures.push(relativePath + ': the opening language block is not predominantly ' + firstLanguage);
        }

        if (lastCount <= lastOtherCount) {
            failures.push(relativePath + ': the closing language block is not predominantly ' + lastLanguage);
        }
    }

    assert.deepEqual(
        failures,
        [],
        'Bilingual Markdown document requirements were not met:\n' + failures.join('\n')
    );
});


test('language-specific Markdown suffixes match their prose language', () => {
    const markdownFiles = collectFilesBySuffix(projectRoot, '.md');
    const bilingualSuffix = /_RU_EN\\.md$/i;
    const russianSuffix = /(?:_RU|\\.ru)\\.md$/i;
    const englishSuffix = /(?:_EN|\\.en)\\.md$/i;

    // Match complete suffixes, and explicitly exclude RU_EN files before
    // classifying single-language documents. Otherwise *_RU_EN.md also
    // matches the shorter *_EN.md suffix.
    const russianFiles = markdownFiles.filter(file =>
        !bilingualSuffix.test(path.basename(file)) &&
        russianSuffix.test(path.basename(file))
    );
    const englishFiles = markdownFiles.filter(file =>
        !bilingualSuffix.test(path.basename(file)) &&
        englishSuffix.test(path.basename(file))
    );
    const failures = [];

    assert.ok(russianFiles.length > 0, 'At least one Russian-only Markdown file should exist.');
    assert.ok(englishFiles.length > 0, 'At least one English-only Markdown file should exist.');

    for (const file of russianFiles) {
        const content = fs.readFileSync(file, 'utf8');
        const latin = (content.match(/[A-Za-z]/g) || []).length;
        const cyrillic = (content.match(/[А-Яа-яЁё]/g) || []).length;
        if (cyrillic <= latin) {
            failures.push(path.relative(projectRoot, file) + ': Russian prose must be the dominant language');
        }
    }

    for (const file of englishFiles) {
        const content = fs.readFileSync(file, 'utf8');
        const latin = (content.match(/[A-Za-z]/g) || []).length;
        const cyrillic = (content.match(/[А-Яа-яЁё]/g) || []).length;
        if (latin <= cyrillic) {
            failures.push(path.relative(projectRoot, file) + ': English prose must be the dominant language');
        }
    }

    assert.deepEqual(failures, [], 'Language-specific Markdown suffix requirements were not met:\n' + failures.join('\n'));
});
