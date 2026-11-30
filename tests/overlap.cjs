'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createHash,webcrypto}=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),hash=s=>createHash('sha256').update(s).digest('hex');
const main=read('main.js'),record=JSON.parse(read('ORIGINAL-OVERLAP-SOURCE.json'));
assert.equal(record.version,'9.6.0');assert.equal(record.blocks.length,2);assert.equal(record.cumulativeOriginalExcerptCount,47);
const marker='\n// 9.6.0 exact shared helpers from original 8.7.5.';
assert.equal(hash(main.slice(0,main.indexOf(marker))),record.baselineRuntimeSha256,'9.5.0 must remain a byte-identical runtime prefix');
const original=read('src/original-overlap.js');
for(const block of record.blocks){
  const begin='// BEGIN ORIGINAL '+block.id+'\n',end='// END ORIGINAL '+block.id+'\n';
  assert.equal(original.split(begin).length,2);assert.equal(original.split(end).length,2);
  assert.equal(hash(original.slice(original.indexOf(begin)+begin.length,original.indexOf(end))),block.sha256);
}
for(const name of ['loadNativeWindows','VRMergeModule','const VREngine','function atomicWrite','writeVault(p,bytes,expected)'])assert(!main.slice(0,main.indexOf('\n// 9.7.0 exact Windows')).includes(name),'native Windows engine remains excluded from preserved 9.6 prefix: '+name);
class Element{
  constructor(tag,opts={}){this.tag=tag;this.text=opts.text||'';this.children=[];this.events={};this.style={};this.attrs={};}
  get textContent(){return this.text+this.children.map(e=>e.textContent).join('');}
  set textContent(t){this.text=t;this.children=[];}
  createEl(tag,opts){const e=new Element(tag,opts);this.children.push(e);return e;}
  createDiv(opts){return this.createEl('div',opts);}
  setAttribute(k,v){this.attrs[k]=v;}
  addEventListener(event,fn){(this.events[event] ||= []).push(fn);}
  empty(){this.children=[];this.text='';}
  remove(){this.removed=true;}
  all(tag){return this.children.flatMap(e=>[...(e.tag===tag?[e]:[]),...e.all(tag)]);}
  async click(){for(const fn of this.events.click||[])await fn({});await new Promise(r=>setTimeout(r,0));}
}
function load(desktop,ios=false){
  const loaded=[];
  class Plugin{
    constructor(){this.commands=new Map();this.cleanups=[];this.saved=0;this.existing={groupId:'keep-group',deviceId:'keep-device',private:{keep:true}};}
    async loadData(){return structuredClone(this.existing);}
    async saveData(){this.saved++;}
    addCommand(c){this.commands.set(c.id,c.callback);}
    register(fn){this.cleanups.push(fn);}
    registerDomEvent(el,event,fn){el.addEventListener(event,fn);}
  }
  class Modal{constructor(app){this.app=app;this.modalEl=new Element('modal');this.contentEl=new Element('content');}open(){this.isOpen=true;this.app.modals.push(this);}close(){this.isOpen=false;}}
  const sandbox={module:{exports:{}},TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,crypto:webcrypto,setTimeout,clearTimeout,btoa,atob,URL,URLSearchParams,console,
    document:{createElement(tag){assert.equal(tag,'input');return new Element(tag);},body:{appendChild(){}}},window:{open(){}},
    require(name){if(name==='obsidian'){loaded.push(name);return {Plugin,Modal,Notice:class{},TFile:class{},Platform:{isDesktopApp:desktop,isMobileApp:!desktop,isAndroidApp:!desktop&&!ios,isIosApp:ios}};}
      assert(desktop,'mobile never loads Node modules');assert(['node:fs','node:path'].includes(name));loaded.push(name);return require(name);}};
  vm.runInNewContext(main+'\nmodule.exports.probe={O:OriginalOverlap,R:OverlapRuntime};',sandbox,{filename:'main.js'});
  return {Type:sandbox.module.exports,loaded};
}
const temp=fs.mkdtempSync(path.join(__dirname,'.overlap-'));
const collect=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?collect(path.join(dir,e.name)):[path.relative(temp,path.join(dir,e.name))+':'+hash(fs.readFileSync(path.join(dir,e.name)))]).sort();
async function host(desktop,ios=false){
  const type=load(desktop,ios),plugin=new type.Type();plugin.app={modals:[],vault:{adapter:{getBasePath:()=>temp}}};await plugin.onload();
  assert.equal(plugin.commands.size,6);assert.equal(plugin.saved,0);assert.deepEqual(plugin.data,plugin.existing);
  assert(!type.loaded.some(n=>n!=='obsidian'),'Node helpers are lazy');return {type,plugin,...type.Type.probe};
}
(async()=>{
  fs.writeFileSync(path.join(temp,'Vault Relay MD 实验.md'),'original disk content');
  const before=collect(temp),w=await host(true),settings=JSON.stringify(w.plugin.data);
  assert.match(w.R.pathCheck(w.plugin),/通过/);assert(w.type.loaded.includes('node:fs'));
  assert.throws(()=>w.O.physical(w.plugin,'../escape.md'),/超出/);
  const invalid={app:{vault:{adapter:{basePath:'relative'}}}};assert.throws(()=>w.O.physical(invalid,'Note.md'),/真实路径/);
  const outside=fs.mkdtempSync(path.join(__dirname,'.overlap-'));
  fs.symlinkSync(outside,path.join(temp,'redirect'),'junction');
  assert.throws(()=>w.O.physical(w.plugin,'redirect/Note.md'),/链接|重定向/);
  // No mutation by the helper: remove only the test junction for snapshot comparison.
  fs.unlinkSync(path.join(temp,'redirect'));
  assert.deepEqual(collect(temp),before);assert.equal(JSON.stringify(w.plugin.data),settings);assert.equal(w.plugin.saved,0);
  const changes=w.R.compare('same\r\nold','same\nnew');
  assert.deepEqual(Array.from(changes,r=>r.type),['equal','remove','add']);assert.equal(changes[1].text,'old');
  const repeated=w.R.compare('a\na\nb','a\nb');assert.deepEqual(Array.from(repeated,r=>r.type),['equal','remove','equal']);
  assert.throws(()=>w.R.compare('x\n'.repeat(901),'x'),/large/);
  const literal=new Element('div');w.R.renderChanges(literal,w.R.compare('<script>old</script>','<script>new</script>'));
  assert.equal(literal.all('script').length,0);assert.equal(literal.all('del').length,1);assert.match(literal.textContent,/<script>new/);
  for(const [desktop,ios]of [[true,false],[false,false],[false,true]]){
    const h=await host(desktop,ios),snapshot=collect(temp),saved=JSON.stringify(h.plugin.data);
    h.plugin.commands.get('open-overlap-diagnostic')();await new Promise(r=>setTimeout(r,0));
    const modal=h.plugin.app.modals.at(-1);assert(modal.isOpen);assert.equal(modal.contentEl.all('textarea').length,2);
    const buttons=modal.contentEl.all('button'),byText=t=>buttons.find(b=>b.text===t);
    await byText('检查当前库路径').click();await byText('比较正文').click();
    assert.equal(modal.contentEl.all('del').length,1);assert(modal.contentEl.all('details')[0].open);
    assert.equal(modal.contentEl.all('script').length,0);
    assert.deepEqual(collect(temp),snapshot);assert.equal(JSON.stringify(h.plugin.data),saved);assert.equal(h.plugin.saved,0);
    if(!desktop){assert(h.type.loaded.every(n=>n==='obsidian'));assert.match(h.R.pathCheck(h.plugin),/跳过/);}
    await byText('关闭').click();assert(!modal.isOpen);for(const cleanup of h.plugin.cleanups)cleanup();
  }
  fs.writeFileSync(path.join(temp,'results.json'),JSON.stringify({version:'9.6.0',status:'PASS',scope:'original helpers; real Windows disk/junction guard; final desktop/Android/iPad commands; no-Node mobile; prior 9.5 runtime exact prefix; not formal scan or physical mobile devices'},null,2));
  console.log('PASS 9.6 two exact shared helpers, frozen 9.5 prefix, Windows real path/junction guard, safe diff rendering, final five-command desktop/no-Node mobile entry; files and settings unchanged');
})().catch(e=>{console.error(e);process.exitCode=1;});
