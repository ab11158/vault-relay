'use strict';
const assert=require('node:assert/strict');
const {Windows,Mobile,IOS,host,A}=require('./test-flow.cjs');
(async()=>{
 for(const [name,P] of [['Windows',Windows],['Android',Mobile],['iPad',IOS]]){
  const h=await host(P,A,'Attachment consolidation fixture'),p=h.p,{vault}=p.app;
  const note='甲/归档.md', other='乙/归档.md', foreign='甲/附件/笔记.md';
  const first='甲/附件/可整理.JPG', second='乙/附件/可整理.JPG', shared='甲/附件/共用.jpg';
  const collision='甲/附件/重名.jpg', folded='乙/附件/同名.JPG', folded2='甲/附件/同名.jpg';
  const protectedPath='甲/附件/受限.jpg', protectedPrior='乙/附件/其他群组受限.jpg', noLink='甲/附件/未引用.jpg';
  const wrongRoot='attachments/甲/归档.md/误放.jpg', nestedOwner='甲/小组/深处.md', nestedOld='甲/小组/attachments/深处.md/旧图.jpg';
  const rootNote='根笔记.md',rootOld='附件/根目录.jpg',rootSettled='.attachments/根笔记.md/已正确.jpg';
  for(const f of [wrongRoot,nestedOwner,nestedOld,rootNote,rootOld,rootSettled,note,other,foreign,first,second,shared,collision,folded,folded2,protectedPath,protectedPrior,noLink,
        '甲/.attachments/归档.md/重名.jpg','甲/.attachments/归档.md/已归位.jpg','VaultRelay-Transfer/附件/历史.jpg']){
   await h.write(f,'fixture');
  }
  const references=files=>Object.fromEntries(files.map(f=>[f,1]));
  p.app.metadataCache={resolvedLinks:{[note]:references([first,shared,collision,folded,folded2,wrongRoot]),[other]:references([second,shared,protectedPath,protectedPrior]),[rootNote]:references([rootOld,rootSettled]),[nestedOwner]:references([nestedOld])}};
  p.data.v70PrivateNotes={[JSON.stringify([p.data.groupId,p.engine?.state?.deviceId])]:{notes:[],attachments:[protectedPath]},otherGroup:{notes:[],retainedAttachments:[protectedPrior]}};
  const writes=[];
  for(const method of ['modify','modifyBinary','rename','delete','create','createBinary','createFolder','process']){
   vault[method]=()=>{writes.push(method);throw Error('read-only preview attempted a write');};
  }
  const api=P.__testing.attachmentConsolidation;
  const preview=api.plan(p), rows=new Map(preview.rows.map(row=>[row.source,row]));
  assert.equal(rows.get(first).target,'甲/.attachments/归档.md/可整理.JPG');
  assert.equal(rows.get(second).target,'乙/.attachments/归档.md/可整理.JPG');
  assert.match(rows.get(noLink).reason,/没有找到/);
  assert.match(rows.get(shared).reason,/共同引用/);
  assert.match(rows.get(foreign).reason,/正式笔记/);
  assert.match(rows.get(collision).reason,/已被占用/);
  assert.match(rows.get(folded).reason,/多个待整理文件/);assert.equal(rows.get(folded2).reason,rows.get(folded).reason);
  assert.match(rows.get(protectedPath).reason,/受限/);
  assert.match(rows.get(protectedPrior).reason,/受限/);
  assert.equal(rows.has('甲/.attachments/归档.md/已归位.jpg'),false);
  assert.equal(rows.has('VaultRelay-Transfer/附件/历史.jpg'),false);
  assert.equal(rows.get(wrongRoot).target,'甲/.attachments/归档.md/误放.jpg');
  assert.equal(rows.get(nestedOld).target,'甲/.attachments/小组/深处.md/旧图.jpg');
  assert.equal(rows.get(rootOld).target,'.attachments/根笔记.md/根目录.jpg');
  assert.equal(rows.has(rootSettled),false);
  assert.equal(preview.ready,5);
  const modal=api.open(p);
  assert.match(modal.contentEl.textContent,/不覆盖同名文件，不改总目录/);
  assert.match(modal.contentEl.textContent,/可归并 5 项/);
  assert.deepEqual(writes,[]);
  for(const f of [note,other,first,second,collision,folded,folded2])assert.equal(await h.adapter.read(f),'fixture');
  let updateLinks=false;
  vault.getConfig=key=>key==='alwaysUpdateLinks'&&updateLinks;
  const getFile=vault.getAbstractFileByPath, stable=new Map();
  vault.getAbstractFileByPath=path=>{const file=getFile(path);if(!file)return null;if(!stable.has(path))stable.set(path,file);return stable.get(path);};
  const originalCreateFolder=vault.adapter.mkdir;
  vault.createFolder=async folder=>originalCreateFolder(folder);
  p.app.fileManager={async renameFile(source,target){
   writes.push('renameFile:'+source.path);
   const old=source.path;
   await h.adapter.rename(old,target);source.path=target;stable.delete(old);stable.set(target,source);
   for(const [owner,links] of Object.entries(p.app.metadataCache.resolvedLinks)){
    if(!links[old])continue;
    const text=await h.adapter.read(owner);
    await h.adapter.write(owner,text.replaceAll(old,target));
    links[target]=links[old];delete links[old];
   }
  }};
  await assert.rejects(api.apply(p,preview),/自动更新内部链接/);
  assert.deepEqual(writes,[]);
  updateLinks=true;
  await h.write(note,'# 笔记\n![['+first+'|120]]\n![保留字]('+shared+')\n![['+wrongRoot+']]');
  await h.write(other,'![[ '+second+' ]]');
  await h.write(rootNote,'![['+rootOld+']]');
  await h.write(nestedOwner,'![['+nestedOld+']]');
  const current=api.plan(p);
  // Skip stale items without acting on the changed source.
  p.app.metadataCache.resolvedLinks[note][second]=1;
  const stale=await api.apply(p,{rows:[rows.get(second)]});
  assert.match(stale.issue.message,/清单中的文件或引用已变动/);
  delete p.app.metadataCache.resolvedLinks[note][second];
  assert.deepEqual(writes,[]);
  const oldA=await h.adapter.readBinary(first),oldB=await h.adapter.readBinary(second);
  const result=await api.apply(p,current);
  assert.equal(result.issue,null);assert.equal(result.moved.length,5);
  const destinationA=rows.get(first).target,destinationB=rows.get(second).target;
  assert.equal(await h.adapter.exists(first),false);assert.equal(await h.adapter.exists(second),false);
  assert.deepEqual(await h.adapter.readBinary(destinationA),oldA);assert.deepEqual(await h.adapter.readBinary(destinationB),oldB);
  assert.equal(await h.adapter.read(note),'# 笔记\n![['+destinationA+'|120]]\n![保留字]('+shared+')\n![['+rows.get(wrongRoot).target+']]');
  assert.equal(await h.adapter.read(other),'![[ '+destinationB+' ]]');
  for(const source of [wrongRoot,nestedOld,rootOld]){
    assert.equal(await h.adapter.exists(source),false);
    assert.equal(await h.adapter.read(rows.get(source).target),'fixture');
  }
  assert.equal(await h.adapter.read(rootSettled),'fixture');
  for(const f of [shared,collision,folded,folded2,protectedPath,protectedPrior,noLink])assert.equal(await h.adapter.read(f),'fixture');
  assert.equal(writes.length,5,'moves only through the link-aware file manager');
  // A stale item and a failing link must not stop the later move, even without hidden TFiles.
  const one='甲/附件/A-failure.jpg',two='甲/附件/Z-next.jpg',changed='甲/附件/B-changed.jpg';
  await h.write(one,'first fixture');await h.write(two,'second fixture');
  await h.write(changed,'changed');
  await h.write(note,'![['+one+']]\n![['+two+']]\n![['+changed+']]');
  p.app.metadataCache.resolvedLinks[note][changed]=1;
  p.app.metadataCache.resolvedLinks[note][one]=1;p.app.metadataCache.resolvedLinks[note][two]=1;
  const failing=api.plan(p);
  p.app.metadataCache.resolvedLinks[other][changed]=1;
  const find=vault.getAbstractFileByPath;
  vault.getAbstractFileByPath=path=>path.includes('.attachments/')?null:find(path);
  p.app.fileManager.renameFile=async(source,target)=>{
    const old=source.path;await h.adapter.rename(old,target);source.path=target;stable.delete(old);stable.set(target,source);
    if(old===two)await h.write(note,(await h.adapter.read(note)).replace(two,target));
  };
  const stop=await api.apply(p,failing);
  assert.match(stop.issue.message,/未能确认链接更新/);assert.equal(stop.issue.source,one);
  assert.equal(stop.issues.length,2);assert.equal(stop.issues[1].source,changed);
  assert.equal(await h.adapter.read(changed),'changed');assert.equal(stop.issue.owner,note);
  assert.equal(await h.adapter.read(stop.issue.target),'first fixture');
  assert.equal(stop.moved.length,1);assert.equal(stop.moved[0].source,two);
  assert.equal(await h.adapter.read(stop.moved[0].target),'second fixture');
  console.log('PASS '+name+' verified native move, collision/private protection, stale ownership and failed-link continuation');
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
