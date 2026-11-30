'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createHash,webcrypto}=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),hash=x=>createHash('sha256').update(x).digest('hex');
const main=read('main.js'),record=JSON.parse(read('ORIGINAL-DISK-SOURCE.json'));
assert.equal(record.version,'9.7.0');assert.equal(record.blocks.length,9);assert.equal(record.newOriginalUnitCount,6);assert.equal(record.repeatedKnownUnitCount,3);assert.equal(record.cumulativeOriginalExcerptCount,53);
const marker='\n// 9.7.0 exact Windows';assert(main.includes(marker));
assert.equal(hash(main.slice(0,main.indexOf(marker))),record.baselineRuntimeSha256,'9.6 remains a byte-identical runtime prefix');
for(const [file,digest]of Object.entries(record.baselineFiles))assert.equal(hash(read(file)),digest,'passed source unchanged: '+file);
const original=read('src/original-disk.js');
for(const b of record.blocks){const begin='// BEGIN ORIGINAL '+b.id+'\n',end='// END ORIGINAL '+b.id+'\n';assert.equal(original.split(begin).length,2);assert.equal(original.split(end).length,2);assert.equal(hash(original.slice(original.indexOf(begin)+begin.length,original.indexOf(end))),b.sha256,b.id);}
for(const name of ['privateBackup(','writeVault(','writeImported(','restoreFormatOnly(','const VREngine','VRMergeModule','child_process'])assert(!original.includes(name),'deferred native implementation absent: '+name);
assert(!/createElement\s*\(\s*['"]script['"]/.test(main));
class Element{
  constructor(tag,opts={}){this.tag=tag;this.text=opts.text||'';this.children=[];this.events={};this.style={};this.attrs={};}
  get textContent(){return this.text+this.children.map(e=>e.textContent).join('');}
  set textContent(v){this.text=v;this.children=[];}
  createEl(tag,opts){const e=new Element(tag,opts);this.children.push(e);return e;}
  createDiv(opts){return this.createEl('div',opts);}
  setAttribute(k,v){this.attrs[k]=v;} removeAttribute(k){delete this.attrs[k];}
  addEventListener(k,fn){(this.events[k] ||= []).push(fn);}
  empty(){this.text='';this.children=[];} remove(){this.removed=true;}
  all(tag){return this.children.flatMap(e=>[...(e.tag===tag?[e]:[]),...e.all(tag)]);}
  async click(ev={}){for(const fn of this.events.click||[])await fn(ev);await new Promise(r=>setTimeout(r,0));}
}
const temp=fs.mkdtempSync(path.join(__dirname,'.disk-')),NOTE='Vault Relay MD 实验.md',TRANSFER='Vault Relay MD 实验-传输.zip',ROOT='VaultRelay-Transfer/review-9.7.0';
const group='vg-0123456789abcdef0123456789abcdef';
const snapshot=base=>fs.readdirSync(base,{withFileTypes:true}).flatMap(e=>{const f=path.join(base,e.name);return e.isSymbolicLink()?[[f,'symlink']]:e.isDirectory()?snapshot(f):[[f,hash(fs.readFileSync(f))]];}).sort((a,b)=>a[0].localeCompare(b[0]));
async function host(desktop=true,ios=false,{fsOverride}={}){
  const base=fs.mkdtempSync(path.join(temp,'host-')),abs=p=>path.join(base,...p.split('/')),loaded=[],notices=[];
  let saves=0;
  const saved={groupId:'keep-group',deviceId:'keep-device',v70PrivateNotes:{keep:{notes:['Secret.md']}},keep:{nested:true}};
  class TFile{constructor(p){this.path=p;}}
  class Plugin{
    constructor(){this.commands=new Map();this.cleanups=[];}
    loadData=async()=>structuredClone(saved);
    saveData=async data=>{saves++;Object.assign(saved,structuredClone(data));};
    addCommand(c){this.commands.set(c.id,c.callback);}register(fn){this.cleanups.push(fn);}
    registerDomEvent(el,event,fn){el.addEventListener(event,fn);}
  }
  class Modal{constructor(app){this.app=app;this.modalEl=new Element('modal');this.contentEl=new Element('content');}open(){this.isOpen=true;this.app.modals.push(this);}close(){this.isOpen=false;}}
  const sandbox={module:{exports:{}},TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,crypto:webcrypto,setTimeout,clearTimeout,btoa,atob,URL,URLSearchParams,console,
    document:{createElement(tag){assert.equal(tag,'input');return new Element(tag);},body:{appendChild(){}}},window:{open(){}},
    require(id){if(id==='obsidian'){loaded.push(id);return {Plugin,TFile,Modal,Notice:class{constructor(text){notices.push(text);}},Platform:{isDesktopApp:desktop,isAndroidApp:!desktop&&!ios,isIosApp:ios,isMobileApp:!desktop}};}
      if(!desktop){assert.equal(id,'stream','only the inherited JSZip optional stream probe is permitted');throw Error('optional Node stream unavailable');}
      assert(['stream','fs','path','crypto','node:fs','node:path'].includes(id),id);loaded.push(id);return id==='fs'&&fsOverride?fsOverride:require(id);}};
  if(desktop)Object.assign(sandbox,{Buffer,setImmediate});
  vm.runInNewContext(main+'\nmodule.exports.probe={R:DiskRuntime,loadOriginalDisk,Zip,OriginalEnvelope};',sandbox,{filename:'main.js'});
  const Type=sandbox.module.exports,plugin=new Type();
  const file=p=>{if(!fs.existsSync(abs(p)))return null;return fs.statSync(abs(p)).isDirectory()?{path:p,children:[]}:new TFile(p);};
  const put=async(p,bytes)=>{fs.mkdirSync(path.dirname(abs(p)),{recursive:true});fs.writeFileSync(abs(p),bytes);return file(p);};
  const vault={configDir:'.obsidian',getAbstractFileByPath:file,
    read:async f=>fs.readFileSync(abs(f.path),'utf8'),readBinary:async f=>new Uint8Array(fs.readFileSync(abs(f.path))).buffer,
    createBinary:async(p,b)=>put(p,new Uint8Array(b)),modifyBinary:async(f,b)=>put(f.path,new Uint8Array(b)),
    adapter:{getBasePath:()=>base,exists:async p=>fs.existsSync(abs(p))}};
  plugin.app={vault,modals:[]};await plugin.onload();assert.equal(plugin.commands.size,6);assert.equal(saves,0);assert(loaded.every(x=>x==='obsidian'||desktop&&x==='stream'),'new disk modules stay lazy: '+JSON.stringify(loaded));
  return {base,abs,put,file,vault,plugin,Type,loaded,notices,saves:()=>saves,...Type.probe};
}
const wait=async(predicate)=>{for(let i=0;i<1000&&!predicate();i++)await new Promise(r=>setTimeout(r,5));assert(predicate(),'operation completed');};
const button=(el,text)=>el.all('button').find(b=>b.text===text);
(async()=>{
  const h=await host(),text='Windows 磁盘实验\n第一行\n第二行\n';
  await h.put(NOTE,text);await h.put('Other.md','keep unrelated note');
  for(const dir of ['.obsidian','CustomConfig'])for(const name of ['main.js','manifest.json'])await h.put(dir+'/plugins/vault-relay-mix/'+name,'keep installed '+name);
  await h.plugin.exportArchive();const before=snapshot(h.base),settings=JSON.stringify(h.plugin.data),saveCount=h.saves();
  const context=new h.R.Context(h.plugin),result=await context.run();assert.equal(result.rows.length,2);assert(result.rows.every(r=>r.created));
  assert.equal(fs.readFileSync(h.abs(result.rows[1].path),'utf8'),text);
  const d=context.activate();assert(h.loaded.includes('fs'));assert(h.loaded.includes('crypto'));
  const rec=await new d.Reader(group).readPack(h.abs(result.rows[0].path),true);assert.equal(rec.manifest.entries[0].path,NOTE);assert.equal(await rec.zip.file('files/0001.bin').async('string'),text);
  const added=snapshot(h.base).filter(([p])=>!before.some(([old])=>old===p));assert.equal(added.length,2);assert(added.every(([p])=>p.startsWith(h.abs(ROOT)+path.sep)));
  for(const [p,digest]of before)assert.equal(hash(fs.readFileSync(p)),digest,'original note/package/config unchanged');
  assert.equal(JSON.stringify(h.plugin.data),settings);assert.equal(h.saves(),saveCount);
  const stats=result.rows.map(r=>fs.statSync(h.abs(r.path)).mtimeMs),second=await context.run();assert(second.rows.every(r=>!r.created));assert.deepEqual(second.rows.map(r=>fs.statSync(h.abs(r.path)).mtimeMs),stats);
  console.log('PASS exact 9.6 prefix and 53 cumulative excerpts; actual Windows disk ZIP read, payload verification and immutable extracted copy; original files/settings unchanged');
  // The original collision rule is tested with stable existing files; this is not a concurrent-writer guarantee.
  fs.writeFileSync(h.abs(result.rows[1].path),'do not overwrite collision');const collisionBefore=snapshot(h.base);
  await assert.rejects(context.run(),/collision/);assert.deepEqual(snapshot(h.base),collisionBefore);assert.equal(fs.readFileSync(h.abs(result.rows[1].path),'utf8'),'do not overwrite collision');
  fs.writeFileSync(h.abs(result.rows[1].path),text);
  const state=snapshot(h.base);for(const p of ['../escape.md','.obsidian/plugins/vault-relay-mix/main.js',ROOT+'/checked/main.md',ROOT+'/checked/'+'a'.repeat(64)+'.md/extra'])assert.throws(()=>context.destination(p),/路径无效/);
  h.vault.configDir='VaultRelay-Transfer';await assert.rejects(context.run(),/配置目录/);assert.deepEqual(snapshot(h.base),state);h.vault.configDir='.obsidian';
  const blocked=await host();await blocked.put(NOTE,text);await blocked.plugin.exportArchive();blocked.vault.configDir=ROOT+'/checked';const blockedBefore=snapshot(blocked.base);await assert.rejects(new blocked.R.Context(blocked.plugin).run(),/配置目录/);assert.deepEqual(snapshot(blocked.base),blockedBefore,'both destinations preflight before first write');
  const junction=await host();await junction.put(NOTE,text);await junction.plugin.exportArchive();const outside=fs.mkdtempSync(path.join(temp,'outside-'));fs.symlinkSync(outside,junction.abs('VaultRelay-Transfer'),'junction');const outsideBefore=snapshot(outside);await assert.rejects(new junction.R.Context(junction.plugin).run(),/链接|重定向/);assert.deepEqual(snapshot(outside),outsideBefore);
  console.log('PASS stable same-name collision preserves files, current custom config destinations rejected before writing, traversal and real Windows junction guards');
  const zipBytes=fs.readFileSync(h.abs(result.rows[0].path));
  async function malformed(change,pattern){const z=await h.Zip.loadAsync(zipBytes),m=JSON.parse(await z.file('vaultrelay-content.json').async('string'));await change(z,m);const filename=path.join(temp,'invalid-'+cryptoId()+'.zip');fs.writeFileSync(filename,await z.generateAsync({type:'nodebuffer'}));await assert.rejects(new d.Reader(group).readPack(filename,true),pattern);}
  await malformed((z,m)=>{m.vaultGroupId='vg-bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';z.file('vaultrelay-content.json',JSON.stringify(m));},/Wrong Vault group/);
  await malformed((z,m)=>{m.entries[0].path='.obsidian/plugins/vault-relay-mix/main.js';z.file('vaultrelay-content.json',JSON.stringify(m));},/Excluded/);
  await malformed((z,m)=>{m.entries[0].path='../escape.md';z.file('vaultrelay-content.json',JSON.stringify(m));},/Unsafe/);
  await malformed(z=>z.file('main.js','unexpected executable'),/Unexpected ZIP member/);
  await malformed(z=>z.file('files/0001.bin',Buffer.alloc(Buffer.byteLength(text))),/hash/);
  await malformed(z=>{z.file('manifest.json','{}');z.remove('vaultrelay-content.json');},/旧格式|retired|obsolete/i);
  const corrupt=zipBytes.slice();corrupt[0]=0;const corruptPath=path.join(temp,'corrupt.zip');fs.writeFileSync(corruptPath,corrupt);await assert.rejects(new d.Reader(group).readPack(corruptPath,true));
  const invalid=await host();await invalid.put(TRANSFER,'not a zip');const invalidBefore=snapshot(invalid.base);await assert.rejects(new invalid.R.Context(invalid.plugin).run());assert.deepEqual(snapshot(invalid.base),invalidBefore);assert(invalid.loaded.every(x=>['obsidian','stream'].includes(x)),'invalid signed input rejected before new disk module activation');
  const empty=await host();await empty.put(NOTE,'');await empty.plugin.exportArchive();const emptyBefore=snapshot(empty.base);await assert.rejects(new empty.R.Context(empty.plugin).run(),/空笔记/);assert.deepEqual(snapshot(empty.base),emptyBefore);
  console.log('PASS wrong group, plugin/config target, traversal, unexpected member, hash mismatch, retired manifest and corrupted input rejected; empty-note baseline preserved');
  const failingFs=new Proxy(fs,{get(target,key){if(key==='renameSync')return()=>{throw Error('simulated rename failure');};return target[key];}}),failure=await host(true,false,{fsOverride:failingFs});
  await failure.put(NOTE,text);await failure.plugin.exportArchive();const failureBefore=snapshot(failure.base);await assert.rejects(new failure.R.Context(failure.plugin).run(),/simulated rename failure/);assert.deepEqual(snapshot(failure.base),failureBefore,'original atomicWrite cleans temporary file after failed rename');
  console.log('PASS original temporary-file cleanup on injected rename failure; no note/settings change');
  h.plugin.commands.get('open-disk-diagnostic')();await wait(()=>h.plugin.app.modals.length>0);const modal=h.plugin.app.modals.at(-1);
  await button(modal.contentEl,'读取 ZIP 并保存实验副本').click();await wait(()=>modal.contentEl.textContent.includes('已完成。'));
  const progress=h.plugin.app.modals.find(m=>m!==modal&&m.contentEl.all('progress').length);assert(progress);assert(!progress.isOpen);assert.equal(modal.contentEl.all('section').length,2);assert.equal(modal.contentEl.all('details').length,2);
  for(const label of ['全选','反选','文件名排序','时间排序'])assert(button(modal.contentEl,label));
  const selectionButtons=()=>modal.contentEl.all('button').filter(b=>b.attrs['aria-pressed']!==undefined);
  assert.equal(selectionButtons().length,2);await button(modal.contentEl,'反选').click();assert(selectionButtons().every(b=>b.attrs['aria-pressed']==='false'));
  await selectionButtons()[0].click();await selectionButtons()[1].click({shiftKey:true});assert(selectionButtons().every(b=>b.attrs['aria-pressed']==='true'));
  const allBefore=snapshot(h.base);await button(modal.contentEl,'时间排序').click();await button(modal.contentEl,'文件名排序').click();assert.deepEqual(snapshot(h.base),allBefore);assert.equal(h.saves(),saveCount);
  await button(modal.contentEl,'关闭').click();assert(!modal.isOpen);
  for(const ios of [false,true]){
    const mobile=await host(false,ios),beforeMobile=snapshot(mobile.base);mobile.plugin.commands.get('open-disk-diagnostic')();await wait(()=>mobile.plugin.app.modals.length>0);
    const m=mobile.plugin.app.modals.at(-1);assert(m.isOpen);assert.match(m.contentEl.textContent,/电脑运行/);assert(!button(m.contentEl,'读取 ZIP 并保存实验副本'));
    await assert.rejects(new mobile.R.Context(mobile.plugin).run(),/电脑测试库/);assert.deepEqual(snapshot(mobile.base),beforeMobile);assert(mobile.loaded.every(x=>x==='obsidian'));assert.equal(mobile.saves(),0);
    await button(m.contentEl,'关闭').click();for(const cleanup of mobile.plugin.cleanups)cleanup();
  }
  console.log('PASS final six-command entry, actual progress dialog, per-file folded list/all/invert/sort/Shift; Android/iPad no-Node guarded entry');
  fs.writeFileSync(path.join(temp,'results.json'),JSON.stringify({version:'9.7.0',status:'PASS',scope:'Windows host disk runtime and final VM; Android/iPad no-Node final entry; preserved baseline suite separately; formal scan and physical Obsidian devices pending'},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
function cryptoId(){return require('node:crypto').randomBytes(8).toString('hex');}
