'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createHash,webcrypto}=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),hash=x=>createHash('sha256').update(x).digest('hex');
const main=read('main.js'),record=JSON.parse(read('ORIGINAL-TEMP-STAGE-SOURCE.json'));
assert.equal(record.version,'9.11.0');assert.equal(record.blocks.length,2);assert.equal(record.cumulativeOriginalExcerptCount,52);
const marker='\n// 9.11.0 temporary-stage control';assert(main.includes(marker));
assert.equal(hash(main.slice(0,main.indexOf(marker))),record.baselineRuntimeSha256,'9.9 exact runtime prefix');
for(const [file,digest]of Object.entries(record.baselineFiles))assert.equal(hash(read(file)),digest,'passed source unchanged: '+file);
const original=read('src/original-temp-stage.js'),adapter=read('src/temp-stage-adapter.js'),addition=original+adapter;
for(const b of record.blocks){const begin='// BEGIN ORIGINAL '+b.id+'\n',end='// END ORIGINAL '+b.id+'\n';assert.equal(original.split(begin).length,2);assert.equal(original.split(end).length,2);assert.equal(hash(original.slice(original.indexOf(begin)+begin.length,original.indexOf(end))),b.sha256,b.id);}
assert.equal(record.modifiedBlocks.length,1);
const modified=record.modifiedBlocks[0],beginModified='// BEGIN MODIFIED '+modified.id+'\n',endModified='// END MODIFIED '+modified.id+'\n';
const modifiedLine=original.slice(original.indexOf(beginModified)+beginModified.length,original.indexOf(endModified));
assert.equal(hash(modifiedLine),modified.modifiedSha256);
assert.equal(hash(modifiedLine.replace('try{','try{'+modified.removedExactStatement)),modified.originalSha256,'exactly one original statement removed');
assert(!addition.includes('writeFileSync'),'no body write in new runtime fragments or adapter');
const restoredPrior=original
  .replace('// 9.11.0 temporary-stage control: two exact fragments and one explicitly modified line.','// 9.10.0 original temporary-write fragments, with separate diagnostic assembly.')
  .replace('// BEGIN MODIFIED '+modified.id,'// BEGIN ORIGINAL temp_write_sync_close')
  .replace('// END MODIFIED '+modified.id,'// END ORIGINAL temp_write_sync_close')
  .replace(modifiedLine,modifiedLine.replace('try{','try{'+modified.removedExactStatement))
  .replace('observe the empty temporary file','observe the temporary bytes');
assert.equal(hash(restoredPrior),record.comparison.originalTempStageSha256,'only documented statement/comment changes from frozen 9.10 fragment source');
for(const name of ['renameSync','readPack(','VRCore','VREngine','loadAsync(','writeVault(','privateBackup(','writeImported(','restoreFormatOnly(','child_process','function atomicWrite'])assert(!addition.includes(name),'final commit/new reader excluded: '+name);
assert(!main.includes('function atomicWrite'));assert(main.includes('Zip.loadAsync'));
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
const temp=fs.mkdtempSync(path.join(__dirname,'.temp-stage-')),NOTE='Vault Relay MD 实验.md',ROOT='VaultRelay-Transfer/review-9.11.0';
const snapshot=base=>fs.readdirSync(base,{withFileTypes:true}).flatMap(e=>{const f=path.join(base,e.name);return e.isSymbolicLink()?[[f,'symlink']]:e.isDirectory()?[[f,'directory'],...snapshot(f)]:[[f,hash(fs.readFileSync(f))]];}).sort((a,b)=>a[0].localeCompare(b[0]));
async function host(desktop=true,ios=false,{fsOverride=fs,cryptoOverride,missingBase=false}={}){
  const base=fs.mkdtempSync(path.join(temp,'host-')),abs=p=>path.join(base,...p.split('/')),loaded=[],notices=[];let saves=0;
  const saved={groupId:'keep-group',deviceId:'keep-device',v70PrivateNotes:{keep:{notes:['Secret.md']}},keep:{nested:true}};
  class TFile{constructor(p){this.path=p;this.stat={mtime:fs.statSync(abs(p)).mtimeMs};}}
  class Plugin{constructor(){this.commands=new Map();this.cleanups=[];}loadData=async()=>structuredClone(saved);saveData=async()=>{saves++;};addCommand(c){this.commands.set(c.id,c.callback);}register(fn){this.cleanups.push(fn);}registerDomEvent(el,event,fn){el.addEventListener(event,fn);}}
  class Modal{constructor(app){this.app=app;this.modalEl=new Element('modal');this.contentEl=new Element('content');}open(){this.isOpen=true;this.app.modals.push(this);}close(){this.isOpen=false;}}
  const sandbox={module:{exports:{}},TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,crypto:webcrypto,setTimeout,clearTimeout,btoa,atob,URL,URLSearchParams,console,
    document:{createElement(tag){assert.equal(tag,'input');return new Element(tag);},body:{appendChild(){}}},window:{open(){}},
    require(id){if(id==='obsidian'){loaded.push(id);return {Plugin,TFile,Modal,Notice:class{constructor(text){notices.push(text);}},Platform:{isDesktopApp:desktop,isAndroidApp:!desktop&&!ios,isIosApp:ios,isMobileApp:!desktop}};}
      if(!desktop){assert.equal(id,'stream','only inherited JSZip optional probe');throw Error('optional stream unavailable');}
      assert(['stream','fs','path','crypto','node:fs','node:path'].includes(id),id);loaded.push(id);return ['fs','node:fs'].includes(id)?fsOverride:id==='crypto'&&cryptoOverride?cryptoOverride:require(id);}};
  if(desktop)Object.assign(sandbox,{Buffer,setImmediate});
  vm.runInNewContext(main+'\nmodule.exports.probe={R:TempStageRuntime,loadOriginalTempStage};',sandbox,{filename:'main.js'});
  const Type=sandbox.module.exports,plugin=new Type(),file=p=>{if(!fs.existsSync(abs(p)))return null;return fs.statSync(abs(p)).isDirectory()?{path:p,children:[]}:new TFile(p);};
  const put=async(p,bytes)=>{fs.mkdirSync(path.dirname(abs(p)),{recursive:true});fs.writeFileSync(abs(p),bytes);};
  const vault={configDir:'.obsidian',getAbstractFileByPath:file,readBinary:async f=>new Uint8Array(fs.readFileSync(abs(f.path))).buffer,adapter:{getBasePath:()=>missingBase?'relative':base}};
  plugin.app={vault,modals:[]};await plugin.onload();assert.equal(plugin.commands.size,7);assert.equal(saves,0);assert(loaded.every(x=>['obsidian','stream'].includes(x)),'new Node helpers stay lazy');
  return {base,abs,put,vault,plugin,Type,loaded,notices,saves:()=>saves,...Type.probe};
}
const wait=async(predicate)=>{for(let i=0;i<1000&&!predicate();i++)await new Promise(r=>setTimeout(r,5));assert(predicate(),'operation completed');};
const button=(el,text)=>el.all('button').find(b=>b.text===text);
(async()=>{
  const calls=[];let latestTemp;
  const observedFs=new Proxy(fs,{get(target,key){
    if(key==='renameSync')return()=>{throw Error('final rename must never run');};
    if(key==='writeFileSync')return()=>{calls.push(['writeFileSync']);throw Error('body write must never run');};
    if(['mkdirSync','openSync','writeFileSync','fsyncSync','closeSync','readFileSync','unlinkSync'].includes(key))return(...args)=>{
      calls.push([key,...args.slice(0,key==='openSync'?3:1)]);
      if(key==='openSync'){latestTemp=args[0];assert(args[0].includes((ROOT+'/checked/').replaceAll('/',path.sep)));assert.equal(args[1],'wx');assert.equal(args[2],0o600);}
      return target[key](...args);
    };
    return target[key];
  }});
  const h=await host(true,false,{fsOverride:observedFs}),text=Buffer.from('\ufeffWindows 临时阶段测试\r\n第二行\n');
  await h.put(NOTE,text);await h.put('Other.md','keep unrelated');for(const dir of ['.obsidian','CustomConfig'])for(const name of ['main.js','manifest.json'])await h.put(dir+'/plugins/vault-relay-mix/'+name,'keep '+name);
  const before=snapshot(h.base),settings=JSON.stringify(h.plugin.data),context=new h.R.Context(h.plugin),result=await context.run();
  const files=rows=>rows.filter(([,kind])=>kind!=='directory');
  assert.equal(result.sha256,hash(text));assert.equal(result.bytes,0);assert.match(result.temporary,/\.md\.partial-[a-f0-9]{32}$/);
  assert.deepEqual(files(snapshot(h.base)),files(before));assert(!fs.existsSync(latestTemp));assert(!fs.existsSync(h.abs(ROOT+'/checked/'+hash(text)+'.md')));
  const operations=calls.map(([op])=>op);for(const op of ['openSync','fsyncSync','closeSync','unlinkSync'])assert(operations.includes(op),op+' actually ran');
  assert.equal(operations.filter(op=>op==='writeFileSync').length,0,'forbidden body write was never called');
  const ordered=['openSync','fsyncSync','closeSync','readFileSync','unlinkSync'];let index=-1;for(const op of ordered){index=operations.indexOf(op,index+1);assert(index>=0,'expected order '+op);}
  assert.equal(JSON.stringify(h.plugin.data),settings);assert.equal(h.saves(),0);
  const secondBefore=snapshot(h.base),second=await context.run();assert.notEqual(second.temporary,result.temporary);assert.deepEqual(snapshot(h.base),secondBefore);
  await h.put(NOTE,'');const emptyBefore=snapshot(h.base),empty=await context.run();assert.equal(empty.sha256,hash(''));assert.equal(empty.bytes,0);assert.deepEqual(snapshot(h.base),emptyBefore);
  await h.put(NOTE,text);const finalPath=ROOT+'/checked/'+hash(text)+'.md';await h.put(finalPath,'existing final content must survive');const finalBefore=snapshot(h.base);await context.run();assert.deepEqual(snapshot(h.base),finalBefore);
  await h.put(NOTE,Buffer.alloc(2*1024*1024+1));const oversized=snapshot(h.base),callCount=calls.length;await assert.rejects(context.run(),/2 MiB/);assert.deepEqual(snapshot(h.base),oversized);assert.equal(calls.length,callCount);await h.put(NOTE,text);
  console.log('PASS frozen 9.9 prefix and 52 exact original units/fragments + 1 explicitly modified line; actual open wx/fsync/close/empty readback/unlink in order, nonempty/BOM/newline/empty inputs all produce zero temporary bytes, repeat cleanup and existing final file unchanged; zero body write and zero rename');
  for(const p of ['../escape.md','.obsidian/plugins/vault-relay-mix/main.js',ROOT+'/checked/main.md',finalPath+'/extra'])assert.throws(()=>context.destination(p),/路径无效/);
  h.vault.configDir='VaultRelay-Transfer';const protectedBefore=snapshot(h.base),protectedCalls=calls.length;await assert.rejects(context.run(),/配置目录/);assert.deepEqual(snapshot(h.base),protectedBefore);assert.equal(calls.length,protectedCalls);h.vault.configDir='.obsidian';
  const custom=await host();await custom.put(NOTE,text);custom.vault.configDir=ROOT+'/checked';const customBefore=snapshot(custom.base);await assert.rejects(new custom.R.Context(custom.plugin).run(),/配置目录/);assert.deepEqual(snapshot(custom.base),customBefore);
  const junction=await host();await junction.put(NOTE,text);const outside=fs.mkdtempSync(path.join(temp,'outside-'));fs.symlinkSync(outside,junction.abs('VaultRelay-Transfer'),'junction');const outsideBefore=snapshot(outside);await assert.rejects(new junction.R.Context(junction.plugin).run(),/链接|重定向/);assert.deepEqual(snapshot(outside),outsideBefore);
  const relative=await host(true,false,{missingBase:true});await relative.put(NOTE,text);const relativeBefore=snapshot(relative.base);await assert.rejects(new relative.R.Context(relative.plugin).run(),/真实路径/);assert.deepEqual(snapshot(relative.base),relativeBefore);
  const missing=await host();await assert.rejects(new missing.R.Context(missing.plugin).run(),/创建/);assert(missing.loaded.every(x=>['obsidian','stream'].includes(x)));assert.equal(snapshot(missing.base).length,0);
  console.log('PASS actual config directory, traversal, relative base, Windows junction and missing/oversized input guards before disk modification');
  for(const operation of ['openSync','fsyncSync','readFileSync']){
    let closes=0,unlinks=0;
    const injected=new Proxy(fs,{get(target,key){if(key===operation)return()=>{throw Error('injected '+operation+' failure');};if(key==='closeSync')return(...args)=>{closes++;return target[key](...args);};if(key==='unlinkSync')return(...args)=>{unlinks++;return target[key](...args);};return target[key];}});
    const failure=await host(true,false,{fsOverride:injected});await failure.put(NOTE,text);fs.mkdirSync(failure.abs(ROOT+'/checked'),{recursive:true});const failureBefore=snapshot(failure.base);
    await assert.rejects(new failure.R.Context(failure.plugin).run(),new RegExp('injected '+operation));assert.deepEqual(snapshot(failure.base),failureBefore);assert.equal(failure.saves(),0);
    assert.equal(closes,operation==='openSync'?0:1);assert.equal(unlinks,operation==='openSync'?0:1);
  }
  const invalid=new Proxy(fs,{get(target,key){if(key==='readFileSync')return()=>Buffer.from('injected mismatch');return target[key];}}),corrupt=await host(true,false,{fsOverride:invalid});await corrupt.put(NOTE,text);fs.mkdirSync(corrupt.abs(ROOT+'/checked'),{recursive:true});const corruptBefore=snapshot(corrupt.base);await assert.rejects(new corrupt.R.Context(corrupt.plugin).run(),/回读校验失败/);assert.deepEqual(snapshot(corrupt.base),corruptBefore);
  const fixedCrypto={...require('node:crypto'),randomBytes:n=>Buffer.alloc(n)},collision=await host(true,false,{cryptoOverride:fixedCrypto});await collision.put(NOTE,text);const colliding=ROOT+'/checked/'+hash(text)+'.md.partial-'+'0'.repeat(32);await collision.put(colliding,'pre-existing temporary file');const collisionBefore=snapshot(collision.base);await assert.rejects(new collision.R.Context(collision.plugin).run(),/EEXIST/);assert.deepEqual(snapshot(collision.base),collisionBefore,'ownership guard preserves pre-existing temporary file');
  const callback=new h.R.Context(h.plugin),d=callback.activate(),stem=callback.destination(finalPath),callbackBefore=snapshot(h.base);assert.throws(()=>d.stageTemporary(stem,text,()=>{throw Error('injected observer failure');}),/observer/);assert.deepEqual(snapshot(h.base),callbackBefore);
  const cleanupFailure=await host(true,false,{fsOverride:new Proxy(fs,{get(target,key){if(key==='unlinkSync')return()=>{throw Error('injected cleanup failure');};return target[key];}})});await cleanupFailure.put(NOTE,text);await assert.rejects(new cleanupFailure.R.Context(cleanupFailure.plugin).run(),/cleanup failure/);assert.equal(files(snapshot(cleanupFailure.base)).filter(([p])=>p.includes('.partial-')).length,1,'cleanup failure is surfaced, not reported as success');
  console.log('PASS open/fsync/readback/observer failure cleanup; body writer proxy throws if invoked; owned descriptor closure; exclusive collision preserves existing temp; cleanup failure reports error and leaves only its experiment temp');
  const uiBefore=snapshot(h.base);h.plugin.commands.get('open-temp-stage-diagnostic')();await wait(()=>h.plugin.app.modals.length>0);const modal=h.plugin.app.modals.at(-1);await button(modal.contentEl,'创建空临时文件并清理').click();await wait(()=>modal.contentEl.textContent.includes('空临时阶段完成'));
  const progress=h.plugin.app.modals.find(m=>m!==modal&&m.contentEl.all('progress').length);assert(progress);assert(!progress.isOpen);assert.equal(modal.contentEl.all('section').length,1);assert.equal(modal.contentEl.all('details').length,1);
  for(const label of ['全选','反选','文件名排序','时间排序'])assert(button(modal.contentEl,label));
  const selects=()=>modal.contentEl.all('button').filter(b=>b.attrs['aria-pressed']!==undefined);await button(modal.contentEl,'反选').click();assert(selects().every(b=>b.attrs['aria-pressed']==='false'));await selects()[0].click({shiftKey:true});assert(selects().every(b=>b.attrs['aria-pressed']==='true'));
  const opensBefore=calls.filter(([op])=>op==='openSync').length;await button(modal.contentEl,'时间排序').click();await button(modal.contentEl,'文件名排序').click();assert.equal(calls.filter(([op])=>op==='openSync').length,opensBefore,'selection and sorting do not rerun stage');assert.deepEqual(snapshot(h.base),uiBefore);assert.equal(h.saves(),0);await button(modal.contentEl,'关闭').click();assert(!modal.isOpen);
  for(const ios of [false,true]){
    const m=await host(false,ios),before=snapshot(m.base);m.plugin.commands.get('open-temp-stage-diagnostic')();await wait(()=>m.plugin.app.modals.length>0);const modal=m.plugin.app.modals.at(-1);assert.match(modal.contentEl.textContent,/电脑运行/);assert(!button(modal.contentEl,'创建空临时文件并清理'));
    await assert.rejects(new m.R.Context(m.plugin).run(),/电脑测试库/);assert.deepEqual(snapshot(m.base),before);assert.equal(m.saves(),0);assert(m.loaded.every(x=>x==='obsidian'));await button(modal.contentEl,'关闭').click();for(const cleanup of m.plugin.cleanups)cleanup();
  }
  console.log('PASS final seven-command progress/list/fold/all/invert/sort/Shift; Android/iPad no-Node guarded new entry; original notes/config/settings preserved');
  fs.writeFileSync(path.join(temp,'results.json'),JSON.stringify({version:'9.11.0',status:'PASS',scope:'Empty temporary disk stage; original body write removed, two exact fragments and one modified line with documented ownership/observer assembly; zero body write or final commit/rename; real Windows and final mobile guarded VM entry; formal scan and physical Obsidian devices pending'},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
