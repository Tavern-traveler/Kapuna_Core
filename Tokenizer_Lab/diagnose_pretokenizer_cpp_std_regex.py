#!/usr/bin/env python3
"""Compare the pinned llama.cpp b10242 std::regex fallback with Mistral Common.

The category-collapse stage is prepared in JavaScript using the same diagnostic
mapping as diagnose_pretokenizer_collapsed.py. The actual regex matching is
performed by a native C++ std::regex harness, using the platform-specific flags
from llama.cpp b10242 (MSVC on Windows; optimize|nosubs elsewhere).

Run from repository root:
  .\Tokenizer_Lab\.venv\Scripts\python.exe .\Tokenizer_Lab\diagnose_pretokenizer_cpp_std_regex.py

A C++17 compiler is required. No Ollama requests or production changes are made.
"""
from __future__ import annotations

import hashlib
import importlib.metadata
import json
import os
import shlex
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from mistral_common.tokens.tokenizers.mistral import MistralTokenizer
import diagnose_token_id_parity as corpus

ROOT = Path(__file__).resolve().parents[1]
LAB = ROOT / "Tokenizer_Lab"
ASSET = LAB / "tekken.json"
CPP_SOURCE = LAB / "tekken-std-regex-harness.cpp"
CPP_EXE_NAME = "tekken-std-regex-harness.exe" if os.name == "nt" else "tekken-std-regex-harness"

PREPARE_JS = r"""
const fs = require('node:fs');
const { TEKKEN_LLAMA_CPP_PATTERN } = require('./Tokenizer_Lab/tekken-bpe-lab.cjs');
const marksNeedle = '[\\p{L}]';
const marksOccurrences = TEKKEN_LLAMA_CPP_PATTERN.split(marksNeedle).length - 1;
if (marksOccurrences !== 4) {
  throw new Error('Expected four letter lookaheads in pinned b10242 regex; found ' + marksOccurrences);
}
const CATEGORY = {
  number: { marker: '\u00D1', ascii: '0-9' },
  letter: { marker: '\u00D2', ascii: 'A-Za-z' },
  mark: { marker: '\u00D4', ascii: '' }
};
const tests = {
  number: /^\p{N}$/u,
  letter: /^\p{L}$/u,
  mark: /^\p{M}$/u,
  whitespace: /^\p{White_Space}$/u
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
      output += '['; insideClass = true; continue;
    }
    if (insideClass && character === ']' && pattern[i - 1] !== '\\') {
      output += ']'; insideClass = false; continue;
    }
    if (character === '\\' && pattern[i + 1] === 'p' && pattern[i + 2] === '{') {
      const closing = pattern.indexOf('}', i + 3);
      if (closing !== -1 && closing <= i + 10) {
        const property = pattern.slice(i, closing + 1);
        const info = CATEGORY[property === '\\p{N}' ? 'number'
          : property === '\\p{L}' || property === '\\p{Lu}' ||
            property === '\\p{Ll}' || property === '\\p{Lt}' ||
            property === '\\p{Lm}' || property === '\\p{Lo}' ? 'letter'
          : property === '\\p{M}' ? 'mark' : ''];
        if (info) {
          if (!insideClass) output += '[';
          output += info.marker + info.ascii;
          if (!insideClass) output += ']';
          i = closing; continue;
        }
      }
    }
    output += character;
  }
  if (insideClass) throw new Error('Unclosed character class in collapsed regex.');
  return output;
}
function byteHex(value) {
  let out = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code > 255) throw new Error('Collapsed data contains a code unit above 0xFF.');
    out += code.toString(16).padStart(2, '0');
  }
  return out;
}
let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => input += chunk);
process.stdin.on('end', () => {
  const cases = JSON.parse(input);
  const pattern = collapsePattern(TEKKEN_LLAMA_CPP_PATTERN);
  const output = cases.map(item => {
    const collapsed = collapseText(item.text);
    if (collapsed.length !== Array.from(item.text).length) {
      throw new Error('Collapsed representation length mismatch for ' + item.name);
    }
    return {
      name: item.name,
      text: item.text,
      collapsed_hex: byteHex(collapsed),
      regex_hex: byteHex(pattern)
    };
  });
  process.stdout.write(JSON.stringify(output));
});
"""

ENCODE_CPP_PIECES_JS = r"""
const { TekkenBpeLab } = require('./Tokenizer_Lab/tekken-bpe-lab.cjs');
const tokenizer = new TekkenBpeLab();
let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => input += chunk);
process.stdin.on('end', () => {
  const cases = JSON.parse(input);
  const output = cases.map(item => {
    const chars = Array.from(item.text);
    let offset = 0;
    const pieces = item.lengths.map(length => {
      const piece = chars.slice(offset, offset + length).join('');
      offset += length;
      return piece;
    });
    if (offset !== chars.length) {
      throw new Error('C++ offsets do not reconstruct ' + item.name +
        ': consumed ' + offset + ' of ' + chars.length);
    }
    const tokenIds = pieces.flatMap(piece =>
      tokenizer.encodeTextWithPattern(piece, '[\\s\\S]+')
    );
    return { name: item.name, pieces, token_ids: tokenIds };
  });
  process.stdout.write(JSON.stringify(output));
});
"""


def run_node(source: str, payload: object) -> object:
    completed = subprocess.run(
        ["node", "-e", source],
        cwd=ROOT,
        input=json.dumps(payload, ensure_ascii=False),
        text=True,
        encoding="utf-8",
        errors="strict",
        capture_output=True,
        check=True,
        timeout=120,
    )
    return json.loads(completed.stdout)


def compile_harness(temp_dir: Path) -> tuple[Path, str]:
    if not CPP_SOURCE.is_file():
        raise FileNotFoundError("Missing C++ harness: {}".format(CPP_SOURCE))
    executable = temp_dir / CPP_EXE_NAME
    configured = os.environ.get("CXX")
    compiler = configured or next(
        (candidate for candidate in ("cl", "clang++", "g++", "c++")
         if shutil.which(candidate)),
        None,
    )
    if not compiler:
        raise RuntimeError(
            "No C++17 compiler found. Install Visual Studio C++ Build Tools and "
            "run from Developer PowerShell, or set CXX to cl, clang++, or g++."
        )

    compiler_name = Path(shlex.split(compiler)[0]).name.lower()
    if compiler_name in ("cl", "cl.exe"):
        command = shlex.split(compiler) + [
            "/nologo", "/std:c++17", "/EHsc", "/O2",
            str(CPP_SOURCE), "/Fe:" + str(executable),
        ]
    else:
        command = shlex.split(compiler) + [
            "-std=c++17", "-O2", str(CPP_SOURCE), "-o", str(executable),
        ]
    built = subprocess.run(
        command, cwd=ROOT, text=True, encoding="utf-8",
        errors="replace", capture_output=True, timeout=120,
    )
    if built.returncode != 0:
        raise RuntimeError(
            "C++ harness compilation failed:\n{}\n{}".format(
                built.stdout, built.stderr
            )
        )
    return executable, compiler


def main() -> int:
    if not ASSET.is_file():
        print("Missing Tekken asset: {}".format(ASSET), file=sys.stderr)
        return 2

    cases = corpus.build_corpus()
    try:
        prepared = run_node(PREPARE_JS, cases)
        with tempfile.TemporaryDirectory(prefix="tekken-regex-") as directory:
            executable, compiler = compile_harness(Path(directory))
            native_input = "".join(
                item["collapsed_hex"] + "\t" + item["regex_hex"] + "\n"
                for item in prepared
            )
            native = subprocess.run(
                [str(executable)],
                cwd=ROOT,
                input=native_input,
                text=True,
                encoding="ascii",
                errors="strict",
                capture_output=True,
                check=True,
                timeout=120,
            )
            length_rows = native.stdout.splitlines()
            if len(length_rows) != len(prepared):
                raise RuntimeError(
                    "C++ harness returned {} rows for {} cases.".format(
                        len(length_rows), len(prepared)
                    )
                )
            encoded_input = []
            for item, row in zip(prepared, length_rows, strict=True):
                lengths = [int(value) for value in row.split(",") if value]
                if not lengths and item["collapsed_hex"]:
                    raise RuntimeError("C++ harness returned no pieces for " + item["name"])
                encoded_input.append({
                    "name": item["name"],
                    "text": item["text"],
                    "lengths": lengths,
                })
            encoded = run_node(ENCODE_CPP_PIECES_JS, encoded_input)
    except (OSError, subprocess.SubprocessError, json.JSONDecodeError,
            RuntimeError, ValueError) as error:
        print("Native std::regex diagnostic failed: {}".format(error), file=sys.stderr)
        return 3

    tokenizer = MistralTokenizer.from_file(str(ASSET))
    reference = tokenizer.instruct_tokenizer.tokenizer
    mismatches = []
    exact = 0
    for case, actual in zip(cases, encoded, strict=True):
        expected_ids = [
            int(token_id)
            for token_id in reference.encode(case["text"], bos=False, eos=False)
        ]
        if actual["token_ids"] == expected_ids:
            exact += 1
        else:
            mismatches.append({
                "case": case["name"],
                "text": case["text"],
                "reference_count": len(expected_ids),
                "cpp_std_regex_count": len(actual["token_ids"]),
                "first_reference_ids": expected_ids[:40],
                "first_cpp_ids": actual["token_ids"][:40],
                "cpp_pieces": actual["pieces"],
            })

    print("=== PINNED B10242 NATIVE std::regex DIFFERENTIAL ===")
    print("mistral-common: {}".format(importlib.metadata.version("mistral_common")))
    print("C++ compiler: {}".format(compiler))
    print("Platform regex flags: {}".format(
        "ECMAScript (MSVC branch)" if os.name == "nt"
        else "optimize|nosubs (non-MSVC branch)"
    ))
    print("Tekken asset SHA-256: {}".format(
        hashlib.sha256(ASSET.read_bytes()).hexdigest()
    ))
    print(json.dumps({
        "cases": len(cases),
        "cpp_std_regex_exact": exact,
        "cpp_std_regex_mismatches": len(mismatches),
    }, ensure_ascii=False, indent=2))
    if mismatches:
        print("\n=== FIRST 25 MISMATCHES ===")
        print(json.dumps(mismatches[:25], ensure_ascii=False, indent=2))
        return 1

    print("PASS: native std::regex path matches Mistral Common on all cases.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
