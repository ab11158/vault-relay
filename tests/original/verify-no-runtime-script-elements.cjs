const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const bundle = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
assert.doesNotMatch(bundle, /\bcreateElement\s*\(\s*(['"`])script\1/i,
  'The distributed bundle must not create script elements at runtime');
console.log('PASS no script element creation in the distributed bundle');
