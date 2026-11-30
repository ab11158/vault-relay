'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {host,sha,note,main}=require('./download-group.cjs');
const {fixture,stage,choose,picked}=require('./content-review.cjs');
assert.equal(sha(main.slice(0,main.indexOf('\nconst AdvancedOriginal'))),'8e225cdfd961c88ac72e838613091374681a8e06f7927718378ede50855b2c56');
const selection=(name,bytes)=>({name,size:bytes.length,arrayBuffer:async()=>Uint8Array.from(bytes).buffer});
async function accept(host,item){
  const c=host.plugin.reviewContext(), dest=(await stage(host,item.name,item.bytes)).destination;
  const plan=await c.inspect(dest);
  await c.apply(plan,choose(plan,'import'));
  return plan.rows[0].status;
}
async function verifyZoom(zoom){
  const events={}, properties={}, classes={};
  global.document={body:{classList:{toggle:(k,v)=>classes[k]=v}}};
  try {
    // Test the runtime registered in the plugin sandbox, including two consecutive gestures.
    const {document:doc}=zoom;
    doc.body.classList={toggle:(k,v)=>classes[k]=v};
    let unload;
    const control=zoom.VR73Zoom.install({data:{},register:fn=>unload=fn,registerDomEvent:(_,event,fn)=>events[event]=fn});
    const view={isConnected:true,style:{setProperty:(k,v)=>properties[k]=Number(v),removeProperty:k=>delete properties[k]}};
    const at=x=>({clientX:x,clientY:0,target:{closest:()=>view}});
    const touch=(x)=>({touches:[at(0),at(x)],cancelable:true,preventDefault(){}});
    control.setEnabled(true);
    events.touchstart(touch(100));events.touchmove(touch(130));
    const first=properties['--vr73-note-scale'];assert(first>1);
    events.touchmove(touch(155));const second=properties['--vr73-note-scale'];assert(second>first);
    events.touchend();events.touchstart(touch(100));events.touchmove(touch(150));
    assert(properties['--vr73-note-scale']>second);
    unload();assert.equal(classes['vr73-note-zoom'],false);assert.equal(properties['--vr73-note-scale'],undefined);
  } finally {delete global.document;}
}
(async()=>{
  const sender=await host('desktop'), receiver=await host('android'), target=await host('ipad');
  const s=new sender.AdvancedRuntime.Context(sender.plugin), r=new receiver.AdvancedRuntime.Context(receiver.plugin),
    t=new target.AdvancedRuntime.Context(target.plugin);
  const first=await fixture(sender,'第一版\n');
  const second=await fixture(sender,'第二版\n',first.entry);
  assert.equal(await accept(receiver,first),'create');
  assert.equal(await accept(receiver,second),'safe-update');
  assert.equal(await accept(target,first),'create');
  assert.equal(await accept(target,second),'safe-update');
  const initial=(await r.history(selection(first.name,first.bytes)))[0];
  let preview=await r.prepareRecovery(initial);
  receiver.put(note,'预览后改动\n');
  await assert.rejects(r.restore(preview),/不一致|重新预览/);
  receiver.put(note,'第二版\n');
  preview=await r.prepareRecovery(initial);
  const vault=receiver.plugin.app.vault, create=vault.createBinary;
  vault.createBinary=async(p,b)=>{if(p.includes('/outgoing/review-9.18.0/'))throw Error('模拟生成失败');return create(p,b);};
  await assert.rejects(r.restore(preview),/模拟生成失败/);
  assert.equal(receiver.get(note).toString(),'第二版\n');
  assert.equal(receiver.plugin.reviewContext().saved.ordinary[note].head.versionId,second.entry.versionId);
  vault.createBinary=create;
  const output=await r.restore(preview);
  assert.equal(receiver.get(note).toString(),'第一版\n');
  assert.equal(receiver.get(note.replace('.md','（本机备份）.md')).toString(),'第二版\n');
  const outgoing=receiver.get(output);
  const newVersion=await receiver.context.inspect(path.basename(output),outgoing);
  assert.equal(newVersion.entries[0].parentVersionId,second.entry.versionId);
  assert.notEqual(newVersion.entries[0].versionId,first.entry.versionId);
  assert.equal(await accept(target,{name:path.basename(output),bytes:outgoing}),'safe-update');
  assert.equal(target.get(note).toString(),'第一版\n');
  assert.equal(receiver.plugin.reviewContext().saved.log.at(-1).action,'restore');

  const directory='原始资料', attachment=directory+'/附件.png';
  sender.put(directory+'/测试.md','笔记正文');sender.put(attachment,Buffer.from([12,23,34,45]));
  const copy=await s.exportCopy([directory+'/测试.md',attachment]);
  const items=await t.loadCopy(picked(sender,copy));
  target.put(directory+'/测试.md','不同正文');
  let plan=await t.copyPlan(items,'');
  await assert.rejects(t.applyCopy(plan),/同名不同内容/);
  assert.equal(target.get(directory+'/测试.md').toString(),'不同正文');
  assert(!fs.existsSync(target.abs(attachment)));
  plan=await t.copyPlan(items,'目标目录');
  target.put('目标目录/'+attachment,Buffer.from([99]));
  await assert.rejects(t.applyCopy(plan),/重新预览/);
  assert(!fs.existsSync(target.abs('目标目录/'+directory+'/测试.md')));
  plan=await t.copyPlan(items,'另一目录');
  const copied=await t.applyCopy(plan);
  assert.equal(copied.written.length,2);
  assert.deepEqual(target.get('另一目录/'+attachment),sender.get(attachment));
  assert.equal((await t.applyCopy(await t.copyPlan(items,'另一目录'))).skipped.length,2);
  assert(fs.existsSync(sender.abs(copy)));
  assert(fs.existsSync(sender.abs(attachment)));
  target.plugin.app.vault.configDir='配置/保护区';
  await assert.rejects(t.copyPlan(items,'配置/保护区'),/配置目录/);
  const protectedPlan=await t.copyPlan(items,'即将受保护');
  target.plugin.app.vault.configDir='即将受保护';
  await assert.rejects(t.applyCopy(protectedPlan),/配置目录/);
  assert(!fs.existsSync(target.abs('即将受保护/'+attachment)));
  target.plugin.app.vault.configDir='.obsidian';

  await receiver.plugin.reviewContext().setRule('私密资料.md',{attachments:['私密附件.png']});
  receiver.put('私密资料.md','保护的资料');receiver.put('私密附件.png','不可共享');
  assert(!r.candidates().some(row=>row.path.includes('私密')));
  await assert.rejects(r.exportCopy(['私密资料.md']),/不能用于/);
  const remote=await r.exportSnapshot();
  const remoteIndex=JSON.parse(receiver.get(remote));
  assert(!remoteIndex.files.some(file=>file.path.includes('私密') || file.path.includes('本机备份')));
  target.put(note,'改动后正文');
  const report=await t.compare(picked(receiver,remote));
  assert.equal(report.rows.find(row=>row.path===note).status,'different');
  assert(!report.rows.some(row=>row.path.includes('私密')));
  assert(report.totals.localOnly>=2);
  const altered={...remoteIndex,contentFingerprint:'0'.repeat(64)};
  await assert.rejects(t.compare(selection('清单.json',Buffer.from(JSON.stringify(altered)))),/指纹/);
  for(const device of [sender,receiver,target]){
    const command=device.plugin.commands.get('open-vault-relay-console');assert.equal(typeof command,'function');command();
    const view=device.mods.at(-1).contentEl;
    for(const label of ['下载扫描与群组资料','审核与确认导入','历史版本','知识库比对','跨知识库复制','关闭']) assert(view.find(label));
    await view.find('跨知识库复制').click();
    assert(device.mods.at(-1).contentEl.find('生成所选文件的复制包'));
  }
  await verifyZoom(receiver);
  console.log('PASS 9.18.0: frozen 9.17.0 runtime, history recovery and peer update, failed output rollback, three-platform console, copy conflict and recheck, config guard, private exclusions, inventory comparison, continuous zoom');
})().catch(error=>{console.error(error);process.exitCode=1;});
