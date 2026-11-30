'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createHash,webcrypto}=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),hash=x=>createHash('sha256').update(x).digest('hex');
const main=read('main.js'),record=JSON.parse(read('ORIGINAL-WRITE-SOURCE.json'));
assert.equal(record.version,'9.8.0');assert.equal(record.blocks.length,4);assert.equal(record.cumulativeOriginalExcerptCount,51);
const marker='\n// 9.8.0 exact Windows';assert(main.includes(marker));
assert.equal(hash(main.slice(0,main.indexOf(marker))),record.baselineRuntimeSha256,'9.6 remains an exact runtime prefix');
for(const [file,digest]of Object.entries(record.baselineFiles))assert.equal(hash(read(file)),digest,'passed source unchanged: '+file);
const original=read('src/original-write.js'),adapter=read('src/write-adapter.js'),addition=original+adapter;
for(const b of record.blocks){const begin='// BEGIN ORIGINAL '+b.id+'\n',end='// END ORIGINAL '+b.id+'\n';assert.equal(original.split(begin).length,2);assert.equal(original.split(end).length,2);assert.equal(hash(original.slice(original.indexOf(begin)+begin.length,original.indexOf(end))),b.sha256,b.id);}
for(const name of ['VRCore','readPack(','loadAsync(','nodebuffer','privateBackup(','writeVault(','writeImported(','restoreFormatOnly(','VREngine','child_process'])assert(!addition.includes(name),'read/backup/replacement implementation excluded from addition: '+name);
assert(main.includes('Zip.loadAsync'),'passed ZIP route remains present');
assert(!/createElement\s*\(\s*['"]script['"]/.test(main));
class Element{
  constructor(tag,opts={}){this.tag=tag;this.text=opts.text||'';this.children=[];this.events={};this.style={};this.attrs={};}
  get textContent(){return this.text+this.children.map(e=>e.textContent).join('');}
  set textContent(v){this.text=v;this.children=[];}
  createEl(tag,opts){const e=new Element(tag,opts);this.children.push(e);return e;}createDiv(opts){return this.createEl('div',opts);}
  setAttribute(k,v){this.attrs[k]=v;}removeAttribute(k){delete this.attrs[k];}
  addEventListener(k,fn){(this.events[k] ||= []).push(fn);}empty(){this.text='';this.children=[];}remove(){this.removed=true;}
  all(tag){return this.children.flatMap(e=>[...(e.tag===tag?[e]:[]),...e.all(tag)]);}
  async click(ev={}){for(const fn of this.events.click||[])await fn(ev);await new Promise(r=>setTimeout(r,0));}
}
const temp=fs.mkdtempSync(path.join(__dirname,'.write-')),NOTE='Vault Relay MD 实验.md',ROOT='VaultRelay-Transfer/review-9.8.0';
const snapshot=base=>fs.readdirSync(base,{withFileTypes:true}).flatMap(e=>{const f=path.join(base,e.name);return e.isSymbolicLink()?[[f,'symlink']]:e.isDirectory()?snapshot(f):[[f,hash(fs.readFileSync(f))]];}).sort((a,b)=>a[0].localeCompare(b[0]));
async function host(desktop=true,ios=false,{fsOverride,missingBase=false}={}){
  const base=fs.mkdtempSync(path.join(temp,'host-')),abs=p=>path.join(base,...p.split('/')),loaded=[],notices=[];let saves=0;
  const saved={groupId:'keep-group',deviceId:'keep-device',v70PrivateNotes:{keep:{notes:['Secret.md']}},keep:{nested:true}};
  class TFile{constructor(p){this.path=p;}}
  class Plugin{constructor(){this.commands=new Map();this.cleanups=[];}loadData=async()=>structuredClone(saved);saveData=async()=>{saves++;};addCommand(c){this.commands.set(c.id,c.callback);}register(fn){this.cleanups.push(fn);}registerDomEvent(el,event,fn){el.addEventListener(event,fn);}}
  class Modal{constructor(app){this.app=app;this.modalEl=new Element('modal');this.contentEl=new Element('content');}open(){this.isOpen=true;this.app.modals.push(this);}close(){this.isOpen=false;}}
  const sandbox={module:{exports:{}},TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,crypto:webcrypto,setTimeout,clearTimeout,btoa,atob,URL,URLSearchParams,console,
    document:{createElement(tag){assert.equal(tag,'input');return new Element(tag);},body:{appendChild(){}}},window:{open(){}},
    require(id){if(id==='obsidian'){loaded.push(id);return {Plugin,TFile,Modal,Notice:class{constructor(text){notices.push(text);}},Platform:{isDesktopApp:desktop,isAndroidApp:!desktop&&!ios,isIosApp:ios,isMobileApp:!desktop}};}
      if(!desktop){assert.equal(id,'stream','only inherited JSZip optional probe');throw Error('optional stream unavailable');}
      assert(['stream','fs','path','crypto','node:fs','node:path'].includes(id),id);loaded.push(id);return id==='fs'&&fsOverride?fsOverride:require(id);}};
  if(desktop)Object.assign(sandbox,{Buffer,setImmediate});
  vm.runInNewContext(main+'\nmodule.exports.probe={R:WriteRuntime,loadOriginalWrite};',sandbox,{filename:'main.js'});
  const Type=sandbox.module.exports,plugin=new Type(),file=p=>{if(!fs.existsSync(abs(p)))return null;return fs.statSync(abs(p)).isDirectory()?{path:p,children:[]}:new TFile(p);};
  const put=async(p,bytes)=>{fs.mkdirSync(path.dirname(abs(p)),{recursive:true});fs.writeFileSync(abs(p),bytes);};
  const vault={configDir:'.obsidian',getAbstractFileByPath:file,readBinary:async f=>new Uint8Array(fs.readFileSync(abs(f.path))).buffer,adapter:{getBasePath:()=>missingBase?'relative':base}};
  plugin.app={vault,modals:[]};await plugin.onload();assert.equal(plugin.commands.size,6);assert.equal(saves,0);assert(loaded.every(x=>['obsidian','stream'].includes(x)),'new disk modules stay lazy');
  return {base,abs,put,vault,plugin,Type,loaded,notices,saves:()=>saves,...Type.probe};
}
const wait=async(predicate)=>{for(let i=0;i<1000&&!predicate();i++)await new Promise(r=>setTimeout(r,5));assert(predicate(),'operation completed');};
const button=(el,text)=>el.all('button').find(b=>b.text===text);
(async()=>{
  const h=await host(),text=Buffer.from('\ufeffWindows 副本测试\r\n第二行\n');
  await h.put(NOTE,text);await h.put('Other.md','keep unrelated');for(const dir of ['.obsidian','CustomConfig'])for(const name of ['main.js','manifest.json'])await h.put(dir+'/plugins/vault-relay-mix/'+name,'keep '+name);
  const before=snapshot(h.base),settings=JSON.stringify(h.plugin.data),context=new h.R.Context(h.plugin),result=await context.run(),row=result.rows[0];
  assert(row.created);assert.equal(result.rows.length,1);assert.deepEqual(fs.readFileSync(h.abs(row.path)),text);
  const added=snapshot(h.base).filter(([p])=>!before.some(([old])=>p===old));assert.equal(added.length,1);assert(added[0][0].startsWith(h.abs(ROOT)+path.sep));
  for(const [p,digest]of before)assert.equal(hash(fs.readFileSync(p)),digest);assert.equal(JSON.stringify(h.plugin.data),settings);assert.equal(h.saves(),0);
  const mtime=fs.statSync(h.abs(row.path)).mtimeMs,second=await context.run();assert(!second.rows[0].created);assert.equal(fs.statSync(h.abs(row.path)).mtimeMs,mtime);
  await h.put(NOTE,'new content');const changed=await context.run();assert(changed.rows[0].created);assert.notEqual(changed.rows[0].path,row.path);assert.deepEqual(fs.readFileSync(h.abs(row.path)),text);
  await h.put(NOTE,'');const empty=await context.run();assert(empty.rows[0].created);assert.equal(fs.readFileSync(h.abs(empty.rows[0].path)).length,0);
  await h.put(NOTE,Buffer.alloc(2*1024*1024+1));const oversized=snapshot(h.base);await assert.rejects(context.run(),/2 MiB/);assert.deepEqual(snapshot(h.base),oversized);await h.put(NOTE,text);
  console.log('PASS exact 9.6 prefix, 51 cumulative excerpts and actual original temporary write; raw BOM/newline bytes, repeat skip, changed-content new copy and empty note; input/config/settings preserved');
  fs.writeFileSync(h.abs(row.path),'keep conflicting copy');const collision=snapshot(h.base);await assert.rejects(context.run(),/collision/);assert.deepEqual(snapshot(h.base),collision);fs.writeFileSync(h.abs(row.path),text);
  for(const p of ['../escape.md','.obsidian/plugins/vault-relay-mix/main.js',ROOT+'/checked/main.md',ROOT+'/checked/'+'a'.repeat(64)+'.md/extra'])assert.throws(()=>context.destination(p),/路径无效/);
  h.vault.configDir='VaultRelay-Transfer';const protectedBefore=snapshot(h.base);await assert.rejects(context.run(),/配置目录/);assert.deepEqual(snapshot(h.base),protectedBefore);h.vault.configDir='.obsidian';
  const custom=await host();await custom.put(NOTE,text);custom.vault.configDir=ROOT+'/checked';const customBefore=snapshot(custom.base);await assert.rejects(new custom.R.Context(custom.plugin).run(),/配置目录/);assert.deepEqual(snapshot(custom.base),customBefore);
  const junction=await host();await junction.put(NOTE,text);const outside=fs.mkdtempSync(path.join(temp,'outside-'));fs.symlinkSync(outside,junction.abs('VaultRelay-Transfer'),'junction');const outsideBefore=snapshot(outside);await assert.rejects(new junction.R.Context(junction.plugin).run(),/链接|重定向/);assert.deepEqual(snapshot(outside),outsideBefore);
  const relative=await host(true,false,{missingBase:true});await relative.put(NOTE,text);const relativeBefore=snapshot(relative.base);await assert.rejects(new relative.R.Context(relative.plugin).run(),/真实路径/);assert.deepEqual(snapshot(relative.base),relativeBefore);
  const missing=await host();await assert.rejects(new missing.R.Context(missing.plugin).run(),/创建/);assert(missing.loaded.every(x=>['obsidian','stream'].includes(x)));assert.equal(snapshot(missing.base).length,0);
  console.log('PASS stable collision refuses overwrite; traversal, actual config-dir, relative-base and real Windows junction protection; missing input changes nothing');
  for(const operation of ['writeFileSync','fsyncSync','renameSync']){
    const injected=new Proxy(fs,{get(target,key){if(key===operation)return()=>{throw Error('injected '+operation+' failure');};return target[key];}}),failure=await host(true,false,{fsOverride:injected});await failure.put(NOTE,text);
    const baseline=snapshot(failure.base);await assert.rejects(new failure.R.Context(failure.plugin).run(),new RegExp('injected '+operation));assert.deepEqual(snapshot(failure.base),baseline);assert.equal(failure.saves(),0);
  }
  console.log('PASS original temporary-file cleanup on injected write, fsync and rename failures');
  h.plugin.commands.get('open-write-diagnostic')();await wait(()=>h.plugin.app.modals.length>0);const modal=h.plugin.app.modals.at(-1);await button(modal.contentEl,'保存实验笔记副本').click();await wait(()=>modal.contentEl.textContent.includes('已保留原副本'));
  const progress=h.plugin.app.modals.find(m=>m!==modal&&m.contentEl.all('progress').length);assert(progress);assert(!progress.isOpen);assert.equal(modal.contentEl.all('section').length,1);assert.equal(modal.contentEl.all('details').length,1);
  for(const label of ['全选','反选','文件名排序','时间排序'])assert(button(modal.contentEl,label));
  const selects=()=>modal.contentEl.all('button').filter(b=>b.attrs['aria-pressed']!==undefined);await button(modal.contentEl,'反选').click();assert(selects().every(b=>b.attrs['aria-pressed']==='false'));
  await selects()[0].click({shiftKey:true});assert(selects().every(b=>b.attrs['aria-pressed']==='true'));
  const listBefore=snapshot(h.base);await button(modal.contentEl,'时间排序').click();await button(modal.contentEl,'文件名排序').click();assert.deepEqual(snapshot(h.base),listBefore);assert.equal(h.saves(),0);await button(modal.contentEl,'关闭').click();assert(!modal.isOpen);
  for(const ios of [false,true]){
    const m=await host(false,ios),files=snapshot(m.base);m.plugin.commands.get('open-write-diagnostic')();await wait(()=>m.plugin.app.modals.length>0);const modal=m.plugin.app.modals.at(-1);assert.match(modal.contentEl.textContent,/电脑运行/);assert(!button(modal.contentEl,'保存实验笔记副本'));
    await assert.rejects(new m.R.Context(m.plugin).run(),/电脑测试库/);assert.deepEqual(snapshot(m.base),files);assert.equal(m.saves(),0);assert(m.loaded.every(x=>x==='obsidian'));await button(modal.contentEl,'关闭').click();for(const cleanup of m.plugin.cleanups)cleanup();
  }
  console.log('PASS final six-command progress/list/fold/all/invert/sort/Shift; Android/iPad no-Node guarded entry and unchanged settings');
  fs.writeFileSync(path.join(temp,'results.json'),JSON.stringify({version:'9.8.0',status:'PASS',scope:'Windows host actual original atomicWrite and final command; no newly added ZIP reader; no-Node Android/iPad final entry; formal scan/physical Obsidian devices pending'},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
