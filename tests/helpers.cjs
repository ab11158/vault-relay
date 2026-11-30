'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createHash,webcrypto}=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),hash=x=>createHash('sha256').update(x).digest('hex');
const main=read('main.js'),record=JSON.parse(read('ORIGINAL-HELPERS-SOURCE.json'));
assert.equal(record.version,'9.9.0');assert.equal(record.blocks.length,3);assert.equal(record.cumulativeOriginalExcerptCount,50);
const marker='\n// 9.9.0 exact Windows';assert(main.includes(marker));
assert.equal(hash(main.slice(0,main.indexOf(marker))),record.baselineRuntimeSha256,'9.6 remains an exact runtime prefix');
for(const [file,digest]of Object.entries(record.baselineFiles))assert.equal(hash(read(file)),digest,'passed source unchanged: '+file);
const original=read('src/original-helpers.js'),adapter=read('src/helpers-adapter.js'),addition=original+adapter;
for(const b of record.blocks){const begin='// BEGIN ORIGINAL '+b.id+'\n',end='// END ORIGINAL '+b.id+'\n';assert.equal(original.split(begin).length,2);assert.equal(original.split(end).length,2);assert.equal(hash(original.slice(original.indexOf(begin)+begin.length,original.indexOf(end))),b.sha256,b.id);}
for(const name of ['atomicWrite','writeFileSync','mkdirSync','fsyncSync','renameSync','unlinkSync','openSync','VRCore','readPack(','loadAsync(','nodebuffer','privateBackup(','writeVault(','writeImported(','restoreFormatOnly(','VREngine','child_process'])assert(!addition.includes(name),'new writer/reader implementation excluded: '+name);
assert(!main.includes('function atomicWrite'),'failed original writer absent from installation');assert(main.includes('Zip.loadAsync'),'passed ZIP route remains present');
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
const temp=fs.mkdtempSync(path.join(__dirname,'.helpers-')),NOTE='Vault Relay MD 实验.md',ROOT='VaultRelay-Transfer/review-9.9.0';
const snapshot=base=>fs.readdirSync(base,{withFileTypes:true}).flatMap(e=>{const f=path.join(base,e.name);return e.isSymbolicLink()?[[f,'symlink']]:e.isDirectory()?[[f,'directory'],...snapshot(f)]:[[f,hash(fs.readFileSync(f))]];}).sort((a,b)=>a[0].localeCompare(b[0]));
const mutationCalls=[];
const readOnlyFs=new Proxy(fs,{get(target,key){if(/^(write|append|mkdir|rename|unlink|rm|rmdir|truncate|copyFile|cp|link|symlink|chmod|chown|utimes|open|fsync|fdatasync)/.test(String(key)))return()=>{mutationCalls.push(key);throw Error('Unexpected disk mutation: '+String(key));};return target[key];}});
async function host(desktop=true,ios=false,{fsOverride=readOnlyFs,missingBase=false}={}){
  const base=fs.mkdtempSync(path.join(temp,'host-')),abs=p=>path.join(base,...p.split('/')),loaded=[],notices=[];let saves=0;
  const saved={groupId:'keep-group',deviceId:'keep-device',v70PrivateNotes:{keep:{notes:['Secret.md']}},keep:{nested:true}};
  class TFile{constructor(p){this.path=p;this.stat={mtime:fs.statSync(abs(p)).mtimeMs};}}
  class Plugin{constructor(){this.commands=new Map();this.cleanups=[];}loadData=async()=>structuredClone(saved);saveData=async()=>{saves++;};addCommand(c){this.commands.set(c.id,c.callback);}register(fn){this.cleanups.push(fn);}registerDomEvent(el,event,fn){el.addEventListener(event,fn);}}
  class Modal{constructor(app){this.app=app;this.modalEl=new Element('modal');this.contentEl=new Element('content');}open(){this.isOpen=true;this.app.modals.push(this);}close(){this.isOpen=false;}}
  const sandbox={module:{exports:{}},TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,crypto:webcrypto,setTimeout,clearTimeout,btoa,atob,URL,URLSearchParams,console,
    document:{createElement(tag){assert.equal(tag,'input');return new Element(tag);},body:{appendChild(){}}},window:{open(){}},
    require(id){if(id==='obsidian'){loaded.push(id);return {Plugin,TFile,Modal,Notice:class{constructor(text){notices.push(text);}},Platform:{isDesktopApp:desktop,isAndroidApp:!desktop&&!ios,isIosApp:ios,isMobileApp:!desktop}};}
      if(!desktop){assert.equal(id,'stream','only inherited JSZip optional probe');throw Error('optional stream unavailable');}
      assert(['stream','fs','path','crypto','node:fs','node:path'].includes(id),id);loaded.push(id);return ['fs','node:fs'].includes(id)?fsOverride:require(id);}};
  if(desktop)Object.assign(sandbox,{Buffer,setImmediate});
  vm.runInNewContext(main+'\nmodule.exports.probe={R:HelpersRuntime,loadOriginalHelpers};',sandbox,{filename:'main.js'});
  const Type=sandbox.module.exports,plugin=new Type(),file=p=>{if(!fs.existsSync(abs(p)))return null;return fs.statSync(abs(p)).isDirectory()?{path:p,children:[]}:new TFile(p);};
  const put=async(p,bytes)=>{fs.mkdirSync(path.dirname(abs(p)),{recursive:true});fs.writeFileSync(abs(p),bytes);};
  const vault={configDir:'.obsidian',getAbstractFileByPath:file,readBinary:async f=>new Uint8Array(fs.readFileSync(abs(f.path))).buffer,adapter:{getBasePath:()=>missingBase?'relative':base}};
  plugin.app={vault,modals:[]};await plugin.onload();assert.equal(plugin.commands.size,10);assert.equal(saves,0);assert(loaded.every(x=>['obsidian','stream'].includes(x)),'new Node helpers stay lazy');
  return {base,abs,put,vault,plugin,Type,loaded,notices,saves:()=>saves,...Type.probe};
}
const wait=async(predicate)=>{for(let i=0;i<1000&&!predicate();i++)await new Promise(r=>setTimeout(r,5));assert(predicate(),'operation completed');};
const button=(el,text)=>el.all('button').find(b=>b.text===text);
(async()=>{
  const h=await host(),text=Buffer.from('\ufeffWindows 只读辅助测试\r\n第二行\n');
  await h.put(NOTE,text);await h.put('Other.md','keep unrelated');for(const dir of ['.obsidian','CustomConfig'])for(const name of ['main.js','manifest.json'])await h.put(dir+'/plugins/vault-relay-mix/'+name,'keep '+name);
  const before=snapshot(h.base),settings=JSON.stringify(h.plugin.data),context=new h.R.Context(h.plugin),result=await context.run();
  assert.equal(result.sha256,hash(text));assert.match(result.sampleId,/^[a-f0-9]{32}$/);assert.equal(result.copyExists,false);assert.equal(result.rows[0].path,NOTE);assert.equal(result.candidate,ROOT+'/checked/'+hash(text)+'.md');
  assert.deepEqual(snapshot(h.base),before);assert.equal(JSON.stringify(h.plugin.data),settings);assert.equal(h.saves(),0);
  const repeated=await context.run();assert.equal(repeated.sha256,result.sha256);assert.notEqual(repeated.sampleId,result.sampleId);assert.deepEqual(snapshot(h.base),before);
  await h.put(result.candidate,'pre-existing unrelated candidate');const candidateBefore=snapshot(h.base);assert.equal((await context.run()).copyExists,true);assert.deepEqual(snapshot(h.base),candidateBefore);
  await h.put(NOTE,'');const emptyBefore=snapshot(h.base),empty=await context.run();assert.equal(empty.sha256,hash(''));assert.deepEqual(snapshot(h.base),emptyBefore);
  await h.put(NOTE,Buffer.alloc(2*1024*1024+1));const oversized=snapshot(h.base);await assert.rejects(context.run(),/2 MiB/);assert.deepEqual(snapshot(h.base),oversized);await h.put(NOTE,text);
  console.log('PASS exact 9.6 prefix, 50 cumulative original units; actual original sha/uid/exists on raw BOM/newline and empty bytes; missing/existing candidate and repeated checks preserve all files and settings');
  for(const p of ['../escape.md','.obsidian/plugins/vault-relay-mix/main.js',ROOT+'/checked/main.md',ROOT+'/checked/'+'a'.repeat(64)+'.md/extra'])assert.throws(()=>context.candidate(p),/路径无效/);
  h.vault.configDir='VaultRelay-Transfer';const protectedBefore=snapshot(h.base);await assert.rejects(context.run(),/配置目录/);assert.deepEqual(snapshot(h.base),protectedBefore);h.vault.configDir='.obsidian';
  const custom=await host();await custom.put(NOTE,text);custom.vault.configDir=ROOT+'/checked';const customBefore=snapshot(custom.base);await assert.rejects(new custom.R.Context(custom.plugin).run(),/配置目录/);assert.deepEqual(snapshot(custom.base),customBefore);
  const junction=await host();await junction.put(NOTE,text);const outside=fs.mkdtempSync(path.join(temp,'outside-'));fs.symlinkSync(outside,junction.abs('VaultRelay-Transfer'),'junction');const outsideBefore=snapshot(outside);await assert.rejects(new junction.R.Context(junction.plugin).run(),/链接|重定向/);assert.deepEqual(snapshot(outside),outsideBefore);
  const relative=await host(true,false,{missingBase:true});await relative.put(NOTE,text);const relativeBefore=snapshot(relative.base);await assert.rejects(new relative.R.Context(relative.plugin).run(),/真实路径/);assert.deepEqual(snapshot(relative.base),relativeBefore);
  const missing=await host();await assert.rejects(new missing.R.Context(missing.plugin).run(),/创建/);assert(missing.loaded.every(x=>['obsidian','stream'].includes(x)));assert.equal(snapshot(missing.base).length,0);
  const failure=await host(true,false,{fsOverride:new Proxy(readOnlyFs,{get(target,key){if(key==='existsSync')return()=>{throw Error('exists query failed');};return target[key];}})});
  assert.equal(failure.loadOriginalHelpers().exists('ignored-path'),false,'original exists handles a query exception');
  assert.deepEqual(mutationCalls,[],'new entry never attempts a disk mutation');
  console.log('PASS actual config-dir/traversal/relative-base/junction guards, absent input and original exists exception behavior; rejected mutation APIs never called');
  const uiBefore=snapshot(h.base);h.plugin.commands.get('open-readonly-helpers-diagnostic')();await wait(()=>h.plugin.app.modals.length>0);const modal=h.plugin.app.modals.at(-1);await button(modal.contentEl,'运行只读检查').click();await wait(()=>modal.contentEl.textContent.includes('只读检查完成'));
  const progress=h.plugin.app.modals.find(m=>m!==modal&&m.contentEl.all('progress').length);assert(progress);assert(!progress.isOpen);assert.equal(modal.contentEl.all('section').length,1);assert.equal(modal.contentEl.all('details').length,1);
  for(const label of ['全选','反选','文件名排序','时间排序'])assert(button(modal.contentEl,label));
  const selects=()=>modal.contentEl.all('button').filter(b=>b.attrs['aria-pressed']!==undefined);await button(modal.contentEl,'反选').click();assert(selects().every(b=>b.attrs['aria-pressed']==='false'));await selects()[0].click({shiftKey:true});assert(selects().every(b=>b.attrs['aria-pressed']==='true'));
  await button(modal.contentEl,'时间排序').click();await button(modal.contentEl,'文件名排序').click();assert.deepEqual(snapshot(h.base),uiBefore);assert.equal(h.saves(),0);await button(modal.contentEl,'关闭').click();assert(!modal.isOpen);
  for(const ios of [false,true]){
    const m=await host(false,ios),files=snapshot(m.base);m.plugin.commands.get('open-readonly-helpers-diagnostic')();await wait(()=>m.plugin.app.modals.length>0);const modal=m.plugin.app.modals.at(-1);assert.match(modal.contentEl.textContent,/电脑运行/);assert(!button(modal.contentEl,'运行只读检查'));
    await assert.rejects(new m.R.Context(m.plugin).run(),/电脑测试库/);assert.deepEqual(snapshot(m.base),files);assert.equal(m.saves(),0);assert(m.loaded.every(x=>x==='obsidian'));await button(modal.contentEl,'关闭').click();for(const cleanup of m.plugin.cleanups)cleanup();
  }
  assert.deepEqual(mutationCalls,[]);
  console.log('PASS final six-command progress/list/fold/all/invert/sort/Shift; Android/iPad no-Node guard; all snapshots unchanged and no mutation attempted');
  fs.writeFileSync(path.join(temp,'results.json'),JSON.stringify({version:'9.9.0',status:'PASS',scope:'Original sha/uid/exists in actual read-only desktop entry; failed temporary writer and new Windows reader excluded; final six commands and no-Node Android/iPad guards; formal scan/physical Obsidian devices pending'},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
