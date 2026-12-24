'use strict';

// Read-only audit for Russian Markdown paragraphs.
// A paragraph is flagged when Latin letters (A-Z, a-z) outnumber Cyrillic
// letters (А-Я, а-я, Ё, ё). This is a per-paragraph diagnostic, not a gate.
// Fenced code blocks (triple-backtick or triple-tilde fences) and inline
// code spans delimited by backticks are excluded because technical examples
// and identifiers are intentionally allowed to remain untranslated.
// The script only reads files and always treats findings as informational.

const fs = require('node:fs');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..');
const russianDocsRoot = path.join(projectRoot, 'docs', 'Ru');

function collectMarkdown(directory) {
    const files = [];
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const absolute = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            files.push(...collectMarkdown(absolute));
        } else if (entry.isFile() && entry.name.endsWith('.md')) {
            files.push(absolute);
        }
    }
    return files;
}

function removeFencedCode(source) {
    const output = [];
    let fence = null;

    for (const line of source.split(/\r?\n/)) {
        if (fence) {
            const marker = fence.character === '\x60' ? '\x60' : '~';
            const closingFence = new RegExp('^ {0,3}' + marker + '{' + fence.length + ',}[ \\t]*$');
            if (closingFence.test(line)) fence = null;
            output.push('');
            continue;
        }

        const opening = line.match(/^ {0,3}(\x60{3,}|~{3,})/);
        if (opening) {
            fence = { character: opening[1][0], length: opening[1].length };
            output.push('');
        } else {
            output.push(line);
        }
    }

    return output.join('\n');
}

function removeInlineCode(paragraph) {
    return paragraph.replace(/(\x60+)[\s\S]*?\1/g, ' ');
}

function auditFile(file) {
    const source = fs.readFileSync(file, 'utf8');
    const withoutFencedCode = removeFencedCode(source);
    const paragraphs = withoutFencedCode.split(/\n[ \t]*\n+/);
    const relativePath = path.relative(projectRoot, file).split(path.sep).join('/');
    const findings = [];
    let paragraphNumber = 0;

    for (const paragraph of paragraphs) {
        const prose = removeInlineCode(paragraph).replace(/\s+/g, ' ').trim();
        if (!prose) continue;
        paragraphNumber += 1;

        const latinCount = (prose.match(/[A-Za-z]/g) || []).length;
        const cyrillicCount = (prose.match(/[А-Яа-яЁё]/g) || []).length;

        if (latinCount > cyrillicCount) {
            findings.push({
                path: relativePath,
                paragraph: paragraphNumber,
                latin: latinCount,
                cyrillic: cyrillicCount,
                excerpt: prose.slice(0, 120)
            });
        }
    }

    return findings;
}

function main() {
    if (!fs.existsSync(russianDocsRoot)) {
        console.error('Audit could not run: docs/Ru does not exist.');
        return;
    }

    const files = collectMarkdown(russianDocsRoot).sort();
    const findings = [];

    for (const file of files) {
        try {
            findings.push(...auditFile(file));
        } catch (error) {
            console.error('Could not read ' + path.relative(projectRoot, file) + ': ' + error.message);
        }
    }

    console.log('RU Latin-dominance paragraph audit');
    console.log('Rule: flag when Latin letters > Cyrillic letters in a paragraph.');
    console.log('Excluded: fenced code blocks and inline backtick code spans.');
    console.log('Files scanned: ' + files.length);
    console.log('Flagged paragraphs: ' + findings.length);

    if (findings.length === 0) {
        console.log('No Latin-dominant paragraphs found.');
        return;
    }

    for (const finding of findings) {
        console.log(
            finding.path +
            ' | paragraph ' + finding.paragraph +
            ' | Latin ' + finding.latin +
            ' | Cyrillic ' + finding.cyrillic +
            ' | "' + finding.excerpt + (finding.excerpt.length === 120 ? '…' : '') + '"'
        );
    }
}

try {
    main();
} catch (error) {
    console.error('Audit error: ' + error.message);
}
// Informational by design: findings never set a non-zero exit status.
process.exitCode = 0;
