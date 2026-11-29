'use strict';

const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const dependency = read('vendor/jszip.js');
const source = read('src/plugin.js');
const reader = read('src/original-sync-reader.js');
const shared = read('src/original-shared-info.js');
const envelope = read('src/original-envelope.js');
const content = read('src/original-content.js');
const baseline = '// Markdown Note Relay: build with node scripts/build.cjs.\n' +
  'const Zip = (() => { const module = {exports: {}}; const exports = module.exports;\n' +
  dependency + '\nreturn module.exports; })();\n\n' + reader + '\n' + shared + '\n' + envelope + '\n' + content + '\n' + source;
const output = baseline + '\n\n' +
  'function loadOriginalComplement() {\nconst module = {exports:{}}; const exports = module.exports;\n' +
  read('src/original-complement.js') + '\nreturn module.exports;\n}\n' + read('src/complement-entry.js');
fs.writeFileSync(path.join(root, 'main.js'), output);
console.log('Built main.js');
