# Public Project Policy

### 1. Free use and self-hosting

Kapuna_Core is intended to remain free to use, inspect, modify, and self-host. The project does not require a paid subscription, mandatory user account, proprietary hosted endpoint, or payment to unlock core features. The source code is distributed under Apache License 2.0; see [LICENSE.txt](../../../LICENSE.txt) and [NOTICE.md](../../../NOTICE.md).

The licence permits use, modification, and redistribution subject to its terms. It does not require every downstream fork to publish its modifications. If the project later wants to require shared improvements, that would need a deliberate licence review and a clearly announced change; it must not be implied by the current Apache licence.

### 2. No hidden paywalls or telemetry

The core must not introduce artificial feature locks, forced subscriptions, undisclosed telemetry, hidden analytics, or compulsory cloud accounts. Optional hosted services may be offered by third parties, but must be clearly labelled as optional and must not be required to use the self-hosted core.

### 3. Local-first and informed remote processing

Local operation is preferred where practical. Any feature that sends prompts, files, audio, images, video, memory, or metadata to an external provider must:
- be disabled by default unless the user explicitly enables it;
- identify the provider and the categories of data sent;
- explain retention and privacy terms to the extent known;
- allow the user to cancel or avoid the remote request;
- avoid sending unrelated memory or files;
- document how credentials are stored without exposing them.

No secret, prompt, or personal data may be transmitted to an external service without a clear user-facing explanation and an appropriate consent path.

### 4. Third-party models, datasets, and dependencies

The Apache licence for this repository does not automatically apply to third-party model weights, datasets, voices, images, fonts, libraries, or hosted services. Before integrating or redistributing any of them, maintainers must review provenance, licence terms, attribution, restrictions, and any usage or age limits. Keep the [third-party notices inventory](En_THIRD_PARTY_NOTICES.md) current and preserve upstream notices. Do not copy third-party source code or archives into this repository without a separate, documented review.

### 5. Generated content and user ownership

The project should not claim ownership of a user's prompts or generated works merely because they were created through the assistant. The legal status and permitted use of generated output can depend on the selected model, provider terms, source material, and local law. Explain those dependencies and avoid promising exclusive copyright or unrestricted commercial rights unless verified.

### 6. Accessibility and safety

Features should be understandable to beginners and usable with assistive technologies where practical. High-impact actions need clear explanations and confirmation. Child-facing use, education support, elder-friendly interaction, and media generation require dedicated design and testing; they are goals, not claims about current capabilities. See [ACCESSIBILITY_AND_ASSISTIVE_USE.md](../Guides/En_ACCESSIBILITY_AND_ASSISTIVE_USE.md) and [SAFETY.md](../../../SAFETY.md).

### 7. Transparency

The repository is public. Maintain [PUBLIC_RELEASE_CHECKLIST.md](Releases/En_PUBLIC_RELEASE_CHECKLIST.md) as an ongoing record of verified safeguards and outstanding reviews. Document implemented, experimental, planned, and unavailable features separately. State known hardware requirements, provider costs, model licences, limitations, and privacy boundaries. Never describe a third-party charge as a mandatory Kapuna_Core fee.
