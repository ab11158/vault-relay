'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
let playwright;
for(const name of [process.env.VAULT_RELAY_PLAYWRIGHT,'playwright'].filter(Boolean)){
  try{playwright=require(name);break;}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
}
if(!playwright)throw Error('请设置 VAULT_RELAY_PLAYWRIGHT 指向已安装的 Playwright');
const root=path.resolve(__dirname,'..');
const bundle=fs.readFileSync(path.join(root,'main.js'),'utf8');
const start=bundle.indexOf('const VRImageEdit = (() => {'),end=bundle.indexOf('module.exports.__testing.noteMix =',start);
const paths=bundle.slice(bundle.indexOf('const VRAttachmentPaths = (() => {'),bundle.indexOf('const VRNoteMix = (() => {'));
const source=paths+bundle.slice(start,end)+'\nwindow.imageEdit=VRImageEdit;window.attachments=VRBatchAttachments;';
(async()=>{
 const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
 const executablePath=process.env.VAULT_RELAY_BROWSER||(fs.existsSync(edge)?edge:undefined);
 const browser=await playwright.chromium.launch({headless:true,executablePath});
 try{
  for(const [name,width,touch] of [['Windows',1150,false],['Android',390,true],['iPad',820,true]]){
   const page=await browser.newPage({viewport:{width,height:1050},isMobile:touch,hasTouch:touch});
   await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:16px sans-serif}.modal{max-width:640px;margin:auto}</style>');
   await page.addStyleTag({content:fs.readFileSync(path.join(root,'styles.css'),'utf8')});
   await page.evaluate(async()=>{
    HTMLElement.prototype.createEl=function(tag,opts={}){const el=document.createElement(tag);if(opts.text!==undefined)el.textContent=opts.text;if(opts.cls)el.className=opts.cls;if(opts.type)el.type=opts.type;this.append(el);return el;};
    HTMLElement.prototype.addClass=function(cls){this.classList.add(cls);};
    window.OBS={Modal:class{constructor(){this.modalEl=document.createElement('div');this.modalEl.className='modal';this.contentEl=this.modalEl.createEl('div',{cls:'modal-content'});}setTitle(){}open(){document.body.append(this.modalEl);}close(){this.modalEl.remove();this.onClose?.();}},Notice:class{}};
    window.VR601={physical(){}};
    window.isObsidianConfigPath=(_vault,file)=>file.startsWith('.obsidian/');
    const fixture=document.createElement('canvas');fixture.width=100;fixture.height=60;
    const ctx=fixture.getContext('2d');ctx.fillStyle='red';ctx.fillRect(0,0,50,60);ctx.fillStyle='blue';ctx.fillRect(50,0,50,60);
    const encode=mime=>new Promise(resolve=>fixture.toBlob(resolve,mime)).then(blob=>blob.arrayBuffer());
    window.original=await encode('image/png');window.jpeg=await encode('image/jpeg');
    window.file={extension:'png',path:'.attachments/样本.md/sample.png',stat:{size:original.byteLength}};
    window.contents=original.slice(0);window.writes=[];window.note='![[.attachments/样本.md/sample.png]]';window.catalog='pure index';
    window.plugin={app:{vault:{
     getAbstractFileByPath:target=>target===file.path?file:null,
     readBinary:async()=>contents.slice(0),
     modifyBinary:async(target,data)=>{if(target!==file)throw Error('wrong file');writes.push(target.path);contents=data.slice(0);},
    }}};
    window.pixelSummary=async()=>{
     const bitmap=await createImageBitmap(new Blob([contents],{type:file.extension==='jpg'?'image/jpeg':'image/png'}));
     const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;const x=c.getContext('2d');x.drawImage(bitmap,0,0);bitmap.close();
     return {w:c.width,h:c.height,top:[...x.getImageData(5,5,1,1).data],bottom:[...x.getImageData(5,c.height-6,1,1).data]};
    };
   });
   await page.addScriptTag({content:source});
   // Older WebViews can provide the menu APIs without Object.hasOwn. Register both actions.
   const menuTitles=await page.evaluate(()=>{
    const saved=Object.hasOwn;delete Object.hasOwn;
    try{
     const names=[], menu={addItem(fn){fn({setTitle(title){names.push(title);return this;},setIcon(){return this;},setSection(){return this;},onClick(){}});}};
     attachments.addFileMenuItems(plugin,menu,{name:'test.JPG',path:'资料/附件/test.JPG'});
     return names;
    }finally{if(saved)Object.defineProperty(Object,'hasOwn',{value:saved,configurable:true,writable:true});}
   });
   assert.deepEqual(menuTitles,['保存图片','编辑图片'],'the existing JPG save entry and the edit entry both appear in the old attachment folder');
   await page.evaluate(()=>{
    OBS.Platform={isDesktopApp:false,isIosApp:false};
    const photos=['.attachments/根.md/根图片.jpg','甲/.attachments/笔记.md/单张.jpg','甲/.attachments/笔记.md/下层/第二张.png','甲/.attachments/笔记.md/文档.pdf','乙/.attachments/另一篇.md/不应保存.jpg'];
    plugin.app.vault.getFiles=()=>photos.map(path=>({path,name:path.split('/').at(-1),extension:path.split('.').at(-1)}));
    window.gallery=[];
    window.Capacitor={Plugins:{Filesystem:{writeFile:async entry=>gallery.push(entry.path)}}};
    window.triggerSave=path=>{
     const folder={path,children:[]};let run;
     attachments.addFileMenuItems(plugin,{addItem(fn){fn({setTitle(){return this;},setIcon(){return this;},setSection(){return this;},onClick(cb){run=cb;}});}},folder);
     if(!run)throw Error('Folder does not offer save');run();
    };
   });
   await page.evaluate(()=>triggerSave('.attachments'));
   await page.getByText(/中的 1 张图片/).waitFor();
   assert.equal(await page.evaluate(()=>gallery.length),0);
   await page.getByRole('button',{name:'取消',exact:true}).click();
   assert.equal(await page.evaluate(()=>gallery.length),0);
   await page.evaluate(()=>triggerSave('甲/.attachments'));
   await page.getByText(/中的 2 张图片/).waitFor();
   await page.getByRole('button',{name:'确认保存',exact:true}).click();
   await page.waitForFunction(()=>gallery.length===2);
   assert.deepEqual(await page.evaluate(()=>gallery.map(name=>name.split('-').at(-1)).sort()),['单张.jpg','第二张.png'].sort());
   assert.equal(await page.evaluate(()=>writes.length),0,'saving images never writes their vault originals');

   const editor=page.locator('.vr-image-edit');
   const open=async()=>{await page.evaluate(()=>{imageEdit.open(plugin,file);});await editor.getByRole('status').filter({hasText:'100 × 60'}).waitFor();};
   const btn=text=>editor.getByRole('button',{name:text,exact:true});
   await open();
   await btn('向右旋转 90°').click();
   await btn('取消').click();
   assert.equal(await page.evaluate(()=>writes.length),0);
   await open();
   assert.equal(await editor.locator('.vr-image-edit-path').count(),0);
   assert(!(await editor.textContent()).includes('不保留副本'),'no descriptive paragraph above image');
   await btn('裁剪').click();
   const handles=editor.locator('.vr-image-edit-handle');
   assert.equal(await handles.count(),8);
   assert.equal(await editor.locator('.vr-image-edit-handle:visible').count(),8);
   const axes=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
   const canvas=editor.locator('canvas'), stageBox=await canvas.boundingBox();
   const coords=async()=>editor.locator('.vr-image-edit-fields input').evaluateAll(inputs=>inputs.map(i=>+i.value));
   const gesture=async(from,to)=>{
    if(touch){
     const cdp=await page.context().newCDPSession(page);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[to]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
    }else{
     await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(to.x,to.y,{steps:4});await page.mouse.up();
    }
   };
   const point=(x,y)=>({x:stageBox.x+x*stageBox.width/100,y:stageBox.y+y*stageBox.height/60});
   for(const [i,[ax,ay]] of axes.entries()){
    const [x,y,w,h]=await coords(),px=x+w*(ax+1)/2,py=y+h*(ay+1)/2;
    const from=point(px,py),to=point(px-4*ax,py-4*ay);
    await gesture(from,to);
    assert.deepEqual(await coords(),[x+(ax<0?4:0),y+(ay<0?4:0),w-4*Math.abs(ax),h-4*Math.abs(ay)],name+' shrink anchor '+i);
    await gesture(to,from);
    assert.deepEqual(await coords(),[x,y,w,h],name+' expand anchor '+i);
   }
   await gesture(point(50,30),point(54,32));
   assert.deepEqual(await coords(),[14,8,80,48],'drag crop frame without resizing it');
   await gesture(point(54,32),point(95,57));
   assert.deepEqual(await coords(),[20,12,80,48],'crop movement clamps at image boundaries');
   await btn('取消裁剪').click();
   assert.equal(await editor.locator('.vr-image-edit-handle:visible').count(),0);
   await btn('向右旋转 90°').click();
   await btn('水平翻转').click();
   const box=await editor.locator('canvas').boundingBox();
   const from={x:box.x+10,y:box.y+10},to={x:box.x+50,y:box.y+90};
   if(touch){
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[to]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
   }else{
    await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(to.x,to.y,{steps:5});await page.mouse.up();
   }
   assert(await btn('保存并覆盖').isDisabled(),'apply crop before saving');
   await btn('应用裁剪').click();
   assert.match(await editor.getByRole('status').textContent(),/40 × 80/);
   assert.equal(await page.evaluate(()=>writes.length),0,'preview never writes');
   await btn('保存并覆盖').click();await editor.waitFor({state:'detached'});
   assert.deepEqual(await page.evaluate(()=>pixelSummary()),{w:40,h:80,top:[255,0,0,255],bottom:[0,0,255,255]});
   assert.deepEqual(await page.evaluate(()=>({writes,note,catalog})),{writes:['.attachments/样本.md/sample.png'],note:'![[.attachments/样本.md/sample.png]]',catalog:'pure index'});
   await page.evaluate(()=>{contents=original.slice(0);writes=[];});
   await open();await btn('水平翻转').click();
   await page.evaluate(()=>{const changed=new Uint8Array(contents.slice(0));changed[changed.length-1]^=1;contents=changed.buffer;});
   await btn('保存并覆盖').click();
   await editor.getByRole('status').filter({hasText:'已被修改'}).waitFor();
   assert.equal(await page.evaluate(()=>writes.length),0,'stale source is never overwritten');
   await btn('取消').click();
   await page.evaluate(()=>{file.extension='jpg';file.path='sample.jpg';contents=jpeg.slice(0);});
   await open();await btn('向左旋转 90°').click();await btn('保存并覆盖').click();await editor.waitFor({state:'detached'});
   assert.deepEqual(await page.evaluate(()=>[...new Uint8Array(contents).slice(0,3)]),[255,216,255]);
   assert.equal((await page.evaluate(()=>pixelSummary())).w,60);
   await page.evaluate(()=>{
    file.extension='png';file.path='sample.png';
    const png=new Uint8Array(original),result=new Uint8Array(png.length+20);
    result.set(png.slice(0,33));result.set([0,0,0,8,97,99,84,76,0,0,0,2,0,0,0,0,0,0,0,0],33);result.set(png.slice(33),53);
    contents=result.buffer;writes=[];imageEdit.open(plugin,file);
   });
   await editor.getByRole('status').filter({hasText:'动态 PNG'}).waitFor();
   assert(await btn('保存并覆盖').isDisabled());assert.equal(await page.evaluate(()=>writes.length),0);
   await page.evaluate(()=>imageEdit.closeAll(plugin));await editor.waitFor({state:'detached'});
   assert.equal(await page.evaluate(()=>imageEdit.canEdit(plugin.app.vault,{path:'appearance.gif',extension:'gif'})),false);
   console.log('PASS '+name+' image editor: real canvas pixels, rotation, eight crop handles and move by touch/mouse, flip, cancel, same path, stale and animated protection, JPEG output');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
