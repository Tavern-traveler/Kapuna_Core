#!/usr/bin/env python3
"""Compare the lab prompt IDs with the live llama.cpp runner used by Ollama.

Run from the repository root:
    .\\Tokenizer_Lab\\.venv\\Scripts\\python.exe .\\Tokenizer_Lab\\diagnose_ollama_token_id_parity.py

Ollama v0.32.6's deprecated /api/generate context is NOT a prompt-token oracle:
the server rebuilds it by tokenizing prompt + generated text with add_special=false.
This diagnostic instead discovers the local runner port and calls its /tokenize
endpoint directly with add_special=true and parse_special=true. It never changes
num_ctx. If the runner cannot be discovered, it fails closed.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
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
    with urlopen(request, timeout=60) as response:
        return json.loads(response.read().decode("utf-8"))


def get_json(url: str) -> dict:
    request = Request(url, headers={"Accept": "application/json"}, method="GET")
    with urlopen(request, timeout=15) as response:
        return json.loads(response.read().decode("utf-8"))


def render_explicit_system_user(messages: list[dict]) -> str:
    """Render the pinned explicit-system Ministral template without adding BOS."""
    collated: list[dict[str, str]] = []
    for index, message in enumerate(messages):
        if (
            not isinstance(message, dict)
            or message.get("role") not in {"system", "user"}
            or not isinstance(message.get("content"), str)
        ):
            raise ValueError("Unsupported role/content at message index {}".format(index))
        previous = collated[-1] if collated else None
        if previous and previous["role"] == message["role"]:
            previous["content"] += "\\n\\n" + message["content"]
        else:
            collated.append({"role": message["role"], "content": message["content"]})

    if not any(item["role"] == "system" for item in collated):
        raise ValueError("An explicit system message is required.")

    rendered = []
    for item in collated:
        if item["role"] == "system":
            rendered.append("[SYSTEM_PROMPT]" + item["content"] + "[/SYSTEM_PROMPT]")
        else:
            rendered.append("[INST]" + item["content"] + "[/INST]")
    # The pinned Ollama template contributes one terminal LF. BOS is added by
    # llama.cpp's tokenizer because add_special=true; it is not literal prompt text.
    return "".join(rendered) + "\\n"


def discover_runner_port(explicit_port: int | None) -> int:
    if explicit_port is not None:
        return explicit_port
    if sys.platform != "win32":
        raise RuntimeError(
            "Automatic runner-port discovery is currently supported on Windows only. "
            "Pass --runner-port if you know the local llama-server port."
        )

    command = (
        "$p = Get-CimInstance Win32_Process | "
        "Where-Object { $_.Name -match '^ollama(\\.exe)?$' -and "
        "$_.CommandLine -match '\\brunner\\b' } | "
        "Select-Object ProcessId, CommandLine; "
        "$p | ConvertTo-Json -Compress"
    )
    completed = subprocess.run(
        ["powershell.exe", "-NoProfile", "-NonInteractive", "-Command", command],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=20,
        check=True,
    )
    raw = completed.stdout.strip()
    if not raw:
        raise RuntimeError(
            "No active Ollama runner process was found. Load the model first with "
            "'ollama run ministral-3:3b' or pass --runner-port."
        )
    processes = json.loads(raw)
    if isinstance(processes, dict):
        processes = [processes]

    candidates = []
    for process in processes:
        command_line = process.get("CommandLine") or ""
        match = re.search(r"(?:^|\\s)--port\\s+(\\d+)(?:\\s|$)", command_line)
        if match:
            candidates.append(int(match.group(1)))
    if len(set(candidates)) != 1:
        raise RuntimeError(
            "Could not identify one unambiguous Ollama runner port. "
            "Discovered ports: {}. Pass --runner-port explicitly.".format(sorted(set(candidates)))
        )
    return candidates[0]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--runner-port",
        type=int,
        help="Explicit local llama.cpp runner port (normally auto-discovered on Windows).",
    )
    args = parser.parse_args()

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
        completed = subprocess.run(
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
        lab_results = {
            item["name"]: item["token_ids"]
            for item in json.loads(completed.stdout)
        }
    except (OSError, subprocess.SubprocessError, json.JSONDecodeError) as error:
        print("Unable to run the lab prompt encoder: {}".format(error), file=sys.stderr)
        if isinstance(error, subprocess.CalledProcessError) and error.stderr:
            print(error.stderr, file=sys.stderr)
        return 3

    try:
        version = get_json(API_BASE + "/version")
        show = post_json(API_BASE + "/show", {"model": MODEL, "verbose": True})
        runner_port = discover_runner_port(args.runner_port)
        runner_base = "http://127.0.0.1:{}".format(runner_port)
        health = get_json(runner_base + "/health")
    except (HTTPError, URLError, OSError, RuntimeError, subprocess.SubprocessError,
            TimeoutError, ValueError, json.JSONDecodeError) as error:
        print("Ollama/runner preflight failed: {}".format(error), file=sys.stderr)
        return 4

    template = show.get("template")
    template_hash = (
        hashlib.sha256(template.encode("utf-8")).hexdigest()
        if isinstance(template, str) else None
    )
    print("Model: {}".format(MODEL))
    print("Ollama version: {}".format(version.get("version", "unknown")))
    print("Template SHA-256: {}".format(template_hash or "missing"))
    print("Runner endpoint: {}/tokenize".format(runner_base))
    print("Runner health: {}".format(json.dumps(health, ensure_ascii=False)))
    print("Tokenization request: add_special=true, parse_special=true.")
    print("Options: no generation; num_ctx is not changed.")

    if version.get("version") != EXPECTED_OLLAMA_VERSION:
        print(
            "Expected Ollama {}, got {}. Refusing to compare.".format(
                EXPECTED_OLLAMA_VERSION, version.get("version")
            ),
            file=sys.stderr,
        )
        return 4
    if template_hash != EXPECTED_TEMPLATE_SHA256:
        print(
            "Loaded template hash {} does not match the pinned calibration hash. "
            "Refusing to compare.".format(template_hash),
            file=sys.stderr,
        )
        return 4

    failures = []
    for case in cases:
        try:
            rendered_prompt = render_explicit_system_user(case["messages"])
            response = post_json(
                runner_base + "/tokenize",
                {
                    "content": rendered_prompt,
                    "add_special": True,
                    "parse_special": True,
                },
            )
        except (HTTPError, URLError, OSError, TimeoutError, ValueError,
                json.JSONDecodeError) as error:
            print("{}: direct runner tokenization failed: {}".format(case["name"], error))
            failures.append({"name": case["name"], "error": str(error)})
            continue

        actual_ids = response.get("tokens")
        expected_ids = lab_results[case["name"]]
        if not isinstance(actual_ids, list) or not all(
            isinstance(token_id, int) for token_id in actual_ids
        ):
            print("{}: runner returned no valid token ID array.".format(case["name"]))
            failures.append({
                "name": case["name"],
                "error": "Runner response did not contain integer tokens",
                "response": response,
            })
            continue

        match = actual_ids == expected_ids
        print(
            "{}: {} | runner={} | lab={}".format(
                case["name"],
                "EXACT MATCH" if match else "MISMATCH",
                len(actual_ids),
                len(expected_ids),
            )
        )
        if not match:
            first_difference = next(
                (
                    index
                    for index, pair in enumerate(zip(actual_ids, expected_ids))
                    if pair[0] != pair[1]
                ),
                min(len(actual_ids), len(expected_ids)),
            )
            failures.append({
                "name": case["name"],
                "first_difference_index": first_difference,
                "runner_count": len(actual_ids),
                "lab_count": len(expected_ids),
                "runner_ids_near_difference": actual_ids[
                    max(0, first_difference - 8):first_difference + 16
                ],
                "lab_ids_near_difference": expected_ids[
                    max(0, first_difference - 8):first_difference + 16
                ],
            })

    if failures:
        print(json.dumps(failures, ensure_ascii=False, indent=2))
        return 1

    print("PASS: exact token-ID parity with the active Ollama llama.cpp runner.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
