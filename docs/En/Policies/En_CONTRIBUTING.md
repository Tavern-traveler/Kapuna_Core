# Contributing

Thank you for your interest in Kapuna_Core. The project is experimental, so small, reviewable contributions are especially valuable.

### Before opening a change

1. Read the [README](../../../README.md), [Getting Started](../Guides/En_GETTING_STARTED.md), [Safety Notes](../../../SAFETY.md), and [Code of Conduct](En_CODE_OF_CONDUCT.md).
2. Check existing Issues and Pull Requests to avoid duplicating work.
3. Keep changes focused. Explain the problem and the intended behaviour.
4. Do not include real credentials, personal runtime memory, private logs, local archives, or machine-specific absolute paths.
5. Check the licence and provenance of every third-party dependency, model, dataset, media asset, and code sample before adding it. Follow [THIRD_PARTY_MATERIALS_POLICY.md](../En_THIRD_PARTY_MATERIALS_POLICY.md), update [THIRD_PARTY_NOTICES.md](En_THIRD_PARTY_NOTICES.md), preserve required upstream notices, and do not imply that third-party work was authored by this project.
6. Follow the [DCO contribution process](../En_CONTRIBUTOR_DCO.md). Young contributors are welcome subject to the [Young Contributors Policy](../En_MINOR_CONTRIBUTORS_POLICY.md) and platform rules.

### Free and open development

Kapuna_Core is intended to remain free to use, self-host, inspect, modify, and improve under the Apache License 2.0. The project does not require a paid subscription, account, hosted service, or feature unlock to use its own core. Optional third-party providers, models, hosting, storage, or hardware may have separate costs and terms; disclose those clearly and never present them as a mandatory Kapuna_Core payment.

Contributions submitted for inclusion are offered under Apache License 2.0 as described by that licence; contributors retain their copyright. Do not submit material you do not have the right to license. Contributions must not add hidden telemetry, forced cloud accounts, artificial feature locks, or undisclosed data collection. Any optional remote service must be disabled or clearly opt-in by default, documented in both languages, and accompanied by a privacy and security review.

### Development checks

Use Node.js 22 or later.

```sh
npm ci
npm test
```

If you change documentation, keep the Russian and English documents semantically equivalent. Place Russian files under `docs/Ru/` with the `Ru_` filename prefix and English counterparts under `docs/En/` with the `En_` prefix, preserving the same relative directory structure and filename after removing the language prefix. Each file must contain only its designated language. The automated tests check paired paths, filename prefixes, language dominance, and local Markdown links; reviewers must still check semantic parity.

### DCO sign-off

Sign off each commit intended for inclusion with `git commit -s`. The DCO process records contributor certification; it does not transfer copyright. See [CONTRIBUTOR_DCO.md](../En_CONTRIBUTOR_DCO.md). Do not claim that automated DCO enforcement is enabled unless it has actually been configured.

### Pull requests

- Use a clear title in English and Russian.
- Describe the change in both languages.
- List tests actually run and their results.
- Call out breaking changes, security implications, data migrations, external services, and platform-specific limitations.
- Do not merge a change merely because the test count increased; review what the tests assert.
