const AdvancedRuntime = (() => {
  const OBS = require('obsidian');
  const transfer = 'VaultRelay-Transfer';
  const root = `${transfer}/review-9.18.0`;
  const normalLimit = 24 * 1024 * 1024;
  const encode = value => new TextEncoder().encode(JSON.stringify(value));
  const decode = bytes => new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
  const normalize = path => path.normalize('NFC').toLowerCase();
  const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,'0')).join('');
  const isNote = path => /\.(?:md|markdown)$/i.test(path);
  const fitsInventory = path => OriginalSyncReader.safeRel(path) && !/^(?:\.obsidian|vaultrelay-transfer)(?:\/|$)/i.test(path);

  class Context {
    constructor(plugin) {
      this.plugin = plugin;
      this.review = plugin.reviewContext();
      this.vault = plugin.app.vault;
      this.adapter = this.vault.adapter;
    }
    guard(path) {
      this.review.assertPath(path);
    }
    canShare(path) {
      return fitsInventory(path) && !path.split('/').some(part=>part.startsWith('.')) &&
        !OriginalContent.isObsidianConfigPath(this.vault,path) &&
        !this.review.exclusions().has(normalize(path));
    }
    requireShare(path) {
      this.guard(path);
      if (!this.canShare(path)) throw Error('此路径不能用于当前操作：'+path);
    }
    async read(path,limit=AdvancedOriginal.MAX_BYTES) {
      this.guard(path);
      const before = await this.adapter.stat(path);
      if (!before) return null;
      if (before.type!=='file' || !Number.isSafeInteger(before.size) || before.size<0 || before.size>limit)
        throw Error('不是可读取的普通文件，或文件超过大小上限：'+path);
      this.guard(path);
      const bytes = new Uint8Array(await this.adapter.readBinary(path));
      const after = await this.adapter.stat(path);
      if (bytes.length!==before.size || after?.size!==before.size || after.mtime!==before.mtime)
        throw Error('文件在读取时变化，请重试：'+path);
      return bytes;
    }
    candidates() {
      return this.vault.getFiles().filter(file=>this.canShare(file.path)).map(file=>({path:file.path,mtime:file.stat?.mtime}));
    }
    async saveArtifact(path,bytes) {
      this.guard(path);
      await OriginalContent.create(this.vault,path,bytes);
      if (await this.review.hash(path)!==await sha256(bytes)) throw Error('生成文件回读验证失败：'+path);
      return path;
    }
    async exportCopy(paths) {
      const unique = [...new Set(paths)];
      if (!unique.length || unique.length>AdvancedOriginal.MAX_FILES) throw Error('请选择 1 至 500 个文件。');
      const items = [];
      let size = 0;
      for (const path of unique) {
        this.requireShare(path);
        AdvancedOriginal.safePath(path);
        const bytes = await this.read(path,AdvancedOriginal.MAX_BYTES-size);
        if (!bytes) throw Error('源文件已不存在：'+path);
        size += bytes.length;
        items.push({path,bytes,sha256:await sha256(bytes)});
      }
      const keys = new Set(items.map(item=>normalize(item.path)));
      if (keys.size!==items.length) throw Error('所选路径有大小写冲突。');
      const bytes = await AdvancedOriginal.encodeCopy(items);
      await AdvancedOriginal.decodeCopy(bytes);
      for (const item of items) this.requireShare(item.path);
      return this.saveArtifact(`${root}/VR-Copy-${randomId().slice(0,16)}.zip`,bytes);
    }
    async loadCopy(file) {
      if (!/^VR-Copy-.+\.zip$/i.test(file.name) || file.size>AdvancedOriginal.MAX_BYTES+1024*1024)
        throw Error('请选择符合大小限制的 VR-Copy ZIP。');
      return AdvancedOriginal.decodeCopy(new Uint8Array(await file.arrayBuffer()));
    }
    target() {
      const validate = path => {
        AdvancedOriginal.safePath(path);
        this.requireShare(path);
      };
      return {
        read: async path=>{validate(path);return this.read(path);},
        write: async (path,raw)=>{
          validate(path);
          if (await this.adapter.exists(path)) throw Error('目标刚出现同名文件，请重新预览。');
          const parent = path.split('/').slice(0,-1).join('/');
          if (parent) await OriginalContent.folders(this.vault,parent);
          validate(path);
          await OriginalContent.create(this.vault,path,raw);
        },
      };
    }
    async copyPlan(items,folder) {
      const plan = await AdvancedOriginal.copyPlan(items,this.target(),folder);
      const paths = new Set(plan.map(item=>normalize(item.path)));
      if (plan.some(item=>item.path.split('/').slice(0,-1).some((_,index)=>
        paths.has(normalize(item.path.split('/').slice(0,index+1).join('/'))))))
        throw Error('复制包把同一路径同时用作文件和文件夹。');
      return plan;
    }
    applyCopy(plan) {return AdvancedOriginal.applyCopy(plan,this.target());}
    async snapshot() {
      const local = await this.review.local(), groupId=this.review.group;
      const list = this.candidates();
      if (list.length>15000) throw Error('知识库超过 15000 个文件的比对上限。');
      const records=[],errors=[],seen=new Set();
      for (const {path,mtime} of list) {
        try {
          this.requireShare(path);
          if (seen.has(normalize(path))) throw Error('存在大小写相同的路径');
          seen.add(normalize(path));
          const bytes = await this.read(path);
          if (!bytes) throw Error('文件已不存在');
          const known = this.review.saved.ordinary?.[path]?.head;
          records.push({path,size:bytes.length,sha256:await sha256(bytes),mtimeMs:Number.isFinite(mtime)?Math.max(0,Math.round(mtime)):null,
            versionId:known?.versionId || null,knownOp:known?.op || null});
        } catch (error) {errors.push({path,reason:error.message.slice(0,220)});}
      }
      const files=records.filter(record=>this.canShare(record.path)).sort((a,b)=>a.path.localeCompare(b.path,'en'));
      const doc={format:'vaultrelay.vault-inventory.v1',schema:1,groupId,deviceId:local.deviceId,
        createdAt:new Date().toISOString(),vaultName:String(this.vault.getName?.() || 'Vault').slice(0,140),
        fileCount:files.length,totalBytes:files.reduce((sum,file)=>sum+file.size,0),files,
        errors:errors.filter(error=>this.canShare(error.path)),contentFingerprint:await OriginalSyncReader.fingerprint(files)};
      if (this.review.group!==groupId) throw Error('群组已变化，请重新生成清单。');
      return doc;
    }
    async exportSnapshot() {
      const doc=await this.snapshot(), bytes=encode(doc);
      await OriginalSyncReader.parse(bytes,doc.groupId);
      return this.saveArtifact(`${root}/VR-Inventory-${randomId().slice(0,16)}.json`,bytes);
    }
    async compare(file) {
      if (file.size>8*1024*1024) throw Error('知识库清单超过 8 MiB。');
      const local = await this.snapshot();
      const remote = await OriginalSyncReader.parse(await file.arrayBuffer(),local.groupId);
      await OriginalSyncReader.parse(encode(local),local.groupId);
      return AdvancedOriginal.compare(local,remote,new Set([...this.review.exclusions(),
        ...remote.files.filter(file=>!this.canShare(file.path)).map(file=>normalize(file.path))]));
    }
    async history(file) {
      if (file.size>75*1024*1024) throw Error('历史 ZIP 超过读取上限。');
      const raw=new Uint8Array(await file.arrayBuffer());
      const packet=await this.review.download.inspect(file.name,raw);
      if (packet.group!==this.review.group) throw Error('历史 ZIP 属于另一个群组。');
      const {m,files} = OriginalEnvelope.acceptedManifest(raw,packet.group);
      const items=[];
      for (const member of m.files.filter(item=>item.path.startsWith('content/'))) {
        const pack = await OriginalContent.read(files.get(member.path),packet.group);
        for (const entry of pack.manifest.entries) {
          if (entry.op!=='upsert' || !isNote(entry.path) || !this.canShare(entry.path) || entry.size>normalLimit || !entry.size) continue;
          items.push({...entry,mtime:Date.parse(entry.eventAtUtc),detail:entry.versionId,
            group:packet.group,load:()=>pack.zip.file(entry.payload).async('uint8array')});
        }
      }
      if (!items.length) throw Error('当前历史 ZIP 没有可恢复的普通笔记。');
      return items;
    }
    async prepareRecovery(item) {
      if (item.group!==this.review.group) throw Error('群组已变化，请重新选择历史 ZIP。');
      this.requireShare(item.path);
      const record=this.review.saved.ordinary?.[item.path];
      const before=await this.read(item.path,normalLimit);
      const localHash=before===null?null:await sha256(before);
      const head=record?.head || null;
      if (head?.op==='upsert' ? head.sha256!==localHash : localHash!==null)
        throw Error('本机正文与当前同步版本不一致，请先处理冲突。');
      const bytes=await item.load();
      if (bytes.length!==item.size || await sha256(bytes)!==item.sha256) throw Error('历史正文校验失败。');
      return {item,bytes,before,localHash,head};
    }
    async recoveryPackage(plan) {
      const identity=await this.review.local(), groupId=this.review.group;
      const packId=randomId(), now=new Date(), createdAt=now.toISOString();
      const previous=this.plugin.data.downloadGroupSent916;
      const sequence=(previous?.sequence || 0)+1;
      const row={path:plan.item.path,versionId:packId+':0001',op:'upsert',size:plan.bytes.length,sha256:plan.item.sha256,
        eventAtUtc:createdAt,payload:'files/0001.bin',parentVersionId:plan.head?.versionId || null,baseSha256:plan.head?.sha256 || null};
      const stamp=new Date(+now+8*3600000).toISOString().replace(/[-:T]/g,'');
      const name=`VR-Grp1Dev1-${stamp.slice(0,12)}-${stamp.slice(12,14)}${packId.slice(0,12)}.zip`;
      const inner=new Zip();
      inner.file('vaultrelay-content.json',encode({format:'vaultrelay.content.v2',vaultGroupId:groupId,originDeviceId:identity.deviceId,
        originName:'Vault Relay',originSeq:sequence,packId,createdAtUtc:createdAt,entries:[row]}),{createFolders:false});
      inner.file(row.payload,plan.bytes,{createFolders:false});
      const content=await inner.generateAsync({type:'uint8array',compression:'DEFLATE'});
      const source=await this.snapshot();
      const files=source.files.filter(file=>file.path!==row.path);
      files.push({path:row.path,size:row.size,sha256:row.sha256,mtimeMs:+now,versionId:row.versionId,knownOp:'upsert'});
      files.sort((a,b)=>a.path.localeCompare(b.path,'en'));
      const basic=this.review.download.saved;
      const sharedBasic={groupId,deviceId:identity.deviceId,groupName:basic.groupName,groupShortName:basic.groupShortName,
        deviceShortName:TEST_BASIC.deviceShortName,downloadPath:basic.downloadDirectoryTarget?.path,
        uploadDirectory:basic.cloudDirectoryTarget};
      const inventory=encode({...source,deviceShortName:TEST_BASIC.deviceShortName,groupShortName:basic.groupShortName,
        sharedBasic,deviceIdentity:{id:identity.publicId,name:'Vault Relay'},files,fileCount:files.length,
        totalBytes:files.reduce((sum,file)=>sum+file.size,0),contentFingerprint:await OriginalSyncReader.fingerprint(files)});
      const body={format:'vault-relay-transport-envelope',schema:1,groupId,bundleId:'br-recovery-'+packId,createdAt,
        nativeSenderDeviceId:identity.deviceId,transportDeviceId:identity.deviceId,
        files:[{path:CONTENT,bytes:content.length,sha256:await sha256(content)}],
        syncInventory:{path:SYNC,bytes:inventory.length,sha256:await sha256(inventory),sequence,
          previous:previous?{id:previous.id,name:previous.name,sha256:previous.digest}:null}};
      await OriginalEnvelope.signEnvelope({data:{v73Identity:identity}},body);
      const raw=OriginalEnvelope.zipEncode([{name:PACKAGE,data:encode(body)},{name:SYNC,data:inventory},{name:CONTENT,data:content}]);
      await this.review.download.inspect(name,raw);
      return {row,raw,name,sequence,previous,id:body.bundleId,digest:await sha256(raw)};
    }
    async restore(preview) {
      return this.review.locked(async()=>{
        const plan=await this.prepareRecovery(preview.item), path=plan.item.path;
        if (plan.head?.versionId!==preview.head?.versionId || plan.localHash!==preview.localHash)
          throw Error('当前版本已变化，请重新预览。');
        const packet=await this.recoveryPackage(plan);
        if (packet.previous!==this.plugin.data.downloadGroupSent916) throw Error('发送记录已变化，请重新预览。');
        if (plan.localHash!==null) await this.review.backup(path,plan.localHash);
        this.requireShare(path);
        const output=`${transfer}/outgoing/review-9.18.0/${packet.name}`;
        const groupId=preview.item.group;
        if (this.review.group!==groupId || packet.previous!==this.plugin.data.downloadGroupSent916)
          throw Error('群组或发送记录已变化，请重新预览。');
        let owned=false;
        try {
          await this.review.write(path,plan.bytes,plan.localHash,packet.row.sha256);
          await OriginalContent.create(this.vault,output,packet.raw);
          owned=true;
          if (await this.review.hash(output)!==packet.digest) throw Error('输出 ZIP 校验失败。');
          const reviewState=JSON.parse(JSON.stringify(this.review.saved));
          const record=reviewState.ordinary?.[path] || {};
          reviewState.ordinary={...reviewState.ordinary,[path]:{head:packet.row,history:[...(record.history || []),packet.row],
            finalized:[...new Set([...(record.finalized || []),packet.row.versionId])]}};
          reviewState.log=[...reviewState.log || [],{path,action:'restore',sourceVersion:plan.item.versionId,at:new Date().toISOString()}];
          const next={...this.plugin.data,contentReviewExperiment917:{...this.plugin.data.contentReviewExperiment917,[groupId]:reviewState},
            downloadGroupSent916:{sequence:packet.sequence,id:packet.id,name:packet.name,digest:packet.digest}};
          await this.plugin.saveData(next);
          this.plugin.data=next;
          return output;
        } catch (error) {
          const failures=[];
          try {
            if (owned && await this.review.hash(output)===packet.digest) await this.vault.delete(this.vault.getAbstractFileByPath(output));
          } catch (_) {failures.push(output);}
          try {
            if (plan.localHash!==packet.row.sha256 && await this.review.hash(path)===packet.row.sha256) {
              if (plan.before!==null) await this.review.write(path,plan.before,packet.row.sha256,plan.localHash);
              else await this.vault.delete(this.vault.getAbstractFileByPath(path));
            }
          } catch (_) {failures.push(path);}
          if (failures.length) throw Error(error.message+'。需检查恢复撤回：'+failures.join('、'));
          throw error;
        }
      });
    }
  }
  function dialog(plugin,title) {
    const modal=new OBS.Modal(plugin.app);
    Object.assign(modal.modalEl.style,{width:'min(96vw, 1100px)',maxHeight:'94vh',overflowY:'auto'});
    modal.contentEl.createEl('h3',{text:title});
    return modal;
  }
  function action(parent,label,run) {
    const button=parent.createEl('button',{text:label});
    button.addEventListener('click',async()=>{
      if (button.disabled) return;
      button.disabled=true;
      try {await run();} catch(error) {new OBS.Notice(error.message,8000);}
      finally {button.disabled=false;}
    });
    return button;
  }
  function pick(extension,onFile) {
    const input=document.createElement('input');
    input.type='file';input.accept=extension;input.hidden=true;
    input.addEventListener('change',async()=>{
      const file=input.files?.[0];input.remove();if (!file) return;
      try {await onFile(file);} catch(error) {new OBS.Notice(error.message,8000);}
    });
    input.addEventListener('cancel',()=>input.remove());
    document.body.appendChild(input);input.click();
  }
  function copyTarget(context,items) {
    const modal=dialog(context.plugin,'预览跨库复制'),view=modal.contentEl;
    view.createEl('p',{text:'当前目标库 '+(context.vault.getName?.() || '')});
    const folder=view.createEl('input',{type:'text',placeholder:'目标目录，留空使用知识库根目录'});
    const area=view.createDiv(), status=view.createEl('p');
    let plan=null, list=null;
    action(view,'预览目标文件',async()=>{
      plan=null;list=null;area.empty();
      const destination=folder.value;
      const result=await BatchRuntime.progress(context.plugin,'正在核对目标库',()=>context.copyPlan(items,destination));
      if (folder.value!==destination) throw Error('目标目录已变化，请重新预览。');
      plan={folder:destination};
      list=BatchRuntime.list(area,result.map(row=>({...row,detail:row.status})),{selected:true});
      status.textContent=`预览 ${result.length} 项`;
    });
    action(view,'确认复制',async()=>{
      if (!plan || folder.value!==plan.folder || !list) throw Error('请先预览当前目标目录。');
      const selected=list.selected();
      if (!selected.length) throw Error('请勾选要复制的文件。');
      const result=await BatchRuntime.progress(context.plugin,'正在复制已确认的文件',()=>context.applyCopy(selected));
      status.textContent=`已复制 ${result.written.length} 项，相同跳过 ${result.skipped.length} 项`+(result.errors.length?'。'+result.errors.join('；'):'');
      plan=null;list=null;
    });
    action(view,'关闭',()=>modal.close());modal.open();
  }
  function copyPanel(context) {
    const modal=dialog(context.plugin,'跨知识库复制'),view=modal.contentEl,status=view.createEl('p'),listArea=view.createDiv();
    let list;
    const refresh=()=>{
      listArea.empty();list=BatchRuntime.list(listArea,context.candidates(),{selected:false});
    };
    action(view,'刷新文件列表',refresh);
    action(view,'生成所选文件的复制包',async()=>{
      const path=await BatchRuntime.progress(context.plugin,'正在生成并校验复制包',()=>context.exportCopy(list.selected().map(row=>row.path)));
      status.textContent=`复制包已生成在 ${path}。打开目标知识库后选择这个 ZIP。`;
    });
    action(view,'在当前库选择 VR-Copy ZIP',()=>pick('.zip',async file=>{
      const items=await BatchRuntime.progress(context.plugin,'正在校验复制包',()=>context.loadCopy(file));
      copyTarget(context,items);
    }));
    action(view,'关闭',()=>modal.close());
    refresh();modal.open();return modal;
  }
  function comparePanel(context) {
    const modal=dialog(context.plugin,'知识库比对'),view=modal.contentEl,status=view.createEl('p'),area=view.createDiv();
    action(view,'导出当前知识库清单',async()=>{
      status.textContent=await BatchRuntime.progress(context.plugin,'正在读取当前知识库',()=>context.exportSnapshot());
    });
    action(view,'选择对端知识库清单',()=>pick('.json',async file=>{
      const report=await BatchRuntime.progress(context.plugin,'正在比对两端清单',()=>context.compare(file));
      const {same,different,localOnly,remoteOnly,versionOnly}=report.totals;
      const labels={'same':'正文相同','different':'正文不同','local-only':'本机独有','remote-only':'对端独有'};
      status.textContent=`正文相同 ${same}，正文不同 ${different}，本机独有 ${localOnly}，对端独有 ${remoteOnly}，仅版本号不同 ${versionOnly}`+
        (report.incomplete?'。部分文件未能读取。':'。');
      area.empty();
      BatchRuntime.list(area,report.rows.map(row=>({path:row.path,mtime:row.local?.mtimeMs || row.remote?.mtimeMs,
        detail:labels[row.status]+(row.status==='same' && row.local.versionId!==row.remote.versionId?'，版本号不同':'')})),{selected:false});
    }));
    action(view,'关闭',()=>modal.close());modal.open();return modal;
  }
  function recoveryPreview(context,plan) {
    const modal=dialog(context.plugin,'预览历史恢复'),view=modal.contentEl,status=view.createEl('p');
    view.createEl('p',{text:plan.item.path});
    const layout=view.createDiv();Object.assign(layout.style,{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:'12px'});
    layout.createEl('strong',{text:'本机当前正文'});layout.createEl('strong',{text:'所选历史正文'});
    for (const value of [plan.before===null?'本机当前没有文件':decode(plan.before),decode(plan.bytes)]) {
      const body=layout.createEl('pre',{text:value});
      Object.assign(body.style,{whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:'48vh',overflowY:'auto'});
    }
    let completed=false;
    action(view,'确认恢复并生成新增量',async()=>{
      if (completed) return;
      const output=await BatchRuntime.progress(context.plugin,'正在备份原稿、恢复并生成新版本',()=>context.restore(plan));
      completed=true;status.textContent=`已恢复，新增量位于 ${output}`;
    });
    action(view,'关闭',()=>modal.close());modal.open();
  }
  function historyPanel(context) {
    const modal=dialog(context.plugin,'历史版本查看与恢复'),view=modal.contentEl,area=view.createDiv(),details=view.createDiv();
    let collection=null;
    action(view,'选择历史增量 ZIP',()=>pick('.zip',async file=>{
      const items=await BatchRuntime.progress(context.plugin,'正在核验历史增量',()=>context.history(file));
      const paths=new Map();
      for (const row of items) (paths.get(row.path) || paths.set(row.path,[]).get(row.path)).push(row);
      area.empty();details.empty();
      collection={paths,list:BatchRuntime.list(area,[...paths].map(([path,rows])=>({path,
        mtime:Math.max(...rows.map(row=>row.mtime)),detail:`历史版本 ${rows.length} 个`})),{selected:false})};
    }));
    action(view,'查看所选笔记的历史版本',async()=>{
      const selected=collection?.list.selected() || [];
      if (selected.length!==1) throw Error('请选择一个要查看的笔记。');
      const rows=collection.paths.get(selected[0].path).sort((a,b)=>b.mtime-a.mtime);
      details.empty();
      const field=details.createEl('select');field.setAttribute('aria-label','选择历史版本');
      for (const [i,row] of rows.entries()) field.createEl('option',{value:String(i),text:`${new Date(row.mtime).toLocaleString()} · ${row.versionId}`});
      action(details,'预览恢复',async()=>{
        const plan=await BatchRuntime.progress(context.plugin,'正在核对历史和当前正文',()=>context.prepareRecovery(rows[Number(field.value)]));
        recoveryPreview(context,plan);
      });
    });
    action(view,'关闭',()=>modal.close());modal.open();return modal;
  }
  function open(plugin) {
    const context=new Context(plugin), modal=dialog(plugin,'Vault Relay 控制台 · 9.18.0'),view=modal.contentEl;
    const info=context.review.download.saved;
    const heading=view.createEl('p',{text:info.groupId?`${info.groupName || info.groupId} · ${Object.keys(info.peers || {}).length} 个已登记对端`:'实验群组未绑定'});
    const transfers=view.createDiv();transfers.classList?.add('vr918-actions');
    action(transfers,'生成普通增量 ZIP',async()=>{
      heading.textContent=await BatchRuntime.progress(plugin,'正在生成增量 ZIP',()=>context.review.download.exportFixture());
    });
    action(transfers,'打开百度网盘',()=>window.open('https://pan.baidu.com/disk/main','_blank','noopener,noreferrer'));
    action(transfers,'下载扫描与群组资料',()=>DownloadExperiment.open(plugin));
    action(transfers,'审核与确认导入',()=>ReviewExperiment.open(plugin));
    const advanced=view.createEl('details');advanced.createEl('summary',{text:'高级操作'});
    action(advanced,'历史版本',()=>historyPanel(context));
    action(advanced,'知识库比对',()=>comparePanel(context));
    action(advanced,'跨知识库复制',()=>copyPanel(context));
    if (plugin.vr918Zoom) action(view,plugin.data.v918PageZoom?'关闭笔记缩放':'启用笔记缩放',async()=>{
      const next=!plugin.data.v918PageZoom;
      const data={...plugin.data,v918PageZoom:next};
      await plugin.saveData(data);plugin.data=data;
      plugin.vr918Zoom.setEnabled(next);
      modal.close();open(plugin);
    });
    action(view,'关闭',()=>modal.close());modal.open();return modal;
  }
  return {Context,open,copyPanel,comparePanel,historyPanel};
})();

const PassedReviewPlugin = module.exports;
module.exports = class AdvancedReviewPlugin extends PassedReviewPlugin {
  async onload() {
    await super.onload();
    if (!require('obsidian').Platform.isDesktopApp && typeof document!=='undefined' && document.body?.classList) {
      this.vr918Zoom=VR73Zoom.install(this);
      this.vr918Zoom?.setEnabled(!!(this.data.v918PageZoom ?? this.data.v606Options?.pageZoom));
    }
    this.addCommand({id:'open-vault-relay-console',name:'打开 Vault Relay 控制台',callback:()=>AdvancedRuntime.open(this)});
    this.addRibbonIcon?.('refresh-cw','Vault Relay 控制台',()=>AdvancedRuntime.open(this));
  }
};
