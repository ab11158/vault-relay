'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createHash,webcrypto}=require('node:crypto');
const root=path.resolve(__dirname,'..');
const main=fs.readFileSync(path.join(root,'main.js'),'utf8');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const source=JSON.parse(fs.readFileSync(path.join(root,'DOWNLOAD-DISCOVERY-SOURCE.json'),'utf8'));
assert.equal(sha(main.slice(0,main.indexOf('\n// Local discovery and Android filesystem calls'))),source.parentMainSha256);
const note='Vault Relay MD 实验.md';
const knownName='VR-Grp1Win1-202611300001-00123456789abc.zip';
const old=Date.now()-60000;
class El {
  constructor(label=''){this.label=label;this.children=[];this.handlers={};this.style={};this.attrs={};}
  createEl(tag,opts={}){const e=new El(opts.text);e.tag=tag;this.children.push(e);return e;}
  createDiv(){return this.createEl('div');}
  addEventListener(key,fn){this.handlers[key]=fn;}
  empty(){this.children=[];}
  remove(){}
  removeAttribute(){}
  setAttribute(key,value){this.attrs[key]=value;}
  getAttribute(key){return this.attrs[key];}
  querySelectorAll(selector){const key=selector.slice(1,-1);return this.children.flatMap(c=>[...(key in c.attrs?[c]:[]),...c.querySelectorAll(selector)]);}
  find(label){return this.label===label?this:this.children.map(c=>c.find(label)).find(Boolean);}
  all(tag){return this.children.flatMap(c=>[...(c.tag===tag?[c]:[]),...c.all(tag)]);}
  async click(event={}){await this.handlers.click(event);}
}
async function host(platform,{storage={},data={},drives=[]}={}){
  const base=fs.mkdtempSync(path.join(os.tmpdir(),'relay916-'));
  const abs=p=>path.resolve(base,p),mods=[],saved=[];
  class File{constructor(p){this.path=p;}}
  class Plugin{constructor(){this.commands=new Map();}loadData=async()=>structuredClone(data);saveData=async n=>saved.push(structuredClone(n));addCommand(c){this.commands.set(c.id,c.callback);}register(){}registerDomEvent(e,k,fn){e.addEventListener(k,fn);}}
  class Modal{constructor(){this.modalEl=new El();this.contentEl=new El();}open(){mods.push(this);}close(){this.closed=true;}}
  const desktop=platform==='desktop',android=platform==='android';
  const OBS={Plugin,TFile:File,Modal,Notice:class{constructor(s){mods.push({notice:s});}},Platform:{isDesktopApp:desktop,isAndroidApp:android,isIosApp:!desktop&&!android}};
  const localNames=new Set(),listCalls=[];
  const capPath=p=>decodeURIComponent(p.replace(/^file:\/\//,'')).replace(/\/$/,'');
  const native={
    async readdir({path:p}){const key=capPath(p);listCalls.push(key);if(!Array.isArray(storage[key]))throw Error('OS denied');return {files:storage[key]};},
    async stat({path:p}){const b=storage[capPath(p)];if(!Buffer.isBuffer(b))throw Error('Not a native file');return {type:'file',size:b.length,mtime:old};},
    async readFile({path:p}){return {data:storage[capPath(p)].toString('base64')};},
  };
  const sandbox={module:{exports:{}},TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,URL,URLSearchParams,crypto:webcrypto,atob,btoa,setTimeout,clearTimeout,console,
    document:{createElement:()=>new El(),body:{appendChild(){}}},window:{},
    require(id){if(id==='obsidian')return OBS;if(!desktop){assert.equal(id,'stream');throw Error('no optional stream');}
      if(id==='node:os')return {homedir:()=>base};
      if(id==='node:child_process')return {execFile(file,args,opts,callback){assert.equal(file,'powershell.exe');callback(null,drives.join('\n'));}};
      localNames.add(id);return require(id);
    }};
  if(desktop)Object.assign(sandbox,{Buffer,setImmediate,process:{platform:'win32'}});
  if(android)sandbox.Capacitor={Plugins:{Filesystem:native}};
  vm.runInNewContext(main+'\nmodule.exports.probe={DownloadExperiment,OriginalEnvelope,Zip,TEST_BASIC,ReviewExperiment,DesktopPackRuntime,AdvancedRuntime,VR73Zoom};',sandbox,{filename:'main.js'});
  const Type=sandbox.module.exports,plugin=new Type();
  const put=(p,b)=>{fs.mkdirSync(path.dirname(abs(p)),{recursive:true});fs.writeFileSync(abs(p),b);fs.utimesSync(abs(p),old/1000,old/1000);};
  const get=p=>fs.readFileSync(abs(p));
  const getFile=p=>!fs.existsSync(abs(p))?null:fs.statSync(abs(p)).isDirectory()?{path:p,children:[]}:new File(p);
  const stat=async p=>{if(!fs.existsSync(abs(p)))return null;const s=fs.statSync(abs(p));return {type:s.isDirectory()?'folder':'file',size:s.size,mtime:s.mtimeMs};};
  const list=async p=>{const entries=fs.readdirSync(abs(p),{withFileTypes:true});const make=q=>p?p+'/'+q.name:q.name;
    return {files:entries.filter(x=>x.isFile()).map(make),folders:entries.filter(x=>x.isDirectory()).map(make)};};
  const adapter={getBasePath:()=>base,exists:async p=>fs.existsSync(abs(p)),stat,list,readBinary:async p=>Uint8Array.from(get(p)).buffer};
  const enumerate=(folder='')=>fs.readdirSync(abs(folder),{withFileTypes:true}).flatMap(entry=>{
    const name=folder?folder+'/'+entry.name:entry.name;
    if(entry.isDirectory())return enumerate(name);
    if(!entry.isFile())return [];
    const stat=fs.statSync(abs(name));return [{path:name,stat:{size:stat.size,mtime:stat.mtimeMs}}];
  });
  const vault={getName:()=>platform,getFiles:()=>enumerate(),configDir:'.obsidian',adapter,getAbstractFileByPath:getFile,read:async f=>get(f.path).toString('utf8'),
    readBinary:f=>adapter.readBinary(f.path),createBinary:async(p,b)=>{assert(!fs.existsSync(abs(p)));put(p,Buffer.from(b));return getFile(p);},
    modifyBinary:async(f,b)=>put(f.path,Buffer.from(b)),createFolder:async p=>fs.mkdirSync(abs(p)),delete:async f=>fs.unlinkSync(abs(f.path))};
  plugin.app={vault};await plugin.onload();assert.equal(plugin.commands.size,12);assert.equal(saved.length,0);
  const context=new Type.probe.DownloadExperiment.Context(plugin);
  return {base,abs,get,put,plugin,context,saved,mods,listCalls,localNames,document:sandbox.document,...Type.probe};
}
module.exports={host,sha,note,main,picker};
function picker(name,bytes){return {source:'picker',name,file:{size:bytes.length,arrayBuffer:async()=>Uint8Array.from(bytes).buffer}};}
if(require.main===module)(async()=>{
  const sender=await host('desktop');
  sender.put(note,'First version.');
  const firstPath=await sender.context.exportFixture(), firstName=path.basename(firstPath), first=sender.get(firstPath);
  sender.put(note,'Second version.');
  const secondPath=await sender.context.exportFixture(), secondName=path.basename(secondPath), second=sender.get(secondPath);
  assert.notEqual(firstName,secondName);
  assert.equal((await sender.context.inspect(secondName,Uint8Array.from(second))).inventory.sequence,2);
  await assert.rejects(sender.context.accept(await sender.context.inspectRow(picker(firstName,first)).then(r=>r[0]),{join:true}),/本机发出/);
  const nativeDir='/storage/emulated/0/Download/BaiduNetdisk/_pcs_.workspace/00Obsidian/VaultRelay-Transfer/test3';
  const nativeSeed='/storage/emulated/0/Download/BaiduNetdisk';
  const storage={};
  const parts=nativeDir.slice(nativeSeed.length+1).split('/');
  let parent=nativeSeed;
  for(const name of parts){storage[parent]=[{name,type:'directory'}];parent+='/'+name;}
  storage[nativeDir]=[{name:firstName,type:'file',mtime:old}];storage[nativeDir+'/'+firstName]=first;
  storage[nativeDir.slice(0,nativeDir.lastIndexOf('/'))].push({name:'outgoing',type:'directory'});
  const receiver=await host('android',{storage,data:{groupId:'real-group',deviceId:'real-device',keep:true}});
  const c=receiver.context;
  assert.equal((await c.scan(false)).rows.length,0);
  const scanned=await c.scan(true);
  const match=scanned.rows.find(r=>r.name===firstName);
  assert(match);
  assert(!receiver.listCalls.some(p=>p.endsWith('/outgoing')));
  assert.equal(receiver.saved.length,0);
  const [packet]=await c.inspectRow(match);
  await assert.rejects(c.accept(packet),/确认加入/);
  assert.equal(receiver.saved.length,0);
  const local=await receiver.plugin.signedExperimentIdentity();
  const accepted=await c.accept(packet,{join:true});
  assert.equal(c.saved.groupId,receiver.TEST_BASIC.groupId);
  assert.equal(c.saved.deviceId,local.deviceId);
  assert.equal(receiver.plugin.data.groupId,'real-group');
  assert.equal(receiver.plugin.data.deviceId,'real-device');
  assert.deepEqual(receiver.get(accepted.destination),first);
  assert(!fs.existsSync(receiver.abs(note)));
  assert.equal(c.saved.groupShortName,'Grp1');
  assert.equal(c.saved.peers[packet.sender].short,'Win1');
  assert.equal(c.saved.downloadDirectoryTarget.path,'/_pcs_.workspace/MarkdownNoteRelay/Test');
  assert.equal(c.saved.cloudDirectoryTarget.path,'/MarkdownNoteRelay/Transfer');
  assert((await c.scan(false)).rows.some(r=>r.source==='android'&&r.name===firstName));
  await assert.rejects(c.accept({...packet,group:'vg-1111111111111111'}),/其他群组/);
  const changed=await c.inspectRow(picker(secondName,second)).then(r=>r[0]);
  c.saved.cloudDirectoryTarget.path='/MyExistingUpload';
  await c.accept(changed);
  await c.accept(packet);
  assert.equal(c.saved.peers[packet.sender].sequence,2);
  assert.equal(c.saved.cloudDirectoryTarget.path,'/MyExistingUpload');
  receiver.put(accepted.destination,'Existing different data');
  await assert.rejects(c.accept(packet),/保留/);
  assert.equal(receiver.get(accepted.destination).toString(),'Existing different data');
  const malformed=Buffer.from(first);malformed[70]^=0x80;
  await assert.rejects(c.inspectRow(picker(firstName,malformed)));
  assert(!receiver.localNames.size);

  const tablet=await host('ios');
  tablet.put('VaultRelay-Transfer/Dbox/'+firstName,first);
  tablet.put('VaultRelay-Transfer/inbox/'+secondName,second);
  tablet.put('VaultRelay-Transfer/outgoing/'+knownName,first);
  tablet.put('Cloud/VaultRelay-Transfer/test3/'+knownName,first);
  assert.equal((await tablet.context.scan(false)).rows.length,2);
  assert.equal((await tablet.context.scan(true)).rows.length,3);
  const zip=new tablet.Zip();
  zip.file('test3/'+firstName,Uint8Array.from(first));zip.file('not-an-increment.txt','ignore');
  const baidu=await zip.generateAsync({type:'uint8array',compression:'DEFLATE'});
  const [inside]=await tablet.context.inspectRow(picker('【批量下载】示例.zip',baidu));
  assert.equal(inside.name,firstName);
  assert(!tablet.context.saved.groupId);
  tablet.plugin.commands.get('open-download-group-diagnostic')();
  const modal=tablet.mods[0];
  await modal.contentEl.find('轻量扫描').click();
  await modal.contentEl.find('全盘扫描').click();
  assert.deepEqual(tablet.mods.slice(1).map(m=>m.contentEl.all('progress').length),[1,1]);
  assert(tablet.mods.slice(1).every(m=>m.closed));
  for(const label of ['全选','反选','时间排序','文件名排序'])assert(modal.contentEl.find(label));
  assert.equal(tablet.saved.length,0);

  const direct=await host('desktop');
  const external=fs.mkdtempSync(path.join(os.tmpdir(),'relay916-downloads-'));
  const downloaded=path.join(external,firstName);
  fs.writeFileSync(downloaded,first);
  fs.utimesSync(downloaded,old/1000,old/1000);
  direct.plugin.data.windowsDownloadDir=external;
  const directRow=(await direct.context.scan(false)).rows.find(row=>row.path===downloaded);
  assert.equal(directRow?.source,'desktop');
  assert.equal((await direct.context.inspectRow(directRow))[0].digest,sha(first));
  const windows=await host('desktop');
  windows.put('Downloads/'+firstName,first);
  windows.put('Downloads/VaultRelay-Transfer/test3/'+secondName,second);
  windows.put('Downloads/VaultRelay-Transfer/outgoing/'+knownName,first);
  assert.equal((await windows.context.scan(false)).rows.length,1);
  const full=await windows.context.scan(true);
  const found=full.rows.find(r=>r.name===secondName);
  assert(found);
  assert.equal(full.rows.filter(r=>r.name===secondName).length,1);
  assert(!full.rows.some(r=>r.path.includes('outgoing')));
  assert.equal((await windows.context.inspectRow(found))[0].digest,sha(second));
  console.log('PASS 9.16.0: signed device/group join, old snapshot protection, blank directory fill, Android deep and remembered scans, Windows no-clobber intake, iPad Dbox and inbox, batch ZIP, outgoing exclusion and visible scan progress');
})().catch(error=>{console.error(error);process.exitCode=1;});
