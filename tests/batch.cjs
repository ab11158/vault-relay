'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),Module=require('node:module'),assert=require('node:assert/strict');
const {createHash,webcrypto}=require('node:crypto');
const root=path.resolve(__dirname,'..'),temp=fs.mkdtempSync(path.join(__dirname,'.batch-'));
const code=fs.readFileSync(path.join(root,'main.js'),'utf8');
let serial=0;
class Element {
  constructor(tag,opts={}){this.tag=tag;this.text=opts.text||'';this.children=[];this.events={};this.style={};this.attrs={};}
  get textContent(){return this.text+this.children.map(row=>row.textContent).join('');}
  set textContent(value){this.text=value;this.children=[];}
  createEl(tag,opts={}){const e=new Element(tag,opts);this.appendChild(e);return e;}
  createDiv(opts={}){return this.createEl('div',opts);}
  appendChild(e){this.children.push(e);e.parentNode=this;return e;}
  append(e){this.appendChild(e);}
  addEventListener(type,fn){(this.events[type] ||= []).push(fn);}
  setAttribute(k,v){this.attrs[k]=v;}
  removeAttribute(k){delete this.attrs[k];}
  empty(){this.children=[];this.text='';}
  remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(e=>e!==this);}
  async click(event={}){for(const fn of this.events.click||[])await fn(event);}
  all(tag){return this.children.flatMap(e=>[...(e.tag===tag?[e]:[]),...e.all(tag)]);}
}
function load(desktop,ios=false){
  const Platform={isDesktopApp:desktop,isAndroidApp:!desktop&&!ios,isIosApp:ios,isMobileApp:!desktop};
  class Plugin{constructor(app){this.app=app;}addCommand(){}register(){}registerDomEvent(){}}
  class Modal{constructor(app){this.app=app;this.modalEl=new Element('modal');this.contentEl=new Element('content');}open(){this.app.openedModals.push(this);this.isOpen=true;}close(){this.isOpen=false;}}
  const original=Module._load;
  let result;
  try{
    Module._load=function(name,...args){if(name==='obsidian')return {Plugin,Modal,Platform,Notice:class{},TFile:class{}};return original.call(this,name,...args);};
    const m=new Module(path.join(root,'main.js'),module);m.filename=path.join(root,'main.js');m.paths=Module._nodeModulePaths(root);
    m._compile(code+'\nmodule.exports.__batch={B:OriginalBatch,R:BatchRuntime,Zip};',m.filename);result=m.exports.__batch;
  }finally{Module._load=original;}
  return {...result,Platform};
}
const Windows=load(true),Android=load(false),IOS=load(false,true);
async function host(type,data={}){
  const base=fs.mkdtempSync(path.join(temp,'host-'+(++serial)+'-')),abs=p=>path.join(base,...p.split('/'));
  async function stat(p){try{const s=await fs.promises.stat(abs(p));return {type:s.isDirectory()?'folder':'file',size:s.size,mtime:s.mtimeMs,ctime:s.ctimeMs};}catch(e){if(e.code==='ENOENT')return null;throw e;}}
  const adapter={basePath:base,getBasePath:()=>base,stat,exists:async p=>fs.existsSync(abs(p)),
    mkdir:async p=>fs.promises.mkdir(abs(p),{recursive:true}),
    list:async p=>{let entries;try{entries=await fs.promises.readdir(abs(p),{withFileTypes:true});}catch(e){if(e.code==='ENOENT')return {files:[],folders:[]};throw e;}
      const rel=x=>(p?p+'/':'')+x.name;return {files:entries.filter(x=>x.isFile()).map(rel),folders:entries.filter(x=>x.isDirectory()).map(rel)};},
    readBinary:async p=>new Uint8Array(await fs.promises.readFile(abs(p))),
    writeBinary:async(p,bytes)=>fs.promises.writeFile(abs(p),new Uint8Array(bytes)),
    read:async p=>fs.promises.readFile(abs(p),'utf8'),write:async(p,text)=>fs.promises.writeFile(abs(p),text),
    remove:async p=>fs.promises.unlink(abs(p)),rename:async(a,b)=>fs.promises.rename(abs(a),abs(b)),rmdir:async p=>fs.promises.rmdir(abs(p))};
  function file(p){if(!fs.existsSync(abs(p)))return null;const s=fs.statSync(abs(p));return s.isDirectory()?{path:p,children:[]}:{path:p,name:path.basename(p),stat:{size:s.size,mtime:s.mtimeMs}};}
  function files(p=''){return fs.readdirSync(abs(p),{withFileTypes:true}).flatMap(e=>{const name=(p?p+'/':'')+e.name;return e.isDirectory()?files(name):[file(name)];});}
  const vault={adapter,configDir:'.obsidian',getName:()=>type.Platform.isDesktopApp?'Win test':'Mobile test',getFiles:files,getAbstractFileByPath:file,
    read:async f=>adapter.read(f.path),readBinary:async f=>adapter.readBinary(f.path),
    createFolder:async p=>{await adapter.mkdir(p);return file(p);},
    create:async(p,text)=>{await fs.promises.writeFile(abs(p),text,{flag:'wx'});return file(p);},
    modify:async(f,text)=>{await adapter.write(f.path,text);return file(f.path);},
    createBinary:async(p,bytes)=>{await fs.promises.writeFile(abs(p),new Uint8Array(bytes),{flag:'wx'});return file(p);},
    modifyBinary:async(f,bytes)=>{await adapter.writeBinary(f.path,bytes);return file(f.path);},delete:async f=>adapter.remove(f.path)};
  let saved=clone(data),saves=0;
  const plugin={app:{vault,metadataCache:{resolvedLinks:{}},openedModals:[]},data:clone(data),saveData:async d=>{saved=clone(d);saves++;}};
  const p=new type.R.Context(plugin);
  return {p,type,base,abs,adapter,files,saved:()=>saved,saves:()=>saves,restart:()=>new type.R.Context({...plugin,data:clone(saved)}),
    write:async(p,bytes)=>{await fs.promises.mkdir(path.dirname(abs(p)),{recursive:true});await fs.promises.writeFile(abs(p),bytes);}};
}
const clone=x=>JSON.parse(JSON.stringify(x)),sha=x=>createHash('sha256').update(x).digest('hex');
const buttons=el=>el.all('button'),button=(el,label)=>buttons(el).find(b=>b.textContent===label);
async function generate(h,paths,deletions=false){const q=await h.p.previewExport();assert.equal(q.errors.length,0);assert.equal(q.catalogWarnings.length,0);const r=await h.p.exportSelected(q,paths,{deletions});assert.equal(r.files.length,1);return r.files[0];}
async function stage(h,p){return h.p.stage(await h.p.inspect(p.bytes,p.name));}
(async()=>{
  global.document={body:new Element('body'),createElement:tag=>new Element(tag)};global.window={confirm:()=>true};
  const original={groupId:'vg-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',deviceId:'vr-aaaaaaaaaaaaaaaa',v2:{groupId:'vg-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',deviceId:'vr-aaaaaaaaaaaaaaaa',known:{'Old.md':{versionId:'keep'}}},v71Devices:{keep:[]},v70DeviceTrust:{keep:{peers:{}}},cloudDirectoryTarget:{path:'/Keep/Upload'},downloadDirectoryTarget:{path:'/Keep/Download'},other:{nested:true}};
  const a=await host(Windows,original),b=await host(Windows,original),c=await host(Windows,original);
  await a.write('Notes/A.md','first Windows note\n');await a.write('Notes/B.md','second Windows note\n');
  const packet=await generate(a,['Notes/A.md','Notes/B.md']);
  const zip=await Windows.Zip.loadAsync(packet.bytes);assert(zip.file('vaultrelay-content.json'));assert(!zip.file('vaultrelay-package.json'));
  assert(!zip.file('sync-inventory.json'),'new engine path must not silently restore public inventory writer');
  const before=JSON.stringify(b.p.data);await b.p.inspect(packet.bytes,packet.name);assert.equal(JSON.stringify(b.p.data),before);
  const wrongName=packet.name.replace(/__(\d{6,12})__/,(_,seq)=>'__'+String(Number(seq)+1).padStart(seq.length,'0')+'__');
  await assert.rejects(b.p.inspect(packet.bytes,wrongName),/文件名与内容/);
  await assert.rejects(b.p.inspect(packet.bytes,'renamed.zip'),/原文件名/);
  assert.equal(JSON.stringify(b.p.data),before,'invalid filename must not change state');
  let plan=await stage(b,packet);assert.equal(plan.counts.create,2);assert(!fs.existsSync(b.abs('Notes/A.md')));
  let result=await b.p.confirmImport(plan,{selectedPaths:['Notes/A.md']});assert.deepEqual(result.errors,[]);assert.equal(fs.readFileSync(b.abs('Notes/A.md'),'utf8'),'first Windows note\n');assert(!fs.existsSync(b.abs('Notes/B.md')));
  plan=await b.p.engine.latestPlan();await b.p.confirmImport(plan);assert.equal(fs.readFileSync(b.abs('Notes/B.md'),'utf8'),'second Windows note\n');
  await c.p.confirmImport(await stage(c,packet));assert.equal(fs.readFileSync(c.abs('Notes/A.md'),'utf8'),'first Windows note\n');
  console.log('PASS unchanged Windows engine multi-file exchange across three isolated test vaults with explicit selection');
  await b.write('Notes/A.md','Windows receiver updated note\n');const reply=await generate(b,['Notes/A.md']);plan=await stage(a,reply);
  assert.equal(plan.items.find(r=>r.path==='Notes/A.md').status,'safe-update');result=await a.p.confirmImport(plan);assert.deepEqual(result.errors,[]);assert.equal(fs.readFileSync(a.abs('Notes/A.md'),'utf8'),'Windows receiver updated note\n');
  await a.write('Notes/A.md','Windows third note\n');const third=await generate(a,['Notes/A.md']);plan=await stage(b,third);await b.write('Notes/A.md','local edit after preview\n');
  await assert.rejects(b.p.confirmImport(plan),/变化|stale/i);assert.equal(fs.readFileSync(b.abs('Notes/A.md'),'utf8'),'local edit after preview\n');
  b.p=await b.restart();await b.p.activateNativeEngine();assert(b.p.engine.state.known['Notes/A.md']);
  for(const h of [a,b,c])for(const [key,value]of Object.entries(original))assert.deepEqual(h.p.data[key],value,'real setting must survive: '+key);
  console.log('PASS Windows return update, stale-plan guard, restart and isolated state preserve real group/device/known/directory settings');
  // Preserve private notes, associated attachments, retained assets and local-only backups across all actual scopes.
  await a.write('Private.md','secret');await a.write('Assets/private.png','private image');await a.write('Assets/retained.png','retained image');await a.write('Old（本机备份）.md','backup');
  a.p.data.v70PrivateNotes={oldScope:{notes:['Private.md'],attachments:[],retainedAttachments:['Assets/retained.png']}};
  a.p.app.metadataCache.resolvedLinks={'Private.md':{'Assets/private.png':1}};a.p.data.localConflictBackups={'old（本机备份）.md':'Old（本机备份）.md'};
  const q=await a.p.previewExport();assert(!q.ready.some(r=>/Private|private|retained|本机备份/.test(r.path)));await assert.rejects(a.p.exportSelected(q,['Private.md']),/隐私/);
  plan=await c.p.engine.latestPlan();c.p.data.v70PrivateNotes={newPolicy:{notes:['Notes/B.md'],attachments:[]}};await assert.rejects(c.p.confirmImport(plan),/隐私/);
  console.log('PASS conservative experiment privacy exclusions and click-time policy refresh without modifying saved policies');
  const damaged=packet.bytes.slice();damaged[0]^=1;await assert.rejects(b.p.inspect(damaged,packet.name));
  const mismatch=await Windows.Zip.loadAsync(packet.bytes),manifest=JSON.parse(await mismatch.file('vaultrelay-content.json').async('string'));manifest.vaultGroupId='vg-bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';mismatch.file('vaultrelay-content.json',JSON.stringify(manifest));await assert.rejects(b.p.inspect(await mismatch.generateAsync({type:'uint8array'}),packet.name),/group|群组/i);
  await a.p.stage(await a.p.inspect(packet.bytes,packet.name));await a.p.stage(await a.p.inspect(packet.bytes,packet.name));
  const d=await host(Windows);await d.p.confirmImport(await stage(d,packet));await fs.promises.unlink(a.abs('Notes/B.md'));
  const deletion=await generate(a,['Notes/B.md'],true);plan=await stage(d,deletion);assert(plan.items.some(r=>r.path==='Notes/B.md'&&r.status==='delete-review'));
  await d.p.confirmImport(plan,{selectedPaths:['Notes/B.md']});assert(fs.existsSync(d.abs('Notes/B.md')));await d.p.confirmImport(plan,{selectedPaths:['Notes/B.md'],allowDeletes:true});assert(!fs.existsSync(d.abs('Notes/B.md')));
  // Repeat the explicit deletion on a fresh Windows receiver.
  const e=await host(Windows);await e.p.confirmImport(await stage(e,packet));const mp=await stage(e,deletion);await e.p.confirmImport(mp,{selectedPaths:['Notes/B.md'],allowDeletes:true});assert(!fs.existsSync(e.abs('Notes/B.md')));
  for(const h of [a,b,c,d,e])assert(!h.files().some(f=>/ack-[^/]+\.json$/i.test(f.path)));
  console.log('PASS damaged/group-mismatched packets rejected, duplicate safe staging, explicit Windows deletions and no standalone ACK');
  // Config-dir attacks are blocked before staging even if a valid ZIP embeds a matching payload.
  a.p.app.vault.configDir='CustomConfig';await a.write('CustomConfig/plugins/vault-relay-mix/main.js','keep installed plugin');
  await assert.rejects(a.p.engine.writeImported('CustomConfig/plugins/vault-relay-mix/main.js',Buffer.from('bad'),null),/配置目录/);assert.equal(fs.readFileSync(a.abs('CustomConfig/plugins/vault-relay-mix/main.js'),'utf8'),'keep installed plugin');
  const malicious=await Windows.Zip.loadAsync(packet.bytes),header=JSON.parse(await malicious.file('vaultrelay-content.json').async('string'));header.entries[0].path='CustomConfig/plugins/vault-relay-mix/main.js';malicious.file('vaultrelay-content.json',JSON.stringify(header));await assert.rejects(a.p.inspect(await malicious.generateAsync({type:'uint8array'}),packet.name),/配置目录/);
  await a.write('Empty.md','');const empty=await a.p.previewExport(),seq=a.p.engine.state.seq;await assert.rejects(a.p.exportSelected(empty,['Empty.md']),/空文件/);assert.equal(a.p.engine.state.seq,seq);
  console.log('PASS current config/plugin destinations protected at packet preflight and writer; empty-note baseline remains unchanged');
  let running=false;await Windows.R.progress(a.p,'正在确认导入',async()=>{const m=a.p.app.openedModals.at(-1);assert(m.isOpen);assert.equal(m.contentEl.all('progress').length,1);running=true;});assert(running);
  const container=new Element('div'),rows=Windows.R.list(container,[{name:'B.md',path:'B.md',mtime:2},{name:'A.md',path:'A.md',mtime:1},{name:'C.md',path:'C.md',mtime:3}],{selected:false});
  const beforeSaves=a.saves();await button(container,'A.md').click();await button(container,'C.md').click({shiftKey:true});assert.equal(rows.selected().length,3);await button(container,'反选').click();assert.equal(rows.selected().length,0);await button(container,'全选').click();await button(container,'时间排序').click();assert.equal(rows.selected().length,3);assert.equal(a.saves(),beforeSaves);assert.equal(container.all('details').length,3);
  assert(!Object.getOwnPropertyNames(Windows.R.Context.prototype).some(n=>/scan|joinGroup|createGroup|remember/.test(n)));
  console.log('PASS progress, all/invert/Shift/sort/folded per-file UI and no scan/group-registration entry');
  fs.writeFileSync(path.join(temp,'results.json'),JSON.stringify({status:'PASS',version:'9.3.0',scope:'isolated Windows disk and vault-host simulations; baseline mobile tests separate; no new full mobile engine'},null,2));
  const phone=await host(Android),tablet=await host(IOS);
  for(const h of [phone,tablet]){const before=JSON.stringify(h.p.data);await assert.rejects(h.p.activateNativeEngine(),/Windows/);await assert.rejects(h.type.R.open(h.p),/Windows/);assert.equal(JSON.stringify(h.p.data),before);assert.equal(h.files().length,0);}
  assert.equal(Windows.B.mobile,undefined);assert.equal(Windows.B.planSignature,undefined);
  assert(!/VRMobileCore|VRMobileEngine|nativePlanSignature/.test(fs.readFileSync(path.join(root,'src/original-batch.js'),'utf8')));
  console.log('PASS mobile new engine entry refuses without disk/state changes; full mobile engine absent');
  console.log('PASS 9.3.0 Windows engine split: '+temp);
})().catch(error=>{console.error(error);process.exitCode=1;});
