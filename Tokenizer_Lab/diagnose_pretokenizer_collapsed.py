#!/usr/bin/env python3
"""Compare Tekken pre-tokenizer paths, including llama.cpp b10242 category collapse.

The pinned b10242 Tekken regex is not passed directly to a Unicode-aware regex
engine. unicode_regex_split() collapses non-ASCII code points to category marker
bytes, rewrites Unicode property classes in the regex, then applies std::regex
(ECMAScript). This diagnostic emulates that path in JavaScript and compares
its token IDs with Mistral Common on the deterministic corpus.

Run from repository root:
  .\Tokenizer_Lab\.venv\Scripts\python.exe .\Tokenizer_Lab\diagnose_pretokenizer_collapsed.py

No Ollama requests are made. No production tokenizer or model settings change.
"""
from __future__ import annotations

import hashlib
import importlib.metadata
import json
import subprocess
import sys
from pathlib import Path

from mistral_common.tokens.tokenizers.mistral import MistralTokenizer
import diagnose_token_id_parity as corpus

ROOT = Path(__file__).resolve().parents[1]
ASSET = ROOT / "Tokenizer_Lab" / "tekken.json"

JS = r"""
const fs = require('node:fs');
const { TekkenBpeLab, TEKKEN_LLAMA_CPP_PATTERN } =
  require('./Tokenizer_Lab/tekken-bpe-lab.cjs');
const asset = JSON.parse(fs.readFileSync('./Tokenizer_Lab/tekken.json', 'utf8'));
const tokenizer = new TekkenBpeLab();
const originalPattern = asset.config.pattern;
const marksNeedle = '[\\p{L}]';
const marksOccurrences = TEKKEN_LLAMA_CPP_PATTERN.split(marksNeedle).length - 1;
if (marksOccurrences !== 4) {
  throw new Error('Expected four letter lookaheads in the pinned b10242 regex; found ' + marksOccurrences);
}
const marksPattern = TEKKEN_LLAMA_CPP_PATTERN.replaceAll(marksNeedle, '[\\p{L}\\p{M}]');

const tests = {
  number: /^\p{N}$/u,
  letter: /^\p{L}$/u,
  mark: /^\p{M}$/u,
  whitespace: /^\p{White_Space}$/u
};

const CATEGORY = {
  number: { marker: '\u00D1', ascii: '0-9' },
  letter: { marker: '\u00D2', ascii: 'A-Za-z' },
  mark: { marker: '\u00D4', ascii: '' }
};

function collapseCodePoint(character) {
  const cp = character.codePointAt(0);
  if (cp < 128) return character;
  if (tests.whitespace.test(character)) return '\u000B';
  if (tests.number.test(character)) return CATEGORY.number.marker;
  if (tests.letter.test(character)) return CATEGORY.letter.marker;
  if (tests.mark.test(character)) return CATEGORY.mark.marker;
  return '\u00D0';
}

function collapseText(text) {
  return Array.from(text, collapseCodePoint).join('');
}

function collapsePattern(pattern) {
  let output = '';
  let insideClass = false;
  for (let i = 0; i < pattern.length; i += 1) {
    const character = pattern[i];
    if (character === '[' && (i === 0 || pattern[i - 1] !== '\\')) {
      output += '[';
      insideClass = true;
      continue;
    }
    if (insideClass && character === ']' && pattern[i - 1] !== '\\') {
      output += ']';
      insideClass = false;
      continue;
    }
    if (character === '\\' && pattern[i + 1] === 'p' && pattern[i + 2] === '{') {
      const closing = pattern.indexOf('}', i + 3);
      if (closing !== -1 && closing <= i + 10) {
        const property = pattern.slice(i, closing + 1);
        const info = CATEGORY[property === '\\p{N}' ? 'number'
          : property === '\\p{L}' || property === '\\p{Lu}' ||
            property === '\\p{Ll}' || property === '\\p{Lt}' ||
            property === '\\p{Lm}' || property === '\\p{Lo}' ? 'letter'
          : property === '\\p{M}' ? 'mark'
          : ''];
        if (info) {
          if (!insideClass) output += '[';
          output += info.marker + info.ascii;
          if (!insideClass) output += ']';
          i = closing;
          continue;
        }
      }
    }
    output += character;
  }
  if (insideClass) throw new Error('Unclosed character class in collapsed regex.');
  return output;
}

function splitRaw(text, pattern) {
  const regex = new RegExp(pattern, 'gu');
  const pieces = [];
  let offset = 0;
  for (const match of text.matchAll(regex)) {
    if (match.index > offset) pieces.push(text.slice(offset, match.index));
    if (match[0].length > 0) pieces.push(match[0]);
    offset = match.index + match[0].length;
  }
  if (offset < text.length) pieces.push(text.slice(offset));
  if (pieces.join('') !== text) throw new Error('Raw pre-tokenizer changed input text.');
  return pieces;
}

function splitCollapsed(text, pattern) {
  const codePoints = Array.from(text);
  const collapsed = collapseText(text);
  if (collapsed.length !== codePoints.length) {
    throw new Error('Collapsed representation must contain one UTF-16 code unit per code point.');
  }
  const regex = new RegExp(collapsePattern(pattern), 'g');
  const pieces = [];
  let offset = 0;
  for (const match of collapsed.matchAll(regex)) {
    if (match.index > offset) pieces.push(codePoints.slice(offset, match.index).join(''));
    if (match[0].length > 0) {
      pieces.push(codePoints.slice(match.index, match.index + match[0].length).join(''));
    }
    offset = match.index + match[0].length;
  }
  if (offset < codePoints.length) pieces.push(codePoints.slice(offset).join(''));
  if (pieces.join('') !== text) throw new Error('Collapsed pre-tokenizer changed input text.');
  return pieces.filter(piece => piece.length > 0);
}

function encodePieces(pieces) {
  // A single [\\s\\S]+ match makes each supplied pre-tokenized piece one BPE unit.
  const onePiecePattern = '[\\s\\S]+';
  return pieces.flatMap(piece => tokenizer.encodeTextWithPattern(piece, onePiecePattern));
}

function encodeRaw(text, pattern) {
  return tokenizer.encodeTextWithPattern(text, pattern);
}

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => input += chunk);
process.stdin.on('end', () => {
  const cases = JSON.parse(input);
  const output = cases.map(item => {
    const text = item.text;
    const originalPieces = splitRaw(text, originalPattern);
    const llamaPieces = splitRaw(text, TEKKEN_LLAMA_CPP_PATTERN);
    const marksPieces = splitRaw(text, marksPattern);
    const collapsedPieces = splitCollapsed(text, TEKKEN_LLAMA_CPP_PATTERN);
    const marksCollapsedPieces = splitCollapsed(text, marksPattern);
    const originalIds = encodeRaw(text, originalPattern);
    const llamaIds = encodeRaw(text, TEKKEN_LLAMA_CPP_PATTERN);
    const marksIds = encodeRaw(text, marksPattern);
    const collapsedIds = encodePieces(collapsedPieces);
    const marksCollapsedIds = encodePieces(marksCollapsedPieces);
    return {
      name: item.name,
      text,
      original_pieces: originalPieces,
      llama_pieces: llamaPieces,
      marks_pieces: marksPieces,
      collapsed_pieces: collapsedPieces,
      marks_collapsed_pieces: marksCollapsedPieces,
      original_ids: originalIds,
      llama_ids: llamaIds,
      marks_ids: marksIds,
      collapsed_ids: collapsedIds,
      marks_collapsed_ids: marksCollapsedIds,
      pieces_equal_original_collapsed: JSON.stringify(originalPieces) === JSON.stringify(collapsedPieces),
      ids_equal_original_collapsed: JSON.stringify(originalIds) === JSON.stringify(collapsedIds)
    };
  });
  process.stdout.write(JSON.stringify(output));
});
"""

def first_difference(left: list[int], right: list[int]):
    for index, (a, b) in enumerate(zip(left, right)):
        if a != b:
            return index, a, b
    if len(left) != len(right):
        return min(len(left), len(right)), (
            left[len(right)] if len(left) > len(right) else None
        ), (
            right[len(left)] if len(right) > len(left) else None
        )
    return None

def main() -> int:
    if not ASSET.is_file():
        print(f"Missing Tekken asset: {ASSET}", file=sys.stderr)
        return 2

    tokenizer = MistralTokenizer.from_file(str(ASSET))
    raw = tokenizer.instruct_tokenizer.tokenizer
    cases = corpus.build_corpus()

    try:
        completed = subprocess.run(
            ["node", "-e", JS],
            cwd=ROOT,
            input=json.dumps(cases, ensure_ascii=False),
            text=True,
            encoding="utf-8",
            errors="strict",
            capture_output=True,
            check=True,
            timeout=120
        )
        js_results = json.loads(completed.stdout)
    except (OSError, subprocess.SubprocessError, json.JSONDecodeError) as error:
        print(f"Node diagnostic failed: {error}", file=sys.stderr)
        if getattr(error, "stderr", None):
            print(error.stderr, file=sys.stderr)
        return 3

    totals = {
        "cases": len(js_results),
        "original_exact": 0,
        "llama_raw_exact": 0,
        "llama_marks_raw_exact": 0,
        "llama_collapsed_exact": 0,
        "llama_marks_collapsed_exact": 0,
        "original_piece_equal_to_collapsed": 0,
        "original_vs_collapsed_ids_equal": 0,
    }
    mismatches = []
    for item in js_results:
        reference = [int(value) for value in raw.encode(item["text"], bos=False, eos=False)]
        original_equal = item["original_ids"] == reference
        llama_equal = item["llama_ids"] == reference
        marks_equal = item["marks_ids"] == reference
        collapsed_equal = item["collapsed_ids"] == reference
        marks_collapsed_equal = item["marks_collapsed_ids"] == reference

        totals["original_exact"] += int(original_equal)
        totals["llama_raw_exact"] += int(llama_equal)
        totals["llama_marks_raw_exact"] += int(marks_equal)
        totals["llama_collapsed_exact"] += int(collapsed_equal)
        totals["llama_marks_collapsed_exact"] += int(marks_collapsed_equal)
        totals["original_piece_equal_to_collapsed"] += int(item["pieces_equal_original_collapsed"])
        totals["original_vs_collapsed_ids_equal"] += int(item["ids_equal_original_collapsed"])

        if not original_equal or not collapsed_equal or not marks_collapsed_equal:
            mismatches.append({
                "case": item["name"],
                "text": item["text"],
                "reference_count": len(reference),
                "original_count": len(item["original_ids"]),
                "llama_raw_count": len(item["llama_ids"]),
                "llama_marks_raw_count": len(item["marks_ids"]),
                "llama_collapsed_count": len(item["collapsed_ids"]),
                "llama_marks_collapsed_count": len(item["marks_collapsed_ids"]),
                "original_first_difference": first_difference(item["original_ids"], reference),
                "llama_raw_first_difference": first_difference(item["llama_ids"], reference),
                "llama_marks_raw_first_difference": first_difference(item["marks_ids"], reference),
                "llama_collapsed_first_difference": first_difference(item["collapsed_ids"], reference),
                "llama_marks_collapsed_first_difference": first_difference(item["marks_collapsed_ids"], reference),
                "pieces_equal_original_collapsed": item["pieces_equal_original_collapsed"],
                "ids_equal_original_collapsed": item["ids_equal_original_collapsed"],
                "original_pieces": item["original_pieces"],
                "collapsed_pieces": item["collapsed_pieces"],
            })

    print("=== PRETOKENIZER ISOLATION: RAW AND B10242 CATEGORY-COLLAPSED ===")
    print(f'mistral-common: {importlib.metadata.version("mistral_common")}')
    print(f'Tekken asset SHA-256: {hashlib.sha256(ASSET.read_bytes()).hexdigest()}')
    print(json.dumps(totals, ensure_ascii=False, indent=2))
    print("\n=== FIRST 25 MISMATCHES ===")
    print(json.dumps(mismatches[:25], ensure_ascii=False, indent=2))
    print("\n=== IMPORTANT LIMITATIONS ===")
    print("- llama_collapsed_exact emulates b10242 Unicode category collapse and ECMAScript regex matching.")
    print("- JavaScript Unicode property tables may differ from llama.cpp's generated Unicode table.")
    print("- JavaScript RegExp is not a formal substitute for the platform's C++ std::regex implementation.")
    print("- Matching Mistral Common does not independently prove live Ollama token-ID parity.")
    print("- No Ollama requests, production tokenizer changes, or model setting changes were made.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
