'use strict';
const assert=require('node:assert/strict');
const {load,host,A}=require('./test-flow.cjs');
let lastMenu;
class Menu {
  constructor(){this.items=[];lastMenu=this;}
  addItem(cb){
    const item={setTitle(title){this.title=title;return this;},setIcon(){return this;},onClick(fn){this.click=fn;return this;}};
    cb(item);this.items.push(item);return this;
  }
  static forEvent(e){return e.menu;}
  showAtMouseEvent(){}
}
const note='课程/讲义.md',other='乙.md',photo='课程/.attachments/讲义.md/图.png',duplicate='.attachments/乙.md/图.png';
const selected='.attachments/乙.md/另一张 A.png',secret='.attachments/保密.md/私有.png',privateLink='.attachments/乙.md/隐私引用.png';
const wiki='![[attachments/图.png|120]]',markdown='![原说明](attachments/旧.png "标题")';
const text=['# 标题',wiki,wiki,markdown,'![['+photo+']]','[原链接](attachments/旧.png)','![](https://example.org/x.jpg)','\x60'+wiki+'\x60'].join('\n');
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
function cached(input){
  const embeds=[],links=[];
  let offset=0;
  input.split('\n').forEach((original,line)=>{
    if(original.startsWith('!')||original.startsWith('[')){
      const entry={original,position:{start:{offset,line,col:0},end:{offset:offset+original.length}}};
      (original.startsWith('!')?embeds:links).push(entry);
    }
    offset+=original.length+1;
  });
  return {embeds,links};
}
async function test(name,desktop,ios){
  const P=load(desktop,ios,{browser:!desktop,obsidian:{Menu}}),h=await host(P,A,'Image link QA');
  const p=h.p,{app}=p,{vault}=app,api=P.__testing.imageLinks;
  for(const path of [photo,selected,duplicate,secret,privateLink,'attachments/旧目录.png','课程/.attachments/讲义.md/文本.pdf','.attachments/.private/不可见.png'])await h.write(path,png);
  await h.write('保密.md','![['+privateLink+']]');await h.write(other,'另一篇');await h.write('总目录.md',wiki);
  await h.write(note,text);
  p.data.v70PrivateNotes={otherGroup:{notes:['保密.md'],attachments:[]}};
  const find=vault.getAbstractFileByPath,list=vault.getFiles;
  vault.getFiles=()=>list().filter(f=>!f.path.includes('.attachments/'));
  vault.getAbstractFileByPath=path=>path.includes('.attachments/')?null:find(path);
  const file=find(note);
  let writes=0,body=text;
  vault.process=async(file,cb)=>{
    const after=cb(await vault.read(file));writes++;
    await h.write(file.path,after);body=after;
  };
  app.metadataCache={resolvedLinks:{},getFirstLinkpathDest:()=>null,getFileCache:f=>cached(f.path===note?body:f.path===other?'另一篇':wiki)};
  const missing=await api.missing(p);
  assert.equal(missing.length,4);
  assert(missing.every(r=>r.note===note));
  const modal=P.__testing.attachmentConsolidation.open(p);
  await modal.opened;
  assert.match(modal.contentEl.textContent,/待核对的图片链接/);
  const first=modal.contentEl.querySelector('li');
  assert(first.textContent.includes(wiki));
  first.handlers.contextmenu({preventDefault(){}});
  assert.match(lastMenu.items[0].title,/重新指定图片/);
  const picker=lastMenu.items[0].click();
  await picker.opened;
  const button=(dlg,label)=>dlg.contentEl.querySelectorAll('button').find(b=>b.textContent===label);
  const change=async(el,value)=>{el.value=value;await el.handlers.change();};
  const select=async(dlg,path)=>{
    const [,dir,img]=dlg.contentEl.querySelectorAll('select');
    await change(dir,path.slice(0,path.lastIndexOf('/')));
    assert(img.children.some(opt=>opt.value===path));
    await change(img,path);
    assert(dlg.contentEl.querySelector('img'),dlg.contentEl.textContent);
    assert(button(dlg,'确认修改链接').disabled);
    dlg.contentEl.querySelector('img').handlers.load();
    assert(!button(dlg,'确认修改链接').disabled);
  };
  const [,folders,images]=picker.contentEl.querySelectorAll('select');
  assert.match(folders.textContent,/全部同名图片（2）/);
  assert(!folders.textContent.includes('保密'));
  assert(images.textContent.includes(duplicate)&&images.textContent.includes(photo));
  assert(button(picker,'确认修改链接').disabled);
  await select(picker,selected);
  assert(!images.textContent.includes('隐私引用'));
  button(picker,'保留原链接').click();
  assert.equal(writes,0);assert.equal(await vault.read(file),text);
  // Preserve native context actions and select the second occurrence explicitly.
  const menu=new Menu().addItem(item=>item.setTitle('复制链接'));
  const el={getAttribute:key=>key==='src'?'attachments/图.png':null};
  const event={target:{closest:()=>el},menu};
  const view={file,containerEl:{contains:()=>true}};
  api.contextMenu(p,event,view);api.contextMenu(p,event,view);
  assert.equal(menu.items.length,2);assert.equal(menu.items[0].title,'复制链接');
  const dialog=menu.items[1].click();await dialog.opened;
  const occurrence=dialog.contentEl.querySelector('select');
  assert.equal(occurrence.children.length,3);assert.equal(occurrence.value,'');
  assert(button(dialog,'确认修改链接').disabled);
  await change(occurrence,'1');await select(dialog,selected);
  assert.equal(writes,0);
  await button(dialog,'确认修改链接').click();
  const lines=text.split('\n');lines[2]='![['+selected+'|120]]';
  assert.equal(await vault.read(file),lines.join('\n'));assert.equal(writes,1);
  assert.equal(await h.adapter.read(other),'另一篇');assert.equal(await h.adapter.read('总目录.md'),wiki);
  assert.deepEqual(Buffer.from(await h.adapter.readBinary(selected)),png);
  const editorMenu=new Menu();
  h.workspaceEvents.get('editor-menu')(editorMenu,{getCursor:()=>({}),posToOffset:()=>body.indexOf(markdown)+2},{file});
  const editorDialog=editorMenu.items[0].click();await editorDialog.opened;
  await select(editorDialog,selected);
  await button(editorDialog,'确认修改链接').click();
  lines[3]='![原说明](../.attachments/%E4%B9%99.md/%E5%8F%A6%E4%B8%80%E5%BC%A0%20A.png "标题")';
  assert.equal(await vault.read(file),lines.join('\n'));
  assert.equal((await api.missing(p)).length,2);
  const before=body;
  for(const reason of ['permission','picture','note']){
    const stale=api.open(p,[(await api.missing(p))[0]]);await stale.opened;
    await select(stale,photo);
    if(reason==='permission')p.data.v70PrivateNotes.otherGroup.attachments.push(photo);
    if(reason==='picture')await h.write(photo,'changed');
    if(reason==='note')await h.write(note,before+'\n新增');
    await button(stale,'确认修改链接').click();
    assert.match(stale.contentEl.textContent,/受限|已变动/);
    assert.equal(writes,2);assert.equal(await vault.read(file),reason==='note'?before+'\n新增':before);
    p.data.v70PrivateNotes.otherGroup.attachments=[];
    await h.write(photo,png);stale.close();
  }
  assert.equal(api.references(app,find('总目录.md')).length,0);
  console.log('PASS '+name+' original context menu, missing/duplicate images, folder selection, cancel, single-link update and stale protections');
}
(async()=>{for(const row of [['Windows',true,false],['Android',false,false],['iPad',false,true]])await test(...row);})().catch(e=>{console.error(e);process.exitCode=1;});
