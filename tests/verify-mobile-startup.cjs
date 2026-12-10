'use strict';
const assert=require('node:assert/strict');
const {load,host,publish,receive,Windows,A,B,group}=require('./test-flow.cjs');

(async()=>{
  for(const ios of [false,true]){
    const platform=ios?'iPad':'Android',modules=[],notices=[];
    const Mobile=load(false,ios,{browser:true,modules,notices});
    const h=await host(Mobile,B,'Fresh '+platform,{});
    assert.match(h.saved().deviceId,/^vr-k[a-f0-9]{63}$/);
    assert.equal(h.saved().groupId,'');
    assert.equal((await h.restart()).data.deviceId,h.saved().deviceId);
    await h.p.joinGroup(group);
    h.p.data.groupShortName='Tes1';
    const desktop=await host(Windows,A,'Windows fixture');
    await desktop.write('First.md','from Windows');
    await receive(h,await publish(desktop));
    assert.equal(await h.adapter.read('First.md'),'from Windows');
    await h.write('Reply.md','from '+platform);
    await receive(desktop,await publish(h));
    assert.equal(await desktop.adapter.read('Reply.md'),'from '+platform);
    assert.deepEqual(modules,[],'mobile ZIP loading must not request Node modules');
    assert.deepEqual(notices.filter(s=>s.includes('启用失败')),[]);
    console.log('PASS '+platform+' browser-like first start, stable identity, and ZIP round trip without Node modules');
  }
  const notices=[],errors=[];
  const Incompatible=load(false,false,{browser:true,notices,crypto:{},console:{error:(...args)=>errors.push(args)}});
  for(const [mode,expected] of [['keys','创建设备身份失败'],['read','读取插件设置失败'],['write','保存插件设置失败']]){
    const p=new Incompatible({vault:{getName:()=> 'Test vault'}});
    p.loadData=async()=>{if(mode==='read')throw Error('cannot read');return mode==='write'?{deviceId:B}:null;};
    let saves=0;
    p.saveData=async()=>{saves++;throw Error('cannot save');};
    await assert.rejects(p.onload(),new RegExp(expected));
    assert.match(notices.at(-1),new RegExp(expected));
    assert.equal(saves,mode==='write'?1:0);
  }
  assert.equal(errors.length,3);
  console.log('PASS startup reports identity, settings read and settings write failures without inventing a device identity');
})().catch(error=>{console.error(error);process.exitCode=1;});
