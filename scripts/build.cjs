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
const output = '// Markdown Note Relay: build with node scripts/build.cjs.\n' +
  'const Zip = (() => { const module = {exports: {}}; const exports = module.exports;\n' +
  dependency + '\nreturn module.exports; })();\n\n' + reader + '\n' + shared + '\n' + envelope + '\n' + content + '\n' + source + '\n' + read('src/original-batch.js') + '\n' + read('src/batch-adapter.js') + '\n' + read('src/original-overlap.js') + '\n' + read('src/overlap-adapter.js') + '\n' + read('src/original-helpers.js') + '\n' + read('src/helpers-adapter.js') + '\n' + read('src/original-temp-stage.js') + '\n' + read('src/temp-stage-adapter.js') + '\n' + read('src/original-desktop-pack.js') + '\n' + read('src/desktop-pack-adapter.js') + '\n' + read('src/original-history-writers.js') + '\n' + read('src/history-write-adapter.js') + '\n' + read('src/original-download-discovery.js') + '\n' + read('src/download-experiment.js') + '\n' + read('src/review-sealed.js') + '\n' + read('src/review-experiment.js') + '\n' + read('src/advanced-original.js') + '\n' + read('src/advanced-runtime.js');
fs.writeFileSync(path.join(root, 'main.js'), output);
console.log('Built main.js');
