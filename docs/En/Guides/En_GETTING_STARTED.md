# Getting Started

### Project status

Kapuna_Core is an experimental assistant core, not a finished consumer application. It is being prepared for a future LLM provider connection. **No real LLM provider is connected at this stage.** The default configuration keeps LLM features disabled.

### Requirements

- Windows, Linux, or macOS.
- Node.js 22 or later.
- npm (installed with Node.js).
- A terminal such as PowerShell, Windows Terminal, or a shell on Linux/macOS.

### Setup

1. Download or clone the repository.
2. Open a terminal in the project directory.
3. Install the exact dependencies from the lockfile:

```sh
npm ci
```

4. Run the test suite:

```sh
npm test
```

5. Start the core with the default safe configuration:

```sh
npm start
```

The default `config/llm.json` has `enabled: false`. Starting the core does not connect to a real model or make an LLM network request.

### Local mock profile

For development and tests only, an explicit local mock profile is available:

```sh
npm run start:mock
```

This profile uses the built-in Mock provider. It is not a real language model and does not require an API key or network connection. The ordinary `npm start` command remains disabled by default.

### Useful commands

- `npm test` — run automated tests.
- `npm start` — start with the safe default configuration (LLM disabled).
- `npm run start:mock` — explicitly start with the local Mock profile.

### Before changing configuration

Read [Configuration and secret handling](../../../config/README.md) and [Safety notes](../../../SAFETY.md). Never commit API keys, passwords, access tokens, private logs, or personal runtime memory.
