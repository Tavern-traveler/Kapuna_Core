#!/usr/bin/env python3
"""Compare all 343 lab compatibility-regex tokenizations with the live Ollama runner.

Run from the repository root while ministral-3:3b is loaded:
    .\\Tokenizer_Lab\\.venv\\Scripts\\python.exe .\\Tokenizer_Lab\\diagnose_llama_runner_343_parity.py

The reference is the active llama.cpp runner's /tokenize endpoint, not
/api/generate's deprecated context field and not Mistral Common's original
Tekken pre-tokenizer. The native lab path uses the pinned b10242 Unicode tables,
the platform std::regex branch, and the calibrated Tekken BPE assets.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor, as_completed
from urllib.error import HTTPError, URLError

import diagnose_pretokenizer_cpp_std_regex as native_diag
from diagnose_prompt_parity import MODEL, OLLAMA_URL, ROOT
from diagnose_ollama_token_id_parity import (
    EXPECTED_OLLAMA_VERSION,
    discover_runner_port,
    get_json,
    post_json,
)

API_BASE = OLLAMA_URL.rsplit("/", 1)[0]
EXPECTED_TEKKEN_SHA256 = "600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843"
EXPECTED_MERGES_SHA256 = "7663c1c25db059ed473ab21d85ba53f3df50c48747296737990f0cfabe58ae30"


def build_native_reference():
    tekken_sha = hashlib.sha256(native_diag.ASSET.read_bytes()).hexdigest()
    merges_path = native_diag.LAB / "ollama-ministral-3-3b-merges.json"
    merges_sha = hashlib.sha256(merges_path.read_bytes()).hexdigest()
    if tekken_sha != EXPECTED_TEKKEN_SHA256:
        raise RuntimeError("Tekken asset SHA-256 mismatch: " + tekken_sha)
    if merges_sha != EXPECTED_MERGES_SHA256:
        raise RuntimeError("Merge table SHA-256 mismatch: " + merges_sha)
    cases = native_diag.corpus.build_corpus()
    prepared = native_diag.run_node(native_diag.PREPARE_JS, cases)
    with tempfile.TemporaryDirectory(prefix="tekken-live-runner-") as directory:
        executable, compiler = native_diag.compile_harness(
            native_diag.Path(directory)
        )
        native_input = "".join(
            item["text_utf8_hex"] + "\t" + item["regex_hex"] + "\n"
            for item in prepared
        )
        completed = native_diag.subprocess.run(
            [str(executable)],
            cwd=ROOT,
            input=native_input,
            text=True,
            encoding="ascii",
            errors="strict",
            capture_output=True,
            check=True,
            timeout=180,
        )
        rows = completed.stdout.splitlines()
        if len(rows) != len(prepared):
            raise RuntimeError(
                "Native harness returned {} rows for {} cases.".format(
                    len(rows), len(prepared)
                )
            )
        encoded_input = []
        for item, row in zip(prepared, rows, strict=True):
            lengths = [int(value) for value in row.split(",") if value]
            encoded_input.append({
                "name": item["name"],
                "text": item["text"],
                "lengths": lengths,
            })
        encoded = native_diag.run_node(
            native_diag.ENCODE_CPP_PIECES_JS, encoded_input
        )
    return cases, encoded, compiler


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--runner-port", type=int, help="Explicit llama.cpp runner port.")
    parser.add_argument(
        "--workers",
        type=int,
        default=6,
        help="Concurrent local /tokenize requests (default: 6).",
    )
    args = parser.parse_args()
    if args.workers < 1 or args.workers > 16:
        print("--workers must be between 1 and 16.", file=sys.stderr)
        return 2

    try:
        version = get_json(API_BASE + "/version")
        running = get_json(API_BASE + "/ps")
        loaded = [
            item for item in running.get("models", [])
            if item.get("name") == MODEL or item.get("model") == MODEL
        ]
        if version.get("version") != EXPECTED_OLLAMA_VERSION:
            raise RuntimeError(
                "Expected Ollama {}, got {}.".format(
                    EXPECTED_OLLAMA_VERSION, version.get("version")
                )
            )
        if not loaded:
            raise RuntimeError(
                "{} is not listed by /api/ps. Load it first with "
                "'ollama run {}'.".format(MODEL, MODEL)
            )
        runner_port = discover_runner_port(args.runner_port)
        runner_base = "http://127.0.0.1:{}".format(runner_port)
        health = get_json(runner_base + "/health")
    except Exception as error:  # noqa: BLE001 - diagnostic reports all preflight failures
        print("Ollama runner preflight failed: {}".format(error), file=sys.stderr)
        return 3

    print("Model: {}".format(MODEL))
    print("Ollama version: {}".format(version.get("version")))
    print("Loaded model entries: {}".format(len(loaded)))
    print("Runner: {}".format(runner_base))
    print("Runner health: {}".format(json.dumps(health, ensure_ascii=False)))
    print("Reference endpoint: POST /tokenize (add_special=false, parse_special=true)")
    print("num_ctx is not read or modified.")

    try:
        cases, encoded, compiler = build_native_reference()
    except Exception as error:  # noqa: BLE001
        print("Native reference preparation failed: {}".format(error), file=sys.stderr)
        return 4

    print("Tekken asset SHA-256: {}".format(EXPECTED_TEKKEN_SHA256))
    print("Merge table SHA-256: {}".format(EXPECTED_MERGES_SHA256))
    print("Native compiler: {}".format(compiler))
    print("Diagnostic corpus: {}".format(len(cases)))

    def tokenize_case(index: int, case: dict) -> tuple[int, dict]:
        response = post_json(
            runner_base + "/tokenize",
            {
                "content": case["text"],
                "add_special": False,
                "parse_special": True,
            },
        )
        token_ids = response.get("tokens")
        if not isinstance(token_ids, list) or not all(
            isinstance(token_id, int) for token_id in token_ids
        ):
            raise RuntimeError(
                "{}: runner returned an invalid token array: {}".format(
                    case["name"], response
                )
            )
        return index, {
            "name": case["name"],
            "token_ids": token_ids,
        }

    live_results: list[dict | None] = [None] * len(cases)
    errors = []
    with ThreadPoolExecutor(max_workers=args.workers) as executor:
        futures = {
            executor.submit(tokenize_case, index, case): (index, case)
            for index, case in enumerate(cases)
        }
        for future in as_completed(futures):
            index, case = futures[future]
            try:
                result_index, result = future.result()
                live_results[result_index] = result
            except Exception as error:  # noqa: BLE001
                errors.append({"case": case["name"], "error": str(error)})

    if errors:
        print(json.dumps(errors, ensure_ascii=False, indent=2))
        return 5

    mismatches = []
    exact = 0
    for case, lab_result, live_result in zip(
        cases, encoded, live_results, strict=True
    ):
        assert live_result is not None
        expected_ids = lab_result["token_ids"]
        actual_ids = live_result["token_ids"]
        if actual_ids == expected_ids:
            exact += 1
        else:
            first_difference = next(
                (
                    index
                    for index, pair in enumerate(zip(actual_ids, expected_ids))
                    if pair[0] != pair[1]
                ),
                min(len(actual_ids), len(expected_ids)),
            )
            mismatches.append({
                "case": case["name"],
                "text": case["text"],
                "runner_count": len(actual_ids),
                "native_lab_count": len(expected_ids),
                "first_difference_index": first_difference,
                "runner_ids_near_difference": actual_ids[
                    max(0, first_difference - 8):first_difference + 16
                ],
                "native_lab_ids_near_difference": expected_ids[
                    max(0, first_difference - 8):first_difference + 16
                ],
                "native_lab_pieces": lab_result["pieces"],
            })

    print(json.dumps({
        "cases": len(cases),
        "exact_token_id_matches": exact,
        "mismatches": len(mismatches),
        "runner_endpoint": runner_base + "/tokenize",
        "native_compiler": compiler,
    }, ensure_ascii=False, indent=2))
    if mismatches:
        print("\n=== FIRST 25 MISMATCHES ===")
        print(json.dumps(mismatches[:25], ensure_ascii=False, indent=2))
        return 1

    print("PASS: exact token-ID parity for all 343 cases against the active Ollama runner.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
