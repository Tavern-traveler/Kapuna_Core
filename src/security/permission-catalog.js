'use strict';

// This is the trusted catalogue of permission identifiers understood by the core.
// Granting a permission is possible only when its identifier is declared here.
const PERMISSION_CATALOG = Object.freeze([
    'memory.read',
    'memory.write',
    'memory.delete',
    'memory.confirm',
    'desktop.capture'
]);

module.exports = PERMISSION_CATALOG;
