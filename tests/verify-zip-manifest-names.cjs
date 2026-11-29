'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { Windows, Mobile, IOS, A, B, host, publish, receive, sha } = require('./test-flow.cjs');

const outerName = 'vaultrelay-package.json';
const contentName = 'vaultrelay-content.json';
const sealedName = 'vaultrelay-sealed.json';
const oldName = 'manifest.json';
const retired = /旧格式增量 ZIP 已停用/;
const inbox = 'VaultRelay-Transfer/inbox/';
const { tools } = Windows.__testing;

function pack(entries) {
  return tools.zipEncode(Array.from(entries, ([name, data]) => ({ name, data })));
}

function withOldName(entries, newName) {
  assert(entries.has(newName));
  assert(!entries.has(oldName));
  return new Map(Array.from(entries, ([key, data]) => [key === newName ? oldName : key, data]));
}

function input(packet, bytes = packet.bytes) {
  return { name: packet.rec.name, size: bytes.length, arrayBuffer: async () => bytes };
}

async function verify(Type, name) {
  const sender = await host(Type, A, 'Sender '+name);
  const receiver = await host(Type, B, 'Receiver '+name);
  await sender.write('Regular.md', 'current package format');
  const packet = await publish(sender);
  const outer = tools.zipDecode(packet.bytes);
  assert(outer.has('sync-inventory.json'));
  const legacyOuter = pack(withOldName(outer, outerName));
  const [contentPath, contentBytes] = Array.from(outer).find(([key]) => key.startsWith('content/'));
  const contentZip = await Type.__testing.zip.loadAsync(contentBytes);
  assert(contentZip.file(contentName));
  assert(!contentZip.file(oldName));
  contentZip.file(oldName, await contentZip.file(contentName).async('uint8array'));
  contentZip.remove(contentName);
  const legacyContent = await contentZip.generateAsync({ type: 'uint8array' });
  const originalContentFile = contentPath.slice('content/'.length);
  const alternateHash = originalContentFile.endsWith('__00000000.zip') ? '11111111' : '00000000';
  const contentFile = originalContentFile.replace(/__[0-9a-f]{8}\.zip$/, '__'+alternateHash+'.zip');
  assert.notEqual(contentFile, originalContentFile);

  await assert.rejects(receiver.p.storeDownloadedZip(input(packet, legacyOuter)), retired);
  await receiver.write(inbox+packet.rec.name, legacyOuter);
  await assert.rejects(Type.__testing.v611.readHistory(receiver.p, inbox+packet.rec.name), retired);
  assert.equal(sha(await receiver.adapter.readBinary(inbox+packet.rec.name)), sha(legacyOuter));
  await receiver.adapter.remove(inbox+packet.rec.name);

  const engine = receiver.p.engine;
  const catalogFile = Type === Windows
    ? path.join(engine.dirs(false).content, contentFile)
    : engine.paths().inbox+'/'+contentFile;
  const relative = Type === Windows
    ? path.relative(receiver.base, catalogFile).split(path.sep).join('/')
    : catalogFile;
  await receiver.write(relative, legacyContent);
  const catalog = await engine.scanCatalog();
  assert(!catalog.packages.some(row => row.name === contentFile));
  assert(!catalog.warnings.some(row => row.file === contentFile));
  assert.equal(sha(await receiver.adapter.readBinary(relative)), sha(legacyContent));
  await receive(receiver, packet);
  assert.equal(sha(await receiver.adapter.readBinary(relative)), sha(legacyContent));
  assert.equal(await receiver.adapter.read('Regular.md'), 'current package format');
  await sender.write(inbox+packet.rec.name, packet.bytes);
  const history = await Type.__testing.v611.readHistory(sender.p, inbox+packet.rec.name);
  assert(history.items.some(item => item.path === 'Regular.md'));

  const sealed = Type.__testing.v70.sealed;
  const card = (await sealed.ownKeys(sender.p)).card;
  await sealed.trust(receiver.p, card, await sealed.fingerprint(card));
  const other = (await sealed.ownKeys(receiver.p)).card;
  await sealed.trust(sender.p, other, await sealed.fingerprint(other));
  const note = 'Private.md';
  await sender.write(note, 'restricted text');
  sender.p.data.v70PrivateNotes = {
    [JSON.stringify([sender.p.data.groupId, A])]: { notes: [note], devices: { [note]: { out:[B], in:[] } } }
  };
  const result = await sealed.make(sender.p, [note]);
  const privateBytes = await sender.adapter.readBinary(result.path);
  const privateEntries = tools.zipDecode(privateBytes);
  const oldPrivate = pack(withOldName(privateEntries, sealedName));
  await assert.rejects(receiver.p.v601ValidateReceivedPackage(result.name, oldPrivate), retired);
  const review = await receiver.p.v601ValidateReceivedPackage(result.name, privateBytes);
  assert.equal(review.report.sealed.items[0].files[0].path, note);
  console.log(`PASS ${name}: new ZIP manifests, old ZIP rejection, retained files, normal receipt and history`);
}

(async () => {
  for (const [Type, name] of [[Windows,'Windows'], [Mobile,'Android'], [IOS,'iPad']]) await verify(Type, name);
})().catch(error => { console.error(error); process.exitCode = 1; });
