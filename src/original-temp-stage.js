// 9.13.0 API-write remediation: two exact original fragments; async writer and identity guards are new assembly.
function loadOriginalTempStage(){
const H=loadOriginalHelpers(),{sha,uid,fs:nodeFs,path:nodePath}=H;
async function stageTemporary(name,bytes,write,inspect,guard){
  // New assembly: keep exclusive creation; never clean a replaced file or redirected path.
  let acquired=false,identity;
  function owned(p){
    guard(p);
    const st=nodeFs.lstatSync(p);
    if(!identity||!st.isFile()||st.isSymbolicLink()||st.dev!==identity.dev||st.ino!==identity.ino)
      throw Error('临时文件身份已变化，停止写入或清理');
    return true;
  }
  const exists=p=>acquired&&H.exists(p)&&owned(p);
// BEGIN ORIGINAL temp_create_open
  const temp=name+'.partial-'+uid();
  nodeFs.mkdirSync(nodePath.dirname(name),{recursive:true});
  try{
    const fd=nodeFs.openSync(temp,'wx',0o600);
// END ORIGINAL temp_create_open
    acquired=true;
// BEGIN ASSEMBLY api_write_sync_close
    try{
      identity=nodeFs.fstatSync(fd);
      owned(temp);
      await write(temp,bytes);
      owned(temp);
      nodeFs.fsyncSync(fd);
    }finally{nodeFs.closeSync(fd);}
// END ASSEMBLY api_write_sync_close
    // Await the observer before cleanup; no final file is committed.
    owned(temp);
    return await inspect(temp);
// BEGIN ORIGINAL temp_finally_cleanup
  }finally{if(exists(temp))nodeFs.unlinkSync(temp);}
}
// END ORIGINAL temp_finally_cleanup
return {stageTemporary,sha,fs:nodeFs,path:nodePath};
}
