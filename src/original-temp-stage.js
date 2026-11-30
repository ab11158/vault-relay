// 9.10.0 original temporary-write fragments, with separate diagnostic assembly.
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
// BEGIN ORIGINAL temp_write_sync_close
    try{nodeFs.writeFileSync(fd,bytes);nodeFs.fsyncSync(fd);}finally{nodeFs.closeSync(fd);}
// END ORIGINAL temp_write_sync_close
    // New assembly: observe the temporary bytes before cleanup; no final file is committed.
    return inspect(temp);
// BEGIN ORIGINAL temp_finally_cleanup
  }finally{if(exists(temp))nodeFs.unlinkSync(temp);}
}
// END ORIGINAL temp_finally_cleanup
return {stageTemporary,sha,fs:nodeFs,path:nodePath};
}
