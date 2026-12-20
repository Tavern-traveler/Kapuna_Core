# Kapuna_Core

[🇷🇺 Русский](README.md) | [🇬🇧 English](README.en.md)

**Kapuna_Core** is a separate core project for the personal AI assistant **Karina Hitori**.

The repository is developed independently from [Mukku_Core](https://github.com/Tavern-traveler/Mukku_Core). The two projects must keep their code, configuration, memory, documentation, and change history separate.

## About

The project aims to provide a modular foundation for a personal assistant, with clear component boundaries, controlled action execution, safe data handling, and room for future extension.

Integrating a language model is outside the scope of the current stage. The foundation is being prepared and tested first, independently of any specific LLM provider.

## Current status

The project is in an early preparation stage. The repository contents and capabilities will be documented as source files are added and reviewed.

- Source materials are added separately and reviewed before inclusion in the main branch.
- Unverified capabilities are not presented as implemented.
- Test results will be reported only after tests have actually been run.
- Original archives and backup copies are kept separate from the working repository.

## Development principles

- **Project isolation** — Kapuna_Core evolves independently from Mukku_Core.
- **Verifiability** — changes are accompanied by tests where practical.
- **Security** — action permissions and data access must be explicit and controlled.
- **Data preservation** — changes must not silently destroy user data.
- **Incremental development** — components are added after their purpose, dependencies, and risks have been reviewed.
- **Honest documentation** — the README and technical documents describe only what is actually present in the code.

## Languages

- [Русский README](README.md)
- [English README](README.en.md)
