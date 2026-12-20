# Logs

This directory is reserved for runtime-generated logs.

Typical files created by the application:
- `application.log` — general application events.
- `security.log` — security and permission events.

Log files are intentionally excluded from Git. They may contain operational details and must not be committed. The empty `.gitkeep` file keeps this directory visible in the repository.
