'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..');
const docsRoot = path.join(projectRoot, 'docs');

function collectMarkdown(directory) {
    const found = [];
    if (!fs.existsSync(directory)) return found;
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const absolute = path.join(directory, entry.name);
        if (entry.isDirectory()) found.push(...collectMarkdown(absolute));
        else if (entry.isFile() && entry.name.endsWith('.md')) found.push(absolute);
    }
    return found;
}

function normalizedRelativeName(root, file, prefix) {
    const parts = path.relative(root, file).split(path.sep);
    const basename = parts.pop();
    assert.ok(basename.startsWith(prefix), path.relative(projectRoot, file) + ': filename must start with ' + prefix);
    parts.push(basename.slice(prefix.length));
    return parts.join('/');
}

test('Russian and English documentation use matching categorized trees and language prefixes', () => {
    const russianRoot = path.join(docsRoot, 'Ru');
    const englishRoot = path.join(docsRoot, 'En');
    assert.ok(fs.existsSync(russianRoot), 'docs/Ru must exist.');
    assert.ok(fs.existsSync(englishRoot), 'docs/En must exist.');

    const russianFiles = collectMarkdown(russianRoot);
    const englishFiles = collectMarkdown(englishRoot);
    assert.ok(russianFiles.length > 0, 'Russian documentation must not be empty.');
    assert.ok(englishFiles.length > 0, 'English documentation must not be empty.');

    const russianNames = russianFiles.map(file => normalizedRelativeName(russianRoot, file, 'Ru_')).sort();
    const englishNames = englishFiles.map(file => normalizedRelativeName(englishRoot, file, 'En_')).sort();
    assert.deepEqual(russianNames, englishNames, 'Each Russian document must have a matching English counterpart in the same category.');

    const failures = [];
    for (const file of russianFiles) {
        const content = fs.readFileSync(file, 'utf8');
        const latin = (content.match(/[A-Za-z]/g) || []).length;
        const cyrillic = (content.match(/[А-Яа-яЁё]/g) || []).length;
        if (cyrillic <= latin) failures.push(path.relative(projectRoot, file) + ': Russian text must be dominant');
    }
    for (const file of englishFiles) {
        const content = fs.readFileSync(file, 'utf8');
        const latin = (content.match(/[A-Za-z]/g) || []).length;
        const cyrillic = (content.match(/[А-Яа-яЁё]/g) || []).length;
        if (latin <= cyrillic) failures.push(path.relative(projectRoot, file) + ': English text must be dominant');
    }
    assert.deepEqual(failures, [], 'Language-specific documentation requirements were not met:\n' + failures.join('\n'));
});

test('project documentation is kept under docs/Ru and docs/En except for approved root files', () => {
    const approvedRootMarkdown = new Set([
        'README.md',
        'En_README.md',
        'LICENSE_GUIDE.md',
        'NOTICE.md',
        'PROJECT_ROADMAP.md',
        'SAFETY.md',
        'SECURITY.md'
    ]);
    const unexpected = [];
    function walk(directory, relative = '') {
        for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
            if (['.git', 'node_modules', '.github', 'docs'].includes(entry.name)) continue;
            const nextRelative = path.join(relative, entry.name);
            const absolute = path.join(directory, entry.name);
            if (entry.isDirectory()) walk(absolute, nextRelative);
            else if (entry.isFile() && entry.name.endsWith('.md') && !approvedRootMarkdown.has(nextRelative.split(path.sep).join('/'))) {
                unexpected.push(nextRelative.split(path.sep).join('/'));
            }
        }
    }
    walk(projectRoot);
    assert.deepEqual(unexpected, [], 'Markdown documentation outside docs/Ru and docs/En must be migrated or explicitly approved:\n' + unexpected.join('\n'));
});

test('all local Markdown links resolve after the documentation migration', () => {
    const markdownFiles = [];
    const ignoredDirectories = new Set(['.git', 'node_modules', '.github']);
    function collectMarkdownFromRepository(directory) {
        for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
            if (entry.isDirectory()) {
                if (!ignoredDirectories.has(entry.name)) {
                    collectMarkdownFromRepository(path.join(directory, entry.name));
                }
                continue;
            }
            if (entry.isFile() && entry.name.endsWith('.md')) {
                markdownFiles.push(path.join(directory, entry.name));
            }
        }
    }

    collectMarkdownFromRepository(projectRoot);
    const broken = [];
    const markdownLink = /\]\((?:<([^>]+)>|([^)]*))\)/g;

    for (const file of markdownFiles) {
        const source = fs.readFileSync(file, 'utf8');
        let match;
        while ((match = markdownLink.exec(source)) !== null) {
            let destination = (match[1] || match[2] || '').trim();
            destination = destination.replace(/\s+["'][^"']*["']\s*$/, '');
            if (!destination || /^(?:https?:|mailto:|tel:|data:|#)/i.test(destination)) continue;

            const withoutQueryOrFragment = destination.split('#', 1)[0].split('?', 1)[0];
            if (!withoutQueryOrFragment) continue;

            let decodedDestination;
            try {
                decodedDestination = decodeURIComponent(withoutQueryOrFragment);
            } catch {
                decodedDestination = withoutQueryOrFragment;
            }

            const target = path.resolve(path.dirname(file), decodedDestination);
            if (!fs.existsSync(target)) {
                broken.push(
                    path.relative(projectRoot, file).split(path.sep).join('/') +
                    ' -> ' + destination
                );
            }
        }
    }

    assert.deepEqual(
        broken,
        [],
        'Local Markdown links must resolve to existing files or directories:\\n' + broken.join('\\n')
    );
});
