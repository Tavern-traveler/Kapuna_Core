#!/usr/bin/env python3
"""Compare Mistral Common, Karina's JS Tekken counter, and live Ollama counts.

Run from the repository root with the bundled Windows environment:
    .\\Tokenizer_Lab\\.venv\\Scripts\\python.exe .\\Tokenizer_Lab\\diagnose_prompt_parity.py

The script sends three tiny, deterministic requests (num_predict=1) to the
configured local Ollama model. It does not change model settings or num_ctx.
"""

from __future__ import annotations

import hashlib
import importlib.metadata
import json
import subprocess
import sys
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from mistral_common.protocol.instruct.messages import SystemMessage, UserMessage
from mistral_common.protocol.instruct.request import ChatCompletionRequest
from mistral_common.tokens.tokenizers.mistral import MistralTokenizer

ROOT = Path(__file__).resolve().parents[1]
TOKENIZER_PATH = ROOT / "Tokenizer_Lab" / "tekken.json"
OLLAMA_URL = "http://127.0.0.1:11434/api/chat"
MODEL = "ministral-3:3b"

SYSTEM_TEXT = "Ты — Карина Хитори, персональный помощник."
USER_TEXT = "Привет! Расскажи о себе."
ALTERNATE_USER_TEXT = "Назови своё имя."
LONG_SYSTEM_TEXT = (
    "Ты — Карина Хитори, персональный помощник. "
    "Твоя задача — помогать пользователю внимательно, честно и последовательно. "
    "Перед выполнением потенциально опасных или необратимых действий проверяй "
    "контекст и необходимые разрешения. Если данных недостаточно, прямо сообщай "
    "об этом и задавай один уточняющий вопрос. Не выдумывай факты, результаты "
    "проверок или возможности инструментов. Сохраняй историю диалога в рамках "
    "переданного контекста, различай подтверждённые сведения и предположения, "
    "а при обнаружении противоречий указывай на них. Отвечай на русском языке, "
    "если пользователь не попросил другой язык.\n"
    "Дополнительное правило: не изменяй настройки модели и не выполняй "
    "внешние действия без соответствующего разрешения."
)
MULTILINE_USER_TEXT = (
    "Проверь, что сообщение с несколькими строками считается корректно.\n"
    "Список требований:\n"
    "- сохрани переносы строк;\n"
    "- учти кириллицу, числа 1234567890 и знаки препинания;\n"
    "- не потеряй символы: ё, —, €, 🙂.\n\n"
    "В конце дай короткий вывод и перечисли обнаруженные ограничения."
)

CASES = [
    {
        "name": "system_plus_user_primary",
        "messages": [
            {"role": "system", "content": SYSTEM_TEXT},
            {"role": "user", "content": USER_TEXT},
        ],
    },
    {
        "name": "system_plus_user_alternate",
        "messages": [
            {"role": "system", "content": SYSTEM_TEXT},
            {"role": "user", "content": ALTERNATE_USER_TEXT},
        ],
    },
    {
        "name": "long_system_plus_user",
        "messages": [
            {"role": "system", "content": LONG_SYSTEM_TEXT},
            {"role": "user", "content": USER_TEXT},
        ],
    },
    {
        "name": "system_plus_multiline_user",
        "messages": [
            {"role": "system", "content": SYSTEM_TEXT},
            {"role": "user", "content": MULTILINE_USER_TEXT},
        ],
    },
    {
        "name": "user_only_model_fallback_control",
        "messages": [{"role": "user", "content": USER_TEXT}],
    },
]

JS_COUNTER = r"""
const path = require('node:path');
const { TekkenV13Tokenizer } = require('./src/llm/tokenizers/tekken-v13');
const tokenizer = new TekkenV13Tokenizer({
  tokenizerPath: path.join(process.cwd(), 'Tokenizer_Lab', 'tekken.json')
});
let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => input += chunk);
process.stdin.on('end', () => {
  const cases = JSON.parse(input);
  const result = cases.map(item => {
    let promptTokens = null;
    let promptError = null;
    try {
      promptTokens = tokenizer.countOllamaMinistral3Prompt(item.messages);
    } catch (error) {
      promptError = error.message;
    }
    return {
      name: item.name,
      promptTokens,
      promptError,
      textTokens: item.messages.map(message => ({
        role: message.role,
        tokens: tokenizer.countText(message.content)
      }))
    };
  });
  process.stdout.write(JSON.stringify(result));
});
"""


def mistral_messages(messages: list[dict[str, str]]):
    converted = []
    for message in messages:
        if message["role"] == "system":
            converted.append(SystemMessage(content=message["content"]))
        elif message["role"] == "user":
            converted.append(UserMessage(content=message["content"]))
        else:
            raise ValueError(f"Unsupported role in diagnostic case: {message['role']}")
    return converted


def mistral_count(tokenizer: MistralTokenizer, messages: list[dict[str, str]]) -> int:
    request = ChatCompletionRequest(messages=mistral_messages(messages))
    return len(tokenizer.encode_chat_completion(request).tokens)


def raw_mistral_text_count(tokenizer: MistralTokenizer, text: str) -> int:
    raw_tokenizer = tokenizer.instruct_tokenizer.tokenizer
    return len(raw_tokenizer.encode(text, bos=False, eos=False))


def ollama_count(messages: list[dict[str, str]]) -> dict:
    payload = {
        "model": MODEL,
        "messages": messages,
        "stream": False,
        "keep_alive": "5m",
        "options": {"num_predict": 1, "temperature": 0},
    }
    request = Request(
        OLLAMA_URL,
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urlopen(request, timeout=120) as response:
            body = json.loads(response.read().decode("utf-8"))
        return {
            "prompt_eval_count": body.get("prompt_eval_count"),
            "eval_count": body.get("eval_count"),
            "done_reason": body.get("done_reason"),
        }
    except HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")
        return {"error": f"HTTP {error.code}: {detail[:1000]}"}
    except (URLError, TimeoutError, OSError, ValueError) as error:
        return {"error": f"Ollama недоступна или вернула некорректный JSON: {error}"}


def main() -> int:
    if not TOKENIZER_PATH.is_file():
        print(f"Не найден Tekken asset: {TOKENIZER_PATH}", file=sys.stderr)
        return 2

    asset_hash = hashlib.sha256(TOKENIZER_PATH.read_bytes()).hexdigest()
    print(f"Model: {MODEL}")
    print(f"Ollama endpoint: {OLLAMA_URL}")
    print(f"mistral_common: {importlib.metadata.version('mistral_common')}")
    print(f"Tekken asset SHA-256: {asset_hash}")
    print("Request options: num_predict=1, temperature=0; num_ctx is not changed.")

    tokenizer = MistralTokenizer.from_file(str(TOKENIZER_PATH))

    try:
        completed = subprocess.run(
            ["node", "-e", JS_COUNTER],
            cwd=ROOT,
            input=json.dumps(CASES, ensure_ascii=False),
            text=True,
            encoding="utf-8",
            errors="strict",
            capture_output=True,
            check=True,
            timeout=30,
        )
        js_results = {item["name"]: item for item in json.loads(completed.stdout)}
    except (OSError, subprocess.SubprocessError, json.JSONDecodeError) as error:
        print(f"Не удалось запустить JS-счётчик: {error}", file=sys.stderr)
        if getattr(error, "stderr", None):
            print(error.stderr, file=sys.stderr)
        return 3

    report = []
    for case in CASES:
        messages = case["messages"]
        mistral_tokens = mistral_count(tokenizer, messages)
        text_breakdown = []
        for index, message in enumerate(messages):
            content = message["content"]
            text_breakdown.append({
                "role": message["role"],
                "mistral_common_text_tokens": raw_mistral_text_count(tokenizer, content),
                "karina_js_text_tokens": js_results[case["name"]]["textTokens"][index]["tokens"],
            })

        report.append({
            "case": case["name"],
            "mistral_common_chat_tokens": mistral_tokens,
            "karina_js_prompt_tokens": js_results[case["name"]]["promptTokens"],
            "karina_js_prompt_error": js_results[case["name"]]["promptError"],
            "text_breakdown": text_breakdown,
            "ollama": ollama_count(messages),
        })

    print("\n=== RESULTS ===")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    print("\nСкрипт завершён. Счётчики prompt_eval_count — фактические ответы Ollama.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
