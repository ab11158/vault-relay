// 9.2.0 experiment assembly. Unchanged native algorithms: original-batch.js.
// Direct native content ZIPs isolate engines from 9.1 public-info/envelope/discovery additions.
const BatchRuntime=(()=>{
  const B=OriginalBatch,OBS=require('obsidian'),ROOT='VaultRelay-Transfer';
  const GROUP='vg-92000000000000000000000000000000',KEY='nativeEngineExperiment920';
  const raw=x=>new Uint8Array(x),hash=x=>OriginalEnvelope.sha256(raw(x));
  const normalize=x=>String(x).normalize('NFC').toLowerCase();
  class Context{
    constructor(plugin){this.plugin=plugin;this.app=plugin.app;}
    get data(){return this.plugin.data;}
    async persistTransport(){await this.plugin.saveData(this.data);}
    coreRoot(){return ROOT+'/internal/core/VaultRelay/'+GROUP;}
    excluded(){
      // Conservative experiment guard: protect every saved scope; never alter its policy.
      const excluded=new Set(Object.keys(this.data.localConflictBackups||{}).map(normalize));
      for(const policy of Object.values(this.data.v70PrivateNotes||{})){
        for(const p of [...(policy.notes||[]),...(policy.attachments||[]),...(policy.retainedAttachments||[])])excluded.add(normalize(p));
        for(const note of policy.notes||[])for(const target of Object.keys(this.app.metadataCache?.resolvedLinks?.[note]||{}))
          if(!/\.(md|markdown)$/i.test(target))excluded.add(normalize(target));
      }
      return excluded;
    }
    async writeInternal(target,bytes){
      if(!target.startsWith(ROOT+'/')||target.includes('\\')||target.split('/').some(x=>!x||x==='.'||x==='..'||x.startsWith('.')))throw Error('内部路径无效');
      B.assertContent(this.app.vault,target);B.physical(this,target);
      const a=this.app.vault.adapter,digest=await hash(bytes);
      await OriginalContent.folders(this.app.vault,target.split('/').slice(0,-1).join('/'));
      if(await a.exists(target)){if(await hash(await a.readBinary(target))!==digest)throw Error('同名内容不同，已保留原文件');}
      else await a.writeBinary(target,raw(bytes));
      if(await hash(await a.readBinary(target))!==digest)throw Error('文件回读校验失败');
    }
    async activateNativeEngine(){
      if(this.engine)return this.engine;
      let state=this.data[KEY];
      if(state&&state.groupId!==GROUP)throw Error('实验状态不匹配，原状态已保留');
      if(!state){
        const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
        state={schema:2,groupId:GROUP,deviceId:'vr-'+id,known:{},seq:0,messageSeq:0,syncEnabled:false};
      }
      const core=OBS.Platform.isDesktopApp?B.desktop():B.mobile(),persist=()=>this.persistTransport();
      let engine;
      if(OBS.Platform.isDesktopApp){
        const base=this.app.vault.adapter.getBasePath?.()||this.app.vault.adapter.basePath;
        if(!base)throw Error('无法取得当前知识库位置');
        const path=require('node:path'),dir=ROOT+'/internal/core';
        B.physical(this,dir);await OriginalContent.folders(this.app.vault,dir);
        state.shareRoot=path.join(base,...dir.split('/'));
        engine=new core.V2Engine({vaultPath:base,state,zip:Zip,persist});engine.vault=this.app.vault;
        for(const child of ['content','info','ack'])await OriginalContent.folders(this.app.vault,this.coreRoot()+'/'+child);
      }else engine=new core.MobileEngine({vault:this.app.vault,adapter:this.app.vault.adapter,state,zip:Zip,persist});
      engine.v70PrivatePaths=()=>this.excluded();engine.v70Blocks=p=>this.excluded().has(normalize(p));
      engine.vrLocalPrivacyDeletion=(p,known)=>!!known?.versionId&&Object.values(this.data.vrLocalDeletedVersions||{}).some(table=>table?.[p]===known.versionId);
      this.engine=engine;this.data[KEY]=state;await this.persistTransport();return engine;
    }
    async previewExport(){await this.activateNativeEngine();return this.engine.previewUpload();}
    async exportSelected(preview,paths,{deletions=false}={}){
      const e=await this.activateNativeEngine();if(!paths.length)throw Error('请选择文件');
      if(paths.some(p=>e.v70Blocks(p)))throw Error('隐私范围已变化，请重新预览');
      if(!deletions&&preview.ready.some(row=>paths.includes(row.path)&&row.size===0))throw Error('原版读取器不支持空文件；空笔记沿用基准命令');
      const result=e.safeUpload?await e.safeUpload({selectedPaths:paths,expectedFingerprint:preview.fingerprint,onlyDeletions:deletions,allowDeletes:deletions}):
        await e.safeExport(preview,{allowInitial:true,selectedPaths:paths,onlyDeletions:deletions,allowDeletes:deletions});
      const names=e.safeUpload?result.packages||[]:(result.files||[]).map(row=>row.name),files=[];
      for(const name of names){
        const source=e.safeUpload?this.coreRoot()+'/content/'+name:ROOT+'/outbox/'+name;
        const bytes=raw(await this.app.vault.adapter.readBinary(source));
        await this.inspect(bytes,name);
        await this.writeInternal(this.coreRoot()+'/content/'+name,bytes);
        const target=ROOT+'/outgoing/'+name;await this.writeInternal(target,bytes);files.push({name,bytes,path:target});
      }
      return {files,result};
    }
    async inspect(bytes,name){
      bytes=raw(bytes);
      const pack=await B.mobile().MobileEngine.prototype.checkedPack.call({state:{groupId:GROUP},zip:Zip},bytes,{filename:name});
      for(const v of pack.manifest.entries)B.assertContent(this.app.vault,v.path);
      return {bytes,name,pack};
    }
    async stage(checked){
      checked=await this.inspect(checked.bytes,checked.name);await this.activateNativeEngine();
      await this.writeInternal(this.coreRoot()+'/content/'+checked.name,checked.bytes);
      return this.engine.latestPlan();
    }
    async confirmImport(plan,{allowDeletes=false,selectedPaths=plan.items.map(row=>row.path)}={}){
      const e=await this.activateNativeEngine(),selected=new Set(selectedPaths);
      if(!selected.size||selected.size!==selectedPaths.length||[...selected].some(p=>!plan.items.some(row=>row.path===p)))throw Error('选择无效，请刷新');
      if([...selected].some(p=>e.v70Blocks(p)))throw Error('隐私范围已变化，请重新预览');
      const restrict=value=>{const items=value.items.filter(row=>selected.has(row.path));return {...value,items,signature:B.planSignature({items})};};
      const original=e.latestPlan;e.latestPlan=async()=>restrict(await original.call(e));
      try{return e.applyPlan?await e.applyPlan(restrict(plan),{allowDeletes}):await e.safeApply(restrict(plan),{allowDeletes});}
      finally{e.latestPlan=original;}
    }
  }
  function button(parent,label,fn){const b=parent.createEl('button',{text:label});b.type='button';b.addEventListener('click',()=>void Promise.resolve().then(fn).catch(e=>new OBS.Notice(e.message,7000)));return b;}
  function dialog(p,title){const m=new OBS.Modal(p.app);m.contentEl.createEl('h3',{text:title});Object.assign(m.modalEl.style,{width:'min(94vw, 1000px)',maxHeight:'90vh'});Object.assign(m.contentEl.style,{overflowY:'auto',maxHeight:'82vh'});return m;}
  async function progress(p,title,run){const m=dialog(p,title),bar=m.contentEl.createEl('progress');bar.removeAttribute('value');m.open();await new Promise(resolve=>setTimeout(resolve,0));try{return await run();}finally{m.close();}}
  function list(parent,rows,{selected=true}={}){
    const state=B.selection(rows.length);state.all(selected);let key='name',ascending=true;
    const tools=parent.createDiv(),container=parent.createDiv();let order=[];
    const paint=()=>{
      container.empty();order=rows.map((_,i)=>i).sort((a,b)=>(ascending?1:-1)*(key==='name'?String(rows[a].path||rows[a].name).localeCompare(String(rows[b].path||rows[b].name),'zh-CN',{numeric:true}):(rows[a].mtime||0)-(rows[b].mtime||0)));
      for(const i of order){const row=rows[i],section=container.createEl('section');Object.assign(section.style,{margin:'8px 0',padding:'8px',border:'1px solid var(--background-modifier-border)'});
        const toggle=button(section,(state.selected.has(i)?'✓ ':'')+(row.name||row.path),()=>{});toggle.style.color=state.selected.has(i)?'var(--text-accent)':'var(--text-muted)';toggle.setAttribute('aria-pressed',String(state.selected.has(i)));
        toggle.addEventListener('click',ev=>{state.toggle(i,!state.selected.has(i),!!ev.shiftKey,order);paint();});
        const d=section.createEl('details');d.style.marginLeft='20px';d.createEl('summary',{text:'详细内容与处理方式'});d.createEl('p',{text:row.detail||row.status||'等待选择处理'});d.createEl('p',{text:row.mtime?new Date(row.mtime).toLocaleString():'时间未提供'});
      }
    };
    button(tools,'全选',()=>{state.all(true);paint();});button(tools,'反选',()=>{state.invert();paint();});
    button(tools,'文件名排序',()=>{if(key==='name')ascending=!ascending;else{key='name';ascending=true;}paint();});button(tools,'时间排序',()=>{if(key==='time')ascending=!ascending;else{key='time';ascending=true;}paint();});
    paint();return {selected:()=>[...state.selected].map(i=>rows[i]),state};
  }
  function showPlan(p,plan){
    const m=dialog(p,'普通引擎排查：导入前预览'),c=m.contentEl,listing=c.createDiv();let current=plan,rows=list(listing,plan.items.map(r=>({...r,name:r.path})));
    const status=c.createEl('p',{text:'冲突不覆盖；本批不包含完整审核、公共资料、扫描与处理后自删。'});
    button(c,'刷新',async()=>{current=await progress(p,'正在重新比对',()=>p.engine.latestPlan());listing.empty();rows=list(listing,current.items.map(r=>({...r,name:r.path})));status.textContent=JSON.stringify(current.counts);});
    button(c,'确认导入普通新增与安全更新',async()=>{const r=await progress(p,'正在确认导入',()=>p.confirmImport(current,{selectedPaths:rows.selected().map(r=>r.path)}));status.textContent=JSON.stringify(r);});
    button(c,'确认处理删除版本',async()=>{if(!window.confirm('确认处理所选删除版本？'))return;const r=await progress(p,'正在核对删除版本',()=>p.confirmImport(current,{allowDeletes:true,selectedPaths:rows.selected().map(r=>r.path)}));status.textContent=JSON.stringify(r);});
    button(c,'关闭',()=>m.close());m.open();return m;
  }
  function pick(p){const input=document.createElement('input');input.type='file';input.accept='.zip';input.hidden=true;
    input.addEventListener('change',async()=>{const file=input.files?.[0];input.remove();if(!file)return;try{
      if(file.size>64*1024*1024)throw Error('ZIP 超过大小限制');
      const plan=await progress(p,'正在校验普通内容包',async()=>p.stage(await p.inspect(await file.arrayBuffer(),file.name)));showPlan(p,plan);
    }catch(e){new OBS.Notice(e.message,7000);}});document.body.appendChild(input);input.click();}
  async function open(p){const m=dialog(p,'Vault Relay Mix 9.2.0 · 文件引擎拆分排查'),c=m.contentEl;
    c.createEl('p',{text:'仅在测试库使用。新增入口直接交换原版内容 ZIP，使用独立实验状态；实际群组和公共设置不登记、不切换。基准三个命令保留。'});
    button(c,'选择原版内容 ZIP',()=>pick(p));
    button(c,'普通增量上传预览',async()=>{const preview=await progress(p,'正在读取本机最新状态',()=>p.previewExport());
      const n=dialog(p,'选择本次导出的普通文件'),rows=list(n.contentEl,preview.ready.map(r=>({...r,name:r.path})));
      n.contentEl.createEl('p',{text:'受保护 '+preview.blocked.length+'；未改变 '+preview.unchanged.length+'；删除待确认 '+preview.deletions.length});
      button(n.contentEl,'确认生成内容 ZIP',async()=>{const r=await progress(p,'正在生成普通内容包',()=>p.exportSelected(preview,rows.selected().map(r=>r.path)));new OBS.Notice(r.files.map(f=>f.path).join('\n')||'没有新内容',8000);});
      if(preview.deletions.length)button(n.contentEl,'预览删除版本',()=>{const d=dialog(p,'选择删除版本'),rs=list(d.contentEl,preview.deletions.map(r=>({...r,name:r.path})));button(d.contentEl,'确认生成删除版本包',async()=>{const r=await progress(p,'正在生成删除版本',()=>p.exportSelected(preview,rs.selected().map(r=>r.path),{deletions:true}));new OBS.Notice(r.files.map(f=>f.path).join('\n')||'没有新内容',8000);});d.open();});
      button(n.contentEl,'关闭',()=>n.close());n.open();
    });button(c,'关闭',()=>m.close());m.open();return m;
  }
  return {Context,open,showPlan,list,progress};
})();
const PassedBaselinePlugin=module.exports;
module.exports=class VaultRelayEngineDiagnostic extends PassedBaselinePlugin{
  async onload(){await super.onload();this.addCommand({id:'open-batch-diagnostic',name:'拆分排查：普通文件引擎',callback:()=>void BatchRuntime.open(this.batchContext()).catch(e=>new (require('obsidian').Notice)(e.message,7000))});}
  batchContext(){return this._batchContext ||= new BatchRuntime.Context(this);}
};
