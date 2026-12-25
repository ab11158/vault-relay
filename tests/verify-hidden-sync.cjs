'use strict';
const assert=require('node:assert/strict');
const {Windows,Mobile,IOS,A,B,group,host,publish,receive,sha}=require('./test-flow.cjs');
const note='课程/资料/讲义.md',photo='课程/.attachments/资料/讲义.md/样图.png';
const cross='.attachments/其他.md/跨目录 A.png',other='其他.md',orphan='.attachments/归属待定.md/未登记.png';
const body='![['+photo+']]\n\n![跨目录](../../.attachments/其他.md/跨目录%20A.png)';
const policy=(h,id,notes,devices)=>{h.p.data.v70PrivateNotes={[JSON.stringify([group,id])]:{notes,devices,attachments:[],links:{}}};};
const byPath=list=>Array.from(list,f=>f.path).sort();
async function device(P,id){
  const h=await host(P,id,'hidden QA'),v=h.p.app.vault,all=v.getFiles,find=v.getAbstractFileByPath;
  const visible=p=>!p.split('/').some(x=>x.startsWith('.'));
  v.getFiles=()=>all().filter(f=>visible(f.path));
  v.getAbstractFileByPath=p=>visible(p)?find(p):null;
  h.p.app.metadataCache={resolvedLinks:{},unresolvedLinks:{[note]:{[photo]:1}}};
  for(const method of ['createFolder','createBinary','readBinary','modifyBinary','delete']){
    const fn=v[method];v[method]=async(f,...args)=>{assert(visible(f.path||f),'indexed vault access to hidden path: '+method);return fn(f,...args);};
  }
  return h;
}
async function send(h,paths){
  const e=h.p.engine,q=await e.previewUpload(),options={selectedPaths:paths,expectedFingerprint:q.fingerprint,allowInitial:true};
  const native=e.safeUpload?await e.safeUpload(options):await e.safeExport(q,options);
  await h.p.finalizeConfirmedUpload(native);
  const rec=h.p.data.bundleRecords.at(-1);
  return {rec,bytes:await h.adapter.readBinary(rec.stored.path)};
}
async function ordinary(From,To){
  const a=await device(From,A),b=await device(To,B);
  await a.write(note,'![['+photo+']]');await a.write(photo,'one');await a.write('课程/.attachments/.nomedia','');
  await a.write(orphan,'unknown');
  const q=await a.p.engine.previewUpload();
  assert.deepEqual(byPath(q.ready),[note,photo].sort());
  assert(q.blocked.some(x=>x.path===orphan&&/归属|所属/.test(x.reason)));
  const pkt=await publish(a);await receive(b,pkt,false);
  assert(!await b.adapter.exists(photo));assert(!await b.adapter.exists(note));
  await receive(b,pkt);assert.equal(await b.adapter.read(photo),'one');
  assert.equal(await b.adapter.exists('课程/.attachments/.nomedia'),To===Mobile);
  assert.equal(await b.adapter.read(note),'![['+photo+']]');await receive(b,pkt);
  assert.equal((await b.p.engine.previewUpload()).ready.length,0);
  await b.write(photo,'two');const change=await b.p.engine.previewUpload();
  assert.deepEqual(byPath(change.ready),[photo]);assert.equal(change.ready[0].baseSha256,sha('one'));
  await receive(a,await publish(b));assert.equal(await a.adapter.read(photo),'two');
  assert.equal((await a.p.engine.previewUpload()).ready.length,0);
  policy(a,A,[note],{[note]:{out:[],in:[]}});
  const privatePreview=await a.p.engine.previewUpload();
  assert.equal(privatePreview.deletions.length,0);
  await assert.rejects(From.__testing.v70.privacy.checkOutgoing(a.p,pkt.bytes,pkt.rec),/受限/);
}
async function settings(P){
  const h=await device(P,A),vault=h.p.app.vault;
  const path='.attachments/孤立样本.md/图片.png',later='.attachments/孤立样本.md/后插入.png';
  await h.write('孤立样本.md','![['+path+']]');
  await h.write(path,'first');
  const modal=P.__testing.v71.settings.open(h.p);
  const check=modal.contentEl.querySelectorAll('input').find(x=>x.type==='checkbox');
  check.checked=true;await check.handlers.change();await modal._v71SaveTask;
  const saved=h.saved().v70PrivateNotes[JSON.stringify([group,A])];
  assert.deepEqual(saved.attachments,[path]);assert.deepEqual(saved.links['孤立样本.md'],[path]);
  await h.write(later,'later');
  assert.deepEqual(byPath((await h.p.engine.previewUpload()).ready),[]);
  assert(P.__testing.v70.privacy.attachments(h.p,'孤立样本.md').includes(later));
  const list=vault.adapter.list;
  vault.adapter.list=async dir=>{if(dir==='.attachments')throw Error('无法扫描');return list(dir)};
  await assert.rejects(h.p.engine.previewUpload(),/无法扫描/);
  vault.adapter.list=list;
  check.checked=false;await check.handlers.change();await modal._v71SaveTask;
  assert.deepEqual(byPath((await h.p.engine.previewUpload()).ready),['孤立样本.md',path,later].sort());
}
async function privateFlow(From,To){
  const a=await device(From,A),b=await device(To,B),api=From.__testing.v70.sealed;
  const [sa,sb]=await Promise.all([api.ownKeys(a.p),api.ownKeys(b.p)]);
  await api.trust(a.p,sb.card,await api.fingerprint(sb.card));await api.trust(b.p,sa.card,await api.fingerprint(sa.card));
  await a.write(note,body);await a.write(photo,'private v1');await a.write(other,'other');await a.write(cross,'shared');
  const unlinked='课程/.attachments/资料/讲义.md/另一个.jpg';
  await a.write(unlinked,'folder only');
  policy(a,A,[note],{[note]:{out:[B],in:[]}});
  const q=await a.p.engine.previewUpload();
  assert.deepEqual(byPath(q.ready),[other]);assert(q.restricted[0].publishable,q.restricted[0].reason);
  const visible=await publish(a),parts=From.__testing.tools.zipDecode(visible.bytes);
  const inventory=Buffer.from(parts.get('sync-inventory.json')).toString();
  for(const p of [note,photo,cross,unlinked])assert(!inventory.includes(p));
  for(const [name,bytes] of parts)if(name.startsWith('content/')){
    const zip=await From.__testing.zip.loadAsync(bytes);
    assert.deepEqual(byPath(JSON.parse(await zip.file('vaultrelay-content.json').async('string')).entries),[other]);
  }
  async function review(pkt,first){
    await receive(b,pkt,false);
    const row=(await b.p.v604PrepareInbox()).find(r=>r.sha256===pkt.rec.sha256);assert(row);
    if(first){
      await assert.rejects(b.p.v70ConfirmSealed(row,0,'processed'),/允许/);
      assert(!await b.adapter.exists(photo));
      policy(b,B,[note],{[note]:{out:[],in:[A]}});
    }
    await b.p.v70ConfirmSealed(row,0,'processed');
  }
  const pkt=await send(a,[note]);await review(pkt,true);
  assert.equal(await b.adapter.read(photo),'private v1');assert.equal(await b.adapter.read(cross),'shared');
  assert.equal(await b.adapter.read(unlinked),'folder only');
  await a.write(photo,'private v2');await review(await send(a,[note]),false);
  assert.equal(await b.adapter.read(photo),'private v2');
  assert.deepEqual(byPath((await b.p.engine.previewUpload()).ready),[]);
  policy(a,A,[note,other],{[note]:{out:[B],in:[]},[other]:{out:[],in:[]}});
  const mixed=await a.p.engine.previewUpload();
  assert(mixed.restricted.some(x=>x.path===note&&!x.publishable&&x.reason.includes('共用附件')));
  await assert.rejects(From.__testing.v70.privacy.checkOutgoing(a.p,pkt.bytes,pkt.rec),/共用附件|开放范围/);
  policy(a,A,[],{});
  assert((await a.p.engine.previewUpload()).ready.some(f=>f.path===photo));
}
(async()=>{
  for(const [name,From,To] of [['Windows',Windows,Mobile],['Android',Mobile,IOS],['iOS',IOS,Windows]]){
    await settings(From);await ordinary(From,To);await privateFlow(From,To);
    console.log('PASS '+name+' hidden attachment review, return, privacy, permission change and sealed update');
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
