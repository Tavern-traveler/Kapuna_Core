#!/usr/bin/env python3
"""Differentially compare original Tekken-pattern token IDs with Mistral Common.

Run from the repository root:
    .\Tokenizer_Lab\.venv\Scripts\python.exe .\Tokenizer_Lab\diagnose_token_id_parity.py

This diagnostic does not contact Ollama and does not change model settings.
"""

from __future__ import annotations

import hashlib
import json
import random
import subprocess
import sys
from pathlib import Path

from mistral_common.tokens.tokenizers.mistral import MistralTokenizer

ROOT = Path(__file__).resolve().parents[1]
TOKENIZER_PATH = ROOT / "Tokenizer_Lab" / "tekken.json"
JS_HARNESS = r"""
const fs = require('node:fs');
const { TekkenBpeLab } = require('./Tokenizer_Lab/tekken-bpe-lab.cjs');
const tokenizer = new TekkenBpeLab();
const asset = JSON.parse(fs.readFileSync('./Tokenizer_Lab/tekken.json', 'utf8'));
const originalPattern = asset.config.pattern;
let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => input += chunk);
process.stdin.on('end', () => {
  const cases = JSON.parse(input);
  const output = cases.map(item => ({
    name: item.name,
    token_ids: tokenizer.encodeTextWithPattern(item.text, originalPattern)
  }));
  process.stdout.write(JSON.stringify(output));
});
"""


def build_corpus() -> list[dict[str, str]]:
    samples = [
        "Hello world",
        "Привет! Расскажи о себе.",
        "Ты — Карина Хитори.",
        "1234567890",
        "Tabs\tand  repeated   spaces",
        "CRLF\r\nand LF\n\n",
        "Emoji 🙂 and combining e\u0301",
        "العربية 中文 日本語",
        "Don't can't we're they've I'M",
        "Ёжик в тумане — 2026.",
        "A\u00a0B\u2009C\u202fD",
        "\u0378\u0379 unassigned code points",
        "[]{}()<>!?.,:;+-=*/\\|_~^%$#@",
        "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "123456789012345678901234567890",
        "Русский текст\n\nс несколькими строками.\n",
    ]

    punctuation = ".,!?;:()[]{}<>+-=*/\\|_~^%$#@'\""
    for char in punctuation:
        samples.append("A" + char + "B")
        samples.append(" " + char * 3 + "\n")

    unicode_samples = [
        "é", "e\u0301", "Ångström", "Καλημέρα", "Привет", "Հայերեն",
        "العَرَبِيَّة", "हिन्दी", "ไทย", "日本語", "中文", "한국어",
        "🙂🙃🚀", "🧪🔬", "©™€£¥", "\u200d", "\uFE0F",
    ]
    samples.extend(unicode_samples)

    rng = random.Random(20261222)
    alphabet = list(
        "abcXYZ  0123456789.,!?;:-_/\n\t" +
        "абвгдеёжзийклмнопрстуфхцчшщыьэюя" +
        "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЫЬЭЮЯ" +
        "é中🙂€"
    )
    for index in range(250):
        length = rng.randint(1, 80)
        samples.append("".join(rng.choice(alphabet) for _ in range(length)))

    return [{"name": "case_{:04d}".format(i), "text": value} for i, value in enumerate(samples)]


def main() -> int:
    if not TOKENIZER_PATH.is_file():
        print("Missing Tekken asset: {}".format(TOKENIZER_PATH), file=sys.stderr)
        return 2

    asset_hash = hashlib.sha256(TOKENIZER_PATH.read_bytes()).hexdigest()
    print("Tekken asset SHA-256: {}".format(asset_hash))
    tokenizer = MistralTokenizer.from_file(str(TOKENIZER_PATH))
    raw_tokenizer = tokenizer.instruct_tokenizer.tokenizer
    corpus = build_corpus()

    try:
        completed = subprocess.run(
            ["node", "-e", JS_HARNESS],
            cwd=ROOT,
            input=json.dumps(corpus, ensure_ascii=False),
            text=True,
            encoding="utf-8",
            errors="strict",
            capture_output=True,
            check=True,
            timeout=120,
        )
        js_results = json.loads(completed.stdout)
    except (OSError, subprocess.SubprocessError, json.JSONDecodeError) as error:
        print("Unable to run the lab Node.js tokenizer: {}".format(error), file=sys.stderr)
        if getattr(error, "stderr", None):
            print(error.stderr, file=sys.stderr)
        return 3

    mismatches = []
    for case, js_result in zip(corpus, js_results, strict=True):
        reference_ids = [
            int(token_id)
            for token_id in raw_tokenizer.encode(case["text"], bos=False, eos=False)
        ]
        actual_ids = js_result["token_ids"]
        if actual_ids != reference_ids:
            mismatches.append({
                "name": case["name"],
                "text": case["text"],
                "mistral_common_count": len(reference_ids),
                "lab_count": len(actual_ids),
                "first_reference_ids": reference_ids[:40],
                "first_lab_ids": actual_ids[:40],
            })

    print("Cases compared: {}".format(len(corpus)))
    print("Exact token-ID matches: {}".format(len(corpus) - len(mismatches)))
    print("Mismatches: {}".format(len(mismatches)))
    if mismatches:
        print(json.dumps(mismatches[:30], ensure_ascii=False, indent=2))
        print("Showing at most the first 30 mismatches.", file=sys.stderr)
        return 1

    print("PASS: exact token-ID parity for the complete diagnostic corpus.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
