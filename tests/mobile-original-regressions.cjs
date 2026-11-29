// Run preserved production regressions with an Android source device in place
// of the excluded Windows source. These are mobile host simulations only.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),{spawnSync}=require('node:child_process');
process.env.VAULT_RELAY_TEST_SOURCE=path.resolve(__dirname,'../src/original-complement.js');
if(!process.argv[2]){
 for(const which of ['privacy','scan-progress','review-layout','scan-coverage','first-package-backup']){
  const r=spawnSync(process.execPath,[__filename,which],{stdio:'inherit',env:process.env});
  if(r.status!==0)process.exit(r.status||1);
 }
}else{
 const which=process.argv[2],file={'privacy':'verify-v70','scan-progress':'verify-v710-download-review','review-layout':'verify-ui','scan-coverage':'verify-v80','first-package-backup':'verify-v713'}[which];
 let code=fs.readFileSync(path.join(__dirname,'original',file+'.cjs'),'utf8');
 if(which==='review-layout')code=code.slice(0,code.indexOf('async function run()'))+'\nreviewSamePathVersions().catch(e=>{console.error(e);process.exitCode=1;});\n';
 if(which==='scan-coverage')code=code.slice(0,code.indexOf(' const win=await host(Windows'))+code.slice(code.indexOf(' await receive(phone,packet);'));
 if(which==='first-package-backup'){
  code=code.replaceAll('[Windows,Mobile,IOS]','[Mobile,IOS]').replaceAll('Type===Windows','false');
  const recycleStart=code.indexOf("    const recycled=await source.p.v5218RecycleFile(first.rec.id,'send-zip');"),recycleEnd=code.indexOf('    assert.equal(source.p.data.cloudDirectoryTarget.path,uploadPath',recycleStart);
  code=code.slice(0,recycleStart)+"    await assert.rejects(source.p.v5218RecycleFile(first.rec.id,'send-zip'),/当前终端尚不支持/);\n    assert(await source.adapter.exists(first.rec.stored.path));\n"+code.slice(recycleEnd);
 }
 code=code.replace(/\bWindows\b/g,'AndroidSource').replace(/\{AndroidSource,/,'{Mobile:AndroidSource,').replace(/,AndroidSource,Mobile,/,',Mobile:AndroidSource,Mobile,');
 code=code.replaceAll("require('./test-flow.cjs')","require('./original/test-flow.cjs')");
 console.log('Running adapted '+which+' regression: Android/iPad mocks; no Windows native engine');
 const m=new Module(__filename,module);m.filename=__filename;m.paths=module.paths;m._compile(code,__filename);
}
