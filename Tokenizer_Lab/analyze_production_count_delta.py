#!/usr/bin/env python3
"""Offline chunk comparison: lab Tekken BPE vs production countText().

Run from repository root:
    .\Tokenizer_Lab\.venv\Scripts\python.exe .\Tokenizer_Lab\analyze_production_count_delta.py

No Ollama calls, generation, model changes, or production writes. Chunk
boundaries reset tokenization; chunk counts are localization evidence only.
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from typing import Any

from diagnose_prompt_parity import CASES, ROOT

TARGETS = ("long_system_plus_user", "system_plus_multiline_user")

JS_HARNESS = r"""
const path = require('node:path');
const { TekkenBpeLab } = require('./Tokenizer_Lab/tekken-bpe-lab.cjs');
const { TekkenV13Tokenizer } = require('./src/llm/tokenizers/tekken-v13');
const lab = new TekkenBpeLab();
const production = new TekkenV13Tokenizer({
  tokenizerPath: path.join(process.cwd(), 'Tokenizer_Lab', 'tekken.json')
});
let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => input += chunk);
process.stdin.on('end', () => {
  const output = JSON.parse(input).map(item => ({
    fixture: item.fixture, role: item.role, mode: item.mode, index: item.index,
    text: item.text, codePoints: Array.from(item.text).length,
    utf8Bytes: Buffer.byteLength(item.text, 'utf8'),
    labCount: lab.countText(item.text),
    productionCount: production.countText(item.text)
  }));
  process.stdout.write(JSON.stringify(output));
});
"""


def split_lexical(text: str) -> list[str]:
    """Preserve words, whitespace runs, punctuation/symbol runs and newlines."""
    pattern = re.compile(
        r"\r\n|[\r\n]|[^\W_]+(?:['’][^\W_]+)*|[^\w\s]+|[ \t\f\v]+|_+",
        flags=re.UNICODE,
    )
    chunks = pattern.findall(text)
    if "".join(chunks) != text:
        raise ValueError("Lexical chunker did not preserve the source text.")
    return [chunk for chunk in chunks if chunk]


def split_lines(text: str) -> list[str]:
    return text.splitlines(keepends=True) or ([text] if text else [])


def quote_chunk(value: str, limit: int = 96) -> str:
    escaped = value.encode("unicode_escape").decode("ascii")
    if len(escaped) > limit:
        escaped = escaped[:limit] + "..."
    return repr(escaped)


def build_items() -> tuple[list[dict[str, Any]], dict[tuple[str, str, str], list[str]]]:
    cases = {item["name"]: item for item in CASES}
    missing = [name for name in TARGETS if name not in cases]
    if missing:
        raise ValueError("Missing fixtures: " + ", ".join(missing))
    items: list[dict[str, Any]] = []
    groups: dict[tuple[str, str, str], list[str]] = {}
    for fixture in TARGETS:
        messages = cases[fixture]["messages"]
        if len(messages) != 2 or [m["role"] for m in messages] != ["system", "user"]:
            raise ValueError("Unexpected System/User fixture: " + fixture)
        for message in messages:
            for mode, chunks in (
                ("lines", split_lines(message["content"])),
                ("lexical", split_lexical(message["content"])),
            ):
                key = (fixture, message["role"], mode)
                groups[key] = chunks
                for index, chunk in enumerate(chunks):
                    items.append({
                        "fixture": fixture, "role": message["role"],
                        "mode": mode, "index": index, "text": chunk,
                    })
    return items, groups


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="backslashreplace")
    try:
        items, groups = build_items()
        completed = subprocess.run(
            ["node", "-e", JS_HARNESS], cwd=ROOT,
            input=json.dumps(items, ensure_ascii=False), text=True,
            encoding="utf-8", errors="strict", capture_output=True,
            check=True, timeout=120,
        )
        results = json.loads(completed.stdout)
        if not isinstance(results, list) or len(results) != len(items):
            raise RuntimeError("Unexpected Node harness result.")
    except (OSError, ValueError, RuntimeError, subprocess.SubprocessError, json.JSONDecodeError) as error:
        print("Chunk analysis failed: {}".format(error), file=sys.stderr)
        if isinstance(error, subprocess.CalledProcessError) and error.stderr:
            print(error.stderr, file=sys.stderr)
        return 2

    grouped: dict[tuple[str, str, str], list[dict[str, Any]]] = {}
    for row in results:
        grouped.setdefault((row["fixture"], row["role"], row["mode"]), []).append(row)

    print("READ-ONLY local lab.countText vs production.countText")
    print("No Ollama calls; no generation; no production writes; no num_ctx changes.")
    print("Each chunk is tokenized independently; do not sum as whole-body count.")
    for key, source_chunks in groups.items():
        rows = sorted(grouped[key], key=lambda row: row["index"])
        print("\n=== {} | {} body | {} chunks ===".format(*key, len(rows)))
        print("idx | chars | bytes | lab | prod | delta | chunk")
        first = None
        for row in rows:
            delta = row["productionCount"] - row["labCount"]
            print("{:>3} | {:>5} | {:>5} | {:>3} | {:>4} | {:+5} | {}".format(
                row["index"], row["codePoints"], row["utf8Bytes"],
                row["labCount"], row["productionCount"], delta, quote_chunk(row["text"]),
            ))
            if first is None and delta > 0:
                first = row["index"]
        if first is None:
            print("First production > lab chunk: none.")
        else:
            print("First production > lab chunk: index {}".format(first))
            for row in rows[max(0, first - 2):min(len(rows), first + 3)]:
                delta = row["productionCount"] - row["labCount"]
                mark = ">>" if row["index"] == first else "  "
                print("{} [{}] lab={} production={} delta={:+d} {}".format(
                    mark, row["index"], row["labCount"], row["productionCount"],
                    delta, quote_chunk(row["text"], 180),
                ))
    print("\nPositive chunk deltas identify candidate fragments only.")
    print("Chunk boundaries reset pre-tokenization/BPE; verify with regression fixtures.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
