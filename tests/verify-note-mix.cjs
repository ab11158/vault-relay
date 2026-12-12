'use strict';
const assert = require('node:assert/strict');
const {load, host, A} = require('./test-flow.cjs');
// Fixtures use JSON scalar notation, which is also valid YAML. Production uses Obsidian's YAML API.
const fixtureYaml = {
  parseYaml(text) {
    const pairs = text.split(/\r?\n/).filter(line => line.trim() && !/^\s*#/.test(line));
    return JSON.parse('{' + pairs.join(',') + '}');
  },
  stringifyYaml(value) { return Object.entries(value).map(([key, item]) => JSON.stringify(key) + ': ' + JSON.stringify(item)).join('\n') + '\n'; }
};
const yamlLibrary = process.env.VAULT_RELAY_TEST_YAML && require(process.env.VAULT_RELAY_TEST_YAML);
const yaml = yamlLibrary ? {parseYaml: text => yamlLibrary.parse(text), stringifyYaml: value => yamlLibrary.stringify(value)} : fixtureYaml;
const normalize = value => JSON.parse(JSON.stringify(value));
const openedMenus=[];
class TestMenu {
  constructor(){this.items=[];openedMenus.push(this);}
  addItem(callback){const item={setTitle(value){this.title=value;return this;},setIcon(value){this.icon=value;return this;},setSection(value){this.section=value;return this;},onClick(fn){this.callback=fn;return this;}};callback(item);this.items.push(item);return this;}
  static forEvent(event){event.preventDefault();if(!event.testMenu){event.testMenu=new TestMenu();event.testMenu.addItem(item=>item.setTitle('复制图片'));}return event.testMenu;}
  showAtMouseEvent(event){this.event=event;}
}
async function fixture(desktop, ios) {
  const webShares=[];
  const navigator={canShare:()=>true,share:options=>{webShares.push(options);return Promise.resolve();}};
  const P = load(desktop, ios, {browser: !desktop,navigator,obsidian: {...yaml,Menu:TestMenu}});
  const h = await host(P, A, 'Note Mix test');
  const vault = h.p.app.vault, lookup = vault.getAbstractFileByPath;
  vault.getAbstractFileByPath = path => {
    const file = lookup(path);
    if (file?.extension === 'md') file.basename = file.name.slice(0, -3);
    return file;
  };
  vault.getMarkdownFiles = () => h.files().filter(file => file.extension === 'md').map(file => vault.getAbstractFileByPath(file.path));
  vault.create = async (path, text) => {
    if (lookup(path)) throw Error('File exists');
    await h.adapter.write(path, text);
    return vault.getAbstractFileByPath(path);
  };
  vault.createBinary = async (path, bytes) => {
    if (lookup(path)) throw Error('File exists');
    await h.adapter.write(path, Buffer.from(bytes));
    const name=path.split('/').pop(), extension=name.split('.').pop();
    return {path,name,extension};
  };
  vault.process = async (file, fn) => h.adapter.write(file.path, fn(await h.adapter.read(file.path)));
  h.p.app.workspace.getLeaf = () => ({openFile: async file => {h.opened = file.path;}});
  h.p.app.fileManager={generateMarkdownLink:(file)=>'[['+file.path+']]'};
  return {...h, mix: P.__testing.noteMix, attachments:P.__testing.batchAttachments, vault,webShares};
}
(async () => {
  for (const [name, desktop, ios] of [['Windows', true, false], ['Android', false, false], ['iPad', false, true]]) {
    const h = await fixture(desktop, ios), {mix, vault, attachments} = h;
    const original = '\uFEFF---\r\n# Keep this comment\r\n"aliases": ["Alias"]\r\n"other": {"keep": true}\r\n"分类": "旧类"\r\n"顺序": 1\r\n---\r\n# A\r\nOriginal body\r\n';
    const edited = mix.setProperties(original, '新类/子类', 1.5);
    assert.match(edited, /# Keep this comment\r\n/);
    assert(edited.endsWith('# A\r\nOriginal body\r\n'));
    assert.deepEqual(normalize(mix.frontmatter(edited).data), {aliases: ['Alias'], other: {keep: true}, 分类: '新类/子类', 顺序: 1.5});
    assert.equal(mix.setProperties(edited, '新类/子类', 1.5), edited);
    assert.equal(mix.frontmatter(mix.setProperties('', '', 1)).data['顺序'], 1);
    assert.equal(mix.frontmatter(mix.setProperties('---\n---\nBody', '', 1)).data['顺序'], 1);
    assert.throws(() => mix.openData(h.p, '.obsidian'), /配置/);
    await assert.rejects(mix.commit(vault, [{path:'.obsidian/unsafe.md',before:null,after:'unsafe'}]), /配置/);
    if (yamlLibrary) {
      const rich='---\n# untouched\naliases:\n  - First\n  - Second\ntext: |\n  Multiline text\n分类:\n  - Existing\n顺序: 1\n---\nBody';
      const result=mix.setProperties(rich, 'Existing', 1.25);
      assert(result.includes('aliases:\n  - First\n  - Second\ntext: |\n  Multiline text'));
      assert.deepEqual(normalize(mix.frontmatter(result).data['分类']), ['Existing']);
    }
    assert.throws(() => mix.validOrder(''), /有效数字/);
    assert.throws(() => mix.validOrder('Infinity'), /有效数字/);
    assert.equal(mix.validOrder('2.25'), 2.25);
    await h.write('Attachment source.md','# Attachments\n');
    let insertedText='';const editor={getCursor:()=>({line:1,ch:0}),replaceRange:(value)=>{insertedText=value;}};
    const imported=await attachments.copyAndInsert(h.p.app,editor,'Attachment source.md',[
      {name:'photo.png',arrayBuffer:async()=>new Uint8Array([1,2,3]).buffer},
      {name:'slides.pdf',arrayBuffer:async()=>new Uint8Array([4,5,6]).buffer}
    ]);
    assert.equal(imported.inserted.length,2,'multiple selected attachments are copied in one operation');
    assert.equal(imported.failed.length,0);
    assert.match(insertedText,/!\[\[attachments\/Attachment source\.md\/photo\.png\]\]/,'images are inserted as embeds in the note-specific folder');
    assert.match(insertedText,/\[\[attachments\/Attachment source\.md\/slides\.pdf\]\]/,'non-image attachments remain links in the note-specific folder');
    assert.equal((await h.adapter.read('attachments/Attachment source.md/photo.png')).length,3,'attachment bytes are written through the vault');
    const duplicate=await attachments.copyAndInsert(h.p.app,editor,'Attachment source.md',[{name:'photo.png',arrayBuffer:async()=>new Uint8Array([7,8]).buffer}]);
    assert.equal(duplicate.inserted[0].path,'attachments/Attachment source.md/photo 1.png','a repeated attachment receives a unique filename');
    assert.equal(attachments.attachmentFolderForNote('Folder/Nested/Topic.md'),'attachments/Folder/Nested/Topic.md');
    assert.throws(()=>attachments.attachmentFolderForNote('../Topic.md'),/路径无效/);
    assert.deepEqual(Array.from(attachments.imagesInFolder(h.p.app,{path:'attachments/Attachment source.md',children:[]}),file=>file.name),['photo 1.png','photo.png']);
    assert.equal(attachments.imagesInFolder(h.p.app,{path:'attachments/Attachment source.md',children:[]}).some(file=>file.extension==='pdf'),false,'folder save selects only image files');
    const nativeWrites=[];
    const nativeFilesystem={writeFile:async options=>nativeWrites.push(options)};
    const saved=await attachments.saveImagesAndroid(h.p.app,attachments.imagesInFolder(h.p.app,'attachments/Attachment source.md'),nativeFilesystem);
    assert.equal(saved.saved.length,2);
    assert.equal(nativeWrites.length,2,'Android writes every image to the public pictures directory');
    assert.equal(nativeWrites[0].directory,'EXTERNAL_STORAGE');
    assert.match(nativeWrites[0].path,/^Pictures\/Vault Relay Mix\//);
    assert.equal(Buffer.from(nativeWrites[0].data,'base64').length,2,'saved images preserve original bytes');
    let attempts=0;
    const partial=await attachments.saveImagesAndroid(h.p.app,attachments.imagesInFolder(h.p.app,'attachments/Attachment source.md'),{writeFile:async()=>{if(++attempts===1)throw Error('denied');}});
    assert.equal(partial.saved.length,1);assert.equal(partial.failed.length,1);
    await assert.rejects(attachments.saveImagesAndroid(h.p.app,attachments.imagesInFolder(h.p.app,'attachments/Attachment source.md'),{writeFile:async()=>{throw Error('permission denied');}}),/permission denied/);
    assert.equal(attachments.isImageFile({path:'Folder.png',children:[]}),false);
    assert.throws(()=>attachments.attachmentFolderForNote('C:/Topic.md'),/路径无效/);
    if(ios){
      const sheet=await attachments.shareImagesWeb(h.p.app,attachments.imagesInFolder(h.p.app,'attachments/Attachment source.md'));
      assert.equal(h.webShares.length,0,'reading bytes does not invoke the iOS share sheet');
      sheet.contentEl.querySelector('button').click();
      assert.equal(h.webShares.length,1,'sharing begins synchronously in the explicit button gesture');
      assert.equal(h.webShares[0].files.length,2);await Promise.resolve();assert(sheet.closed);
    }
    await h.write('Folder/A.md', original);
    await h.write('Folder/Sub/B.md', '# B\nBody B\n');
    await h.write('Other.md', '# Outside\n');
    const modal = mix.openData(h.p, 'Folder'); await modal.opened;
    assert.equal(modal.error, '');
    assert.equal(modal.rows.filter(row => row.kind === 'note').length, 2);
    const note = modal.rows.find(row => row.path === 'Folder/Sub/B.md');
    mix.placeInCategory(modal.rows, note, '新类/子类'); note.order = 1.5;
    modal.rows.push({id: 'empty-category', kind: 'category', title: '待补充', level: 1});
    modal.changed(); await modal.save();
    const catalog = await h.adapter.read('Folder/总目录.md');
    assert(mix.catalogText(modal.rows,'Folder','User introduction\n'+catalog+'User footer\n').startsWith('User introduction\n'));
    assert(mix.catalogText(modal.rows,'Folder','User introduction\n'+catalog+'User footer\n').endsWith('User footer\n'));
    const unchanged=await h.adapter.read('Folder/A.md');
    modal.rows.find(row=>row.path==='Folder/A.md').order=99;modal.changed();modal.close();
    assert.equal(modal.closed,undefined,'cancel with a draft keeps the editor available');
    const prompt=h.p.app.openedModals.at(-1);
    await prompt.contentEl.querySelectorAll('button').find(button=>button.textContent==='继续编辑').click();
    assert.equal(await h.adapter.read('Folder/A.md'),unchanged,'draft does not write');
    await modal.load();
    assert.match(catalog, /此目录由 Data Mix 管理/);
    assert.match(catalog, /\"title\":\"待补充\"/);
    assert.match(catalog, /Folder/);
    const catalogContainer=new mix.MixModal(h.p,'data','Folder').contentEl; await mix.renderDataCatalog(h.p,catalogContainer,'Folder',{sourcePath:'Folder/总目录.md'});
    assert(catalogContainer.querySelector('.vr-note-mix-data-links'));
    assert.equal(catalogContainer.querySelectorAll('a').length,2,'catalog renders note navigation links separately from editor controls');
    assert.equal(mix.frontmatter(await h.adapter.read('Folder/Sub/B.md')).data['顺序'], 1.5);
    assert.equal((await mix.loadData(h.p, 'Folder')).rows.filter(row => row.kind === 'note').length, 2);
    assert(modal.rows.some(row => row.title === '待补充'), 'empty categories survive save and reload');
    const beforeTapOrder=modal.rows.map(row=>row.id).join('|');
    const touchHandle=modal.list.querySelectorAll('.vr-note-mix-drag')[0];
    touchHandle.handlers.pointerdown({button:0,clientX:10,clientY:10,pointerId:7,pointerType:'touch'});
    touchHandle.handlers.pointerup({clientX:10,clientY:10,pointerId:7,pointerType:'touch'});
    assert.equal(modal.rows.map(row=>row.id).join('|'),beforeTapOrder,'a touch tap on the drag handle does not reorder');
    touchHandle.handlers.pointerdown({button:0,clientX:10,clientY:10,pointerId:8,pointerType:'touch'});
    touchHandle.handlers.pointermove({clientX:10,clientY:30,pointerId:8,pointerType:'touch',preventDefault(){}});
    touchHandle.handlers.pointerup({clientX:10,clientY:30,pointerId:8,pointerType:'touch'});
    assert.equal(modal.rows.map(row=>row.id).join('|'),beforeTapOrder,'a page scroll gesture does not reorder');
    const picked = modal.visibleRows();
    const picks=modal.list.querySelectorAll('button').filter(button=>button.attrs['aria-pressed']!==undefined);
    picks[0].handlers.click({});
    picks.at(-1).handlers.click({shiftKey: true});
    assert.equal(modal.selected.size, picked.length, 'Shift selects visible range');
    const rows = [
      {id:'p',kind:'heading',level:1,title:'Parent',body:''},
      {id:'a',kind:'heading',level:2,title:'A',body:'Body A\n'},
      {id:'b',kind:'heading',level:2,title:'B',body:'Body B\n'},
      {id:'q',kind:'heading',level:1,title:'Next',body:''}
    ];
    mix.moveRows(rows, new Set(['a']), 'left');
    assert.deepEqual(normalize(rows.map(row=>[row.id,row.level])), [['p',1],['b',2],['a',1],['q',1]]);
    mix.moveRows(rows, new Set(['a']), 'right');
    assert.equal(rows.find(row=>row.id==='a').level,2);
    const markdown = '---\n"tags": ["x"]\n---\nIntro\n```js\n# Ignored\n```\n<!--\n# Also ignored\n-->\n# First\nBody one\n## Child\nChild body\n# Second\nBody two\n';
    const outline = mix.outline(markdown);
    assert.deepEqual(normalize(outline.rows.map(row=>row.title)), ['First','Child','Second']);
    mix.moveRows(outline.rows, new Set([outline.rows[0].id]), 'down');
    const table = mix.outlineText(outline);
    assert(table.indexOf('# Second') < table.indexOf('# First'));
    assert(table.includes('## Child\nChild body'));
    assert.equal(table.split('```table-mix').length,2);
    assert.equal(mix.outlineText(mix.outline(table)), table, 'repeated saves preserve the directory and body');
    assert.equal(mix.outline('Title\n=====\nBody\n').rows[0].title,'Title');
    const eof=mix.outline('# Heading');eof.rows[0].body='New body';
    assert(mix.outlineText(eof).endsWith('# Heading\nNew body'));
    assert.equal(mix.outline('```md\n# Hidden\n```\n').rows.length,0);
    assert(mix.outlineText(mix.outline('---\n"tags": []\n---')).includes('---\n```table-mix'));
    await h.write('Table.md',markdown);
    h.p.app.workspace.getActiveFile=()=>vault.getAbstractFileByPath('Table.md');
    const tableModal=mix.openTable(h.p); await tableModal.opened;
    tableModal.rows[0].title='Renamed'; tableModal.changed(); await tableModal.save();
    assert.match(await h.adapter.read('Table.md'),/# Renamed\nBody one/);
    assert.equal(mix.openTable(h.p, null), undefined);
    const tocContainer=new mix.MixModal(h.p,'table','Table.md').contentEl;
    await mix.renderTable(h.p,tocContainer,'Table.md');
    assert(tocContainer.querySelector('.vr-note-mix-table-layout'),'Table Mix is rendered inline beside its outline');
    assert.equal(tocContainer.querySelector('.vr-note-mix-inline-editor'),null,'Table Mix controls stay beside the outline without a duplicate editor list');
    assert(tocContainer.querySelectorAll('a').length>0,'outline entries remain clickable navigation links');
    assert(tocContainer.querySelectorAll('button').some(button=>button.textContent==='编辑'),'Table Mix edit action sits beside the directory');
    assert.equal(tocContainer.querySelectorAll('button').filter(button=>String(button.attrs['aria-label']||'').includes('调整')).length,0,'normal directory stays clean; editing controls live in the modal');
    const dataContainer=new mix.MixModal(h.p,'data','Folder').contentEl;
    await mix.renderDataCatalog(h.p,dataContainer,'Folder',{sourcePath:'Folder/总目录.md'});
    assert(dataContainer.querySelector('.vr-note-mix-inline-editor')===null,'Data Mix editor is not permanently embedded in the catalog');
    assert(dataContainer.querySelectorAll('button').some(button=>button.textContent==='编辑'),'Data Mix edit action sits at the top of the catalog');
    const grouped=mix.dataRows([{path:'Folder/A.md',title:'A',category:'分类',order:1},{path:'Folder/B.md',title:'B',category:'',order:2}]);
    assert.equal(grouped.at(-2).title,'未分类','uncategorized group stays at the bottom');
    assert.equal(grouped.at(-1).title,'B','new notes remain under the final uncategorized section');
    const before=await h.adapter.read('Table.md');
    await h.write('Table.md',before+'External change\n');
    await assert.rejects(mix.commit(vault,[{path:'Table.md',before,after:'bad'}]),/变化/);
    assert((await h.adapter.read('Table.md')).endsWith('External change\n'));
    await h.write('Rollback A.md','first'); await h.write('Rollback B.md','second');
    const process=vault.process;
    vault.process=async(file,fn)=>{if(file.path==='Rollback B.md')throw Error('fixture write failure');return process(file,fn);};
    await assert.rejects(mix.commit(vault,[{path:'Rollback A.md',before:'first',after:'changed'}, {path:'Rollback B.md',before:'second',after:'changed'}]),/fixture write failure/);
    assert.equal(await h.adapter.read('Rollback A.md'),'first'); vault.process=process;
    const menu=[];
    h.workspaceEvents.get('file-menu')({addItem(fn){const item={setTitle(value){this.title=value;return this;},setIcon(){return this;},setSection(value){this.section=value;return this;},onClick(fn){this.callback=fn;return this;}};fn(item);menu.push(item);}}, {path:'Folder',children:[]});
    assert.equal(menu[0].title,'打开总目录分类与排序'); assert.equal(menu[0].section,'action');
    let noteMenu=[];h.workspaceEvents.get('file-menu')({addItem(fn){const item={setTitle(value){this.title=value;return this;},setIcon(){return this;},setSection(value){this.section=value;return this;},onClick(fn){this.callback=fn;return this;}};fn(item);noteMenu.push(item);}}, {path:'Folder/A.md',parent:{path:'Folder'}});
    assert.equal(noteMenu[0].title,'打开总目录分类与排序','note context menu also opens its parent folder catalog');
    const attachmentFolderMenu=[];
    h.workspaceEvents.get('file-menu')({addItem(fn){const item={setTitle(value){this.title=value;return this;},setIcon(){return this;},setSection(value){this.section=value;return this;},onClick(fn){this.callback=fn;return this;}};fn(item);attachmentFolderMenu.push(item);}}, {path:'attachments/Attachment source.md',children:[]});
    assert.deepEqual(attachmentFolderMenu.map(item=>item.title),['打开总目录分类与排序','保存所有图片'],'attachment folder menu offers a bulk image save action');
    const imageMenu=[];
    h.workspaceEvents.get('file-menu')({addItem(fn){const item={setTitle(value){this.title=value;return this;},setIcon(){return this;},setSection(value){this.section=value;return this;},onClick(fn){this.callback=fn;return this;}};fn(item);imageMenu.push(item);}}, {path:'attachments/Attachment source.md/photo.png',name:'photo.png',extension:'png',parent:{path:'attachments/Attachment source.md'}});
    assert.equal(imageMenu.at(-1).title,'保存图片','individual image context menu offers single-image save');
    h.p.app.metadataCache={getFirstLinkpathDest:link=>h.p.app.vault.getAbstractFileByPath('attachments/Attachment source.md/'+link)};
    const embeddedImage={closest:()=>null,getAttribute:key=>key==='alt'?'photo.png':null};
    let prevented=false;
    await attachments.openEmbeddedImageMenu(h.p,{target:{closest:()=>embeddedImage},preventDefault(){prevented=true;},stopPropagation(){}},{containerEl:{contains:target=>target===embeddedImage},file:{path:'Attachment source.md'}});
    assert(prevented,'embedded image context menu suppresses the browser menu');
    assert.deepEqual(openedMenus.at(-1).items.map(item=>item.title),['复制图片','保存图片'],'embedded image save preserves existing host actions');
    attachments.addFileMenuItems(h.p,openedMenus.at(-1),h.p.app.vault.getAbstractFileByPath('attachments/Attachment source.md/photo.png'));
    assert.equal(openedMenus.at(-1).items.filter(item=>item.title==='保存图片').length,1,'native file-menu and image hooks share one save action');
    mix.installNoteActions(h.p);
    const leafChange=h.workspaceEvents.get('active-leaf-change'),actions=[];
    leafChange({view:{getViewType:()=> 'markdown',addAction:(icon,title,callback)=>actions.push({icon,title,callback})}});
    assert.deepEqual(actions.map(item=>item.title),['插入附件','生成或编辑 Table Mix','页面缩放','一般设置'],'all note toolbar actions install on Markdown views');
    console.log('PASS '+name+' Data Mix/Table Mix properties, nested moves, catalog, selection, save, stale writes, rollback and folder entry');
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
