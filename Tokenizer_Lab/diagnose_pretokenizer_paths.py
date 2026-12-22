#!/usr/bin/env python3
"""Isolate original Tekken v13 and llama.cpp b10242 pre-tokenization.

Compares exact token IDs from both pre-tokenizer paths using the same lab BPE
implementation, then checks each path against Mistral Common on the same corpus.
No Ollama requests are made and no model settings are changed.

Run from repository root:
  .\Tokenizer_Lab\.venv\Scripts\python.exe .\Tokenizer_Lab\diagnose_pretokenizer_paths.py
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

function split(text, pattern) {
  const regex = new RegExp(pattern, 'gu');
  const pieces = [];
  let offset = 0;
  for (const match of text.matchAll(regex)) {
    if (match.index > offset) pieces.push(text.slice(offset, match.index));
    if (match[0].length) pieces.push(match[0]);
    offset = match.index + match[0].length;
  }
  if (offset < text.length) pieces.push(text.slice(offset));
  if (pieces.join('') !== text) throw new Error('Pre-tokenizer changed input text');
  return pieces;
}

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => input += chunk);
process.stdin.on('end', () => {
  const cases = JSON.parse(input);
  const output = cases.map(item => {
    const text = item.text;
    const originalPieces = split(text, originalPattern);
    const llamaPieces = split(text, TEKKEN_LLAMA_CPP_PATTERN);
    const originalIds = tokenizer.encodeTextWithPattern(text, originalPattern);
    const llamaIds = tokenizer.encodeTextWithPattern(text, TEKKEN_LLAMA_CPP_PATTERN);
    return {
      name: item.name,
      text,
      original_piece_count: originalPieces.length,
      llama_piece_count: llamaPieces.length,
      pieces_equal: JSON.stringify(originalPieces) === JSON.stringify(llamaPieces),
      original_pieces: originalPieces,
      llama_pieces: llamaPieces,
      original_ids: originalIds,
      llama_ids: llamaIds,
      ids_equal: JSON.stringify(originalIds) === JSON.stringify(llamaIds)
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
    cases = []
    for case in corpus.CASES:
        for index, message in enumerate(case["messages"]):
            cases.append({
                "name": f'{case["name"]}:message_{index}_{message["role"]}',
                "text": message["content"]
            })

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
            timeout=90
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
        "llama_exact": 0,
        "original_piece_equal_to_llama": 0,
        "original_vs_llama_ids_equal": 0,
    }
    mismatches = []
    for item in js_results:
        reference = [int(value) for value in raw.encode(item["text"], bos=False, eos=False)]
        original_equal = item["original_ids"] == reference
        llama_equal = item["llama_ids"] == reference
        totals["original_exact"] += int(original_equal)
        totals["llama_exact"] += int(llama_equal)
        totals["original_piece_equal_to_llama"] += int(item["pieces_equal"])
        totals["original_vs_llama_ids_equal"] += int(item["ids_equal"])
        if not original_equal or not llama_equal:
            mismatches.append({
                "case": item["name"],
                "text": item["text"],
                "reference_count": len(reference),
                "original_count": len(item["original_ids"]),
                "llama_count": len(item["llama_ids"]),
                "original_first_difference": first_difference(item["original_ids"], reference),
                "llama_first_difference": first_difference(item["llama_ids"], reference),
                "pieces_equal": item["pieces_equal"],
                "original_pieces": item["original_pieces"],
                "llama_pieces": item["llama_pieces"],
            })

    print("=== PRETOKENIZER ISOLATION ===")
    print(f'mistral-common: {importlib.metadata.version("mistral_common")}')
    print(f'Tekken asset SHA-256: {hashlib.sha256(ASSET.read_bytes()).hexdigest()}')
    print(json.dumps(totals, ensure_ascii=False, indent=2))
    print("\n=== FIRST 25 MISMATCHES ===")
    print(json.dumps(mismatches[:25], ensure_ascii=False, indent=2))
    print("\nInterpretation:")
    print("- Original exact matches test Tekken config.pattern + lab BPE against Mistral Common.")
    print("- llama.cpp exact matches test the compatibility pattern + the same lab BPE.")
    print("- If original matches and llama.cpp does not, investigate pre-tokenization differences.")
    print("- If both mismatch, investigate BPE semantics or a shared implementation assumption.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
