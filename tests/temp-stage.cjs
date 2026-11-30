'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createHash,webcrypto}=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),hash=x=>createHash('sha256').update(x).digest('hex');
const main=read('main.js'),record=JSON.parse(read('ORIGINAL-TEMP-STAGE-SOURCE.json'));
assert.equal(record.version,'9.13.0');assert.equal(record.blocks.length,2);assert.equal(record.cumulativeOriginalExcerptCount,52);
const marker='\n// 9.13.0 API-write remediation';assert(main.includes(marker));
assert.equal(hash(main.slice(0,main.indexOf(marker))),record.baselineRuntimeSha256,'9.9 exact runtime prefix');
for(const [file,digest]of Object.entries(record.baselineFiles))assert.equal(hash(read(file)),digest,'passed source unchanged: '+file);
const original=read('src/original-temp-stage.js'),adapter=read('src/temp-stage-adapter.js'),addition=original+adapter;
for(const b of record.blocks){const begin='// BEGIN ORIGINAL '+b.id+'\n',end='// END ORIGINAL '+b.id+'\n';assert.equal(original.split(begin).length,2);assert.equal(original.split(end).length,2);assert.equal(hash(original.slice(original.indexOf(begin)+begin.length,original.indexOf(end))),b.sha256,b.id);}
assert.equal(record.comparison.version,'9.11.0');assert.equal(record.comparison.formalScan,'passed-user-reported');
assert.equal(record.modifiedBlocks.length,0,'replacement async section is explicit new assembly, not claimed original');
assert(!/writeFileSync|\.writeFile\s*\(|writeSync|createWriteStream/.test(addition),'no direct Node body writer');
assert(adapter.includes('await vault.adapter.writeBinary('),'actual awaited official writer');
assert(original.includes('await write(temp,bytes)')&&original.includes('return await inspect(temp)'),'cleanup must await write and observer');
for(const name of ['renameSync','readPack(','VRCore','VREngine','loadAsync(','writeVault(','privateBackup(','writeImported(','restoreFormatOnly(','child_process','function atomicWrite'])assert(!addition.includes(name),'unrelated restoration excluded: '+name);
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
const files=rows=>rows.filter(([,kind])=>kind!=='directory');
const forbidden=['writeFileSync','writeFile','writeSync','appendFileSync','appendFile','createWriteStream','renameSync'];
async function host(desktop=true,ios=false,{fsOverride=fs,cryptoOverride,missingBase=false,apiWrite,events=[],noWriter=false}={}){
  const base=fs.mkdtempSync(path.join(temp,'host-')),abs=p=>path.join(base,...p.split('/')),loaded=[],notices=[],writes=[];let saves=0;
  const saved={groupId:'keep-group',deviceId:'keep-device',v70PrivateNotes:{keep:{notes:['Secret.md']}},keep:{nested:true}};
  class TFile{constructor(p){this.path=p;this.stat={mtime:fs.statSync(abs(p)).mtimeMs};}}
  class Plugin{constructor(){this.commands=new Map();this.cleanups=[];}loadData=async()=>structuredClone(saved);saveData=async()=>{saves++;};addCommand(c){this.commands.set(c.id,c.callback);}register(fn){this.cleanups.push(fn);}registerDomEvent(el,event,fn){el.addEventListener(event,fn);}}
  class Modal{constructor(app){this.app=app;this.modalEl=new Element('modal');this.contentEl=new Element('content');}open(){this.isOpen=true;this.app.modals.push(this);}close(){this.isOpen=false;}}
  const guardedFs=new Proxy(fsOverride,{get(target,key){if(forbidden.includes(key))return()=>{throw Error('forbidden direct writer: '+key);};return target[key];}});
  const sandbox={module:{exports:{}},TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,crypto:webcrypto,setTimeout,clearTimeout,btoa,atob,URL,URLSearchParams,console,
    document:{createElement(tag){assert.equal(tag,'input');return new Element(tag);},body:{appendChild(){}}},window:{open(){}},
    require(id){if(id==='obsidian'){loaded.push(id);return {Plugin,TFile,Modal,Notice:class{constructor(text){notices.push(text);}},Platform:{isDesktopApp:desktop,isAndroidApp:!desktop&&!ios,isIosApp:ios,isMobileApp:!desktop}};}
      if(!desktop){assert.equal(id,'stream','only inherited JSZip optional probe');throw Error('optional stream unavailable');}
      assert(['stream','fs','path','crypto','node:fs','node:path'].includes(id),id);loaded.push(id);return ['fs','node:fs'].includes(id)?guardedFs:id==='crypto'&&cryptoOverride?cryptoOverride:require(id);}};
  if(desktop)Object.assign(sandbox,{Buffer,setImmediate});
  vm.runInNewContext(main+'\nmodule.exports.probe={R:TempStageRuntime,loadOriginalTempStage};',sandbox,{filename:'main.js'});
  const Type=sandbox.module.exports,plugin=new Type(),file=p=>{if(!fs.existsSync(abs(p)))return null;return fs.statSync(abs(p)).isDirectory()?{path:p,children:[]}:new TFile(p);};
  const put=async(p,bytes)=>{fs.mkdirSync(path.dirname(abs(p)),{recursive:true});fs.writeFileSync(abs(p),bytes);};
  const adapter={getBasePath:()=>missingBase?'relative':base};
  if(!noWriter)adapter.writeBinary=async(p,data)=>{
    assert(!path.isAbsolute(p));assert.match(p,/^VaultRelay-Transfer\/review-9\.11\.0\/checked\/[a-f0-9]{64}\.md\.partial-[a-f0-9]{32}$/);
    events.push('api-start');writes.push({path:p,bytes:Buffer.from(new Uint8Array(data))});
    // This is the simulated official host implementation; plugin Node writers are prohibited above.
    if(apiWrite)await apiWrite({p,data,abs,plugin,vault});else await fs.promises.writeFile(abs(p),Buffer.from(new Uint8Array(data)));
    events.push('api-finish');
  };
  const vault={configDir:'.obsidian',getAbstractFileByPath:file,readBinary:async f=>new Uint8Array(fs.readFileSync(abs(f.path))).buffer,adapter};
  plugin.app={vault,modals:[]};await plugin.onload();assert.equal(plugin.commands.size,12);assert.equal(saves,0);assert(loaded.every(x=>['obsidian','stream'].includes(x)),'new Node helpers stay lazy');
  return {base,abs,put,vault,plugin,Type,loaded,notices,writes,saves:()=>saves,...Type.probe};
}
const wait=async(predicate)=>{for(let i=0;i<1000&&!predicate();i++)await new Promise(r=>setTimeout(r,5));assert(predicate(),'operation completed');};
const button=(el,text)=>el.all('button').find(b=>b.text===text);
(async()=>{
  const events=[],calls=[];let latestTemp;
  const observedFs=new Proxy(fs,{get(target,key){if(['mkdirSync','openSync','fsyncSync','closeSync','readFileSync','unlinkSync'].includes(key))return(...args)=>{
    calls.push([key,...args.slice(0,key==='openSync'?3:1)]);events.push(key);
    if(key==='openSync'){latestTemp=args[0];assert(args[0].includes((ROOT+'/checked/').replaceAll('/',path.sep)));assert.equal(args[1],'wx');assert.equal(args[2],0o600);}
    return target[key](...args);
  };return target[key];}});
  const h=await host(true,false,{fsOverride:observedFs,events}),text=Buffer.from('\ufeffWindows API 写入测试\r\n第二行\n');
  await h.put(NOTE,text);await h.put('Other.md','keep unrelated');for(const dir of ['.obsidian','CustomConfig'])for(const name of ['main.js','manifest.json'])await h.put(dir+'/plugins/vault-relay-mix/'+name,'keep '+name);
  const before=snapshot(h.base),settings=JSON.stringify(h.plugin.data),context=new h.R.Context(h.plugin),result=await context.run();
  assert.equal(result.sha256,hash(text));assert.equal(result.bytes,text.length);assert.match(result.temporary,/\.md\.partial-[a-f0-9]{32}$/);
  assert.deepEqual(files(snapshot(h.base)),files(before));assert(!fs.existsSync(latestTemp));assert(!fs.existsSync(h.abs(ROOT+'/checked/'+hash(text)+'.md')));
  assert.equal(h.writes.length,1);assert.deepEqual(h.writes[0].bytes,text);
  let index=-1;for(const op of ['openSync','api-start','api-finish','fsyncSync','closeSync','readFileSync','unlinkSync']){index=events.indexOf(op,index+1);assert(index>=0,'expected awaited order '+op);}
  assert.equal(JSON.stringify(h.plugin.data),settings);assert.equal(h.saves(),0);
  const secondBefore=snapshot(h.base),second=await context.run();assert.notEqual(second.temporary,result.temporary);assert.deepEqual(snapshot(h.base),secondBefore);
  for(const bytes of [Buffer.alloc(0),Buffer.from('plain\n'),Buffer.from([0xff,0,0xfe,0x0d,0x0a])]){
    await h.put(NOTE,bytes);const before=snapshot(h.base),r=await context.run();assert.equal(r.sha256,hash(bytes));assert.equal(r.bytes,bytes.length);assert.deepEqual(h.writes.at(-1).bytes,bytes);assert.deepEqual(snapshot(h.base),before);
  }
  await h.put(NOTE,text);const finalPath=ROOT+'/checked/'+hash(text)+'.md';await h.put(finalPath,'existing final content must survive');const finalBefore=snapshot(h.base);await context.run();assert.deepEqual(snapshot(h.base),finalBefore);
  await h.put(NOTE,Buffer.alloc(2*1024*1024+1));const oversized=snapshot(h.base),callCount=calls.length;await assert.rejects(context.run(),/2 MiB/);assert.deepEqual(snapshot(h.base),oversized);assert.equal(calls.length,callCount);await h.put(NOTE,text);
  console.log('PASS 9.9 prefix and unchanged six-command sources; actual API body write awaited before fsync/close/readback/cleanup; BOM/newline/empty/binary exact bytes, repeat and existing final target preserved; direct Node writers forbidden');
  for(const p of ['../escape.md','.obsidian/plugins/vault-relay-mix/main.js',ROOT+'/checked/main.md',finalPath+'/extra'])assert.throws(()=>context.destination(p),/路径无效/);
  h.vault.configDir='VaultRelay-Transfer';const protectedBefore=snapshot(h.base),protectedCalls=calls.length;await assert.rejects(context.run(),/配置目录/);assert.deepEqual(snapshot(h.base),protectedBefore);assert.equal(calls.length,protectedCalls);h.vault.configDir='.obsidian';
  const custom=await host();await custom.put(NOTE,text);custom.vault.configDir=ROOT+'/checked';const customBefore=snapshot(custom.base);await assert.rejects(new custom.R.Context(custom.plugin).run(),/配置目录/);assert.deepEqual(snapshot(custom.base),customBefore);
  const junction=await host();await junction.put(NOTE,text);const outside=fs.mkdtempSync(path.join(temp,'outside-'));fs.symlinkSync(outside,junction.abs('VaultRelay-Transfer'),'junction');const outsideBefore=snapshot(outside);await assert.rejects(new junction.R.Context(junction.plugin).run(),/链接|重定向/);assert.deepEqual(snapshot(outside),outsideBefore);
  const relative=await host(true,false,{missingBase:true});await relative.put(NOTE,text);const relativeBefore=snapshot(relative.base);await assert.rejects(new relative.R.Context(relative.plugin).run(),/真实路径/);assert.deepEqual(snapshot(relative.base),relativeBefore);
  const missing=await host();await assert.rejects(new missing.R.Context(missing.plugin).run(),/创建/);assert(missing.loaded.every(x=>['obsidian','stream'].includes(x)));assert.equal(snapshot(missing.base).length,0);
  const unavailable=await host(true,false,{noWriter:true});await unavailable.put(NOTE,text);const unavailableBefore=snapshot(unavailable.base);await assert.rejects(new unavailable.R.Context(unavailable.plugin).run(),/二进制写入接口/);assert.deepEqual(snapshot(unavailable.base),unavailableBefore);
  console.log('PASS actual config/custom config, traversal, relative base, junction, missing/oversized input and missing official API guards');
  for(const operation of ['openSync','fsyncSync','readFileSync']){
    let closes=0,unlinks=0;
    const injected=new Proxy(fs,{get(target,key){if(key===operation)return()=>{throw Error('injected '+operation+' failure');};if(key==='closeSync')return(...args)=>{closes++;return target[key](...args);};if(key==='unlinkSync')return(...args)=>{unlinks++;return target[key](...args);};return target[key];}});
    const failure=await host(true,false,{fsOverride:injected});await failure.put(NOTE,text);fs.mkdirSync(failure.abs(ROOT+'/checked'),{recursive:true});const failureBefore=snapshot(failure.base);
    await assert.rejects(new failure.R.Context(failure.plugin).run(),new RegExp('injected '+operation));assert.deepEqual(snapshot(failure.base),failureBefore);assert.equal(failure.saves(),0);assert.equal(closes,operation==='openSync'?0:1);assert.equal(unlinks,operation==='openSync'?0:1);
  }
  for(const partial of [false,true]){
    const failure=await host(true,false,{apiWrite:async({p,abs})=>{if(partial)await fs.promises.writeFile(abs(p),'partial');throw Error('API write failed');}});await failure.put(NOTE,text);fs.mkdirSync(failure.abs(ROOT+'/checked'),{recursive:true});const before=snapshot(failure.base);await assert.rejects(new failure.R.Context(failure.plugin).run(),/API write failed/);assert.deepEqual(snapshot(failure.base),before);
  }
  const corrupt=await host(true,false,{apiWrite:async({p,abs})=>{await fs.promises.writeFile(abs(p),'bad body');}});await corrupt.put(NOTE,text);fs.mkdirSync(corrupt.abs(ROOT+'/checked'),{recursive:true});const corruptBefore=snapshot(corrupt.base);await assert.rejects(new corrupt.R.Context(corrupt.plugin).run(),/回读校验失败/);assert.deepEqual(snapshot(corrupt.base),corruptBefore);
  const fixedCrypto={...require('node:crypto'),randomBytes:n=>Buffer.alloc(n)},collision=await host(true,false,{cryptoOverride:fixedCrypto});await collision.put(NOTE,text);const colliding=ROOT+'/checked/'+hash(text)+'.md.partial-'+'0'.repeat(32);await collision.put(colliding,'pre-existing temporary file');const collisionBefore=snapshot(collision.base);await assert.rejects(new collision.R.Context(collision.plugin).run(),/EEXIST/);assert.deepEqual(snapshot(collision.base),collisionBefore);assert.equal(collision.writes.length,0);
  const callback=new h.R.Context(h.plugin),d=callback.activate(),stem=callback.destination(finalPath),callbackBefore=snapshot(h.base);await assert.rejects(d.stageTemporary(stem,text,async()=>{},()=>{throw Error('injected observer failure');},()=>{}),/observer/);assert.deepEqual(snapshot(h.base),callbackBefore);
  const cleanupFailure=await host(true,false,{fsOverride:new Proxy(fs,{get(target,key){if(key==='unlinkSync')return()=>{throw Error('injected cleanup failure');};return target[key];}})});await cleanupFailure.put(NOTE,text);await assert.rejects(new cleanupFailure.R.Context(cleanupFailure.plugin).run(),/cleanup failure/);assert.equal(files(snapshot(cleanupFailure.base)).filter(([p])=>p.includes('.partial-')).length,1);
  let releaseWrite,started=false;
  const delayed=await host(true,false,{apiWrite:async({p,data,abs})=>{started=true;await new Promise(r=>releaseWrite=r);assert(fs.existsSync(abs(p)),'owned temp not cleaned while write pending');await fs.promises.writeFile(abs(p),Buffer.from(new Uint8Array(data)));}});await delayed.put(NOTE,text);
  let finished=false;const pending=new delayed.R.Context(delayed.plugin).run().then(r=>{finished=true;return r;});await wait(()=>started);assert(!finished);assert.equal(files(snapshot(delayed.base)).filter(([p])=>p.includes('.partial-')).length,1);releaseWrite();assert.equal((await pending).bytes,text.length);assert.equal(files(snapshot(delayed.base)).filter(([p])=>p.includes('.partial-')).length,0);
  let observerRelease,observerStarted=false;const observerPromise=d.stageTemporary(stem,text,async()=>{},async()=>{observerStarted=true;await new Promise(r=>observerRelease=r);return 'observed';},()=>{});await wait(()=>observerStarted);assert.equal(files(snapshot(h.base)).filter(([p])=>p.includes('.partial-')).length,1);observerRelease();assert.equal(await observerPromise,'observed');assert.deepEqual(snapshot(h.base),callbackBefore);
  // Replacing the reserved inode or redirecting its path must never delete the replacement.
  const replaced=await host(true,false,{apiWrite:async({p,abs})=>{await fs.promises.rename(abs(p),abs(p)+'.original');await fs.promises.writeFile(abs(p),'replacement must survive');}});await replaced.put(NOTE,text);await assert.rejects(new replaced.R.Context(replaced.plugin).run(),/身份已变化/);assert.equal(fs.readFileSync(replaced.abs(replaced.writes[0].path),'utf8'),'replacement must survive');
  const aliasOutside=fs.mkdtempSync(path.join(temp,'alias-outside-'));let redirected;
  const aliasFs=new Proxy(fs,{get(target,key){if(key==='readFileSync')return(p,...args)=>{const bytes=fs.readFileSync(p,...args),dir=path.dirname(p);redirected=path.join(aliasOutside,path.basename(p));fs.writeFileSync(redirected,'external replacement must survive');fs.renameSync(dir,dir+'.original');fs.symlinkSync(aliasOutside,dir,'junction');return bytes;};return target[key];}});
  const alias=await host(true,false,{fsOverride:aliasFs});await alias.put(NOTE,text);await assert.rejects(new alias.R.Context(alias.plugin).run(),/链接|重定向|身份/);assert.equal(fs.readFileSync(redirected,'utf8'),'external replacement must survive');assert(fs.lstatSync(path.dirname(alias.abs(alias.writes[0].path))).isSymbolicLink());
  const changedConfig=await host(true,false,{apiWrite:async({p,data,abs,vault})=>{await fs.promises.writeFile(abs(p),Buffer.from(new Uint8Array(data)));vault.configDir=ROOT;}});await changedConfig.put(NOTE,text);await assert.rejects(new changedConfig.R.Context(changedConfig.plugin).run(),/配置目录/);assert(fs.existsSync(changedConfig.abs(changedConfig.writes[0].path)),'newly protected config path is not cleaned');
  console.log('PASS native/API/partial-write/hash/observer failures clean owned temp; exclusive collision and cleanup errors; delayed async write/observer awaited; changed inode, symlink and midflight config fail closed without deleting replacements');
  const uiBefore=snapshot(h.base);h.plugin.commands.get('open-temp-stage-diagnostic')();await wait(()=>h.plugin.app.modals.length>0);const modal=h.plugin.app.modals.at(-1);await button(modal.contentEl,'执行接口写入并清理').click();await wait(()=>modal.contentEl.textContent.includes('接口写入完成'));
  const progress=h.plugin.app.modals.find(m=>m!==modal&&m.contentEl.all('progress').length);assert(progress);assert(!progress.isOpen);assert.equal(modal.contentEl.all('section').length,1);assert.equal(modal.contentEl.all('details').length,1);
  for(const label of ['全选','反选','文件名排序','时间排序'])assert(button(modal.contentEl,label));
  const selects=()=>modal.contentEl.all('button').filter(b=>b.attrs['aria-pressed']!==undefined);await button(modal.contentEl,'反选').click();assert(selects().every(b=>b.attrs['aria-pressed']==='false'));await selects()[0].click({shiftKey:true});assert(selects().every(b=>b.attrs['aria-pressed']==='true'));
  const writesBefore=h.writes.length;await button(modal.contentEl,'时间排序').click();await button(modal.contentEl,'文件名排序').click();assert.equal(h.writes.length,writesBefore,'selection/sort do not rerun writer');assert.deepEqual(snapshot(h.base),uiBefore);assert.equal(h.saves(),0);await button(modal.contentEl,'关闭').click();assert(!modal.isOpen);
  for(const ios of [false,true]){
    const m=await host(false,ios),before=snapshot(m.base);m.plugin.commands.get('open-temp-stage-diagnostic')();await wait(()=>m.plugin.app.modals.length>0);const modal=m.plugin.app.modals.at(-1);assert.match(modal.contentEl.textContent,/电脑运行/);assert(!button(modal.contentEl,'执行接口写入并清理'));
    await assert.rejects(new m.R.Context(m.plugin).run(),/电脑测试库/);assert.deepEqual(snapshot(m.base),before);assert.equal(m.saves(),0);assert(m.loaded.every(x=>x==='obsidian'));await button(modal.contentEl,'关闭').click();for(const cleanup of m.plugin.cleanups)cleanup();
  }
  console.log('PASS final seven-command progress/list/fold/all/invert/sort/Shift; no list operation rewrites body; Android/iPad no-Node guarded entry; original notes/install/settings preserved');
  fs.writeFileSync(path.join(temp,'results.json'),JSON.stringify({version:'9.13.0',status:'PASS',scope:'Official adapter body write on exclusively reserved temp, SHA readback and ownership-protected cleanup; actual Windows filesystem host simulation. API replacement is explicit new assembly; formal scan and physical devices pending.'},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
