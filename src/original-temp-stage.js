// 9.11.0 temporary-stage control: two exact fragments and one explicitly modified line.
function loadOriginalTempStage(){
const H=loadOriginalHelpers(),{sha,uid,fs:nodeFs,path:nodePath}=H;
function stageTemporary(name,bytes,inspect){
  // New assembly: cleanup only a temporary file successfully opened by this call.
  let acquired=false;const exists=p=>acquired&&H.exists(p);
// BEGIN ORIGINAL temp_create_open
  const temp=name+'.partial-'+uid();
  nodeFs.mkdirSync(nodePath.dirname(name),{recursive:true});
  try{
    const fd=nodeFs.openSync(temp,'wx',0o600);
// END ORIGINAL temp_create_open
    acquired=true;
// BEGIN MODIFIED temp_sync_close_without_body_write
    try{nodeFs.fsyncSync(fd);}finally{nodeFs.closeSync(fd);}
// END MODIFIED temp_sync_close_without_body_write
    // New assembly: observe the empty temporary file before cleanup; no final file is committed.
    return inspect(temp);
// BEGIN ORIGINAL temp_finally_cleanup
  }finally{if(exists(temp))nodeFs.unlinkSync(temp);}
}
// END ORIGINAL temp_finally_cleanup
return {stageTemporary,sha,fs:nodeFs,path:nodePath};
}
