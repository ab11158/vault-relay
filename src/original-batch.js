// 9.2.0 unchanged native engine units from 8.7.5; assembly is separate.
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
// BEGIN ORIGINAL batch_vrLineDiff
function vrLineDiff(oldText,newText,limit=900){
  const a=oldText.replace(/\r\n/g,'\n').split('\n'),b=newText.replace(/\r\n/g,'\n').split('\n');
  if(a.length>limit||b.length>limit)throw Error('Text too large for inline diff');
  const n=a.length,m=b.length,dp=Array.from({length:n+1},()=>new Uint16Array(m+1));
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)dp[i][j]=a[i]===b[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
  const out=[];let i=0,j=0;
  while(i<n||j<m){
    if(i<n&&j<m&&a[i]===b[j]){out.push({type:'equal',a:i+1,b:j+1,text:a[i]});i++;j++;}
    else if(j<m&&(i===n||dp[i][j+1]>dp[i+1][j])){out.push({type:'add',a:null,b:j+1,text:b[j]});j++;}
    else{out.push({type:'remove',a:i+1,b:null,text:a[i]});i++;}
  }
  return out;
}
// END ORIGINAL batch_vrLineDiff
function desktop(){
// BEGIN ORIGINAL batch_VRCore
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
// END ORIGINAL batch_VRCore
// BEGIN ORIGINAL batch_VRMergeModule
const VRMergeModule=(()=>{const module={exports:{}};
'use strict';
// Merge-draft generator: conservative, three-way, line-based. No source version
// is discarded. When context cannot be matched, both full documents are shown.
const C=VRCore;

function lines(s){return s.replace(/\r\n/g,'\n').split('\n');}
function edits(base,variant){
  const diff=C.lineDiff(base,variant,900);
  const edits=[];let i=0,current=null;
  function flush(){
    if(current){current.end=i;edits.push(current);current=null;}
  }
  for(const row of diff){
    if(row.type==='equal'){flush();i++;}
    else if(row.type==='remove'){if(!current)current={start:i,add:[]};i++;}
    else if(row.type==='add'){if(!current)current={start:i,add:[]};current.add.push(row.text);}
  }
  flush();
  return edits;
}
function side(base,edits,start,end){
  let result=[],at=start;
  for(const e of edits){
    if(e.start>=end && !(e.start===end&&start===end))break;
    if(e.end<start||e.start>end)continue;
    result.push(...base.slice(at,e.start),...e.add);
    at=e.end;
  }
  result.push(...base.slice(at,end));
  return result;
}
function safeName(name){
  return String(name||'未命名终端').replace(/[\r\n<>&`\\[\\]{}*]/g,'').slice(0,64);
}
function sourceBlock(deviceName,color,contents){
  const kind=color==='blue'?'vr-blue':'vr-orange';
  const label=safeName(deviceName);
  const rows=[`<!-- VRMERGE:UNRESOLVED:${color}:START -->`,
    `> [!${kind}] ${label} 的版本（${color==='blue'?'蓝色':'橙色'}）`];
  for(const line of contents){
    rows.push('> '+line);
  }
  rows.push(`<!-- VRMERGE:UNRESOLVED:${color}:END -->`);
  return rows;
}
function generate(baseText,aText,bText,aName,bName){
  if(typeof aText!=='string'||typeof bText!=='string')throw Error('Both Markdown texts required');
  const prefix=[
    '> [!warning] Vault Relay 智能合并草稿',
    '> 蓝色来自 '+safeName(aName||'设备一')+'；橙色来自 '+safeName(bName||'设备二')+'。',
    '> 请逐段编辑，删除不需要的来源标记；确认之前不会发布正式版本。',
    ''
  ];
  if(aText===bText)return [...prefix,...lines(aText)].join('\n');
  if(baseText===null||baseText===undefined){
    return [...prefix,...sourceBlock(aName,'blue',lines(aText)),'',
      ...sourceBlock(bName,'orange',lines(bText)),''].join('\n');
  }
  try{
    const base=lines(baseText);
    const A=edits(baseText,aText),B=edits(baseText,bText);
    let output=[...prefix],index=0,ai=0,bi=0;
    while(index<=base.length && (ai<A.length||bi<B.length)){
      const start=Math.min(A[ai]?.start??Infinity,B[bi]?.start??Infinity);
      output.push(...base.slice(index,start));
      let end=start,ae=ai,be=bi,changed=true;
      while(changed){
        changed=false;
        while(ae<A.length && A[ae].start<=end){end=Math.max(end,A[ae].end);ae++;changed=true;}
        while(be<B.length && B[be].start<=end){end=Math.max(end,B[be].end);be++;changed=true;}
      }
      const av=side(base,A.slice(ai,ae),start,end),bv=side(base,B.slice(bi,be),start,end);
      if(av.join('\n')===bv.join('\n'))output.push(...av);
      else{
        output.push(...sourceBlock(aName,'blue',av),'',...sourceBlock(bName,'orange',bv),'');
      }
      index=end;ai=ae;bi=be;
    }
    output.push(...base.slice(index));
    return output.join('\n');
  }catch(err){
    return [...prefix,'> [!warning] 差异太复杂，以下完整保留两个版本，供人工编辑。','',
      ...sourceBlock(aName,'blue',lines(aText)),'',
      ...sourceBlock(bName,'orange',lines(bText)),''].join('\n');
  }
}
function unresolved(text){return /<!-- VRMERGE:UNRESOLVED:(blue|orange):(START|END) -->/.test(text);}
module.exports={generate,unresolved};

return module.exports;})();
// END ORIGINAL batch_VRMergeModule
// BEGIN ORIGINAL batch_VREngine
const VREngine=(()=>{const module={exports:{}};
'use strict';
const C=VRCore;
const VRMerge=VRMergeModule;
const nodeFs=require('fs');
const nodePath=require('path');
const nodeCrypto=require('crypto');
function sha(bytes){return nodeCrypto.createHash('sha256').update(bytes).digest('hex');}
function uid(){return nodeCrypto.randomBytes(16).toString('hex');}
function utc(clock){return new Date(clock()).toISOString();}
function stamp(clock){return utc(clock).replace(/[-:]/g,'').replace('.','').replace('Z','Z');}
function exists(p){try{return nodeFs.existsSync(p);}catch(_){return false;}}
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
function currentDigest(file){return file?sha(nodeFs.readFileSync(file)):null;}
function checkedChildDirectories(base,relative,create){
  let cursor=base;
  for(const part of relative.split(nodePath.sep).filter(Boolean)){
    cursor=nodePath.join(cursor,part);
    if(exists(cursor)){
      if(nodeFs.lstatSync(cursor).isSymbolicLink()||!nodeFs.statSync(cursor).isDirectory())throw Error('Unsafe symlink or file inside shared directory');
    }else if(create){nodeFs.mkdirSync(cursor);}
    else break;
  }
}
function assertSafeBase(vault,share){
  if(!nodePath.isAbsolute(vault)||!nodePath.isAbsolute(share))throw Error('Vault and shared folder must be absolute paths');
  if(!exists(vault)||!nodeFs.statSync(vault).isDirectory())throw Error('Vault folder does not exist');
  if(!exists(share)||!nodeFs.statSync(share).isDirectory())throw Error('Shared folder does not exist');
  const a=nodeFs.realpathSync(vault),b=nodeFs.realpathSync(share);
  const inside=(x,y)=>x===y||x.startsWith(y+nodePath.sep);
  if(inside(a,b))throw Error('共享目录不得包含知识库根目录');
  if(inside(b,a)){
    const permitted=nodePath.join(a,'VaultRelay-Transfer','internal','core');
    if(b!==permitted)throw Error('知识库内部交换区仅允许 VaultRelay-Transfer/internal/core');
    for(const relative of ['VaultRelay-Transfer',nodePath.join('VaultRelay-Transfer','internal'),nodePath.join('VaultRelay-Transfer','internal','core')]){
      const part=nodePath.join(a,relative);
      if(!exists(part)||nodeFs.lstatSync(part).isSymbolicLink()||!nodeFs.statSync(part).isDirectory())
        throw Error('交换目录缺失或包含符号链接');
    }
  }
  return {vault:a,share:b};
}
function emptyState(deviceId,groupId){
  return {schema:2,deviceId,groupId,shareRoot:'',syncEnabled:false,exitUploadContent:false,
    seq:0,messageSeq:0,known:{},processed:{},seenInfo:{},seenAck:{},acks:{},publishedAckIds:{},receivedAcks:{},
    displayName:'',groupName:'',devices:{},drafts:{},setupComplete:false,initialReviewComplete:false,
    schedule:{lastInfoAt:0,lastContentAt:0,lastAckAt:0,lastReceiveAt:0,firstPendingAt:0,lastPendingAt:0,pendingFingerprint:''},
    lastOperation:null,errors:[]};
}
class V2Engine{
  constructor({vaultPath,state,zip,persist,clock=Date.now}){
    this.vaultPath=vaultPath;this.state=state;this.zip=zip;this.persist=persist||(async()=>{});this.clock=clock;
    C.validId(state.deviceId,C.DEVICE,'device');C.validId(state.groupId,C.GROUP,'group');
    if(!zip||typeof zip.loadAsync!=='function')throw Error('ZIP implementation required');
    for(const key of ['known','processed','seenInfo','seenAck','acks','publishedAckIds','receivedAcks'])this.state[key] ||= {};
    this.state.schedule||={};this.state.errors||=[];
    this.state.devices||={};this.state.drafts||={};
    this.running=false;
  }
  bindRoot(){
    C.validId(this.state.groupId,C.GROUP,'group');
    const p=assertSafeBase(this.vaultPath,this.state.shareRoot);
    return nodePath.join(p.share,'VaultRelay',this.state.groupId);
  }
  dirs(create=false){
    const r=this.bindRoot(),d={root:r,content:nodePath.join(r,'content'),info:nodePath.join(r,'info'),ack:nodePath.join(r,'ack')};
    const share=nodeFs.realpathSync(this.state.shareRoot);
    checkedChildDirectories(share,nodePath.join('VaultRelay',this.state.groupId),create);
    for(const child of ['content','info','ack'])checkedChildDirectories(share,nodePath.join('VaultRelay',this.state.groupId,child),create);
    return d;
  }
  setRoot(raw){
    const candidate=nodePath.resolve(String(raw||'').trim());
    const roots=assertSafeBase(this.vaultPath,candidate);
    this.state.shareRoot=roots.share;return this.state.shareRoot;
  }
  setGroup(raw){
    const id=String(raw||'').trim();C.validId(id,C.GROUP,'group');
    if(id===this.state.groupId)return id; // Idempotent; preserve ACKs, sequence and known versions.
    if(id!==this.state.groupId&&Object.keys(this.state.known).length)throw Error('This Vault already has versions; use a new empty Vault to join another group');
    if(id!==this.state.groupId&&this.state.syncEnabled)throw Error('Turn synchronization OFF before switching groups');
    this.state.groupId=id;
    this.state.seq=0;this.state.messageSeq=0;
    this.state.processed={};this.state.seenInfo={};this.state.seenAck={};this.state.acks={};this.state.publishedAckIds={};this.state.receivedAcks={};
    this.state.schedule={};
  }
  resetDeviceIdentity(){
    if(this.state.syncEnabled)throw Error('Cannot change identity while automatic sync is ON');
    if(Object.keys(this.state.drafts||{}).length)
      throw Error('Finish or independently export merge drafts before changing device identity');
    // Make a fresh per-installation author identity, but retain the Vault and
    // the shared group. Existing versions remain in immutable historical ZIPs.
    this.state.deviceId=`vr-${uid()}`;
    this.state.seq=0;this.state.messageSeq=0;
    this.state.known={};this.state.processed={};this.state.seenInfo={};
    this.state.seenAck={};this.state.acks={};this.state.publishedAckIds={};
    this.state.receivedAcks={};this.state.schedule={};
    this.state.drafts={};this.state.machineChanged=false;this.state.initialReviewComplete=false;
    return this.state.deviceId;
  }
  vaultFile(rel){
    C.safePath(rel);
    assertVaultContentDestination(this.vault,rel);
    const base=nodeFs.realpathSync(this.vaultPath),candidate=nodePath.resolve(base,...rel.split('/'));
    if(!candidate.startsWith(base+nodePath.sep))throw Error('Vault path traversal');
    let cur=base;
    for(const segment of rel.split('/')){
      cur=nodePath.join(cur,segment);
      if(exists(cur)&&nodeFs.lstatSync(cur).isSymbolicLink())throw Error('Symlink paths are not allowed');
    }
    return candidate;
  }
  scanVault(){
    const root=nodeFs.realpathSync(this.vaultPath),snapshot={},privatePaths=this.v70PrivatePaths?.();let excluded=0;
    const walk=(dir,prefix)=>{
      const children=nodeFs.readdirSync(dir,{withFileTypes:true});
      for(const ent of children){
        const rel=prefix?prefix+'/'+ent.name:ent.name;
        if(/\.vrwrite-[a-f0-9]{32}$/.test(ent.name)){excluded++;continue;}
        if(C.isSyncExcludedPath(rel)||isObsidianConfigPath(this.vault,rel)||privatePaths?.has(rel.normalize('NFC').toLowerCase())){excluded++;continue;}
        try{C.safePath(rel);}catch(_){excluded++;continue;}
        if(ent.isSymbolicLink()){excluded++;continue;}
        const full=nodePath.join(dir,ent.name);
        if(ent.isDirectory())walk(full,rel);
        else if(ent.isFile()){
          const stat=nodeFs.statSync(full);
          if(stat.size>C.MAX_FILE){snapshot[rel]={error:'File exceeds 128 MiB safety limit',size:stat.size};continue;}
          snapshot[rel]={sha256:sha(nodeFs.readFileSync(full)),size:stat.size,mtime:stat.mtimeMs};
        }else excluded++;
      }
    };
    walk(root,'');return {files:snapshot,excluded};
  }
  pendingPlan(){
    const {files,excluded}=this.scanVault();const changes=[];const errors=[];
    for(const [p,f] of Object.entries(files).sort((a,b)=>a[0].localeCompare(b[0]))){
      if(C.isSyncExcludedPath(p)||this.v70Blocks?.(p))continue;
      if(f.error){errors.push({path:p,error:f.error});continue;}
      const known=this.state.known[p]||null;
      if(known&&known.op==='upsert'&&known.sha256===f.sha256)continue;
      if(known&&known.op==='upsert'&&known.equivalentSha&&/\.md$/i.test(p)){
        const localEq=C.equivalentSha(nodeFs.readFileSync(this.vaultFile(p)),p);
        if(localEq&&localEq===known.equivalentSha)continue;
      }
      changes.push({path:p,op:'upsert',sha256:f.sha256,size:f.size,mtime:f.mtime,
        baseSha256:known?.sha256||null,parentVersionId:known?.versionId||null,
        mergeParents:(known?.equivalentHeads||[]).filter(x=>x!==known.versionId)});
    }
    for(const [p,known] of Object.entries(this.state.known)){
      // A once-tracked file inside an excluded tree must NEVER become a
      // tombstone simply because scanning now skips its private directory.
      if(C.isSyncExcludedPath(p)||this.v70Blocks?.(p)||files[p]||known.op==='delete'||this.vrLocalPrivacyDeletion?.(p,known))continue;
      // A missing file has no stable filesystem mtime. Using the clock here
      // would change the plan between preview and commit and falsely reject
      // a legitimate delete. The actual event timestamp is set at commit.
      changes.push({path:p,op:'delete',sha256:null,size:0,mtime:0,
        baseSha256:known.sha256||null,parentVersionId:known.versionId||null});
    }
    changes.sort((a,b)=>a.path.localeCompare(b.path));
    return {changes,errors,excluded,totalFiles:Object.keys(files).length,
      upserts:changes.filter(x=>x.op==='upsert').length,deletions:changes.filter(x=>x.op==='delete').length};
  }
  schedulePending(plan){
    const s=this.state.schedule,fp=sha(Buffer.from(JSON.stringify(plan.changes.map(x=>[x.path,x.op,x.sha256]))));
    if(!plan.changes.length){s.firstPendingAt=0;s.lastPendingAt=0;s.pendingFingerprint='';return;}
    if(fp!==s.pendingFingerprint){if(!s.firstPendingAt)s.firstPendingAt=this.clock();s.lastPendingAt=this.clock();s.pendingFingerprint=fp;}
  }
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
  async scanCatalog(){
    const dir=this.dirs(false).content;
    const result={packages:[],byPath:{},warnings:[],count:0};
    if(!exists(dir))return result;
    const names=nodeFs.readdirSync(dir).filter(n=>/^\d{8}T\d{9}Z__vr-[a-z0-9]{16,64}__\d{6,12}__[a-f0-9]{8}\.zip$/.test(n)).sort();
    if(names.length>50000)throw Error('Too many ZIPs; indexing limit reached');
    for(const name of names){
      const f=nodePath.join(dir,name);
      try{
        if(nodeFs.lstatSync(f).isSymbolicLink())throw Error('Symlinked ZIP is not allowed');
        const rec=await this.readPack(f,true);
        const parts=name.match(/^\d{8}T\d{9}Z__(vr-[a-z0-9]{16,64})__(\d{6,12})__[a-f0-9]{8}\.zip$/);
        if(!parts||parts[1]!==rec.manifest.originDeviceId||Number(parts[2])!==rec.manifest.originSeq)throw Error('Filename and manifest origin/sequence disagree');
        result.count++;
        const info={name,path:f,packId:rec.manifest.packId,createdAtUtc:rec.manifest.createdAtUtc,
          originDeviceId:rec.manifest.originDeviceId,originSeq:rec.manifest.originSeq,sha256:rec.sha256,size:rec.bytes,
          entryCount:rec.manifest.entries.length};
        result.packages.push(info);
        for(const entry of rec.manifest.entries){
          if(C.isSyncExcludedPath(entry.path)||isObsidianConfigPath(this.vault,entry.path))continue;
          (result.byPath[entry.path] ||= []).push({...entry,packId:info.packId,packPath:f,packName:name,
            packSha256:info.sha256,originDeviceId:info.originDeviceId,
            originName:rec.manifest.originName||this.state.devices?.[info.originDeviceId]?.name||info.originDeviceId,
            createdAtUtc:info.createdAtUtc});
        }
      }catch(e){if(!(e instanceof VRRetiredZipError))result.warnings.push({file:name,error:String(e.message||e)});}
    }
    // ZIPs with unexpected names are never treated as verified content.
    const all=nodeFs.readdirSync(dir).filter(n=>n.endsWith('.zip'));
    for(const n of all)if(!names.includes(n))result.warnings.push({file:n,error:'Unrecognized ZIP filename'});
    return result;
  }
  async reconcileSelf(){
    const cat=await this.scanCatalog();
    let recovered=0;
    for(const [p,versions] of Object.entries(cat.byPath)){
      const mine=versions.filter(v=>v.originDeviceId===this.state.deviceId);
      for(const v of mine){
        const seq=cat.packages.find(x=>x.packId===v.packId)?.originSeq||0;
        this.state.seq=Math.max(this.state.seq,seq);
      }
      const h=C.heads(versions),last=h.head,known=this.state.known[p]||null;
      if(!last||last.originDeviceId!==this.state.deviceId)continue;
      const live=this.scanLocalOne(p);
      if(!((last.op==='upsert'&&live===last.sha256)||(last.op==='delete'&&!live)))continue;
      if(known?.versionId===last.versionId)continue;
      if(!known || last.parentVersionId===known.versionId){
        this.state.known[p]={op:last.op,sha256:last.sha256,versionId:last.versionId,at:last.eventAtUtc};
        recovered++;
      }
    }
    if(recovered)await this.persist();
    return {recovered,warnings:cat.warnings};
  }
  scanLocalOne(p){const full=this.vaultFile(p);return exists(full)?currentDigest(full):null;}
  async backup(options={}){
    if(this.backingUp)throw Error('Backup already running');
    this.backingUp=true;
    try{return await this.performBackup(options);}finally{this.backingUp=false;}
  }
  async performBackup({plan,allowDeletes=false,skipPaths=[]}={}){
    const now=this.pendingPlan();
    if(plan&&sha(Buffer.from(JSON.stringify(plan.changes)))!==sha(Buffer.from(JSON.stringify(now.changes))))
      throw Error('Local files changed after preview; please preview again');
    if(now.errors.length)throw Error(`${now.errors.length} oversized/unreadable files; backup cannot be reported complete`);
    if(now.deletions&&!allowDeletes){
      // Upserts still proceed, but deletion tombstones require explicit confirmation.
    }
    const omitted=new Set(skipPaths);
    const pending=now.changes.filter(e=>(allowDeletes||e.op!=='delete')&&!omitted.has(e.path));
    if(pending.length)this.dirs(true);
    if(!pending.length)return {written:0,files:0,skippedDeletes:now.deletions,errors:[]};
    const groups=[];let current=[],bytes=0;
    for(const entry of pending){
      if(current.length&&(current.length>=40||bytes+entry.size>32*1024*1024)){
        groups.push(current);current=[];bytes=0;
      }
      current.push(entry);bytes+=entry.size;
      if(current.length===1&&bytes>32*1024*1024){groups.push(current);current=[];bytes=0;}
    }
    if(current.length)groups.push(current);
    const summary={written:0,files:0,skippedDeletes:allowDeletes?0:now.deletions,errors:[],packages:[]};
    for(const group of groups){
      const seq=this.state.seq+1,packId=uid(),zip=new this.zip(),entries=[];
      for(const x of group){
        const index=entries.length+1,number=String(index).padStart(4,'0');
        const e={path:x.path,versionId:`${packId}:${number}`,parentVersionId:x.parentVersionId,
          mergeParents:x.mergeParents||[],op:x.op,
          eventAtUtc:new Date(x.mtime||this.clock()).toISOString(),baseSha256:x.baseSha256,
          sha256:x.op==='delete'?null:x.sha256,size:x.size,payload:x.op==='delete'?null:`files/${number}.bin`};
        if(x.op==='upsert'){
          const buf=nodeFs.readFileSync(this.vaultFile(x.path));
          if(buf.length!==x.size||sha(buf)!==x.sha256)throw Error('File changed during backup: '+x.path);
          zip.file(e.payload,buf,{binary:true,compression:'DEFLATE',compressionOptions:{level:3}});
        }entries.push(e);
      }
      const manifest={format:'vaultrelay.content.v2',vaultGroupId:this.state.groupId,packId,
        originDeviceId:this.state.deviceId,originName:this.state.displayName||this.state.deviceId,
        originSeq:seq,createdAtUtc:utc(this.clock),entries};
      C.manifest(manifest,this.state.groupId);
      zip.file(VR_CONTENT_MANIFEST,JSON.stringify(manifest,null,2));
      const bytes=await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:3}});
      if(bytes.length>C.MAX_PACK)throw Error('ZIP exceeds safe size');
      const name=`${stamp(this.clock)}__${this.state.deviceId}__${String(seq).padStart(8,'0')}__${packId.slice(0,8)}.zip`;
      const dest=nodePath.join(this.dirs(true).content,name);
      atomicWrite(dest,bytes);
      const reread=await this.readPack(dest,true);
      if(reread.manifest.packId!==packId)throw Error('Written pack verification failed');
      this.state.seq=seq;
      for(const e of entries)this.state.known[e.path]={op:e.op,sha256:e.sha256,
        equivalentSha:e.op==='upsert'?C.equivalentSha(nodeFs.readFileSync(this.vaultFile(e.path)),e.path):null,
        versionId:e.versionId,at:e.eventAtUtc};
      this.state.schedule.lastContentAt=this.clock();
      this.state.lastOperation={kind:'backup',at:this.clock(),fileCount:entries.length,zip:name,localOnly:true};
      await this.persist();
      summary.written++;summary.files+=entries.length;summary.packages.push(name);
    }
    this.schedulePending(this.pendingPlan());await this.persist();
    return summary;
  }
  async latestPlan(){
    const catalog=await this.scanCatalog(),{files:local}=this.scanVault();
    const items=[];
    for(const [p,versions] of Object.entries(catalog.byPath).sort((a,b)=>a[0].localeCompare(b[0]))){
      if(C.isSyncExcludedPath(p)||this.v70Blocks?.(p))continue; // historical paths are not restored
      const h=C.heads(versions);
      if(h.warnings.length)catalog.warnings.push(...h.warnings.map(error=>({file:p,error})));
      // Parallel heads with provably identical Markdown content are logically
      // equivalent. Do not manufacture a user-visible conflict. Preserve ALL
      // parent IDs so the next real edit joins the version graph.
      let equivalentHeads=false,head=null;
      if(h.heads.length>1&&!h.warnings.length&&!h.missingParents.length&&
        h.heads.every(v=>v.op==='upsert')){
        const ordered=h.heads.slice().sort((a,b)=>a.versionId.localeCompare(b.versionId));
        if(ordered.every(v=>v.sha256===ordered[0].sha256)){
          equivalentHeads=true;head=ordered[0];
        }else if(/\.md$/i.test(p)&&ordered.length<=24&&
           ordered.every(v=>v.size<=16*1024*1024)){
          try{
            const equivalents=await Promise.all(ordered.map(async v=>
              C.equivalentSha(await this.payload(v),p)));
            if(equivalents[0]!==null&&equivalents.every(v=>v===equivalents[0])){
              equivalentHeads=true;head=ordered[0];
            }
          }catch(_){/* Any unreadable source must stay a fork, never equal. */}
        }
      }
      if((h.fork&&!equivalentHeads)||h.warnings.length||h.missingParents.length){
        items.push({path:p,status:'fork',heads:h.heads.map(v=>v.versionId),versions:h.heads,
          localHash:local[p]?.sha256||null,missingParents:h.missingParents});
        continue;
      }
      if(!head)head=h.head;
      if(!head)continue;
      const v=head,here=local[p]?.sha256||null,known=this.state.known[p];
      const equivalentHeadIds=equivalentHeads?h.heads.map(x=>x.versionId).sort():null;
      let status='same',formatAnalysis=null,equivalentHash=null;
      if(local[p]?.error)status='local-error';
      else if(v.op==='delete'){
        const recovery=this.state.authorizedRestores?.[p];
        const keep=this.state.deletionDecisions?.[p];
        status=!here?'absent':
          (recovery?.parentVersionId===v.versionId &&
           recovery?.sha256===here && known?.op==='delete' &&
           known.versionId===v.versionId)?'local-update':
          (keep?.versionId===v.versionId && keep?.localSha256===here &&
           known?.op==='upsert' && known.versionId===v.parentVersionId)?'delete-kept':
          (known?.op==='upsert'&&known.sha256===here&&
           known.versionId===v.parentVersionId)?'delete-review':'conflict';
      }
      else if(!here){
        // Missing after a version was already accepted/published locally is a
        // deletion intention candidate, never an instruction to restore it.
        // If the head advanced meanwhile, keep a conflict rather than deleting.
        status=known?.op==='upsert'
          ? (known.versionId===v.versionId?'local-deleted':'conflict')
          : 'create';
      }
      else if(here===v.sha256)status='same';
      else{
        // First SHA is an exact byte hash; second SHA normalizes only BOM and
        // CRLF/LF for valid UTF-8 Markdown. Equivalent files stay untouched.
        if(/\.md$/i.test(p) && v.size<=16*1024*1024 && local[p]?.size<=16*1024*1024){
          try{
            const cloud=await this.payload(v),live=nodeFs.readFileSync(this.vaultFile(p));
            const a=C.equivalentSha(cloud,p),b=C.equivalentSha(live,p);
            if(a!==null&&a===b){
              status='equivalent';equivalentHash=a;
              if(cloud.length<=512*1024&&live.length<=512*1024)
                formatAnalysis=C.compareTextBytes(cloud,live);
            }
          }catch(_){/* never treat missing or corrupt source as equivalent */}
        }
        if(status!=='equivalent'){
          const localIsKnown=known?.sha256===here||
            (known?.equivalentSha&&
             C.equivalentSha(nodeFs.readFileSync(this.vaultFile(p)),p)===known.equivalentSha);
          const isCurrentHead=known?.versionId===v.versionId||
            (equivalentHeadIds||[]).includes(known?.versionId);
          status=localIsKnown&&C.isAncestor(known?.versionId,v,versions)
            &&!isCurrentHead?'safe-update':
            isCurrentHead?'local-update':'conflict';
        }
      }
      items.push({path:p,status,localHash:here,version:v,
        equivalentHeadIds,formatAnalysis,equivalentHash,missingParents:h.missingParents});
    }
    const counts=Object.fromEntries(
      ['create','safe-update','same','equivalent','local-update','local-deleted','delete-review','delete-kept','conflict','fork','absent','local-error']
        .map(k=>[k,items.filter(e=>e.status===k).length]));
    counts.byteSame=counts.same;
    counts.same+=counts.equivalent; // user-facing count includes format equivalence
    counts.formatOnly=counts.equivalent;
    return {items,catalog,at:this.clock(),counts};
  }
  async previewUpload(){
    const plan=await (this._v605BaseLatest||this.latestPlan.bind(this))(),byPath=Object.create(null);
    for(const item of plan.items)byPath[item.path]=item;
    const local=this.scanVault(),ready=[],blocked=[],unchanged=[],republishable=[],deletions=[],errors=[];
    for(const [path,file] of Object.entries(local.files))
      if(file.error)errors.push({path,error:file.error});
    for(const item of plan.items){
      if(item.status!=='local-deleted'||C.isSyncExcludedPath(item.path)||this.vrLocalPrivacyDeletion?.(item.path,this.state.known[item.path]))continue;
      const known=this.state.known[item.path],head=item.version;
      if(!known||known.op!=='upsert'||!head||known.versionId!==head.versionId||head.op!=='upsert')continue;
      deletions.push({path:item.path,op:'delete',size:0,sha256:null,
        parentVersionId:known.versionId,baseSha256:known.sha256});
    }
    for(const [path,file] of Object.entries(local.files).sort((a,b)=>a[0].localeCompare(b[0]))){
      if(C.isSyncExcludedPath(path)||file.error)continue;
      const remote=byPath[path],known=this.state.known[path];
      if(!remote){
        if(known){
          if(known.op==='upsert'&&known.sha256===file.sha256){unchanged.push(path);continue;}
          blocked.push({path,reason:'已记录旧版本，但本机交换区缺少历史 ZIP；先导入群组历史'});continue;
        }
        ready.push({path,...file,parentVersionId:null,baseSha256:null});continue;
      }
      if(['same','equivalent'].includes(remote.status)){
        unchanged.push(path);
        if(remote.version?.op==='upsert'&&remote.localHash===file.sha256)
          republishable.push({path,sha256:file.sha256,versionId:remote.version.versionId});
        continue;
      }
      if(remote.status==='local-update'&&known?.versionId===remote.version?.versionId){
        if(known.op==='delete'){
          const authority=this.state.authorizedRestores?.[path];
          if(authority?.parentVersionId!==known.versionId||authority.sha256!==file.sha256){
            blocked.push({path,reason:'恢复版本缺少本机明确授权或文件已变化'});continue;
          }
        }
        ready.push({path,...file,parentVersionId:known.versionId,baseSha256:known.sha256});continue;
      }
      blocked.push({path,reason:`状态 ${remote.status}：禁止自动发布，以免覆盖分叉历史`});
    }
    deletions.sort((a,b)=>a.path.localeCompare(b.path));
    return {ready,blocked,unchanged,republishable,deletions,errors,
      catalogWarnings:plan.catalog.warnings,catalogCount:plan.catalog.count,
      fingerprint:JSON.stringify({
        upserts:ready.map(x=>[x.path,x.sha256,x.parentVersionId,x.baseSha256]),
        same:republishable.map(x=>[x.path,x.sha256,x.versionId]),
        deletes:deletions.map(x=>[x.path,x.parentVersionId,x.baseSha256])
      })};
  }
  async adoptEqualVersions(preview){
    let adopted=0;
    for(const item of preview.items){
      if(!['same','equivalent'].includes(item.status)||!item.version||item.version.op!=='upsert')continue;
      const v=item.version;
      const before=this.state.known[item.path];
      const equivalentSha=item.status==='equivalent'?item.equivalentHash:
        C.equivalentSha(nodeFs.readFileSync(this.vaultFile(item.path)),item.path);
      const newState={op:'upsert',sha256:v.sha256,versionId:v.versionId,
        equivalentHeads:item.equivalentHeadIds||null,
        at:v.eventAtUtc,equivalentSha,localSha:item.localHash};
      if(JSON.stringify(before)!==JSON.stringify(newState)){
        this.state.known[item.path]=newState;adopted++;
      }
      // This device has verified that it already possesses the received
      // version (perhaps with different CRLF/BOM bytes). It may acknowledge
      // that fact without pretending byte identity.
      if(v.originDeviceId!==this.state.deviceId){
        const outcome=item.status==='equivalent'?'equivalent':'same';
        const key=this.state.groupId+'|'+v.originDeviceId+'|'+v.versionId+'|'+(v.sha256||'delete');
        const ackId=sha(Buffer.from(key+'|'+outcome+'|'+this.state.deviceId));
        this.state.acks[ackId]={format:'vaultrelay.ack.v2',ackId,
          vaultGroupId:this.state.groupId,fromDeviceId:this.state.deviceId,toDeviceId:v.originDeviceId,
          packId:v.packId,versionId:v.versionId,path:v.path,contentSha256:v.sha256,outcome,
          equivalentSha256:item.status==='equivalent'?equivalentSha:null,
          localOriginalSha256:item.status==='equivalent'?item.localHash:null,
          createdAtUtc:utc(this.clock)};
        this.state.processed[key]={outcome,at:this.clock()};
      }
    }
    if(adopted)await this.persist();
    return adopted;
  }
  // A new device can contribute independent differences, but only after the
  // user explicitly authorizes uploading those branches. Automatic background
  // synchronization never publishes unreviewed conflicts.
  async safeUpload({allowFirstJoinBranches=false,allowDeletes=false,onlyDeletions=false,
    selectedPaths=null,expectedFingerprint=null,republishSame=false}={}){
    if(onlyDeletions&&!allowDeletes)throw Error('发布删除版本需要单独确认');
    const uploadPreview=await this.previewUpload();
    if(expectedFingerprint&&uploadPreview.fingerprint!==expectedFingerprint)
      throw Error('本机文件或历史发生变化，请重新扫描');
    let selected=null;
    if(selectedPaths!==null){
      if(!Array.isArray(selectedPaths)||!selectedPaths.length||selectedPaths.length>20000||
         new Set(selectedPaths).size!==selectedPaths.length)throw Error('本次类别没有有效候选文件');
      const eligible=new Set((onlyDeletions?uploadPreview.deletions:uploadPreview.ready).map(x=>x.path));
      if(republishSame&&!onlyDeletions)for(const item of uploadPreview.republishable)eligible.add(item.path);
      const branchPaths=new Set(allowFirstJoinBranches?(await (this._v605BaseLatest||this.latestPlan.bind(this))()).items
        .filter(x=>['conflict','fork'].includes(x.status)&&x.localHash&&!this.state.known[x.path]&&!x.missingParents?.length)
        .map(x=>x.path):[]);
      if(selectedPaths.some(path=>!eligible.has(path)&&!branchPaths.has(path)))throw Error('所选路径已不属于本次扫描候选，请重新预览');
      selected=new Set(selectedPaths);
    }
    const preview=await (this._v605BaseLatest||this.latestPlan.bind(this))();
    if(preview.catalog.warnings.length)throw Error('Historical ZIP warnings; resolve them before uploading');
    await this.adoptEqualVersions(preview);
    // When a real edit follows several byte-different but content-equivalent
    // heads, publish one descendant referencing every equal head. Preserve
    // the local content's verified common equivalent hash.
    for(const item of preview.items){
      if(item.status!=='local-update'||!item.equivalentHeadIds?.length)continue;
      const known=this.state.known[item.path];
      if(!known||!item.equivalentHeadIds.includes(known.versionId))continue;
      const canonical=item.version;
      known.versionId=canonical.versionId;
      known.sha256=canonical.sha256;
      known.equivalentHeads=item.equivalentHeadIds;
      known.equivalentSha=C.equivalentSha(await this.payload(canonical),item.path);
    }
    const skipPaths=new Set();
    const branches=[];
    const known=this.state.known;
    for(const item of preview.items){
      const v=item.version;
      if(['fork','local-error','safe-update','delete-review','equivalent','same'].includes(item.status)){
        skipPaths.add(item.path);
        if(item.status==='fork'&&allowFirstJoinBranches&&!known[item.path]&&
           item.localHash&&!item.missingParents?.length&&(!selected||selected.has(item.path)))
          branches.push(item);
        continue;
      }
      if(item.status==='conflict'){
        // A current edit is a safe successor only if this device actually
        // previously accepted the head it is editing.
        if(known[item.path]?.versionId===v?.versionId)continue;
        skipPaths.add(item.path);
        if(allowFirstJoinBranches&&!known[item.path]&&item.localHash&&v?.op==='upsert'&&(!selected||selected.has(item.path)))
          branches.push(item);
      }
    }
    const sameParts=[];
    if(republishSame&&selected&&!onlyDeletions){
      for(const entry of uploadPreview.republishable){
        if(!selected.has(entry.path))continue;
        const item=preview.items.find(candidate=>candidate.path===entry.path);
        const known=this.state.known[entry.path],head=item?.version;
        const bytes=nodeFs.readFileSync(this.vaultFile(entry.path));
        if(!['same','equivalent'].includes(item?.status)||head?.versionId!==entry.versionId||
           known?.versionId!==entry.versionId||sha(bytes)!==entry.sha256)
          throw Error('已一致文件在预览后发生变化：'+entry.path);
        sameParts.push({path:entry.path,bytes,parentVersionId:head.versionId,baseSha256:head.sha256,
          mergeParents:(item.equivalentHeadIds||[]).filter(id=>id!==head.versionId)});
      }
    }
    const plan=this.pendingPlan();
    if(onlyDeletions){
      for(const entry of plan.changes)if(entry.op!=='delete'||selected&&!selected.has(entry.path))skipPaths.add(entry.path);
    }else if(selected){
      for(const entry of plan.changes)if(!selected.has(entry.path))skipPaths.add(entry.path);
    }else{
    }
    const summary=await this.backup({plan,allowDeletes,skipPaths:[...skipPaths]});
    for(let start=0;start<sameParts.length;){
      const batch=[];let size=0;
      while(start<sameParts.length&&batch.length<30){
        const next=sameParts[start];
        if(batch.length&&size+next.bytes.length>8*1024*1024)break;
        if(this.scanLocalOne(next.path)!==sha(next.bytes)||this.state.known[next.path]?.versionId!==next.parentVersionId)
          throw Error('已一致文件在打包前发生变化：'+next.path);
        batch.push(next);size+=next.bytes.length;start++;
      }
      const published=await this.publishVersions(batch,{kind:'manual-republish'});
      (summary.packages ||= []).push(published.pack);
    }
    const branchResults=[];
    for(const item of branches){
      const staged=await this.publishLocalBranch(item);
      if(staged?.pack)branchResults.push(staged);
    }
    // Even when all local files are equivalent and no content ZIP is
    // needed, a deliberate manual upload publishes this device's info and
    // acknowledgements for remote versions it has verified.
    this.writeInfoSync(true,true);
    await this.publishAck(true);
    this.state.initialReviewComplete=true; // explicit reviewed manual upload
    await this.persist();
    return {...summary,adopted:preview.counts.same,skipped:skipPaths.size,
      conflicting:preview.counts.conflict+preview.counts.fork,
      branches:branchResults.length,branchResults};
  }
  async publishLocalBranch(item){
    if(!item||!['conflict','fork'].includes(item.status)||!item.localHash)
      throw Error('A current verified conflict or fork is required');
    if(this.state.known[item.path])
      throw Error('Only previously untracked first-join files can create an independent root branch');
    const latest=await (this._v605BaseLatest||this.latestPlan.bind(this))(),candidate=latest.items.find(x=>x.path===item.path);
    if(!candidate||candidate.status!==item.status||candidate.localHash!==item.localHash)
      throw Error('Conflict changed; recheck before first-join upload');
    if(item.status==='conflict'&&
      (candidate.version?.versionId!==item.version?.versionId||!item.version))
      throw Error('Chosen shared version changed');
    if(item.status==='fork'){
      if(item.missingParents?.length||candidate.missingParents?.length)
        throw Error('Remote fork has incomplete version history');
      const before=(item.heads||[]).slice().sort().join('|');
      const after=(candidate.heads||[]).slice().sort().join('|');
      if(before!==after)throw Error('The remote fork changed during staging');
    }
    const data=nodeFs.readFileSync(this.vaultFile(item.path));
    if(sha(data)!==item.localHash)throw Error('Local file changed during first-join upload');
    // A device with the same content as any already stored head does not
    // need to upload its own duplicate, even if other heads remain divergent.
    const heads=item.status==='fork'?candidate.versions||[]:[candidate.version];
    const localEq=C.equivalentSha(data,item.path);
    for(const v of heads){
      if(v.op!=='upsert')continue;
      let matched=v.sha256===item.localHash;
      if(!matched&&localEq){
        const remote=await this.payload(v);
        matched=C.equivalentSha(remote,item.path)===localEq;
      }
      if(matched){
        this.state.known[item.path]={op:'upsert',sha256:v.sha256,
          equivalentSha:localEq,localSha:item.localHash,
          versionId:v.versionId,at:v.eventAtUtc};
        await this.persist();
        return {alreadyExists:true,versionId:v.versionId};
      }
    }
    return this.publishVersions([{path:item.path,bytes:data,parentVersionId:null,
      baseSha256:null,mergeParents:[]}],{kind:'first-join-branch'});
  }
  async publishVersions(parts,{kind='manual-merge'}={}){
    if(this.publishing)throw Error('Version publication already in progress');
    this.publishing=true;
    try{
      const current=await this.scanCatalog();
      if(current.warnings.length)throw Error('Historical catalog contains damaged or unverified ZIPs');
      if(!parts.length||parts.length>40)throw Error('Invalid publication size');
      const paths=new Set();
      for(const item of parts){
        C.safePath(item.path);
        if(paths.has(item.path))throw Error('Duplicate published path');
        paths.add(item.path);
        if(!Buffer.isBuffer(item.bytes)||item.bytes.length>C.MAX_FILE)
          throw Error('File exceeds allowed publication size');
        if(item.parentVersionId&&
           !current.byPath[item.path]?.some(v=>v.versionId===item.parentVersionId))
          throw Error('Chosen parent version is missing');
      }
      const seq=Math.max(this.state.seq||0,
        ...current.packages.filter(x=>x.originDeviceId===this.state.deviceId).map(x=>x.originSeq))+1;
      const packId=uid(),zip=new this.zip(),entries=[];
      for(const item of parts){
        const n=String(entries.length+1).padStart(4,'0');
        const e={path:item.path,versionId:`${packId}:${n}`,parentVersionId:item.parentVersionId||null,
          mergeParents:item.mergeParents||[],op:'upsert',eventAtUtc:utc(this.clock),
          baseSha256:item.baseSha256||null,sha256:sha(item.bytes),size:item.bytes.length,
          payload:`files/${n}.bin`};
        zip.file(e.payload,item.bytes,{binary:true,compression:'DEFLATE',compressionOptions:{level:3}});
        entries.push(e);
      }
      const manifest={format:'vaultrelay.content.v2',vaultGroupId:this.state.groupId,packId,
        originDeviceId:this.state.deviceId,originName:this.state.displayName||this.state.deviceId,
        originSeq:seq,createdAtUtc:utc(this.clock),entries};
      C.manifest(manifest,this.state.groupId);
      zip.file(VR_CONTENT_MANIFEST,JSON.stringify(manifest,null,2));
      const bytes=await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:3}});
      if(bytes.length>C.MAX_PACK)throw Error('Published ZIP too large');
      const name=`${stamp(this.clock)}__${this.state.deviceId}__${String(seq).padStart(8,'0')}__${packId.slice(0,8)}.zip`;
      const dest=nodePath.join(this.dirs(true).content,name);
      atomicWrite(dest,bytes);
      const verified=await this.readPack(dest,true);
      if(verified.manifest.packId!==packId)throw Error('Written ZIP did not verify');
      this.state.seq=seq;
      for(const e of entries){
        this.state.known[e.path]={op:'upsert',sha256:e.sha256,
          equivalentSha:C.equivalentSha(parts.find(x=>x.path===e.path).bytes,e.path),
          versionId:e.versionId,at:e.eventAtUtc};
        if(this.state.authorizedRestores?.[e.path])delete this.state.authorizedRestores[e.path];
      }
      this.state.lastOperation={kind,at:this.clock(),zip:name,paths:[...paths]};
      this.state.schedule.lastContentAt=this.clock();
      await this.persist();
      return {pack:name,entries};
    }finally{this.publishing=false;}
  }
  privateBackup(p){
    const source=this.vaultFile(p);if(!exists(source))return null;
    const backupDir=nodePath.join(this.vaultPath,'VaultRelay-Transfer','recovery','backups');
    checkedChildDirectories(nodeFs.realpathSync(this.vaultPath),nodePath.join('VaultRelay-Transfer','recovery','backups'),true);
    const name=`${this.clock()}-${sha(Buffer.from(p)).slice(0,16)}-${uid().slice(0,8)}.bin`;
    const dest=nodePath.join(backupDir,name);
    atomicWrite(dest,nodeFs.readFileSync(source));return dest;
  }
  writeVault(p,bytes,expected){
    const file=this.vaultFile(p),current=currentDigest(exists(file)?file:null);
    if(current!==expected)throw Error('Local file changed during download: '+p);
    const backupPath=current!==null?this.privateBackup(p):null;
    nodeFs.mkdirSync(nodePath.dirname(file),{recursive:true});
    const stage=file+'.vrwrite-'+uid();
    atomicWrite(stage,bytes);
    try{
      if(currentDigest(exists(file)?file:null)!==expected)throw Error('Local file changed during write: '+p);
      nodeFs.renameSync(stage,file);
    }finally{
      if(exists(stage))nodeFs.unlinkSync(stage);
    }
    if(sha(nodeFs.readFileSync(file))!==sha(bytes))throw Error('Local write verification failed');
    return {backupPath,sha256:sha(bytes)};
  }
  async payload(v){
    const rec=await this.readPack(v.packPath,true);
    const e=rec.manifest.entries.find(e=>e.versionId===v.versionId&&e.path===v.path);
    if(!e||e.op!=='upsert'||e.sha256!==v.sha256)throw Error('Historical version missing or invalid');
    const bytes=await rec.zip.file(e.payload).async('nodebuffer');
    if(sha(bytes)!==e.sha256)throw Error('Historical file hash mismatch');
    return bytes;
  }
  async writeImported(path,bytes,expected){
    if(!this.vault)return this.writeVault(path,bytes,expected);
    const target=this.vaultFile(path),current=currentDigest(exists(target)?target:null);
    if(current!==expected)throw Error('Local file changed during download: '+path);
    const backupPath=current!==null?this.privateBackup(path):null;
    const file=this.vault.getAbstractFileByPath(path);
    if(current===null)await VR761Vault.create(this.vault,path,bytes);
    else{
      if(!file||file.children)throw Error('文件列表尚未就绪，请重新审核：'+path);
      if(currentDigest(target)!==expected)throw Error('Local file changed during write: '+path);
      await VR761Vault.modify(this.vault,file,bytes);
    }
    if(sha(nodeFs.readFileSync(target))!==sha(bytes))throw Error('Local write verification failed');
    return {backupPath,sha256:sha(bytes)};
  }
  async applyPlan(preview,{auto=false,allowDeletes=false}={}){
    const latest=await this.latestPlan();
    if(latest.catalog.warnings.length)
      throw Error('Remote history has damaged or incomplete ZIPs; download safely blocked');
    // Re-check latest catalog and all affected local hashes; prevent stale plan writes.
    if(JSON.stringify(latest.items.map(x=>[x.path,x.status,x.version?.versionId,
        x.version?.sha256,x.version?.packSha256,x.localHash,x.equivalentHeadIds,x.heads]))!==
      JSON.stringify(preview.items.map(x=>[x.path,x.status,x.version?.versionId,
        x.version?.sha256,x.version?.packSha256,x.localHash,x.equivalentHeadIds,x.heads])))
      throw Error('Download preview is stale. Run the preview again.');
    const counts={created:0,updated:0,equal:0,conflicts:0,deletions:0,skipped:0,createdPaths:[],updatedPaths:[],skippedPaths:[],errors:[],undoRecords:[]};
    for(const item of latest.items){
      if(C.isSyncExcludedPath(item.path)||C.isSyncExcludedPath(item.version?.path)){
        counts.skipped++;continue; // no write, no delete, no ACK for protected dirs
      }
      if(!item.version){counts.conflicts++;continue;}
      const v=item.version;
      if(auto&&v.originDeviceId===this.state.deviceId){counts.skipped++;continue;}
      const key=this.state.groupId+'|'+v.originDeviceId+'|'+v.versionId+'|'+(v.sha256||'delete');
      let outcome='skipped';
      try{
        assertVaultContentDestination(this.vault,item.path);
        assertVaultContentDestination(this.vault,v.path);
        if(item.status==='same'||item.status==='equivalent'||item.status==='absent'){
          outcome=item.status==='equivalent'?'equivalent':'same';counts.equal++;if(item.status==='equivalent')counts.skippedPaths.push(item.path);
          this.state.known[item.path]={op:v.op,sha256:v.sha256,versionId:v.versionId,
            at:v.eventAtUtc,equivalentHeads:item.equivalentHeadIds||null,
            equivalentSha:item.status==='equivalent'?item.equivalentHash:
              (v.op==='upsert'?C.equivalentSha(nodeFs.readFileSync(this.vaultFile(item.path)),item.path):null),
            localSha:item.localHash};
        }else if(item.status==='create'||item.status==='safe-update'){
          const data=await this.payload(v);
          const write=await this.writeImported(v.path,data,item.localHash);
          counts.undoRecords.push({path:item.path,action:item.status,
            backupAbsolutePath:write.backupPath||null,beforeSha:item.localHash,
            afterSha:v.sha256,afterVersionId:v.versionId});
          counts[item.status==='create'?'created':'updated']++;
          counts[item.status==='create'?'createdPaths':'updatedPaths'].push(item.path);
          outcome='applied';
          this.state.known[item.path]={op:v.op,sha256:v.sha256,versionId:v.versionId,
            equivalentSha:C.equivalentSha(data,item.path),
            equivalentHeads:item.equivalentHeadIds||null,at:v.eventAtUtc};
        }else if(item.status==='delete-review'&&allowDeletes&&!auto){
          const target=this.vaultFile(v.path);
          if(currentDigest(target)!==item.localHash)throw Error('Deletion source changed');
          const backupAbsolutePath=this.privateBackup(v.path);
          if(this.vault){
            const file=this.vault.getAbstractFileByPath(v.path);
            if(!file||file.children||currentDigest(target)!==item.localHash)throw Error('Deletion source changed');
            assertVaultContentDestination(this.vault,v.path);
            await this.vault.delete(file);
          }else nodeFs.unlinkSync(target);
          if(exists(target))throw Error('Deletion failed');
          counts.undoRecords.push({path:item.path,action:'delete',
            backupAbsolutePath,beforeSha:item.localHash,afterSha:null,
            afterVersionId:v.versionId});
          this.state.known[item.path]={op:'delete',sha256:null,versionId:v.versionId,at:v.eventAtUtc};
          counts.deletions++;outcome='applied';
        }else if(item.status==='conflict'||item.status==='delete-review'||item.status==='local-error'){
          counts.conflicts++;outcome='conflict';
        }else{counts.skipped++;continue;}
        this.state.processed[key]={outcome,at:this.clock()};
        if(v.originDeviceId!==this.state.deviceId){
          const ackId=sha(Buffer.from(key+'|'+outcome+'|'+this.state.deviceId));
          this.state.acks[ackId]={format:'vaultrelay.ack.v2',ackId,vaultGroupId:this.state.groupId,
            fromDeviceId:this.state.deviceId,toDeviceId:v.originDeviceId,packId:v.packId,
            versionId:v.versionId,path:v.path,contentSha256:v.sha256,outcome,
            equivalentSha256:item.status==='equivalent'?item.equivalentHash:null,
            localOriginalSha256:item.status==='equivalent'?item.localHash:null,
            createdAtUtc:utc(this.clock)};
        }
        await this.persist();
      }catch(e){counts.errors.push({path:v.path,error:String(e.message||e)});}
    }
    if(!auto&&counts.errors.length===0)this.state.initialReviewComplete=true;
    this.state.lastOperation={kind:auto?'auto-import':'download',at:this.clock(),counts};await this.persist();
    return counts;
  }
  writeInfoSync(force=false,manual=false){
    if(!this.state.syncEnabled&&!manual)return null;
    const d=this.dirs(true);const seq=++this.state.messageSeq;
    const infoId=`${this.state.deviceId}-${String(seq).padStart(8,'0')}-${uid().slice(0,8)}`;
    const knownEntries=Object.entries(this.state.known).filter(([path])=>!this.v70Blocks?.(path)).sort((a,b)=>a[0].localeCompare(b[0]));
    const versionsHash=sha(Buffer.from(JSON.stringify(knownEntries.map(([p,v])=>[p,v.sha256,v.versionId,v.op]))));
    const body={format:'vaultrelay.info.v2',vaultGroupId:this.state.groupId,originDeviceId:this.state.deviceId,
      infoId,deviceName:this.state.displayName||this.state.deviceId,createdAtUtc:utc(this.clock),lastContentAt:this.state.schedule.lastContentAt||0,
      knownVersionCount:knownEntries.length,knownVersionsSha256:versionsHash,
      pendingAckCount:Object.keys(this.state.acks).length};
    const target=nodePath.join(d.info,this.state.deviceId,`${infoId}.json`);
    atomicWrite(target,Buffer.from(JSON.stringify(body)));
    this.state.schedule.lastInfoAt=this.clock();return target;
  }
  async publishInfo(force=false){
    if(!this.state.syncEnabled)return {off:true};
    const file=this.writeInfoSync(force);await this.persist();return {file,localOnly:true};
  }
  async receiveInfo(){
    const root=this.dirs(false).info;let processed=0,ignored=0;
    if(!exists(root))return {processed,ignored};
    for(const device of nodeFs.readdirSync(root)){
      if(device===this.state.deviceId){ignored++;continue;}
      if(!C.DEVICE.test(device))continue;
      const dir=nodePath.join(root,device);if(!nodeFs.statSync(dir).isDirectory()||nodeFs.lstatSync(dir).isSymbolicLink())continue;
      for(const name of nodeFs.readdirSync(dir).filter(x=>x.endsWith('.json'))){
        const f=nodePath.join(dir,name);if(nodeFs.lstatSync(f).isSymbolicLink())continue;
        const key=device+'|'+name;
        if(this.state.seenInfo[key]){ignored++;continue;}
        try{
          if(nodeFs.statSync(f).size>1024*1024)throw Error('Oversized info');
          const bytes=nodeFs.readFileSync(f),x=JSON.parse(bytes.toString('utf8'));
          if(x.format!=='vaultrelay.info.v2'||x.vaultGroupId!==this.state.groupId||x.originDeviceId!==device||
             x.infoId+'.json'!==name||!Number.isSafeInteger(x.knownVersionCount)||
             !/^[a-f0-9]{64}$/.test(x.knownVersionsSha256))throw Error('Invalid info message');
          if(typeof x.deviceName==='string'&&x.deviceName.length<=80&&
             !/[\u0000-\u001f]/.test(x.deviceName))
            this.state.devices[device]={name:x.deviceName,at:this.clock()};
          this.state.seenInfo[key]={hash:sha(bytes),at:this.clock()};processed++;
        }catch(e){this.error('Info '+name+': '+String(e.message||e));}
      }
    }
    if(processed)await this.persist();return {processed,ignored};
  }
  async publishAck(){await this.persist();return {count:0,files:0};}
  async receiveAck(){return {accepted:0,ignored:0};}
  async tick(){
    if(!this.state.syncEnabled)return {off:true};
    if(this.running)return {busy:true};
    this.running=true;
    try{
      this.dirs(true);
      const now=this.clock(),s=this.state.schedule,plan=this.pendingPlan();this.schedulePending(plan);
      const result={pending:plan.changes.length,info:0,backups:0,receive:null,ack:0,errors:[]};
      if(now-(s.lastReceiveAt||0)>=60000){
        await this.receiveInfo();await this.receiveAck();
        const preview=await this.latestPlan();result.receive=await this.applyPlan(preview,{auto:true});
        s.lastReceiveAt=now;
      }
      if(plan.upserts&&now-(s.lastContentAt||0)>=15*60000 &&
        (now-(s.lastPendingAt||now)>=5*60000||now-(s.firstPendingAt||now)>=30*60000)){
        try{
          // An editor may silently rewrite CRLF/BOM. Do not auto-publish this
          // as a new version; users may still explicitly back up such changes.
          const safety=await this.latestPlan();
          const skipPaths=safety.items.filter(x=>x.formatAnalysis?.kind==='format-only').map(x=>x.path);
          result.formatOnlyDeferred=skipPaths.length;
          const sent=await this.safeUpload({allowFirstJoinBranches:false,allowDeletes:false});result.backups=sent.written;
        }catch(e){result.errors.push(String(e.message||e));this.error(e.message||e);}
      }
      if(now-(s.lastInfoAt||0)>=5*60000){await this.publishInfo();result.info++;}
      if(now-(s.lastAckAt||0)>=5*60000){const a=await this.publishAck();result.ack=a.count;}
      await this.persist();return result;
    }finally{this.running=false;}
  }
  async historicalComparison(version){
    const bytes=version.op==='upsert'?await this.payload(version):null;
    const currentFile=this.vaultFile(version.path),current=exists(currentFile)?nodeFs.readFileSync(currentFile):null;
    const currentHash=current?sha(current):null;
    const isMarkdown=/\.md$/i.test(version.path);
    let diff=null,formatAnalysis=null,isLatestHead=false;
    if(isMarkdown&&bytes!==null&&current!==null){
      formatAnalysis=C.compareTextBytes(bytes,current);
      if(bytes.length<=256*1024&&current.length<=256*1024){
        const decoder=new TextDecoder('utf-8',{fatal:true});
        try{diff=C.lineDiff(decoder.decode(bytes),decoder.decode(current));}catch(e){diff={error:String(e.message||e)};}
      }
      if(formatAnalysis.kind==='format-only'){
        const catalog=await this.scanCatalog(),h=C.heads(catalog.byPath[version.path]||[]);
        isLatestHead=!h.fork&&!h.warnings.length&&h.head?.versionId===version.versionId&&
          h.head?.sha256===version.sha256&&h.head?.packSha256===version.packSha256;
      }
    }
    return {version,currentHash,currentSize:current?.length??null,status:C.describe(currentHash,version),
      diff,formatAnalysis,isLatestHead,canRestoreFormat:formatAnalysis?.kind==='format-only'&&isLatestHead&&!this.state.syncEnabled};
  }

  // Explicit conflict resolution. The local original is never erased without a
  // verified safety backup; the remote version is always preserved in immutable ZIP history.
  // A = latest verified content version in the shared directory, B = this Vault's local file.
  async resolveConflict(path,choice,expectedLocalSha,expectedVersionId,expectedPackSha256){
    if(this.resolvingConflict)throw Error('Another conflict resolution is still running');
    this.resolvingConflict=true;
    try{
      if(this.state.syncEnabled)throw Error('Turn automatic synchronization OFF before resolving conflicts');
      if(!['keep-cloud','keep-local','keep-both'].includes(choice))throw Error('Invalid conflict choice');
      C.safePath(path);
      if(!C.HASH.test(expectedLocalSha||''))throw Error('Invalid expected local SHA');
      const preview=await this.latestPlan();
      const item=preview.items.find(x=>x.path===path);
      if(!item||item.status!=='conflict'||!item.version||item.version.op!=='upsert')
        throw Error('Conflict has changed; refresh the conflict list');
      const v=item.version;
      if(item.localHash!==expectedLocalSha||v.versionId!==expectedVersionId||
         v.packSha256!==expectedPackSha256)
        throw Error('Selected conflict or local file changed; refresh the list');
      const headGraph=C.heads(preview.catalog.byPath[path]||[]);
      if(headGraph.fork||headGraph.heads.length!==1||
         headGraph.warnings.length||headGraph.missingParents.length)
        throw Error('Cloud version chain is ambiguous or incomplete; manual resolution is unavailable');
      const file=this.vaultFile(path);
      if(!exists(file))throw Error('Local original is no longer present');
      const localBytes=nodeFs.readFileSync(file);
      if(sha(localBytes)!==expectedLocalSha)throw Error('Local file changed while resolving; refresh');
      const remoteBytes=await this.payload(v);
      if(sha(remoteBytes)!==v.sha256)throw Error('Remote history could not be verified');
      if(this.state.syncEnabled||this.scanLocalOne(path)!==expectedLocalSha)
        throw Error('Sync state or local file changed; refresh before resolving');
      if(choice==='keep-cloud'){
        const result=this.writeVault(path,remoteBytes,expectedLocalSha);
        this.state.known[path]={op:'upsert',sha256:v.sha256,versionId:v.versionId,at:v.eventAtUtc};
        this.state.lastOperation={kind:'resolve-conflict',choice,at:this.clock(),
          path,backupPath:result.backupPath,sha256:v.sha256};
        await this.persist();
        return {choice,path,sha256:v.sha256,backupPath:result.backupPath,publishedZip:null};
      }
      // For keeping B, publish a NEW child of the verified cloud head so that
      // both peers eventually agree. Merely changing known[] would hide a conflict.
      // This is a manual operation and intentionally writes a new content ZIP while OFF.
      let copyPath=null;
      if(choice==='keep-both'){
        const ext=nodePath.posix.extname(path);
        const stem=path.slice(0,path.length-ext.length);
        const label=` (云端版-${stamp(this.clock).replace(/[^0-9]/g,'')}-${v.originDeviceId.slice(3,11)})`;
        let chosen=null;
        for(let n=0;n<1000;n++){
          const candidate=stem+label+(n?`-${n}`:'')+ext;
          C.safePath(candidate);
          if(preview.catalog.byPath[candidate]||exists(this.vaultFile(candidate)))continue;
          chosen=candidate;break;
        }
        if(!chosen)throw Error('No safe unused filename for retaining both versions');
        copyPath=chosen;
      }
      const backupPath=this.privateBackup(path); // snapshot B before declaring a resolution
      if(!backupPath)throw Error('Could not preserve local original');
      let copyCreated=false;
      if(copyPath){
        if(this.scanLocalOne(path)!==expectedLocalSha)throw Error('Local file changed after backup');
        this.writeVault(copyPath,remoteBytes,null);
        copyCreated=true;
      }
      const payloads=[{path,bytes:localBytes,parentVersionId:v.versionId,
        baseSha256:v.sha256}];
      if(copyPath)payloads.push({path:copyPath,bytes:remoteBytes,
        parentVersionId:null,baseSha256:null});
      try{
        // Re-check the remote graph before publishing the new immutable successor.
        const newer=await this.latestPlan();
        const current=newer.items.find(x=>x.path===path);
        if(!current||current.version?.versionId!==v.versionId||
           current.version?.packSha256!==v.packSha256||
           this.scanLocalOne(path)!==expectedLocalSha||this.state.syncEnabled)
          throw Error('Cloud or local content changed; no conflict resolution was published');
        if(copyPath&&(newer.catalog.byPath[copyPath]||this.scanLocalOne(copyPath)!==v.sha256))
          throw Error('Retained-copy path changed; refusing to publish');
        const seq=Math.max(this.state.seq||0,
          ...newer.catalog.packages.filter(x=>x.originDeviceId===this.state.deviceId).map(x=>x.originSeq))+1;
        const packId=uid(),zip=new this.zip(),entries=[];
        for(const item of payloads){
          if(item.bytes.length>C.MAX_FILE)throw Error('Conflict file exceeds safe upload limit');
          const num=String(entries.length+1).padStart(4,'0');
          const e={path:item.path,versionId:`${packId}:${num}`,
            parentVersionId:item.parentVersionId,op:'upsert',
            eventAtUtc:utc(this.clock),baseSha256:item.baseSha256,
            sha256:sha(item.bytes),size:item.bytes.length,payload:`files/${num}.bin`};
          zip.file(e.payload,item.bytes,{binary:true,compression:'DEFLATE',compressionOptions:{level:3}});
          entries.push(e);
        }
        const manifest={format:'vaultrelay.content.v2',vaultGroupId:this.state.groupId,
          packId,originDeviceId:this.state.deviceId,originSeq:seq,createdAtUtc:utc(this.clock),entries};
        C.manifest(manifest,this.state.groupId);
        zip.file(VR_CONTENT_MANIFEST,JSON.stringify(manifest,null,2));
        const bytes=await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:3}});
        if(bytes.length>C.MAX_PACK)throw Error('Conflict resolution ZIP exceeds package limit');
        if(this.scanLocalOne(path)!==expectedLocalSha||this.state.syncEnabled)
          throw Error('Local file changed during packaging; refusing publication');
        const name=`${stamp(this.clock)}__${this.state.deviceId}__${String(seq).padStart(8,'0')}__${packId.slice(0,8)}.zip`;
        const dest=nodePath.join(this.dirs(true).content,name);
        atomicWrite(dest,bytes);
        const verified=await this.readPack(dest,true);
        if(verified.manifest.packId!==packId)throw Error('Published conflict package verification failed');
        this.state.seq=seq;
        for(const e of entries)this.state.known[e.path]={
          op:'upsert',sha256:e.sha256,versionId:e.versionId,at:e.eventAtUtc};
        this.state.schedule.lastContentAt=this.clock();
        this.state.lastOperation={kind:'resolve-conflict',choice,at:this.clock(),
          path,copyPath,backupPath,zip:name,localOnly:true};
        await this.persist();
        return {choice,path,copyPath,backupPath,publishedZip:name,sha256:entries[0].sha256};
      }catch(err){
        // If a pre-publication failure occurred, the extra local file is harmless;
        // do not remove it if the ZIP may have been published already.
        // Explicitly report the interruption so that the user rechecks all state.
        throw Error('Conflict resolution incomplete; inspect new content ZIPs and the local copy before retrying. '+err.message);
      }
    }finally{this.resolvingConflict=false;}
  }

  draftRoot(){
    return nodePath.join(this.vaultPath,'Vault Relay 合并草稿');
  }
  findSharedAncestor(a,b,byPath){
    const lookup=new Map(byPath.map(v=>[v.versionId,v]));
    const collect=(v)=>{
      const out=new Map(),queue=[{id:v.versionId,d:0}];
      while(queue.length){
        const q=queue.shift();
        if(out.has(q.id))continue;
        out.set(q.id,q.d);
        const z=lookup.get(q.id);
        if(z)for(const parent of C.parentsOf(z))queue.push({id:parent,d:q.d+1});
      }
      return out;
    };
    const x=collect(a),y=collect(b);
    const common=[...x.keys()].filter(z=>y.has(z));
    common.sort((u,v)=>x.get(u)+y.get(u)-x.get(v)-y.get(v));
    return common.length?lookup.get(common[0]):null;
  }
  async beginSmartMerge(path){
    if(this.state.syncEnabled)throw Error('请先关闭自动同步，再创建合并草稿');
    if(!/\.md$/i.test(path))throw Error('智能合并目前只支持 Markdown 文件');
    C.safePath(path);
    if(this.state.drafts[path])throw Error('本文件已有待确认的智能合并草稿');
    let catalog=await this.scanCatalog(),h=C.heads(catalog.byPath[path]||[]);
    if(catalog.warnings.length||h.warnings.length||h.missingParents.length)
      throw Error('Historical content is incomplete; cannot safely create draft');
    if(h.heads.length===0)throw Error('No verified shared versions to merge');
    const currentFile=this.vaultFile(path);
    const current=exists(currentFile)?nodeFs.readFileSync(currentFile):null;
    if(h.heads.length===1){
      if(current===null)throw Error('Only one shared version exists and local file is missing');
      const v=h.head,localSha=sha(current),equiv=C.equivalentSha(current,path);
      const origin=await this.payload(v);
      if(localSha===v.sha256||(equiv&&equiv===C.equivalentSha(origin,path)))
        throw Error('Local file and shared version are already equivalent; no merge needed');
      const known=this.state.known[path];
      if(known?.versionId===v.versionId)
        throw Error('This is a normal local edit, not a branch conflict. Use Upload Files');
      if(known?.versionId && !catalog.byPath[path].some(x=>x.versionId===known.versionId))
        throw Error('Local base version missing from shared history');
      // Preserve the local independent version in a fully verified immutable ZIP
      // before writing the editable merge draft. This is a deliberate action.
      await this.publishVersions([{path,bytes:current,
        parentVersionId:known?.versionId||null,baseSha256:known?.sha256||null,
        mergeParents:[]}],{kind:'preserve-local-merge-source'});
      catalog=await this.scanCatalog();h=C.heads(catalog.byPath[path]||[]);
    }
    if(h.heads.length<2||!h.fork)
      throw Error('没有至少两个需要合并的独立版本');
    // With 3+ source devices, merge two branches at a time. The remaining
    // heads are never consumed without user review in later rounds.
    if(current!==null){
      const currentSha=sha(current);
      if(!h.heads.some(v=>v.sha256===currentSha)){
        const equiv=C.equivalentSha(current,path);
        let match=false;
        if(equiv)for(const v of h.heads){
          if(C.equivalentSha(await this.payload(v),path)===equiv){match=true;break;}
        }
        if(!match)throw Error('Local file contains additional unrecorded changes; export it before merging');
      }
    }
    const snapshot=h.heads.slice().sort((a,b)=>a.versionId.localeCompare(b.versionId));
    const sources=snapshot.slice(0,2);
    const [a,b]=sources;
    const ancestor=this.findSharedAncestor(a,b,catalog.byPath[path]||[]);
    const decoder=new TextDecoder('utf-8',{fatal:true});
    const bufA=await this.payload(a),bufB=await this.payload(b);
    if(bufA.length>512*1024||bufB.length>512*1024)
      throw Error('合并草稿暂支持单份不超过 512 KiB 的 Markdown');
    let ta,tb,base=null;
    try{
      ta=decoder.decode(bufA);tb=decoder.decode(bufB);
      if(ancestor&&ancestor.op==='upsert')base=decoder.decode(await this.payload(ancestor));
    }catch(err){throw Error('Markdown is not valid UTF-8: '+err.message);}
    const nameA=a.originName||a.originDeviceId,nameB=b.originName||b.originDeviceId;
    const merged=VRMerge.generate(base,ta,tb,nameA,nameB);
    const rel=nodePath.posix.join('Vault Relay 合并草稿',
      path.replace(/\.md$/i,'（智能合并）.md'));
    const abs=nodePath.join(this.vaultPath,...rel.split('/'));
    if(exists(abs))throw Error('Merge draft already exists: '+rel);
    const scan=await this.scanCatalog();
    const check=C.heads(scan.byPath[path]||[]);
    if(check.fork!==true||
       check.heads.map(v=>v.versionId).sort().join('|')!==snapshot.map(v=>v.versionId).sort().join('|'))
      throw Error('Shared versions changed while drafting; retry');
    atomicWrite(abs,Buffer.from(merged,'utf8'));
    const meta={originalPath:path,draftPath:rel,initialSha:sha(Buffer.from(merged,'utf8')),
      initialEquivalentSha:C.equivalentSha(Buffer.from(merged,'utf8'),rel),
      heads:sources.map(v=>({versionId:v.versionId,sha256:v.sha256,packSha256:v.packSha256})),
      snapshotHeads:snapshot.map(v=>({versionId:v.versionId,sha256:v.sha256,packSha256:v.packSha256})),
      remainingHeads:snapshot.length-2,sourceNames:[nameA,nameB],createdAt:this.clock(),edited:false};
    this.state.drafts[path]=meta;
    await this.persist();
    return meta;
  }
  async noteDraftModification(filePath,renameInApp=null){
    const draft=Object.values(this.state.drafts).find(x=>x.draftPath===filePath);
    if(!draft||draft.edited)return {changed:false};
    const src=nodePath.join(this.vaultPath,...filePath.split('/'));
    if(!exists(src))return {changed:false};
    const bytes=nodeFs.readFileSync(src);
    if(sha(bytes)===draft.initialSha ||
       (C.equivalentSha(bytes,filePath)===draft.initialEquivalentSha))
      return {changed:false};
    const targetRel=filePath.replace('（智能合并）.md','.md');
    if(targetRel===filePath||exists(nodePath.join(this.vaultPath,...targetRel.split('/'))))
      throw Error('Cannot rename edited merge draft: destination already exists');
    if(renameInApp)await renameInApp(filePath,targetRel);
    else nodeFs.renameSync(src,nodePath.join(this.vaultPath,...targetRel.split('/')));
    if(!exists(nodePath.join(this.vaultPath,...targetRel.split('/'))))
      throw Error('Merge draft rename could not be verified');
    draft.draftPath=targetRel;
    draft.edited=true;
    draft.renamedAt=this.clock();
    await this.persist();
    return {changed:true,draftPath:targetRel,originalPath:draft.originalPath};
  }
  async finishSmartMerge(path){
    if(this.state.syncEnabled)throw Error('Turn automatic sync OFF before publishing merged version');
    const draft=this.state.drafts[path];
    if(!draft)throw Error('No pending merge draft for this file');
    const abs=nodePath.join(this.vaultPath,...draft.draftPath.split('/'));
    if(!exists(abs))throw Error('Merge draft is missing');
    const originalDraft=nodeFs.readFileSync(abs);
    const text=new TextDecoder('utf-8',{fatal:true}).decode(originalDraft);
    // Strip the exact plugin-generated header before publishing a clean note.
    const clean=text.replace(/^> \[!warning\] Vault Relay 智能合并草稿\n> 蓝色来自 [^\n]*\n> 请逐段编辑，[^\n]*\n\n/,'');
    const merged=Buffer.from(clean,'utf8');
    if(!draft.edited||sha(merged)===draft.initialSha)
      throw Error('Please edit the smart-merge draft before finalizing');
    if(VRMerge.unresolved(text)||
       /^> \[!(info|warning|vr-blue|vr-orange)\] .*的版本（(蓝色|橙色)）/m.test(text))
      throw Error('未解决的蓝色/橙色来源标记仍存在，请先在草稿中编辑并移除');
    const catalog=await this.scanCatalog(),head=C.heads(catalog.byPath[path]||[]);
    const snapshot=draft.snapshotHeads||draft.heads;
    if(catalog.warnings.length||head.warnings.length||head.missingParents.length||
      !head.fork||head.heads.length!==snapshot.length)
      throw Error('Shared versions have changed or are incomplete; merge cannot be published');
    for(const ref of snapshot){
      const seen=head.heads.find(v=>v.versionId===ref.versionId &&
        v.sha256===ref.sha256&&v.packSha256===ref.packSha256);
      if(!seen)throw Error('One original version changed; recheck merge draft');
    }
    const localFile=this.vaultFile(path),before=exists(localFile)?sha(nodeFs.readFileSync(localFile)):null;
    // Replace only after verifying both historical versions and the exact
    // original file SHA. writeVault creates a separately checked local backup.
    const backup=this.writeVault(path,merged,before);
    const [parent,...extra]=draft.heads;
    const published=await this.publishVersions([{
      path,bytes:merged,parentVersionId:parent.versionId,
      baseSha256:parent.sha256,mergeParents:extra.map(x=>x.versionId)}],{kind:'smart-merge-final'});
    // Remove draft only after finished ZIP was verified; preserve its
    // contents in the new full-file history package.
    nodeFs.unlinkSync(abs);
    delete this.state.drafts[path];
    this.state.lastOperation={kind:'smart-merge-final',path,at:this.clock(),
      zip:published.pack,backupPath:backup.backupPath};
    await this.persist();
    return {path,published:published.pack,backupPath:backup.backupPath};
  }
  async exportLocalZip(target,{includeSettings=false}={}){
    const out=nodePath.resolve(String(target||''));
    const vault=nodeFs.realpathSync(this.vaultPath);
    if(!nodePath.isAbsolute(out)||out===vault||out.startsWith(vault+nodePath.sep))
      throw Error('Export ZIP must be outside the Obsidian Vault');
    if(!out.toLowerCase().endsWith('.zip'))throw Error('Export path must end with .zip');
    if(this.state.shareRoot&&exists(this.state.shareRoot)){
      const share=nodeFs.realpathSync(this.state.shareRoot);
      if(out===share||out.startsWith(share+nodePath.sep))
        throw Error('Offline ZIP must not be inside the Baidu synchronization folder');
    }
    if(exists(out))throw Error('Export filename already exists; choose another name');
    const files=[];
    const walk=(dir,prefix)=>{
      for(const ent of nodeFs.readdirSync(dir,{withFileTypes:true})){
        if(!includeSettings&&prefix===''&&ent.name==='.obsidian')continue;
        const rel=prefix?prefix+'/'+ent.name:ent.name;
        const full=nodePath.join(dir,ent.name);
        if(ent.isSymbolicLink())continue;
        if(ent.isDirectory())walk(full,rel);
        else if(ent.isFile()){
          const st=nodeFs.statSync(full);
          if(st.size>C.MAX_FILE)throw Error('Exported file exceeds 128 MiB: '+rel);
          files.push({path:rel,full,size:st.size});
        }
      }
    };
    walk(vault,'');
    if(!files.length)throw Error('No files found to export');
    const total=files.reduce((n,x)=>n+x.size,0);
    if(total>512*1024*1024)throw Error('Export exceeds 512 MiB in-memory safety limit');
    if(files.length>20000)throw Error('Too many files for single ZIP export');
    const zip=new this.zip(),manifest=[];
    for(const f of files){
      const bytes=nodeFs.readFileSync(f.full);
      if(bytes.length!==f.size)throw Error('File changed while exporting: '+f.path);
      zip.file(f.path,bytes,{binary:true,compression:'DEFLATE',compressionOptions:{level:3}});
      manifest.push({path:f.path,size:bytes.length,sha256:sha(bytes)});
    }
    const doc={format:'vaultrelay.offline-export.v1',createdAt:utc(this.clock),
      groupId:this.state.groupId,deviceName:this.state.displayName||null,
      includesSettings:includeSettings,files:manifest};
    const manifestPath='__VaultRelay_export_manifest.json';
    if(files.some(x=>x.path===manifestPath))throw Error('Reserved export manifest filename already exists');
    zip.file(manifestPath,JSON.stringify(doc,null,2));
    const output=await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:3}});
    if(output.length>512*1024*1024)throw Error('Generated export ZIP exceeds limit');
    // Detect external edits before committing export.
    for(const f of files)if(sha(nodeFs.readFileSync(f.full))!==manifest.find(x=>x.path===f.path)?.sha256)
      throw Error('A local file changed during export: '+f.path);
    atomicWrite(out,output);
    const verified=await this.zip.loadAsync(nodeFs.readFileSync(out));
    const saved=JSON.parse(await verified.file(manifestPath).async('string'));
    for(const entry of saved.files){
      const payload=verified.file(entry.path);
      if(!payload)throw Error('Missing ZIP entry '+entry.path);
      if(sha(await payload.async('nodebuffer'))!==entry.sha256)throw Error('Export ZIP SHA mismatch: '+entry.path);
    }
    return {output:out,files:manifest.length,bytes:output.length,includeSettings};
  }
  // A deliberate, OFF-only byte restoration from a verified *latest* history entry.
  // Never silently accept normalized text as byte-identical.
  async restoreFormatOnly(version,expectedCurrentSha){
    if(this.state.syncEnabled)throw Error('Turn synchronization OFF before repairing bytes');
    if(!version||version.op!=='upsert'||!/\.md$/i.test(version.path))throw Error('Only Markdown full versions are eligible');
    C.safePath(version.path);
    if(!C.HASH.test(expectedCurrentSha||''))throw Error('Invalid expected local hash');
    const catalog=await this.scanCatalog(),head=C.heads(catalog.byPath[version.path]||[]);
    const v=head.head;
    if(head.fork||head.warnings.length||!v||v.versionId!==version.versionId||
       v.sha256!==version.sha256||v.packSha256!==version.packSha256)
      throw Error('Selected historical version is not the latest unambiguous verified head');
    const file=this.vaultFile(v.path);
    if(!exists(file))throw Error('Current local file does not exist');
    const before=nodeFs.readFileSync(file),beforeSha=sha(before);
    if(beforeSha!==expectedCurrentSha)throw Error('Local file changed after comparison; compare again');
    const verifiedBytes=await this.payload(v);
    const analysis=C.compareTextBytes(verifiedBytes,before);
    if(analysis.kind!=='format-only')throw Error('Content is not confirmed format-only; refusing to overwrite');
    const result=this.writeVault(v.path,verifiedBytes,beforeSha);
    this.state.known[v.path]={op:v.op,sha256:v.sha256,versionId:v.versionId,at:v.eventAtUtc};
    this.state.lastOperation={kind:'format-restore',at:this.clock(),path:v.path,
      backupPath:result.backupPath,restoredSha:v.sha256};
    await this.persist();
    return {path:v.path,backupPath:result.backupPath,sha256:v.sha256,analysis};
  }
}
module.exports={V2Engine,emptyState,sha,uid,atomicWrite,assertSafeBase};

return module.exports;})();
// END ORIGINAL batch_VREngine
return {...VREngine,core:VRCore};}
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
// BEGIN ORIGINAL batch_physical
  function physical(p,relative){
    if(!OBS.Platform.isDesktopApp)return;
    const fs=require('node:fs'),n=require('node:path'),a=p.app.vault.adapter,base=a.getBasePath?.()||a.basePath;
    if(!n.isAbsolute(base||''))throw Error('知识库真实路径不可验证');
    const root=fs.realpathSync(base),target=n.resolve(root,...relative.split('/'));
    if(!target.startsWith(root+n.sep))throw Error('文件路径超出知识库');
    let cursor=root;
    for(const part of n.relative(root,target).split(n.sep)){cursor=n.join(cursor,part);const st=fs.lstatSync(cursor,{throwIfNoEntry:false});if(st&&(st.isSymbolicLink()||n.resolve(fs.realpathSync(cursor)).toLowerCase()!==n.resolve(cursor).toLowerCase()))throw Error('文件路径包含链接或重定向');}
  }
// END ORIGINAL batch_physical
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
return {desktop,mobile,physical,selection,assertContent:assertVaultContentDestination,planSignature};
})();
