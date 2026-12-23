# Release and Security Process

### Releases

When a release is ready, use GitHub Releases as the distribution record:

- create a version tag and release notes for the exact reviewed commit;
- list changes, known limitations, compatibility notes, and third-party requirements;
- publish SHA-256 checksums for release archives;
- keep `CHANGELOG_PREP.md` or the maintained changelog accurate;
- do not describe an unverified build or unpublished release as released.

A release must not be published until the release checklist, applicable tests, dependency review, and privacy/security checks are complete. This document describes the intended process; it does not claim that a public release or checksum publication has already occurred.

### Security reports

Use GitHub's private vulnerability reporting or Security Advisories when enabled for the repository. Until a private channel is available, follow the current instructions in [SECURITY.md](../../SECURITY.md). Do not ask reporters to disclose exploitable details in public issues.

Maintainers should acknowledge reports, assess impact, coordinate a fix, and publish an advisory when disclosure is appropriate. Do not publish sensitive exploit details before users have a reasonable opportunity to update.
