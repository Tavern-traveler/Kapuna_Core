# Documentation Standard

### Purpose

This standard makes Kapuna_Core understandable to readers who speak Russian or English, including beginners. Documentation must explain what a file or component does, why it exists, how it is used, its dependencies, safety boundaries, and important limitations.

### Required languages

- Human-facing documentation must contain both Russian and English versions unless the file is explicitly language-specific or is a standard legal/source artifact.
- The two versions must communicate equivalent facts, warnings, examples, steps, and limitations. A short summary in one language is not an adequate replacement for a detailed explanation in the other.
- Separate language files are acceptable only when each file clearly links to its counterpart and project navigation makes both versions easy to find.
- Put one complete language version first and the other complete version last; do not interleave paragraphs or alternate languages line by line. Add language navigation near the top.
- Exact technical material may remain unchanged in both versions: paths, identifiers, commands, code, configuration keys, API names, protocol values, hashes, URLs, and quoted source text.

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

- [ ] Russian and English versions are both present where required.
- [ ] Both versions are semantically equivalent and occupy separate language blocks.
- [ ] One language version begins the document and the other completes it; language navigation is available near the top.
- [ ] File paths and technical identifiers are accurate.
- [ ] Examples and commands match the current implementation.
- [ ] Safety warnings and limitations are included in both languages.
- [ ] No secrets or private runtime data are included.

### File naming and language contract

- Human-facing information and file-guide documents use Markdown (.md). Do not create new .txt information guides.
- A filename ending in `_RU.md`, `_Ru.md`, or `.ru.md` means the document contains Russian prose only. Technical identifiers, commands, code, product names, and quoted source text may remain unchanged.
- A filename ending in `_EN.md`, `_En.md`, or `.en.md` means the document contains English prose only, with the same exception for exact technical identifiers and quoted source text.
- A filename marked `RU_EN`, `Ru_En`, `RU-EN`, or an equivalent bilingual marker must contain complete Russian and English versions. Each version must cover the same facts, steps, examples, warnings, and limitations. A translated title or short summary is not enough.
- Do not infer language compliance from filenames, headings, or a few Cyrillic characters. Review the actual prose in both sections.
- Update links and tests whenever a documentation file is renamed or its extension changes.
