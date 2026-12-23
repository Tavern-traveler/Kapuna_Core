# Release Policy

This document defines how Kapuna_Core versions and releases should be prepared.

### Versioning

Kapuna_Core follows Semantic Versioning (SemVer): `MAJOR.MINOR.PATCH`.

While the project is in the `0.x.y` stage, the public API and internal architecture may still change:

- **PATCH** (`0.1.1`): backward-compatible bug fixes, tests, and documentation corrections.
- **MINOR** (`0.2.0`): new backward-compatible capabilities or modules.
- **MAJOR** (`1.0.0` and later): breaking changes to documented interfaces, configuration, or behavior.

### Release requirements

A release should be published only when all applicable checks are complete:

1. The intended changes are merged into `main`.
2. GitHub Actions completes successfully on the exact commit being released.
3. The test suite passes; failures, skipped tests, and known limitations are reviewed.
4. Documentation and configuration examples reflect the released behavior.
5. No secrets, local runtime data, logs, or personal memory files are included.
6. The release notes describe changes, compatibility considerations, and known limitations.
7. The dependency inventory and third-party licence notices are current.

### Tags and GitHub Releases

- Use annotated Git tags named `vMAJOR.MINOR.PATCH` (for example, `v0.1.0`).
- Create a GitHub Release from the matching tag.
- Do not create a tag or release merely because the package version exists in `package.json`.
- Do not publish a release while the project is still being prepared unless the maintainers explicitly decide to do so.

### Pre-release status

Until `1.0.0`, Kapuna_Core should be treated as pre-release software. Version `0.1.0` in `package.json` is the current package version, not a declaration that a public GitHub Release has been published.
