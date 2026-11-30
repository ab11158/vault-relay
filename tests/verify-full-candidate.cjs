'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {host,publish,receive,Windows,Mobile,IOS,A,B}=require('./test-flow.cjs');

async function windowsWrite(mode){
  const local=await host(Windows,A,'Windows '+mode);
  const engine=local.p.engine;
  const content=engine.dirs(true).content;
  const writeBinary=local.adapter.writeBinary;
  let called=0, target;
  local.adapter.writeBinary=async(rel,buffer)=>{
    if(!/\.partial-[a-f0-9]{32}$/.test(rel))return writeBinary(rel,buffer);
    called++;
    target=local.abs(rel.replace(/\.partial-[a-f0-9]{32}$/,''));
    assert(Buffer.from(buffer).subarray(0,2).equals(Buffer.from('PK')));
    assert(!fs.existsSync(target));
    assert.equal((await fs.promises.stat(local.abs(rel))).size,0);
    if(mode==='failed-write')throw Error('adapter rejected write');
    if(mode==='bad-readback')return writeBinary(rel,new Uint8Array([1,2,3]));
    if(mode==='collision')await fs.promises.writeFile(target,'original', {flag:'wx'});
    await writeBinary(rel,buffer);
    assert.equal(fs.existsSync(target),mode==='collision');
  };
  if(mode==='configuration')local.p.app.vault.configDir='VaultRelay-Transfer/internal';
  const run=()=>engine.publishVersions([{path:'Original.md',bytes:Buffer.from('contents')}]);
  if(mode==='success'){
    const result=await run();
    assert.equal(path.join(content,result.pack),target);
    assert(fs.existsSync(target));
    assert(engine.state.known['Original.md']);
  }else{
    const message={
      'failed-write':/adapter rejected write/,
      'bad-readback':/Temporary file verification failed/,
      collision:/Immutable file name collision/,
      configuration:/配置目录受保护/
    }[mode];
    await assert.rejects(run,message);
    assert.equal(engine.state.known['Original.md'],undefined);
    assert.equal(engine.state.seq,0);
    if(mode==='collision')assert.equal(await fs.promises.readFile(target,'utf8'),'original');
    else assert.deepEqual(await fs.promises.readdir(content),[]);
  }
  assert.equal(called,mode==='configuration'?0:1);
  assert(!(await fs.promises.readdir(content)).some(name=>name.includes('.partial-')));
}

(async()=>{
  for(const mode of ['success','failed-write','bad-readback','collision','configuration'])await windowsWrite(mode);
  console.log('PASS Windows adapter writes finish before publication, with rollback, collision and current configuration protection');
  for(const [Sender,Receiver] of [[Windows,Mobile],[Mobile,IOS],[IOS,Windows]]){
    const s=await host(Sender,A,'Empty source');
    const r=await host(Receiver,B,'Empty receiver');
    await s.write('Empty.md','');
    await s.write('Normal.md','normal note in same ZIP');
    await receive(r,await publish(s));
    assert.equal(await r.adapter.read('Empty.md'),'');
    assert.equal(await r.adapter.read('Normal.md'),'normal note in same ZIP');
  }
  console.log('PASS zero-byte and regular notes travel together in a new format ZIP across Windows, Android and iPad');
})().catch(error=>{console.error(error);process.exitCode=1;});
