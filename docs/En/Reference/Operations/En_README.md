# Logs

This directory is reserved for runtime-generated logs.

Typical files:
- `application.log` — general application events.
- `security.log` — security and permission events.

Log files are intentionally excluded from Git. They may contain operational details, paths, or other sensitive information. Do not publish or commit real runtime logs. The empty `.gitkeep` file keeps this directory visible in the repository.
