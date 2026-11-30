// 9.7.0 exact Windows read/immutable-write excerpts. New assembly stays separate from marked original text.
function loadOriginalDisk(){
const vrLineDiff=OriginalOverlap.vrLineDiff;
const nodeFs=require("fs"),nodePath=require("path"),nodeCrypto=require("crypto");
// BEGIN ORIGINAL disk_VR_CONTENT_MANIFEST
const VR_CONTENT_MANIFEST='vaultrelay-content.json';
// END ORIGINAL disk_VR_CONTENT_MANIFEST
// BEGIN ORIGINAL disk_VR_LEGACY_MANIFEST
const VR_LEGACY_MANIFEST='manifest.json'; // Identify obsolete archives without opening their manifest.
// END ORIGINAL disk_VR_LEGACY_MANIFEST
// BEGIN ORIGINAL disk_VRRetiredZipError
class VRRetiredZipError extends Error {
  constructor(){super('旧格式增量 ZIP 已停用，请重新生成增量包');}
}
// END ORIGINAL disk_VRRetiredZipError
// BEGIN ORIGINAL disk_VRCore
const VRCore=(()=>{const module={exports:{}};
'use strict';
const nodeCrypto=require('crypto');
const HASH=/^[a-f0-9]{64}$/;
const GROUP=/^vg-[a-z0-9]{16,40}$/;
const DEVICE=/^vr-[a-z0-9]{16,64}$/;
const PACK=/^[a-f0-9]{24,64}$/;
const MAX_ENTRIES=60;
const MAX_FILE=128*1024*1024;
const MAX_PACK=160*1024*1024;
const MAX_MANIFEST=1024*1024;
function check(ok,message){if(!ok)throw Error(message);}
// V4.0.12: two exact root directories and every descendant stay OUT of
// formal-note synchronization, on both case-sensitive and Windows vaults.
// This never deletes/moves files or changes the user's version history.
function isSyncExcludedPath(p){
  if(typeof p!=='string')return false;
  const first=p.split('/')[0].toLowerCase();
  return first==='.obsidian'||first==='vaultrelay-transfer';
}
function safePath(p){
  check(typeof p==='string'&&p.length>0&&p.length<=1024,'Invalid file path');
  check(!/[\\:\u0000-\u001f]/.test(p)&&!p.startsWith('/')&&!p.endsWith('/'),'Unsafe file path');
  const seg=p.split('/');
  check(seg.every(s=>s&&s!=='.'&&s!=='..'&&s!=='__proto__'&&s!=='constructor'&&s!=='prototype'),'Unsafe path segments');
  check(!isSyncExcludedPath(p),'Excluded sync working directory');
  // Preserve older internal/unsafe exclusions; no new rules for ordinary folders.
  check(!['.trash','.vault-relay-merge-drafts','Vault Relay 合并草稿','VaultRelay'].includes(seg[0]),'Excluded private directory');
  return p;
}
function validId(id,re,label){check(typeof id==='string'&&re.test(id),`Invalid ${label}`);return id;}
function validHash(h,label){check(typeof h==='string'&&HASH.test(h),`Invalid ${label}`);return h;}
function manifest(raw,group){
  check(raw&&typeof raw==='object'&&!Array.isArray(raw),'Invalid manifest');
  check(raw.format==='vaultrelay.content.v2','Unsupported pack format');
  validId(raw.vaultGroupId,GROUP,'group');
  if(group)check(raw.vaultGroupId===group,'Wrong Vault group');
  validId(raw.originDeviceId,DEVICE,'origin device');
  if(raw.originName!==undefined)
    check(typeof raw.originName==='string'&&raw.originName.length<=80 &&
      !/[\u0000-\u001f]/.test(raw.originName),'Invalid origin name');
  validId(raw.packId,PACK,'pack ID');
  check(Number.isSafeInteger(raw.originSeq)&&raw.originSeq>0,'Invalid sequence');
  check(typeof raw.createdAtUtc==='string'&&!Number.isNaN(Date.parse(raw.createdAtUtc)),'Invalid pack time');
  check(Array.isArray(raw.entries)&&raw.entries.length>0&&raw.entries.length<=MAX_ENTRIES,'Invalid entry count');
  const paths=new Set(),versions=new Set(),payloads=new Set();
  let total=0;
  for(let i=0;i<raw.entries.length;i++){
    const e=raw.entries[i];
    check(e&&typeof e==='object'&&!Array.isArray(e),'Invalid version entry');
    safePath(e.path);check(!paths.has(e.path),'Duplicate file path');paths.add(e.path);
    check(typeof e.versionId==='string'&&e.versionId===`${raw.packId}:${String(i+1).padStart(4,'0')}`,'Invalid version ID');
    check(!versions.has(e.versionId),'Duplicate version ID');versions.add(e.versionId);
    check(e.parentVersionId===null||(typeof e.parentVersionId==='string'&&/^[a-f0-9]{24,64}:[0-9]{4}$/.test(e.parentVersionId)),'Invalid parent version');
    check(e.parentVersionId!==e.versionId,'Cyclic self-parent');
    if(e.mergeParents!==undefined){
      check(Array.isArray(e.mergeParents)&&e.mergeParents.length<=24,'Invalid merge parents');
      check(new Set(e.mergeParents).size===e.mergeParents.length,'Duplicate merge parents');
      for(const id of e.mergeParents)
        check(typeof id==='string'&&/^[a-f0-9]{24,64}:[0-9]{4}$/.test(id)&&
          id!==e.versionId&&id!==e.parentVersionId,'Invalid merge parent ID');
    }
    check(e.op==='upsert'||e.op==='delete','Invalid operation');
    check(typeof e.eventAtUtc==='string'&&!Number.isNaN(Date.parse(e.eventAtUtc)),'Invalid event time');
    check(e.baseSha256===null||(typeof e.baseSha256==='string'&&HASH.test(e.baseSha256)),'Invalid base hash');
    if(e.op==='upsert'){
      validHash(e.sha256,'entry hash');
      check(Number.isSafeInteger(e.size)&&e.size>=0&&e.size<=MAX_FILE,'Oversized file');
      check(e.payload===`files/${String(i+1).padStart(4,'0')}.bin`,'Unexpected ZIP payload');
      check(!payloads.has(e.payload),'Duplicate ZIP payload');payloads.add(e.payload);
      total+=e.size;
    }else{
      check(e.sha256===null&&e.size===0&&e.payload===null,'Invalid deletion tombstone');
    }
  }
  check(total<=MAX_PACK,'Uncompressed package too large');
  return raw;
}
function parentsOf(v){
  return [v.parentVersionId,...(Array.isArray(v.mergeParents)?v.mergeParents:[])].filter(Boolean);
}
function heads(list){
  const unique=new Map(),warnings=[];
  for(const v of list){
    const old=unique.get(v.versionId);
    if(old){
      if(old.sha256!==v.sha256||old.op!==v.op||old.parentVersionId!==v.parentVersionId||
         JSON.stringify(old.mergeParents||[])!==JSON.stringify(v.mergeParents||[]))
        warnings.push('Duplicate version ID with different content');
    }else unique.set(v.versionId,v);
  }
  const ids=new Set(unique.keys()),consumed=new Set();
  for(const v of unique.values())for(const id of parentsOf(v))if(ids.has(id))consumed.add(id);
  const live=[...unique.values()].filter(v=>!consumed.has(v.versionId));
  const variants=new Set(live.map(v=>v.op+':'+(v.sha256||'')));
  return {head:live.length&&variants.size===1?live.slice().sort((a,b)=>a.versionId.localeCompare(b.versionId))[0]:null,
    fork:variants.size>1||(list.length>0&&live.length===0),heads:live,warnings,
    missingParents:[...new Set([...unique.values()].flatMap(v=>parentsOf(v)).filter(x=>!ids.has(x)))],
    unresolved:live.length>1};
}
function isAncestor(versionId,head,versions){
  if(!versionId||!head)return false;
  const byId=new Map(versions.map(v=>[v.versionId,v]));
  const todo=[head.versionId],seen=new Set();
  while(todo.length){
    const cur=todo.pop();
    if(cur===versionId)return true;
    if(seen.has(cur))continue;
    seen.add(cur);
    const v=byId.get(cur);
    if(v)todo.push(...parentsOf(v));
  }
  return false;
}
// Content equivalence is deliberately *narrow*: valid UTF-8 Markdown,
// optionally one leading BOM, and CRLF versus LF. Never normalize spaces,
// Unicode, metadata, Markdown markup, or attachments.
function equivalentSha(bytes,path,limit=16*1024*1024){
  if(!/\.md$/i.test(path))return null;
  const buffer=Buffer.from(bytes);
  if(buffer.length>limit)return null;
  try{
    const isBom=buffer.length>=3&&buffer[0]===239&&buffer[1]===187&&buffer[2]===191;
    const text=new TextDecoder('utf-8',{fatal:true}).decode(isBom?buffer.subarray(3):buffer);
    if(text.includes('\0'))return null;
    return nodeCrypto.createHash('sha256').update(Buffer.from(text.replace(/\r\n/g,'\n'),'utf8')).digest('hex');
  }catch(_){return null;}
}
// Strict UTF-8 analysis for read-only diagnosis and explicitly confirmed byte repair.
// A format-only classification changes ONLY CRLF/LF and a leading UTF-8 BOM.
function compareTextBytes(historical,current,limit=512*1024){
  const a=Buffer.from(historical),b=Buffer.from(current);
  if(a.length>limit||b.length>limit)return {kind:'unavailable',reason:'Text exceeds safe analysis size'};
  const inspect=(bytes)=>{
    const bom=bytes.length>=3&&bytes[0]===0xef&&bytes[1]===0xbb&&bytes[2]===0xbf;
    const text=new TextDecoder('utf-8',{fatal:true}).decode(bom?bytes.subarray(3):bytes);
    if(text.includes('\0'))throw Error('NUL bytes found in Markdown');
    const crlf=(text.match(/\r\n/g)||[]).length;
    const allLf=(text.match(/\n/g)||[]).length;
    const singleCr=(text.match(/\r(?!\n)/g)||[]).length;
    return {bytes:bytes.length,bom,crlf,lf:allLf-crlf,singleCr,text};
  };
  try{
    const x=inspect(a),y=inspect(b);
    const exact=a.equals(b);
    const normalizedSame=x.text.replace(/\r\n/g,'\n')===y.text.replace(/\r\n/g,'\n');
    const summary=(z)=>({bytes:z.bytes,bom:z.bom,crlf:z.crlf,lf:z.lf,singleCr:z.singleCr});
    return {kind:exact?'byte-identical':normalizedSame?'format-only':'text-different',
      historical:summary(x),current:summary(y),byteDelta:y.bytes-x.bytes,
      onlyNewlinesAndBom:normalizedSame&&!exact};
  }catch(err){return {kind:'unavailable',reason:String(err.message||err)};}
}
const lineDiff=vrLineDiff;
function describe(current,version){
  if(version.op==='delete')return current?'deleted-in-history':'both-absent';
  if(!current)return 'missing-local';
  return current===version.sha256?'same':'different';
}
module.exports={equivalentSha,isAncestor,parentsOf,isSyncExcludedPath,safePath,validId,validHash,manifest,heads,lineDiff,compareTextBytes,describe,HASH,GROUP,DEVICE,PACK,MAX_ENTRIES,MAX_FILE,MAX_PACK,MAX_MANIFEST};

return module.exports;})();
// END ORIGINAL disk_VRCore
// BEGIN ORIGINAL disk_sha
function sha(bytes){return nodeCrypto.createHash('sha256').update(bytes).digest('hex');}
// END ORIGINAL disk_sha
// BEGIN ORIGINAL disk_uid
function uid(){return nodeCrypto.randomBytes(16).toString('hex');}
// END ORIGINAL disk_uid
// BEGIN ORIGINAL disk_exists
function exists(p){try{return nodeFs.existsSync(p);}catch(_){return false;}}
// END ORIGINAL disk_exists
// BEGIN ORIGINAL disk_atomicWrite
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
// END ORIGINAL disk_atomicWrite
const C=VRCore;
class DiskContentReader{
constructor(groupId){this.state={groupId};this.zip=Zip;}
// BEGIN ORIGINAL disk_readPack
  async readPack(file,verify=true){
    if(nodeFs.statSync(file).size>C.MAX_PACK+8*1024*1024)throw Error('Oversized ZIP on disk');
    const bytes=nodeFs.readFileSync(file);
    const z=await this.zip.loadAsync(bytes,{checkCRC32:false});
    const mf=z.file(VR_CONTENT_MANIFEST);
    if(!mf&&z.file(VR_LEGACY_MANIFEST))throw new VRRetiredZipError();
    if(!mf||!mf._data||mf._data.uncompressedSize>C.MAX_MANIFEST)throw Error('Invalid manifest entry size');
    const manifest=C.manifest(JSON.parse(await mf.async('string')),this.state.groupId);
    const allowed=new Set([VR_CONTENT_MANIFEST,'files/']);
    for(const e of manifest.entries){
      if(e.op==='upsert'){
        allowed.add(e.payload);
        const zipped=z.file(e.payload);
        if(!zipped||!zipped._data||zipped._data.uncompressedSize!==e.size)throw Error('Unexpected ZIP payload size');
      }
    }
    if(Object.keys(z.files).some(name=>!allowed.has(name)))throw Error('Unexpected ZIP member');
    if(verify){
      for(const e of manifest.entries)if(e.op==='upsert'){
        const data=await z.file(e.payload).async('nodebuffer');
        if(data.length!==e.size||sha(data)!==e.sha256)throw Error('Payload hash does not match manifest');
      }
    }
    return {manifest,zip:z,sha256:sha(bytes),bytes:bytes.length};
  }
// END ORIGINAL disk_readPack
}
return {Reader:DiskContentReader,atomicWrite,sha,fs:nodeFs,path:nodePath};
}
