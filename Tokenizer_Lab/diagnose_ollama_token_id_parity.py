#!/usr/bin/env python3
"""Compare lab prompt token IDs with the IDs returned by local Ollama.

Run from the repository root:
    .\Tokenizer_Lab\.venv\Scripts\python.exe .\Tokenizer_Lab\diagnose_ollama_token_id_parity.py

Uses /api/generate's deprecated context field to inspect the tokenized prompt
prefix. It sends one-token deterministic generations and does not change num_ctx.
"""

from __future__ import annotations

import hashlib
import json
import sys
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from diagnose_prompt_parity import CASES, MODEL, OLLAMA_URL, ROOT

EXPECTED_OLLAMA_VERSION = "0.32.6"
EXPECTED_TEMPLATE_SHA256 = "24c6226aca35b16350187fb9125e7cb4e746795c78edd3cb1de45654c7e77181"
API_BASE = OLLAMA_URL.rsplit("/", 1)[0]

JS_HARNESS = r"""
const { TekkenBpeLab } = require('./Tokenizer_Lab/tekken-bpe-lab.cjs');
const tokenizer = new TekkenBpeLab();
let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => input += chunk);
process.stdin.on('end', () => {
  const cases = JSON.parse(input);
  const output = cases.map(item => ({
    name: item.name,
    token_ids: tokenizer.encodeOllamaMinistral3Prompt(item.messages)
  }));
  process.stdout.write(JSON.stringify(output));
});
"""


def post_json(url: str, payload: dict) -> dict:
    request = Request(
        url,
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urlopen(request, timeout=180) as response:
        return json.loads(response.read().decode("utf-8"))


def get_json(url: str) -> dict:
    request = Request(url, headers={"Accept": "application/json"}, method="GET")
    with urlopen(request, timeout=30) as response:
        return json.loads(response.read().decode("utf-8"))


def main() -> int:
    cases = [
        item for item in CASES
        if len(item["messages"]) == 2
        and item["messages"][0]["role"] == "system"
        and item["messages"][1]["role"] == "user"
    ]
    if not cases:
        print("No explicit system/user calibration cases found.", file=sys.stderr)
        return 2

    try:
        completed = __import__("subprocess").run(
            ["node", "-e", JS_HARNESS],
            cwd=ROOT,
            input=json.dumps(cases, ensure_ascii=False),
            text=True,
            encoding="utf-8",
            errors="strict",
            capture_output=True,
            check=True,
            timeout=60,
        )
        js_results = {item["name"]: item["token_ids"] for item in json.loads(completed.stdout)}
    except Exception as error:  # noqa: BLE001 - diagnostic reports subprocess failures
        print("Unable to run the lab prompt encoder: {}".format(error), file=sys.stderr)
        if getattr(error, "stderr", None):
            print(error.stderr, file=sys.stderr)
        return 3

    generate_url = API_BASE + "/generate"
    try:
        version = get_json(API_BASE + "/version")
        show = post_json(API_BASE + "/show", {"model": MODEL, "verbose": True})
    except Exception as error:
        print("Ollama preflight failed: {}".format(error), file=sys.stderr)
        return 4

    template = show.get("template")
    template_hash = hashlib.sha256(template.encode("utf-8")).hexdigest() if isinstance(template, str) else None
    print("Model: {}".format(MODEL))
    print("Ollama endpoint: {}".format(generate_url))
    print("Ollama version: {}".format(version.get("version", "unknown")))
    print("Template SHA-256: {}".format(template_hash or "missing"))
    print("Options: num_predict=1, temperature=0; num_ctx is not changed.")
    print("Token IDs are taken from context[:prompt_eval_count] in /api/generate.")

    if version.get("version") != EXPECTED_OLLAMA_VERSION:
        print("Expected Ollama {}, got {}. Refusing to compare against a different runtime.".format(
            EXPECTED_OLLAMA_VERSION, version.get("version")
        ), file=sys.stderr)
        return 4
    if template_hash != EXPECTED_TEMPLATE_SHA256:
        print("The loaded model template does not match the pinned calibration hash. Refusing to compare.".format(
            template_hash
        ), file=sys.stderr)
        return 4

    mismatches = []
    for case in cases:
        messages = case["messages"]
        payload = {
            "model": MODEL,
            "system": messages[0]["content"],
            "prompt": messages[1]["content"],
            "stream": False,
            "keep_alive": "5m",
            "options": {"num_predict": 1, "temperature": 0},
        }
        try:
            response = post_json(generate_url, payload)
        except HTTPError as error:
            detail = error.read().decode("utf-8", errors="replace")
            print("{}: Ollama HTTP {}: {}".format(case["name"], error.code, detail[:500]))
            mismatches.append({"name": case["name"], "error": "HTTP {}".format(error.code)})
            continue
        except (URLError, TimeoutError, OSError, ValueError) as error:
            print("{}: Ollama request failed: {}".format(case["name"], error))
            mismatches.append({"name": case["name"], "error": str(error)})
            continue

        prompt_count = response.get("prompt_eval_count")
        context_ids = response.get("context")
        if not isinstance(prompt_count, int) or not isinstance(context_ids, list):
            mismatches.append({
                "name": case["name"],
                "error": "Ollama response did not include prompt_eval_count and context token IDs",
                "response_keys": sorted(response.keys()),
            })
            continue
        if prompt_count < 0 or len(context_ids) < prompt_count:
            mismatches.append({
                "name": case["name"],
                "error": "context array is shorter than prompt_eval_count",
                "prompt_eval_count": prompt_count,
                "context_length": len(context_ids),
            })
            continue

        actual_ids = context_ids[:prompt_count]
        expected_ids = js_results[case["name"]]
        match = actual_ids == expected_ids
        print(
            "{}: {} | Ollama prompt={} | lab prompt={} | context={} | generated={}".format(
                case["name"],
                "MATCH" if match else "MISMATCH",
                prompt_count,
                len(expected_ids),
                len(context_ids),
                response.get("eval_count"),
            )
        )
        if not match:
            first_difference = next(
                (i for i, pair in enumerate(zip(actual_ids, expected_ids)) if pair[0] != pair[1]),
                min(len(actual_ids), len(expected_ids)),
            )
            mismatches.append({
                "name": case["name"],
                "first_difference_index": first_difference,
                "ollama_prompt_count": len(actual_ids),
                "lab_prompt_count": len(expected_ids),
                "ollama_ids_near_difference": actual_ids[max(0, first_difference - 8):first_difference + 16],
                "lab_ids_near_difference": expected_ids[max(0, first_difference - 8):first_difference + 16],
            })

    if mismatches:
        print(json.dumps(mismatches, ensure_ascii=False, indent=2))
        return 1

    print("PASS: exact prompt token-ID parity for all controlled Ollama cases.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
