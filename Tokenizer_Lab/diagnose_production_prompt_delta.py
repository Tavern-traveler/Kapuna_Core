#!/usr/bin/env python3
"""Compare production prompt counts with lab token IDs and the live Ollama runner.

Run from the repository root on Windows:
    .\Tokenizer_Lab\.venv\Scripts\python.exe .\Tokenizer_Lab\diagnose_production_prompt_delta.py
    .\Tokenizer_Lab\.venv\Scripts\python.exe .\Tokenizer_Lab\diagnose_production_prompt_delta.py --runner-port 62345

The lab encoder is a verified proxy for the pinned Ollama runner, not the
production tokenizer. The production module intentionally exposes counts only.
This script does not call /api/chat or generate tokens, and never changes num_ctx.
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
TARGET_CASE_NAMES = ("long_system_plus_user", "system_plus_multiline_user")

# The lab module returns token IDs; the production module returns counts only.
# Both modules are loaded read-only by this harness.
JS_HARNESS = r"""
const path = require('node:path');
const { TekkenBpeLab } = require('./Tokenizer_Lab/tekken-bpe-lab.cjs');
const { TekkenV13Tokenizer } = require('./src/llm/tokenizers/tekken-v13');

const lab = new TekkenBpeLab();
const production = new TekkenV13Tokenizer({
  tokenizerPath: path.join(process.cwd(), 'Tokenizer_Lab', 'tekken.json')
});
const specialFraming = '<s>[SYSTEM_PROMPT][/SYSTEM_PROMPT][INST][/INST]';

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => input += chunk);
process.stdin.on('end', () => {
  const cases = JSON.parse(input);
  const output = cases.map(item => {
    const systemBody = item.messages[0].content;
    const userBody = item.messages[1].content;
    const labPromptIds = lab.encodeOllamaMinistral3Prompt(item.messages);
    const productionPromptCount = production.countOllamaMinistral3Prompt(item.messages);
    return {
      name: item.name,
      labPromptIds,
      labSystemBodyCount: lab.countText(systemBody),
      labUserBodyCount: lab.countText(userBody),
      labTerminalLfCount: lab.countText('\n'),
      labSpecialFramingCount: lab.encodeRenderedText(specialFraming).length,
      productionPromptCount,
      productionSystemBodyCount: production.countText(systemBody),
      productionUserBodyCount: production.countText(userBody),
      productionTerminalLfCount: production.countText('\n')
    };
  });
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
    """Same pinned renderer as diagnose_ollama_token_id_parity.py; no BOS."""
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
            previous["content"] += "\n\n" + message["content"]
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
    # llama.cpp because add_special=true; it is not literal prompt text.
    return "".join(rendered) + "\n"


def discover_runner_port(explicit_port: int | None) -> int:
    if explicit_port is not None:
        if not 1 <= explicit_port <= 65535:
            raise ValueError("--runner-port must be between 1 and 65535.")
        return explicit_port
    if sys.platform != "win32":
        raise RuntimeError(
            "Automatic runner-port discovery is supported on Windows only. "
            "Pass --runner-port if you know the local llama-server port."
        )

    command = (
        "$p = Get-CimInstance Win32_Process | "
        "Where-Object { $_.CommandLine -match '(?i)ollama' -and "
        "$_.CommandLine -match '\\brunner\\b' } | "
        "Select-Object ProcessId, Name, CommandLine; "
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
            "No active Ollama runner process was found in Windows process command lines. "
            "An 'ollama run' client process alone does not prove that a runner is listening. "
            "Check that the model is loaded, then pass --runner-port only for a live runner port."
        )
    processes = json.loads(raw)
    if isinstance(processes, dict):
        processes = [processes]

    candidates = []
    for process in processes:
        command_line = process.get("CommandLine") or ""
        match = re.search(r"(?:^|\s)--port(?:\s+|=)(\d+)(?:\s|$)", command_line)
        if match:
            candidates.append(int(match.group(1)))
    unique_ports = sorted(set(candidates))
    if len(unique_ports) != 1:
        raise RuntimeError(
            "Could not identify one unambiguous Ollama runner port. "
            "Discovered ports: {}. Pass --runner-port explicitly.".format(unique_ports)
        )
    return unique_ports[0]


def first_difference(left: list[int], right: list[int]) -> int | None:
    for index, (left_id, right_id) in enumerate(zip(left, right)):
        if left_id != right_id:
            return index
    if len(left) != len(right):
        return min(len(left), len(right))
    return None


def print_id_comparison(label: str, ollama_ids: list[int], lab_ids: list[int]) -> bool:
    mismatch = first_difference(ollama_ids, lab_ids)
    if mismatch is None:
        print("{}: EXACT MATCH ({} IDs)".format(label, len(ollama_ids)))
        print("  First differing index: none")
        return True

    print("{}: MISMATCH (Ollama={} IDs, lab={} IDs)".format(
        label, len(ollama_ids), len(lab_ids)
    ))
    print("  First differing index: {}".format(mismatch))
    start = max(0, mismatch - 8)
    end = mismatch + 9
    print("  Ollama IDs [{}:{}]: {}".format(start, end, ollama_ids[start:end]))
    print("  Lab IDs    [{}:{}]: {}".format(start, end, lab_ids[start:end]))
    return False


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="backslashreplace")

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--runner-port",
        type=int,
        help="Explicit local llama.cpp runner port (auto-discovered on Windows by default).",
    )
    args = parser.parse_args()

    cases_by_name = {item["name"]: item for item in CASES}
    missing = [name for name in TARGET_CASE_NAMES if name not in cases_by_name]
    if missing:
        print("Required prompt fixtures are missing: {}".format(", ".join(missing)), file=sys.stderr)
        return 2
    cases = [cases_by_name[name] for name in TARGET_CASE_NAMES]
    for case in cases:
        messages = case["messages"]
        if (
            len(messages) != 2
            or messages[0].get("role") != "system"
            or messages[1].get("role") != "user"
        ):
            print("{} does not have the expected explicit System/User shape.".format(
                case["name"]
            ), file=sys.stderr)
            return 2

    version_url = API_BASE + "/version"
    try:
        version = get_json(version_url)
    except (
        HTTPError, URLError, OSError, TimeoutError, ValueError, json.JSONDecodeError
    ) as error:
        print(
            "Ollama version check failed (GET {}): {}".format(version_url, error),
            file=sys.stderr,
        )
        return 3

    version_value = version.get("version") if isinstance(version, dict) else None
    print("Model: {}".format(MODEL))
    print("Ollama API base: {}".format(API_BASE))
    print("Ollama version: {}".format(version_value or "unknown"))
    if version_value != EXPECTED_OLLAMA_VERSION:
        print(
            "Expected Ollama {}, got {}. Refusing to compare.".format(
                EXPECTED_OLLAMA_VERSION, version_value
            ),
            file=sys.stderr,
        )
        return 4

    show_url = API_BASE + "/show"
    try:
        show = post_json(show_url, {"model": MODEL, "verbose": True})
    except (
        HTTPError, URLError, OSError, TimeoutError, ValueError, json.JSONDecodeError
    ) as error:
        print(
            "Ollama model/template check failed (POST {}): {}".format(show_url, error),
            file=sys.stderr,
        )
        return 3

    template = show.get("template") if isinstance(show, dict) else None
    template_hash = (
        hashlib.sha256(template.encode("utf-8")).hexdigest()
        if isinstance(template, str) else None
    )
    print("Template SHA-256: {}".format(template_hash or "missing"))
    if template_hash != EXPECTED_TEMPLATE_SHA256:
        print(
            "Template SHA-256 {} does not match pinned value {}. Refusing to compare.".format(
                template_hash, EXPECTED_TEMPLATE_SHA256
            ),
            file=sys.stderr,
        )
        return 4

    try:
        runner_port = discover_runner_port(args.runner_port)
    except (
        RuntimeError, OSError, subprocess.SubprocessError, TimeoutError,
        ValueError, json.JSONDecodeError
    ) as error:
        print("Ollama runner discovery failed: {}".format(error), file=sys.stderr)
        return 3

    runner_base = "http://127.0.0.1:{}".format(runner_port)
    health_url = runner_base + "/health"
    try:
        health = get_json(health_url)
    except (
        HTTPError, URLError, OSError, TimeoutError, ValueError, json.JSONDecodeError
    ) as error:
        print(
            "Ollama runner health check failed (GET {}): {}".format(health_url, error),
            file=sys.stderr,
        )
        return 3

    print("Runner endpoint: {}/tokenize".format(runner_base))
    print("Runner health: {}".format(json.dumps(health, ensure_ascii=True)))
    print("Tokenization request: add_special=true, parse_special=true")
    print("Network scope: local 127.0.0.1 only; no /api/chat, no generation, no num_ctx change.")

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
            timeout=90,
        )
        harness_results = {
            item["name"]: item for item in json.loads(completed.stdout)
        }
    except (
        OSError, subprocess.SubprocessError, json.JSONDecodeError, KeyError, TypeError
    ) as error:
        print("Unable to run the read-only lab/production Node harness: {}".format(
            error
        ), file=sys.stderr)
        if isinstance(error, subprocess.CalledProcessError) and error.stderr:
            print(error.stderr, file=sys.stderr)
        return 5

    failures = []
    for case in cases:
        name = case["name"]
        messages = case["messages"]
        rendered_prompt = render_explicit_system_user(messages)
        harness = harness_results.get(name)
        if not isinstance(harness, dict):
            print("{}: missing Node harness result.".format(name), file=sys.stderr)
            failures.append(name)
            continue

        try:
            response = post_json(
                runner_base + "/tokenize",
                {
                    "content": rendered_prompt,
                    "add_special": True,
                    "parse_special": True,
                },
            )
        except (HTTPError, URLError, OSError, TimeoutError, ValueError, json.JSONDecodeError) as error:
            print("{}: runner /tokenize failed: {}".format(name, error), file=sys.stderr)
            failures.append(name)
            continue

        ollama_ids = response.get("tokens")
        lab_ids = harness.get("labPromptIds")
        if (
            not isinstance(ollama_ids, list)
            or not all(type(token_id) is int for token_id in ollama_ids)
            or not isinstance(lab_ids, list)
            or not all(type(token_id) is int for token_id in lab_ids)
        ):
            print("{}: invalid token-ID array in runner or Node harness response.".format(
                name
            ), file=sys.stderr)
            failures.append(name)
            continue

        production_count = harness.get("productionPromptCount")
        if type(production_count) is not int:
            print("{}: production counter did not return an integer.".format(name), file=sys.stderr)
            failures.append(name)
            continue

        print("\n" + "=" * 78)
        print("FIXTURE: {}".format(name))
        print("Rendered prompt (escaped): {}".format(
            json.dumps(rendered_prompt, ensure_ascii=True)
        ))
        print("Rendered prompt UTF-8 bytes (hex): {}".format(
            rendered_prompt.encode("utf-8").hex(" ")
        ))
        print("Prompt parts:")
        print("  System body: {}".format(json.dumps(messages[0]["content"], ensure_ascii=True)))
        print("  User body: {}".format(json.dumps(messages[1]["content"], ensure_ascii=True)))
        print("  Literal template framing: [SYSTEM_PROMPT][/SYSTEM_PROMPT][INST][/INST] + terminal LF (0x0A byte)")
        print("  BOS: added by runner via add_special=true; not literal prompt bytes")
        print("Ollama token IDs ({}): {}".format(len(ollama_ids), ollama_ids))
        print("Lab token IDs ({}): {}".format(len(lab_ids), lab_ids))
        print("Production prompt count: {}".format(production_count))
        print("Production count - lab ID length: {:+d}".format(
            production_count - len(lab_ids)
        ))

        if not print_id_comparison(name + " lab-vs-Ollama", ollama_ids, lab_ids):
            failures.append(name)

        part_rows = (
            (
                "system body",
                harness["labSystemBodyCount"],
                harness["productionSystemBodyCount"],
            ),
            (
                "user body",
                harness["labUserBodyCount"],
                harness["productionUserBodyCount"],
            ),
            (
                "terminal LF (ordinary template bytes)",
                harness["labTerminalLfCount"],
                harness["productionTerminalLfCount"],
            ),
        )
        print("Part breakdown (delta = production countText - lab ID length):")
        for label, lab_count, production_count_text in part_rows:
            print(
                "  {}: lab IDs={} | production countText={} | delta={:+d}".format(
                    label, lab_count, production_count_text,
                    production_count_text - lab_count
                )
            )

        lab_special_framing = harness["labSpecialFramingCount"]
        lab_framing_derived = (
            len(lab_ids)
            - harness["labSystemBodyCount"]
            - harness["labUserBodyCount"]
            - harness["labTerminalLfCount"]
        )
        production_framing_derived = (
            production_count
            - harness["productionSystemBodyCount"]
            - harness["productionUserBodyCount"]
            - harness["productionTerminalLfCount"]
        )
        print(
            "  special template framing (BOS + 4 control markers): "
            "lab IDs={} | production countText=n/a (special tokens); "
            "production prompt overhead={} (derived) | delta={:+d}".format(
                lab_special_framing,
                production_framing_derived,
                production_framing_derived - lab_special_framing
            )
        )
        if lab_framing_derived != lab_special_framing:
            print(
                "  WARNING: lab framing decomposition mismatch: derived={}, explicit={}".format(
                    lab_framing_derived, lab_special_framing
                ),
                file=sys.stderr,
            )
            failures.append(name)

    if failures:
        print("\nDIAGNOSTIC FAILED: {}".format(", ".join(sorted(set(failures)))))
        return 1

    print("\nPASS: lab prompt IDs exactly match the active Ollama runner for both fixtures.")
    print("Production count deltas are measurements only; they are not fixed or closed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
