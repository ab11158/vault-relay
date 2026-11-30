'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');

module.exports = async ({host, picked, first, NOTE}) => {
  const root = path.resolve(__dirname, '..');
  const record = JSON.parse(fs.readFileSync(path.join(root, 'REVIEW-BASELINE.json'), 'utf8'));
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
  const versions = JSON.parse(fs.readFileSync(path.join(root, 'versions.json'), 'utf8'));
  assert.equal(record.version, '9.0.0');
  assert.equal(manifest.id, 'vault-relay-mix');
  assert.equal(manifest.name, 'Vault Relay Mix');
  assert.equal(manifest.version, '9.18.0');
  assert(!/obsidian/i.test(manifest.description), 'manifest description must omit the host application name');
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  assert.equal(versions[manifest.version], manifest.minAppVersion);
  assert.equal(manifest.isDesktopOnly, false);
  for (const [file, expected] of Object.entries(record.unchangedFiles)) {
    if(['main.js','scripts/build.cjs','ORIGINAL-SYNC-SOURCE.json'].includes(file))continue;
    const bytes = fs.readFileSync(path.join(root, file));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), expected,
      `${file} must remain byte-identical to the passed 0.10.0 baseline`);
  }
  assert.equal(record.unchangedFiles['main.js'],
    '3daf8e8c289e1da4a74d73b84b6f6075b8eeca974b52a46240db84a275f252a9');
  for (const directory of ['src', 'vendor']) {
    for (const file of fs.readdirSync(path.join(root, directory))) {
      assert(Object.hasOwn(record.unchangedFiles, `${directory}/${file}`)||
        ['src/original-batch.js','src/batch-adapter.js','src/original-overlap.js','src/overlap-adapter.js','src/original-helpers.js','src/helpers-adapter.js','src/original-temp-stage.js','src/temp-stage-adapter.js','src/original-desktop-pack.js','src/desktop-pack-adapter.js','src/original-history-writers.js','src/history-write-adapter.js','src/original-download-discovery.js','src/download-experiment.js','src/review-sealed.js','src/review-experiment.js','src/advanced-original.js','src/advanced-runtime.js'].includes(`${directory}/${file}`),
        'only the recorded batch additions may extend the passed source');
    }
  }

  const previous = {
    groupId:'vg-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', deviceId:'vr-bbbbbbbbbbbbbbbb',
    deviceShortName:'Red1', groupShortName:'Loc1', groupName:'Existing local group',
    v73Identity:{publicId:'existing-local-public-id', privateKey:'test-sentinel-not-a-real-key'},
    v71Devices:{existing:[{id:'vr-cccccccccccccccc', trusted:true, name:'Existing peer'}]},
    cloudDirectoryTarget:{groupId:'vg-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', space:'main', path:'/Existing/Upload'},
    downloadDirectoryTarget:{groupId:'vg-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', space:'synchronization', path:'/Existing/Download'},
    privateNotes:{'private.md':{mode:'restricted', allowed:['vr-cccccccccccccccc']}},
    keep:{arbitrary:{nested:true}},
  };
  const store = {value:structuredClone(previous), saves:[]};
  const receiver = await host(store);
  assert.equal(store.saves.length, 0, 'loading the existing plugin ID must not rewrite its settings');
  assert.equal(receiver.plugin.commands.size, 12, 'the eleven passed commands and console are exposed');
  await receiver.plugin.importArchive(picked(first));
  assert(receiver.files.has(NOTE));
  await receiver.plugin.exportArchive();
  for (const [key, value] of Object.entries(previous)) {
    assert.deepEqual(store.value[key], value, `existing ${key} must survive signed import and export`);
  }
  const experimentKeys = ['lastImportedSync', 'sharedInfoExperiment', 'signedIdentityExperiment'];
  assert.deepEqual(Object.keys(store.value).filter(key => !Object.hasOwn(previous, key)).sort(), experimentKeys.sort());
  receiver.plugin.cleanup();
  const reloaded = await host(store, receiver.files);
  for (const [key, value] of Object.entries(previous)) {
    assert.equal(JSON.stringify(reloaded.plugin.data[key]), JSON.stringify(value), `${key} must survive reload`);
  }

  const before = receiver.writes.length;
  const saved = JSON.stringify(store.value);
  const saves = store.saves.length;
  for (const destination of ['.obsidian/plugins/vault-relay-mix/main.md', '.obsidian/plugins/vault-relay-mix/main.js', '.obsidian/plugins/vault-relay-mix/manifest.json']) {
    await assert.rejects(reloaded.plugin.writeOriginalMarkdown(destination, new TextEncoder().encode('blocked')));
  }
  reloaded.plugin.app.vault.configDir = 'MyConfig';
  await assert.rejects(reloaded.plugin.writeOriginalMarkdown('MyConfig/plugins/vault-relay-mix/main.md', new TextEncoder().encode('blocked')));
  assert.equal(reloaded.writes.length, 0, 'configuration/plugin paths must be rejected before writing');
  assert.equal(receiver.writes.length, before);
  assert.equal(JSON.stringify(store.value), saved);
  assert.equal(store.saves.length, saves, 'rejected plugin destinations must not update sync metadata');
  reloaded.plugin.cleanup();
  console.log('PASS existing entry: preserved baseline source and three commands, 9.5.0 batch entry, local settings and plugin-directory guards');
};
