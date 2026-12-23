# Kapuna_Core Model-Agnostic Preparation Patch

**Target base:** `main` at `1f5a72ff7bfe96f9b9b6b5ffcdfc636ea205e4f9`  
**Date:** 2026-12-20  
**Type:** Overlay patch; not a full repository export.

### Purpose

Prepare Kapuna_Core to test and later connect different LLM models without binding the core to Phi-4-mini or any other model family. The core remains provider-independent; protocol differences belong in adapters.

### Included

- An Ollama `/api/chat` adapter for any installed compatible text model selected by its exact trusted tag.
- An OpenAI-compatible `/v1/chat/completions` adapter for compatible local servers and HTTPS endpoints.
- A shared bounded HTTP response reader; numeric loopback-only HTTP for Ollama; HTTPS or numeric loopback HTTP for OpenAI-compatible endpoints; no remote plaintext HTTP.
- API key values are never stored in JSON; OpenAI-compatible configuration contains only an environment-variable name.
- Both network adapters are text-only and reject tool calls.
- The default LLM and all real providers remain disabled; adapter registration makes no network request.
- Bilingual provider/model compatibility and setup documentation, the repository file index, and regression tests were updated.

### Not included

Native Anthropic/Gemini adapters, streaming, vision, embeddings, automatic retries, provider tool calling, model benchmarking through Kapuna_Core, and real model activation. These require later explicit stages.

### Verification

**Superseded status:** This file records an earlier overlay checkpoint. The later complete source snapshot in `Kapuna_Core_Last` includes the reliability fix and passed 569/569 tests locally on Windows and Linux; fresh GitHub CI was still pending at the time of that snapshot.

- All JavaScript files in the reconstructed recovery working copy passed `node --check`.
- 565/565 tests passed on the reconstructed recovery working copy after overlaying the patch and synchronizing `config/permissions.json` from current `main`. This was not an exact current-main checkout.
- `npm ci` could not complete because outbound network/DNS access was unavailable. No dependencies were added.
- Fresh tests on exact `main`, the bilingual documentation guard, and Ubuntu/Windows CI remained release gates.

### Safety

No model is downloaded, imported, or invoked by this patch. No API key or credential is added. This preparation itself did not create a commit, push, branch, or pull request.

### Apply

Apply these files over a clean checkout of the exact target base commit. Review the diff, run `npm ci`, `npm test`, and cross-platform CI before publication. Do not apply this overlay to r7; r7 is a recovery snapshot, not the target base.
