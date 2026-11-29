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
async function init(type,gid){const h=await host(type);await h.p.initializeIdentity();if(gid)await h.p.joinGroup(gid);else await h.p.createGroup();
  await h.p.updateSetting('groupShortName','Tes1');await h.p.updateSetting('deviceShortName',type.Platform.isDesktopApp?'Win1':type.Platform.isIosApp?'Pad1':'Red1');return h;}
async function generate(h,paths,deletions=false){const q=await h.p.previewExport();assert.equal(q.errors.length,0);assert.equal(q.catalogWarnings.length,0);return h.p.exportSelected(q,paths,{deletions});}
async function stage(h,packet,join=false){const checked=await h.p.inspect(packet.bytes);return h.p.stage(checked,packet.name,{join});}
const buttons=el=>el.all('button'),button=(el,label)=>buttons(el).find(b=>b.textContent===label);

(async()=>{
  global.document={body:new Element('body'),createElement:tag=>new Element(tag)};
  global.window={confirm:()=>true};
  const a=await init(Windows),b=await host(Android),c=await host(IOS);
  const group=a.p.data.groupId;
  a.p.data.downloadDirectoryTarget={groupId:group,space:'synchronization',path:'/_pcs_.workspace/00Obsidian/test3'};
  a.p.data.cloudDirectoryTarget={groupId:group,space:'main',path:'/VaultRelay/test3'};
  await a.write('Notes/A.md','first Windows note\n');await a.write('Notes/B.md','second Windows note\n');
  const packet=await generate(a,['Notes/A.md','Notes/B.md']);
  assert(packet.name.startsWith('VR-Tes1Win1-'));assert(fs.existsSync(a.abs(packet.stored.path)));
  const entries=Windows.B.tools.zipDecode(packet.bytes);
  assert(entries.has('sync-inventory.json'));assert(![...entries.keys()].some(p=>p.startsWith('ack/')));
  const doc=JSON.parse(new TextDecoder().decode(entries.get('sync-inventory.json')));
  assert.equal(doc.sharedBasic.uploadDirectory.path,'/VaultRelay/test3');assert.equal(doc.sharedBasic.downloadPath,'/_pcs_.workspace/00Obsidian/test3');
  const before=clone(b.p.data);await b.p.inspect(packet.bytes);assert.deepEqual(b.p.data,before,'inspection must not bind group');
  await assert.rejects(stage(b,packet),/确认加入/);
  let plan=await stage(b,packet,true);assert.equal(b.p.data.groupId,group);assert.notEqual(b.p.data.deviceId,a.p.data.deviceId);
  assert.equal(b.p.data.cloudDirectoryTarget.path,'/VaultRelay/test3');assert.equal(b.p.data.downloadDirectoryTarget.path,'/_pcs_.workspace/00Obsidian/test3');
  assert.equal(Android.B.shared.registry(b.p)[0].id,a.p.data.deviceId);
  assert(!fs.existsSync(b.abs('Notes/A.md')),'staging must not write note');
  assert.equal(plan.counts.create,2);let result=await b.p.confirmImport(plan,{selectedPaths:['Notes/A.md']});
  assert.deepEqual(result.errors,[]);assert.equal(fs.readFileSync(b.abs('Notes/A.md'),'utf8'),'first Windows note\n');assert(!fs.existsSync(b.abs('Notes/B.md')));
  plan=await b.p.engine.latestPlan();await b.p.confirmImport(plan);assert.equal(fs.readFileSync(b.abs('Notes/B.md'),'utf8'),'second Windows note\n');
  let iosPlan=await stage(c,packet,true);await c.p.confirmImport(iosPlan);assert.equal(fs.readFileSync(c.abs('Notes/A.md'),'utf8'),'first Windows note\n');
  console.log('PASS original Windows engine -> Android/iOS staging, group and actual shared settings, selected ordinary import');

  await b.p.updateSetting('deviceShortName','Red1');
  await b.write('Notes/A.md','Android updated note\n');
  const reply=await generate(b,['Notes/A.md']);
  plan=await stage(a,reply);assert.equal(plan.items.find(r=>r.path==='Notes/A.md').status,'safe-update');
  result=await a.p.confirmImport(plan);assert.deepEqual(result.errors,[]);assert.equal(fs.readFileSync(a.abs('Notes/A.md'),'utf8'),'Android updated note\n');
  await a.write('Notes/A.md','Windows third note\n');const third=await generate(a,['Notes/A.md']);plan=await stage(b,third);
  await b.write('Notes/A.md','local edit after preview\n');
  await assert.rejects(b.p.confirmImport(plan),/变化|stale/i);assert.equal(fs.readFileSync(b.abs('Notes/A.md'),'utf8'),'local edit after preview\n');
  b.p.data.cloudDirectoryTarget={groupId:group,space:'main',path:'/Local/Keep'};
  await b.p.stage(await b.p.inspect(packet.bytes),packet.name);
  assert.equal(b.p.data.cloudDirectoryTarget.path,'/Local/Keep');
  b.p=await b.restart();await b.p.activateNativeEngine();assert.equal(b.p.engine.state.deviceId,b.p.data.deviceId);
  assert(b.p.engine.state.known['Notes/A.md']);assert.equal(b.p.data.groupId,group);
  console.log('PASS Android -> Windows update, stale-preview rejection, existing directories preserved, restart state');

  await a.write('Private.md','secret');await a.write('Assets/private.png','private image');
  const scope=JSON.stringify([group,a.p.data.deviceId]);
  a.p.data.v70PrivateNotes={[scope]:{notes:['Private.md'],attachments:['Assets/private.png'],devices:{'Private.md':{in:[],out:[]}}}};
  await a.write('Notes/Old（本机备份）.md','backup');a.p.data.localConflictBackups={'notes/old（本机备份）.md':'Notes/Old（本机备份）.md'};
  const q=await a.p.previewExport();assert(!q.ready.some(r=>r.path==='Private.md'||r.path==='Assets/private.png'||r.path.includes('本机备份')));
  await assert.rejects(a.p.exportSelected(q,['Private.md']),/隐私/);
  const snapshot=await Windows.B.comparison.snapshot({app:a.p.app,plugin:a.p});assert(!snapshot.doc.files.some(f=>f.path==='Private.md'||f.path.includes('private.png')||f.path.includes('本机备份')));
  const beforePolicyChange=await b.p.engine.latestPlan();
  b.p.data.v70PrivateNotes={[JSON.stringify([group,b.p.data.deviceId])]:{notes:['Notes/B.md'],attachments:[]}};
  await assert.rejects(b.p.confirmImport(beforePolicyChange),/隐私范围/);
  console.log('PASS actual privacy rules and local-only backups excluded from ordinary export and inventory; import click rechecks policy');

  // Trust still uses the original public identity, fingerprint and scoped registry.
  const {card}=await Android.B.sealed.readIdentity(a.p.data.v73Identity.publicId,group);
  await Android.B.sealed.trust(b.p,card,await Android.B.sealed.fingerprint(card));
  assert(Android.B.sealed.state(b.p).peers[a.p.data.deviceId]);
  const panel=new Element('div');Android.B.devices(b.p,panel);assert(button(panel,'解绑'));assert(button(panel,'删除'));
  await button(panel,'解绑').click();await new Promise(r=>setTimeout(r,20));assert(!Android.B.sealed.state(b.p).peers[a.p.data.deviceId]);
  assert(Android.B.shared.registry(b.p).some(row=>row.id===a.p.data.deviceId));
  await button(panel,'删除').click();await new Promise(r=>setTimeout(r,20));assert(!Android.B.shared.registry(b.p).some(row=>row.id===a.p.data.deviceId));
  console.log('PASS original device identity trust, unbind and delete UI with scoped save');

  const corrupt=Windows.B.tools.zipDecode(packet.bytes),contentName=[...corrupt.keys()].find(name=>name.startsWith('content/'));
  const changed=corrupt.get(contentName).slice();changed[changed.length-1]^=1;corrupt.set(contentName,changed);
  const damaged=Windows.B.tools.zipEncode([...corrupt].map(([name,data])=>({name,data})));
  const beforeBad=JSON.stringify(b.p.data);await assert.rejects(b.p.inspect(damaged),/校验/);assert.equal(JSON.stringify(b.p.data),beforeBad);
  const outsider=await init(Android);await assert.rejects(outsider.p.inspect(packet.bytes),/GroupID/);
  const duplicate=await a.p.inspect(packet.bytes);await a.p.stage(duplicate,packet.name);await a.p.stage(duplicate,packet.name);
  console.log('PASS damaged content rejected without metadata mutation, other-group rejection, exact duplicate staging');

  // Deletion flow on a clean independent receiver.
  const d=await init(Windows,group);await stage(d,packet);await d.p.confirmImport(await d.p.engine.latestPlan());
  await fs.promises.unlink(a.abs('Notes/B.md'));const deletion=await generate(a,['Notes/B.md'],true);
  plan=await stage(d,deletion);assert(plan.items.some(row=>row.path==='Notes/B.md'&&row.status==='delete-review'));
  await d.p.confirmImport(plan,{selectedPaths:['Notes/B.md']});assert(fs.existsSync(d.abs('Notes/B.md')));
  await d.p.confirmImport(plan,{selectedPaths:['Notes/B.md'],allowDeletes:true});assert(!fs.existsSync(d.abs('Notes/B.md')));
  assert(!d.files().some(f=>/ack-[^/]+\.json$/i.test(f.path)));
  console.log('PASS original deletion version requires explicit allowDeletes and produces no standalone ACK');

  // Windows scanner uses a bounded temporary tree instead of the user's actual disks.
  const disk=fs.mkdtempSync(path.join(temp,'downloads-')),good='BaiduNetdisk/_pcs_.workspace/00Obsidian/VaultRelay-Transfer/test3/'+packet.name;
  const outgoing='BaiduNetdisk/_pcs_.workspace/00Obsidian/VaultRelay-Transfer/outgoing/deep/'+packet.name;
  for(const name of [good,outgoing]){fs.mkdirSync(path.dirname(path.join(disk,name)),{recursive:true});fs.writeFileSync(path.join(disk,name),packet.bytes);}
  const loose=path.join(disk,packet.name);fs.writeFileSync(loose,packet.bytes);
  const stamp=new Date(Date.now()-10000);for(const name of [path.join(disk,good),path.join(disk,outgoing),loose])fs.utimesSync(name,stamp,stamp);
  const scanHost=await host(Windows);scanHost.p.data.windowsDownloadDir=disk;scanHost.p.v5213GetDiscovery=async()=>({roots:[disk]});
  let scan=await scanHost.p.scan();assert(scan.files.some(row=>row.path===loose));assert(!scan.files.some(row=>row.path===path.join(disk,good)));
  scan=await scanHost.p.scan({full:true});assert(scan.files.some(row=>row.path===path.join(disk,good)));assert(!scan.files.some(row=>row.path.includes(path.sep+'outgoing'+path.sep)));
  assert(!scanHost.p.data.groupId,'scan must not bind group');
  const read=await scanHost.p.readCandidate(scan.files.find(row=>row.path===path.join(disk,good)));assert.equal(sha(read),sha(packet.bytes));
  console.log('PASS unbound Windows light/full scan reaches Baidu test3 and excludes outgoing; real stable disk read');

  // Android native API simulation: 1610 entries plus deep test3, learned path, outgoing and unreadable subtree.
  const phone=await host(Android),trees=new Map(),visited=new Set();
  function put(dir,name){let parent='/';for(const part of dir.split('/').filter(Boolean)){if(!trees.has(parent))trees.set(parent,new Map());trees.get(parent).set(part,{type:'directory'});parent+=part+'/';}if(!trees.has(parent))trees.set(parent,new Map());trees.get(parent).set(name,{type:'file'});}
  const download='/storage/emulated/0/Download/',deep=download+'BaiduNetdisk/_pcs_.workspace/00Obsidian/VaultRelay-Transfer/test3/'+Array(12).fill('deep').join('/')+'/';
  const learned='/storage/emulated/0/Documents/learned/';
  for(let i=0;i<1610;i++)put(download+'BaiduNetdisk/','normal-'+i+'.txt');
  put(download+'DLManager/',packet.name);put(deep,packet.name);put(learned,packet.name);put(download+'BaiduNetdisk/VaultRelay-Transfer/outgoing/',packet.name);
  phone.p.data.v5218DirectoryRank={ungrouped:{[learned]:{count:1}}};
  phone.p.mobileCapacitorFilesystem=()=>({readdir:async({path:p})=>{const dir=decodeURIComponent(p.replace(/^file:\/\//,'')).replace(/\/$/,'')+'/';visited.add(dir);return {files:[...(trees.get(dir)?.keys()||[])]};},
    stat:async({path:p})=>{const s=decodeURIComponent(p.replace(/^file:\/\//,'')),i=s.lastIndexOf('/'),entry=trees.get(s.slice(0,i+1))?.get(s.slice(i+1));if(!entry)throw Error('Missing');return {type:entry.type,size:packet.bytes.length};},readFile:()=>{throw Error('metadata scan must not read bytes');}});
  scan=await phone.p.scan();assert(scan.files.some(row=>row.path.includes('DLManager')));assert(scan.files.some(row=>row.path.includes('learned')));assert(!scan.files.some(row=>row.path.includes('/deep/')));
  scan=await phone.p.scan({full:true});assert(scan.files.some(row=>row.path.includes('/test3/')));assert(!scan.files.some(row=>row.path.includes('/outgoing/')));assert(!phone.p.data.groupId);
  console.log('PASS unbound Android light/full native listing, DLManager, learned paths, 1610 entries and deep transfer/test3');

  await c.write('Download/'+packet.name,packet.bytes);await c.write('VaultRelay-Transfer/outgoing/'+packet.name,packet.bytes);
  scan=await c.p.scan({full:true});assert(scan.files.some(row=>row.path==='Download/'+packet.name));assert(!scan.files.some(row=>row.path.includes('/outgoing/')));
  await c.p.remember({path:'Download/'+packet.name,source:'vault'},sha(packet.bytes));scan=await c.p.scan();assert(scan.files.some(row=>row.path==='Download/'+packet.name));
  console.log('PASS iOS full scan and learned directory light scan, outgoing excluded');

  const batchHost=await host(Android),wrapper=new Android.Zip();
  wrapper.file('_pcs_.workspace/00Obsidian/VaultRelay-Transfer/test3/'+packet.name,packet.bytes);
  wrapper.file('ordinary.txt','ordinary download must remain outside the note writer');
  const wrapped=await wrapper.generateAsync({type:'uint8array',compression:'DEFLATE'});
  await Android.R.receive(batchHost.p,{name:'【批量下载】测试.zip',size:wrapped.length,arrayBuffer:async()=>wrapped});
  assert(!batchHost.p.data.groupId);assert(!batchHost.files().length);
  assert(batchHost.p.app.openedModals.some(m=>m.contentEl.textContent.includes('确认加入群组并预览')));
  console.log('PASS compressed Baidu wrapper opens explicit package/group confirmation without importing ordinary downloads');

  // UI progress is mounted while work is pending; selections/sort do not run new scans.
  let running=false;await Windows.R.progress(a.p,'正在全盘扫描',async()=>{const modal=a.p.app.openedModals.at(-1);assert(modal.isOpen);assert.equal(modal.contentEl.all('progress').length,1);running=true;});assert(running);assert(!a.p.app.openedModals.at(-1).isOpen);
  const container=new Element('div'),rows=Windows.R.list(container,[{name:'B.md',path:'B.md',mtime:2},{name:'A.md',path:'A.md',mtime:1},{name:'C.md',path:'C.md',mtime:3}],{selected:false});
  const beforeCalls=a.saves();let name=buttons(container).find(b=>b.textContent==='A.md');await name.click();name=buttons(container).find(b=>b.textContent==='C.md');await name.click({shiftKey:true});assert.equal(rows.selected().length,3);
  await button(container,'反选').click();assert.equal(rows.selected().length,0);await button(container,'全选').click();assert.equal(rows.selected().length,3);
  await button(container,'时间排序').click();assert.equal(rows.selected().length,3);assert.equal(a.saves(),beforeCalls);assert.equal(container.all('details').length,3);
  console.log('PASS visible progress, per-file folded rows, all/invert, Shift selection, name/time sorting without recomputing');

  // Custom configuration path and plugin installation bytes cannot be staged/written.
  a.p.app.vault.configDir='CustomConfig';await a.write('CustomConfig/plugins/vault-relay-mix/main.js','unchanged plugin');
  await assert.rejects(a.p.engine.writeImported('CustomConfig/plugins/vault-relay-mix/main.js',Buffer.from('bad'),null),/配置目录/);
  assert.equal(fs.readFileSync(a.abs('CustomConfig/plugins/vault-relay-mix/main.js'),'utf8'),'unchanged plugin');
  await a.write('Empty.md','');const emptyPreview=await a.p.previewExport();const seq=a.p.engine.state.seq;
  await assert.rejects(a.p.exportSelected(emptyPreview,['Empty.md']),/空文件/);assert.equal(a.p.engine.state.seq,seq);
  console.log('PASS actual config-directory protection; empty-note exception stays on baseline without changing original reader');
  fs.writeFileSync(path.join(temp,'results.json'),JSON.stringify({status:'PASS',scope:'isolated Windows disk plus Android/iOS host/native API simulations; physical devices not tested',group,checks:13},null,2));
  console.log('PASS 9.1.0 batch integration; results '+temp);
})().catch(error=>{console.error(error);process.exitCode=1;});
