'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const EXPECTED_SHA256 = '7663C1C25DB059ED473AB21D85BA53F3DF50C48747296737990F0CFABE58AE30';
const EXPECTED_RECORDS = 269443;
const PARTS = [
  'part-001.part', 'part-002.part', 'part-003.part', 'part-004.part',
  'part-005.part', 'part-006.part', 'part-007.part', 'part-008.part',
  'part-009.part', 'part-010.part'
];

const partsDirectory = path.join(__dirname, 'merge-table-parts');
const buffers = PARTS.map(name => fs.readFileSync(path.join(partsDirectory, name)));
const merged = Buffer.concat(buffers);
const actualHash = crypto.createHash('sha256').update(merged).digest('hex').toUpperCase();

if (actualHash !== EXPECTED_SHA256) {
  throw new Error(`Merge-table SHA-256 mismatch: expected ${EXPECTED_SHA256}, got ${actualHash}`);
}

const entries = JSON.parse(merged.toString('utf8'));
if (!Array.isArray(entries) || entries.length !== EXPECTED_RECORDS) {
  throw new Error(`Merge-table record count mismatch: expected ${EXPECTED_RECORDS}`);
}

const outputPath = path.join(__dirname, 'ollama-ministral-3-3b-merges.json');
fs.writeFileSync(outputPath, merged);
process.stdout.write(`Restored ${entries.length} merge records. SHA-256: ${actualHash}\nOutput: ${outputPath}\n`);
