# ADR: separate speech recognition and synthesis modules (STT/TTS)

## 2026-12-25 — voice-approval boundary clarification

The conditional section below about possible voice confirmation records requirements for a separate future decision only; it does not authorize implementation. Under the shared [Client Surface Interaction Contract](../Architecture/En_CLIENT_SURFACE_INTERACTION_CONTRACT.md), a voice front-end is outside v1, and a spoken phrase is not approval for a consequential action. STT may provide only ordinary untrusted user input; TTS may speak only explicitly requested response text. Any consideration of voice approval after v1 requires a separate ADR and threat/security/accessibility review; voice approval must not be implemented before then.


[Русская версия](../../../Ru/Technical/Audio/Ru_AUDIO_STT_TTS_DESIGN.md)

## Status and scope

**Status:** Stage 10 design decision recorded; an isolated placeholder skeleton has been added. Real audio integration remains deferred. This ADR defines architectural requirements for future STT (speech-to-text) and TTS (text-to-speech) modules for Karina_Core / Kapuna_Core. It does not describe an existing feature and does not authorize implementation.

STT and TTS are two separate optional modules. Each must have its own enable/disable state, lifecycle, and independent configuration. Disabling one must not require disabling the other. Both remain optional relative to the core runtime.

This ADR covers speech recognition and synthesis only. Music generation, sound effects, and other audio capabilities require separate design work.

## Default state and explicit control

Only placeholder skeleton modules have been added; real speech recognition and synthesis are not integrated. The separate `config/audio.template.json` sets `enabled: false`, with independent `stt.enabled: false` and `tts.enabled: false` and `provider: null`. This template is not loaded by the runtime, does not modify `config/llm.json`, and cannot enable services automatically.

- The microphone does not start automatically when the application launches.
- The system does not record in the background, listen continuously, or capture audio through a wake word.
- Model responses are not spoken automatically.
- The user must explicitly enable the required module and then invoke its action: start capture or request speech output. A voice-replies mode is allowed only after a separate explicit opt-in.
- The user can disable STT or TTS at any time; disabling one module does not change the state of the other.

The audio configuration is a separate opt-in template, not an active configuration. No loader, commands, actions, or environment variables are added.

## STT — speech-to-text

Future STT should use a local service — for example, Whisper or a compatible implementation — in a separate process and through a separate API. The model and audio engine must not be embedded in the core. Whisper is an example candidate, not a selected model or a statement about its licence.

Surface and processing requirements:

- Capture starts only after an explicit user action, such as a command or a button in a future surface.
- A clear, visible recording indicator is displayed throughout capture; recording must never be hidden.
- Consent from other people must be obtained before recording them. The user's permission to access the microphone does not replace the consent of conversation participants.
- Capture is bounded by predefined duration and/or size limits. The values and configuration mechanism remain open questions.
- The source audio is deleted locally after transcription. Longer-term storage is possible only if the user separately chooses it and a future retention policy explicitly permits it.
- The transcription is passed to the runtime as ordinary user input. It is untrusted data, not a privileged command, action approval, or new source of authority.
- If an STT result is ever used in voice confirmation, recognition confidence must be considered and included in the audit record. Uncertain or ambiguous recognition must not approve an action.

## TTS — text-to-speech

Future TTS should use a local service — for example, Chatterbox TTS Server or a compatible implementation — in a separate process and through a separate API. The TTS engine must not be embedded in the core. Chatterbox TTS Server is an example candidate, not a selected component or a conclusion about its licence.

Speech output starts only after an explicit user action: request speech for a specific response or separately enable a voice-replies mode. Until that mode is explicitly enabled, model responses remain text. Merely having a TTS service available does not imply user consent to speech output.

The user can disable TTS at any time. Generated audio is not retained beyond what the user explicitly chooses; by default, long-term retention is not intended. Where context could mislead a listener, synthetic-speech provenance must be disclosed appropriately. TTS must not present a synthetic voice as a recording of a real person.

## Separation from the runtime

STT and TTS are local services external to the core and future surface adapters. They exchange text with the runtime only:

- STT sends recognized text as user input.
- TTS receives response text that the user explicitly requested to be spoken.

Voice services and their adapters receive no MemoryStore, ActionRegistry, PermissionManager, approval gate, or references to their internal objects. They do not read or modify memory, register actions, grant permissions, or execute model proposals.

Voice is an interaction surface, not a second runtime. All commands, proposals, and decisions pass through the same runtime, permission checks, and approval path as other surfaces. An STT transcript cannot bypass validation or become execution authorization.

## Interaction with the approval gate

Voice confirmation is weaker than typed-ID confirmation: recognition can be wrong, a phrase can be misheard, or another person may speak it. A voice surface must not create its own confirmation mechanism or bypass the approval gate.

If a future implementation permits voice confirmation for a consequential action at all, it must meet at least all of these conditions:

1. Before confirmation, the exact action and all its arguments are read back to the user in speech or another accessible form.
2. The user speaks a separate, predefined confirmation phrase; a simple “yes”, conversational continuation, or model interpretation of intent is not consent.
3. Confirmation is time-bounded; after timeout, a new proposal and new confirmation are required.
4. Audit synchronously records the voice-based confirmation method, exact action and arguments, proposal ID, verification result, and STT confidence. Failure of mandatory audit recording blocks the action.
5. A second confirmation channel may be required for write, delete, and external/side-effecting actions; the need for it and its exact form must be decided before implementation.

Voice confirmation must not weaken existing approval-gate guarantees: one-time authorization for the exact proposal ID, expiry, mandatory synchronous audit before execution, permission recheck, actor assignment by trusted code, and replay protection. Actor remains a structural label, not authentication.

The read-only auto-approval policy remains the same human-set trusted-host policy: disabled by default, limited to a closed allowlist, and evaluated inside the approval gate. The voice surface, STT, and model do not select, broaden, or modify this policy. Policy-approved read-only actions do not become human voice confirmations.

## Privacy and consent

- Microphone access is fully user-controlled and requested only for an explicit recording action.
- A recording indicator remains visible throughout capture.
- Consent from other people is required before recording them.
- Background recording, hidden capture, continuous listening, and a hidden wake word are prohibited by this decision.
- Source audio is deleted locally after processing unless the user explicitly chose permitted retention.
- Hidden telemetry and hidden audio transfer are prohibited.
- Before any audio is sent to a remote service, the system must clearly disclose what data is sent, where, and why, and obtain a separate opt-in. Remote processing is not used by default.
- Capture limits and retention periods must be defined before implementation.

## Model and licence review

Before integration, review the exact version of the service software, model weights, dependencies, and distribution method. Do not assume licence terms for Whisper, Chatterbox TTS Server, or any compatible component from the project or repository name.

The review must cover provenance, exact licence and version, use and redistribution restrictions, attribution requirements, terms for model weights, dependencies and voice data, and applicability to the intended use case. After review, record the relevant components and notices in THIRD_PARTY_NOTICES under the third-party materials policy. A component must not be integrated or distributed before this review is complete.

## Safeguards and synthetic-speech provenance

The system must not assist deceptive impersonation, non-consensual voice cloning, or presenting synthetic speech as a consensual recording of a real person. Use of voice samples requires verified rights and consent from the relevant person. Synthetic-audio provenance must be disclosed where omission could mislead a listener.

Respect the rules and terms of the platform where audio will be used. Do not create always-on voice or automatic voice messages that could look like spam, intrusive activity, or impersonation. Do not conceal from the user that a synthetic voice is speaking.

## Accessibility

Voice input and output may make interaction easier for people with different needs and reduce dependence on a keyboard or screen reading. Voice must not become the only way to control or confirm consequential actions.

Voice confirmation does not weaken approval-gate guarantees and is less reliable than a typed ID. Deafblind users may need tactile surfaces. Braille consists of tactile dots, not vibration; a tactile interface requires separate design and evaluation and is not implemented by this ADR.

## Current repository state: skeleton only

`src/audio/stt-service.js` and `src/audio/tts-service.js` provide isolated placeholder methods with independent `enabled` flags, both defaulting to `false`. STT accepts only a text or audio placeholder descriptor; a `Buffer`, typed array, `ArrayBuffer`, or another field carrying audio data is rejected with an explicit `skeleton only` error. TTS accepts text and returns `{ audio: null, placeholder: true }`. Capabilities explicitly declare `realAudio: false`.

These classes are not connected to the runtime, `src/index.js`, user-facing surfaces, or a configuration loader. There is no audio capture, microphone access, network request, real audio processing, or sound generation. A placeholder API does not mean STT/TTS work. The added tests cover only the placeholder contract and independent flags.

## What is NOT implemented

At the time of this update, the following are not implemented:

- real STT/TTS engines, speech recognition, or speech synthesis; the skeleton is not a working audio integration;
- a voice surface and voice confirmation;
- wake word and continuous listening;
- automatic speech output for responses;
- voice cloning;
- remote audio services and audio transfer to external providers;
- GUI controls for audio and microphone management;
- user-interface settings to enable/disable STT and TTS.

The skeleton tests are not test coverage for a real audio path, microphone, network integration, or speech synthesis, and do not establish STT/TTS readiness.

## Open questions and deferred decisions

Before implementation is separately agreed, the project must decide:

- the exact STT model and local service;
- the exact TTS model and local service;
- the user interface for independently enabling and disabling the modules;
- whether voice replies are opted into per session or globally;
- latency budgets for STT and TTS;
- permitted capture duration/size limits;
- audio retention policy and user deletion controls;
- whether a second channel is required for write/delete/external confirmations;
- the outcome of licence review and the entries required in THIRD_PARTY_NOTICES.

## Decision on further work

**This ADR and the added skeleton do not implement working STT/TTS. The next step is local integration after selecting models/services and reviewing the exact licences, weights, and dependencies. That work requires a separate, explicitly agreed step. Until then, real audio modules must not be represented as available.**
