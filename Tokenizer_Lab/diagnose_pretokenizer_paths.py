#!/usr/bin/env python3
"""Compare llama.cpp-default and original Tekken pre-tokenization paths.

Run from the repository root with the bundled Windows environment:
    .\\Tokenizer_Lab\\.venv\\Scripts\\python.exe .\\Tokenizer_Lab\\diagnose_pretokenizer_paths.py

This is a diagnostic only: it does not change model settings or num_ctx.
"""

from __future__ import annotations

import hashlib
import importlib.metadata
import json
import subprocess
import sys
from pathlib import Path
from urllib.request import Request, urlopen

from mistral_common.tokens.tokenizers.mistral import MistralTokenizer

import diagnose_prompt_parity as base

ROOT = base.ROOT
TOKENIZER_PATH = base.TOKENIZER_PATH

JS_COUNTER = r"""
const path = require('node:path');
const fs = require('node:fs');
const {
  TekkenV13Tokenizer,
  splitPreservingMatches,
  splitGpt2Custom
} = require('./src/llm/tokenizers/tekken-v13');

const assetPath = path.join(process.cwd(), 'Tokenizer_Lab', 'tekken.json');
const asset = JSON.parse(fs.readFileSync(assetPath, 'utf8'));
const tokenizer = new TekkenV13Tokenizer({ tokenizerPath: assetPath });
const ranks = new Map(asset.vocab.map(item => [
  Buffer.from(item.token_bytes, 'base64').toString('latin1'), item.rank
]));

function countPiece(piece) {
  const bytes = Buffer.from(piece, 'utf8');
  if (bytes.length === 0) return 0;
  const nodes = Array.from(bytes, (byte, index) => ({
    text: String.fromCharCode(byte), previous: index - 1,
    next: index + 1 < bytes.length ? index + 1 : -1,
    generation: 0, alive: true
  }));
  const heap = [];
  const earlier = (a, b) => a.rank < b.rank || (a.rank === b.rank && a.left < b.left);
  function push(item) {
    let i = heap.length; heap.push(item);
    while (i > 0) {
      const p = Math.floor((i - 1) / 2);
      if (!earlier(heap[i], heap[p])) break;
      [heap[i], heap[p]] = [heap[p], heap[i]]; i = p;
    }
  }
  function pop() {
    if (!heap.length) return null;
    const first = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last; let i = 0;
      while (true) {
        const l = i * 2 + 1, r = l + 1; let smallest = i;
        if (l < heap.length && earlier(heap[l], heap[smallest])) smallest = l;
        if (r < heap.length && earlier(heap[r], heap[smallest])) smallest = r;
        if (smallest === i) break;
        [heap[i], heap[smallest]] = [heap[smallest], heap[i]]; i = smallest;
      }
    }
    return first;
  }
  function pushPair(li, ri) {
    if (li < 0 || ri < 0) return;
    const left = nodes[li], right = nodes[ri];
    if (!left.alive || !right.alive || left.next !== ri) return;
    const rank = ranks.get(left.text + right.text);
    if (rank === undefined) return;
    push({ rank, left: li, right: ri, lg: left.generation, rg: right.generation });
  }
  for (let i = 0; i < nodes.length - 1; i++) pushPair(i, i + 1);
  while (heap.length) {
    const c = pop(), left = nodes[c.left], right = nodes[c.right];
    if (!left.alive || !right.alive || left.next !== c.right ||
        left.generation !== c.lg || right.generation !== c.rg) continue;
    const merged = left.text + right.text;
    if (ranks.get(merged) !== c.rank) continue;
    left.text = merged; left.generation++; left.next = right.next;
    right.alive = false; right.generation++;
    if (right.next >= 0) nodes[right.next].previous = c.left;
    pushPair(left.previous, c.left); pushPair(c.left, left.next);
  }
  let count = 0; for (const node of nodes) if (node.alive) count++;
  return count;
}

const defaultPatterns = [/[\p{P}$+<=>^~|]+/gu, /\p{N}+/gu, /[0-9]{3}/gu];
function splitDefault(text) {
  let pieces = text.length ? [text] : [];
  pieces = pieces.flatMap(p => splitPreservingMatches(p, defaultPatterns[0]));
  pieces = pieces.flatMap(splitGpt2Custom);
  pieces = pieces.flatMap(p => splitPreservingMatches(p, defaultPatterns[1]));
  pieces = pieces.flatMap(p => splitPreservingMatches(p, defaultPatterns[2]));
  if (pieces.join('') !== text) throw new Error('default splitter changed input');
  return pieces;
}
function splitTekken(text) {
  const pattern = new RegExp(asset.config.pattern, 'gu');
  const pieces = splitPreservingMatches(text, pattern);
  if (pieces.join('') !== text) throw new Error('Tekken pattern splitter changed input');
  return pieces;
}
function countPieces(pieces) { return pieces.reduce((n, p) => n + countPiece(p), 0); }
function countPrompt(messages, counter) {
  if (!messages.some(m => m.role === 'system')) return null;
  let total = 5; // BOS + SYSTEM_PROMPT pair + INST pair for these system/user-only cases
  for (const message of messages) total += counter(message.content);
  return total;
}

""";
# The Node harness reads stdin asynchronously.
JS_COUNTER += r"""
let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => input += chunk);
process.stdin.on('end', () => {
  const cases = JSON.parse(input);
  const results = cases.map(item => {
    const messages = item.messages;
    const text = messages.map(message => ({
      role: message.role,
      content: message.content,
      default_tokens: countPieces(splitDefault(message.content)),
      tekken_pattern_tokens: countPieces(splitTekken(message.content)),
      current_js_tokens: tokenizer.countText(message.content),
      default_piece_count: splitDefault(message.content).length,
      tekken_piece_count: splitTekken(message.content).length
    }));
    const defaultPrompt = countPrompt(messages, value => countPieces(splitDefault(value)));
    const tekkenPrompt = countPrompt(messages, value => countPieces(splitTekken(value)));
    return {
      name: item.name,
      default_prompt_tokens: defaultPrompt,
      tekken_pattern_prompt_tokens: tekkenPrompt,
      current_js_prompt_tokens: messages.some(m => m.role === 'system')
        ? tokenizer.countOllamaMinistral3Prompt(messages) : null,
      text
    };
  });
  process.stdout.write(JSON.stringify(results));
});
"""


def mistral_chat_token_ids(tokenizer: MistralTokenizer, messages: list[dict[str, str]]) -> list[int]:
    """Return the exact token ID sequence produced by Mistral Common chat encoding."""
    request = base.ChatCompletionRequest(messages=base.mistral_messages(messages))
    encoded = tokenizer.encode_chat_completion(request)
    return [int(token_id) for token_id in encoded.tokens]


def ollama_runtime_version() -> dict:
    try:
        with urlopen("http://127.0.0.1:11434/api/version", timeout=15) as response:
            return json.loads(response.read().decode("utf-8"))
    except Exception as error:  # noqa: BLE001 - diagnostic should report endpoint failures
        return {"error": str(error)}


def ollama_show_metadata() -> dict:
    payload = json.dumps({"model": base.MODEL, "verbose": True}).encode("utf-8")
    request = Request(
        "http://127.0.0.1:11434/api/show",
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urlopen(request, timeout=30) as response:
            body = json.loads(response.read().decode("utf-8"))
        model_info = body.get("model_info", {})
        selected = {
            key: value for key, value in model_info.items()
            if "tokenizer.ggml.pre" in key or "tokenizer.ggml.add_bos_token" in key
        }
        template = body.get("template")
        template_text = template if isinstance(template, str) else None
        template_hash = hashlib.sha256(template_text.encode("utf-8")).hexdigest() if template_text is not None else None
        tokenizer_metadata = {
            key: value for key, value in model_info.items()
            if key.startswith("tokenizer.")
        }
        return {
            "details": body.get("details"),
            "selected_model_info": selected,
            "tokenizer_metadata": tokenizer_metadata,
            "template_present": bool(template_text),
            "template_sha256": template_hash,
            "template": template_text,
        }
    except Exception as error:  # noqa: BLE001 - diagnostic should report endpoint failures
        return {"error": str(error)}


def main() -> int:
    if not TOKENIZER_PATH.is_file():
        print(f"Не найден Tekken asset: {TOKENIZER_PATH}", file=sys.stderr)
        return 2

    tokenizer = MistralTokenizer.from_file(str(TOKENIZER_PATH))
    try:
        completed = subprocess.run(
            ["node", "-e", JS_COUNTER],
            cwd=ROOT,
            input=json.dumps(base.CASES, ensure_ascii=False),
            text=True,
            encoding="utf-8",
            errors="strict",
            capture_output=True,
            check=True,
            timeout=30,
        )
        js_results = json.loads(completed.stdout)
    except (OSError, subprocess.SubprocessError, json.JSONDecodeError) as error:
        print(f"Не удалось запустить JS-сравнение: {error}", file=sys.stderr)
        if getattr(error, "stderr", None):
            print(error.stderr, file=sys.stderr)
        return 3

    by_name = {item["name"]: item for item in js_results}
    report = []
    for case in base.CASES:
        name = case["name"]
        messages = case["messages"]
        js = by_name[name]
        text_report = []
        for index, message in enumerate(messages):
            content = message["content"]
            text_report.append({
                **js["text"][index],
                "mistral_common_text_tokens": len(
                    tokenizer.instruct_tokenizer.tokenizer.encode(content, bos=False, eos=False)
                ),
            })
        report.append({
            "case": name,
            "mistral_common_chat_tokens": base.mistral_count(tokenizer, messages),
            "mistral_common_chat_token_ids": mistral_chat_token_ids(tokenizer, messages),
            "ollama": base.ollama_count(messages),
            "prompt_counts": {
                "js_default_path": js["default_prompt_tokens"],
                "js_original_tekken_pattern": js["tekken_pattern_prompt_tokens"],
                "js_current_production_method": js["current_js_prompt_tokens"],
            },
            "text_breakdown": text_report,
        })

    report_object = {
        "model": base.MODEL,
        "ollama_runtime_version": ollama_runtime_version(),
        "mistral_common": importlib.metadata.version("mistral_common"),
        "tekken_asset_sha256": hashlib.sha256(TOKENIZER_PATH.read_bytes()).hexdigest(),
        "ollama_model_metadata": ollama_show_metadata(),
        "results": report,
        "note": "Alternative JS paths use the same byte-BPE rank algorithm; only pre-tokenization differs.",
    }
    print(json.dumps(report_object, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
