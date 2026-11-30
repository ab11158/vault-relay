// 9.8.0 diagnostic assembly. Original temporary-write code lives in original-write.js.
const WriteRuntime=(()=>{
  const OBS=require('obsidian'),ROOT='VaultRelay-Transfer/review-9.8.0';
  function desktop(){if(!OBS.Platform.isDesktopApp)throw Error('本轮临时写入对照请在电脑测试库运行；手机和平板沿用此前命令。');}
  class Context{
    constructor(plugin){this.plugin=plugin;this.app=plugin.app;}
    activate(){desktop();return this.disk ||= loadOriginalWrite();}
    destination(relative){
      const d=this.activate(),vault=this.app.vault;
      if(!/^VaultRelay-Transfer\/review-9\.8\.0\/checked\/[a-f0-9]{64}\.md$/.test(relative))throw Error('实验副本路径无效');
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
      const created=d.atomicWrite(target,bytes);
      if(d.sha(d.fs.readFileSync(target))!==digest)throw Error('实验副本回读校验失败');
      return {rows:[{path:relative,name:relative,mtime:d.fs.statSync(target).mtimeMs,created,
        detail:(created?'本次新建':'相同内容已存在，原样保留')+'；SHA-256：'+digest}],sha256:digest};
    }
  }
  function button(parent,label,run){const b=parent.createEl('button',{text:label});b.type='button';b.addEventListener('click',()=>void Promise.resolve().then(run).catch(e=>new OBS.Notice(e.message,7000)));return b;}
  async function open(plugin){
    const m=new OBS.Modal(plugin.app),c=m.contentEl;
    Object.assign(m.modalEl.style,{width:'min(94vw, 1000px)',maxHeight:'90vh'});
    Object.assign(c.style,{overflowY:'auto',maxHeight:'82vh'});
    c.createEl('h3',{text:'9.8.0 · Windows 临时写入单独测试'});
    if(!OBS.Platform.isDesktopApp){c.createEl('p',{text:'本轮新增命令请在电脑运行。手机和平板保留此前五个命令。'});button(c,'关闭',()=>m.close());m.open();return m;}
    c.createEl('p',{text:'在库根目录创建「Vault Relay MD 实验.md」。本页读取该笔记当前字节，用原版临时写入函数保存实验副本；无需先生成 ZIP。'});
    c.createEl('p',{text:'实验副本保存在 '+ROOT+'。本轮单独测试临时写入、校验与重命名；原五个命令保持。'});
    const status=c.createEl('p',{text:'等待明确执行。'}),result=c.createDiv(),context=new Context(plugin);let busy=false;
    button(c,'保存实验笔记副本',async()=>{
      if(busy)return;busy=true;
      try{const checked=await BatchRuntime.progress(plugin,'正在保存并校验实验笔记副本',()=>context.run());
        result.empty();BatchRuntime.list(result,checked.rows);status.textContent=checked.rows[0].created?'已新建实验副本。':'相同内容已存在，已保留原副本。';
      }finally{busy=false;}
    });
    button(c,'关闭',()=>m.close());m.open();return m;
  }
  return {Context,open};
})();
const PassedSharedHelperPlugin=module.exports;
module.exports=class VaultRelayWriteDiagnostic extends PassedSharedHelperPlugin{
  async onload(){
    await super.onload();
    this.addCommand({id:'open-write-diagnostic',name:'拆分排查：Windows 临时写入单独测试',callback:()=>void WriteRuntime.open(this).catch(e=>new (require('obsidian').Notice)(e.message,7000))});
  }
};
