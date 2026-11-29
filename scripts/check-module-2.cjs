'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const provenance=JSON.parse(read('ORIGINAL-SYNC-SOURCE.json')),baseline=JSON.parse(read('REVIEW-BASELINE.json'));
const units=['src/original-sync-reader.js','src/original-shared-info.js','src/original-envelope.js','src/original-content.js','src/plugin.js'];
const baselineRuntime='// Markdown Note Relay: build with node scripts/build.cjs.\n'+
  'const Zip = (() => { const module = {exports: {}}; const exports = module.exports;\n'+
  read('vendor/jszip.js')+'\nreturn module.exports; })();\n\n'+units.map(read).join('\n');
assert.equal(hash(baselineRuntime),baseline.unchangedFiles['main.js']);
assert(read('main.js').startsWith(baselineRuntime+'\n'),'9.0.0 must remain an exact runtime prefix');
const original=read('src/original-batch.js');
const expected=['isObsidianConfigPath','assertVaultContentDestination','VR761Vault','VR_CONTENT_MANIFEST','VR_LEGACY_MANIFEST','VRRetiredZipError','VRMobileCore','VRMobileEngine','listSelection','nativePlanSignature'].map(n=>'batch_'+n).sort();
assert.deepEqual(provenance.blocks.filter(b=>b.id.startsWith('batch_')).map(b=>b.id).sort(),expected);
assert.equal(provenance.blocks.length,45);
for(const forbidden of ['VRCore','VRMergeModule','VREngine','loadNativeWindows','vrLineDiff','VRSharedInfo','VR71Settings','VR70Sealed','VaultRelayV4']){
  assert(!original.includes(forbidden),'excluded native/full-product declaration: '+forbidden);
}
assert(!/B\.desktop|B\.physical|safeUpload|node:|child_process/.test(read('src/batch-adapter.js')));
assert(!/createElement\s*\(\s*['"]script['"]/.test(read('main.js')));
const scope=JSON.parse(read('MODULE-2-SOURCE.json'));
assert.equal(scope.version,'9.5.0');assert.equal(scope.originalUnitCount,10);assert.equal(scope.originalSourceSha256,provenance.normalizedSourceSha256);
console.log('PASS module 2 boundary: byte-identical 9.0 runtime prefix, ten exact dependencies/units, Windows and full modules 3-8 absent');
