// 9.9.0 diagnostic assembly. Original sha/uid/exists live in original-helpers.js.
const HelpersRuntime=(()=>{
  const OBS=require('obsidian'),ROOT='VaultRelay-Transfer/review-9.9.0';
  function desktop(){if(!OBS.Platform.isDesktopApp)throw Error('本轮只读辅助对照请在电脑测试库运行；手机和平板沿用此前命令。');}
  class Context{
    constructor(plugin){this.plugin=plugin;this.app=plugin.app;}
    activate(){desktop();return this.disk ||= loadOriginalHelpers();}
    candidate(relative){
      const d=this.activate(),vault=this.app.vault;
      if(!/^VaultRelay-Transfer\/review-9\.9\.0\/checked\/[a-f0-9]{64}\.md$/.test(relative))throw Error('实验候选路径无效');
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
      const d=this.activate(),digest=d.sha(bytes),sampleId=d.uid(),relative=ROOT+'/checked/'+digest+'.md',target=this.candidate(relative),copyExists=d.exists(target);
      return {sha256:digest,sampleId,copyExists,candidate:relative,rows:[{path:NOTE,name:NOTE,mtime:file.stat?.mtime||0,
        detail:'正文 SHA-256：'+digest+'；随机标识：'+sampleId+'；候选副本'+(copyExists?'已存在':'不存在')+'（仅检查）：'+relative}]};
    }
  }
  function button(parent,label,run){const b=parent.createEl('button',{text:label});b.type='button';b.addEventListener('click',()=>void Promise.resolve().then(run).catch(e=>new OBS.Notice(e.message,7000)));return b;}
  async function open(plugin){
    const m=new OBS.Modal(plugin.app),c=m.contentEl;
    Object.assign(m.modalEl.style,{width:'min(94vw, 1000px)',maxHeight:'90vh'});
    Object.assign(c.style,{overflowY:'auto',maxHeight:'82vh'});
    c.createEl('h3',{text:'9.9.0 · Windows 只读辅助函数单独测试'});
    if(!OBS.Platform.isDesktopApp){c.createEl('p',{text:'本轮新增命令请在电脑运行。手机和平板保留此前五个命令。'});button(c,'关闭',()=>m.close());m.open();return m;}
    c.createEl('p',{text:'在库根目录创建「Vault Relay MD 实验.md」。本页读取当前原始正文，计算校验值、生成随机标识，并检查固定候选路径是否存在。'});
    c.createEl('p',{text:'本页仅显示结果，不创建副本或临时文件。原五个命令及其 ZIP 功能保持。'});
    const status=c.createEl('p',{text:'等待明确执行。'}),result=c.createDiv(),context=new Context(plugin);let busy=false;
    button(c,'运行只读检查',async()=>{
      if(busy)return;busy=true;
      try{const checked=await BatchRuntime.progress(plugin,'正在计算校验值并检查文件',()=>context.run());
        result.empty();BatchRuntime.list(result,checked.rows);status.textContent='只读检查完成，未保存文件或设置。';
      }finally{busy=false;}
    });
    button(c,'关闭',()=>m.close());m.open();return m;
  }
  return {Context,open};
})();
const PassedSharedHelperPlugin=module.exports;
module.exports=class VaultRelayReadOnlyHelperDiagnostic extends PassedSharedHelperPlugin{
  async onload(){
    await super.onload();
    this.addCommand({id:'open-readonly-helpers-diagnostic',name:'拆分排查：Windows 只读辅助函数单独测试',callback:()=>void HelpersRuntime.open(this).catch(e=>new (require('obsidian').Notice)(e.message,7000))});
  }
};
