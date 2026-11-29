const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
process.env.VAULT_RELAY_TEST_SOURCE=path.resolve(__dirname,'../main.js');
// Add lifecycle/command capture to the preserved Obsidian test double.
let harness=fs.readFileSync(path.join(__dirname,'original/test-flow.cjs'),'utf8');
harness=harness.replace('this.app=app;this.manifest=', 'this.app=app;this.commands=new Map();this.cleanups=[];this.manifest=');
harness=harness.replace('addCommand(){}addRibbonIcon(){}','addCommand(cmd){this.commands.set(cmd.id,cmd.callback);}register(fn){this.cleanups.push(fn);}addRibbonIcon(){}');
harness=harness.replace('Notice:class{}','Notice:class{constructor(text){global.__entryNotices.push(String(text));}}');
harness=harness.replace("m._compile(fs.readFileSync(source,'utf8'),source)","(()=>{const obs=Module._load('obsidian',m),req=m.require.bind(m);m.require=name=>name==='obsidian'?obs:req(name);m._compile(fs.readFileSync(source,'utf8'),source);})()");
const m=new Module(path.join(__dirname,'original/entry-host.cjs'),module);m.filename=m.id;m.paths=module.paths;
m._compile(harness,m.filename);
const {host,Windows,Mobile,IOS,A,B,group}=m.exports;
const pickers=[];
global.__entryNotices=[];
global.document={body:{appendChild(){}},createElement:tag=>{assert.equal(tag,'input');const input={remove(){},click(){}};pickers.push(input);return input;}};
(async()=>{
 const desktop=await host(Windows,A,'Desktop guard');
 const saved=JSON.stringify(desktop.saved()),files=desktop.files().map(f=>f.path);
 assert.equal(desktop.p.commands.size,4);
 assert.equal(await desktop.p.startOriginalComplement(),null);
 assert(!desktop.p._originalComplement);assert.equal(JSON.stringify(desktop.saved()),saved);
 assert.deepEqual(desktop.files().map(f=>f.path),files);
 for(const Type of [Mobile,IOS]){
  const h=await host(Type,B,'Final runtime entry');assert.equal(h.p.commands.size,4);
  assert(!h.p._originalComplement,'Full source does not start before explicit command');
  // Mobile startup does not need the browser file input after baseline load.
  delete global.document;
  const child=await h.p.startOriginalComplement();assert(child?.engine?.state);
  assert.equal(child.data.groupId,group);assert.equal(child.data.deviceId,B);
  assert(h.p.commands.has('open-console'));assert.equal(await h.p.startOriginalComplement(),child);
  await h.write('Entry test.md','actual final main runtime');
  const q=await child.engine.previewUpload();assert(q.ready.some(row=>row.path==='Entry test.md'));
  const Element=(new child.constructor.__testing.panel(h.p.app,child)).modalEl.constructor;
  global.document={visibilityState:'visible',createElement:tag=>Object.assign(new Element(tag),{dataset:{}})};
  const panel=await h.p.openOriginalComplement();assert(panel===child,global.__entryNotices.join('\n'));assert(h.p.app.openedModals.length);
  const next={...h.p.data,entrySentinel:{preserve:true}};
  await h.p.saveData(next);h.p.data=next;assert.equal(child.data,next);
  await child.persistTransport();assert.deepEqual(h.saved().entrySentinel,{preserve:true});
  for(const cleanup of h.p.cleanups)cleanup();
  global.document={body:{appendChild(){}},createElement:()=>({remove(){},click(){}})};
 }
 delete global.document;
 console.log('PASS final install runtime: desktop refusal without settings mutation; Android/iPad explicit full startup, original console, shared persistence, repeat entry and cleanup');
})().catch(e=>{console.error(e);process.exitCode=1;});
