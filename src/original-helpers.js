// 9.9.0 exact Windows read-only helpers; the failed temporary writer is excluded.
function loadOriginalHelpers(){
const nodeFs=require("fs"),nodePath=require("path"),nodeCrypto=require("crypto");
// BEGIN ORIGINAL helper_sha
function sha(bytes){return nodeCrypto.createHash('sha256').update(bytes).digest('hex');}
// END ORIGINAL helper_sha
// BEGIN ORIGINAL helper_uid
function uid(){return nodeCrypto.randomBytes(16).toString('hex');}
// END ORIGINAL helper_uid
// BEGIN ORIGINAL helper_exists
function exists(p){try{return nodeFs.existsSync(p);}catch(_){return false;}}
// END ORIGINAL helper_exists
return {sha,uid,exists,fs:nodeFs,path:nodePath};
}
