// 9.7.0 diagnostic assembly; the unchanged original excerpts are in original-disk.js.
const DiskRuntime=(()=>{
  const OBS=require('obsidian'),ROOT='VaultRelay-Transfer/review-9.7.0';
  function desktop(){if(!OBS.Platform.isDesktopApp)throw Error('本轮磁盘读写对照请在电脑测试库运行；手机和平板沿用此前命令。');}
  class Context{
    constructor(plugin){this.plugin=plugin;this.app=plugin.app;}
    activate(){desktop();return this.disk ||= loadOriginalDisk();}
    destination(relative){
      const d=this.activate(),vault=this.app.vault;
      if(!/^VaultRelay-Transfer\/review-9\.7\.0\/(?:source\/[a-f0-9]{64}\.zip|checked\/[a-f0-9]{64}\.md)$/.test(relative))throw Error('实验副本路径无效');
      OriginalBatch.assertContent(vault,relative);OriginalOverlap.physical(this.plugin,relative);
      const base=d.fs.realpathSync(vault.adapter.getBasePath?.()||vault.adapter.basePath);
      const target=d.path.resolve(base,...relative.split('/'));
      if(!target.startsWith(base+d.path.sep))throw Error('实验路径超出知识库');
      return target;
    }
    save(relative,bytes){
      const d=this.activate(),target=this.destination(relative);
      const created=d.atomicWrite(target,bytes);
      if(d.sha(d.fs.readFileSync(target))!==d.sha(bytes))throw Error('实验副本回读校验失败');
      return {path:relative,name:relative,mtime:d.fs.statSync(target).mtimeMs,
        detail:(created?'本次新建':'相同内容已存在，原样保留')+'；SHA-256：'+d.sha(bytes),created};
    }
    async run(){
      desktop();
      const vault=this.app.vault,file=vault.getAbstractFileByPath(TRANSFER);
      if(!file||file.children)throw Error('请先用基准导出命令生成「'+TRANSFER+'」。');
      const raw=new Uint8Array(await vault.readBinary(file));
      if(!raw.byteLength||raw.byteLength>MAX_ARCHIVE)throw Error('基准 ZIP 为空或超过大小限制');
      // Execute the already-passed envelope, signature, inventory, and content checks first.
      const approved=await readSignedArchive(raw);
      if(!approved.originalContent)throw Error('本轮请使用非空实验笔记；空笔记继续使用原有基准命令。');
      if(approved.path!==NOTE)throw Error('本轮只处理固定实验笔记');
      const accepted=OriginalEnvelope.acceptedManifest(raw,TEST_BASIC.groupId);
      const bytes=accepted.files.get(CONTENT);
      if(!bytes)throw Error('基准 ZIP 缺少正文内容包');
      const d=this.activate(),archiveHash=d.sha(bytes),source=ROOT+'/source/'+archiveHash+'.zip';
      this.destination(source);this.destination(ROOT+'/checked/'+approved.syncRecord.sha256+'.md');
      const sourceRow=this.save(source,bytes);
      const reader=new d.Reader(TEST_BASIC.groupId);
      const rec=await reader.readPack(this.destination(source),true);
      if(rec.sha256!==archiveHash)throw Error('实验内容包在读取前已变化');
      const e=rec.manifest.entries[0];
      if(rec.manifest.entries.length!==1||e.op!=='upsert'||e.path!==NOTE||e.sha256!==approved.syncRecord.sha256||rec.manifest.originDeviceId!==accepted.m.nativeSenderDeviceId)throw Error('本轮只测试基准签名包中的一篇实验笔记');
      OriginalBatch.assertContent(vault,e.path);
      const body=await rec.zip.file(e.payload).async('nodebuffer');
      if(body.length!==e.size||d.sha(body)!==e.sha256)throw Error('解压正文校验失败');
      const noteRow=this.save(ROOT+'/checked/'+e.sha256+'.md',body);
      return {rows:[sourceRow,noteRow],sourceHash:archiveHash,bodyHash:e.sha256};
    }
  }
  function button(parent,label,run){const b=parent.createEl('button',{text:label});b.type='button';b.addEventListener('click',()=>void Promise.resolve().then(run).catch(e=>new OBS.Notice(e.message,7000)));return b;}
  async function open(plugin){
    const m=new OBS.Modal(plugin.app),c=m.contentEl;
    Object.assign(m.modalEl.style,{width:'min(94vw, 1000px)',maxHeight:'90vh'});
    Object.assign(c.style,{overflowY:'auto',maxHeight:'82vh'});
    c.createEl('h3',{text:'9.7.0 · Windows 读包与新建文件对照'});
    if(!OBS.Platform.isDesktopApp){
      c.createEl('p',{text:'本轮新增命令请在电脑运行。手机和平板保留此前五个命令。'});
      button(c,'关闭',()=>m.close());m.open();return m;
    }
    c.createEl('p',{text:'先给「Vault Relay MD 实验.md」写入非空正文，再运行基准导出命令。点击下方按钮后读取该 ZIP、校验正文，并在实验目录保存内容包和正文副本。'});
    c.createEl('p',{text:'实验副本保存在 '+ROOT+'。本轮测试原版磁盘读包、临时文件和新建文件流程；正文替换及备份恢复留待后续对照。'});
    const status=c.createEl('p',{text:'等待明确执行。'}),result=c.createDiv(),context=new Context(plugin);let busy=false;
    button(c,'读取 ZIP 并保存实验副本',async()=>{
      if(busy)return;busy=true;
      try{
        const checked=await BatchRuntime.progress(plugin,'正在读包、校验并保存实验副本',()=>context.run());
        result.empty();BatchRuntime.list(result,checked.rows);
        status.textContent='已完成。新建 '+checked.rows.filter(r=>r.created).length+' 个实验文件；其他相同副本已保留。';
      }finally{busy=false;}
    });
    button(c,'关闭',()=>m.close());m.open();return m;
  }
  return {Context,open};
})();
const PassedSharedHelperPlugin=module.exports;
module.exports=class VaultRelayDiskDiagnostic extends PassedSharedHelperPlugin{
  async onload(){
    await super.onload();
    this.addCommand({id:'open-disk-diagnostic',name:'拆分排查：Windows 读包与新建文件',callback:()=>void DiskRuntime.open(this).catch(e=>new (require('obsidian').Notice)(e.message,7000))});
  }
};
