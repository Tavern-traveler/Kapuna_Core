# Logs / Журналы

## English

This directory is reserved for runtime-generated logs.

Typical files:
- `application.log` — general application events.
- `security.log` — security and permission events.

Log files are intentionally excluded from Git. They may contain operational details, paths, or other sensitive information. Do not publish or commit real runtime logs. The empty `.gitkeep` file keeps this directory visible in the repository.

## Русский

Эта директория предназначена для журналов, создаваемых во время работы приложения.

Типичные файлы:
- `application.log` — общие события приложения.
- `security.log` — события безопасности и проверки разрешений.

Файлы журналов намеренно исключены из Git. Они могут содержать технические сведения, пути и другую чувствительную информацию. Не публикуйте и не добавляйте в коммиты реальные рабочие журналы. Пустой файл `.gitkeep` позволяет сохранить эту директорию в репозитории.
