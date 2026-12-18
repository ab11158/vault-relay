'use strict';
const assert = require('node:assert/strict');
const {load, host, A} = require('./test-flow.cjs');
const plain = v => JSON.parse(JSON.stringify(v));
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
    const owned='attachments/'+owner;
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
    const controller=new AbortController();
    await h.write(owned+'/等待.pdf','wait');
    const inProgress=noteSearch.search(app,vault.getAbstractFileByPath(owner),'不存在',{signal:controller.signal});
    for(let i=0;i<80&&!pending;i++)await new Promise(resolve=>setTimeout(resolve,5));
    assert(pending,'test reached the running PDF load');
    controller.abort();
    await assert.rejects(inProgress,/取消/);
    assert.deepEqual(writes,[],'search never writes');
    console.log('PASS '+name+' search scope, draft text, attachment names and content, PDF pages, cancel and read-only behavior');
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
