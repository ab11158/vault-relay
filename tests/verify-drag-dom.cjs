'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
let playwright;
for(const location of [process.env.VAULT_RELAY_PLAYWRIGHT,'playwright','C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1118-904-0_26.1118.904.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright'].filter(Boolean)){
 try{playwright=require(location);break;}catch(error){if(error.code!=='MODULE_NOT_FOUND')throw error;}
}
if(!playwright)throw Error('未找到 Playwright；请先 npm install，或设置 VAULT_RELAY_PLAYWRIGHT 为已安装模块路径');
const {chromium}=playwright;
const root = path.resolve(__dirname, '..');
const bundle = fs.readFileSync(path.join(root, 'main.js'), 'utf8');
const settingsRenderer=bundle.slice(bundle.indexOf('  function renderSettings(panel,parent,'),bundle.indexOf('  async function startup(p)',bundle.indexOf('  function renderSettings(panel,parent,')));
const source = bundle.split('// Note management shares the same Vault API implementation on desktop and mobile.')[1];
async function setup(page) {
  await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>:root{--background-modifier-border:#ccc;--text-muted:#666;--text-on-accent:white;--interactive-accent:#7051bd;--background-secondary:#f3f3f3}*{box-sizing:border-box}body{font:15px Arial;margin:0;padding:8px}button,input,select{font:inherit;padding:6px}button{cursor:pointer}.modal{margin:auto;max-width:1040px}.modal-content{padding:8px}textarea{font:inherit}</style>');
  await page.addStyleTag({content:fs.readFileSync(path.join(root,'styles.css'),'utf8')});
  await page.evaluate(() => {
    HTMLElement.prototype.createEl=function(tag,opts={}){const el=document.createElement(tag);if(opts.text!==undefined)el.textContent=opts.text;if(opts.cls)el.className=opts.cls;this.append(el);return el;};
    HTMLElement.prototype.addClass=function(cls){this.classList.add(cls);};
    HTMLElement.prototype.empty=function(){this.replaceChildren();};
    window.OBS={Notice:class{constructor(text){window.notice=text;}},parseYaml:s=>JSON.parse('{'+s.split('\n').filter(Boolean).join(',')+'}'),stringifyYaml:v=>Object.entries(v).map(([k,v])=>JSON.stringify(k)+': '+JSON.stringify(v)).join('\n'),Modal:class{constructor(app){this.app=app;this.modalEl=document.body.createEl('div',{cls:'modal'});this.contentEl=this.modalEl.createEl('div',{cls:'modal-content'});}open(){window.currentModal=this;this.opened=Promise.resolve(this.onOpen?.());}close(){this.closed=true;this.modalEl.remove();}}};
    window.VaultRelayV4=class{};VaultRelayV4.prototype.onload=async()=>{};window.Panel=class{};Panel.prototype.render=()=>{};window.module={exports:{__testing:{}}};
    window.assertVaultContentDestination=()=>{};window.isObsidianConfigPath=(_v,p)=>p.startsWith('.obsidian/');
    window.texts=new Map();window.openedLinks=[];
    const file=p=>texts.has(p)?{path:p,name:p.split('/').at(-1),basename:p.split('/').at(-1).slice(0,-3),extension:'md',stat:{mtime:100}}:p==='Folder'?{path:p,children:[]}:null;
    for(const [name,cat,order] of [['A','分类1',1],['B','分类1',2],['C','分类2',3],['D','',4]]) texts.set('Folder/'+name+'.md','---\n"分类": '+JSON.stringify(cat)+'\n"顺序": '+order+'\n---\n# '+name+'\nBody '+name+'\n');
    window.plugin={app:{vault:{getAbstractFileByPath:file,getMarkdownFiles:()=>[...texts.keys()].map(file),read:async f=>texts.get(f.path),create:async(p,t)=>{texts.set(p,t);return file(p);},process:async(f,fn)=>texts.set(f.path,fn(texts.get(f.path)))},workspace:{openLinkText:async p=>openedLinks.push(p),getLeaf:()=>({openFile:async()=>{}})}}};
  });
  await page.addScriptTag({content:source});
  await page.addScriptTag({content:'window.VR606=(()=>{const ele=(p,t,text,cls)=>p.createEl(t,{text,cls}),settings=p=>p.data.v606Options||{};'+settingsRenderer+';return {renderSettings}})()'});
  await page.evaluate(async()=>{await module.exports.__testing.noteMix.openData(plugin,'Folder').opened;});
}
const row = (page,id) => page.locator('[data-note-mix-id='+JSON.stringify(id)+']');
async function drag(page, fromId, toId, {title=false,where='before',touch=false,gap=false,hold=true,xOffset=100,deltaX,expectedLevel}={}) {
  const from=row(page,fromId).locator(title?'.vr-note-mix-title':'.vr-note-mix-drag');
  const target=row(page,toId);
  await target.scrollIntoViewIfNeeded();await from.scrollIntoViewIfNeeded();
  const a=await from.boundingBox(),b=await target.boundingBox();
  const start={x:a.x+a.width/2,y:a.y+a.height/2};
  const end={x:deltaX===undefined?b.x+Math.min(xOffset,b.width-2):start.x+deltaX,y:gap?b.y-3:b.y+(where==='before'?5:where==='after'?b.height-5:b.height/2)};
  const markerDepth=async()=>{
    if(expectedLevel===undefined)return;
    const left=await page.locator('.is-drop-target > .vr-note-mix-row-head').evaluate(el=>{
      const list=el.closest('.vr-note-mix-list');
      const line=getComputedStyle(el,'::after');
      return [el.getBoundingClientRect().left-list.querySelector('.vr-note-mix-row-head').getBoundingClientRect().left+parseFloat(line.insetInlineStart),parseFloat(getComputedStyle(list).getPropertyValue('--vr-heading-indent'))];
    });
    assert(Math.abs(left[0]-left[1]*(expectedLevel-1))<2,'insertion line starts at the intended heading indentation');
  };
  if(touch){
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[start]});
    if(hold)await new Promise(resolve=>setTimeout(resolve,480));
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[end]});
    const marked=await page.locator('.is-drop-target').count();
  if (marked) assert.equal(await page.locator('.is-drop-target > .vr-note-mix-row-head').evaluate(el=>getComputedStyle(el,'::after').height),'3px','visible insertion line');
    await markerDepth();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await cdp.detach();
    return marked;
  }
  await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(end.x,end.y,{steps:8});
  const marked=await page.locator('.is-drop-target').count();
  if (marked) assert.equal(await page.locator('.is-drop-target > .vr-note-mix-row-head').evaluate(el=>getComputedStyle(el,'::after').height),'3px','visible insertion line');await markerDepth();await page.mouse.up();return marked;
}
const noteState=page=>page.evaluate(()=>currentModal.rows.filter(r=>r.kind==='note').map(r=>[r.title,r.category,r.order]));
async function openCategoryDetails(page,title) {
 const toggle=page.getByRole('button',{name:title+'的详细内容与编辑',exact:true});
 if(await toggle.getAttribute('aria-expanded')!=='true') await toggle.click();
}
async function verifyEdgeScroll(page,touch){
 const extra = Array.from({length:34},(_,i)=>['Folder/长列表-'+i+'.md','---\n"分类": "分类2"\n"顺序": '+(i+10)+'\n---\n# 测试笔记\n']);
 await page.evaluate(async notes=>{
   const content=currentModal.contentEl;
   Object.assign(content.style,{height:'550px',overflowY:'auto'});
   for(const [path,text] of notes) texts.set(path,text);
   await currentModal.load();
 },extra);
 const content=page.locator('.modal-content');
 const getScroll=()=>content.evaluate(el=>el.scrollTop);
 const scrollBox=await content.boundingBox();
 const source=await row(page,'Folder/A.md').locator('.vr-note-mix-title').boundingBox();
 const from={x:source.x+source.width/2,y:source.y+source.height/2};
 const bottom={x:from.x,y:scrollBox.y+scrollBox.height-4};
 const top={x:from.x,y:scrollBox.y+4};
 const cdp=touch?await page.context().newCDPSession(page):null;
 const touchEvent=(type,point)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
 const move=point=>touch?touchEvent('touchMove',point):page.mouse.move(point.x,point.y);
 if(touch){await touchEvent('touchStart',from);await page.waitForTimeout(480);}
 else {await page.mouse.move(from.x,from.y);await page.mouse.down();}
 await move(bottom);
 await page.waitForFunction(()=>currentModal.contentEl.scrollTop>250);
 const marker=page.locator('.is-drop-target');
 const firstTarget=await marker.getAttribute('data-note-mix-id');
 await page.waitForFunction(id=>{
   const target=currentModal.list.querySelector('.is-drop-target');
   return target?.dataset.noteMixId.startsWith('Folder/长列表-')&&target.dataset.noteMixId!==id;
 },firstTarget);
 const sticky = await page.locator('.vr-note-mix-sticky').boundingBox();
 assert(Math.abs(sticky.y-scrollBox.y)<12,'save toolbar sticks to scroller top');
 const beforeUp=await getScroll();
 await move(top);
 await page.waitForFunction(previous=>currentModal.contentEl.scrollTop<previous-40,beforeUp);
 await move(bottom);
 await page.waitForFunction(previous=>currentModal.contentEl.scrollTop>previous+60,beforeUp);
 await marker.waitFor();
 if(touch){await touchEvent('touchEnd');await cdp.detach();} else await page.mouse.up();
 assert.equal((await noteState(page)).find(r=>r[0]==='A')[1],'分类2','edge scrolling ends in the new category');
 assert.equal(await marker.count(),0);
 const stopped=await getScroll();
 await page.waitForTimeout(140);
 assert.equal(await getScroll(),stopped,'auto-scroll stops on drop');
}
async function verifyScrollAndPresentation(page,touch) {
 await page.evaluate(async()=>{
   for(let i=0;i<100;i++)texts.set('Folder/性能-'+i+'.md','---\n"分类": "分类2"\n"顺序": '+(i+10)+'\n---\n# 测试\n');
   await currentModal.load();
   Object.assign(currentModal.contentEl.style,{height:'550px',overflowY:'auto'});
   window.originalRow=currentModal.renderedCards.get('Folder/A.md');
 });
 assert.equal(await page.locator('.vr-note-mix-detail select').count(),0,'collapsed details allocate no category options');
 await row(page,'Folder/A.md').locator('.vr-note-mix-pick').click();
 assert(await page.evaluate(()=>originalRow===currentModal.renderedCards.get('Folder/A.md')),'selection preserves existing row DOM');
 if(touch){
   const title=await row(page,'Folder/A.md').locator('.vr-note-mix-title').boundingBox();
   const cdp=await page.context().newCDPSession(page);
   const point={x:title.x+title.width/2,y:title.y+title.height/2};
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
   for(let step=1;step<=8;step++){
     await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x,y:point.y-step*12}]});
     await page.waitForTimeout(20);
   }
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
   await page.waitForFunction(()=>currentModal.contentEl.scrollTop>25);
 }
 assert(await page.evaluate(()=>{
   const modal=currentModal;
   modal.selected=new Set(['Folder/性能-80.md','Folder/性能-81.md']);
   modal.move('down');
   let first=[...modal.renderedCards].find(([id])=>modal.selected.has(id))[1];
   let bounds=modal.scrollBounds(modal.contentEl),rect=first.firstElementChild.getBoundingClientRect();
   return rect.top>=bounds.top&&rect.bottom<=bounds.bottom;
 }),'first selected row stays below the sticky toolbar after movement');
 await page.evaluate(async()=>{
   const mix=module.exports.__testing.noteMix;
   // Obsidian's own visibility rules are more specific than a single parent/child selector.
   const style=document.head.createEl('style');style.textContent=
     'body{--metadata-display-editing:block;--metadata-display-reading:block}'+
     '.markdown-source-view.is-live-preview.show-properties .metadata-container:not(.mod-error){display:var(--metadata-display-editing)}'+
     '.markdown-preview-view.show-properties .metadata-container{display:var(--metadata-display-reading)}';
   style.textContent+='.markdown-preview-view:not(.show-properties) .metadata-container,.markdown-source-view:not(.show-properties) .metadata-container{display:none}';
   OBS.Platform={isDesktopApp:false};plugin.data={v606Options:{}};plugin.persistTransport=async()=>{};
   plugin._vrAttachmentVisibility={refresh:()=>document.body.classList.toggle('vr-hide-attachment-folders',plugin.data.v606Options.showAttachmentFolders===false)};
   OBS.Setting=class{constructor(el){this.label=el.createEl('label');}setName(t){this.label.textContent=t;return this;}setDesc(t){this.label.title=t;return this;}addToggle(fn){const input=this.label.createEl('input');input.type='checkbox';fn({setValue(value){input.checked=value;return this;},onChange(cb){input.onchange=()=>cb(input.checked);}});return this;}};
   window.Panel=class{constructor(app,plugin){this.plugin=plugin;}renderIdentitySettings(){}renderBaiduSettings(){}renderDownloadLocation(){}};
   const explorer=document.body.createEl('div');explorer.dataset.type='file-explorer';explorer.className='workspace-leaf-content';
   window.explorerFolder=(path)=>{const folder=explorer.createEl('div');folder.className='nav-folder';folder.createEl('div').className='nav-folder-title';folder.firstElementChild.dataset.path=path;return folder;};
   window.attachRoot=explorerFolder('.attachments');window.attachBusiness=explorerFolder('课程/.attachments');window.oldAttach=explorerFolder('attachments');window.ordinaryFolder=explorerFolder('课程');
   const host=document.body.createEl('div');host.innerHTML='<div class="inline-title">总目录</div>';
   for(const cls of ['markdown-preview-view show-properties','markdown-source-view is-live-preview show-properties']) {
     host.createEl('div',{cls}).createEl('div',{cls:'metadata-container',text:'分类、顺序'});
   }
   window.presentationActions=[];window.presentationCleanup=[];window.presentationEvents=new Map();
   let mode='source';
   const file={path:'Folder/总目录.md',name:'总目录.md',extension:'md'};
   texts.set(file.path,mix.catalogText(currentModal.rows,'Folder',''));
   window.catalogBefore=texts.get(file.path);
   const view={containerEl:host,file,getViewType:()=> 'markdown',getMode:()=>mode,getState:()=>({file:file.path,mode}),
     leaf:{setViewState:async state=>{mode=state.state.mode;}},addAction(icon,title,callback){
       const button=host.createEl('button',{text:title});button.onclick=callback;presentationActions.push(button);return button;
     }};
   plugin.register=fn=>presentationCleanup.push(fn);plugin.registerEvent=()=>{};plugin.registerDomEvent=()=>{};plugin.addCommand=()=>{};
   window.noteViews=[view];
   window.addOrdinaryNote=path=>{
     const note=host.cloneNode(true);note.className='ordinary';note.querySelector('.inline-title').textContent=path;
     note.querySelector('.markdown-source-view').classList.remove('show-properties');
     note.querySelectorAll('button').forEach(b=>b.remove());document.body.append(note);
     const opened={...view,containerEl:note,file:plugin.app.vault.getAbstractFileByPath(path),addAction(icon,title,cb){const b=note.createEl('button',{text:title});b.onclick=cb;return b;}};
     noteViews.push(opened);return opened;
   };
   addOrdinaryNote('Folder/A.md');window.noteBefore=texts.get('Folder/A.md');
   plugin.app.workspace.iterateAllLeaves=fn=>noteViews.forEach(view=>fn({view}));plugin.app.workspace.on=(name,fn)=>presentationEvents.set(name,fn);
   mix.installNoteActions(plugin);window.presentationView=view;
 });
 await page.waitForFunction(()=>presentationView.getMode()==='preview');
 assert.equal(await page.locator('.vr-managed-catalog .inline-title').isVisible(),false,'managed catalog hides duplicate inline title');
 const openSettings=async()=>{
   await page.locator('.ordinary').first().getByRole('button',{name:'一般设置',exact:true}).click();
   const modal=page.locator('.vr-note-mix-settings').last();
   assert.equal(await modal.locator('summary').last().textContent(),'其他设置');
   const layouts=await modal.locator(':scope > details').evaluateAll(nodes=>nodes.map(n=>({left:n.firstElementChild.getBoundingClientRect().left,border:getComputedStyle(n).borderLeftWidth})));
   assert.equal(layouts.length,4);assert(layouts.every(x=>x.left===layouts[0].left && x.border==='0px'),'all settings sections share an unboxed left edge');
   await modal.getByText('其他设置',{exact:true}).click();
   return {properties:modal.getByLabel('显示笔记属性',{exact:true}),attachments:modal.getByLabel('显示附件文件夹',{exact:true})};
 };
 let {properties:toggle,attachments:attachmentToggle}=await openSettings();
 assert(await attachmentToggle.isChecked(),'attachment folders are visible by default');
 await attachmentToggle.uncheck();
 assert(await page.locator('body').evaluate(el=>el.classList.contains('vr-hide-attachment-folders')),'hiding updates the explorer visibility class immediately');
 assert.deepEqual(await page.evaluate(()=>[attachRoot,attachBusiness,oldAttach,ordinaryFolder].map(el=>getComputedStyle(el).display)),['none','none','none','block'],'new and previous attachment folders hide while ordinary folders stay visible');
 await attachmentToggle.check();
 assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('vr-hide-attachment-folders')),false,'showing removes the explorer visibility class');
 assert.deepEqual(await page.evaluate(()=>[attachRoot,attachBusiness,oldAttach,ordinaryFolder].map(el=>getComputedStyle(el).display)),['block','block','block','block'],'showing restores every folder');
 const panels=page.locator('.ordinary .metadata-container:visible');
 assert(await toggle.isChecked());assert.equal(await panels.count(),2);
 await toggle.uncheck();assert.equal(await panels.count(),0,'ordinary reading and editing hide immediately');
 await page.evaluate(()=>{currentModal.close();const v=addOrdinaryNote('Folder/B.md');presentationEvents.get('active-leaf-change')({view:v});});
 assert.equal(await panels.count(),0,'new notes inherit the hidden setting');
 ({properties:toggle,attachments:attachmentToggle}=await openSettings());assert.equal(await toggle.isChecked(),false);
 assert(await attachmentToggle.isChecked(),'attachment folder setting keeps its default when reopening settings');
 await toggle.check();assert.equal(await panels.count(),4,'both open notes show their properties in both modes');
 assert(await page.evaluate(()=>texts.get('Folder/A.md')===noteBefore && texts.get('Folder/总目录.md')===catalogBefore),'presentation never modifies notes or catalog');
 await page.evaluate(()=>{currentModal.close();presentationCleanup.forEach(fn=>fn());});
 assert.equal(await panels.count(),2,'unload restores native rules');
 await page.evaluate(()=>noteViews.forEach(v=>v.containerEl.remove()));
}
(async()=>{
 const edge=process.env.VAULT_RELAY_BROWSER || (process.platform==='win32' && fs.existsSync('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe') ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' : undefined);
 const browser=await chromium.launch({headless:true,...(edge?{executablePath:edge}:{})});
 try{
  for(const [name,width,touch] of [['Windows',1280,false],['Android',390,true],['iPad',820,true]]){
   const page=await browser.newPage({viewport:{width,height:1300},hasTouch:touch,isMobile:touch});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));await setup(page);
   await row(page,'Folder/A.md').locator('.vr-note-mix-pick').click();
   await row(page,'Folder/B.md').locator('.vr-note-mix-pick').click();
   assert.equal(await drag(page,'Folder/A.md','Folder/C.md',{title:true,touch}),1,name+' selected title must show insertion line');
   assert.deepEqual(await noteState(page),[['A','分类2',1],['B','分类2',2],['C','分类2',3],['D','',4]],name+' selected titles drag together across categories');
   assert.equal(await page.evaluate(()=>openedLinks.length),0,'drag must not navigate');
   await page.getByRole('button',{name:'保存',exact:true}).click();
   await page.waitForFunction(()=>currentModal.status.textContent.startsWith('已保存 ·'));
   assert.deepEqual(await page.evaluate(()=>['A','B'].map(n=>module.exports.__testing.noteMix.frontmatter(texts.get('Folder/'+n+'.md')).data['分类'])),['分类2','分类2'],'saved note frontmatter must match destination');
   await row(page,'Folder/A.md').locator('.vr-note-mix-title').click();
   assert.equal(await page.evaluate(()=>openedLinks.length),1,'ordinary click must still navigate');
   assert.equal(await drag(page,'Folder/C.md','category:__uncategorized__',{where:'inside',touch}),1);
   assert.equal((await noteState(page)).find(r=>r[0]==='C')[1],'','drop into uncategorized clears category');
   if(!touch){
    assert.equal(await drag(page,'Folder/C.md','Folder/A.md',{gap:true}),1,'gap between cards must resolve to insertion line');
    assert.equal((await noteState(page)).find(r=>r[0]==='C')[1],'分类2');
    // Cancel/outside release must never reuse a stale valid target.
    const handle=row(page,'Folder/D.md').locator('.vr-note-mix-drag'),box=await handle.boundingBox(),destination=await row(page,'Folder/A.md').boundingBox(),before=await noteState(page);
    await page.mouse.move(box.x+10,box.y+10);await page.mouse.down();await page.mouse.move(destination.x+30,destination.y+5,{steps:5});await page.mouse.move(1,1);await page.mouse.up();
    assert.deepEqual(await noteState(page),before);
   }else{
    const before=await noteState(page);await drag(page,'Folder/D.md','Folder/A.md',{touch:true,hold:false});assert.deepEqual(await noteState(page),before,'short touch scroll must not reorder');
   }
   await page.getByLabel('新分类标题',{exact:true}).fill('分类3');await page.getByRole('button',{name:'添加分类',exact:true}).click();
   assert.equal(await page.evaluate(()=>currentModal.rows.filter(r=>r.kind==='category').at(-1).title),'未分类','new category precedes uncategorized');
   await drag(page,'Folder/D.md',await page.evaluate(()=>currentModal.rows.find(r=>r.title==='分类3').id),{where:'inside',touch});
   assert.equal((await noteState(page)).find(r=>r[0]==='D')[1],'分类3','empty category accepts notes');
   await page.getByRole('button',{name:'分类3的详细内容与编辑',exact:true}).click();
   await page.getByRole('button',{name:'删除分类 分类3',exact:true}).click();
   assert.equal((await noteState(page)).find(r=>r[0]==='D')[1],'','deleting category preserves its notes');
   assert.equal((await noteState(page)).length,4);
   // A folded destination must accept the drop even when none of its notes are rendered.
   await row(page,'category:分类2').getByRole('button',{name:'展开或收起子项',exact:true}).click();
   assert.equal(await row(page,'Folder/A.md').count(),0);
   assert.equal(await drag(page,'Folder/D.md','category:分类2',{where:'inside',touch}),1);
   assert.equal((await noteState(page)).find(r=>r[0]==='D')[1],'分类2');
   await row(page,'category:分类2').getByRole('button',{name:'展开或收起子项',exact:true}).click();
   await drag(page,'Folder/D.md','Folder/A.md',{where:'after',touch});
   const movedNotes=await noteState(page);
   assert.equal(movedNotes.findIndex(r=>r[0]==='D'),movedNotes.findIndex(r=>r[0]==='A')+1,'lower insertion line places the note after target');
   assert.equal(await page.getByRole('button',{name:'显示属性',exact:true}).count(),1);
   assert.equal(await page.locator('.vr-note-mix-row-properties:visible').count(),0);
   await page.getByRole('button',{name:'显示属性',exact:true}).click();
   assert.equal(await page.locator('.vr-note-mix-row-properties:visible').count(),4);
   await page.getByRole('button',{name:'隐藏属性',exact:true}).click();
   assert.equal(await page.locator('.vr-note-mix-row-properties:visible').count(),0);
   await page.getByRole('button',{name:'全选',exact:true}).click();
   assert.equal(await page.evaluate(()=>currentModal.selected.size),await page.locator('[data-note-mix-id]').count());
   await page.getByRole('button',{name:'反选',exact:true}).click();assert.equal(await page.evaluate(()=>currentModal.selected.size),0);
   await page.getByLabel('显示排序',{exact:true}).selectOption('name');
   const picks=page.locator('.vr-note-mix-pick');await picks.first().click();await picks.last().click({modifiers:['Shift']});
   assert.equal(await page.evaluate(()=>currentModal.selected.size),await picks.count(),'Shift selects current visible order');
   assert.equal(await page.locator('.vr-note-mix-detail:visible').count(),0,'details start collapsed');
   assert.equal(await page.getByRole('button',{name:/左移|右移|^[←→]/}).count(),0,'Data Mix has no horizontal actions');
   const note=row(page,'Folder/A.md');
   assert.equal(await note.evaluate(el=>getComputedStyle(el).borderTopWidth),'0px','no note card border');
   const toggle=note.getByRole('button',{name:'A的详细内容与编辑'});
   assert.equal(await toggle.evaluate(el=>el.previousElementSibling?.textContent),'A','detail control follows title');
   await toggle.click();
   assert.equal(await toggle.getAttribute('aria-expanded'),'true');
   const category = note.getByLabel('分类',{exact:true});
   assert(await category.isVisible());
   assert.equal(await category.evaluate(el=>el.tagName),'SELECT');
   assert.deepEqual(await category.locator('option').allTextContents(),['分类1','分类2','未分类']);
   assert.equal(await category.inputValue(),'分类2');
   assert.equal(await page.getByRole('button',{name:/左移|右移|^[←→]/}).count(),0,'detail has no horizontal actions');
   await toggle.click();
   assert.equal(await toggle.getAttribute('aria-expanded'),'false');
   await page.getByRole('button',{name:'全选',exact:true}).click();
   await page.getByRole('button',{name:'反选',exact:true}).click();
   const beforeTitleDrag=await noteState(page);
   assert.equal(await drag(page,'Folder/D.md','category:分类1',{title:true,where:'inside',touch,xOffset:4}),1,'unselected title can drag');
   assert.equal((await noteState(page)).find(r=>r[0]==='D')[1],'分类1');
   assert.notDeepEqual(await noteState(page),beforeTitleDrag);
   await drag(page,'Folder/D.md','category:__uncategorized__',{where:'inside',touch});
   await page.getByLabel('显示排序',{exact:true}).selectOption('tree');
   await page.getByRole('button',{name:'反选',exact:true}).click();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'no horizontal overflow');
   // Child controls and cross-category dragging use production event handlers.
   await page.goto('about:blank');
   await setup(page);
   if(name==='Android'){
     const longTitle='安卓窄屏分类名称排版检查'.repeat(4);
     await page.getByLabel('新分类标题',{exact:true}).fill(longTitle);
     await page.getByRole('button',{name:'添加分类',exact:true}).click();
     const header=page.locator('.vr-note-mix-row-head').filter({has:page.getByTitle(longTitle,{exact:true})});
     const geometry=await header.evaluate(el=>{
       const title=el.querySelector('.vr-note-mix-title'), style=getComputedStyle(title);
       return {single:style.whiteSpace==='nowrap'&&title.scrollWidth>title.clientWidth, fits:el.scrollWidth<=el.clientWidth,
         weight:style.fontWeight, color:style.color, available:title.clientWidth};
     });
     assert(geometry.single&&geometry.fits&&geometry.available>100,'long category gets a horizontal title area');
     assert.equal(geometry.weight,'700');assert.equal(geometry.color,'rgb(186, 50, 50)');
     await openCategoryDetails(page,longTitle);
     await page.getByRole('button',{name:'删除分类 '+longTitle,exact:true}).click();
   }
   await openCategoryDetails(page,'分类1');
   await row(page,'category:分类1').getByRole('button',{name:'增加子分类 分类1',exact:true}).click();
   await page.getByLabel('子分类名称 分类1',{exact:true}).fill('子甲');
   await page.getByRole('button',{name:'确认增加',exact:true}).click();
   const childA=await page.evaluate(()=>currentModal.rows.find(r=>r.title==='子甲').id);
   await openCategoryDetails(page,'分类2');
   await row(page,'category:分类2').getByRole('button',{name:'增加子分类 分类2',exact:true}).click();
   await page.getByLabel('子分类名称 分类2',{exact:true}).fill('子乙');
   await page.getByRole('button',{name:'确认增加',exact:true}).click();
   const childB=await page.evaluate(()=>currentModal.rows.find(r=>r.title==='子乙').id);
   assert.equal(await row(page,childA).getByRole('button',{name:'删除子分类 子甲',exact:true}).count(),0,'collapsed categories reserve no space for action labels');
   await drag(page,'Folder/A.md',childA,{where:'inside',touch});
   assert.equal((await noteState(page)).find(r=>r[0]==='A')[1],'分类1/子甲');
   await drag(page,'Folder/A.md',childB,{where:'inside',touch,xOffset:2});
   assert.equal((await noteState(page)).find(r=>r[0]==='A')[1],'分类2/子乙','left edge keeps destination category');
   await drag(page,'Folder/A.md',childA,{where:'inside',touch,xOffset:600});
   assert.equal((await noteState(page)).find(r=>r[0]==='A')[1],'分类1/子甲','right edge keeps destination category');
   await drag(page,'Folder/B.md','Folder/A.md',{where:'before',touch});
   assert.deepEqual((await noteState(page)).filter(r=>['A','B'].includes(r[0])).map(r=>r[1]),['分类1/子甲','分类1/子甲']);
   await drag(page,childA,childB,{where:'after',touch});
   assert.equal((await noteState(page)).find(r=>r[0]==='A')[1],'分类2/子甲','category subtree crosses parents at target depth');
   await page.getByRole('button',{name:'保存',exact:true}).click();
   await page.waitForFunction(()=>currentModal.status.textContent.startsWith('已保存 ·'));
   await page.getByRole('button',{name:'刷新',exact:true}).click();
   await openCategoryDetails(page,'子甲');
   assert.equal((await noteState(page)).find(r=>r[0]==='A')[1],'分类2/子甲','nested layout survives save/reload');
   await page.getByRole('button',{name:'删除子分类 子甲',exact:true}).click();
   assert.deepEqual((await noteState(page)).filter(r=>['A','B'].includes(r[0])).map(r=>r[1]),['',''],'child deletion preserves notes');
   assert.equal((await noteState(page)).length,4);
   await openCategoryDetails(page,'分类1');
   await row(page,'category:分类1').getByRole('button',{name:'增加子分类 分类1',exact:true}).click();
   await page.getByLabel('子分类名称 分类1',{exact:true}).fill('取消样本');
   await page.getByRole('button',{name:'取消增加',exact:true}).click();
   assert.equal(await page.evaluate(()=>currentModal.rows.some(r=>r.title==='取消样本')),false);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'child controls fit narrow screen');
   await page.goto('about:blank');
   await setup(page);
   const detailsA = row(page,'Folder/A.md').getByRole('button',{name:'A的详细内容与编辑'});
   await page.getByLabel('新分类标题',{exact:true}).fill('新分类/子分类');
   await page.getByRole('button',{name:'添加分类',exact:true}).click();
   const indent = () => row(page,'Folder/A.md').evaluate(el=>parseFloat(getComputedStyle(el).paddingInlineStart));
   const initialIndent = await indent();
   assert(initialIndent > 0,'notes under top-level categories have additional indentation');
   await detailsA.click();
   const select = row(page,'Folder/A.md').getByLabel('分类',{exact:true});
   assert.equal(await select.locator('option').filter({hasText:'新分类/子分类'}).count(),1);
   const sourceBefore = await page.evaluate(()=>texts.get('Folder/A.md'));
   const rowsBefore = await noteState(page);
   await select.selectOption('新分类/子分类');
   assert.equal(await indent(), initialIndent, 'category changes wait for Save before repositioning');
   assert.deepEqual(await noteState(page), rowsBefore, 'draft fields leave current row order intact');
   assert.equal(await page.evaluate(()=>texts.get('Folder/A.md')), sourceBefore, 'draft category does not write the note');
   assert(await select.isVisible(), 'detail stays open after a field change');
   await detailsA.click();await detailsA.click();
   assert.equal(await select.inputValue(),'新分类/子分类');
   await select.selectOption('');
   assert.equal(await select.inputValue(),'');
   await select.selectOption('新分类/子分类');
   const orderInput = row(page,'Folder/A.md').getByLabel('顺序',{exact:true});
   await orderInput.fill('2.5');await orderInput.dispatchEvent('change');
   assert.deepEqual(await noteState(page), rowsBefore, 'order changes also wait for Save');
   await orderInput.fill('1');await orderInput.dispatchEvent('change');
   await row(page,'Folder/A.md').locator('.vr-note-mix-drag').click();
   assert.equal(await detailsA.getAttribute('aria-expanded'),'false','grip click closes detail');
   await row(page,'Folder/A.md').locator('.vr-note-mix-drag').click();
   assert(await select.isVisible(),'grip click opens detail');
   assert.equal(await detailsA.textContent(),'▾','detail uses only an arrow');
   const selectedBeforeSave = await page.evaluate(()=>[...currentModal.selected]);
   await page.getByRole('button',{name:'保存',exact:true}).click();
   await page.waitForFunction(()=>currentModal.status.textContent.startsWith('已保存 ·'));
   assert.deepEqual((await noteState(page)).find(r=>r[0]==='A'),['A','新分类/子分类',1], 'dropdown saves category without renumbering');
   assert(await indent() > initialIndent, 'saved note follows its subcategory depth');
   assert(await select.isVisible(), 'Save retains expanded details');
   assert.deepEqual(await page.evaluate(()=>[...currentModal.selected]),selectedBeforeSave,'Save retains checked notes');
   assert.equal(await page.locator('.vr-note-mix-path').count(),0,'catalog editor hides folder and save path');
   assert.equal(await page.locator('.vr-note-mix-sticky').count(),1,'one sticky command bar');
   if (width < 700) {
    const longTitle = '这是一篇需要单行省略显示的笔记标题'.repeat(8);
    await page.evaluate(title=>{currentModal.rows.find(r=>r.id==='Folder/A.md').title=title;currentModal.renderList();},longTitle);
    const noteRow = row(page,'Folder/A.md');
    const title = noteRow.locator('.vr-note-mix-title');
    const layout = await title.evaluate(el=>{
      const style=getComputedStyle(el), r=el.getBoundingClientRect();
      const edit=el.nextElementSibling.getBoundingClientRect(), head=el.closest('.vr-note-mix-row-head');
      return {nowrap:style.whiteSpace, ellipsis:style.textOverflow, clips:el.scrollWidth>el.clientWidth,
        sameLine:Math.abs((r.top+r.bottom)-(edit.top+edit.bottom))<2, rowFits:head.scrollWidth<=head.clientWidth};
    });
    assert.deepEqual(layout,{nowrap:'nowrap',ellipsis:'ellipsis',clips:true,sameLine:true,rowFits:true});
    assert.equal(await title.getAttribute('title'),longTitle);
   }
   await page.goto('about:blank');
   await setup(page);
   await page.evaluate(()=>{currentModal.selected=new Set(['Folder/C.md']);currentModal.renderList();});
   await page.getByRole('button',{name:'↑ 上移',exact:true}).click();
   assert.equal((await noteState(page)).find(r=>r[0]==='C')[1],'分类1','toolbar moves upward across category boundary');
   await page.getByRole('button',{name:'↓ 下移',exact:true}).click();
   assert.equal((await noteState(page)).find(r=>r[0]==='C')[1],'分类2','toolbar moves downward across category boundary');
   await page.evaluate(()=>{currentModal.selected=new Set(['Folder/A.md','Folder/C.md']);currentModal.renderList();});
   await row(page,'Folder/A.md').locator('.vr-note-mix-drag').click();
   await row(page,'Folder/C.md').locator('.vr-note-mix-drag').click();
   await row(page,'Folder/A.md').getByLabel('分类',{exact:true}).selectOption('分类2');
   const draftOrder=row(page,'Folder/C.md').getByLabel('顺序',{exact:true});
   await draftOrder.fill('0.5');await draftOrder.dispatchEvent('change');
   assert.equal((await noteState(page)).find(r=>r[0]==='A')[1],'分类1','multiple draft edits leave original category in place');
   await page.getByRole('button',{name:'保存',exact:true}).click();
   await page.waitForFunction(()=>currentModal.status.textContent.startsWith('已保存 ·'));
   assert.deepEqual((await noteState(page)).filter(r=>r[1]==='分类2').map(r=>r[0]),['C','A'],'Save applies multiple categories and decimal order together');
   assert(await row(page,'Folder/A.md').getByLabel('分类',{exact:true}).isVisible());
   assert(await row(page,'Folder/C.md').getByLabel('顺序',{exact:true}).isVisible());
   await page.goto('about:blank');
   await setup(page);
   await verifyEdgeScroll(page,touch);
   await page.goto('about:blank');await setup(page);
   await verifyScrollAndPresentation(page,touch);
   assert.deepEqual(errors,[]);
   if (process.env.VAULT_RELAY_TEST_EVIDENCE) await page.screenshot({path:path.join(process.env.VAULT_RELAY_TEST_EVIDENCE,name+'-drag-regression.png'),fullPage:true});
   await page.evaluate(async()=>{
     document.querySelectorAll('.modal').forEach(m=>m.remove());
     texts.set('Folder/Table.md','# Plane\nIntro\n## Triangle\n![[drawing.png]]\n### Proof\nProof body\n# Space\nText\n## Prisms\nLast');
     await module.exports.__testing.noteMix.openTable(plugin,plugin.app.vault.getAbstractFileByPath('Folder/Table.md')).opened;
   });
   await drag(page,'heading:1','heading:3',{touch,where:'inside',deltaX:0});
   assert.deepEqual(await page.evaluate(()=>currentModal.rows.map(r=>r.title)),['Plane','Space','Prisms','Triangle','Proof']);
   await page.getByRole('button',{name:'→ 降级',exact:true}).click();
   await page.getByRole('button',{name:'← 升级',exact:true}).click();
   await row(page,'heading:1').locator('.vr-note-mix-drag').click();
   assert(await row(page,'heading:1').getByLabel('所属正文').isVisible());
   await page.getByRole('button',{name:'保存',exact:true}).click();
   await page.waitForFunction(()=>texts.get('Folder/Table.md').includes('Last\n## Triangle\n![[drawing.png]]\n### Proof\nProof body'));
   await page.evaluate(async()=>{
     document.querySelectorAll('.modal').forEach(m=>m.remove());
     texts.set('Folder/Horizontal.md','# Root\n## Existing\nexisting body\n# Move\nmove body\n## Child\nchild body\n# End\n');
     await module.exports.__testing.noteMix.openTable(plugin,plugin.app.vault.getAbstractFileByPath('Folder/Horizontal.md')).opened;
   });
   const headings=()=>page.evaluate(()=>currentModal.rows.map(r=>[r.title,r.level]));
   // Use a selected title so there is room on both sides of the touch or mouse point.
   await row(page,'heading:2').locator('.vr-note-mix-pick').click();
   assert.equal(await drag(page,'heading:2','heading:0',{title:true,touch,where:'after',deltaX:42,expectedLevel:2}),1);
   assert.deepEqual(await headings(),[['Root',1],['Existing',2],['Move',2],['Child',3],['End',1]]);
   assert.equal(await drag(page,'heading:2','heading:2',{title:true,touch,where:'inside',deltaX:-42,expectedLevel:1}),1);
   assert.deepEqual(await headings(),[['Root',1],['Existing',2],['Move',1],['Child',2],['End',1]]);
   await page.getByRole('button',{name:'保存',exact:true}).click();
   await page.waitForFunction(()=>texts.get('Folder/Horizontal.md').includes('# Move\nmove body\n## Child\nchild body'));
   assert.deepEqual(errors,[]);
   console.log('PASS '+name+' production DOM: selected title/multi-select drag, cross-category/empty/uncategorized, save/reload, click/scroll, category preservation, properties, Shift, category dropdown, indentation, edge scroll');await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
