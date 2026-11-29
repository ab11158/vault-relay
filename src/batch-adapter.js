// 9.1.0 experiment wiring. Original algorithms are in original-batch.js.
const BatchRuntime = (() => {
  const B=OriginalBatch, OBS=require('obsidian'), ROOT='VaultRelay-Transfer';
  const raw=x=>new Uint8Array(x), hash=x=>B.tools.sha256(raw(x));
  const clone=x=>JSON.parse(JSON.stringify(x));
  class Context extends B.SourceMethods {
    constructor(plugin){super();this.plugin=plugin;this.app=plugin.app;}
    get data(){return this.plugin.data;}
    set data(value){this.plugin.data=value;}
    async persistTransport(){await this.plugin.saveData(this.data);}
    async log(kind,message){
      this.data.history ||= [];
      this.data.history.unshift({time:new Date().toISOString(),kind,message:String(message).slice(0,1300)});
      await this.persistTransport();
    }
    assertGroup(){
      if(!/^vg-[a-z0-9]{16,40}$/.test(this.data.groupId||''))throw Error('请创建或加入群组');
      if(this.engine?.state&&this.engine.state.groupId!==this.data.groupId)throw Error('群组与同步状态不一致');
      return this.data.groupId;
    }
    async initializeIdentity(){
      if(this.data.deviceId)return;
      if(this.data.v2?.deviceId){this.data.deviceId=this.data.v2.deviceId;return;}
      const identity=await B.sealed.createIdentity();
      this.data.deviceId=identity.deviceId;this.data.v73Identity=identity;
      await this.persistTransport();
    }
    async activateNativeEngine(){
      this.assertGroup();
      if(this.engine?.state)return this.engine;
      await this.initializeIdentity();
      if(this.data.v2&&(this.data.v2.groupId!==this.data.groupId||this.data.v2.deviceId!==this.data.deviceId))
        throw Error('已有同步状态的群组或设备不一致，已保留原状态');
      const core=OBS.Platform.isDesktopApp?B.desktop():B.mobile();
      const state=this.data.v2||{schema:2,deviceId:this.data.deviceId,groupId:this.data.groupId,
        known:{},processed:{},seenInfo:{},seenAck:{},acks:{},publishedAckIds:{},receivedAcks:{},
        devices:{},drafts:{},seq:0,messageSeq:0,schedule:{},shareRoot:'',syncEnabled:false};
      state.displayName=this.data.displayName||this.app.vault.getName();
      state.groupName=this.data.groupName||this.app.vault.getName();
      const persist=()=>this.persistTransport();
      await this.ensureLayout();
      let engine;
      if(OBS.Platform.isDesktopApp){
        const path=require('node:path'),base=this.app.vault.adapter.getBasePath?.()||this.app.vault.adapter.basePath;
        if(!base)throw Error('无法取得当前知识库位置');
        const dir=ROOT+'/internal/core';
        B.physical(this,dir);await B.tools.ensureVaultFolder(this.app.vault.adapter,dir);
        state.shareRoot=path.join(base,...dir.split('/'));
        engine=new core.V2Engine({vaultPath:base,state,zip:Zip,persist});engine.vault=this.app.vault;
        for(const child of ['content','info','ack'])await B.tools.ensureVaultFolder(this.app.vault.adapter,this.coreRoot()+'/'+child);
      }else engine=new core.MobileEngine({vault:this.app.vault,adapter:this.app.vault.adapter,state,zip:Zip,persist});
      this.engine=engine;this.data.v2=state;
      engine.v70PrivatePaths=()=>B.backups.syncExclusions(this);
      engine.v70Blocks=path=>B.privacy.blocks(this,path)||B.backups.contains(this,path);
      engine.vrLocalPrivacyDeletion=(path,known)=>B.privacy.localDeletion(this,path,known);
      await this.persistTransport();return engine;
    }
    coreRoot(){return ROOT+'/internal/core/VaultRelay/'+this.data.groupId;}
    async ensureLayout(){
      for(const dir of ['Dbox','inbox','outgoing','outbox']){
        B.physical(this,ROOT+'/'+dir);
        await B.tools.ensureVaultFolder(this.app.vault.adapter,ROOT+'/'+dir);
      }
    }
    async writeOutgoing(name,bytes){
      if(!B.tools.sourceZipInfo(name))throw Error('发送文件名无效');
      const path=ROOT+'/outgoing/'+name,sha256=await B.checkedWrite(this,path,bytes);
      return {path,sha256};
    }
    async previewExport(){await this.activateNativeEngine();return this.engine.previewUpload();}
    async exportSelected(preview,paths,{deletions=false}={}){
      this.assertGroup();
      if(!paths.length)throw Error('请选择文件');
      const e=await this.activateNativeEngine();
      B.tools.namedZip(this.data.groupShortName,this.data.deviceShortName);
      if(!deletions&&preview.ready.some(row=>paths.includes(row.path)&&row.size===0))
        throw Error('原版内层读取器不支持空文件；空笔记请继续使用已通过的基准命令。本次没有生成包。');
      // Re-read the actual privacy policy before invoking the unchanged engine.
      if(paths.some(path=>e.v70Blocks(path)))throw Error('隐私范围已变化，请重新预览');
      const result=e.safeUpload?await e.safeUpload({selectedPaths:paths,expectedFingerprint:preview.fingerprint,
        onlyDeletions:deletions,allowDeletes:deletions}):await e.safeExport(preview,{allowInitial:true,
        selectedPaths:paths,onlyDeletions:deletions,allowDeletes:deletions});
      const names=e.safeUpload?result.packages||[]:(result.files||[]).map(row=>row.name);
      const entries=[];
      for(const name of names){
        const source=e.safeUpload?this.coreRoot()+'/content/'+name:ROOT+'/outbox/'+name;
        const bytes=raw(await this.app.vault.adapter.readBinary(source));
        const checked=await B.mobile().MobileEngine.prototype.checkedPack.call({state:e.state,zip:Zip},bytes,{filename:name});
        if(checked.manifest.entries.some(row=>e.v70Blocks(row.path)))throw Error('包内包含本机受保护的文件');
        await B.checkedWrite(this,this.coreRoot()+'/content/'+name,bytes);
        entries.push({name:'content/'+name,data:bytes});
      }
      if(!entries.length)return {files:[],result};
      B.tools.requireShortName?.(this.data.groupShortName,'群组');
      const name=B.tools.namedZip(this.data.groupShortName,this.data.deviceShortName);
      const manifest={format:'vault-relay-transport-envelope',schema:1,groupId:this.data.groupId,
        nativeSenderDeviceId:e.state.deviceId,transportDeviceId:e.state.deviceId,
        bundleId:'br-'+B.tools.randomHex(32),createdAt:new Date().toISOString(),
        files:await Promise.all(entries.map(async entry=>({path:entry.name,bytes:entry.data.length,sha256:await hash(entry.data)})))};
      const {archive,stored}=await B.inventory.writeEnvelope(this,manifest,name,entries);
      const versions=[];
      for(const entry of entries){const zip=await Zip.loadAsync(entry.data);versions.push(...JSON.parse(await zip.file('vaultrelay-content.json').async('string')).entries);}
      (this.data.bundleRecords ||= []).push({id:manifest.bundleId,name,sha256:stored.sha256,
        groupId:this.data.groupId,senderId:e.state.deviceId,stored,versions,createdAt:manifest.createdAt});
      await this.persistTransport();return {name,bytes:archive,stored,result};
    }
    async inspect(bytes){
      bytes=raw(bytes);const entries=B.tools.zipDecode(bytes),metadata=entries.get('vaultrelay-package.json');
      if(!metadata)throw Error('请选择当前格式的普通增量包');
      const header=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(metadata));
      const {m,files}=OriginalEnvelope.acceptedManifest(bytes,this.data.groupId||header.groupId);
      const inventory=await B.inventory.inspectInventory(m,files);
      if(!inventory)throw Error('本批测试需要随包同步清单');
      const contents=[];
      for(const entry of m.files){
        if(!entry.path.startsWith('content/')||entry.path.slice(8).includes('/'))throw Error('本批只接收普通正文包');
        const body=files.get(entry.path);
        if(!body||body.length!==entry.bytes||await hash(body)!==entry.sha256)throw Error('正文包校验失败');
        const name=entry.path.slice(8),pack=await B.mobile().MobileEngine.prototype.checkedPack.call({state:{groupId:m.groupId},zip:Zip},body,{filename:name});
        if(pack.manifest.originDeviceId!==m.nativeSenderDeviceId)throw Error('正文与发送设备不一致');
        for(const version of pack.manifest.entries){
          // The actual current configuration directory is checked before staging and again by the writer.
          B.assertContent(this.app.vault,version.path);
        }
        contents.push({name,bytes:body,pack});
      }
      return {manifest:m,inventory,contents,bytes,sha256:await hash(bytes)};
    }
    async stage(checked,name,{join=false}={}){
      if(!B.tools.sourceZipInfo(name))throw Error('增量包文件名无效，请使用新生成的包');
      // Validate again at the action boundary; an earlier object is not authority to import.
      checked=await this.inspect(checked.bytes);
      if(!this.data.groupId){if(!join)throw Error('请确认加入随包群组');await this.initializeIdentity();await this.joinGroup(checked.manifest.groupId);}
      if(checked.manifest.groupId!==this.data.groupId)throw Error('群组不同，请打开目标知识库');
      await this.activateNativeEngine();
      const path=ROOT+'/inbox/'+name;
      await B.checkedWrite(this,path,checked.bytes);
      for(const part of checked.contents)await B.checkedWrite(this,this.coreRoot()+'/content/'+part.name,part.bytes);
      await B.inventory.recordReceipt(this,checked.inventory,checked.sha256,name);
      this.pending ||= new Map();this.pending.set(checked.sha256,{...checked,name,path});
      return this.engine.latestPlan();
    }
    async confirmImport(plan,{allowDeletes=false,selectedPaths=plan.items.map(row=>row.path)}={}){
      this.assertGroup();const e=await this.activateNativeEngine();
      // A newer local privacy rule must affect this click, not just the earlier preview.
      const selected=new Set(selectedPaths);
      if(!selected.size||selected.size!==selectedPaths.length||[...selected].some(path=>!plan.items.some(row=>row.path===path)))throw Error('本次选择无效，请刷新');
      if(plan.items.some(row=>selected.has(row.path)&&e.v70Blocks(row.path)))throw Error('隐私范围已变化，请重新预览');
      const restrict=value=>{const items=value.items.filter(row=>selected.has(row.path));return {...value,items,signature:B.planSignature({items})};};
      const original=e.latestPlan;e.latestPlan=async()=>restrict(await original.call(e));
      try{return e.applyPlan?await e.applyPlan(restrict(plan),{allowDeletes}):await e.safeApply(restrict(plan),{allowDeletes});}
      finally{e.latestPlan=original;}
    }
    async scan({full=false}={}){
      const a=this.app.vault.adapter;let found;
      if(OBS.Platform.isDesktopApp)found=await this.v615CollectDesktopDownloads({light:!full,discoverOnly:true,scanAll:full});
      else if(OBS.Platform.isAndroidApp)found=await this.scanMobileDownloadSource({reason:full?'manual-full':'manual-light',discoverOnly:true});
      else found=await this.scanIosVaultDownloads({light:!full,discoverOnly:true,scanAll:full});
      const rows=new Map((found.files||[]).map(row=>[row.path,row]));
      for(const dir of [ROOT+'/Dbox',ROOT+'/inbox']){
        let list;try{list=await a.list(dir);}catch(_){continue;}
        for(const path of list.files||[]){const name=path.split('/').pop();
          if(this.mobileDownloadLooksLikeExchange(name)||B.discovery.isBaiduBatch(name))rows.set(path,{path,name,source:'vault'});
        }
      }
      return {...found,files:[...rows.values()]};
    }
    async readCandidate(row){
      if(B.discovery.outgoingTransferPath(row.path))throw Error('扫描不接收 outgoing 文件');
      if(row.source==='desktop'){
        const fs=require('node:fs').promises,path=require('node:path');
        const discovery=new B.discovery.Discovery({fs,path,roots:[path.dirname(row.path)],looksLike:()=>true});
        discovery.scanAll=true;return raw(await discovery.read(row.path,B.tools.MAX_BUNDLE_BYTES));
      }
      if(row.source==='vault'||!row.path.startsWith('file:')){
        B.physical(this,row.path);return raw(await this.app.vault.adapter.readBinary(row.path));
      }
      const index=row.path.lastIndexOf('/'),dir=row.path.slice(0,index+1),name=decodeURIComponent(row.path.slice(index+1));
      const list=await this.getMobileDownloadEntries(dir,{full:true}),entry=list.find(item=>item.name===name);
      if(!entry)throw Error('下载文件已不存在');
      const first=await this.readMobileDownloadEntry(entry);if(first.pending)throw Error('下载尚未稳定，请稍后刷新');
      const bytes=raw(await first.file.arrayBuffer()),after=await this.readMobileDownloadEntry(entry);
      if(after.pending||after.size!==first.size||after.mtime!==first.mtime||bytes.length!==first.size)throw Error('下载文件在读取中变化');
      return bytes;
    }
    async remember(row,sha256){
      if(!row?.path||B.discovery.outgoingTransferPath(row.path))return;
      if(row.source==='desktop'){
        const path=require('node:path');this.data.v5213DownloadLocations=[...new Set([path.dirname(row.path),...(this.data.v5213DownloadLocations||[])])];
      }else if(row.path.startsWith('file:'))this.v5218RankHit(row.path.slice(0,row.path.lastIndexOf('/')+1),sha256);
      else{
        const key=JSON.stringify([this.data.groupId,this.data.deviceId]),dir=row.path.split('/').slice(0,-1).join('/');
        (this.data.vr713VaultDownloadDirs ||= {})[key]=[...new Set([dir,...(this.data.vr713VaultDownloadDirs[key]||[])])];
      }
      await this.persistTransport();
    }
  }
  B.discovery.install(Context);B.rank.install(Context);

  function button(parent,label,fn){const b=parent.createEl('button',{text:label});b.type='button';b.addEventListener('click',()=>void Promise.resolve().then(fn).catch(error=>new OBS.Notice(error.message,7000)));return b;}
  function dialog(p,title){
    const modal=new OBS.Modal(p.app);modal.contentEl.createEl('h3',{text:title});
    Object.assign(modal.modalEl.style||{},{width:'min(94vw, 1000px)',maxHeight:'90vh'});
    Object.assign(modal.contentEl.style||{},{overflowY:'auto',maxHeight:'82vh'});return modal;
  }
  async function progress(p,title,run){
    const modal=dialog(p,title),bar=modal.contentEl.createEl('progress');bar.removeAttribute('value');
    modal.open();await new Promise(resolve=>setTimeout(resolve,0));
    try{return await run();}finally{modal.close();}
  }
  function list(parent,rows,{selected=true}={}){
    const state=B.selection(rows.length);state.all(selected);let key='name',ascending=true;
    const tools=parent.createDiv(),container=parent.createDiv();let order=[];
    const paint=()=>{
      container.empty();order=rows.map((_,i)=>i).sort((a,b)=>(ascending?1:-1)*(key==='name'?
        String(rows[a].path||rows[a].name).localeCompare(String(rows[b].path||rows[b].name),'zh-CN',{numeric:true}):
        (rows[a].mtime||0)-(rows[b].mtime||0)));
      for(const i of order){const row=rows[i],section=container.createEl('section');
        Object.assign(section.style||{},{margin:'8px 0',padding:'8px',border:'1px solid var(--background-modifier-border)'});
        const toggle=button(section,(state.selected.has(i)?'✓ ':'')+(row.name||row.path),()=>{});
        toggle.style.color=state.selected.has(i)?'var(--text-accent)':'var(--text-muted)';
        toggle.setAttribute('aria-pressed',String(state.selected.has(i)));
        // Capture Shift from the actual click; selection does not recompute the plan.
        toggle.addEventListener('click',event=>{state.toggle(i,!state.selected.has(i),!!event.shiftKey,order);paint();});
        const details=section.createEl('details');details.style.marginLeft='20px';
        details.createEl('summary',{text:'详细内容与处理方式'});
        details.createEl('p',{text:row.detail||row.status||'等待选择处理'});
        if(row.path&&row.path!==row.name)details.createEl('p',{text:row.path});
        details.createEl('p',{text:row.mtime?new Date(row.mtime).toLocaleString():'时间未提供'});
      }
    };
    button(tools,'全选',()=>{state.all(true);paint();});button(tools,'反选',()=>{state.invert();paint();});
    button(tools,'文件名排序',()=>{if(key==='name')ascending=!ascending;else{key='name';ascending=true;}paint();});
    button(tools,'时间排序',()=>{if(key==='time')ascending=!ascending;else{key='time';ascending=true;}paint();});
    paint();return {selected:()=>[...state.selected].map(i=>rows[i]),state};
  }
  function showPlan(p,plan){
    const modal=dialog(p,'原版普通增量：导入前预览'),c=modal.contentEl;
    c.createEl('p',{text:'本批验证普通引擎。冲突不覆盖；完整审核、差异对照和处理后自删在后续批次接回。'});
    const listing=c.createDiv();let rows=list(listing,plan.items.map(row=>({...row,name:row.path,detail:row.status})));
    const status=c.createEl('p',{text:'预览不会修改正文。'});
    let current=plan;
    button(c,'刷新',async()=>{current=await progress(p,'正在重新比对',()=>p.engine.latestPlan());listing.empty();rows=list(listing,current.items.map(row=>({...row,name:row.path,detail:row.status})));status.textContent=JSON.stringify(current.counts);});
    button(c,'确认导入普通新增与安全更新',async()=>{
      const result=await progress(p,'正在确认导入',()=>p.confirmImport(current,{selectedPaths:rows.selected().map(row=>row.path)}));status.textContent=JSON.stringify(result);});
    button(c,'确认处理删除版本',async()=>{
      if(!window.confirm('确认按当前预览处理删除版本？'))return;
      const result=await progress(p,'正在核对删除版本',()=>p.confirmImport(current,{allowDeletes:true,selectedPaths:rows.selected().map(row=>row.path)}));status.textContent=JSON.stringify(result);});
    button(c,'关闭',()=>modal.close());modal.open();return modal;
  }
  async function receive(p,file,row){
    if(file.size>B.tools.MAX_BUNDLE_BYTES)throw Error('增量 ZIP 超过大小上限');
    const bytes=raw(await file.arrayBuffer());
    if(B.discovery.isBaiduBatch(file.name)){
      if(bytes.length>B.tools.MAX_BUNDLE_BYTES)throw Error('批量 ZIP 超过大小上限');
      const zipped=await Zip.loadAsync(bytes);
      const members=Object.values(zipped.files).filter(entry=>!entry.dir&&p.mobileDownloadLooksLikeExchange(entry.name.split('/').pop()));
      if(!members.length)throw Error('批量 ZIP 没有当前格式的增量包');
      for(const entry of members){
        if(entry.unsafeOriginalName&&entry.unsafeOriginalName!==entry.name)throw Error('批量 ZIP 路径不安全');
        const body=await readBounded(entry,B.tools.MAX_BUNDLE_BYTES,'内层增量包');
        await receive(p,{name:entry.name.split('/').pop(),arrayBuffer:async()=>body},row);
      }
      return;
    }
    const checked=await p.inspect(bytes);
    const modal=dialog(p,'核对群组与公共资料'),c=modal.contentEl;
    c.createEl('p',{text:'群组：'+checked.manifest.groupId});
    c.createEl('p',{text:'发送设备：'+(checked.inventory.shared?.deviceShortName||checked.manifest.nativeSenderDeviceId)});
    c.createEl('p',{text:p.data.groupId?'确认后只暂存并生成预览，正文另行确认。':'未入组：确认后登记此群组，保留本机设备身份。正文另行确认。'});
    button(c,p.data.groupId?'暂存并预览':'确认加入群组并预览',async()=>{
      const plan=await progress(p,'正在校验与登记',()=>p.stage(checked,file.name,{join:!p.data.groupId}));
      await p.remember(row,checked.sha256);modal.close();showPlan(p,plan);
    });button(c,'取消',()=>modal.close());modal.open();return modal;
  }
  async function showScan(p,full){
    const result=await progress(p,full?'正在全盘扫描':'正在轻量扫描',()=>p.scan({full}));
    const modal=dialog(p,'下载扫描结果'),c=modal.contentEl;
    c.createEl('p',{text:'找到 '+result.files.length+' 个文件；不可读目录 '+(result.unreadableDirs||0)+'。扫描不绑定群组、不修改正文。'});
    const rows=list(c,result.files);
    button(c,'刷新',async()=>{modal.close();await showScan(p,false);});
    button(c,'全盘扫描',async()=>{modal.close();await showScan(p,true);});
    button(c,'选择后暂存并预览',async()=>{
      for(const row of rows.selected()){
        const bytes=await progress(p,'正在读取选择的增量包',()=>p.readCandidate(row));
        await receive(p,{name:row.name,arrayBuffer:async()=>bytes},row);
      }
    });button(c,'添加外部 ZIP',()=>pick(p));button(c,'关闭',()=>modal.close());modal.open();return modal;
  }
  function pick(p){
    const input=document.createElement('input');input.type='file';input.accept='.zip';input.hidden=true;
    input.addEventListener('change',async()=>{const file=input.files?.[0];input.remove();if(!file)return;
      try{await progress(p,'正在读取增量包',()=>receive(p,file,file.path?{path:file.path,source:OBS.Platform.isDesktopApp?'desktop':'vault'}:null));}
      catch(error){new OBS.Notice(error.message,7000);}
    });document.body.appendChild(input);input.click();
  }
  async function open(p){
    const modal=dialog(p,'Vault Relay Mix 9.1.0 · 第一批排查'),c=modal.contentEl;
    c.createEl('p',{text:'接入原版两端文件引擎、普通增量、公共资料及目录扫描。完整审核和高级界面尚未接回，请在测试库验证。'});
    const status=c.createEl('p',{text:p.data.groupId?'当前群组：'+p.data.groupId:'当前未入组，仍可扫描和选择增量包。'});
    const group=c.createEl('input');group.placeholder='已有 GroupID';
    button(c,'创建群组',async()=>{await p.initializeIdentity();await p.createGroup();status.textContent=p.data.groupId;});
    button(c,'加入群组',async()=>{await p.initializeIdentity();await p.joinGroup(group.value);status.textContent=p.data.groupId;});
    for(const [key,label] of [['groupShortName','群组简称'],['groupName','群组名称'],['deviceShortName','本机简称'],['displayName','本机名称']]){
      c.createEl('p',{text:label});const field=c.createEl('input');field.value=p.data[key]||'';
      button(c,'保存'+label,()=>p.updateSetting(key,field.value));
    }
    button(c,'设备管理',async()=>{await p.activateNativeEngine();const m=dialog(p,'设备资料与信任');B.devices(p,m.contentEl);button(m.contentEl,'关闭',()=>m.close());m.open();});
    button(c,'轻量扫描',()=>showScan(p,false));button(c,'全盘扫描',()=>showScan(p,true));button(c,'选择外部 ZIP',()=>pick(p));
    button(c,'普通增量上传预览',async()=>{
      const preview=await progress(p,'正在读取本机最新状态',()=>p.previewExport());
      const m=dialog(p,'选择本次导出的普通笔记'),rows=list(m.contentEl,preview.ready.map(row=>({...row,name:row.path})));
      m.contentEl.createEl('p',{text:'阻止 '+preview.blocked.length+'；未改变 '+preview.unchanged.length+'；删除待单独确认 '+preview.deletions.length});
      button(m.contentEl,'确认生成增量包',async()=>{
        const result=await progress(p,'正在生成增量包',()=>p.exportSelected(preview,rows.selected().map(row=>row.path)));
        new OBS.Notice(result.name?'已生成 '+result.stored.path:'没有新内容',8000);
      });
      if(preview.deletions.length)button(m.contentEl,'预览删除版本',()=>{
        const d=dialog(p,'本次删除版本'),selected=list(d.contentEl,preview.deletions.map(row=>({...row,name:row.path})));
        button(d.contentEl,'确认生成删除版本包',async()=>{const result=await progress(p,'正在生成删除版本',()=>p.exportSelected(preview,selected.selected().map(row=>row.path),{deletions:true}));new OBS.Notice(result.stored?.path||'没有新内容',8000);});d.open();
      });button(m.contentEl,'关闭',()=>m.close());m.open();
    });button(c,'关闭',()=>modal.close());modal.open();return modal;
  }
  return {Context,open,showScan,showPlan,receive,list,progress};
})();

const PassedBaselinePlugin=module.exports;
module.exports=class VaultRelayBatch extends PassedBaselinePlugin {
  async onload(){
    await super.onload();
    this.addCommand({id:'open-batch-diagnostic',name:'批量排查：打开同步与扫描',
      callback:()=>void BatchRuntime.open(this.batchContext()).catch(error=>new (require('obsidian').Notice)(error.message,7000))});
  }
  batchContext(){return this._batchContext ||= new BatchRuntime.Context(this);}
};
