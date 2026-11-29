const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),sha=s=>createHash('sha256').update(s).digest('hex');
const record=JSON.parse(read('COMPLEMENT-SOURCE.json')),code=read('src/original-complement.js'),main=read('main.js');
assert.doesNotMatch(main,/\bcreateElement\s*\(\s*(['"`])script\1/i,'Distributed runtime must not create script elements');
let original=null;
if(process.argv[2]){original=fs.readFileSync(process.argv[2],'utf8').replace(/\r\n/g,'\n');assert.equal(sha(original),record.originalNormalizedSha256);}
for(const b of record.sourceBlocks){
 const begin='// BEGIN ORIGINAL '+b.id+'\n',end='\n// END ORIGINAL '+b.id+'\n';
 assert.equal(code.split(begin).length,2);assert.equal(code.split(end).length,2);
 const text=code.slice(code.indexOf(begin)+begin.length,code.indexOf(end));
 assert.equal(sha(text),b.sha256,b.id);assert.equal(Buffer.byteLength(text),b.bytes);
 if(original)assert.equal(text,original.slice(b.originalStart,b.originalEnd));
 assert(main.includes(begin+text+end));
}
for(const name of ['loadNativeWindows','VRCore','VRMergeModule','VREngine'])assert(!new RegExp('(?:function|class|const|let|var)\\s+'+name+'\\b').test(main),'Suspect Windows declaration must not be shipped: '+name);
assert(!main.includes('const Native = require(\'obsidian\').Platform.isDesktopApp ? loadNativeWindows()'));
assert(main.includes('const Native = loadNativeMobile();'));
const passed=JSON.parse(read('REVIEW-BASELINE.json'));
for(const [file,hash] of Object.entries(passed.unchangedFiles))if(file!=='main.js'&&file!=='scripts/build.cjs')assert.equal(sha(fs.readFileSync(path.join(root,file))),hash,'Passed file changed: '+file);
// Reconstruct exactly the frozen baseline prefix, independently of new wiring.
const baseline='// Markdown Note Relay: build with node scripts/build.cjs.\nconst Zip = (() => { const module = {exports: {}}; const exports = module.exports;\n'+read('vendor/jszip.js')+'\nreturn module.exports; })();\n\n'+['src/original-sync-reader.js','src/original-shared-info.js','src/original-envelope.js','src/original-content.js','src/plugin.js'].map(read).join('\n');
assert.equal(sha(baseline),passed.unchangedFiles['main.js']);assert(main.startsWith(baseline));
console.log('PASS reverse control: 3 unchanged full-source ranges, Windows dependency closure absent, exact passed baseline prefix preserved');
