'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createHash,webcrypto}=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),hash=x=>createHash('sha256').update(x).digest('hex');
const main=read('main.js'),record=JSON.parse(read('DESKTOP-PACK-SOURCE.json'));
assert(main.includes('\n// Windows normal pack loop'));
assert.equal(hash(main.slice(0,main.indexOf('\n// Windows normal pack loop'))),record.comparison.mainSha256);
const adapted=read('src/original-desktop-pack.js');
assert.equal(hash(adapted.slice(adapted.indexOf('    for(const group of groups){'),adapted.lastIndexOf('  return summary;'))),record.originalRanges.packLoop.adaptedSha256);
assert(!read('src/desktop-pack-adapter.js').includes('writeFile'));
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
const temp=fs.mkdtempSync(path.join(__dirname,'.desktop-pack-')),NOTE='Vault Relay MD 实验.md',ROOT='VaultRelay-Transfer/review-9.14.0/content';
const snapshot=base=>fs.readdirSync(base,{withFileTypes:true}).flatMap(e=>{const f=path.join(base,e.name);return e.isSymbolicLink()?[[f,'symlink']]:e.isDirectory()?[[f,'directory'],...snapshot(f)]:[[f,hash(fs.readFileSync(f))]];}).sort((a,b)=>a[0].localeCompare(b[0]));
const files=rows=>rows.filter(([,kind])=>kind!=='directory');
const forbidden=['writeFileSync','writeFile','writeSync','appendFileSync','appendFile','createWriteStream','renameSync'];
async function host(desktop=true,ios=false,{fsOverride=fs,cryptoOverride,missingBase=false,apiWrite,events=[],noWriter=false,history=false}={}){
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
      assert(['stream','fs','path','crypto','node:fs','node:path','node:crypto'].includes(id),id);loaded.push(id);return ['fs','node:fs'].includes(id)?guardedFs:['crypto','node:crypto'].includes(id)&&cryptoOverride?cryptoOverride:require(id);}};
  if(desktop)Object.assign(sandbox,{Buffer,setImmediate});
  vm.runInNewContext(main+'\nmodule.exports.probe={R:DesktopPackRuntime,loadOriginalTempStage,readPack:OriginalContent.read,HistoryWriteRuntime,loadHistoryWriters,loadHistoryImport};',sandbox,{filename:'main.js'});
  const Type=sandbox.module.exports,plugin=new Type(),file=p=>{if(!fs.existsSync(abs(p)))return null;return fs.statSync(abs(p)).isDirectory()?{path:p,children:[]}:new TFile(p);};
  const put=async(p,bytes)=>{fs.mkdirSync(path.dirname(abs(p)),{recursive:true});fs.writeFileSync(abs(p),bytes);};
  const adapter={getBasePath:()=>missingBase?'relative':base};
  if(!noWriter)adapter.writeBinary=async(p,data)=>{
    assert(!path.isAbsolute(p));if (history) assert.match(p,/^VaultRelay-Transfer\/review-9\.15\.0\/[a-f0-9]{32}\/(?:content\/[^/]+\.zip|backups\/local-original\.bin)\.partial-[a-f0-9]{32}$/);
    else { assert.match(p,/\.zip\.partial-[a-f0-9]{32}$/); assert(p.startsWith(ROOT+'/')); }
    events.push('api-start');writes.push({path:p,bytes:Buffer.from(new Uint8Array(data))});
    // This is the simulated official host implementation; plugin Node writers are prohibited above.
    if(apiWrite)await apiWrite({p,data,abs,plugin,vault});else await fs.promises.writeFile(abs(p),Buffer.from(new Uint8Array(data)));
    events.push('api-finish');
  };
  const vault={configDir:'.obsidian',getAbstractFileByPath:file,readBinary:async f=>new Uint8Array(fs.readFileSync(abs(f.path))).buffer,adapter};
  if (history) {
    Object.assign(adapter, {exists: async p => fs.existsSync(abs(p)), stat: async p => ({type:fs.statSync(abs(p)).isDirectory()?'folder':'file'})});
    vault.create=async(p,text)=>{events.push('create'); await fs.promises.writeFile(abs(p), text, {flag:'wx'}); return file(p);};
    vault.modify=async(f,text)=>{events.push('modify'); await fs.promises.writeFile(abs(f.path),text);};
  }
  plugin.app={vault,modals:[]};await plugin.onload();assert.equal(plugin.commands.size,12);assert.equal(saves,0);assert(loaded.every(x=>['obsidian','stream'].includes(x)),'new Node helpers stay lazy');
  return {base,abs,put,vault,plugin,Type,loaded,notices,writes,saves:()=>saves,...Type.probe};
}
const wait=async(predicate)=>{for(let i=0;i<1000&&!predicate();i++)await new Promise(r=>setTimeout(r,5));assert(predicate(),'operation completed');};
const button=(el,text)=>el.all('button').find(b=>b.text===text);
function names(h) {
  return fs.existsSync(h.abs(ROOT)) ? fs.readdirSync(h.abs(ROOT)) : [];
}
const visible = h => names(h).filter(name => name.endsWith('.zip'));
const firstBody = Buffer.from('\ufeff首版正文\r\n第二行\n');
const secondBody = Buffer.from('更新正文\n');

(async () => {
  let startWrite, allowWrite;
  const reached = new Promise(resolve => { startWrite = resolve; });
  const paused = new Promise(resolve => { allowWrite = resolve; });
  let delay = true;
  const h = await host(true, false, {apiWrite: async ({p, data, abs}) => {
    const body = Buffer.from(new Uint8Array(data));
    await fs.promises.writeFile(abs(p), body.subarray(0, 8));
    if (delay) {
      delay = false;
      startWrite();
      await paused;
    }
    await fs.promises.writeFile(abs(p), body);
  }});
  await h.put(NOTE, firstBody);
  const settings = JSON.stringify(h.plugin.data);
  const ctx = new h.R.Context(h.plugin);
  const pending = ctx.run();
  await Promise.race([reached, pending.then(() => { throw Error('write did not reach the test gate'); })]);
  assert.equal(names(h).length, 1);
  assert.deepEqual(visible(h), [], 'a partially written file has no scan-visible name');
  assert.equal(ctx.state.seq, 0);
  assert.deepEqual(Object.keys(ctx.state.known), []);
  await assert.rejects(ctx.run(), /正在生成/);
  // Edit the input before the adapter finishes. The version must describe the bytes already packed.
  await h.put(NOTE, secondBody);
  allowWrite();
  const result = await pending;
  assert.equal(result.rows.length, 1);
  assert.equal(ctx.state.seq, 1);
  assert.equal(ctx.state.known[NOTE].sha256, hash(firstBody));
  assert.equal(ctx.state.known[NOTE].equivalentSha, hash('首版正文\n第二行\n'));
  assert.equal(names(h).length, 1);
  const first = await h.readPack(fs.readFileSync(h.abs(result.rows[0].path)), ctx.state.groupId);
  assert.deepEqual(await first.zip.file(first.manifest.entries[0].payload).async('nodebuffer'), firstBody);
  const again = await ctx.run();
  const next = await h.readPack(fs.readFileSync(h.abs(again.rows[0].path)), ctx.state.groupId);
  assert.equal(next.manifest.entries[0].parentVersionId, first.manifest.entries[0].versionId);
  assert.equal(next.manifest.entries[0].baseSha256, hash(firstBody));
  assert.deepEqual(await next.zip.file(next.manifest.entries[0].payload).async('nodebuffer'), secondBody);
  assert.equal((await ctx.run()).rows.length, 0);
  assert.equal(ctx.state.seq, 2);
  assert.equal(JSON.stringify(h.plugin.data), settings);
  assert.equal(h.saves(), 0);

  for (const fail of ['write', 'corrupt', 'link', 'collision', 'same-name', 'cleanup', 'final-read']) {
    const faults = new Proxy(fs, {get(target, key) {
      if (key === 'unlinkSync' && fail === 'cleanup') return () => { throw Error('injected cleanup'); };
      if (key === 'linkSync' && fail === 'link') return () => { throw Error('injected link'); };
      if (key === 'linkSync' && fail === 'collision') return (from, to) => {
        fs.writeFileSync(to, 'keep original');
        fs.linkSync(from, to);
      };
      if (key === 'linkSync' && fail === 'same-name') return (from, to) => {
        fs.linkSync(from, to);
        const error = Error('same verified file just published');
        error.code = 'EEXIST';
        throw error;
      };
      if (key === 'readFileSync' && fail === 'final-read') return (p, ...args) => {
        if (p.endsWith('.zip')) return Buffer.from('corrupt final');
        return fs.readFileSync(p, ...args);
      };
      return target[key];
    }});
    const f = await host(true, false, {fsOverride: faults, apiWrite: async ({p, data, abs}) => {
      const body = Buffer.from(new Uint8Array(data));
      await fs.promises.writeFile(abs(p), ['write', 'corrupt'].includes(fail) ? body.subarray(0, 4) : body);
      if (fail === 'write') throw Error('injected write');
    }});
    await f.put(NOTE, firstBody);
    const c = new f.R.Context(f.plugin);
    if (fail === 'same-name' || fail === 'cleanup') {
      const r = await c.run();
      assert.equal(c.state.seq, 1);
      assert.equal(visible(f).length, 1);
      if (fail === 'cleanup') assert.match(r.message, /清理失败/);
      assert.equal(names(f).filter(n => !n.endsWith('.zip')).length, fail === 'cleanup' ? 1 : 0);
    } else {
      await assert.rejects(c.run(), /injected|临时 ZIP 回读|同名 ZIP|zip|central directory/i);
      assert.equal(c.state.seq, 0);
      assert.deepEqual(Object.keys(c.state.known), []);
      assert.equal(names(f).filter(n => !n.endsWith('.zip')).length, 0);
      assert.equal(visible(f).length, ['collision', 'final-read'].includes(fail) ? 1 : 0);
      if (fail === 'collision') assert.equal(fs.readFileSync(f.abs(ROOT + '/' + visible(f)[0]), 'utf8'), 'keep original');
    }
    assert.equal(f.saves(), 0);
  }

  const protectedVault = await host();
  await protectedVault.put(NOTE, firstBody);
  protectedVault.vault.configDir = 'VaultRelay-Transfer';
  await assert.rejects(new protectedVault.R.Context(protectedVault.plugin).run(), /配置目录/);
  const junction = await host();
  await junction.put(NOTE, firstBody);
  const outside = fs.mkdtempSync(path.join(temp, 'outside-'));
  fs.symlinkSync(outside, junction.abs('VaultRelay-Transfer'), 'junction');
  await assert.rejects(new junction.R.Context(junction.plugin).run(), /链接|重定向/);
  assert.deepEqual(fs.readdirSync(outside), []);

  const ui = await host();
  await ui.put(NOTE, firstBody);
  ui.plugin.commands.get('open-desktop-pack-diagnostic')();
  const modal = ui.plugin.app.modals[0];
  await button(modal.contentEl, '生成并校验实验 ZIP').click();
  await wait(() => modal.contentEl.textContent.includes('完成版本登记'));
  assert(ui.plugin.app.modals.some(m => m !== modal && !m.isOpen && m.contentEl.all('progress').length));
  assert.equal(modal.contentEl.all('section').length, 1);
  assert.equal(modal.contentEl.all('details').length, 1);
  for (const label of ['全选','反选','文件名排序','时间排序']) assert(button(modal.contentEl,label));
  for (const label of ['反选','时间排序','全选']) await button(modal.contentEl,label).click();
  assert.equal(ui.writes.length, 1);
  for(const ios of [false,true]) {
    const m = await host(false, ios);
    m.plugin.commands.get('open-desktop-pack-diagnostic')();
    assert(!button(m.plugin.app.modals[0].contentEl,'生成并校验实验 ZIP'));
    await assert.rejects(new m.R.Context(m.plugin).run(),/电脑测试库/);
    assert(m.loaded.every(x => x === 'obsidian'));
  }
  const hr = JSON.parse(read('HISTORY-WRITER-SOURCE.json'));
  assert.equal(hash(main.slice(0,main.indexOf('\n// Vault-bound adaptations'))),hr.comparisonMainSha256);
  const historyEvents=[];
  let backupPublished=false;
  const guardedLink=new Proxy(fs,{get(target,key){return key==='linkSync'?(from,to)=>{
    fs.linkSync(from,to);
    if(to.endsWith('local-original.bin')){
      backupPublished=true;
      historyEvents.push('backup-published');
    }
  }:target[key];}});
  const history=await host(true,false,{history:true,fsOverride:guardedLink,events:historyEvents});
  await history.put(NOTE,'Existing user note');
  const context=new history.HistoryWriteRuntime.Context(history.plugin);
  const resultHistory=await context.run();
  assert(backupPublished);
  assert.equal(context.state.seq,3);
  const note='历史写入实验.md', backup=resultHistory.backup.backupPath;
  assert.equal(fs.readFileSync(backup,'utf8'),'等待备份的本机实验原稿\n');
  const {manifest}=await context.readPack(history.abs(resultHistory.root+'/content/'+resultHistory.merged.pack));
  assert.equal(manifest.entries[0].parentVersionId,resultHistory.first.entries[0].versionId);
  assert.deepEqual(Array.from(manifest.entries[0].mergeParents),[resultHistory.branch.entries[0].versionId]);
  assert.equal(context.state.known[note].equivalentSha,hash('实验合并版本\n'));
  assert.equal(fs.readFileSync(history.abs(resultHistory.root+'/'+note),'utf8'),'实验合并版本\n');
  assert(historyEvents.indexOf('backup-published')<historyEvents.indexOf('modify'));
  assert.equal(fs.readFileSync(history.abs(NOTE),'utf8'),'Existing user note');
  assert.equal(history.saves(),0);
  const publishHistory=history.loadHistoryWriters();
  await assert.rejects(publishHistory.call(context,[{path:note,bytes:Buffer.from('bad'),parentVersionId:'0'.repeat(32)+':0001'}]),/parent version is missing/);
  await assert.rejects(publishHistory.call(context,[{path:note,bytes:Buffer.from('bad'),mergeParents:['0'.repeat(32)+':0001']}]),/merge parent version is missing/);
  assert.equal(context.state.seq,3);
  for(const fault of ['bad-zip','bad-backup','edit-during-backup','existing-backup']){
    const events=[];
    const faultHost=await host(true,false,{history:true,events,apiWrite:async({p,data,abs})=>{
      const isBackup=p.includes('/backups/');
      await fs.promises.writeFile(abs(p),fault==='bad-zip'||(fault==='bad-backup'&&isBackup)?Buffer.from('corrupt'):Buffer.from(new Uint8Array(data)));
      if(isBackup&&fault==='edit-during-backup')await fs.promises.writeFile(abs(p.split('/backups/')[0]+'/'+note),'User edit');
      if(isBackup&&fault==='existing-backup')await fs.promises.writeFile(abs(p.split('.partial-')[0]),'Existing backup',{flag:'wx'});
    }});
    const bad=new faultHost.HistoryWriteRuntime.Context(faultHost.plugin);
    await assert.rejects(bad.run(),/校验失败|changed during write|EEXIST/);
    assert.equal(bad.state.seq,fault==='bad-zip'?0:3);
    assert(!events.includes('modify'));
    if(fault!=='bad-zip')assert.equal(fs.readFileSync(faultHost.abs(bad.root+'/'+note),'utf8'),fault==='edit-during-backup'?'User edit':'等待备份的本机实验原稿\n');
    if(fault==='existing-backup')assert.equal(fs.readFileSync(faultHost.abs(bad.root+'/backups/local-original.bin'),'utf8'),'Existing backup');
    assert.equal(faultHost.saves(),0);
  }
  const historyConfig=await host(true,false,{history:true});
  historyConfig.vault.configDir='VaultRelay-Transfer';
  await assert.rejects(new historyConfig.HistoryWriteRuntime.Context(historyConfig.plugin).run(),/配置目录/);
  assert.equal(historyConfig.writes.length,0);
  const historyUi=await host(true,false,{history:true});
  historyUi.plugin.commands.get('open-history-write-diagnostic')();
  const historyModal=historyUi.plugin.app.modals[0];
  await button(historyModal.contentEl,'生成并验证实验文件').click();
  assert.match(historyModal.contentEl.textContent,/验证完成/);
  assert.equal(historyModal.contentEl.all('section').length,5);
  assert(historyUi.plugin.app.modals.some(m=>m!==historyModal&&!m.isOpen&&m.contentEl.all('progress').length));
  for(const ios of [false,true]){
    const mobile=await host(false,ios,{history:true});
    mobile.plugin.commands.get('open-history-write-diagnostic')();
    assert(!button(mobile.plugin.app.modals[0].contentEl,'生成并验证实验文件'));
    assert.throws(()=>new mobile.HistoryWriteRuntime.Context(mobile.plugin),/电脑测试库/);
    assert(mobile.loaded.every(x=>x==='obsidian'));
  }
  console.log('PASS history publication and backup-before-overwrite: both parents, verified payload, failures preserve note, settings, prior runtime and desktop/mobile commands');
  console.log('PASS Windows normal ZIP: byte-identical 9.13.1 baseline, partial invisible, verified ZIP and packed version order, no-clobber collision, failure/retry state, guarded filesystem and final diagnostic UI/mobile entry');
})().catch(error => { console.error(error); process.exitCode = 1; });
