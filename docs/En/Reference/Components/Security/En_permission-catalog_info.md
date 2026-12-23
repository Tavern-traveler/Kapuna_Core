# src/security/permission-catalog_info.md

File: src/security/permission-catalog.js

Purpose:
The trusted list of permission identifiers supported by the core.

Default entries:
- memory.read
- memory.write
- memory.delete
- memory.confirm
- desktop.capture (not granted by default)

The catalogue is intentionally separate from config/permissions.json: configuration grants specific permissions but cannot declare a new permission type by itself. PermissionManager uses the catalogue during grants and checks; the configuration loader applies the same validation.

Adding a permission requires an explicit code, test, and documentation change. Model output and user-supplied text cannot expand the catalogue.
