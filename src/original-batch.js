// 9.5.0 module 2: unchanged mobile ordinary/state engine; assembly is separate.
const OriginalBatch=(()=>{
const OBS=require("obsidian");
// BEGIN ORIGINAL batch_isObsidianConfigPath
function isObsidianConfigPath(vault,path){
  if(typeof path!=='string')return false;
  const key=rel=>rel.normalize('NFC').toLowerCase().split('/').map(part=>part.replace(/[. ]+$/,'')).join('/');
  const target=key(path);
  const config=typeof vault?.configDir==='string'?key(vault.configDir.replace(/\/+$/,'')):'';
  return ['.obsidian',config].some(dir=>dir&&(target===dir||target.startsWith(dir+'/')));
}
// END ORIGINAL batch_isObsidianConfigPath
// BEGIN ORIGINAL batch_assertVaultContentDestination
function assertVaultContentDestination(vault,path){
  if(isObsidianConfigPath(vault,path))throw Error('Obsidian 配置目录受保护，不能导入或修改：'+path);
}
// END ORIGINAL batch_assertVaultContentDestination
// BEGIN ORIGINAL batch_VR761Vault
const VR761Vault=(()=>{
  const buffer=raw=>{const b=new Uint8Array(raw);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
  function markdown(path,raw){
    if(!/\.(md|markdown)$/i.test(path))return null;
    try{const bytes=new Uint8Array(raw),value=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
      const encoded=new TextEncoder().encode(value);return encoded.length===bytes.length&&encoded.every((v,i)=>v===bytes[i])?value:null;
    }catch(_){return null;}
  }
  function indexed(vault,path){
    const file=vault.getAbstractFileByPath(path);
    if(!file||file.children)throw Error('正文已写入，但文件列表尚未更新；接收包保留，请重新审核：'+path);
    return file;
  }
  async function folders(vault,dir){
    let path='';for(const segment of dir.split('/').filter(Boolean)){
      path=path?path+'/'+segment:segment;
      const current=vault.getAbstractFileByPath(path);
      if(current){if(!current.children)throw Error('目标目录是文件：'+path);continue;}
      if(await vault.adapter.exists(path)){
        const stat=await vault.adapter.stat(path);if(stat?.type!=='folder')throw Error('目标目录不可写：'+path);
      }else await vault.createFolder(path);
    }
  }
  async function create(vault,path,raw){
    assertVaultContentDestination(vault,path);
    const parent=path.split('/').slice(0,-1).join('/');if(parent)await folders(vault,parent);
    if(await vault.adapter.exists(path))throw Error('目标刚刚出现，请重新审核：'+path);
    assertVaultContentDestination(vault,path);
    const value=markdown(path,raw);
    if(value!==null&&typeof vault.create==='function')await vault.create(path,value);
    else await vault.createBinary(path,buffer(raw));
    return indexed(vault,path);
  }
  async function modify(vault,file,raw){
    assertVaultContentDestination(vault,file.path);
    const value=markdown(file.path,raw);
    if(value!==null&&typeof vault.modify==='function')await vault.modify(file,value);
    else await vault.modifyBinary(file,buffer(raw));
    return indexed(vault,file.path);
  }
  return {create,modify,folders};
})();
// END ORIGINAL batch_VR761Vault
// BEGIN ORIGINAL batch_VR_CONTENT_MANIFEST
const VR_CONTENT_MANIFEST='vaultrelay-content.json';
// END ORIGINAL batch_VR_CONTENT_MANIFEST
// BEGIN ORIGINAL batch_VR_LEGACY_MANIFEST
const VR_LEGACY_MANIFEST='manifest.json'; // Identify obsolete archives without opening their manifest.
// END ORIGINAL batch_VR_LEGACY_MANIFEST
// BEGIN ORIGINAL batch_VRRetiredZipError
class VRRetiredZipError extends Error {
  constructor(){super('旧格式增量 ZIP 已停用，请重新生成增量包');}
}
// END ORIGINAL batch_VRRetiredZipError
function mobile(){
// BEGIN ORIGINAL batch_VRMobileCore
const VRMobileCore=(()=>{const module={exports:{}};
'use strict';
// Browser/Capacitor safe protocol core. Shared validation and DAG rules with Windows.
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

function bytes(v){return v instanceof Uint8Array?v:new Uint8Array(v instanceof ArrayBuffer?v:v.buffer,v.byteOffset||0,v.byteLength);}
function hex(v){return [...bytes(v)].map(x=>x.toString(16).padStart(2,'0')).join('');}
function uid(){
  if(!globalThis.crypto||typeof globalThis.crypto.getRandomValues!=='function')throw Error('当前系统缺少安全随机数接口');
  const r=new Uint8Array(16);globalThis.crypto.getRandomValues(r);return hex(r);
}
async function sha(v){
  if(!globalThis.crypto?.subtle)throw Error('当前 Obsidian 环境无法进行 SHA-256 校验');
  const x=bytes(v),copy=new Uint8Array(x.length);copy.set(x);
  return hex(await globalThis.crypto.subtle.digest('SHA-256',copy.buffer));
}
async function equivalentSha(v,path,limit=16*1024*1024){
  const x=bytes(v);
  if(!/\.md$/i.test(path)||x.byteLength>limit)return null;
  try{
    const bom=x.length>=3&&x[0]===239&&x[1]===187&&x[2]===191;
    const text=new TextDecoder('utf-8',{fatal:true}).decode(bom?x.subarray(3):x);
    if(text.includes('\0'))return null;
    return await sha(new TextEncoder().encode(text.replace(/\r\n/g,'\n')));
  }catch(_){return null;}
}
function stamp(){return new Date().toISOString().replace(/[-:]/g,'').replace('.','');}
function obj(){return Object.create(null);}
module.exports={isSyncExcludedPath,safePath,validId,manifest,heads,isAncestor,parentsOf,
  HASH,GROUP,DEVICE,PACK,MAX_ENTRIES,MAX_FILE,MAX_PACK,MAX_MANIFEST,
  bytes,hex,uid,sha,equivalentSha,stamp,obj};

return module.exports;})();
// END ORIGINAL batch_VRMobileCore
// BEGIN ORIGINAL batch_VRMobileEngine
const VRMobileEngine=(()=>{const module={exports:{}};
'use strict';
const M=VRMobileCore;
const TRANSFER='VaultRelay-Transfer';
const LIMIT_ZIP=64*1024*1024;
const LIMIT_UNCOMPRESSED=100*1024*1024;
const PACKAGE_NAME=/^\d{8}T\d{9}Z__vr-[a-z0-9]{16,64}__\d{6,12}__[a-f0-9]{8}\.zip$/;
function utc(){return new Date().toISOString();}
function unique(items){return [...new Set(items)];}
function bytesAB(v){const b=M.bytes(v);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);}
function planSignature(plan){return JSON.stringify(plan.items.map(x=>[x.path,x.status,x.localHash||null,x.version?.versionId||null,x.version?.sha256||null,x.version?.packSha256||null,x.heads||null]));}
class MobileEngine{
  constructor({vault,adapter,state,zip,persist}){
    this.vault=vault;this.adapter=adapter;this.state=state;this.zip=zip;
    this.persist=persist||(async()=>{});
    M.validId(state.groupId,M.GROUP,'group');
    M.validId(state.deviceId,M.DEVICE,'device');
    state.known||={};state.acks||={};state.publishedAckIds||={};
    state.receivedAcks||={};state.devices||={};state.errors||=[];
    state.localDraftPacks ||= {}; // V4.0.14 local-only withdrawal provenance.
    state.schedule||={};
    this.busy=false;
  }
  paths(){
    const core=TRANSFER+'/internal/core/VaultRelay/'+this.state.groupId;
    return {root:core,inbox:core+'/content',outbox:TRANSFER+'/outbox',
      ack:core+'/ack/'+this.state.deviceId,info:core+'/info/'+this.state.deviceId,
      backup:TRANSFER+'/recovery/backups'};
  }
  async mk(dir){
    const seg=dir.split('/');let cur='';
    for(const part of seg){cur=cur?cur+'/'+part:part;
      if(!await this.adapter.exists(cur))await this.adapter.mkdir(cur);
    }
  }
  async mkVault(dir){
    const seg=dir.split('/');let cur='';
    for(const part of seg){
      cur=cur?cur+'/'+part:part;
      if(!await this.adapter.exists(cur))await this.vault.createFolder(cur);
    }
  }
  async initFolders(){
    const p=this.paths();
    for(const path of [p.inbox,p.outbox])await this.mk(path);
    return p;
  }
  async list(dir){
    if(!await this.adapter.exists(dir))return [];
    return (await this.adapter.list(dir)).files.sort();
  }
  async checkedPack(raw,{filename}={}){
    const buf=M.bytes(raw);
    if(!buf.length||buf.length>LIMIT_ZIP)throw Error('ZIP 为空或超过 移动端 64 MiB 安全读取限制');
    const z=await this.zip.loadAsync(buf,{checkCRC32:false});
    const meta=z.file(VR_CONTENT_MANIFEST);
    if(!meta&&z.file(VR_LEGACY_MANIFEST))throw new VRRetiredZipError();
    if(!meta||meta._data?.uncompressedSize>M.MAX_MANIFEST)throw Error('无效的 ZIP 正文清单');
    const manifest=M.manifest(JSON.parse(await meta.async('string')),this.state.groupId);
    if(filename){
      if(!PACKAGE_NAME.test(filename))throw Error('ZIP 文件名不是 Vault Relay 正式内容包');
      const parts=filename.match(/__([^_]+)__(\d+)__([a-f0-9]{8})\.zip$/);
      if(!parts||parts[1]!==manifest.originDeviceId||Number(parts[2])!==manifest.originSeq||
         parts[3]!==manifest.packId.slice(0,8))throw Error('文件名与包内的设备、序号或 Pack ID 不一致');
    }
    const allowed=new Set([VR_CONTENT_MANIFEST,'files/']);
    let total=0;
    for(const e of manifest.entries)if(e.op==='upsert'){
      allowed.add(e.payload);
      const entry=z.file(e.payload);
      if(!entry||entry._data?.uncompressedSize!==e.size)throw Error('ZIP 文件大小与 manifest 不一致');
      total+=e.size;
    }
    if(total>LIMIT_UNCOMPRESSED)throw Error('ZIP 内容超过 移动端 100 MiB 内存保护限制');
    if(Object.keys(z.files).some(k=>!allowed.has(k)))throw Error('ZIP 有意料之外的内部路径');
    for(const e of manifest.entries)if(e.op==='upsert'){
      const payload=await z.file(e.payload).async('uint8array');
      if(payload.length!==e.size||await M.sha(payload)!==e.sha256)
        throw Error('ZIP 内文件的 SHA-256 校验失败：'+e.path);
    }
    return {manifest,zip:z,sha256:await M.sha(buf),bytes:buf.length};
  }
  async importFiles(files){
    await this.initFolders();
    const done=[],errors=[];
    for(const f of files){
      try{
        if(!PACKAGE_NAME.test(f.name))throw Error('不是 Vault Relay 正式 ZIP 文件名');
        if(f.size>LIMIT_ZIP)throw Error('文件超过 移动端 64 MiB 安全限制');
        const raw=M.bytes(await f.arrayBuffer());
        const pack=await this.checkedPack(raw,{filename:f.name});
        const target=this.paths().inbox+'/'+f.name;
        if(await this.adapter.exists(target)){
          const old=await this.adapter.readBinary(target);
          if(await M.sha(old)!==pack.sha256)throw Error('已有同名文件，但内容不同：拒绝覆盖');
          done.push({name:f.name,already:true});continue;
        }
        await this.adapter.writeBinary(target,bytesAB(raw));
        const copied=await this.checkedPack(await this.adapter.readBinary(target),{filename:f.name});
        if(copied.sha256!==pack.sha256)throw Error('导入后校验失败，请不要确认下载');
        done.push({name:f.name,already:false});
      }catch(err){errors.push({name:f.name||'未命名',error:String(err.message||err)});}
    }
    await this.persist();return {done,errors};
  }
  async scanCatalog(){
    const c={packages:[],byPath:M.obj(),warnings:[],count:0};
    for(const dir of [this.paths().inbox]){
      for(const file of await this.list(dir)){
        const name=file.slice(dir.length+1);
        if(!PACKAGE_NAME.test(name))continue;
        try{
          if(!PACKAGE_NAME.test(name))throw Error('不支持的同步 ZIP 文件名');
          const stat=await this.adapter.stat(file);
          if(stat?.size>LIMIT_ZIP)throw Error('ZIP 过大（移动端限制 64 MiB）');
          const rec=await this.checkedPack(await this.adapter.readBinary(file),{filename:name});
          c.packages.push({name,path:file,packId:rec.manifest.packId,
            originDeviceId:rec.manifest.originDeviceId,originSeq:rec.manifest.originSeq,
            createdAtUtc:rec.manifest.createdAtUtc,sha256:rec.sha256});
          c.count++;
          for(const e of rec.manifest.entries){
            if(M.isSyncExcludedPath(e.path)||isObsidianConfigPath(this.vault,e.path))continue;
            (c.byPath[e.path] ||= []).push({...e,
            packId:rec.manifest.packId,packName:name,packPath:file,packSha256:rec.sha256,
            originDeviceId:rec.manifest.originDeviceId,
            originName:rec.manifest.originName||rec.manifest.originDeviceId,
            createdAtUtc:rec.manifest.createdAtUtc});
          }
        }catch(err){if(!(err instanceof VRRetiredZipError))c.warnings.push({file,error:String(err.message||err)});}
      }
    }
    return c;
  }
  async scanVault(){
    const map=M.obj(),errors=[],privatePaths=this.v70PrivatePaths?.();
    for(const f of this.vault.getFiles()){
      if(!f||M.isSyncExcludedPath(f.path)||isObsidianConfigPath(this.vault,f.path)||privatePaths?.has(f.path.normalize('NFC').toLowerCase()))continue;
      try{M.safePath(f.path);}catch(_){continue;}
      if(f.stat?.size>M.MAX_FILE){errors.push({path:f.path,error:'文件超过 128 MiB'});continue;}
      try{
        const raw=await this.vault.readBinary(f);
        map[f.path]={sha256:await M.sha(raw),size:M.bytes(raw).length,mtime:f.stat?.mtime||Date.now()};
      }catch(err){errors.push({path:f.path,error:String(err.message||err)});}
    }
    return {files:map,errors};
  }
  async payload(version){
    const pack=await this.checkedPack(await this.adapter.readBinary(version.packPath));
    if(pack.sha256!==version.packSha256)throw Error('内容包在预览之后已改变');
    const e=pack.manifest.entries.find(x=>x.versionId===version.versionId);
    if(!e||e.sha256!==version.sha256||e.path!==version.path||e.op!=='upsert')throw Error('历史内容包版本不一致');
    const raw=await pack.zip.file(e.payload).async('uint8array');
    if(await M.sha(raw)!==e.sha256)throw Error('历史内容损坏');
    return raw;
  }
  async latestPlan(){
    const catalog=await this.scanCatalog();
    const {files:local,errors}=await this.scanVault();
    const items=[];
    for(const [path,versions] of Object.entries(catalog.byPath).sort((a,b)=>a[0].localeCompare(b[0]))){
      if(M.isSyncExcludedPath(path)||this.v70Blocks?.(path))continue;
      const h=M.heads(versions);
      if(h.warnings.length)catalog.warnings.push(...h.warnings.map(error=>({file:path,error})));
      let head=h.head,equalHeads=false;
      if(h.heads.length>1&&!h.warnings.length&&!h.missingParents.length&&
         h.heads.every(v=>v.op==='upsert')){
        const sorted=[...h.heads].sort((a,b)=>a.versionId.localeCompare(b.versionId));
        if(sorted.every(v=>v.sha256===sorted[0].sha256)){head=sorted[0];equalHeads=true;}
        else if(/\.md$/i.test(path)&&sorted.every(v=>v.size<=16*1024*1024)){
          try{
            const hashes=await Promise.all(sorted.map(async v=>M.equivalentSha(await this.payload(v),path)));
            if(hashes[0]&&hashes.every(x=>x===hashes[0])){head=sorted[0];equalHeads=true;}
          }catch(_){}
        }
      }
      if((h.fork&&!equalHeads)||h.warnings.length||h.missingParents.length){
        items.push({path,status:'fork',heads:h.heads.map(x=>x.versionId),
          localHash:local[path]?.sha256||null,versions:h.heads,missingParents:h.missingParents});
        continue;
      }
      head ||=h.head;
      if(!head)continue;
      const here=local[path]?.sha256||null,known=this.state.known[path];
      let status='same',equalHash=null;
      if(errors.some(e=>e.path===path))status='local-error';
      else if(head.op==='delete'){
        const recovery=this.state.authorizedRestores?.[path];
        const keep=this.state.deletionDecisions?.[path];
        status=!here?'absent':
          (recovery?.parentVersionId===head.versionId &&
           recovery?.sha256===here && known?.op==='delete' &&
           known.versionId===head.versionId)?'local-update':
          (keep?.versionId===head.versionId && keep?.localSha256===here &&
           known?.op==='upsert' && known.versionId===head.parentVersionId)?'delete-kept':
          (known?.op==='upsert'&&known.sha256===here&&
           known.versionId===head.parentVersionId)?'delete-review':'conflict';
      }
      else if(!here){
        status=known?.op==='upsert'
          ? (known.versionId===head.versionId?'local-deleted':'conflict')
          : 'create';
      }
      else if(here===head.sha256)status='same';
      else {
        if(/\.md$/i.test(path)&&head.size<=16*1024*1024&&local[path]?.size<=16*1024*1024){
          try{
            const entry=this.vault.getAbstractFileByPath(path);
            if(entry){
              const localEq=await M.equivalentSha(await this.vault.readBinary(entry),path);
              const remoteEq=await M.equivalentSha(await this.payload(head),path);
              if(localEq&&localEq===remoteEq){status='equivalent';equalHash=remoteEq;}
            }
          }catch(_){}
        }
        if(status!=='equivalent'){
          const knownSame=known?.sha256===here||
            (known?.equivalentSha&&
              await M.equivalentSha(await this.vault.readBinary(this.vault.getAbstractFileByPath(path)),path)===known.equivalentSha);
          const currentHead=known?.versionId===head.versionId||
            (equalHeads&&h.heads.some(x=>x.versionId===known?.versionId));
          status=knownSame&&M.isAncestor(known?.versionId,head,versions)&&!currentHead?'safe-update':
            currentHead?'local-update':'conflict';
        }
      }
      items.push({path,status,localHash:here,version:head,
        equivalentHash:equalHash,equivalentHeadIds:equalHeads?h.heads.map(x=>x.versionId):null});
    }
    const counts=Object.fromEntries(['create','safe-update','same','equivalent','local-update','local-deleted',
      'delete-review','delete-kept','conflict','fork','absent','local-error'].map(k=>[k,items.filter(x=>x.status===k).length]));
    counts.byteSame=counts.same;
    counts.same+=counts.equivalent;
    return {catalog,local,items,errors,counts,signature:planSignature({items})};
  }
  async ack(v,outcome,localHash,equalHash){
    if(v.originDeviceId===this.state.deviceId)return;
    const key=this.state.groupId+'|'+v.originDeviceId+'|'+v.versionId+'|'+(v.sha256||'delete');
    const ackId=await M.sha(new TextEncoder().encode(key+'|'+outcome+'|'+this.state.deviceId));
    this.state.acks[ackId]={format:'vaultrelay.ack.v2',ackId,vaultGroupId:this.state.groupId,
      fromDeviceId:this.state.deviceId,toDeviceId:v.originDeviceId,packId:v.packId,
      versionId:v.versionId,path:v.path,contentSha256:v.sha256,outcome,
      equivalentSha256:outcome==='equivalent'?equalHash:null,
      localOriginalSha256:outcome==='equivalent'?localHash:null,createdAtUtc:utc()};
  }
  async flushAck(){await this.persist();return 0;}
  async publishInfo(){
    await this.initFolders();
    const entries=Object.entries(this.state.known).sort((a,b)=>a[0].localeCompare(b[0]));
    const versionsHash=await M.sha(new TextEncoder().encode(JSON.stringify(
      entries.map(([p,v])=>[p,v.sha256,v.versionId,v.op]))));
    const seq=(this.state.messageSeq||0)+1;
    const infoId=`${this.state.deviceId}-${String(seq).padStart(8,'0')}-${M.uid().slice(0,8)}`;
    const body={format:'vaultrelay.info.v2',vaultGroupId:this.state.groupId,
      originDeviceId:this.state.deviceId,infoId,
      deviceName:this.state.displayName||this.state.deviceId,createdAtUtc:utc(),
      lastContentAt:this.state.lastOperation?.at||0,
      knownVersionCount:entries.length,knownVersionsSha256:versionsHash,
      pendingAckCount:Object.keys(this.state.acks).length};
    await this.mk(this.paths().info);
    const name=this.paths().info+'/'+infoId+'.json';
    if(await this.adapter.exists(name))throw Error('Info 同名文件重复，拒绝覆盖');
    await this.adapter.writeBinary(name,bytesAB(new TextEncoder().encode(JSON.stringify(body))));
    this.state.messageSeq=seq;await this.persist();return name;
  }
  async safeApply(preview,{allowDeletes=false,deleteOnly=false}={}){
    if(this.busy)throw Error('已有同步操作正在执行');
    this.busy=true;
    try{
      const fresh=await this.latestPlan();
      if(fresh.catalog.warnings.length||fresh.errors.length)throw Error('存在异常或不可读文件，已阻止下载');
      if(fresh.signature!==preview.signature)throw Error('数据已变化，请重新预览后操作');
      const changed=[],errors=[];
      let created=0,updated=0,equivalent=0,deleted=0,acknowledgedDeletes=0;
      for(const item of fresh.items){
        const v=item.version;
        if(M.isSyncExcludedPath(item.path)||M.isSyncExcludedPath(v?.path))continue;
        if(!v)continue;
        if(deleteOnly&&!['delete-review','absent'].includes(item.status))continue;
        try{
          assertVaultContentDestination(this.vault,item.path);
          assertVaultContentDestination(this.vault,v.path);
          if((item.status==='delete-review'||item.status==='absent') && v.op==='delete'){
            if(item.status==='delete-review'){
              if(!allowDeletes)continue; // Physical deletion ALWAYS requires opt-in.
              const original=this.vault.getAbstractFileByPath(item.path);
              if(!original||original.children)throw Error('删除前目标已变化，停止');
              const originalBytes=M.bytes(await this.vault.readBinary(original));
              if(await M.sha(originalBytes)!==item.localHash)
                throw Error('删除前 SHA 不一致，停止');
              // Save verified private backup before removing a formal note.
              const backup=`${this.paths().backup}/${M.stamp()}-${M.uid()}/${item.path}`;
              await this.mk(backup.split('/').slice(0,-1).join('/'));
              if(await this.adapter.exists(backup))throw Error('安全备份路径已存在');
              await this.adapter.writeBinary(backup,bytesAB(originalBytes));
              if(await M.sha(await this.adapter.readBinary(backup))!==item.localHash)
                throw Error('安全备份 SHA 检查失败');
              const still=this.vault.getAbstractFileByPath(item.path);
              if(!still||await M.sha(await this.vault.readBinary(still))!==item.localHash)
                throw Error('删除前本机文件发生变化');
              assertVaultContentDestination(this.vault,item.path);
              if(typeof this.vault.delete==='function')
                await this.vault.delete(still); // Keep Obsidian metadata/cache in sync.
              else await this.adapter.remove(item.path); // Offline adapter harness.
              if(await this.adapter.exists(item.path))throw Error('删除后文件仍存在');
              deleted++;
              changed.push({path:item.path,action:'delete',backup});
            }else{
              // A device that never received the old file can accept its
              // deletion head without restoring a now-obsolete payload.
              if(await this.adapter.exists(item.path))
                throw Error('文件新出现，删除状态待重新核对');
              acknowledgedDeletes++;
            }
            this.state.known[item.path]={op:'delete',sha256:null,
              versionId:v.versionId,at:v.eventAtUtc};
            await this.ack(v,item.status==='absent'?'same':'applied',item.localHash,null);
            await this.persist();
            continue;
          }
          if(item.status==='same'||item.status==='equivalent'){
            this.state.known[item.path]={op:v.op,sha256:v.sha256,versionId:v.versionId,at:v.eventAtUtc,
              localSha:item.localHash,equivalentSha:item.status==='equivalent'?item.equivalentHash:null,
              equivalentHeads:item.equivalentHeadIds};
            if(item.status==='equivalent')equivalent++;
            await this.ack(v,item.status==='equivalent'?'equivalent':'same',item.localHash,item.equivalentHash);
            continue;
          }
          if(item.status!=='create'&&item.status!=='safe-update')continue;
          const current=this.vault.getAbstractFileByPath(item.path);
          const currentSha=current?await M.sha(await this.vault.readBinary(current)):null;
          if(currentSha!==item.localHash)throw Error('写入之前本机笔记已变化，跳过');
          const bytes=await this.payload(v);
          const parent=item.path.split('/').slice(0,-1).join('/');
          if(parent)await this.mkVault(parent);
          let versionBackup=null;
          if(item.status==='safe-update'){
            const old=await this.vault.readBinary(current);
            const dest=`${this.paths().backup}/${M.stamp()}-${M.uid()}/${item.path}`;
            await this.mk(dest.split('/').slice(0,-1).join('/'));
            await this.adapter.writeBinary(dest,bytesAB(old));
            if(await M.sha(await this.adapter.readBinary(dest))!==item.localHash)
              throw Error('安全更新备份 SHA 校验失败');
            versionBackup=dest;
            await VR761Vault.modify(this.vault,current,bytes);
            updated++;
          }else{
            if(await this.adapter.exists(item.path))throw Error('文件刚刚被创建，拒绝覆盖');
            await VR761Vault.create(this.vault,item.path,bytes);
            created++;
          }
          if(await M.sha(await this.adapter.readBinary(item.path))!==v.sha256)
            throw Error('文件写入后 SHA-256 校验失败');
          this.state.known[item.path]={op:v.op,sha256:v.sha256,
            equivalentSha:await M.equivalentSha(bytes,item.path),
            versionId:v.versionId,at:v.eventAtUtc};
          await this.ack(v,'applied',null,null);
          changed.push({path:item.path,action:item.status,backup:versionBackup});
          await this.persist();
        }catch(err){errors.push({path:item.path,error:String(err.message||err)});}
      }
      // ACKs are delivery receipts, not forged by the sender.
      let ackFiles=0;
      try{ackFiles=await this.flushAck();}catch(err){errors.push({path:'回执',error:String(err.message||err)});}
      this.state.lastOperation={kind:'android-download',at:Date.now(),
        created,updated,deleted,acknowledgedDeletes,errors:errors.length};
      try{await this.publishInfo();}catch(err){errors.push({path:'info',error:String(err.message||err)});}
      await this.persist();
      return {created,updated,deleted,acknowledgedDeletes,equivalent,changed,errors,ackFiles};
    }finally{this.busy=false;}
  }
  async previewUpload(){
    const plan=await (this._v605BaseLatest||this.latestPlan.bind(this))();
    const byPath=M.obj();
    for(const i of plan.items)byPath[i.path]=i;
    const local=await this.scanVault();
    const ready=[],blocked=[],unchanged=[],republishable=[],deletions=[];
    for(const item of plan.items){
      if(item.status!=='local-deleted'||M.isSyncExcludedPath(item.path)||this.vrLocalPrivacyDeletion?.(item.path,this.state.known[item.path]))continue;
      const known=this.state.known[item.path],head=item.version;
      if(!known || known.op!=='upsert'||!head||
         known.versionId!==head.versionId || head.op!=='upsert')continue;
      deletions.push({path:item.path,op:'delete',size:0,sha256:null,
        parentVersionId:known.versionId,baseSha256:known.sha256});
    }
    for(const [path,f] of Object.entries(local.files).sort((a,b)=>a[0].localeCompare(b[0]))){
      if(M.isSyncExcludedPath(path)||this.v70Blocks?.(path))continue;
      const remote=byPath[path],known=this.state.known[path];
      if(!remote){
        if(known){ // Outbox package may have been moved away after a previous export.
          if(known.sha256===f.sha256){unchanged.push(path);continue;}
          blocked.push({path,reason:'已记录旧版本，但本机交换区缺少历史 ZIP；先导入群组历史'});
          continue;
        }
        ready.push({path,...f,parentVersionId:null,baseSha256:null});
        continue;
      }
      if(['same','equivalent'].includes(remote.status)){
        unchanged.push(path);
        if(remote.version?.op==='upsert'&&remote.localHash===f.sha256)
          republishable.push({path,sha256:f.sha256,versionId:remote.version.versionId});
        continue;
      }
      if(remote.status==='local-update'&&known?.versionId===remote.version?.versionId){
        if(known.op==='delete'){
          const authority=this.state.authorizedRestores?.[path];
          if(authority?.parentVersionId!==known.versionId||authority.sha256!==f.sha256){
            blocked.push({path,reason:'恢复版本缺少本机明确授权或文件已变化'});continue;
          }
        }
        ready.push({path,...f,parentVersionId:known.versionId,baseSha256:known.sha256});continue;
      }
      blocked.push({path,reason:`状态 ${remote.status}：禁止自动发布，以免覆盖分叉历史`});
    }
    deletions.sort((a,b)=>a.path.localeCompare(b.path));
    return {ready,blocked,unchanged,republishable,deletions,errors:local.errors,
      catalogWarnings:plan.catalog.warnings,catalogCount:plan.catalog.count,
      fingerprint:JSON.stringify({
        upserts:ready.map(x=>[x.path,x.sha256,x.parentVersionId,x.baseSha256]),
        same:republishable.map(x=>[x.path,x.sha256,x.versionId]),
        deletes:deletions.map(x=>[x.path,x.parentVersionId,x.baseSha256])
      })};
  }
  async safeExport(preview,{allowInitial=false,allowDeletes=false,selectedPaths=null,republishSame=false,onlyDeletions=false,expectedSelectedHashes=null,recoveryLinks=null}={}){
    if(this.busy)throw Error('已有同步操作正在执行');
    this.busy=true;
    try{
      const fresh=await this.previewUpload();
      if(fresh.fingerprint!==preview.fingerprint)throw Error('本机文件或历史发生变化，请重新预览');
      if(fresh.errors.length||fresh.catalogWarnings.length)throw Error('存在异常文件或损坏 ZIP，已停止上传');
      if(!fresh.catalogCount&&!Object.keys(this.state.known).length&&!allowInitial)
        throw Error('尚未导入任何群组历史：如果是首次创建新群组，需要在界面明确确认初次发布；加入已有群组请先导入历史 ZIP');
      await this.initFolders();
      const groups=[];let g=[],size=0;
      if(onlyDeletions&&!allowDeletes)throw Error('发布删除版本需要单独确认');
      let approved=onlyDeletions?[...fresh.deletions]:[...fresh.ready.map(x=>({...x,op:'upsert'})),
        ...(allowDeletes?fresh.deletions:[])];
      if(selectedPaths!==null){
        if(!Array.isArray(selectedPaths)||selectedPaths.length<1||selectedPaths.length>20000||allowDeletes&&!onlyDeletions)
          throw Error(onlyDeletions?'本机删除候选无效，需重新预览':'选择性增量只允许 1–25 个明确选中的新增或重新发布文件，不允许隐式删除');
        const selected=new Set(selectedPaths);
        if(selected.size!==selectedPaths.length)throw Error('选择性路径重复');
        if(onlyDeletions){
          const byDelete=new Map(fresh.deletions.map(x=>[x.path,x]));
          approved=[];
          for(const path of selectedPaths){
            const deletion=byDelete.get(path);if(!deletion)throw Error('本机删除候选已变化，请重新预览：'+path);
            approved.push(deletion);
          }
        }else{
        const byReady=new Map(fresh.ready.map(x=>[x.path,x]));
        const byPlan=new Map((await (this._v605BaseLatest||this.latestPlan.bind(this))()).items.map(x=>[x.path,x]));
        const scanned=await this.scanVault();
        approved=[];
        for(const path of selectedPaths){
          if(M.isSyncExcludedPath(path))throw Error('内部目录不可导出');
          M.safePath(path);
          const ready=byReady.get(path),resolution=recoveryLinks?.get(path)?.reviewResolution;
          if(resolution){
            const versions=(await this.scanCatalog()).byPath[path]||[];
            const parent=versions.find(v=>v.versionId===resolution.versionId&&v.op==='upsert'&&v.sha256===resolution.sha256);
            const file=scanned.files[path];
            if(!parent||!file||file.sha256!==parent.sha256||file.sha256!==expectedSelectedHashes?.get(path)||
               (recoveryLinks.get(path).mergeParents||[]).some(id=>!versions.some(v=>v.versionId===id)))
              throw Error('冲突正文或历史已变化，请重新审核：'+path);
            approved.push({path,size:file.size,sha256:file.sha256,parentVersionId:parent.versionId,baseSha256:parent.sha256,op:'upsert'});
            continue;
          }
          if(expectedSelectedHashes&&scanned.files[path]?.sha256!==expectedSelectedHashes.get(path))
            throw Error('文件已变化，请重新比对：'+path);
          if(ready){approved.push({...ready,op:'upsert'});continue;}
          if(!republishSame)throw Error('当前没有待发布的本机更改：'+path);
          const item=byPlan.get(path),known=this.state.known[path],f=scanned.files[path];
          const recovery=recoveryLinks?.get(path);
          if(recovery?.archivedHead&&item?.version?.versionId===recovery.parentVersionId&&item.version.op==='upsert'&&!known&&f&&f.sha256===item.localHash&&['same','create','safe-update'].includes(item.status)){
            approved.push({path,size:f.size,sha256:f.sha256,parentVersionId:item.version.versionId,baseSha256:item.version.sha256,op:'upsert'});continue;
          }
          if(!item||!['same','equivalent'].includes(item.status)||item.version?.op!=='upsert'||
             !known||known.op!=='upsert'||known.versionId!==item.version.versionId||
             !f||f.sha256!==item.localHash||known.sha256!==item.version.sha256)
            throw Error('已知版本或 SHA 不一致，无法重新发布：'+path);
          const matching=fresh.republishable.find(entry=>entry.path===path);
          if(!matching||matching.sha256!==f.sha256||matching.versionId!==known.versionId)
            throw Error('已一致文件在预览后发生变化：'+path);
          approved.push({path,size:f.size,sha256:f.sha256,
            parentVersionId:known.versionId,baseSha256:known.sha256,op:'upsert'});
        }
        }
      }
      if(recoveryLinks){
        for(const item of approved){
          const links=recoveryLinks.get(item.path);
          if(!links||links.parentVersionId!==(item.parentVersionId||null))
            throw Error('恢复版本的前序已变化：'+item.path);
          item.mergeParents=links.mergeParents;
        }
      }
      // All snapshot candidates (including deletions) are checked immediately
      // before writing immutable content packs.
      for(const x of approved){
        if(M.isSyncExcludedPath(x.path))throw Error('内部目录禁止生成删除版本');
        M.safePath(x.path);
        if(x.op==='upsert'&&x.size>32*1024*1024)
          throw Error('移动端单文件最多导出 32 MiB：'+x.path);
        if(g.length&&(g.length>=30||size+x.size>8*1024*1024)){groups.push(g);g=[];size=0;}
        g.push(x);size+=x.size;
      }
      if(g.length)groups.push(g);
      const files=[];
      for(const group of groups){
        const packId=M.uid(),seq=(this.state.seq||0)+1,zip=new this.zip(),entries=[];
        for(const x of group){
          const n=String(entries.length+1).padStart(4,'0');
          const e={path:x.path,versionId:`${packId}:${n}`,parentVersionId:x.parentVersionId,
            mergeParents:x.mergeParents||[],op:x.op,eventAtUtc:utc(),baseSha256:x.baseSha256,
            sha256:null,size:0,payload:null};
          if(x.op==='delete'){
            // Explicit confirmation plus race check: never invent deletion for
            // a newly recreated file or for a changed known-version head.
            if(this.vault.getAbstractFileByPath(x.path)||
               await this.adapter.exists(x.path))throw Error('文件已重新出现，停止删除发布：'+x.path);
            const known=this.state.known[x.path];
            if(!known||known.op!=='upsert'||known.versionId!==x.parentVersionId||
               known.sha256!==x.baseSha256)
              throw Error('删除候选历史已变化，请重新预览：'+x.path);
          }else{
            const file=this.vault.getAbstractFileByPath(x.path);
            if(!file)throw Error('文件已经不存在：'+x.path);
            const raw=M.bytes(await this.vault.readBinary(file));
            if(await M.sha(raw)!==x.sha256)throw Error('文件已变化，停止打包：'+x.path);
            e.sha256=x.sha256;e.size=raw.length;e.payload=`files/${n}.bin`;
            zip.file(e.payload,raw,{binary:true,compression:'DEFLATE',compressionOptions:{level:3}});
          }
          entries.push(e);
        }
        const manifest={format:'vaultrelay.content.v2',vaultGroupId:this.state.groupId,
          packId,originDeviceId:this.state.deviceId,originName:this.state.displayName||this.state.deviceId,
          originSeq:seq,createdAtUtc:utc(),entries};
        M.manifest(manifest,this.state.groupId);
        zip.file(VR_CONTENT_MANIFEST,JSON.stringify(manifest,null,2));
        const data=M.bytes(await zip.generateAsync({type:'uint8array',compression:'DEFLATE',
          compressionOptions:{level:3}}));
        const name=`${M.stamp()}__${this.state.deviceId}__${String(seq).padStart(8,'0')}__${packId.slice(0,8)}.zip`;
        await this.checkedPack(data,{filename:name});
        const out=this.paths().outbox+'/'+name;
        if(await this.adapter.exists(out))throw Error('同名 ZIP 已存在，拒绝覆盖');
        await this.adapter.writeBinary(out,bytesAB(data));
        const check=await this.checkedPack(await this.adapter.readBinary(out),{filename:name});
        if(check.manifest.packId!==packId)throw Error('生成的 ZIP 验证失败');
        // The exact pre-export known state is kept for a manual, guarded
        // withdrawal before a locally generated pack is handed to Baidu.
        // Historical pre-4.0.14 packs do NOT receive this trusted marker.
        const rollbackEntries=entries.map(e=>({
          path:e.path,versionId:e.versionId,
          previous:this.state.known[e.path]?
            JSON.parse(JSON.stringify(this.state.known[e.path])):null
        }));
        this.state.localDraftPacks[name]={
          packId,sha256:check.sha256,createdAtUtc:manifest.createdAtUtc,
          status:'local',entries:rollbackEntries
        };
        this.state.seq=seq;
        for(const e of entries){
          let equivalentSha=null;
          if(e.op==='upsert'){
            const f=this.vault.getAbstractFileByPath(e.path);
            equivalentSha=await M.equivalentSha(await this.vault.readBinary(f),e.path);
          }
          this.state.known[e.path]={op:e.op,sha256:e.sha256,versionId:e.versionId,
            equivalentSha,at:e.eventAtUtc};
          if(this.state.authorizedRestores?.[e.path])delete this.state.authorizedRestores[e.path];
        }
        this.state.lastOperation={kind:'android-export',at:Date.now(),zip:name};
        await this.persist();
        files.push({name,path:out,count:entries.length,size:data.length,
          deleted:entries.filter(e=>e.op==='delete').length});
      }
      if(files.length)await this.publishInfo();
      return {files,deleted:files.reduce((sum,f)=>sum+(f.deleted||0),0),
        skippedDeletes:allowDeletes?0:fresh.deletions.length,
        skipped:fresh.unchanged.length,blocked:fresh.blocked};
    }finally{this.busy=false;}
  }
}
module.exports={MobileEngine,TRANSFER,LIMIT_ZIP};

return module.exports;})();
// END ORIGINAL batch_VRMobileEngine
return {...VRMobileEngine,core:VRMobileCore};}
const selection=(()=>{
// BEGIN ORIGINAL batch_listSelection
  function selection(size){
    const selected=new Set();let anchor=null;
    return {selected,resetAnchor(){anchor=null;},toggle(i,on,shift=false,order=null){
      const from=order?order.indexOf(anchor):anchor,to=order?order.indexOf(i):i;
      const ids=shift&&from!==null&&from>=0&&to>=0
        ?order?order.slice(Math.min(from,to),Math.max(from,to)+1):Array.from({length:Math.abs(to-from)+1},(_,n)=>Math.min(from,to)+n)
        :[i];
      for(const id of ids)if(on)selected.add(id);else selected.delete(id);
      anchor=i;
    },all(on){selected.clear();if(on)for(let n=0;n<size;n++)selected.add(n);anchor=null;},
      invert(){for(let n=0;n<size;n++)if(selected.has(n))selected.delete(n);else selected.add(n);anchor=null;}};
  }
// END ORIGINAL batch_listSelection
return selection;})();
// BEGIN ORIGINAL batch_nativePlanSignature
function planSignature(plan){return JSON.stringify(plan.items.map(x=>[x.path,x.status,x.localHash||null,x.version?.versionId||null,x.version?.sha256||null,x.version?.packSha256||null,x.heads||null]));}
// END ORIGINAL batch_nativePlanSignature
return {mobile,selection,assertContent:assertVaultContentDestination,planSignature};
})();
