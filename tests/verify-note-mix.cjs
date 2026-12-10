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
async function fixture(desktop, ios) {
  const P = load(desktop, ios, {browser: !desktop, obsidian: yaml});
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
  vault.process = async (file, fn) => h.adapter.write(file.path, fn(await h.adapter.read(file.path)));
  h.p.app.workspace.getLeaf = () => ({openFile: async file => {h.opened = file.path;}});
  return {...h, mix: P.__testing.noteMix, vault};
}
(async () => {
  for (const [name, desktop, ios] of [['Windows', true, false], ['Android', false, false], ['iPad', false, true]]) {
    const h = await fixture(desktop, ios), {mix, vault} = h;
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
    assert.match(catalog, /Folder\/Sub\/B\|B/);
    assert.match(catalog, /# 待补充/);
    assert.equal(mix.frontmatter(await h.adapter.read('Folder/Sub/B.md')).data['顺序'], 1.5);
    assert.equal((await mix.loadData(h.p, 'Folder')).rows.filter(row => row.kind === 'note').length, 2);
    assert(modal.rows.some(row => row.title === '待补充'), 'empty categories survive save and reload');
    const picked = modal.visibleRows();
    modal.list.querySelectorAll('button').find(button => button.textContent === picked[0].title).handlers.click({});
    const last = modal.list.querySelectorAll('button').find(button => button.textContent === picked.at(-1).title);
    last.handlers.click({shiftKey: true});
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
    assert.equal(menu[0].title,'创建总目录分类与排序（文件夹）'); assert.equal(menu[0].section,'action');
    console.log('PASS '+name+' Data Mix/Table Mix properties, nested moves, catalog, selection, save, stale writes, rollback and folder entry');
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
