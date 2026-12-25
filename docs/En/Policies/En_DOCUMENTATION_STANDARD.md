### Atomic multi-file commits

- When one logical documentation change must land as a single commit, create it atomically with the Git Data API: blobs → tree (based on the current HEAD tree) → commit; alternatively use GraphQL `createCommitOnBranch` with an expected-HEAD check.
- Do not use the GitHub Contents API once per file for this operation: that method creates a separate commit for each file.
- The Contents API is allowed only when a separate single-file commit is the intentional outcome. Before publishing, verify the exact changed-path list and parent HEAD.

# Documentation Standard

### Purpose

This standard makes Kapuna_Core understandable to readers who speak Russian or English, including beginners. Documentation must explain what a file or component does, why it exists, how it is used, its dependencies, safety boundaries, and important limitations.

### Required languages and layout

- Human-facing documentation must have separate Russian and English counterparts, except for explicitly exempt legal or source artifacts.
- The Russian version belongs under `docs/Ru/`; the English version belongs under `docs/En/`.
- The relative directory structure and document names must match. Each pair uses the `Ru_` and `En_` filename prefixes; for example, `docs/Ru/Guides/Ru_GETTING_STARTED.md` and `docs/En/Guides/En_GETTING_STARTED.md`.
- Each file contains prose in its designated language only. A Russian document must not contain English-language sections, and an English document must not contain Russian-language sections. Exact technical identifiers, commands, code, configuration keys, API names, hashes, URLs, and direct quotations may remain untranslated.
- The two versions must be semantically equivalent and cover the same facts, warnings, examples, steps, and limitations. A short summary in one language is not a substitute for a complete counterpart.
- Each version must link to its language counterpart near the beginning, using a valid relative path.
- Do not create combined RU/EN documents where the paired `docs/Ru/` and `docs/En/` layout applies.

### Minimum content for file guides

Where applicable, a file guide should include:
1. File path and purpose.
2. Responsibilities and non-responsibilities.
3. Main exports, functions, classes, or configuration fields.
4. Inputs, outputs, side effects, and dependencies.
5. How the file interacts with neighbouring components.
6. Security and privacy considerations.
7. Usage examples and verification commands.
8. Known limitations and links to related documentation.

### Accuracy and maintenance

Documentation must describe the current implementation, not an earlier checkpoint or a planned feature as if it already existed. State whether behaviour is implemented, tested, experimental, planned, or unavailable. Never claim that tests, CI, security reviews, or platform checks passed unless the corresponding result was actually observed.

### Accessibility and safety

Use plain language, expand uncommon abbreviations on first use, provide safe defaults, and explain potentially destructive actions before showing commands. Do not include real credentials, personal runtime data, private logs, or machine-specific absolute paths in public documentation.

### Review checklist

- [ ] Every human-facing document has a counterpart in the other language directory.
- [ ] Categories, relative paths, and filenames match after removing the `Ru_` / `En_` prefixes.
- [ ] Each file's prose uses the language assigned to its directory.
- [ ] Both versions are equivalent in facts, steps, examples, warnings, and limitations.
- [ ] Links to language counterparts and other documents resolve to existing paths.
- [ ] Paths, commands, and technical identifiers match the current implementation.
- [ ] No secrets or private runtime data are included.

### File naming and language contract

- Information and file-guide documents use Markdown (`.md`). Do not create new information guides in `.txt`.
- Language is determined by the directory and filename prefix: `docs/Ru/.../Ru_X.md` is the Russian version; `docs/En/.../En_X.md` is the English version.
- For each pair, the relative path and filename must match after removing the `Ru_` or `En_` prefix.
- Suffixes such as `_RU`, `_EN`, `.ru`, `.en`, and combined `RU_EN` markers are not the current scheme for new documentation.
- `testes/documentation-bilingual.test.js` checks that both language directories exist, that both Markdown sets are non-empty, that document pairs match by category and filename after removing the language prefix, and that each file is dominated by the expected language.
- This guard checks structure and language dominance; it does not prove full semantic translation equivalence and does not replace a separate Markdown-link audit.
- When a document is renamed, moved, or changes extension, update all incoming and outgoing links, indexes, and tests.

