# Public project review and maintenance checklist

### 1. Confirmed repository and CI facts
- [x] Repository visibility is public; `main` is the default branch.
- [x] Remote branch inventory checked on 2026-12-22: `main`, `docs/public-readiness-refresh`, `docs/stage1-documentation-reconciliation`, and `fix/karina-khitory-name` exist. PR #13 merged the documentation branch into main; that remote branch remains present and is not the active development branch. The two older non-main branches (`docs/public-readiness-refresh` and `fix/karina-khitory-name`) diverge from current main and require maintainer review; they were not merged or deleted. The third non-main branch is the documentation branch merged by PR #13 and retained remotely.
- [x] The GitHub Branch API currently reports `main` as protected. Detailed protection/ruleset settings could not be read with the available integration permissions.
- [x] GitHub Actions [#50645138427](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/50645138427) for commit `469027f` passed 569/569 tests on Ubuntu and 569/569 on Windows, with zero failures and zero skipped tests.
- [x] Previous completed exact-head CI before this documentation-only follow-up: [Tests #424](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51110069418) passed 657/657 on Ubuntu and Windows, with 0 failures and 0 skipped tests, for main commit `922b9caad7090689affc649bf0f3e1d0438c8ff3`. Runtime/source/test baseline `ff718147f4c3ed909dc1562c19133a7e0d12c94c` was separately verified by Tests #421.
- [ ] Run and review CI for each subsequent source or documentation commit before calling that later commit verified.

### 2. Security and privacy — continuing review
- [ ] Re-run secret scanning on the current tree and the complete Git history reachable from public refs.
- [ ] Review deleted historical files and reachable tags/refs for credentials, personal data, private archives, runtime memory, and logs.
- [ ] Reconfirm repository permissions, branch-protection details, Actions permissions, Dependabot, and vulnerability-reporting settings.
- [ ] Confirm runtime memory, logs, backups, archives, local model weights, and provider credentials remain excluded from Git.
- [ ] Review provider data flows and consent before enabling any external service.

### F-01 accepted residual risks — user-provided mirror scan

- [x] The scan result and accepted residual risks are recorded here. The user's local mirror text scan across all refs found none of the listed patterns: `sk-`, `ghp_`, `github_pat_`, `api_key=`, `password=`, `PRIVATE KEY` markers, or `C:\Users\` paths. The local absolute paths found were under `E:\Project_AI\...`.
- [x] The filename scan found none of the listed secret-file, archive, or model-weight patterns: `.env`, `.gguf`, `.bin`, `.pt`, `.safetensors`, `.zip`, `.7z`, `.rar`, `node_modules`, `.venv`, credential files, or secret files.
- [x] The top-30 blob review was a size-ranked sample, not a byte-for-byte review of every Git blob. The sample included tokenizer assets and historical documentation; it does not prove that all other blobs contain no unreviewed data.
- [x] Accepted residual risk: historical `E:\Project_AI\...` paths remain in public Git history. No history rewrite will be performed.
- [x] No tags existed at the time of the scan. Re-scan if tags or new refs are created.
- [x] A text scan for known patterns cannot guarantee that secrets are absent in unknown formats or representations.
- [ ] A complete byte-for-byte audit of every Git object, deleted historical data, and all future refs is not claimed; continue separate release review.

### 3. Licensing and provenance
- [ ] Reconcile `THIRD_PARTY_NOTICES.md` with the current lockfile whenever dependencies change.
- [ ] Review direct and transitive dependency licences after dependency updates.
- [ ] Review provenance and licence terms before adding model weights, datasets, voices, images, fonts, or media.
- [ ] Preserve upstream notices and distinguish project-authored material from third-party material.

### 4. Children, older adults, and accessibility
- [x] Documentation distinguishes independent use of the experimental assistant by children from minors' participation as contributors.
- [x] Documentation states that no child-facing mode is implemented or approved for unsupervised use.
- [x] Older adults and veterans are described as future accessibility audiences, not as users of an existing dedicated mode.
- [ ] Before any child-facing release, complete age-appropriate design, child-safety, privacy, data-minimisation, and guardian/teacher-control reviews.
- [ ] Before claiming older-adult accessibility, conduct usability testing with older adults and review readability, contrast, navigation, speech controls, error recovery, and respectful non-infantilising interaction.
- [ ] Test learning and accessibility features with representative users; document limitations and escalation to trusted human support.
- [ ] Do not present the assistant as a substitute for medical, legal, financial, emergency, care, or other professional services.

### 5. Bilingual documentation
- [ ] Review Russian/English semantic parity for every human-facing document changed in a pull request.
- [ ] Run the bilingual `*_info.md` documentation test and review files it does not cover.
- [ ] Check internal links, command examples, paths, and platform-specific instructions in both languages.
- [ ] Keep implemented, experimental, planned, and unavailable features clearly separated in both languages.

### 6. Release and change management
- [ ] Run `npm ci` and `npm test` on the exact candidate commit.
- [ ] Require green CI on Ubuntu and Windows for that exact commit.
- [ ] Review warnings, skipped tests, dependency changes, and known limitations.
- [ ] Update changelog, checkpoint manifest, roadmap, and file index when their facts change.
- [ ] Publish a tagged stable release only after release-specific checks and user-facing documentation are complete.
