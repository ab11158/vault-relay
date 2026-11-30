// 9.6.0 experiment wiring. The two original algorithms are in original-overlap.js.
// This explicit entry reads paths and compares user-provided text; it never writes vault files.
const OverlapRuntime=(()=>{
  const OBS=require('obsidian'),O=OriginalOverlap;
  function pathCheck(plugin){
    const relative='Vault Relay MD 实验.md';
    O.physical(plugin,relative);
    return OBS.Platform.isDesktopApp?'当前库实验笔记的真实路径检查通过':'移动端按原版规则跳过 Node 真实路径检查';
  }
  function compare(before,after){return O.vrLineDiff(String(before),String(after));}
  function renderChanges(parent,changes){
    parent.empty();
    for(const line of changes){
      const row=parent.createEl('div');row.style.whiteSpace='pre-wrap';
      row.createEl('span',{text:line.type==='add'?'+ ':line.type==='remove'?'− ':'  '});
      const text=row.createEl(line.type==='remove'?'del':'span',{text:line.text});
      if(line.type!=='equal')text.style.color='var(--text-error)';
    }
  }
  function action(parent,text,run){
    const b=parent.createEl('button',{text});b.type='button';
    b.addEventListener('click',()=>void Promise.resolve().then(run).catch(e=>new OBS.Notice(e.message,7000)));
    return b;
  }
  async function open(plugin){
    const m=new OBS.Modal(plugin.app),c=m.contentEl;
    Object.assign(m.modalEl.style,{width:'min(94vw, 1000px)',maxHeight:'90vh'});
    Object.assign(c.style,{overflowY:'auto',maxHeight:'82vh'});
    c.createEl('h3',{text:'9.6.0 · 第①共同代码测试'});
    c.createEl('p',{text:'本页测试真实路径保护与正文差异比较，不写入笔记或设置。其余四个排查命令沿用 9.5.0。'});
    const status=c.createEl('p',{text:'点击下方按钮检查当前库路径。'});
    action(c,'检查当前库路径',()=>{status.textContent=pathCheck(plugin);});
    c.createEl('p',{text:'在左右两栏填写测试正文，再比较。'});
    const grid=c.createDiv();Object.assign(grid.style,{display:'grid',gridTemplateColumns:'repeat(2, minmax(0, 1fr))',gap:'12px'});
    const before=grid.createEl('textarea'),after=grid.createEl('textarea');
    before.setAttribute('aria-label','原文');after.setAttribute('aria-label','新文');
    for(const field of [before,after])Object.assign(field.style,{width:'100%',minHeight:'120px',boxSizing:'border-box'});
    before.value='第一行\n旧内容';after.value='第一行\n新内容';
    const details=c.createEl('details');details.style.marginLeft='20px';details.createEl('summary',{text:'展开差异结果'});const result=details.createDiv();
    action(c,'比较正文',()=>{renderChanges(result,compare(before.value,after.value));details.open=true;status.textContent='已完成正文比较；原文和新文均未写入知识库。';});
    action(c,'关闭',()=>m.close());m.open();return m;
  }
  return {pathCheck,compare,renderChanges,open};
})();
const PassedModuleTwoPlugin=module.exports;
module.exports=class VaultRelaySharedHelperDiagnostic extends PassedModuleTwoPlugin{
  async onload(){
    await super.onload();
    this.addCommand({id:'open-overlap-diagnostic',name:'拆分排查：第①共同代码测试',callback:()=>void OverlapRuntime.open(this).catch(e=>new (require('obsidian').Notice)(e.message,7000))});
  }
};
