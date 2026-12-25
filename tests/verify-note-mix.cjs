'use strict';
const assert = require('node:assert/strict');
const {load, host, publish, receive, A, B} = require('./test-flow.cjs');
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
  addItem(callback){const item={setTitle(value){this.title=value;return this;},setIcon(){return this;},setSection(value){this.section=value;return this;},onClick(fn){this.callback=fn;return this;}};callback(item);this.items.push(item);return this;}
  static forEvent(event){event.preventDefault();if(!event.testMenu){event.testMenu=new TestMenu();event.testMenu.addItem(item=>item.setTitle('复制图片'));}return event.testMenu;}
  showAtMouseEvent(event){this.event=event;}
}
async function fixture(desktop, ios, deviceId=A) {
  const webShares=[];
  const navigator={canShare:()=>true,share:options=>{webShares.push(options);return Promise.resolve();}};
  const P = load(desktop, ios, {browser: !desktop,navigator,obsidian: {...yaml,Menu:TestMenu}});
  const h = await host(P, deviceId, 'Note Mix test');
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
  h.p.app.fileManager={generateMarkdownLink:(file,_source,_subpath,alias)=>'[['+file.name+(alias?'|'+alias:'')+']]'};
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
    assert.match(insertedText,/!\[\[\.attachments\/Attachment source\.md\/photo\.png\]\]/,'images are inserted as embeds in the note-specific folder');
    assert.equal(insertedText,'![[.attachments/Attachment source.md/photo.png]]\n\n[[.attachments/Attachment source.md/slides.pdf|📎 slides.pdf]]','one blank line between preview and clickable attachment item');
    assert.equal((await h.adapter.read('.attachments/Attachment source.md/photo.png')).length,3,'attachment bytes are written through the vault');
    assert.equal(attachments.hiddenAttachmentPath('.attachments/Attachment source.md/photo.png'),'.attachments/Attachment source.md/photo.png');
    assert.equal(attachments.hiddenAttachmentPath('.attachments/../outside.png'),'','hidden attachment previews reject parent traversal');
    const hiddenImagePath='.attachments/Attachment source.md/photo.png', hiddenClassSet=new Set(['internal-embed','mod-empty-attachment','file-embed']);
    const hiddenEmbed={isConnected:true,dataset:{},attrs:{src:hiddenImagePath},classList:{remove(...values){values.forEach(value=>hiddenClassSet.delete(value));},add(...values){values.forEach(value=>hiddenClassSet.add(value));}},getAttribute(key){return this.attrs[key]||null;},replaceChildren(...children){this.children=children;}};
    const fakeImage={dataset:{},events:{},addEventListener(name,fn){this.events[name]=fn;},set src(value){this.url=value;}};
    const fakeDocument={defaultView:{URL:{createObjectURL:()=> 'blob:hidden-attachment',revokeObjectURL(){}},Blob},createElement:name=>{assert.equal(name,'img');return fakeImage;}};
    const hiddenRoot={ownerDocument:fakeDocument,querySelectorAll:()=>[hiddenEmbed]};
    assert.equal(await attachments.renderHiddenAttachmentEmbeds(h.p,hiddenRoot),1,'hidden image embeds are read from the adapter and rendered without Obsidian index entries');
    assert.equal(hiddenEmbed.children[0],fakeImage);
    assert.equal(fakeImage.dataset.vrHiddenAttachmentPath,hiddenImagePath);
    assert(hiddenClassSet.has('image-embed')&&hiddenClassSet.has('is-loaded'));
    const duplicate=await attachments.copyAndInsert(h.p.app,editor,'Attachment source.md',[{name:'photo.png',arrayBuffer:async()=>new Uint8Array([7,8]).buffer}]);
    assert.equal(duplicate.inserted[0].path,'.attachments/Attachment source.md/photo 1.png','a repeated attachment receives a unique filename');
    assert.equal(attachments.attachmentFolderForNote('Folder/Nested/Topic.md'),'Folder/.attachments/Nested/Topic.md');
    assert.throws(()=>attachments.attachmentFolderForNote('../Topic.md'),/路径无效/);
    assert.deepEqual([...attachments.attachmentRoots([
      {path:'.attachments/根笔记.md/a.jpg'},
      {path:'课程/.attachments/语文.md/b.png'},
      {path:'课程/.attachments/语文.md/子目录/c.jpg'},
      {path:'attachments/旧目录/d.jpg'}
    ])].sort(),['.attachments','课程/.attachments']);
    if(name==='Android'){
      await h.write('课程/.attachments/语文.md/b.png','image');
      let onReady;const vaultEvents={};
      const app={vault:{...vault,
        getAllLoadedFiles:()=>[{path:'课程/.attachments',children:[]},{path:'课程/.attachments/语文.md/b.png'}],
        on:(event,callback)=>{vaultEvents[event]=callback;return {};}
      },workspace:{onLayoutReady:callback=>{onReady=callback;}}};
      const plugin={app,registerEvent(){}};
      attachments.installAndroidNomedia(plugin);await onReady();
      assert.equal(await h.adapter.read('课程/.attachments/.nomedia'),'','Android startup creates a local media-scan exclusion marker at each per-vault attachment root');
      await h.write('其他库/.attachments/照片.md/new.jpg','image');
      await vaultEvents.create({path:'其他库/.attachments/照片.md/new.jpg'});
      assert.equal(await h.adapter.read('其他库/.attachments/.nomedia'),'','new or imported attachment paths receive a marker at their own attachment root');
      await h.write('移动库/.attachments/照片.md/moved.jpg','image');
      await vaultEvents.rename({path:'移动库/.attachments/照片.md/moved.jpg'});
      assert.equal(await h.adapter.read('移动库/.attachments/.nomedia'),'','renamed or relocated attachments also receive a marker');
      assert.equal(await h.adapter.exists('.attachments/.nomedia'),false,'marker is scoped to attachment roots that exist');
      const packagePreview=await h.p.engine.previewUpload();
      assert(!packagePreview.ready.some(item=>item.path.split('/').at(-1)==='.nomedia'),'local Android media markers are excluded from outgoing sync packages');
      assert(packagePreview.ready.some(item=>item.path==='.attachments/Attachment source.md/photo.png'),'real files inside hidden attachment folders remain synchronized');
    }else{
      assert.equal(await attachments.ensureAndroidNomedia(h.p,'.attachments'),false,'desktop and iOS do not create Android media-scan markers');
    }
    await h.write('资料/会议/测试.md','# Scope\n');
    const business=await attachments.copyAndInsert(h.p.app,editor,'资料/会议/测试.md',[{name:'photo.png',arrayBuffer:async()=>new Uint8Array([7,0]).buffer}]);
    assert.equal(business.inserted[0].path,'资料/.attachments/会议/测试.md/photo.png');
    assert.equal(insertedText,'![[资料/.attachments/会议/测试.md/photo.png]]','short-name setting cannot make links ambiguous across folders');
    assert.equal(await h.adapter.exists('.attachments/资料/会议/测试.md/photo.png'),false);
    const wikiLink=h.p.app.fileManager.generateMarkdownLink;
    h.p.app.fileManager.generateMarkdownLink=file=>'[]('+file.name+')';
    await attachments.copyAndInsert(h.p.app,editor,'资料/会议/测试.md',[{name:'report (draft).pdf',arrayBuffer:async()=>new Uint8Array([2,4]).buffer}]);
    const markdownPath=['资料','.attachments','会议','测试.md'].map(encodeURIComponent).join('/')+'/report%20%28draft%29.pdf';
    assert.equal(insertedText,'[📎 report (draft).pdf](../../'+markdownPath+')','Markdown-style links retain the file label and encode the explicit path');
    h.p.app.fileManager.generateMarkdownLink=wikiLink;
    assert.deepEqual(Array.from(attachments.imagesInFolder(h.p.app,{path:'.attachments/Attachment source.md',children:[]}),file=>file.name),['photo 1.png','photo.png']);
    assert.equal(attachments.imagesInFolder(h.p.app,{path:'.attachments/Attachment source.md',children:[]}).some(file=>file.extension==='pdf'),false,'folder save selects only image files');
    const nativeWrites=[];
    const nativeFilesystem={writeFile:async options=>nativeWrites.push(options)};
    const saved=await attachments.saveImagesAndroid(h.p.app,attachments.imagesInFolder(h.p.app,'.attachments/Attachment source.md'),nativeFilesystem);
    assert.equal(saved.saved.length,2);
    assert.equal(nativeWrites.length,2,'Android writes every image to the public pictures directory');
    assert.equal(nativeWrites[0].directory,'EXTERNAL_STORAGE');
    assert.match(nativeWrites[0].path,/^Pictures\/Vault Relay Mix\//);
    assert.equal(Buffer.from(nativeWrites[0].data,'base64').length,2,'saved images preserve original bytes');
    let attempts=0;
    const partial=await attachments.saveImagesAndroid(h.p.app,attachments.imagesInFolder(h.p.app,'.attachments/Attachment source.md'),{writeFile:async()=>{if(++attempts===1)throw Error('denied');}});
    assert.equal(partial.saved.length,1);assert.equal(partial.failed.length,1);
    await assert.rejects(attachments.saveImagesAndroid(h.p.app,attachments.imagesInFolder(h.p.app,'.attachments/Attachment source.md'),{writeFile:async()=>{throw Error('permission denied');}}),/permission denied/);
    assert.equal(attachments.isImageFile({path:'Folder.png',children:[]}),false);
    assert.throws(()=>attachments.attachmentFolderForNote('C:/Topic.md'),/路径无效/);
    if(ios){
      const sheet=await attachments.shareImagesWeb(h.p.app,attachments.imagesInFolder(h.p.app,'.attachments/Attachment source.md'));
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
    assert.equal(mix.catalogText(modal.rows,'Folder','User introduction\n'+catalog+'User footer\n'),catalog,'catalog saves retain only the index');

    const header='---\n"aliases": ["Index"]\n---\n';
    const contaminated=header+'![[../attachments/欢迎.md/old.png]]'+catalog+'\n![remote](https://example.test/image.png)\n[附件](../attachments/欢迎.md/file.pdf)\nCopied note body\n';
    const clean=header+catalog;
    assert.equal(mix.pureCatalogText(contaminated,'Folder/总目录.md'),clean,'old embeds and body are removed while metadata and category layout survive');
    assert.equal(mix.pureCatalogText(clean,'Folder/总目录.md'),clean,'catalog cleanup is idempotent');
    assert.equal(mix.pureCatalogText(contaminated,'Other/总目录.md'),null,'a catalog with a different owning folder is preserved');
    assert.equal(mix.pureCatalogText('![[photo.png]]','Personal/总目录.md'),null,'an ordinary note with the same name is preserved');
    const crlf=clean.replaceAll('\n','\r\n');
    assert.equal(mix.pureCatalogText(crlf,'Folder/总目录.md'),crlf,'catalog cleanup retains CRLF and frontmatter');
    await h.write('attachments/欢迎.md/original.png','original-image-bytes');
    await h.write('attachments/欢迎.md/notes.md','# Markdown attachment\n');
    await h.write('Folder/attachments/A.md/附加说明.md','# Business attachment\n');
    assert(!(await mix.loadData(h.p,'Folder')).rows.some(row=>row.path==='Folder/attachments/A.md/附加说明.md'),'excluded in a business catalog');
    await h.write('欢迎.md','# Welcome\n![[attachments/欢迎.md/original.png]]\n');
    const welcomeBefore=await h.adapter.read('欢迎.md');
    const imageBefore=await h.adapter.readBinary('attachments/欢迎.md/original.png');
    const catalogEvents=new Map(),startup=[],unload=[];
    const observedVault=Object.create(vault);
    observedVault.on=(type,callback)=>{catalogEvents.set(type,callback);return {};};
    let catalogWrites=0;
    const catalogProcess=vault.process;
    observedVault.process=async(file,transform)=>{catalogWrites++;return catalogProcess(file,transform);};
    const catalogPlugin={app:{vault:observedVault,workspace:{onLayoutReady:callback=>startup.push(callback)}},registerEvent(){},register:callback=>unload.push(callback)};
    const settled=async()=>{
      for(let attempt=0;attempt<80;attempt++){
        if(await h.adapter.read('Folder/总目录.md')===clean)return;
        await new Promise(resolve=>setTimeout(resolve,5));
      }
      assert.fail('catalog normalization did not finish');
    };
    await h.write('Folder/总目录.md',contaminated);
    mix.installPureCatalogs(catalogPlugin);
    startup[0]();await settled();
    assert.equal(catalogWrites,1,'startup normalizes an old mixed catalog once');
    assert.equal(await h.adapter.read('欢迎.md'),welcomeBefore,'cleanup preserves the owner note and its image reference');
    assert.deepEqual(await h.adapter.readBinary('attachments/欢迎.md/original.png'),imageBefore,'cleanup preserves the original image bytes');
    assert(!(await mix.loadData(h.p,'')).rows.some(row=>row.kind==='note'&&row.path.startsWith('attachments/')),'Markdown attachments do not become catalog notes');
    await assert.rejects(attachments.copyAndInsert(h.p.app,editor,'Folder/总目录.md',[{name:'blocked.png',arrayBuffer:async()=>new Uint8Array([4]).buffer}]),/总目录仅用于/);
    assert.equal(await h.adapter.exists('Folder/attachments/总目录.md/blocked.png'),false,'inserting into the index is rejected before copying bytes');
    const indexBefore=await h.adapter.read('Folder/总目录.md');
    const indexMtime=(await h.adapter.stat('Folder/总目录.md')).mtime;
    let active=true,wrongEditorWrites=0;
    const switchEditor={getCursor:()=>({line:0,ch:0}),replaceRange:()=>wrongEditorWrites++};
    await attachments.copyAndInsert(h.p.app,switchEditor,'欢迎.md',[{name:'late.png',arrayBuffer:async()=>{active=false;return new Uint8Array([9,8,7]).buffer;}}],()=>active);
    assert.equal(wrongEditorWrites,0,'switching views during a file read cannot insert into the new note');
    assert.match(await h.adapter.read('欢迎.md'),/!\[\[\.attachments\/欢迎\.md\/late\.png\]\]/,'a late result is inserted in the original owner note');
    assert.equal(await h.adapter.read('Folder/总目录.md'),indexBefore);
    assert.equal((await h.adapter.stat('Folder/总目录.md')).mtime,indexMtime,'adding an image leaves the index file untouched');
    const image=vault.getAbstractFileByPath('.attachments/欢迎.md/late.png');
    for(const type of ['create','modify','rename'])catalogEvents.get(type)(image);
    catalogEvents.get('modify')(vault.getAbstractFileByPath('欢迎.md'));
    await new Promise(resolve=>setTimeout(resolve,25));
    assert.equal(catalogWrites,1,'attachment and owner-note changes never write the catalog');
    for(const type of ['create','modify','rename']){
      await h.write('Folder/总目录.md',contaminated);
      catalogEvents.get(type)(vault.getAbstractFileByPath('Folder/总目录.md'));
      await settled();
    }
    assert.equal(catalogWrites,4,'created, imported/replaced, and renamed catalogs receive the same cleanup');
    catalogPlugin.engine={busy:true};
    await h.write('Folder/总目录.md',contaminated);
    catalogEvents.get('modify')(vault.getAbstractFileByPath('Folder/总目录.md'));
    await new Promise(resolve=>setTimeout(resolve,35));
    assert.equal(await h.adapter.read('Folder/总目录.md'),contaminated,'import byte verification holds index cleanup');
    catalogPlugin.engine.busy=false;
    await settled();
    await h.write('Folder/总目录.md',contaminated);
    const racingProcess=observedVault.process;
    observedVault.process=async(file,transform)=>{
      await h.write(file.path,contaminated.replace('"待补充"','"并发分类"'));
      return racingProcess(file,transform);
    };
    await mix.normalizeCatalog(observedVault,vault.getAbstractFileByPath('Folder/总目录.md'));
    assert.match(await h.adapter.read('Folder/总目录.md'),/并发分类/,'cleanup keeps a category changed while it was waiting for the file');
    observedVault.process=racingProcess;
    await h.write('Folder/总目录.md',clean);
    const pureContainer=new mix.MixModal(h.p,'data','Folder').contentEl;
    await mix.renderDataCatalog(h.p,pureContainer,'Folder',{sourcePath:'Folder/总目录.md'});
    assert.equal(pureContainer.querySelectorAll('img').length,0);
    assert.equal(pureContainer.querySelectorAll('a').length,2,'the index displays note links without attachment entries');
    assert(!pureContainer.textContent.includes('Copied note body'));
    unload.forEach(dispose=>dispose());
    const unchanged=await h.adapter.read('Folder/A.md');
    modal.rows.find(row=>row.path==='Folder/A.md').order=99;modal.changed();modal.close();
    assert.equal(modal.closed,undefined,'cancel with a draft keeps the editor available');
    const prompt=h.p.app.openedModals.at(-1);
    await prompt.contentEl.querySelectorAll('button').find(button=>button.textContent==='继续编辑').click();
    assert.equal(await h.adapter.read('Folder/A.md'),unchanged,'draft does not write');
    await modal.load();
    assert.match(catalog, /```data-mix/);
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
    const sectionModel=mix.outline('# Plane\nIntro\n## Triangles\n![[drawing.png]]\n### Proof\nBody and [[note]].\n# Space\nText\n## Prisms\nOriginal');
    const [,triangle,proof,space]=sectionModel.rows;
    assert.equal(mix.dropRows(sectionModel.rows,new Set([triangle.id,proof.id]),{id:space.id,placement:'inside'}),true);
    const relocated=mix.outlineText(sectionModel);
    assert(relocated.endsWith('# Space\nText\n## Prisms\nOriginal\n## Triangles\n![[drawing.png]]\n### Proof\nBody and [[note]].\n'));
    const deep=mix.outline('###### Deep\n# Top\n## Child\n');
    assert.equal(mix.dropRows(deep.rows,new Set(['heading:1']),{id:'heading:0',placement:'inside'}),false,'never exceed H6');
    const indices=mix.outline('# Before\n## Child\n# After\n');
    mix.dropRows(indices.rows,new Set(['heading:2']),{id:'heading:0',placement:'after'});
    assert.deepEqual(normalize(indices.rows.map(x=>x.title)),['Before','Child','After']);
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
    h.workspaceEvents.get('file-menu')({addItem(fn){const item={setTitle(value){this.title=value;return this;},setIcon(){return this;},setSection(value){this.section=value;return this;},onClick(fn){this.callback=fn;return this;}};fn(item);attachmentFolderMenu.push(item);}}, {path:'.attachments/Attachment source.md',children:[]});
    assert.deepEqual(attachmentFolderMenu.map(item=>item.title),['打开总目录分类与排序','保存所有图片'],'attachment folder menu offers a bulk image save action');
    for(const path of ['.attachments','课程/.attachments','课程/.attachments/语文.md','attachments','资料/attachments','资料/attachments/会议/测试.md','资料/附件','资料/附件/相片','资料/旧分组/attachments']){
      const offered=new TestMenu();attachments.addFileMenuItems(h.p,offered,{path,children:[]});
      assert.deepEqual(offered.items.map(item=>item.title),['保存所有图片'],path);
    }
    const notAttachment=new TestMenu();attachments.addFileMenuItems(h.p,notAttachment,{path:'资料/attachments-old',children:[]});assert.equal(notAttachment.items.length,0);
    for(const path of ['资料/附件/a.JPG','资料/attachments/会议/测试.md/a.JPG','目录外/a.JPG']){
      const offered=new TestMenu();attachments.addFileMenuItems(h.p,offered,{path,extension:'JPG'});
      assert(offered.items.some(item=>item.title==='保存图片'),path);
    }
    const imageMenu=[];
    const setIcon=()=>({});
    h.workspaceEvents.get('file-menu')({addItem(fn){const item={setTitle(value){this.title=value;return this;},setIcon(){return this;},setSection(value){this.section=value;return this;},onClick(fn){this.callback=fn;return this;}};fn(item);imageMenu.push(item);}}, h.p.app.vault.getAbstractFileByPath('.attachments/Attachment source.md/photo.png'));
    assert(imageMenu.some(item=>item.title==='保存图片'),'single-image menu offers save');
    h.p.app.metadataCache={getFirstLinkpathDest:link=>h.p.app.vault.getAbstractFileByPath('.attachments/Attachment source.md/'+link)};
    h.p.app.vault.getResourcePath=file=>'app://vault/'+file.path;
    const embeddedImage={currentSrc:'app://vault/.attachments/Attachment source.md/photo.png?v=1',closest:()=>null,getAttribute:key=>key==='alt'?'photo.png':null};
    assert.equal(attachments.resolveEmbeddedImage(h.p.app,{...embeddedImage,currentSrc:'https://example.invalid/photo.png'},'Attachment source.md'),null,'external image with a matching alt cannot target a local attachment');
    let prevented=false;
    await attachments.openEmbeddedImageMenu(h.p,{target:{closest:()=>embeddedImage},preventDefault(){prevented=true;},stopPropagation(){}},{containerEl:{contains:target=>target===embeddedImage},file:{path:'Attachment source.md'}});
    assert(prevented,'embedded image context menu suppresses the browser menu');
    assert.deepEqual(openedMenus.at(-1).items.map(item=>item.title),['复制图片','保存图片','编辑图片'],'embedded image save preserves existing host actions');
    attachments.addFileMenuItems(h.p,openedMenus.at(-1),h.p.app.vault.getAbstractFileByPath('.attachments/Attachment source.md/photo.png'));
    assert.equal(openedMenus.at(-1).items.filter(item=>item.title==='保存图片').length,1,'native file-menu and image hooks share one save action');
    assert.equal(openedMenus.at(-1).items.filter(item=>item.title==='编辑图片').length,1,'each menu has only one edit action');
    const cleanup=[],actions=[];
    h.p.register=dispose=>cleanup.push(dispose);
    const view={getViewType:()=> 'markdown',addAction(icon,title,callback){
      const action={icon,title,callback,remove(){actions.splice(actions.indexOf(action),1);}};
      actions.push(action);
      return action;
    }};
    h.p.app.workspace.iterateAllLeaves=visit=>visit({view});
    const nativeAction=view.addAction('book','阅读视图',()=>{});
    const expected=['阅读视图','插入附件','生成或编辑 Table Mix','搜索笔记与附件','一般设置'];
    for(let cycle=0;cycle<2;cycle++){
      mix.installNoteActions(h.p);
      h.workspaceEvents.get('active-leaf-change')({view});
      assert.deepEqual(actions.map(item=>item.title),expected,'each view gets one set of plugin actions');
      cleanup.splice(0).forEach(dispose=>dispose());
      assert.deepEqual(actions,[nativeAction],'unloading removes only plugin actions from the existing view');
    }

    const names=['sub','B.md','pic.png','A.md','Free.md'],cache={'B.md':'2.5','A.md':1};
    const entries=names.map(name=>({file:{name,extension:name.split('.')[1]}}));
    const explorer={getSortedFolderItems:()=>entries,requestSort(){}};
    const callbacks=[],workspace={getLeavesOfType:()=>[{view:explorer}],on:()=>({})};
    const p={data:{v606Options:{followCatalogOrder:false}},app:{workspace,metadataCache:{getFileCache:f=>({frontmatter:{'顺序':cache[f.name]}}),on:()=>({})}},register:fn=>callbacks.push(fn),registerEvent(){}};
    const native=explorer.getSortedFolderItems;mix.installExplorerOrder(p);assert.equal(explorer.getSortedFolderItems,native);
    p.data.v606Options.followCatalogOrder=true;p._vrExplorerOrder.refresh();
    assert.deepEqual(normalize(explorer.getSortedFolderItems().map(i=>i.file.name)),['sub','A.md','pic.png','B.md','Free.md']);
    p.data.v606Options.followCatalogOrder=false;p._vrExplorerOrder.refresh();assert.equal(explorer.getSortedFolderItems,native);
    callbacks.forEach(fn=>fn());
    const sender=await fixture(desktop,ios,B);
    const incomingFolder='Imported',incomingNote=incomingFolder+'/欢迎.md',incomingIndex=incomingFolder+'/总目录.md';
    const incomingImage='attachments/'+incomingNote+'/photo.png';
    await sender.write(incomingNote,'# Owner\n![image]('+incomingImage+')\n');
    await sender.write(incomingImage,'original-package-image');
    const incomingRows=(await sender.mix.loadData(sender.p,incomingFolder)).rows;
    const incomingClean=sender.mix.catalogText(incomingRows,incomingFolder,'');
    await sender.write(incomingIndex,'![copied]('+incomingImage+')\n'+incomingClean);
    const liveEvents=new Map();
    vault.on=(type,callback)=>{const listeners=liveEvents.get(type)||[];listeners.push(callback);liveEvents.set(type,listeners);return {};};
    const emit=(type,file)=>{for(const listener of liveEvents.get(type)||[])listener(file);};
    const createNote=vault.create,modifyNote=vault.modify,createBinary=vault.createBinary,modifyBinary=vault.modifyBinary,processNote=vault.process;
    vault.create=async(path,text)=>{const file=await createNote(path,text);emit('create',file);return file;};
    vault.modify=async(file,text)=>{if(modifyNote)await modifyNote(file,text);else await h.adapter.write(file.path,text);emit('modify',file);};
    vault.createBinary=async(path,bytes)=>{const file=await createBinary(path,bytes);emit('create',file);return file;};
    vault.modifyBinary=async(file,bytes)=>{await modifyBinary(file,bytes);emit('modify',file);};
    vault.process=async(file,transform)=>{await processNote(file,transform);emit('modify',file);};
    mix.installPureCatalogs(h.p);
    const packet=await publish(sender);
    await receive(h,packet);
    for(let attempt=0;attempt<100&&await h.adapter.read(incomingIndex)!==incomingClean;attempt++)await new Promise(resolve=>setTimeout(resolve,10));
    assert.equal(await h.adapter.read(incomingIndex),incomingClean,'confirmed ZIP imports normalize a mixed catalog after hash verification');
    assert.equal(await h.adapter.read(incomingNote),await sender.adapter.read(incomingNote),'ZIP import preserves the owner body and image link');
    assert.deepEqual(await h.adapter.readBinary(incomingImage),await sender.adapter.readBinary(incomingImage),'ZIP import preserves the original attachment');
    console.log('PASS '+name+' pure-index ZIP import, original note/image retention and delayed cleanup');
    const copy=h.p.constructor.__testing.v5215,tools=h.p.constructor.__testing.tools;
    const copyFolder='Copied',copyNote=copyFolder+'/欢迎.md',copyIndex=copyFolder+'/总目录.md';
    const copyImage='attachments/'+copyNote+'/photo.png';
    const copyBody='# Copied owner\n![image]('+copyImage+')\n';
    await sender.write(copyNote,copyBody);
    await sender.write(copyImage,'original-copy-image');
    const copyClean=mix.catalogText((await sender.mix.loadData(sender.p,copyFolder)).rows,copyFolder,'');
    const copyMixed='![copied]('+copyImage+')\n'+copyClean;
    const copyItems=[];
    for(const [path,text] of [[copyIndex,copyMixed],[copyNote,copyBody],[copyImage,'original-copy-image']]){
      const bytes=new TextEncoder().encode(text);
      copyItems.push({path,bytes,sha256:await tools.sha256(bytes)});
    }
    const decoded=await copy.decodeCopy(await copy.encodeCopy(copyItems));
    const target=copy.currentTarget(h.p),readCopy=target.read;
    target.read=async path=>{await new Promise(resolve=>setTimeout(resolve,20));return readCopy(path);};
    const plan=await copy.copyPlan(decoded,target,'');
    const copied=await copy.applyCopy(plan,target);
    assert.deepEqual(normalize(copied.errors),[],'index cleanup must wait for copy readback verification');
    assert.deepEqual(Array.from(copied.written),[copyIndex,copyNote,copyImage]);
    for(let attempt=0;attempt<100&&await h.adapter.read(copyIndex)!==copyClean;attempt++)await new Promise(resolve=>setTimeout(resolve,10));
    assert.equal(await h.adapter.read(copyIndex),copyClean,'copied mixed indexes become pure after verification');
    assert.equal(await h.adapter.read(copyNote),copyBody,'copy retains the original owner note');
    assert.deepEqual(await h.adapter.readBinary(copyImage),await sender.adapter.readBinary(copyImage),'copy retains image bytes');
    console.log('PASS '+name+' pure-index VR-Copy import and original note/image retention');
    const ordinaryFolder='Ordinary',ordinaryNote=ordinaryFolder+'/欢迎.md',ordinaryIndex=ordinaryFolder+'/总目录.md';
    const ordinaryImage='attachments/'+ordinaryNote+'/photo.png';
    const ordinaryBody='# Ordinary owner\n![image]('+ordinaryImage+')\n';
    await sender.write(ordinaryNote,ordinaryBody);
    const ordinaryClean=mix.catalogText((await sender.mix.loadData(sender.p,ordinaryFolder)).rows,ordinaryFolder,'');
    const ordinaryMixed='![copied]('+ordinaryImage+')\n'+ordinaryClean;
    const archive=new h.p.constructor.__testing.zip();
    archive.file(ordinaryIndex,ordinaryMixed);
    archive.file(ordinaryNote,ordinaryBody);
    archive.file(ordinaryImage,'original-ordinary-image');
    const raw=await archive.generateAsync({type:'arraybuffer'});
    const report=await h.p.constructor.__testing.importer.inspect({name:'notes.zip',size:raw.byteLength,arrayBuffer:async()=>raw},{plugin:h.p,app:h.p.app,desktop});
    const ordinaryResult=await h.p.applyOther(report);
    assert.equal(ordinaryResult.added,3);
    assert.equal(h.p._dataMixImporting,0,'successful imports release the cleanup hold');
    const history=h.p.data.v5215ImportHistory[0];
    assert(history.items.some(item=>item.path===ordinaryIndex),'original imported bytes are journaled before index cleanup');
    for(let attempt=0;attempt<100&&await h.adapter.read(ordinaryIndex)!==ordinaryClean;attempt++)await new Promise(resolve=>setTimeout(resolve,10));
    assert.equal(await h.adapter.read(ordinaryIndex),ordinaryClean,'ordinary ZIP imports normalize old mixed indexes');
    assert.equal(await h.adapter.read(ordinaryNote),ordinaryBody,'ordinary ZIP imports retain note references');
    assert.equal(await h.adapter.read(ordinaryImage),'original-ordinary-image','ordinary ZIP imports retain attachments');
    await assert.rejects(mix.withCatalogCleanupPaused(h.p,async()=>{throw Error('import failed');}),/import failed/);
    assert.equal(h.p._dataMixImporting,0,'failed imports release the cleanup hold');
    console.log('PASS '+name+' pure-index ordinary ZIP import and verified import journal');


    console.log('PASS '+name+' Data Mix/Table Mix properties, nested moves, catalog, selection, save, stale writes, rollback and folder entry');
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
