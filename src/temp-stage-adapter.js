// 9.13.0 diagnostic API-write assembly. Original fragments and ownership guard: original-temp-stage.js.
const TempStageRuntime=(()=>{
  const OBS=require('obsidian'),ROOT='VaultRelay-Transfer/review-9.11.0';
  function desktop(){if(!OBS.Platform.isDesktopApp)throw Error('本轮临时落盘阶段对照请在电脑测试库运行；手机和平板沿用此前命令。');}
  class Context{
    constructor(plugin){this.plugin=plugin;this.app=plugin.app;}
    activate(){desktop();return this.disk ||= loadOriginalTempStage();}
    destination(relative){
      const d=this.activate(),vault=this.app.vault;
      if(!/^VaultRelay-Transfer\/review-9\.11\.0\/checked\/[a-f0-9]{64}\.md$/.test(relative))throw Error('实验候选路径无效');
      OriginalBatch.assertContent(vault,relative);OriginalOverlap.physical(this.plugin,relative);
      const base=d.fs.realpathSync(vault.adapter.getBasePath?.()||vault.adapter.basePath),target=d.path.resolve(base,...relative.split('/'));
      if(!target.startsWith(base+d.path.sep))throw Error('实验路径超出知识库');
      return target;
    }
    async run(){
      desktop();
      const vault=this.app.vault,file=vault.getAbstractFileByPath(NOTE);
      if(!file||file.children)throw Error('请先在当前库根目录创建「'+NOTE+'」。');
      const bytes=new Uint8Array(await vault.readBinary(file));
      if(bytes.byteLength>MAX_NOTE)throw Error('实验笔记超过 2 MiB');
      const d=this.activate(),digest=d.sha(bytes),relative=ROOT+'/checked/'+digest+'.md',target=this.destination(relative);
      const checkedTemp=temp=>{
        const suffix=temp.slice(target.length);
        if(!/^\.partial-[a-f0-9]{32}$/.test(suffix))throw Error('临时路径无效');
        const tempRelative=relative+suffix;
        OriginalBatch.assertContent(vault,tempRelative);OriginalOverlap.physical(this.plugin,tempRelative);
        return tempRelative;
      };
      if(typeof vault.adapter.writeBinary!=='function')throw Error('当前知识库没有二进制写入接口');
      const observed=await d.stageTemporary(target,bytes,async(temp,raw)=>{
        const tempRelative=checkedTemp(temp),b=new Uint8Array(raw);
        await vault.adapter.writeBinary(tempRelative,b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
      },temp=>{
        const tempRelative=checkedTemp(temp);
        const actual=d.fs.readFileSync(temp);
        if(d.sha(actual)!==digest)throw Error('临时正文回读校验失败');
        return {temporary:tempRelative,bytes:actual.byteLength};
      },checkedTemp);
      return {sha256:digest,temporary:observed.temporary,bytes:observed.bytes,rows:[{path:NOTE,name:NOTE,mtime:file.stat?.mtime||0,
        detail:'Obsidian 接口写入、正文回读校验和清理完成；字节数：'+observed.bytes+'；输入正文 SHA-256：'+digest+'；临时位置：'+observed.temporary+'；未提交正式副本。'}]};
    }
  }
  function button(parent,label,run){const b=parent.createEl('button',{text:label});b.type='button';b.addEventListener('click',()=>void Promise.resolve().then(run).catch(e=>new OBS.Notice(e.message,7000)));return b;}
  async function open(plugin){
    const m=new OBS.Modal(plugin.app),c=m.contentEl;
    Object.assign(m.modalEl.style,{width:'min(94vw, 1000px)',maxHeight:'90vh'});
    Object.assign(c.style,{overflowY:'auto',maxHeight:'82vh'});
    c.createEl('h3',{text:'9.13.0 · Windows 文件接口写入测试'});
    if(!OBS.Platform.isDesktopApp){c.createEl('p',{text:'本轮新增命令请在电脑运行。手机和平板保留此前六个命令。'});button(c,'关闭',()=>m.close());m.open();return m;}
    c.createEl('p',{text:'在库根目录创建「Vault Relay MD 实验.md」。本页独占创建临时文件，通过 Obsidian 文件接口写入原始正文，等待写入完成、回读校验后清理。'});
    c.createEl('p',{text:'临时文件位于 '+ROOT+'，执行后会清理；可能留下空目录。本轮不执行最终文件重命名。原六个命令及其 ZIP 功能保持。'});
    const status=c.createEl('p',{text:'等待明确执行。'}),result=c.createDiv(),context=new Context(plugin);let busy=false;
    button(c,'执行接口写入并清理',async()=>{
      if(busy)return;busy=true;
      try{const checked=await BatchRuntime.progress(plugin,'正在通过文件接口写入、校验并清理',()=>context.run());
        result.empty();BatchRuntime.list(result,checked.rows);status.textContent='接口写入完成，正文校验通过，临时文件已清理。';
      }finally{busy=false;}
    });
    button(c,'关闭',()=>m.close());m.open();return m;
  }
  return {Context,open};
})();
const PassedReadOnlyHelperPlugin=module.exports;
module.exports=class VaultRelayTempStageDiagnostic extends PassedReadOnlyHelperPlugin{
  async onload(){
    await super.onload();
    this.addCommand({id:'open-temp-stage-diagnostic',name:'拆分排查：Windows 临时落盘阶段测试',callback:()=>void TempStageRuntime.open(this).catch(e=>new (require('obsidian').Notice)(e.message,7000))});
  }
};
