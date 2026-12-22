'use strict';
const assert = require('node:assert/strict');
const {load, host, A} = require('./test-flow.cjs');
const plain = v => JSON.parse(JSON.stringify(v));
async function verifyToolbar(h,noteMix,owner,catalog) {
  const {p,workspaceEvents}=h,{app}=p,{vault,workspace}=app;
  const actions=[],dispose=[],registered=[];
  const view={file:vault.getAbstractFileByPath(owner),getViewType:()=> 'markdown',
    getMode:()=> 'source',addAction(icon,title,callback){
      const item={icon,title,callback,remove(){actions.splice(actions.indexOf(item),1);}};
      actions.push(item);return item;
    }};
  const leaf={view};
  let recent=leaf, activeFile=view.file;
  workspace.getMostRecentLeaf=()=>recent;workspace.getActiveFile=()=>activeFile;
  workspace.iterateAllLeaves=visit=>visit(leaf);
  p.register=callback=>dispose.push(callback);p.addCommand=command=>registered.push(command);
  const verifyScope=async(fire,label)=>{
    const at=app.openedModals.length;
    fire();
    for(let i=0;i<50&&app.openedModals.length===at;i++)await new Promise(resolve=>setTimeout(resolve,2));
    const modal=app.openedModals[at];assert(modal,'search button opens its modal');
    assert.match(modal.contentEl.textContent,label);return modal;
  };
  const expected=['paperclip','list-tree','search','settings'];
  for(let cycle=0;cycle<2;cycle++){
    noteMix.installNoteActions(p);
    workspaceEvents.get('active-leaf-change')(leaf);
    workspaceEvents.get('file-open')();
    const command=registered.at(-1);
    assert.equal(command.id,'search-notes-and-attachments');assert.equal(command.icon,'search');
    assert.equal(typeof command.checkCallback,'undefined','the palette does not filter out the search command');
    assert.deepEqual(actions.map(item=>item.icon),expected,'one top search action in the former zoom slot');
    const fire=()=>actions.find(a=>a.icon==='search').callback();
    await verifyScope(fire,/范围：检索样本/);
    view.file=activeFile=vault.getAbstractFileByPath(catalog);
    view.getMode=()=> 'preview';
    workspaceEvents.get('file-open')();
    assert.deepEqual(actions.map(item=>item.icon),expected,'no duplicate across reading and editing');
    const modal=await verifyScope(fire,/范围：当前知识库的所有笔记/);
    // On mobile the palette may be most recent while a Markdown file remains active.
    recent={view:{getViewType:()=> 'command-palette'}};
    await verifyScope(()=>command.callback(),/范围：当前知识库的所有笔记/);
    activeFile=null;
    const at=app.openedModals.length;command.callback();await new Promise(resolve=>setTimeout(resolve,5));
    assert.equal(app.openedModals.length,at,'the unavailable context does not search a different note');
    recent=leaf;view.file=activeFile=vault.getAbstractFileByPath(owner);view.getMode=()=> 'source';
    dispose.splice(0).forEach(fn=>fn());
    assert.equal(actions.length,0);assert.equal(modal.closed,true);
    command.callback();assert.equal(app.openedModals.length,at,'unloaded command callbacks no longer act');
  }
}
(async()=>{
  for(const [name, desktop, ios] of [['Windows',true,false],['Android',false,false],['iPad',false,true]]){
    let pagesRead=0, tasksDestroyed=0, config, payload, pending;
    const loadPdfJs=async()=>({getDocument(options){
      config=options;payload=new TextDecoder().decode(options.data);
      const task={destroy:async()=>{tasksDestroyed++;}};
      task.promise=payload==='wait' ? new Promise((_,reject)=>{pending=reject;task.destroy=async()=>{tasksDestroyed++;reject(Error('PDF canceled'));};}) : Promise.resolve({
        numPages:2,
        async getPage(number){pagesRead++;return {getTextContent:async()=>({items:number===2&&payload==='PDF bytes'
          ? [{str:'检索'}, {str:'样本',hasEOL:true},{str:'embedded PDF'}] : []})};},
      });
      return task;
    }});
    const P=load(desktop,ios,{browser:!desktop,obsidian:{loadPdfJs}});
    const h=await host(P,A,'Search fixture'),{noteSearch, noteMix}=P.__testing;
    const app=h.p.app,vault=app.vault,owner='甲/检索样本.md',other='乙/另一篇.md';
    const owned='甲/attachments/检索样本.md';
    await h.write(owner,'---\nsecret: excluded-frontmatter\n---\n# 标题：检索样本\n正文有检索样本。\n另有普通笔记链接。\n');
    await h.write(other,'# 别处\n这也是检索样本\n');
    await h.write('甲/总目录.md',noteMix.catalogText([],'甲','')+'\n检索样本 copied junk\n');
    await h.write('乙/总目录.md','普通同名笔记：检索样本');
    await h.write('VaultRelay-Transfer/history/hidden.md','检索样本 transfer');
    await h.write('.obsidian/private.md','检索样本 config');
    await h.write(owned+'/图片-检索样本.png','binary PNG');
    await h.write(owned+'/录音-检索样本.m4a','not transcribed');
    await h.write(owned+'/文本.txt','txt 检索样本');
    await h.write(owned+'/片段.md','markdown 检索样本');
    await h.write(owned+'/空扫描.pdf','scan only');
    await h.write('旧位置/资料.pdf','PDF bytes');
    await h.write('同目录无关联.m4a','检索样本');
    await h.write('attachments/别人的笔记.md/检索样本.txt','unowned attachment');
    await h.write('attachments/'+owner+'/旧附件.txt','old layout backlink-free marker');
    vault.getFiles=()=>h.files();
    vault.getMarkdownFiles=()=>h.files().filter(f=>f.extension==='md');
    const writes=[];
    vault.process=()=>{writes.push('process');throw Error('read only');};
    vault.modify=()=>{writes.push('modify');throw Error('read only');};
    vault.readBinary=async f=>h.adapter.readBinary(f.path);
    app.metadataCache={resolvedLinks:{[owner]:{'旧位置/资料.pdf':1,[other]:1,'.obsidian/private.md':1}}};
    const matches=await noteSearch.search(app,null,'检索样本');
    const paths=plain(matches.groups.map(g=>g.file.path)).sort();
    assert.deepEqual(paths,[owner,other,'乙/总目录.md'].sort(),'global scope excludes managed indexes, plugin folders and unattached files');
    const local=await noteSearch.search(app,vault.getAbstractFileByPath(owner),'检索样本');
    assert.deepEqual(plain(local.groups.map(g=>g.file.path)),[owner],'single-note scope does not follow ordinary note links');
    const hits=local.groups[0].hits;
    assert(hits.some(x=>x.kind==='笔记名称'));
    assert(hits.some(x=>x.kind==='标题'&&x.line===3));
    assert(hits.some(x=>x.kind==='正文'&&x.line===4));
    assert(hits.some(x=>x.kind==='附件名称'&&x.path.endsWith('.png')));
    assert(hits.some(x=>x.kind==='附件名称'&&x.path.endsWith('.m4a')));
    assert(hits.some(x=>x.kind==='附件正文'&&x.path.endsWith('文本.txt')));
    assert(hits.some(x=>x.kind==='附件正文'&&x.path.endsWith('片段.md')));
    assert(hits.some(x=>x.kind==='附件正文'&&x.path==='旧位置/资料.pdf'&&x.page===2));
    assert(!hits.some(x=>x.path?.endsWith('空扫描.pdf')),'scan pages produce no text without OCR');
    assert(!hits.some(x=>x.path===other));
    assert((await noteSearch.search(app,vault.getAbstractFileByPath(owner),'backlink-free marker')).groups[0].hits.some(x=>x.path.endsWith('旧附件.txt')));
    assert.equal(config.isEvalSupported,false);
    assert(pagesRead>=4&&tasksDestroyed>=2);
    assert.equal((await noteSearch.search(app,vault.getAbstractFileByPath(owner),'excluded-frontmatter')).groups.length,0);
    assert.equal((await noteSearch.search(app,vault.getAbstractFileByPath(owner),'not transcribed')).groups.length,0);
    assert.equal((await noteSearch.search(app,vault.getAbstractFileByPath(owner),'尚未保存',{activeText:()=> '# 尚未保存\n'})).groups[0].hits[0].kind,'标题');
    const opened=[];
    app.workspace.getLeaf=()=>({openFile:async (file,state)=>opened.push([file.path,state])});
    app.workspace.openLinkText=async (link,source,newTab)=>opened.push([link,source,newTab]);
    await noteSearch.openResult(app,hits.find(x=>x.kind==='正文'));
    await noteSearch.openResult(app,hits.find(x=>x.page),true);
    assert.deepEqual(plain(opened),[[owner,{eState:{line:4}}],['旧位置/资料.pdf#page=2','',true]]);
    await verifyToolbar(h,noteMix,owner,'甲/总目录.md');
    const controller=new AbortController();
    await h.write(owned+'/等待.pdf','wait');
    const inProgress=noteSearch.search(app,vault.getAbstractFileByPath(owner),'不存在',{signal:controller.signal});
    for(let i=0;i<80&&!pending;i++)await new Promise(resolve=>setTimeout(resolve,5));
    assert(pending,'test reached the running PDF load');
    controller.abort();
    await assert.rejects(inProgress,/取消/);
    assert.deepEqual(writes,[],'search never writes');
    console.log('PASS '+name+' search scope, draft text, attachment names and content, PDF pages, cancel, read-only behavior and toolbar activation');
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
