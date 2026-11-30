// 9.8.0 exact Windows temporary-write excerpts; no new ZIP reader or extraction caller.
function loadOriginalWrite(){
const nodeFs=require("fs"),nodePath=require("path"),nodeCrypto=require("crypto");
// BEGIN ORIGINAL write_sha
function sha(bytes){return nodeCrypto.createHash('sha256').update(bytes).digest('hex');}
// END ORIGINAL write_sha
// BEGIN ORIGINAL write_uid
function uid(){return nodeCrypto.randomBytes(16).toString('hex');}
// END ORIGINAL write_uid
// BEGIN ORIGINAL write_exists
function exists(p){try{return nodeFs.existsSync(p);}catch(_){return false;}}
// END ORIGINAL write_exists
// BEGIN ORIGINAL write_atomicWrite
function atomicWrite(name,bytes){
  const temp=name+'.partial-'+uid();
  nodeFs.mkdirSync(nodePath.dirname(name),{recursive:true});
  try{
    const fd=nodeFs.openSync(temp,'wx',0o600);
    try{nodeFs.writeFileSync(fd,bytes);nodeFs.fsyncSync(fd);}finally{nodeFs.closeSync(fd);}
    if(exists(name)){
      if(sha(nodeFs.readFileSync(name))!==sha(bytes))throw Error('Immutable file name collision');
      nodeFs.unlinkSync(temp);return false;
    }
    nodeFs.renameSync(temp,name);
    return true;
  }finally{if(exists(temp))nodeFs.unlinkSync(temp);}
}
// END ORIGINAL write_atomicWrite
return {atomicWrite,sha,fs:nodeFs,path:nodePath};
}
