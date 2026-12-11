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
const source = fs.readFileSync(path.join(root, 'main.js'), 'utf8').split('// Note management shares the same Vault API implementation on desktop and mobile.')[1];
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
  await page.evaluate(async()=>{await module.exports.__testing.noteMix.openData(plugin,'Folder').opened;});
}
const row = (page,id) => page.locator('[data-note-mix-id='+JSON.stringify(id)+']');
async function drag(page, fromId, toId, {title=false,where='before',touch=false,gap=false,hold=true,xOffset=100}={}) {
  const from=row(page,fromId).locator(title?'.vr-note-mix-title':'.vr-note-mix-drag');
  const target=row(page,toId);
  await target.scrollIntoViewIfNeeded();await from.scrollIntoViewIfNeeded();
  const a=await from.boundingBox(),b=await target.boundingBox();
  const start={x:a.x+a.width/2,y:a.y+a.height/2};
  const end={x:b.x+Math.min(xOffset,b.width-2),y:gap?b.y-3:b.y+(where==='before'?5:where==='after'?b.height-5:b.height/2)};
  if(touch){
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[start]});
    if(hold)await new Promise(resolve=>setTimeout(resolve,480));
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[end]});
    const marked=await page.locator('.is-drop-target').count();
  if (marked) assert.equal(await page.locator('.is-drop-target > .vr-note-mix-row-head').evaluate(el=>getComputedStyle(el,'::after').height),'3px','visible insertion line');
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await cdp.detach();
    return marked;
  }
  await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(end.x,end.y,{steps:8});
  const marked=await page.locator('.is-drop-target').count();
  if (marked) assert.equal(await page.locator('.is-drop-target > .vr-note-mix-row-head').evaluate(el=>getComputedStyle(el,'::after').height),'3px','visible insertion line');await page.mouse.up();return marked;
}
const noteState=page=>page.evaluate(()=>currentModal.rows.filter(r=>r.kind==='note').map(r=>[r.title,r.category,r.order]));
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
   assert(await note.getByLabel('分类',{exact:true}).isVisible());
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
   await row(page,'category:分类1').getByRole('button',{name:'增加子分类 分类1',exact:true}).click();
   await page.getByLabel('子分类名称 分类1',{exact:true}).fill('子甲');
   await page.getByRole('button',{name:'确认增加',exact:true}).click();
   const childA=await page.evaluate(()=>currentModal.rows.find(r=>r.title==='子甲').id);
   await row(page,'category:分类2').getByRole('button',{name:'增加子分类 分类2',exact:true}).click();
   await page.getByLabel('子分类名称 分类2',{exact:true}).fill('子乙');
   await page.getByRole('button',{name:'确认增加',exact:true}).click();
   const childB=await page.evaluate(()=>currentModal.rows.find(r=>r.title==='子乙').id);
   assert.equal(await row(page,childA).getByRole('button',{name:'删除子分类 子甲',exact:true}).count(),1);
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
   await page.getByRole('button',{name:'删除子分类 子甲',exact:true}).waitFor();
   assert.equal((await noteState(page)).find(r=>r[0]==='A')[1],'分类2/子甲','nested layout survives save/reload');
   await page.getByRole('button',{name:'删除子分类 子甲',exact:true}).click();
   assert.deepEqual((await noteState(page)).filter(r=>['A','B'].includes(r[0])).map(r=>r[1]),['',''],'child deletion preserves notes');
   assert.equal((await noteState(page)).length,4);
   await row(page,'category:分类1').getByRole('button',{name:'增加子分类 分类1',exact:true}).click();
   await page.getByLabel('子分类名称 分类1',{exact:true}).fill('取消样本');
   await page.getByRole('button',{name:'取消增加',exact:true}).click();
   assert.equal(await page.evaluate(()=>currentModal.rows.some(r=>r.title==='取消样本')),false);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'child controls fit narrow screen');
   assert.deepEqual(errors,[]);
   if (process.env.VAULT_RELAY_TEST_EVIDENCE) await page.screenshot({path:path.join(process.env.VAULT_RELAY_TEST_EVIDENCE,name+'-drag-regression.png'),fullPage:true});
   console.log('PASS '+name+' production DOM: selected title/multi-select drag, cross-category/empty/uncategorized, save/reload, click/scroll, category preservation, properties, Shift');await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
