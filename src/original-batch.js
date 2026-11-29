// Original 8.7.5 batch units. Wiring is in batch-adapter.js; source ranges and hashes are recorded.
const OriginalBatch = (() => {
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
// BEGIN ORIGINAL batch_VR_PACKAGE_MANIFEST
const VR_PACKAGE_MANIFEST='vaultrelay-package.json';
// END ORIGINAL batch_VR_PACKAGE_MANIFEST
// BEGIN ORIGINAL batch_VR_CONTENT_MANIFEST
const VR_CONTENT_MANIFEST='vaultrelay-content.json';
// END ORIGINAL batch_VR_CONTENT_MANIFEST
// BEGIN ORIGINAL batch_VR_SEALED_MANIFEST
const VR_SEALED_MANIFEST='vaultrelay-sealed.json';
// END ORIGINAL batch_VR_SEALED_MANIFEST
// BEGIN ORIGINAL batch_VR_LEGACY_MANIFEST
const VR_LEGACY_MANIFEST='manifest.json'; // Identify obsolete archives without opening their manifest.
// END ORIGINAL batch_VR_LEGACY_MANIFEST
// BEGIN ORIGINAL batch_VRRetiredZipError
class VRRetiredZipError extends Error {
  constructor(){super('旧格式增量 ZIP 已停用，请重新生成增量包');}
}
// END ORIGINAL batch_VRRetiredZipError
// BEGIN ORIGINAL batch_VRRetiredAckError
class VRRetiredAckError extends Error {
  constructor(){super('旧版 ACK 已停用，请重新生成增量 ZIP');}
}
// END ORIGINAL batch_VRRetiredAckError
// BEGIN ORIGINAL batch_VR_DOWNLOAD_BOX
const VR_DOWNLOAD_BOX='VaultRelay-Transfer/Dbox';
// END ORIGINAL batch_VR_DOWNLOAD_BOX
// BEGIN ORIGINAL batch_VR527UI
const VR527UI=(()=>{
  function expandable(el){
    if(!el || el.dataset?.vr527Expandable ||
       el.closest?.('.vru-warning,.vru-danger,.vr2-warning,.vr2-summary,.vr527-keep-full'))return;
    if(el.matches?.('.setting-item-description') && /删除|覆盖|回退|确认写入/.test(el.textContent||'')){
      el.classList.add('vr527-keep-full');return;
    }
    el.dataset.vr527Expandable='true';
    el.classList.add('vr527-collapsible');
    el.setAttribute('role','button');el.setAttribute('tabindex','0');
    el.setAttribute('aria-expanded','false');el.title='点击展开或收起完整文字';
    const flip=()=>{
      const expanded=el.classList.toggle('vr527-expanded');
      el.setAttribute('aria-expanded',String(expanded));
    };
    el.addEventListener('click',flip);
    el.addEventListener('keydown',event=>{
      if(event.key==='Enter'||event.key===' '){event.preventDefault();flip();}
    });
  }
  function enhance(root){
    if(!root?.querySelectorAll)return;
    const selector='.vru-one-line,.vru-ack-file-name,p.vru-meta,p.vru-help,p.vru-path,p.vru-subtitle,.vr2-help,'+
      '.vr2-panel .setting-item-description,.vr2-download .setting-item-description';
    if(root.matches?.(selector))expandable(root);
    for(const el of root.querySelectorAll(selector))expandable(el);
  }
  function observe(plugin){
    if(typeof document==='undefined'||typeof MutationObserver==='undefined')return;
    enhance(document.body);
    const observer=new MutationObserver(changes=>{
      for(const change of changes){
        if(change.target?.nodeType===1 && change.target.closest?.('.modal'))enhance(change.target);
        for(const node of change.addedNodes)if(node.nodeType===1)enhance(node);
      }
    });
    observer.observe(document.body,{childList:true,subtree:true});
    if(typeof plugin.register==='function')plugin.register(()=>observer.disconnect());
    else plugin._vr527TextObserver=observer;
  }
  function normalizeCloudPath(value){
    const raw=String(value||'').trim().replace(/\\/g,'/');
    if(!raw)return '';
    if(!raw.startsWith('/')||raw.length>1000||/[\x00-\x1f\x7f]/.test(raw)||
       raw.split('/').some(x=>x==='.'||x==='..'))throw Error('请填写以 / 开头的网盘目录，不填写网址或 Windows 盘符');
    return '/'+raw.split('/').filter(Boolean).join('/');
  }
  function uploadUrl(value){
    const path=normalizeCloudPath(value);
    return 'https://pan.baidu.com/disk/main#/index?category=all'+(path?'&path='+encodeURIComponent(path):'');
  }
  function directoryTarget(value,space='synchronization'){
    const input=String(value||'');
    if(/[\x00-\x1f\x7f\\]/.test(input))throw Error('百度网盘同步空间共享目录包含无效字符');
    const raw=input.trim();
    if(!['synchronization','main'].includes(space))throw Error('请选择同步空间或普通网盘');
    let path=raw;
    if(!raw.startsWith('/')){
      let url;
      try{url=new URL(raw);}catch(_){throw Error('请填写以 / 开头的目录，或官方 HTTPS 目录网址');}
      if(!/^https:\/\/pan\.baidu\.com\/disk\/(main|synchronization)#\/index\?/.test(raw) ||
         url.protocol!=='https:' || url.host!=='pan.baidu.com' || url.username || url.password ||
         !['/disk/main','/disk/synchronization'].includes(url.pathname) || url.search || !url.hash.startsWith('#/index?'))
        throw Error('只接受百度网盘官方 HTTPS 目录网址，不接受分享链接');
      const params=new URLSearchParams(url.hash.slice(8));
      if(params.getAll('path').length!==1)throw Error('目录网址必须包含唯一目录路径');
      path=params.get('path');space=url.pathname==='/disk/synchronization'?'synchronization':'main';
      // A main-route upload URL may address an explicit workspace path.
      if(path==='/_pcs_.workspace'||path.startsWith('/_pcs_.workspace/'))space='synchronization';
    }
    if(!path || /[\x00-\x1f\x7f\\]/.test(path) || /%[0-9a-f]{2}/i.test(path))
      throw Error('目录为空或含有不安全的编码');
    path=normalizeCloudPath(path);
    if(space==='synchronization' && path!=='/_pcs_.workspace' && !path.startsWith('/_pcs_.workspace/'))
      path='/_pcs_.workspace'+(path==='/'?'':path);
    if(space==='main' && (path==='/_pcs_.workspace'||path.startsWith('/_pcs_.workspace/')))
      throw Error('该完整路径属于同步空间，请选择同步空间');
    return {space,path};
  }
  function syncSpaceTarget(value){return directoryTarget(value,'synchronization');}
  function syncSpaceUrl(value){
    const target=syncSpaceTarget(value);
    return 'https://pan.baidu.com/disk/synchronization#/index?category=all&path='+encodeURIComponent(target.path);
  }
  function visibleDirectory(target){
    return target?.space==='synchronization'?(target.path.slice('/_pcs_.workspace'.length)||'/'):(target?.path||'');
  }
  function savedDirectory(data){
    const saved=data.cloudDirectoryTarget;
    if(!saved || !data.groupId || saved.groupId!==data.groupId)return null;
    const parsed=directoryTarget(saved.path,saved.space);
    if(parsed.path!==saved.path || parsed.space!==saved.space)throw Error('已保存的目录配置无效，请重新明确保存');
    return parsed;
  }
  function navigationTarget(data){
    const saved=savedDirectory(data);
    if(!saved)throw Error('请在公共设置保存百度网盘共享目录');
    return saved;
  }
  function ackRows(state){
    const labels={applied:'已正式导入',same:'内容相同，无需重复写入',equivalent:'内容等效',
      conflict:'存在冲突，尚未完成',rejected:'已拒绝导入'};
    const rows=[];
    for(const [kind,ledger] of [['received',state?.receivedAcks],['generated',state?.acks]]){
      for(const ack of Object.values(ledger||{})){
        if(!ack||typeof ack!=='object')continue;
        rows.push({kind,path:ack.path||'（未记录笔记路径）',
          from:ack.fromDeviceId||'未记录',to:ack.toDeviceId||'未记录',
          result:labels[ack.outcome]||('未知结果：'+String(ack.outcome||'未记录')),
          status:kind==='received'?'本机已登记此反馈':'本机已生成；对端是否收到需在对端核对',
          createdAtUtc:ack.createdAtUtc||null,ack});
      }
    }
    return rows.sort((a,b)=>String(b.createdAtUtc||'').localeCompare(String(a.createdAtUtc||'')));
  }
  function formatTime(value){
    if(!value)return '未记录';
    const date=new Date(value);
    return Number.isFinite(date.getTime())?date.toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false})+'（北京时间）':String(value);
  }
  return {expandable,enhance,observe,normalizeCloudPath,uploadUrl,directoryTarget,visibleDirectory,savedDirectory,navigationTarget,syncSpaceTarget,syncSpaceUrl,ackRows,formatTime};
})();
// END ORIGINAL batch_VR527UI
const Bridge=(()=>{const module={exports:{}};const Platform=OBS.Platform;
// BEGIN ORIGINAL batch_bridgeTools
const APP_VERSION = '0.2.0';
const LEGACY_ID = 'vault-relay-info-lab';
const FMT = 'vault-relay-transport-envelope';
const ROLES = ['content', 'info', 'ack'];
const TRANSFER = 'VaultRelay-Transfer';
const MAX_FILES = 120;
const MAX_ITEM_BYTES = 30 * 1024 * 1024;
const MAX_BUNDLE_BYTES = 75 * 1024 * 1024;
const utf8 = new TextEncoder();
const utf8Decoder = new TextDecoder('utf-8', {fatal:true});

function timestamp() {
  return new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
}
function platformName() {
  return Platform.isIosApp ? 'iOS' : Platform.isAndroidApp ? 'Android' : 'Windows';
}
function randomHex(count = 12) {
  const a = new Uint8Array(Math.ceil(count / 2));
  crypto.getRandomValues(a);
  return Array.from(a, v => v.toString(16).padStart(2,'0')).join('').slice(0, count);
}
function safeLabel(value) {
  return String(value || 'Vault').replace(/[\x00-\x1f\\\/:*?"<>|]/g,'_')
    .replace(/^\.+/,'').replace(/\s+/g,'_').slice(0,45) || 'Vault';
}
function validGroup(value) {
  return /^vg-[a-z0-9]{16,40}$/.test(String(value || ''));
}
// V4.0.8: transport envelope identity is NOT the native sync-core identity.
// Existing Windows V4 archives may use an older `vr-unified-<hex>` transport
// marker while their nested content/info/ACK devices use `vr-<id>`.
// Admit only these two known outer formats; do NOT relax native/ACK validation.
function validTransportDeviceId(value) {
  return typeof value==='string' && (
    /^vr-[a-z0-9]{16,64}$/.test(value) ||
    /^vr-unified-[a-f0-9]{16,64}$/.test(value)
  );
}
function validShareUrl(value) {
  try {
    const u = new URL(String(value || ''));
    return u.protocol === 'https:' && /(^|\.)pan\.baidu\.com$/.test(u.hostname)
      && u.pathname.startsWith('/s/');
  } catch (_) { return false; }
}
function safeRel(s) {
  if (typeof s !== 'string' || !s || s.length > 500 || s.includes('\\')
      || s.startsWith('/') || /^[A-Za-z]:/.test(s) || /[\x00-\x1f:*?\"<>|]/.test(s))
    return false;
  return s.split('/').every(x => x && x !== '.' && x !== '..'
    && !/[. ]$/.test(x) && !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(x)
    && !['__proto__','constructor','prototype'].includes(x));
}
function safeEntry(s) {
  return safeRel(s) && (/^(content|info|ack)\/.+$/.test(s)||isPrivateZip(s));
}
function asBytes(input) {
  return input instanceof Uint8Array ? input : new Uint8Array(input);
}
function hex(bytes) {
  return Array.from(bytes, v => v.toString(16).padStart(2,'0')).join('');
}
async function sha256(input) {
  if (!globalThis.crypto || !crypto.subtle)
    throw Error('当前运行环境缺少 SHA-256 校验能力，已拒绝操作');
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', asBytes(input))));
}
function joinBytes(parts) {
  let n = 0;
  for (const part of parts) n += part.length;
  const out = new Uint8Array(n);
  let i = 0;
  for (const part of parts) { out.set(part,i); i += part.length; }
  return out;
}
let crcTable;
function crc32(u8) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n=0; n<256; n++) {
      let c=n;
      for (let k=0; k<8; k++) c=(c&1)?((c>>>1)^0xedb88320):(c>>>1);
      crcTable[n]=c>>>0;
    }
  }
  let c=0xffffffff;
  for (const v of u8) c=crcTable[(c^v)&255]^(c>>>8);
  return (c^0xffffffff)>>>0;
}

// Current feedback envelope fingerprints.
const ACK_HASH=/^[a-f0-9]{64}$/;
// V5.2.3: human-facing aliases are mandatory before any new transmission.
// External short names are labels only. The native engine always
// stores content feedback facts internally; outgoing names use namedAck only.
function shortName(value,fallback='Vr1') {
  const v=String(value||'').trim();
  if(/^[A-Za-z]{2,3}[0-9]$/.test(v))
    return v[0].toUpperCase()+v.slice(1,-1).toLowerCase()+v.slice(-1);
  return fallback;
}
function transferStamp(date=new Date()) {
  // Human-facing filenames use Beijing time; protocol IDs/timestamps stay UTC.
  return new Date(new Date(date).getTime()+8*3600000).toISOString()
    .replace(/[-:]/g,'').replace(/\..+$/,'').replace('T','');
}
function requireShortName(value,kind){
  if(!/^[A-Za-z]{2,3}[0-9]$/.test(String(value||'')))
    throw Error(kind+'简称未配置或不合法，请在公共设置明确填写，例如 Tes1 / Win1；禁止自动替换为 Grp1');
  return shortName(value,'');
}
function namedZip(group,device,when=new Date()){
  const ts=transferStamp(when);
  // YYYYMMDDHHmm + SS(2) + 12 hex: previous filename retains all entropy.
  return 'VR-'+requireShortName(group,'群组')+requireShortName(device,'设备')+
    '-'+ts.slice(0,12)+'-'+ts.slice(12,14)+randomHex(12)+'.zip';
}
function sourceZipInfo(name){
  const m=/^VR-([A-Z][a-z]{1,2}[0-9])([A-Z][a-z]{1,2}[0-9])-(\d{12})-([0-9]{2}[0-9a-f]{12})\.zip$/.exec(String(name||''));
  return m?{groupShort:m[1],senderShort:m[2],timestamp:m[3],id:m[4]}:null;
}
function namedAck(sourceName,feedbackDevice){
  const source=sourceZipInfo(sourceName);if(!source)throw Error('来源 ZIP 文件名不符合当前规则');
  return 'ack-'+source.senderShort+requireShortName(feedbackDevice,'反馈设备')+'-'+source.timestamp+'-'+source.id+'.json';
}
function ackMatchesSource(name,sourceName,feedbackDevice){try{return String(name)===namedAck(sourceName,feedbackDevice);}catch(_){return false;}}
function namedArtifact(kind,group,device,extension,when=new Date()){
  if(!/^[A-Za-z][A-Za-z-]{1,40}$/.test(kind)||!['zip','json'].includes(extension))throw Error('导出文件类型无效');
  return kind+'-'+requireShortName(group,'群组')+requireShortName(device,'设备')+'-'+transferStamp(when)+'-'+randomHex(12)+'.'+extension;
}
function ackHashFromName(name) {
  const m=/^ack-[A-Z][a-z]{1,2}[0-9][A-Z][a-z]{1,2}[0-9]-(\d{12})-([0-9]{2}[0-9a-f]{12})\.json$/.exec(String(name||''));
  return m?m[2]:null;
}
function validAckName(name){return !!ackHashFromName(String(name||''));}
async function validateRawAck(raw,name,group){
  return VR5218Ack.validate(raw,name,group,{hash:sha256,validAckName,ackHashFromName,ackMatchesSource,validGroup,safeRel});
}
async function validateAckEntry(entry,group){return VR5218Ack.validateEntry(entry,group,{hash:sha256,safeRel});}

/* No external ZIP dependencies: uncompressed outer ZIP, inner formal ZIP unchanged. */
function zipEncode(entries) {
  if (entries.length > MAX_FILES + 1 + (entries.some(e=>e.name==='sync-inventory.json')?1:0)) throw Error('文件数超过上限');
  let localOffset=0, centralLength=0;
  const locals=[], centrals=[];
  for (const {name, data:raw} of entries) {
    if (!safeRel(name)) throw Error('ZIP 文件名不安全');
    const nameData=utf8.encode(name), data=asBytes(raw);
    if (nameData.length>65535 || data.length>MAX_ITEM_BYTES) throw Error('文件过大');
    const crc=crc32(data);
    const local=new Uint8Array(30+nameData.length), a=new DataView(local.buffer);
    a.setUint32(0,0x04034b50,true);
    a.setUint16(4,20,true); a.setUint16(6,0x0800,true);
    a.setUint16(8,0,true); a.setUint16(10,0,true); a.setUint16(12,0x21,true);
    a.setUint32(14,crc,true); a.setUint32(18,data.length,true);
    a.setUint32(22,data.length,true); a.setUint16(26,nameData.length,true);
    local.set(nameData,30);
    const central=new Uint8Array(46+nameData.length), b=new DataView(central.buffer);
    b.setUint32(0,0x02014b50,true);
    b.setUint16(4,20,true); b.setUint16(6,20,true);
    b.setUint16(8,0x0800,true); b.setUint16(10,0,true);
    b.setUint16(12,0,true); b.setUint16(14,0x21,true);
    b.setUint32(16,crc,true); b.setUint32(20,data.length,true);
    b.setUint32(24,data.length,true); b.setUint16(28,nameData.length,true);
    b.setUint32(42,localOffset,true); central.set(nameData,46);
    locals.push(local,data); centrals.push(central);
    localOffset+=local.length+data.length; centralLength+=central.length;
    if (localOffset+centralLength>MAX_BUNDLE_BYTES) throw Error('增量 ZIP 超出体积限制');
  }
  const end=new Uint8Array(22), e=new DataView(end.buffer);
  e.setUint32(0,0x06054b50,true);
  e.setUint16(8,entries.length,true); e.setUint16(10,entries.length,true);
  e.setUint32(12,centralLength,true); e.setUint32(16,localOffset,true);
  return joinBytes([...locals,...centrals,end]);
}
function zipDecode(input) {
  const data=asBytes(input);
  if (data.length < 22 || data.length > MAX_BUNDLE_BYTES) throw Error('增量 ZIP 体积异常');
  const v=new DataView(data.buffer,data.byteOffset,data.byteLength);
  let end=-1;
  for (let i=data.length-22; i>=Math.max(0,data.length-65557); i--) {
    if (v.getUint32(i,true)===0x06054b50 && i+22+v.getUint16(i+20,true)===data.length) {
      end=i; break;
    }
  }
  if (end<0) throw Error('ZIP 目录不完整');
  if (v.getUint16(end+4,true)!==0 || v.getUint16(end+6,true)!==0)
    throw Error('不支持分卷 ZIP');
  const count=v.getUint16(end+10,true), length=v.getUint32(end+12,true);
  const offset=v.getUint32(end+16,true);
  if (count>MAX_FILES+2 || offset+length!==end) throw Error('ZIP 目录长度无效');
  const files=new Map();
  let cursor=offset, total=0;
  for (let n=0; n<count; n++) {
    if (cursor+46>end || v.getUint32(cursor,true)!==0x02014b50)
      throw Error('ZIP 中央目录损坏');
    const flags=v.getUint16(cursor+8,true), method=v.getUint16(cursor+10,true);
    const crc=v.getUint32(cursor+16,true);
    const packed=v.getUint32(cursor+20,true), original=v.getUint32(cursor+24,true);
    const nameLen=v.getUint16(cursor+28,true), extra=v.getUint16(cursor+30,true);
    const comment=v.getUint16(cursor+32,true), localPos=v.getUint32(cursor+42,true);
    const next=cursor+46+nameLen+extra+comment;
    if (next>end || (flags&1) || (flags&0x0800)===0 || method!==0 || packed!==original
        || original>MAX_ITEM_BYTES)
      throw Error('ZIP 条目类型或大小不符合外层协议');
    const nameBytes=data.slice(cursor+46,cursor+46+nameLen);
    const name=utf8Decoder.decode(nameBytes);
    if (!safeRel(name) || files.has(name)) throw Error('检测到重复或不安全的 ZIP 路径');
    if (localPos+30>offset || v.getUint32(localPos,true)!==0x04034b50)
      throw Error('本地 ZIP 文件头损坏');
    const localNameLength=v.getUint16(localPos+26,true);
    const localExtraLength=v.getUint16(localPos+28,true);
    const localNameStart=localPos+30;
    if (v.getUint16(localPos+8,true)!==0 || localNameLength!==nameLen
        || localNameStart+nameLen+localExtraLength>offset)
      throw Error('ZIP 本地文件头与目录不一致');
    const localName=data.subarray(localNameStart,localNameStart+nameLen);
    if (localName.some((byte,index)=>byte!==nameBytes[index]))
      throw Error('ZIP 中央目录与本地文件名不一致');
    const start=localNameStart+nameLen+localExtraLength;
    if (start+original>offset) throw Error('ZIP 数据边界异常');
    const part=data.slice(start,start+original);
    if (crc32(part)!==crc) throw Error('ZIP CRC 校验失败：'+name);
    total+=original;
    if (total>MAX_BUNDLE_BYTES) throw Error('解包总体积超限');
    files.set(name,part);
    cursor=next;
  }
  if (cursor!==end) throw Error('ZIP 目录残留异常数据');
  return files;
}
function buffer(bytes) {
  const x=asBytes(bytes);
  return x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength);
}
function bytesText(b) { return utf8Decoder.decode(asBytes(b)); }
function sizeText(n) { return n<1024 ? n+' B' : (n/1024/1024).toFixed(2)+' MB'; }
function errText(e) { return e && e.message ? e.message : String(e); }
/*
 * Write outside the published filename first, then hard-link atomically.
 * A destination that already exists is never overwritten. If the local
 * filesystem does not support hard links, fail closed instead of exposing
 * a partially written ZIP to Baidu/legacy synchronization.
 */
async function exclusiveFinishedWrite(fs, target, data) {
  const pending=target+'.partial-'+randomHex(10);
  try {
    await fs.writeFile(pending,asBytes(data),{flag:'wx'});
    await fs.link(pending,target);
  } finally {
    try {await fs.unlink(pending);} catch (_) {}
  }
}
function nodeFiles() {
  if (!Platform.isDesktopApp) throw Error('桌面文件系统仅 Windows/macOS 可使用');
  return {fs:require('fs').promises, path:require('path')};
}
async function ensureVaultFolder(adapter, folder) {
  let current='';
  for (const p of folder.split('/')) {
    if (!p) continue;
    current=current ? current+'/'+p : p;
    if (!(await adapter.exists(current))) await adapter.mkdir(current);
  }
}
async function scanVaultFolder(adapter, prefix, results, depth) {
  if (depth>3 || !(await adapter.exists(prefix))) return;
  const ls=await adapter.list(prefix);
  for (const full of ls.files) {
    const rolePath=full.slice((TRANSFER+'/outbox/').length);
    if (!safeEntry(rolePath)) continue;
    const st=await adapter.stat(full);
    if (!st || st.size>MAX_ITEM_BYTES) continue;
    results.push({rolePath, size:st.size, mtime:st.mtime,
      read:async()=>asBytes(await adapter.readBinary(full))});
  }
  for (const dir of ls.folders) await scanVaultFolder(adapter,dir,results,depth+1);
}
async function scanWindowsFolder(root, results) {
  const {fs,path}=nodeFiles();
  const resolved=path.resolve(root);
  for (const role of ROLES) {
    async function traverse(folder, rel, depth) {
      if (depth>3) return;
      let nodes;
      try { nodes=await fs.readdir(folder,{withFileTypes:true}); }
      catch (e) { if(e.code==='ENOENT') return; throw e; }
      for (const node of nodes) {
        if (node.isSymbolicLink()) continue; // never follow symlinks
        const next=path.join(folder,node.name);
        const relative=rel ? rel+'/'+node.name : node.name;
        if (node.isDirectory()) { await traverse(next,relative,depth+1); continue; }
        const rolePath=role+'/'+relative;
        if (!node.isFile() || !safeEntry(rolePath)) continue;
        const st=await fs.stat(next);
        if (st.size>MAX_ITEM_BYTES) continue;
        results.push({rolePath,size:st.size,mtime:st.mtimeMs,
          read:async()=>asBytes(await fs.readFile(next))});
      }
    }
    await traverse(path.join(resolved,role),'',0);
  }
}
function createEl(parent,tag,label,cls) {
  const el=document.createElement(tag);
  if (label!==undefined && label!==null) el.textContent=String(label);
  if (cls) el.className=cls;
  parent.appendChild(el); return el;
}
function button(parent,label,cb,cls) {
  const b=createEl(parent,'button',label,'vrb-btn '+(cls||''));
  b.type='button'; b.addEventListener('click',cb); return b;
}
function block(parent,title,description) {
  const section=createEl(parent,'section',null,'vrb-section');
  createEl(section,'h3',title);
  if(description) createEl(section,'p',description,'vrb-muted');
  return section;
}
// Only used for offline tests; does not affect Obsidian plugin registration.
module.exports.__testing={zipEncode,zipDecode,crc32,safeRel,safeEntry,validGroup,validShareUrl,validTransportDeviceId,sha256,exclusiveFinishedWrite,asBytes,buffer,bytesText,ensureVaultFolder,scanWindowsFolder,scanVaultFolder,randomHex,timestamp,createEl,button,block,safeLabel,platformName,MAX_FILES,MAX_ITEM_BYTES,MAX_BUNDLE_BYTES,validateRawAck,validateAckEntry,validAckName,
  shortName,requireShortName,transferStamp,namedZip,namedAck,namedArtifact,sourceZipInfo,ackMatchesSource,ackHashFromName};
// END ORIGINAL batch_bridgeTools
return module.exports;})();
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
// BEGIN ORIGINAL batch_VRLocalConflictBackup
const VRLocalConflictBackup=(()=>{
  const key=path=>path.normalize('NFC').toLowerCase();
  const contains=(p,path)=>typeof path==='string'&&Object.hasOwn(p.data?.localConflictBackups||{},key(path));
  function syncExclusions(p){
    const paths=VR70Privacy.exclusions(p);
    for(const name of Object.keys(p.data?.localConflictBackups||{}))paths.add(name);
    return paths;
  }
  async function create(p,path,bytes){
    const vault=p.app.vault,a=vault.adapter;
    const slash=path.lastIndexOf('/'),dot=path.lastIndexOf('.');
    const split=dot>slash?dot:path.length;
    const stem=path.slice(0,split),extension=path.slice(split);
    const siblings=await a.list(slash<0?'':path.slice(0,slash));
    const occupied=new Set([...siblings.files,...siblings.folders].map(name=>key(name.replace(/^\//,''))));
    let backup;
    for(let number=1;;number++){
      backup=stem+(number===1?'（本机备份）':'（本机备份 '+number+'）')+extension;
      if(!occupied.has(key(backup))&&!contains(p,backup)&&!await a.exists(backup))break;
    }
    VR601.physical(p,backup);
    const entries=p.data.localConflictBackups||={};
    // Register before creating the indexed file so a concurrent scan skips it.
    entries[key(backup)]=backup;
    try{await p.persistTransport();}catch(error){delete entries[key(backup)];throw error;}
    try{await VR761Vault.create(vault,backup,bytes);}catch(error){
      if(await a.exists(backup).catch(()=>true)===false){
        delete entries[key(backup)];
        await p.persistTransport().catch(()=>{});
      }
      throw error;
    }
    if(await Bridge.__testing.sha256(await a.readBinary(backup))!==await Bridge.__testing.sha256(bytes))
      throw Error('本机备份校验失败，原笔记未覆盖：'+backup);
    return backup;
  }
  async function update(p,oldPath,newPath){
    const entries=p.data?.localConflictBackups;
    if(!entries||!oldPath)return;
    const old=key(oldPath),segments=oldPath.split('/').length;
    let changed=false;
    for(const [name,path] of Object.entries(entries)){
      if(name!==old&&!name.startsWith(old+'/'))continue;
      delete entries[name];changed=true;
      if(newPath){
        const next=[newPath,...path.split('/').slice(segments)].join('/');
        entries[key(next)]=next;
      }
    }
    if(changed)await p.persistTransport();
  }
  return {contains,syncExclusions,create,update};
})();
// END ORIGINAL batch_VRLocalConflictBackup
// BEGIN ORIGINAL batch_VR70Privacy
const VR70Privacy=(()=>{
  const key=p=>JSON.stringify([p.data.groupId,p.engine?.state?.deviceId]);
  const normalize=path=>String(path||'').normalize('NFC').toLowerCase();
  const policy=p=>p.data.v70PrivateNotes?.[key(p)]||{notes:[],attachments:[]};
  function exclusions(p){
    const saved=policy(p),paths=new Set([...saved.notes,...saved.attachments,...(saved.retainedAttachments||[])].map(normalize));
    if(!saved.notes.length)return paths;
    const cache=p.app.metadataCache;
    for(const path of saved.notes){
      for(const target of Object.keys(cache?.resolvedLinks?.[path]||{})){
        if(!/\.(?:md|markdown)$/i.test(target))paths.add(normalize(target));
      }
    }
    return paths;
  }
  function blocks(p,path){return !!p?.data&&exclusions(p).has(normalize(path));}
  const fields=(p,path)=>policy(p).devices?.[path]||{out:[],in:[]};
  function recipients(p,path){
    const saved=policy(p),rule=fields(p,path),normalized=normalize(path);
    const inherited=Object.entries(saved.inherited||{}).find(([name])=>normalize(name)===normalized)?.[1];
    return saved.notes.includes(path)?rule.out.filter(id=>!inherited||inherited.includes(id)):[];
  }
  function attachments(p,path){
    const saved=policy(p),retained=new Set((saved.retainedAttachments||[]).map(normalize));
    return [...new Set([...Object.keys(p.app.metadataCache?.resolvedLinks?.[path]||{}),...(saved.links?.[path]||[])])]
      .filter(file=>!retained.has(normalize(file))&&!/\.(?:md|markdown)$/i.test(file)&&Bridge.__testing.safeRel(file)&&VaultComparison.allowed(file));
  }
  function accepts(p,path,sender){
    return (!VR70Sealed.requiresIdentity(sender)||!!VR70Sealed.state(p).peers[sender])&&
      policy(p).notes.includes(path)&&fields(p,path).in.includes(sender);
  }
  function keepRestricted(p,path,scope,links,sender){
    const policies=p.data.v70PrivateNotes ||= {},before=policies[key(p)]||{notes:[],attachments:[]};
    const prior=before.inherited?.[path];
    return policies[key(p)]={...before,notes:[...new Set([...before.notes,path])],
      attachments:[...new Set([...before.attachments,...links])],
      links:{...before.links,[path]:[...new Set([...(before.links?.[path]||[]),...links])]},
      devices:{...before.devices,[path]:{...fields(p,path),in:[...new Set([...fields(p,path).in,sender])]}},
      inherited:{...before.inherited,[path]:prior?scope.filter(device=>prior.includes(device)):scope}};
  }
  async function checkOutgoing(p,bytes,record){
    const tools=Bridge.__testing,excluded=exclusions(p);
    const members=tools.zipDecode(new Uint8Array(bytes));
    const read=part=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(members.get(part)));
    const manifest=read(members.has(VR_SEALED_MANIFEST)?VR_SEALED_MANIFEST:VR_PACKAGE_MANIFEST);
    if(manifest.format===VR70Sealed.format){
      if(Object.hasOwn(manifest,'feedback'))throw new VRRetiredAckError();
      if(!record){
        const sha256=await tools.sha256(bytes);
        record=p.data.bundleRecords?.find(row=>row.sha256===sha256&&row.id===manifest.bundleId);
      }
      const routes=record?.v70PrivateVersions;
      if(!routes?.length||routes.length!==manifest.routes.length||routes.some((item,index)=>
        JSON.stringify(recipients(p,item.path).sort())!==JSON.stringify(manifest.routes[index].filter(id=>id!==p.engine.state.deviceId).sort())))
        throw Error('定向包的开放名单已变化，请重新生成增量包');
      return;
    }
    if(!excluded.size)return;
    const blocked=path=>excluded.has(normalize(path));
    if(members.has('sync-inventory.json')&&(read('sync-inventory.json').files||[]).some(file=>blocked(file.path)))
      throw Error('旧待发包清单包含现已受限的笔记，请重新生成');
    for(const [name,data] of members){
      if(name.startsWith('info/'))throw Error('旧待发包包含无法重新核对隐私范围的信息文件，请重新生成');
      if(!name.startsWith('content/'))continue;
      const zipped=await Zip.loadAsync(data),metadata=zipped.file(VR_CONTENT_MANIFEST);
      if(!metadata)throw Error('无法核对待发包隐私范围');
      const index=JSON.parse(await metadata.async('string'));
      if(!Array.isArray(index.entries)||index.entries.some(file=>blocked(file.path)))throw Error('待发包包含现已受限的文件，请重新生成');
    }
  }
  const protectedNote=(p,path)=>policy(p).notes.find(name=>normalize(name)===normalize(path));
  // A local privacy deletion must not become an ordinary deletion sent to peers.
  const localDeletion=(p,path,known)=>!!known?.versionId&&p.data.vrLocalDeletedVersions?.[key(p)]?.[path]===known.versionId;
  function deleted(p,file,{confirmMissing=false,missingPaths}={}){
    if((!file?.path&&!missingPaths)||!p.engine?.state||p._vrPrivacyRollbackPaths?.has(file?.path))return Promise.resolve(false);
    const identity=key(p),target=normalize(file?.path),folder=Array.isArray(file?.children);
    const affected=name=>missingPaths?missingPaths.has(normalize(name)):
      normalize(name)===target||(folder&&normalize(name).startsWith(target+'/'));
    const current=policy(p);
    if(![...current.notes,...(current.retainedAttachments||[])].some(affected)&&
       !(p._vrPrivacyDeletion&&current.attachments.some(affected)))return Promise.resolve(false);
    const job=(p._vrPrivacyDeletion||Promise.resolve()).catch(()=>{}).then(async()=>{
      if(!p.engine?.state||key(p)!==identity)return false;
      const before=policy(p),a=p.app.vault.adapter;
      const missing=async names=>{
        const paths=[];for(const name of names)if(affected(name)&&!await a.exists(name))paths.push(name);
        return paths;
      };
      const removed=await missing(before.notes),removedAssets=await missing(before.retainedAttachments||[]);
      if(confirmMissing&&!removed.length)throw Error('本机笔记已存在或规则已变化，请刷新审核');
      if(!removed.length&&!removedAssets.length)return false;
      const gone=new Set(removed.map(normalize)),goneAssets=new Set(removedAssets.map(normalize));
      const keep=table=>Object.fromEntries(Object.entries(table||{}).filter(([path])=>!gone.has(normalize(path))));
      const notes=before.notes.filter(path=>!gone.has(normalize(path))),links=keep(before.links);
      const retained=new Map((before.retainedAttachments||[]).filter(path=>!goneAssets.has(normalize(path))).map(path=>[normalize(path),path]));
      const linked=new Set(notes.flatMap(path=>[...(links[path]||[]),...attachments(p,path)]).map(normalize));
      const detached=removed.flatMap(path=>[...(before.links?.[path]||[]),...attachments(p,path)]);
      if(removed.length&&!notes.length)detached.push(...before.attachments);
      const formerlyLinked=new Set(detached.map(normalize));
      for(const path of new Set(detached)){
        const id=normalize(path);if(linked.has(id))continue;
        if(await a.exists(path))retained.set(id,path);else goneAssets.add(id);
      }
      for(const path of [...removed,...removedAssets])if(await a.exists(path))throw Error('本机文件已恢复，规则保留');
      if(!p.engine?.state||key(p)!==identity||policy(p)!==before)throw Error('本机隐私规则已变化，请重新审核');
      const versions=p.data.vrLocalDeletedVersions ||= {},prior=versions[identity];
      const localDeletedVersions={...prior};
      for(const path of Object.keys(p.engine.state.known)){
        const old=p.engine.state.known[path],id=normalize(path);
        if((gone.has(id)||goneAssets.has(id))&&old?.op==='upsert'&&old.versionId)localDeletedVersions[path]=old.versionId;
      }
      if(Object.keys(localDeletedVersions).length)versions[identity]=localDeletedVersions;
      const after={...before,notes,links,devices:keep(before.devices),inherited:keep(before.inherited),
        observedNotes:(before.observedNotes||[]).filter(path=>!gone.has(normalize(path))),
        attachments:before.attachments.filter(path=>!formerlyLinked.has(normalize(path))||linked.has(normalize(path))),
        retainedAttachments:[...retained.values()]};
      const secure=p.data.v70DeviceTrust?.[identity],oldKnown=secure?.known;
      if(oldKnown)secure.known=Object.fromEntries(Object.entries(oldKnown).filter(([path])=>!gone.has(normalize(path))&&!goneAssets.has(normalize(path))));
      p.data.v70PrivateNotes[identity]=after;
      try{await p.persistTransport();}catch(error){
        if(p.data.v70PrivateNotes?.[identity]===after)p.data.v70PrivateNotes[identity]=before;
        if(oldKnown)secure.known=oldKnown;
        if(prior)versions[identity]=prior;else delete versions[identity];
        throw error;
      }
      p._v71PolicyRevision=(p._v71PolicyRevision||0)+1;
      p._vrPrivacyDeletionRevision=(p._vrPrivacyDeletionRevision||0)+1;
      return true;
    });
    p._vrPrivacyDeletion=job;
    void job.finally(()=>{if(p._vrPrivacyDeletion===job)p._vrPrivacyDeletion=null;}).catch(()=>{});
    return job;
  }
  function knownForReview(p,v,localHash,accepted){
    const recorded=p.engine.state.known[v.path];
    if(localHash!==null||v.op!=='upsert'||!(/\.(?:md|markdown)$/i.test(v.path))||recorded?.op==='delete')return recorded;
    // An item already accepted in a partly processed ZIP must not be reapplied.
    if(recorded?.versionId===v.versionId||accepted(v))return v;
    // The ledger is still used for explicit deletion sync and history, but a
    // past upsert is not the current Markdown file once the file is removed.
    return undefined;
  }
  async function observeNote(p,file){
    if(!p.engine?.state||p.engine._v606Applying||p._v611Recovering||!file?.path||file.children||!protectedNote(p,file.path))return;
    if(p._vrPrivacyDeletion)await p._vrPrivacyDeletion;
    if(!p.engine?.state)return;
    const identity=key(p),before=policy(p),path=protectedNote(p,file.path);
    if(!path||(before.observedNotes||[]).includes(path)||!await p.app.vault.adapter.exists(file.path)||policy(p)!==before)return;
    const after={...before,observedNotes:[...(before.observedNotes||[]),path]};
    p.data.v70PrivateNotes[identity]=after;
    try{await p.persistTransport();}catch(error){if(p.data.v70PrivateNotes?.[identity]===after)p.data.v70PrivateNotes[identity]=before;throw error;}
  }
  function reconcile(p){
    if(!p.engine?.state||!p.data.groupId)return Promise.resolve();
    const engine=p.engine,identity=key(p),workspace=p.app.workspace;
    if(p._vrPrivacyReconcile?.engine===engine&&p._vrPrivacyReconcile.identity===identity)return p._vrPrivacyReconcile.job;
    const job=(async()=>{
      if(workspace?.layoutReady===false&&workspace.onLayoutReady)await new Promise(resolve=>workspace.onLayoutReady(resolve));
      if(p.engine!==engine||key(p)!==identity)return;
      if(p._vrPrivacyDeletion)await p._vrPrivacyDeletion;
      const before=policy(p),a=p.app.vault.adapter;
      if(!before.notes.length&&!before.retainedAttachments?.length)return;
      const previous=new Set((before.observedNotes||[]).map(normalize));
      const plain=new Set(Object.entries(engine.state.known).filter(([,v])=>v?.op==='upsert').map(([path])=>normalize(path)));
      const sealed=new Set(Object.keys(p.data.v70DeviceTrust?.[identity]?.known||{}).map(normalize));
      const files=new Set(p.app.vault.getFiles().map(file=>normalize(file.path)));
      const missingPaths=new Set();
      for(const path of before.notes){
        const id=normalize(path);
        if(!files.has(id)&&(previous.has(id)||plain.has(id)||sealed.has(id))&&!await a.exists(path))missingPaths.add(id);
      }
      for(const path of before.retainedAttachments||[]){
        const id=normalize(path);
        if(!files.has(id)&&!await a.exists(path))missingPaths.add(id);
      }
      if(p.engine!==engine||key(p)!==identity)return;
      if(missingPaths.size){
        if(policy(p)!==before)throw Error('核对期间隐私规则已变化，请重试');
        await deleted(p,null,{missingPaths});
      }
      if(p.engine!==engine||key(p)!==identity)return;
      const current=policy(p),observed=new Set(current.observedNotes||[]);
      for(const path of current.notes)if(files.has(normalize(path)))observed.add(path);
      if(observed.size===(current.observedNotes||[]).length)return;
      const after={...current,observedNotes:[...observed]};
      p.data.v70PrivateNotes[identity]=after;
      try{await p.persistTransport();}catch(error){if(p.data.v70PrivateNotes?.[identity]===after)p.data.v70PrivateNotes[identity]=current;throw error;}
    })();
    p._vrPrivacyReconcile={engine,identity,job};
    void job.catch(()=>{if(p._vrPrivacyReconcile?.job===job)p._vrPrivacyReconcile=null;});
    return job;
  }
  async function renamed(p,file,oldPath){
    if(!file?.path||!oldPath||!p.engine?.state||!VaultComparison.allowed(file.path))return;
    const before=policy(p),old=normalize(oldPath);
    const move=path=>{
      const current=normalize(path);
      if(current===old)return file.path;
      if(current.startsWith(old+'/'))return file.path+'/'+path.split('/').slice(oldPath.split('/').length).join('/');
      return path;
    };
    if(![...before.notes,...before.attachments,...(before.retainedAttachments||[])].some(path=>move(path)!==path))return;
    const remap=table=>Object.fromEntries(Object.entries(table||{}).map(([path,value])=>[move(path),value]));
    p.data.v70PrivateNotes[key(p)]={...before,notes:[...new Set(before.notes.map(move))],
      attachments:[...new Set(before.attachments.map(move))],retainedAttachments:[...new Set((before.retainedAttachments||[]).map(move))],
      devices:remap(before.devices),inherited:remap(before.inherited),observedNotes:[...new Set((before.observedNotes||[]).map(move))],
      links:Object.fromEntries(Object.entries(before.links||{}).map(([path,items])=>[move(path),items.map(move)]))};
    await p.persistTransport();
  }
  function parseIds(value,p){
    const ids=[...new Set(value.split(/[,;，；]/).map(id=>id.trim().toLowerCase()).filter(Boolean))];
    if(ids.length>40||ids.some(id=>!/^vr-[a-z0-9]{16,64}$/.test(id)||id===p.engine.state.deviceId))
      throw Error('填写有效的对端设备 ID，多个 ID 用逗号或分号分隔');
    return ids;
  }
  function open(p,onClose){return VR71Settings.open(p,onClose);}
  return {blocks,exclusions,open,recipients,attachments,accepts,keepRestricted,checkOutgoing,renamed,deleted,protectedNote,localDeletion,knownForReview,observeNote,reconcile,policy,fields,key,parseIds};
})();
// END ORIGINAL batch_VR70Privacy
// BEGIN ORIGINAL batch_VR70Sealed
const VR70Sealed=(()=>{
  const tools=Bridge.__testing,format='vault-relay-sealed-notes',identityFormat='vault-relay-device-key';
  const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
  const hashPattern=/^[a-f0-9]{64}$/,devicePattern=/^vr-[a-z0-9]{16,64}$/;
  const encryption={name:'RSA-OAEP',hash:'SHA-256'},signing={name:'ECDSA',namedCurve:'P-256'};
  const signature={name:'ECDSA',hash:'SHA-256'};
  const json=value=>encoder.encode(JSON.stringify(value));
  const own=p=>p.engine.state.deviceId;
  const scope=p=>JSON.stringify([p.data.groupId,own(p)]);
  const vault=p=>p.app.vault.adapter;
  const subtle=()=>globalThis.crypto?.subtle||(OBS.Platform.isDesktopApp?require('node:crypto').webcrypto.subtle:null);
  const to64=bytes=>{
    const data=new Uint8Array(bytes);let result='';
    for(let i=0;i<data.length;i+=16384)result+=String.fromCharCode(...data.subarray(i,i+16384));
    return btoa(result);
  };
  function from64(value,max){
    if(typeof value!=='string'||value.length>Math.ceil(max/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(value))throw Error('设备密钥或加密数据格式无效');
    const data=Uint8Array.from(atob(value),char=>char.charCodeAt(0));
    if(data.length>max||to64(data)!==value)throw Error('设备密钥或加密数据编码无效');
    return data;
  }
  function state(p){
    p.data.v70DeviceTrust ||= {};
    return p.data.v70DeviceTrust[scope(p)] ||= {peers:{},known:{},sent:{}};
  }
  function checkCard(card,group){
    if(!card||card.format!==identityFormat||card.groupId!==group||!devicePattern.test(card.deviceId||''))throw Error('设备名片或 GroupID 不匹配');
    return {format:identityFormat,groupId:group,deviceId:card.deviceId,signingKey:card.signingKey,encryptionKey:card.encryptionKey};
  }
  async function fingerprint(card){return tools.sha256(json(card));}
  async function publicKeys(card){
    const [verify,wrap]=await Promise.all([
      subtle().importKey('spki',from64(card.signingKey,180),signing,false,['verify']),
      subtle().importKey('spki',from64(card.encryptionKey,520),encryption,false,['encrypt'])
    ]);
    if(wrap.algorithm.modulusLength!==2048)throw Error('设备加密密钥长度无效');
    return {verify,wrap};
  }
  const publicPrefix='VR1';
  const requiresIdentity=id=>typeof id==='string'&&/^vr-k[a-f0-9]{63}$/.test(id);
  const shortId=async publicId=>'vr-k'+(await tools.sha256(encoder.encode(publicId))).slice(0,63);
  function localIdentity(p){
    const local=p.data.v73Identity;
    if(!local)return state(p).identity;
    if(local.deviceId!==own(p))throw Error('本机设备身份不一致');
    return {...local,card:{format:identityFormat,groupId:p.data.groupId,deviceId:local.deviceId,
      signingKey:local.signingKey,encryptionKey:local.encryptionKey}};
  }
  async function generateKeys(){
    if(!subtle())throw Error('当前 Obsidian 不提供设备加密功能');
    const [sign,wrap]=await Promise.all([
      subtle().generateKey(signing,true,['sign','verify']),
      subtle().generateKey({...encryption,modulusLength:2048,publicExponent:new Uint8Array([1,0,1])},true,['encrypt','decrypt'])
    ]);
    const [signingKey,encryptionKey,signPrivate,wrapPrivate]=await Promise.all([
      subtle().exportKey('spki',sign.publicKey),subtle().exportKey('spki',wrap.publicKey),
      subtle().exportKey('pkcs8',sign.privateKey),subtle().exportKey('pkcs8',wrap.privateKey)
    ]);
    return {signingKey:to64(signingKey),encryptionKey:to64(encryptionKey),signPrivate:to64(signPrivate),wrapPrivate:to64(wrapPrivate)};
  }
  async function createIdentity(){
    const keys=await generateKeys();
    const publicId=[publicPrefix,keys.signingKey,keys.encryptionKey].join('.');
    return {...keys,publicId,deviceId:await shortId(publicId)};
  }
  async function readIdentity(publicId,groupId){
    if(typeof publicId!=='string'||publicId.length>940)throw Error('设备 ID 格式无效');
    const [prefix,signingKey,encryptionKey,extra]=publicId.split('.');
    if(prefix!==publicPrefix||!signingKey||!encryptionKey||extra!==undefined)throw Error('请填写完整的设备 ID');
    const card={format:identityFormat,groupId,deviceId:await shortId(publicId),signingKey,encryptionKey};
    return {card,keys:await publicKeys(card)};
  }
  const envelopeMessage=manifest=>json(['vault-relay-envelope-v1',manifest]);
  async function signEnvelope(p,manifest){
    const local=p.data.v73Identity;
    if(!local)return;
    if(local.deviceId!==manifest.nativeSenderDeviceId||local.deviceId!==manifest.transportDeviceId)
      throw Error('增量包与本机设备身份不一致');
    const key=await subtle().importKey('pkcs8',from64(local.signPrivate,320),signing,false,['sign']);
    manifest.deviceSignature=to64(await subtle().sign(signature,key,envelopeMessage(manifest)));
  }
  async function verifyEnvelope(manifest,doc){
    if(!requiresIdentity(manifest.nativeSenderDeviceId)&&!requiresIdentity(manifest.transportDeviceId)&&doc?.deviceIdentity===undefined&&manifest.deviceSignature===undefined)return null;
    const identity=doc?.deviceIdentity;
    if(!identity||typeof identity.name!=='string'||identity.name.length>40||/[\x00-\x1f\x7f]/.test(identity.name))
      throw Error('增量包缺少有效的设备身份');
    const {card,keys}=await readIdentity(identity.id,manifest.groupId);
    const {deviceSignature,...body}=manifest;
    if(typeof deviceSignature!=='string')throw Error('增量包缺少设备签名');
    if(card.deviceId!==manifest.nativeSenderDeviceId||card.deviceId!==manifest.transportDeviceId||
      !await subtle().verify(signature,keys.verify,from64(deviceSignature,64),envelopeMessage(body)))
      throw Error('增量包设备签名不匹配');
    return {card,id:identity.id,name:identity.name};
  }
  const creating=new WeakMap();
  async function ownKeys(p){
    const current=localIdentity(p);if(current)return current;
    const saved=state(p);
    if(creating.has(p))return creating.get(p);
    const group=p.data.groupId,device=own(p);
    const task=(async()=>{
      const pair=await generateKeys();
      if(group!==p.data.groupId||device!==own(p))throw Error('群组或设备已变化');
      const identity={card:{format:identityFormat,groupId:group,deviceId:device,
        signingKey:pair.signingKey,encryptionKey:pair.encryptionKey},signPrivate:pair.signPrivate,wrapPrivate:pair.wrapPrivate};
      saved.identity=identity;
      try{await p.persistTransport();}catch(error){delete saved.identity;throw error;}
      return identity;
    })();
    creating.set(p,task);
    try{return await task;}finally{creating.delete(p);}
  }
  async function trust(p,value,expected){
    const card=checkCard(typeof value==='string'?JSON.parse(value):value,p.data.groupId);
    if(card.deviceId===own(p))throw Error('请添加对端设备名片');
    await publicKeys(card);
    const hash=await fingerprint(card);
    if(hash!==String(expected||'').trim().toLowerCase())throw Error('设备指纹不同，请向对端重新核对');
    if(card.groupId!==p.data.groupId||card.deviceId===own(p))throw Error('群组或设备已变化');
    const peers=state(p).peers,prior=peers[card.deviceId];
    if(prior&&await fingerprint(prior)!==hash)throw Error('这个设备 ID 已绑定不同密钥，请先核对是否为同一设备');
    peers[card.deviceId]=card;
    try{await p.persistTransport();}catch(error){if(prior)peers[card.deviceId]=prior;else delete peers[card.deviceId];throw error;}
    return card.deviceId;
  }
  const header=m=>[format,1,m.groupId,m.nativeSenderDeviceId,m.transportDeviceId,m.bundleId,m.createdAt,m.routes,[],m.inventorySha256];
  const receiptContext=(group,sender,bundle,recipient)=>json(['vault-relay-sealed-receipt-v1',group,sender,bundle,recipient]);
  async function packReceipts(p,bundle){
    const group=p.data.groupId,device=own(p),saved=state(p);
    const identity=localIdentity(p);if(!identity)return [];
    const rows=Object.values(p.data.v5221Transfers||{}).filter(r=>r.groupId===group&&r.deviceId===device&&r.v70Sealed?.relevant&&r.v605ExchangeRestoredAt&&r.bundleId);
    const grouped=new Map();
    for(const record of rows.sort((a,b)=>(b.v605ProcessedAt||b.at)-(a.v605ProcessedAt||a.at)).slice(0,120)){
      const target=record.v70Sealed.sender;
      if(!saved.peers[target])continue;
      if(!grouped.has(target))grouped.set(target,[]);
      grouped.get(target).push({id:record.bundleId,name:record.name,sha256:record.sha256,
        state:record.v605ProcessedAt?(record.v70IgnoredAll?'ignored':'processed'):'verified',
        updatedAt:new Date(record.v605ProcessedAt||record.v605ExchangeRestoredAt).toISOString()});
    }
    const sign=await subtle().importKey('pkcs8',from64(identity.signPrivate,320),signing,false,['sign']);
    const feedback=[];
    for(const [recipient,receipts] of grouped){
      const context=receiptContext(group,device,bundle,recipient),keys=await publicKeys(saved.peers[recipient]);
      const key=await subtle().generateKey({name:'AES-GCM',length:256},true,['encrypt','decrypt']);
      const wrap=await subtle().encrypt(encryption,keys.wrap,await subtle().exportKey('raw',key));
      const iv=globalThis.crypto.getRandomValues(new Uint8Array(12));
      const body=await subtle().encrypt({name:'AES-GCM',iv,additionalData:context},key,json(receipts));
      const member={recipient,iv:to64(iv),body:to64(body),key:to64(wrap)};
      member.signature=to64(await subtle().sign(signature,sign,json([to64(context),member.iv,member.body,member.key])));
      feedback.push(member);
    }
    return feedback;
  }
  async function registerFeedback(p,members,sender,bundle){
    if(!Array.isArray(members)||members.length>120||sender===own(p))return;
    const group=p.data.groupId,device=own(p),saved=state(p),card=saved.peers[sender];
    const identity=localIdentity(p);if(!card||!identity)return;
    const context=receiptContext(group,sender,bundle,device),byHash=new Map((p.data.bundleRecords||[])
      .filter(r=>r.groupId===group&&r.senderId===device&&r.v70Sealed&&r.v70Recipients?.includes(sender)).map(r=>[r.sha256,r]));
    if(!byHash.size)return;
    let changed=false;
    for(const member of members.filter(item=>item?.recipient===device)){
      try{
        const keys=await publicKeys(card);
        const body=from64(member.body,75000),iv=from64(member.iv,12),wrapped=from64(member.key,256);
        if(!await subtle().verify(signature,keys.verify,from64(member.signature,64),json([to64(context),member.iv,member.body,member.key])))continue;
        const secret=await subtle().importKey('pkcs8',from64(identity.wrapPrivate,1600),encryption,false,['decrypt']);
        const raw=await subtle().decrypt(encryption,secret,wrapped);
        const key=await subtle().importKey('raw',raw,{name:'AES-GCM'},false,['decrypt']);
        const receipts=JSON.parse(decoder.decode(await subtle().decrypt({name:'AES-GCM',iv,additionalData:context},key,body)));
        if(!Array.isArray(receipts)||receipts.length>120)continue;
        for(const value of receipts){
          const record=byHash.get(value?.sha256);
          if(!record||record.id!==value.id||record.name!==value.name||!['verified','processed','ignored'].includes(value.state)||!Number.isFinite(Date.parse(value.updatedAt)))continue;
          const prior=record.v70Receipts?.[sender];
          if(prior&&(Date.parse(prior.updatedAt)>=Date.parse(value.updatedAt)||prior.state!=='verified'&&value.state==='verified'))continue;
          record.v70Receipts ||= {};
          record.v70Receipts[sender]={state:value.state,updatedAt:value.updatedAt,deviceName:''};
          changed=true;
        }
      }catch(_){/* Other recipients and invalid device feedback cannot change local records. */}
    }
    if(changed)await p.persistTransport();
  }
  const memberBinding=m=>m.member===undefined?[]:[m.member,m.memberIndex,m.memberCount];
  const signed=m=>json([header(m),m.bodySha256,...memberBinding(m)]);
  const noteContext=(m,index)=>json([format,m.groupId,m.nativeSenderDeviceId,m.bundleId,index,...memberBinding(m)]);
  function contentPath(path){return VaultComparison.allowed(path);}
  function checkValue(value){
    if(!value||!contentPath(value.path)||!hashPattern.test(value.sha256||'')||
      !(value.baseSha256===null||hashPattern.test(value.baseSha256||'')))throw Error('定向同步包含无效文件记录');
    return from64(value.body,9*1024*1024);
  }
  async function material(p,path){
    if(!contentPath(path))throw Error('路径不能参与定向同步');
    VR601.physical(p,path);
    const info=await vault(p).stat(path);
    if(!info||info.size>8*1024*1024)throw Error('笔记或附件不存在，或超过 8 MiB');
    const bytes=new Uint8Array(await vault(p).readBinary(path));
    if(bytes.length!==info.size)throw Error('读取期间文件长度发生变化');
    const sha256=await tools.sha256(bytes),saved=state(p);
    const baseSha256=saved.known[path]?.sha256||p.engine.state.known[path]?.sha256||null;
    return {path,baseSha256,sha256,body:bytes.length?to64(bytes):''};
  }
  async function decodeEntry(entry){
    const bytes=entry?.body===''?new Uint8Array(0):checkValue(entry);
    if(!contentPath(entry?.path)||!hashPattern.test(entry.sha256||'')||
      !(entry.baseSha256===null||hashPattern.test(entry.baseSha256||''))||await tools.sha256(bytes)!==entry.sha256)
      throw Error('定向正文或附件校验失败');
    return bytes;
  }
  async function make(p,paths,{restoring=false,buildOnly=false,name:requestedName,bundleId:requestedId,member,memberIndex,memberCount}={}){
    p.assertGroup();
    if(p._v70Sealing||p.engine._v606Applying||p._v611Recovering&&!restoring)throw Error('已有同步操作正在执行');
    p._v70Sealing=true;
    try{
      if(!paths.length||paths.length>25)throw Error('每次选择 1 至 25 篇受限笔记');
      const groupId=p.data.groupId,sender=own(p),saved=state(p),identity=await ownKeys(p);
      const m={format,schema:1,groupId,nativeSenderDeviceId:sender,transportDeviceId:p.data.deviceId,
        bundleId:requestedId||'br-'+tools.timestamp()+'-'+tools.randomHex(12),createdAt:new Date().toISOString(),routes:[]};
      if(member){
        if(!buildOnly||paths.length!==1)throw Error('每个受限 ZIP 必须只包含一篇笔记');
        Object.assign(m,{member,memberIndex,memberCount});
      }
      const name=requestedName||tools.namedZip(p.data.groupShortName,p.data.deviceShortName);
      const sign=await subtle().importKey('pkcs8',from64(identity.signPrivate,320),signing,false,['sign']);
      const records=[],versions=[],noteVersions=[];
      for(const path of [...new Set(paths)]){
        const ids=VR70Privacy.recipients(p,path),recipients=ids.map(id=>saved.peers[id]);
        if((!member&&!ids.length)||recipients.some(card=>!card))throw Error('请为所选笔记填写已核验的开放设备');
        const files=[await material(p,path)];
        noteVersions.push({path,index:member?memberIndex:records.length,sha256:files[0].sha256,op:'upsert'});
        for(const attachment of VR70Privacy.attachments(p,path))files.push(await material(p,attachment));
        const key=await subtle().generateKey({name:'AES-GCM',length:256},true,['encrypt','decrypt']);
        const raw=await subtle().exportKey('raw',key);
        const slots=[];
        for(const card of [...recipients,identity.card]){
          const keys=await publicKeys(card);
          const wrapped=await subtle().encrypt(encryption,keys.wrap,raw);
          slots.push({deviceId:card.deviceId,key:to64(wrapped)});
        }
        const iv=globalThis.crypto.getRandomValues(new Uint8Array(12));
        const context=noteContext(m,records.length);
        const bytes=await subtle().encrypt({name:'AES-GCM',iv,additionalData:context},key,json({files}));
        m.routes.push(slots.map(slot=>slot.deviceId));
        records.push({slots,iv:to64(iv),body:to64(bytes)});
        versions.push(...files.map(file=>({path:file.path,sha256:file.sha256,op:'upsert'})));
      }
      if(!records.length||records.length>25)throw Error('每次选择 1 至 25 篇定向笔记');
      const body=json(records);if(body.length>tools.MAX_ITEM_BYTES)throw Error('本次加密内容超过单包大小，请拆小批次');
      m.bodySha256=await tools.sha256(body);
      const currentInventory=json({format:'vault-relay-protected-inventory',schema:1,
        groupId,deviceId:sender,bundleId:m.bundleId,name,createdAt:m.createdAt});
      m.inventorySha256=await tools.sha256(currentInventory);
      m.signature=to64(await subtle().sign(signature,sign,signed(m)));
      if(p.data.groupId!==groupId||own(p)!==sender)throw Error('群组或设备已变化，请重新生成');
      const zipped=tools.zipEncode([{name:VR_SEALED_MANIFEST,data:json(m)},{name:'sealed.bin',data:body},
        {name:'sync-inventory.json',data:currentInventory}]);
      if(buildOnly)return {bytes:zipped,noteVersions,versions,routes:m.routes};
      const stored=await p.writeOutgoing(name,zipped),sha256=await tools.sha256(zipped);
      p.data.bundleRecords ||= [];
      p.data.bundleRecords.push({id:m.bundleId,name,sha256,groupId,senderId:sender,versions:[],
        v70Sealed:true,v70Recipients:[...new Set(m.routes.flat())].filter(id=>id!==sender),
        v70PrivateVersions:noteVersions,
        stored:{kind:stored.kind,path:stored.path},status:'pending',createdAt:Date.now()});
      for(const version of versions)saved.known[version.path]={sha256:version.sha256};
      p.data.latest=stored.path;
      await p.persistTransport();
      await p.log('定向增量包生成',name+' · '+records.length+' 篇');
      return {name,path:stored.path};
    }finally{p._v70Sealing=false;}
  }
  async function inspect(p,file,parsed,m,expectedMember,verifiedCard){
    if(Object.hasOwn(m,'feedback'))throw Error('旧版 ACK 定向增量包已停用，请重新生成 ZIP');
    const split=m.member!==undefined;
    if(m.format!==format||split&&(!privateZipPath.test(m.member)||m.member!==expectedMember||
       !Number.isInteger(m.memberCount)||m.memberCount<1||m.memberCount>25||
       !Number.isInteger(m.memberIndex)||m.memberIndex<0||m.memberIndex>=m.memberCount||m.routes?.length!==1)||
       !split&&expectedMember&&expectedMember!=='private/sealed.zip'||m.schema!==1||m.groupId!==p.data.groupId||!devicePattern.test(m.nativeSenderDeviceId||'')||
      !tools.validTransportDeviceId(m.transportDeviceId)||!/^br-[a-zA-Z0-9-]{8,80}$/.test(m.bundleId||'')||
      !Number.isFinite(Date.parse(m.createdAt))||!hashPattern.test(m.bodySha256||'')||
      !Array.isArray(m.routes)||m.routes.length<1||m.routes.length>25||
      m.routes.some(row=>!Array.isArray(row)||row.length<(split?1:2)||row.length>41||new Set(row).size!==row.length||!row.includes(m.nativeSenderDeviceId)||row.some(id=>!devicePattern.test(id))))
      throw Error('定向增量包身份或路由无效');
    const parts=tools.zipDecode(parsed.bytes),body=parts.get('sealed.bin'),inventory=parts.get('sync-inventory.json');
    if(parts.size!==3||!body||!inventory||await tools.sha256(body)!==m.bodySha256||await tools.sha256(inventory)!==m.inventorySha256)
      throw Error('定向增量包完整性校验失败');
    const metadata=JSON.parse(decoder.decode(inventory));
    if(metadata.format!=='vault-relay-protected-inventory'||metadata.schema!==1||metadata.groupId!==m.groupId||
      metadata.deviceId!==m.nativeSenderDeviceId||metadata.bundleId!==m.bundleId||metadata.createdAt!==m.createdAt)
      throw Error('定向增量包清单与发送设备不一致');
    const me=own(p),sender=m.nativeSenderDeviceId,saved=state(p),identity=localIdentity(p);
    const card=sender===me?identity?.card:saved.peers[sender]||verifiedCard;
    const relevant=m.routes.some(devices=>devices.includes(me));
    const items=[];
    let reason='此包未向本机开放';
    if(relevant&&(!identity||!card))throw Error('此定向包需要先核对发送设备名片');
    if(card&&(relevant||split)){
      const keys=await publicKeys(card);
      if(!await subtle().verify(signature,keys.verify,from64(m.signature,64),signed(m)))throw Error('定向增量包签名不匹配');
    }
    if(relevant){
      const records=JSON.parse(decoder.decode(body));
      if(!Array.isArray(records)||records.length!==m.routes.length)throw Error('定向记录与清单不一致');
      const privateKey=await subtle().importKey('pkcs8',from64(identity.wrapPrivate,1600),encryption,false,['decrypt']);
      for(let index=0;index<records.length;index++){
        const record=records[index];
        if(!Array.isArray(record?.slots)||JSON.stringify(record.slots.map(slot=>slot.deviceId))!==JSON.stringify(m.routes[index]))
          throw Error('定向设备与清单不一致');
        const mine=record.slots.find(slot=>slot.deviceId===me);if(!mine)continue;
        const keyBytes=await subtle().decrypt(encryption,privateKey,from64(mine.key,256));
        const key=await subtle().importKey('raw',keyBytes,{name:'AES-GCM'},false,['decrypt']);
        const context=noteContext(m,index);
        const opened=await subtle().decrypt({name:'AES-GCM',iv:from64(record.iv,12),additionalData:context},key,from64(record.body,tools.MAX_ITEM_BYTES));
        const doc=JSON.parse(decoder.decode(opened));
        if(!Array.isArray(doc?.files)||!doc.files.length||doc.files.length>100||!(/\.(?:md|markdown)$/i.test(doc.files[0]?.path)))throw Error('定向笔记清单无效');
        const fileSet=new Set();
        for(const entry of doc.files){
          const bytes=await decodeEntry(entry);
          const key=entry.path.normalize('NFC').toLowerCase();
          if(fileSet.has(key)||bytes.length>8*1024*1024)throw Error('定向文件重复或超出大小限制');
          fileSet.add(key);
        }
        items.push({index:split?m.memberIndex:index,files:doc.files,scope:m.routes[index]});
      }
      reason='已核验设备身份，等待审核';
    }
    return {kind:'incremental',fileName:String(file.name),hash:parsed.archiveHash,contents:[],
      groupId:m.groupId,bundleId:m.bundleId,transportDeviceId:m.transportDeviceId,
      sealed:{sender,items,reason,relevant},newItems:[],sameItems:[],conflicts:[],excluded:[],invalid:[]};
  }
  async function apply(p,item,sender){
    const adapter=vault(p),files=[];
    for(const entry of item.files){
      p.v5SafePath(entry.path);VR601.physical(p,entry.path);
      const after=await decodeEntry(entry),before=await adapter.exists(entry.path)?new Uint8Array(await adapter.readBinary(entry.path)):null;
      const beforeSha=before?await tools.sha256(before):null;
      if(beforeSha!==entry.sha256&&beforeSha!==entry.baseSha256&&before!==null)
        throw Error('本机已有不同正文或附件，需要先处理冲突：'+entry.path);
      if(before===null&&state(p).known[entry.path])throw Error('本机已移除此文件，请先确认是否恢复：'+entry.path);
      files.push({entry,after,before,beforeSha});
    }
    VR70Privacy.keepRestricted(p,item.files[0].path,item.scope,item.files.slice(1).map(file=>file.path),sender);
    await p.persistTransport();
    const written=[];
    try{
      for(const file of files){
        const {entry,after,beforeSha}=file;
        if(beforeSha===entry.sha256)continue;
        const current=await adapter.exists(entry.path)?await tools.sha256(await adapter.readBinary(entry.path)):null;
        if(current!==beforeSha)throw Error('文件发生变化，请重新审核：'+entry.path);
        const folder=entry.path.split('/').slice(0,-1).join('/');
        if(folder)await p.v5EnsureFolder(folder);
        const existing=p.app.vault.getAbstractFileByPath(entry.path);
        if(existing?.children)throw Error('目标是文件夹：'+entry.path);
        if(existing)await VR761Vault.modify(p.app.vault,existing,after);
        else if(!await adapter.exists(entry.path))await VR761Vault.create(p.app.vault,entry.path,after);
        else throw Error('目标刚刚出现，请重新审核：'+entry.path);
        written.push(file);
        if(await tools.sha256(await adapter.readBinary(entry.path))!==entry.sha256)
          throw Error('写入校验未通过：'+entry.path);
      }
      for(const {entry} of files)state(p).known[entry.path]={sha256:entry.sha256,sender};
      await p.persistTransport();
    }catch(error){
      for(const file of written.reverse()){
        const {entry,before}=file;
        try{
          if(await tools.sha256(await adapter.readBinary(entry.path))!==entry.sha256)continue;
          assertVaultContentDestination(p.app.vault,entry.path);
          const target=p.app.vault.getAbstractFileByPath(entry.path);
          if(target&&before)await p.app.vault.modifyBinary(target,tools.buffer(before));
          else if(target){
            const rollbackPaths=p._vrPrivacyRollbackPaths ||= new Set();rollbackPaths.add(entry.path);
            try{await p.app.vault.delete(target);}finally{rollbackPaths.delete(entry.path);}
          }
        }catch(rollback){await p.log('定向写入撤回待处理',entry.path+' · '+String(rollback.message||rollback)).catch(()=>{});}
      }
      throw error;
    }
  }
  return {format,inspect,make,trust,ownKeys,fingerprint,state,decodeEntry,apply,packReceipts,registerFeedback,createIdentity,readIdentity,requiresIdentity,signEnvelope,verifyEnvelope};
})();
// END ORIGINAL batch_VR70Sealed
// BEGIN ORIGINAL batch_VRSharedInfo
const VRSharedInfo=(()=>{
  const key=p=>p.data.groupId+':'+p.engine?.state?.deviceId;
  const scope=p=>VR70Privacy.key(p),clone=x=>JSON.parse(JSON.stringify(x));
  const registry=p=>p.data.v71Devices?.[scope(p)]||[];
  function transport(p){
    p.data.v606Sync ||= {};
    return p.data.v606Sync[key(p)] ||= {sent:{},peers:{}};
  }
  const peers=p=>p.data.v606Sync?.[key(p)]?.peers||{};
  const peer=(p,id)=>peers(p)[id];
  const snapshot=(p,id)=>peer(p,id)?.latest?.doc;
  const advertisedName=(p,id)=>snapshot(p,id)?.deviceIdentity?.name;
  const deviceJobs=new WeakMap(),basicInfoViews=new WeakMap();
  function changeDevices(p,change,save){
    const key=scope(p);
    const job=(deviceJobs.get(p)||Promise.resolve()).catch(()=>{}).then(async()=>{
      if(key!==scope(p))throw Error('群组或设备已变化，请重新打开');
      const records=p.data.v71Devices||={};
      const previous=records[key],rows=clone(previous||[]);
      if(change(rows)===false){await save?.();return false;}
      records[key]=rows;
      try{await (save?save():p.persistTransport());}catch(error){if(previous)records[key]=previous;else delete records[key];throw error;}
      return true;
    });
    deviceJobs.set(p,job);return job;
  }
  async function discover(p,identity,previousName,save){
    const id=identity.card.deviceId;
    if(id===p.engine.state.deviceId||identity.card.groupId!==p.data.groupId){await save?.();return false;}
    return changeDevices(p,rows=>{
      const row=rows.find(item=>item.id===id);
      if(!row){
        rows.push({id,publicId:identity.id,name:identity.name,nameSource:'automatic'});
        return;
      }
      const nameSource=row.nameSource||(!row.name||row.name===previousName?'automatic':'manual');
      const name=nameSource==='automatic'?identity.name:row.name;
      if(row.nameSource===nameSource&&row.name===name)return false;
      Object.assign(row,{nameSource,name});
    },save);
  }
  function notify(p,id){
    const panel=p._vrControlPanel;
    const reloads=[...(basicInfoViews.get(p)||[]),panel?._vr71ReloadDevices,panel?._v606ReloadComparison];
    for(const reload of reloads){
      try{reload?.(id);}catch(error){console.warn('Vault Relay: 无法刷新已打开的设备资料',error);}
    }
  }
  function downloadDirectory(data){return data.downloadDirectoryTarget;}
  function legacyDownloadDirectory(data){
    const target=data.cloudDirectoryTarget;
    // A received upload directory is only for uploading, even in synchronization space.
    return target?.fromPackage?null:target;
  }
  function local(p){
    const id=p.engine?.state?.deviceId||p.data.deviceId;
    const data=p.data,owner=data.vr713GroupOwner;
    let downloadPath;
    if(owner===id||!owner){
      const saved=downloadDirectory(data)||legacyDownloadDirectory(data);
      if(saved?.groupId===data.groupId&&saved.space==='synchronization')downloadPath=saved.path;
    }
    let uploadDirectory;
    try{uploadDirectory=VR527UI.savedDirectory(data);}catch(_){}
    return {groupId:data.groupId,deviceId:id,deviceShortName:data.deviceShortName||'',groupName:data.groupName||'',
      groupShortName:data.groupShortName||'',...(downloadPath?{downloadPath}:{}),
      ...(uploadDirectory?{uploadDirectory}:{}),...(owner===id?{managed:true}:{})};
  }
  function parsePublic(doc,identity){
    const r=doc.sharedBasic;
    if(!identity||!r||r.groupId!==doc.groupId||r.deviceId!==doc.deviceId)return null;
    const short=v=>typeof v==='string'&&/^[A-Z][a-z]{1,2}[0-9]$/.test(v)?v:'';
    const name=typeof r.groupName==='string'&&r.groupName.length<=80&&!/[\x00-\x1f\x7f]/.test(r.groupName)?r.groupName:'';
    let path;
    if(typeof r.downloadPath==='string'&&r.downloadPath.length<=900)try{
      const value=VR527UI.syncSpaceTarget(r.downloadPath);
      if(value.path===r.downloadPath&&value.space==='synchronization')path=value.path;
    }catch(_){}
    let uploadDirectory;
    const upload=r.uploadDirectory;
    if(typeof upload?.path==='string'&&['main','synchronization'].includes(upload.space))try{
      const value=VR527UI.directoryTarget(upload.path,upload.space);
      if(value.path===upload.path&&value.space===upload.space)uploadDirectory=value;
    }catch(_){}
    return {groupId:r.groupId,deviceId:r.deviceId,deviceShortName:short(r.deviceShortName),groupName:name,
      groupShortName:short(r.groupShortName),downloadPath:path,uploadDirectory,managed:r.managed===true};
  }
  function updateGroup(p,record){
    const d=p.data;
    if(!record||record.groupId!==d.groupId||record.deviceId===p.engine?.state?.deviceId)return ()=>{};
    const owner=d.vr713GroupOwner;
    const savedUpload=d.cloudDirectoryTarget;
    const fillUpload=record.uploadDirectory&&!(savedUpload?.groupId===d.groupId&&savedUpload.path);
    // A configured legacy destination remains local until its owner supplies a matching directory.
    const savedDownload=(downloadDirectory(d)||legacyDownloadDirectory(d))?.path;
    const updateGroupDetails=owner?owner===record.deviceId:record.downloadPath&&(!savedDownload||savedDownload===record.downloadPath);
    const fields=updateGroupDetails?['vr713GroupOwner','downloadDirectoryTarget','groupName','groupShortName']:[];
    if(fillUpload)fields.push('cloudDirectoryTarget');
    const before=fields.map(k=>[k,Object.hasOwn(d,k),d[k]]);
    if(updateGroupDetails){
      d.vr713GroupOwner=record.deviceId;
      if(record.downloadPath)d.downloadDirectoryTarget={groupId:d.groupId,space:'synchronization',path:record.downloadPath};
      if(record.groupName)d.groupName=record.groupName;
      if(record.groupShortName)d.groupShortName=record.groupShortName;
    }
    if(fillUpload)d.cloudDirectoryTarget={groupId:d.groupId,...record.uploadDirectory,fromPackage:true};
    return ()=>{for(const [k,had,value] of before)if(had)d[k]=value;else delete d[k];};
  }
  function subscribe(p,refresh){
    const views=basicInfoViews.get(p)||new Set();basicInfoViews.set(p,views);views.add(refresh);
    return ()=>views.delete(refresh);
  }
  return {key,transport,peers,peer,snapshot,advertisedName,registry,changeDevices,discover,notify,subscribe,local,parsePublic,updateGroup,downloadDirectory,legacyDownloadDirectory};
})();
// END ORIGINAL batch_VRSharedInfo
// BEGIN ORIGINAL batch_createVaultComparison
function createVaultComparison(JSZip,tools){
  'use strict';
  const FORMAT='vaultrelay.vault-inventory.v1';
  const MAX_FILES=15000, MAX_JSON=8*1024*1024, MAX_HASH_FILE=64*1024*1024;
  const MAX_EXPORT_FILES=120, MAX_EXPORT_TOTAL=90*1024*1024;
  const utf8=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
  const bytes=x=>x instanceof Uint8Array?x:
    x instanceof ArrayBuffer?new Uint8Array(x):new Uint8Array(x);
  const hash=x=>tools.sha256(bytes(x));
  const excluded=p=>/^(?:\.obsidian|vaultrelay-transfer)(?:\/|$)/i.test(p);
  const allowed=p=>tools.safeRel(p)&&!excluded(p);
  function fail(m){throw Error(m);}
  function validGroup(x){return tools.validGroup(x);}
  function validDevice(x){return /^vr-[a-z0-9]{16,64}$/.test(String(x||''));}
  function checkRecord(f){
    return f && typeof f==='object'&&!Array.isArray(f)&&allowed(f.path)&&
      Number.isSafeInteger(f.size)&&f.size>=0 && f.size<=Number.MAX_SAFE_INTEGER &&
      /^[a-f0-9]{64}$/.test(f.sha256||'') &&
      (f.mtimeMs===null || Number.isSafeInteger(f.mtimeMs)&&f.mtimeMs>=0) &&
      (f.versionId===null||typeof f.versionId==='string'&&f.versionId.length<=128) &&
      [null,'upsert','delete'].includes(f.knownOp);
  }
  function validate(doc,group){
    if(!doc||typeof doc!=='object'||Array.isArray(doc)||
       doc.format!==FORMAT||doc.schema!==1||!validGroup(doc.groupId)||
       (group&&doc.groupId!==group)||!validDevice(doc.deviceId)||
       typeof doc.vaultName!=='string'||doc.vaultName.length>140||
       typeof doc.createdAt!=='string'||!Number.isFinite(Date.parse(doc.createdAt))||
       !Array.isArray(doc.files)||doc.files.length>MAX_FILES||
       !Array.isArray(doc.errors)||doc.errors.length>MAX_FILES||
       !Number.isSafeInteger(doc.fileCount)||doc.fileCount!==doc.files.length||
       !Number.isSafeInteger(doc.totalBytes)||doc.totalBytes<0||
       !/^[a-f0-9]{64}$/.test(doc.contentFingerprint||''))
      fail('知识库信息清单格式、设备身份或 GroupID 不合法');
    const seen=new Set();let total=0,prev='';
    for(const f of doc.files){
      if(!checkRecord(f))fail('知识库清单包含不安全或无效文件记录');
      const key=f.path.normalize('NFC').toLowerCase();
      if(seen.has(key)||prev && f.path.localeCompare(prev,'en')<0)
        fail('知识库清单文件路径重复、大小写冲突或顺序异常');
      seen.add(key);prev=f.path;total+=f.size;
      if(!Number.isSafeInteger(total))fail('知识库清单总大小溢出');
    }
    if(total!==doc.totalBytes)fail('知识库清单文件大小汇总不匹配');
    for(const err of doc.errors){
      if(!err||typeof err.path!=='string'||!allowed(err.path)||
         typeof err.reason!=='string'||err.reason.length>240)
        fail('知识库清单异常文件信息不合法');
    }
    return doc;
  }
  async function fingerprint(files){
    return hash(utf8.encode(JSON.stringify(files.map(f=>[f.path,f.size,f.sha256]))));
  }
  async function snapshot(context){
    const {app,plugin}=context;
    if(!validGroup(plugin.data?.groupId)||!validDevice(plugin.engine?.state?.deviceId))
      fail('请先在本机创建或加入群组，确认 GroupID 与 DeviceID');
    if(typeof app.vault.getFiles!=='function')fail('当前 Obsidian 无法读取正式知识库文件列表');
    const excluded=VRLocalConflictBackup.syncExclusions(plugin);
    const inventory=app.vault.getFiles().filter(f=>f&&typeof f.path==='string'&&allowed(f.path)&&!excluded.has(f.path.normalize('NFC').toLowerCase()));
    if(inventory.length>MAX_FILES)fail('正式知识库文件超过 '+MAX_FILES+' 个；请减少后再导出');
    const records=[],errors=[],seen=new Set();
    for(const f of inventory){
      const path=f.path,key=path.normalize('NFC').toLowerCase();
      if(seen.has(key)){errors.push({path,reason:'存在大小写相同的路径，未参与比对'});continue;}
      seen.add(key);
      try{
        const st=f.stat||await app.vault.adapter.stat(path);
        if(!st||!Number.isSafeInteger(st.size)||st.size<0||st.size>MAX_HASH_FILE)
          throw Error('文件大小不可读取或超过 64 MiB 的比对上限');
        const body=bytes(await app.vault.adapter.readBinary(path));
        if(body.length!==st.size)throw Error('读取期间文件大小变化');
        const h=await hash(body);
        const checked=await app.vault.adapter.stat(path);
        if(checked && Number.isSafeInteger(checked.size)&&checked.size!==body.length)
          throw Error('计算 SHA 期间文件发生变化');
        const known=plugin.engine?.state?.known?.[path]||null;
        records.push({path,size:body.length,mtimeMs:Number.isFinite(st.mtime)?Math.max(0,Math.round(st.mtime)):null,
          sha256:h,versionId:typeof known?.versionId==='string'?known.versionId.slice(0,128):null,
          knownOp:['upsert','delete'].includes(known?.op)?known.op:null});
      }catch(e){errors.push({path,reason:String(e.message||e).slice(0,220)});}
    }
    records.sort((a,b)=>a.path.localeCompare(b.path,'en'));
    let total=0;for(const f of records)total+=f.size;
    const doc={format:FORMAT,schema:1,createdAt:new Date().toISOString(),
      groupId:plugin.data.groupId,deviceId:plugin.engine.state.deviceId,
      vaultName:String(app.vault.getName()||'Vault').slice(0,140),
      deviceShortName:Bridge.__testing.shortName(plugin.data.deviceShortName,''),
      scope:{recursiveExclusions:['.obsidian/','VaultRelay-Transfer/'],notesAndAttachments:true},
      fileCount:records.length,totalBytes:total,contentFingerprint:await fingerprint(records),
      files:records,errors};
    const encoded=utf8.encode(JSON.stringify(doc,null,2));
    if(encoded.length>MAX_JSON)fail('知识库信息清单超过 8 MiB，请缩小知识库后重试');
    return {doc,bytes:encoded};
  }
  async function parse(source,group){
    const raw=bytes(source);
    if(raw.length<64||raw.length>MAX_JSON)fail('知识库信息清单大小不合法或超过 8 MiB');
    let doc;
    try{doc=JSON.parse(decoder.decode(raw));}catch(_){fail('知识库信息清单不是合法 UTF-8 JSON');}
    validate(doc,group);
    if(await fingerprint(doc.files)!==doc.contentFingerprint)
      fail('知识库清单内容指纹不匹配：文件条目可能被更改');
    return doc;
  }
  function compare(local,remote,excluded=new Set()){
    validate(local);validate(remote,local.groupId);
    const visible=f=>!excluded.has(f.path.normalize('NFC').toLowerCase());
    const m=new Map(local.files.filter(visible).map(f=>[f.path,f]));
    const r=new Map(remote.files.filter(visible).map(f=>[f.path,f]));
    const paths=[...new Set([...m.keys(),...r.keys()])].sort((a,b)=>a.localeCompare(b,'en'));
    const totals={same:0,different:0,localOnly:0,remoteOnly:0,versionOnly:0};
    const rows=paths.map(path=>{
      const here=m.get(path)||null,there=r.get(path)||null;
      const status=!there?'local-only':!here?'remote-only':
        here.sha256===there.sha256?'same':'different';
      if(status==='same'){
        totals.same++;
        if(here.versionId!==there.versionId)totals.versionOnly++;
      }else if(status==='different')totals.different++;
      else if(status==='local-only')totals.localOnly++;
      else totals.remoteOnly++;
      return {path,status,local:here,remote:there};
    });
    return {local,remote,rows,totals,
      incomplete:!!(local.errors.length||remote.errors.length),
      comparedAt:new Date().toISOString()};
  }
  function selectable(report,paths){
    if(!report||!Array.isArray(report.rows)||!Array.isArray(paths)||
       !paths.length||paths.length>MAX_EXPORT_FILES)fail('请选择 1–120 个本机存在的差异文件');
    const byPath=new Map(report.rows.map(r=>[r.path,r]));
    const picked=[],seen=new Set();
    for(const path of paths){
      if(!allowed(path)||seen.has(path.toLowerCase()))fail('选择的文件路径重复或不安全');
      seen.add(path.toLowerCase());
      const row=byPath.get(path);
      if(!row||!row.local||!['different','local-only'].includes(row.status))
        fail('仅允许选择本机存在、确有差异的文件：'+path);
      picked.push(row);
    }
    return picked;
  }
  async function exportOrdinary(report,selected,context){
    const {app,plugin}=context;
    if(report.local.groupId!==plugin.data.groupId||
       report.local.deviceId!==plugin.engine?.state?.deviceId)fail('比对结果已与本机身份不符');
    const picked=selectable(report,selected),z=new JSZip();let total=0;
    for(const row of picked){
      const path=row.path;
      if(VR70Privacy.blocks(plugin,path)||VRLocalConflictBackup.contains(plugin,path))fail('本机同步范围已变化，请重新比对');
      if(!await app.vault.adapter.exists(path))fail('选择的笔记已经不存在：'+path);
      const data=bytes(await app.vault.adapter.readBinary(path));
      if(data.length!==row.local.size||await hash(data)!==row.local.sha256)
        fail('导出前正式文件发生变化，请重新比对：'+path);
      if(data.length>32*1024*1024)fail('单文件超过 32 MiB 导出上限：'+path);
      total+=data.length;
      if(total>MAX_EXPORT_TOTAL)fail('所选文件合计超过 90 MiB，请分批选择');
      z.file(path,data,{binary:true,createFolders:false,compression:'DEFLATE',compressionOptions:{level:3}});
    }
    const packed=bytes(await z.generateAsync({type:'uint8array',compression:'DEFLATE',compressionOptions:{level:3}}));
    if(packed.length>75*1024*1024)fail('普通文件 ZIP 超过 75 MiB，未保存');
    return {bytes:packed,files:picked.length,paths:picked.map(r=>r.path)};
  }
  return {FORMAT,excluded,allowed,snapshot,parse,compare,selectable,exportOrdinary};
}
// END ORIGINAL batch_createVaultComparison
const VaultComparison=createVaultComparison(Zip,Bridge.__testing);
const VR601=(()=>{
// BEGIN ORIGINAL batch_physicalAndSerialDependencies
  const ROOT='VaultRelay-Transfer',OUT=ROOT+'/outgoing/',WORK=ROOT+'/outbox/',IN=ROOT+'/inbox/';
  const T=Bridge.__testing,bytes=x=>new Uint8Array(x),hash=x=>T.sha256(bytes(x));
  const clone=x=>JSON.parse(JSON.stringify(x));
  const nativeName=n=>/^\d{8}T\d{9}Z__vr-[a-z0-9]{16,64}__\d{6,12}__[a-f0-9]{8}\.zip$/.test(n);
  const own=p=>p.engine?.state?.deviceId||p.data.v2?.deviceId;
  const safe=p=>typeof p==='string'&&!p.startsWith('/')&&!p.includes('\\')&&!p.includes(':')&&p.split('/').every(x=>x&&x!=='.'&&x!=='..'&&!x.startsWith('.'));
  function physical(p,relative){
    if(!OBS.Platform.isDesktopApp)return;
    const fs=require('node:fs'),n=require('node:path'),a=p.app.vault.adapter,base=a.getBasePath?.()||a.basePath;
    if(!n.isAbsolute(base||''))throw Error('知识库真实路径不可验证');
    const root=fs.realpathSync(base),target=n.resolve(root,...relative.split('/'));
    if(!target.startsWith(root+n.sep))throw Error('文件路径超出知识库');
    let cursor=root;
    for(const part of n.relative(root,target).split(n.sep)){cursor=n.join(cursor,part);const st=fs.lstatSync(cursor,{throwIfNoEntry:false});if(st&&(st.isSymbolicLink()||n.resolve(fs.realpathSync(cursor)).toLowerCase()!==n.resolve(cursor).toLowerCase()))throw Error('文件路径包含链接或重定向');}
  }
  async function checkedWrite(p,target,raw){
    if(!safe(target)||!target.startsWith(ROOT+'/'))throw Error('内部存储路径无效');
    physical(p,target);const a=p.app.vault.adapter,digest=await hash(raw);
    await T.ensureVaultFolder(a,target.slice(0,target.lastIndexOf('/')));
    if(await a.exists(target)){if(await hash(await a.readBinary(target))!==digest)throw Error('同名文件内容不同，保留原件：'+target);}
    else await a.writeBinary(target,T.buffer(bytes(raw)));
    if(await hash(await a.readBinary(target))!==digest)throw Error('文件回读核验失败：'+target);
    return digest;
  }
  async function serial(p,key,fn){
    const prior=p[key]||Promise.resolve();let release;
    const gate=new Promise(r=>release=r);p[key]=gate;await prior;
    try{return await fn();}finally{release();if(p[key]===gate)p[key]=null;}
  }
// END ORIGINAL batch_physicalAndSerialDependencies
return {physical,checkedWrite,serial};})();
const VR606=(()=>{
const tools=Bridge.__testing;
// BEGIN ORIGINAL batch_inventoryBatchConstants
  const member='sync-inventory.json',encoder=new TextEncoder(),digest=tools.sha256;
  const idPattern=/^br-[a-zA-Z0-9-]{8,80}$/;
  const shaPattern=/^[a-f0-9]{64}$/;
  const devicePattern=/^vr-[a-z0-9]{16,64}$/;
  const receiptStates=['verified','processed','ignored'];
  const parents=v=>[v.parentVersionId,...(v.mergeParents||[])].filter(Boolean);
  const {key,transport:scoped}=VRSharedInfo;
  const settings=p=>p.data.v606Options||{};
  const locks=new WeakMap();
  const message=e=>String(e.message||e);
// END ORIGINAL batch_inventoryBatchConstants
// BEGIN ORIGINAL batch_labelPattern
  const labelPattern=/^VR-[A-Za-z0-9._-]{1,180}\.zip$/;
// END ORIGINAL batch_labelPattern
// BEGIN ORIGINAL batch_validLink
  function validLink(link){
    return link&&idPattern.test(link.id)&&labelPattern.test(link.name)&&
      (link.sha256===null||shaPattern.test(link.sha256));
  }
// END ORIGINAL batch_validLink
// BEGIN ORIGINAL batch_inspectInventory
  async function inspectInventory(m,files){
    if(!m.syncInventory){await VR70Sealed.verifyEnvelope(m);return null;}
    const d=m.syncInventory,raw=files.get(member);
    if(d.path!==member||!raw||raw.length!==d.bytes||raw.length>8*1024*1024||await digest(raw)!==d.sha256 ||
      !idPattern.test(m.bundleId)||!Number.isFinite(Date.parse(m.createdAt))||
      !Number.isSafeInteger(d.sequence)||d.sequence<1||
      (d.sequence===1?d.previous!==null:!validLink(d.previous)||d.previous.id===m.bundleId))
      throw Error('增量包同步清单或前序信息校验失败');
    const doc=await VaultComparison.parse(raw,m.groupId);
    if(doc.deviceId!==m.nativeSenderDeviceId)throw Error('增量包同步清单来源不匹配');
    if(doc.syncPackages!==undefined&&(!Array.isArray(doc.syncPackages)||doc.syncPackages.length>120||
      doc.syncPackages.some(x=>!x||!labelPattern.test(x.name)||!shaPattern.test(x.sha256)||
        !['received','recycled','purged','sent-recycled'].includes(x.status))))throw Error('增量包随附的接收记录无效');
    if(doc.files.some(entry=>entry.sourceBundle!==undefined&&(!entry.versionId||!validLink(entry.sourceBundle)||
      !devicePattern.test(entry.sourceBundle.senderDeviceId))))throw Error('增量包的补包位置格式无效');
    if(doc.receipts!==undefined&&(!Array.isArray(doc.receipts)||doc.receipts.length>120||
      new Set(doc.receipts.map(row=>row?.sourceBundle?.sha256)).size!==doc.receipts.length||
      doc.receipts.some(row=>!row||!validLink(row.sourceBundle)||!shaPattern.test(row.sourceBundle.sha256)||
        !devicePattern.test(row.sourceBundle.senderDeviceId)||row.sourceBundle.senderDeviceId===doc.deviceId||
        !receiptStates.includes(row.state)||!Number.isFinite(Date.parse(row.updatedAt)))))
      throw Error('增量包随附的审核回执无效');
    const identity=await VR70Sealed.verifyEnvelope(m,doc);
    return {doc,identity,shared:VRSharedInfo.parsePublic(doc,identity),sequence:d.sequence,previous:d.previous,id:m.bundleId,createdAt:m.createdAt};
  }
// END ORIGINAL batch_inspectInventory
// BEGIN ORIGINAL batch_writeEnvelope
  async function writeEnvelope(p,manifest,name,entries){
    const previousCall=locks.get(p)||Promise.resolve();
    const current=previousCall.catch(()=>{}).then(async()=>{
      const privacy=VR70Privacy.exclusions(p);
      for(const entry of entries.filter(x=>x.name.startsWith('content/'))){
        const packed=await Zip.loadAsync(entry.data),index=packed.file(VR_CONTENT_MANIFEST);
        if(packed.file(VR_LEGACY_MANIFEST))throw new VRRetiredZipError();
        if(!index)throw Error('待发正文 ZIP 缺少清单');
        if(!privacy.size)continue;
        const source=JSON.parse(await index.async('string'));
        if(!Array.isArray(source.entries)||source.entries.some(file=>privacy.has(String(file.path||'').normalize('NFC').toLowerCase())))
          throw Error('待发包中包含受本机隐私规则保护的文件，请清理旧待发版本后再生成。');
      }
      const snapshot=await VaultComparison.snapshot({app:p.app,plugin:p});
      await indexVersionSources(p,snapshot.doc,manifest,name,entries);
      if(snapshot.doc.errors.length)throw Error('知识库清单读取失败，原工作文件保留：'+snapshot.doc.errors[0].path);
      const local=p.data.v73Identity;
      const sharedBasic=VRSharedInfo.local(p);
      const deviceIdentity=local?{id:local.publicId,name:sharedBasic.deviceShortName}:undefined;
      const body=encoder.encode(JSON.stringify({...snapshot.doc,deviceIdentity,sharedBasic,
        syncPackages:packageEvidence(p),
        receipts:outgoingReceipts(p),
        sealedReceipts:await VR70Sealed.packReceipts(p,manifest.bundleId)}));
      if(body.length>8*1024*1024)throw Error('完整知识库清单超过 8 MiB，传输工作文件保留');
      const state=scoped(p),last=state.sent.last;
      const sequence=(last?.sequence||0)+1;
      if(!Number.isSafeInteger(sequence)||!validLink({id:manifest.bundleId,name,sha256:null}))throw Error('增量包编号或名称不合法');
      const previous=last?{id:last.id,name:last.name,sha256:last.sha256}:null;
      manifest.syncInventory={path:member,bytes:body.length,sha256:await digest(body),sequence,previous};
      await VR70Sealed.signEnvelope(p,manifest);
      const archive=tools.zipEncode([{name:VR_PACKAGE_MANIFEST,data:encoder.encode(JSON.stringify(manifest,null,2))},...entries,{name:member,data:body}]);
      if(archive.length>tools.MAX_BUNDLE_BYTES)throw Error('正文与知识库清单合计超过增量 ZIP 大小上限');
      const checked=tools.zipDecode(archive);
      await inspectInventory(manifest,checked);
      const reservation={sequence,id:manifest.bundleId,name,sha256:null};
      state.sent.last=reservation;
      try{await p.persistTransport();}catch(e){state.sent.last=last;throw e;}
      const stored=await p.writeOutgoing(name,archive);
      reservation.sha256=await digest(archive);await p.persistTransport();
      return {archive,stored};
    });
    locks.set(p,current);
    try{return await current;}finally{if(locks.get(p)===current)locks.delete(p);}
  }
// END ORIGINAL batch_writeEnvelope
// BEGIN ORIGINAL batch_indexVersionSources
  async function indexVersionSources(p,doc,manifest,name,entries){
    const byVersion=new Map(),device=p.engine.state.deviceId,group=p.data.groupId;
    const tag=(version,sourceBundle)=>{
      if(version.op==='upsert'&&version.path&&version.versionId){
        const key=JSON.stringify([version.path,version.versionId,version.sha256||version.contentSha256]);
        byVersion.set(key,sourceBundle);
      }
    };
    const state=scoped(p);
    for(const [senderDeviceId,peer] of Object.entries(state.peers))for(const [sha256,versions] of Object.entries(peer.versionsByBundle||{})){
      const record=Object.values(peer.received).find(value=>value.sha256===sha256);
      if(!record)continue;
      const sourceBundle={id:record.id,name:record.name,sha256,senderDeviceId};
      for(const version of versions)tag(version,sourceBundle);
    }
    for(const record of p.data.bundleRecords||[]){
      const sourceBundle={id:record.id,name:record.name,sha256:record.sha256,senderDeviceId:record.senderId};
      if(record.groupId!==group||record.senderId!==device||!validLink(sourceBundle))continue;
      for(const version of record.versions||[])tag(version,sourceBundle);
    }
    for(const entry of entries.filter(entry=>entry.name.startsWith('content/'))){
      const zipped=await Zip.loadAsync(entry.data),metadata=zipped.file(VR_CONTENT_MANIFEST);
      if(!metadata)continue;
      const content=JSON.parse(await metadata.async('string'));
      if(content.originDeviceId!==device||content.vaultGroupId!==group)continue;
      const sourceBundle={id:manifest.bundleId,name,sha256:null,senderDeviceId:device};
      for(const version of content.entries||[])tag(version,sourceBundle);
    }
    for(const file of doc.files){
      const sourceBundle=byVersion.get(JSON.stringify([file.path,file.versionId,file.sha256]));
      if(sourceBundle)file.sourceBundle=sourceBundle;
    }
  }
// END ORIGINAL batch_indexVersionSources
// BEGIN ORIGINAL batch_packageEvidence
  function packageEvidence(p){
    const group=p.data.groupId,device=p.engine.state.deviceId,byHash=new Map();
    const add=(r,status)=>{
      if(labelPattern.test(r.name||'')&&shaPattern.test(r.sha256||''))byHash.set(r.sha256,{name:r.name,sha256:r.sha256,status});
    };
    for(const r of p.data.bundleRecords||[]){
      if(r.groupId===group&&r.senderId===device&&['deleted','recycled','purged'].includes(r.status))add(r,'sent-recycled');
    }
    for(const r of p.data.inboundRecords||[]){
      if(r.groupId===group&&r.deviceId===device&&/\.zip$/i.test(r.name||''))add(r,['purged','recycled'].includes(r.status)?r.status:'received');
    }
    return [...byHash.values()].slice(-120);
  }
// END ORIGINAL batch_packageEvidence
// BEGIN ORIGINAL batch_outgoingReceipts
  function outgoingReceipts(p){
    const group=p.data.groupId,device=p.engine.state.deviceId;
    const transfers=new Map(Object.values(p.data.v5221Transfers||{})
      .filter(record=>record.groupId===group&&record.deviceId===device&&record.type==='zip')
      .map(record=>[record.sha256,record]));
    const rows=[];
    for(const [senderDeviceId,peer] of Object.entries(VRSharedInfo.peers(p))){
      for(const receipt of Object.values(peer.received||{})){
        const record=transfers.get(receipt.sha256);
        if(!record?.versions?.length||!record.v605ExchangeRestoredAt)continue;
        const at=record.v605ProcessedAt||record.v605ExchangeRestoredAt;
        rows.push({sourceBundle:{id:receipt.id,name:receipt.name,sha256:receipt.sha256,senderDeviceId},
          state:record.v605ProcessedAt?(record.v70IgnoredAll?'ignored':'processed'):'verified',
          updatedAt:new Date(at).toISOString()});
      }
    }
    return rows.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,120);
  }
// END ORIGINAL batch_outgoingReceipts
// BEGIN ORIGINAL batch_readReceipts
  function readReceipts(p,inventory){
    const group=p.data.groupId,device=p.engine.state.deviceId;
    const sent=new Map((p.data.bundleRecords||[])
      .filter(record=>record.groupId===group&&record.senderId===device&&record.versions?.length)
      .map(record=>[record.sha256,record]));
    const undo=[];
    for(const {sourceBundle,state,updatedAt} of inventory.doc.receipts||[]){
      const record=sent.get(sourceBundle.sha256);
      if(!record||record.id!==sourceBundle.id||record.name!==sourceBundle.name||sourceBundle.senderDeviceId!==device)continue;
      const source=inventory.doc.deviceId,previous=record.v70Receipts,prior=previous?.[source];
      if(prior&&(prior.sequence>=inventory.sequence||prior.state!=='verified'&&state==='verified'))continue;
      record.v70Receipts={...previous,[source]:{state,updatedAt,sequence:inventory.sequence,
        deviceName:inventory.doc.deviceShortName||'',signed:!!inventory.identity}};
      undo.push(()=>{if(previous)record.v70Receipts=previous;else delete record.v70Receipts;});
    }
    return ()=>{for(const rollback of undo.reverse())rollback();};
  }
// END ORIGINAL batch_readReceipts
// BEGIN ORIGINAL batch_recordReceipt
  async function recordReceipt(p,inventory,sha,name){
    if(!inventory||inventory.doc.deviceId===p.engine?.state?.deviceId||!shaPattern.test(sha||'')||!labelPattern.test(name||''))return;
    const scope=key(p);
    return VR601.serial(p,'_v606ReceiptTask',async()=>{
      if(scope===key(p))await saveReceipt(p,inventory,sha,name,scope);
    });
  }
// END ORIGINAL batch_recordReceipt
// BEGIN ORIGINAL batch_saveReceipt
  async function saveReceipt(p,inventory,sha,name,scope){
    const state=scoped(p),source=inventory.doc.deviceId;
    const peer=state.peers[source] ||= {received:{},latest:null};
    const {sequence,previous,id,doc,createdAt}=inventory;
    const versions=Object.values(p.data.v5221Transfers||{}).find(record=>record.groupId===p.data.groupId&&
      record.deviceId===p.engine.state.deviceId&&record.sha256===sha)?.versions;
    if(versions?.length){
      peer.versionsByBundle ||= {};
      peer.versionsByBundle[sha] ||= versions.filter(version=>version.originDeviceId===source);
    }
    const old=peer.received[sequence];
    if(old){
      if(old.sha256!==sha){
        peer.sequenceConflicts ||= {};
        if(!peer.sequenceConflicts[sha]){
          peer.sequenceConflicts[sha]={sequence,name};
          await p.persistTransport();await p.log('增量包编号冲突',name+' · '+sequence+'。已保留最初的编号记录。');
        }
      }else if(inventory.identity&&peer.latest?.sequence===sequence){
        const changed=await VRSharedInfo.discover(p,inventory.identity,peer.latest.doc.deviceIdentity?.name);
        if(changed&&scope===key(p))VRSharedInfo.notify(p,source);
      }
      return;
    }
    await VR70Sealed.registerFeedback(p,doc.sealedReceipts,source,id);
    if(scope!==key(p))return;
    const latest=peer.latest,updated=!latest||sequence>latest.sequence;
    const saveLatest=async()=>{
      if(scope!==key(p))throw Error('群组或设备已变化，请重新审核');
      const rollback=updated?VRSharedInfo.updateGroup(p,inventory.shared):()=>{};
      const rollbackReceipts=readReceipts(p,inventory);
      if(updated)peer.latest={sequence,doc};
      peer.received[sequence]={id,name,sha256:sha,previous,createdAt};
      try{await p.persistTransport();}catch(error){
        rollbackReceipts();rollback();delete peer.received[sequence];if(updated)peer.latest=latest;
        throw error;
      }
    };
    // Publish matching device details and the verified peer snapshot together.
    if(updated&&inventory.identity)await VRSharedInfo.discover(p,inventory.identity,latest?.doc.deviceIdentity?.name,saveLatest);
    else await saveLatest();
    if(updated&&scope===key(p))VRSharedInfo.notify(p,source);
  }
// END ORIGINAL batch_saveReceipt
// BEGIN ORIGINAL batch_classify
  function classify(v,versions,localHash,known,contested){
    const result=(status,reason)=>({status,reason});
    const target=v.op==='delete'?null:v.sha256;
    const recorded=known?.op==='delete'?null:known?.sha256;
    const older=isEarlier(versions,v.versionId,known?.versionId);
    const newer=isEarlier(versions,known?.versionId,v.versionId);
    if(older&&newer)return result('conflict','版本关系存在循环');
    if(older)return result('history-only','较早版本，仅补历史');
    if(known?.versionId===v.versionId){
      return localHash===target?result(target===null?'absent':'same','版本和正文已核验'):
        result('history-only','已登记该版本，本机有后续改动');
    }
    if(contested)return result('conflict','同时收到无法确认先后顺序的版本');
    const parent=versions.find(x=>x.versionId===v.parentVersionId);
    if(parent&&v.baseSha256!==parent.sha256)return result('conflict','前序版本的 SHA 与包内基底不一致');
    if(known&&recorded!==localHash)return result('conflict','本机有未同步改动或删除');
    if(known&&!newer)return result('conflict','版本分叉或缺少可证明的继承关系');
    if(v.op==='delete'){
      if(localHash===null)return result('absent','本机已无此文件');
      if(!newer&&(!parent||v.baseSha256!==localHash))return result('conflict','无法核验删除基底');
      return result('delete-review','已核验删除版本');
    }
    if(localHash===null)return result('create',v.parentVersionId&&!versions.some(x=>x.versionId===v.parentVersionId)?
      '前序未收到，本包包含完整正文':'可新增');
    if(localHash===target)return result('same','内容一致');
    if(newer||(!known&&v.baseSha256===localHash&&parent))return result('safe-update','已核验更新基底');
    return result('conflict','本机内容不同，无法证明可覆盖');
  }
// END ORIGINAL batch_classify
// BEGIN ORIGINAL batch_isEarlier
  function isEarlier(versions,earlier,later){
    if(!earlier||!later||earlier===later)return false;
    const versionsById=new Map(versions.map(v=>[v.versionId,v]));
    const todo=[later],seen=new Set();
    while(todo.length){
      const id=todo.pop();if(seen.has(id))continue;seen.add(id);
      const v=versionsById.get(id);if(!v)continue;
      for(const parent of parents(v)){
        if(parent===earlier)return true;
        todo.push(parent);
      }
    }
    return false;
  }
// END ORIGINAL batch_isEarlier
return {inspectInventory,writeEnvelope,recordReceipt,classify,isEarlier};})();
const DiscoveryModule=(()=>{
// BEGIN ORIGINAL batch_discovery_isWithin
  function isWithin(path,candidate,root){
    const relative=path.relative(root,candidate);
    return relative===''||relative!=='..'&&!relative.startsWith('..'+path.sep)&&!path.isAbsolute(relative);
  }
// END ORIGINAL batch_discovery_isWithin
// BEGIN ORIGINAL batch_discovery_managedTransferPath
  const managedTransferPath=x=>/(?:^|[\\/])VaultRelay-Transfer[\\/](?:Dbox|inbox|outbox|outgoing|internal|recovery)(?:$|[\\/])/i.test(x);
// END ORIGINAL batch_discovery_managedTransferPath
// BEGIN ORIGINAL batch_discovery_outgoingTransferPath
  const outgoingTransferPath=x=>/(?:^|[\\/])VaultRelay-Transfer[\\/]outgoing(?:$|[\\/])/i.test(x);
// END ORIGINAL batch_discovery_outgoingTransferPath
// BEGIN ORIGINAL batch_discovery_Discovery
  class Discovery {
    constructor({fs,path,roots,exclude=[],looksLike,visit,now=()=>Date.now()}){
      this.fs=fs;this.path=path;this.roots=roots.map(x=>path.resolve(x));this.exclude=exclude.map(x=>this.key(x));
      this.looksLike=looksLike;this.visit=visit;this.now=now;this.queue=[];this.queued=new Set();this.found=new Map();
      this.directories=0;this.unreadable=0;this.files=0;this.cycle=0;this.cancelled=false;this.busy=null;
    }
    key(p){const x=this.path.resolve(p);return process.platform==='win32'?x.toLowerCase():x;}
    inside(p,root){return isWithin(this.path,p,root);}
    allowed(p){const x=this.path.resolve(p);if(!this.roots.some(r=>this.inside(x,r)))return false;
      return this.scanAll?!outgoingTransferPath(x):this.canReceive(x);
    }
    canReceive(x){
      if(this.exclude.some(r=>this.inside(this.key(x),r)))return false;
      if(managedTransferPath(x))return false;
      return !x.split(/[\\/]/).some(n=>/^(?:Windows|WinSxS|Program Files(?: \(x86\))?|ProgramData|System Volume Information|\$Recycle\.Bin|\$RECYCLE\.BIN|Recovery|Config\.Msi|\$Windows\..*|\.obsidian|node_modules|\.git|AppData)$/i.test(n));
    }
    enqueue(p,first=false){p=this.path.resolve(p);const k=this.key(p);if(!this.allowed(p)||this.queued.has(k))return;
      this.queued.add(k);if(first)this.queue.unshift({path:p,handle:null});else this.queue.push({path:p,handle:null});}
    async safe(p,directory=false){if(!this.allowed(p))throw Error('Outside local discovery scope');
      const stat=await this.fs.lstat(p);if(stat.isSymbolicLink()||(directory?!stat.isDirectory():!stat.isFile()))throw Error('Non-regular discovery entry');
      if(this.key(await this.fs.realpath(p))!==this.key(p))throw Error('Redirected discovery path');return stat;}
    async read(p,max){const before=await this.safe(p);if(before.size<10||before.size>max||this.now()-before.mtimeMs<4500)throw Error('File not stable or oversized');
      const handle=await this.fs.open(p,'r');try{const opened=await handle.stat();if(opened.ino!==before.ino||opened.dev!==before.dev||opened.size!==before.size||opened.mtimeMs!==before.mtimeMs)throw Error('File changed before read');
        const bytes=await handle.readFile();const after=await handle.stat();const live=await this.safe(p);
        if(bytes.length!==before.size||after.size!==before.size||after.mtimeMs!==before.mtimeMs||live.ino!==before.ino||live.size!==before.size||live.mtimeMs!==before.mtimeMs)throw Error('File changed during read');
        return bytes;
      }finally{await handle.close();}}
    async batch({limit=500,milliseconds=1200,priority=[]}={}){
      if(this.busy)return this.busy;
      this.busy=this.runBatch({limit,milliseconds,priority});try{return await this.busy;}finally{this.busy=null;}
    }
    async runBatch({limit,milliseconds,priority}){
      if(this.cancelled)return this.status();
      if(!this.queue.length){this.queued.clear();this.cycle++;for(const r of this.roots)this.enqueue(r);}
      // Revisit completed priority directories while the broader cycle is pending.
      // Existing open cursors keep their position, so large directories progress.
      for(const p of priority.slice().reverse()){
        const k=this.key(p),at=this.queue.findIndex(row=>this.key(row.path)===k);
        if(at>=0){const row=this.queue.splice(at,1)[0];this.queue.unshift(row);}
        else{this.queued.delete(k);this.enqueue(p,true);}
      }
      let n=0;const started=this.now();
      while(this.queue.length&&!this.cancelled&&n<limit&&this.now()-started<milliseconds){
        const current=this.queue[0];
        try{
          if(!current.handle){await this.safe(current.path,true);current.handle=await this.fs.opendir(current.path);this.directories++;}
          const entry=await current.handle.read();n++;
          if(!entry){await current.handle.close();this.queue.shift();continue;}
          if(entry.isSymbolicLink())continue;
          const full=this.path.join(current.path,entry.name);
          if(entry.isDirectory()&&this.recursive!==false)this.enqueue(full);
          else if(entry.isFile()&&this.allowed(full)&&this.looksLike(entry.name)){
            const stat=await this.safe(full);if(!this.scanAll&&(stat.size<10||this.now()-stat.mtimeMs<4500))continue;
            this.files++;const prior=this.found.get(this.key(full));
            const item={path:full,name:entry.name,size:stat.size,mtime:stat.mtimeMs,ctime:Math.max(stat.ctimeMs,stat.birthtimeMs)};
            this.found.set(this.key(full),item);
            // Discovery re-visits metadata; receipt code deduplicates by SHA and protocol.
            if(!prior||prior.size!==item.size||prior.mtime!==item.mtime||prior.ctime!==item.ctime)await this.visit?.(item,this);
          }
        }catch(e){this.unreadable++;if(current.handle)try{await current.handle.close();}catch(_){}this.queue.shift();}
        if(n%30===0)await new Promise(resolve=>setTimeout(resolve,0));
      }
      return this.status();
    }
    status(){return {cycle:this.cycle,scannedDirs:this.directories,candidates:this.found.size,unreadableDirs:this.unreadable,pendingDirs:this.queue.length,state:this.cancelled?'cancelled':this.queue.length?'partial':this.unreadable?'completed-with-unreadable':'completed',roots:this.roots.slice()};}
    async stop(){this.cancelled=true;if(this.busy)await this.busy;for(const x of this.queue)if(x.handle)try{await x.handle.close();}catch(_){}this.queue=[];}
  }
// END ORIGINAL batch_discovery_Discovery
// BEGIN ORIGINAL batch_discovery_execFile
  function execFile(command,args,options){return new Promise((resolve,reject)=>require('node:child_process').execFile(command,args,{windowsHide:true,timeout:15000,maxBuffer:65536,...options},(err,stdout)=>err?reject(err):resolve(stdout)));}
// END ORIGINAL batch_discovery_execFile
// BEGIN ORIGINAL batch_discovery_isBaiduBatch
  function isBaiduBatch(name){return /^【批量下载】[^/\\]+\.zip$/i.test(name);}
// END ORIGINAL batch_discovery_isBaiduBatch
// BEGIN ORIGINAL batch_discovery_downloadRoots
  function downloadRoots(configured){
    const os=require('node:os'),path=require('node:path');
    return [...new Set([...['Downloads','BaiduNetdiskDownload'].map(name=>path.join(os.homedir(),name)),configured].filter(Boolean))];
  }
// END ORIGINAL batch_discovery_downloadRoots
// BEGIN ORIGINAL batch_discovery_localRoots
  async function localRoots(){
    if(process.platform!=='win32')return {roots:[],error:'当前桌面不是 Windows，保留系统选文件。'};
    const code="Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=2 OR DriveType=3' | Select-Object -ExpandProperty DeviceID";
    try{const output=await execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command',code]);const roots=output.split(/\r?\n/).map(x=>x.trim()).filter(x=>/^[A-Z]:$/i.test(x)).map(x=>x+'\\');if(!roots.length)throw Error('没有可枚举的本地磁盘');return {roots,error:''};}
    catch(e){return {roots:[],error:'无法枚举本地固定磁盘；可手动选择原件。'+String(e.message||e).slice(0,100)};}
  }
// END ORIGINAL batch_discovery_localRoots
function install(P){const Platform=OBS.Platform;
// BEGIN ORIGINAL batch_v5213GetDiscovery
    P.prototype.v5213GetDiscovery=async function(){
      if(this._v5213Discovery)return this._v5213Discovery;if(this._v5213InitPromise)return this._v5213InitPromise;
      this._v5213InitPromise=(async()=>{const path=require('node:path'),fs=require('node:fs').promises;const listed=await localRoots();
        this._v5213RootsError=listed.error;
        const base=this.app.vault.adapter.getBasePath?.()||this.app.vault.adapter.basePath;
        this._v5213Priorities=[this.data.windowsCloudDir,...downloadRoots(this.data.windowsDownloadDir),...(this.data.v5213DownloadLocations||[])].filter(Boolean);
        const service=new Discovery({fs,path,roots:listed.roots,exclude:base?[path.join(base,'VaultRelay-Transfer'),path.join(base,'.obsidian')]:[],looksLike:name=>isBaiduBatch(name)||this.mobileDownloadLooksLikeExchange(name)||/^VR-[^/\\]{1,145}\.zip$/i.test(name),visit:async item=>{
          if(this._v5213ReceiveDiscovery&&(!this._vrControlPanel?.active||this._v5213AllowActive))await this.v5213ReceiveDiscovered(item);
        }});this._v5213Discovery=service;return service;})();
      try{return await this._v5213InitPromise;}finally{this._v5213InitPromise=null;}
    };
// END ORIGINAL batch_v5213GetDiscovery
// BEGIN ORIGINAL batch_v615CollectDesktopDownloads
    P.prototype.v615CollectDesktopDownloads=async function({light=false,discoverOnly=false,scanAll=false}={}){
      if(!discoverOnly)this.assertGroup();
      const mode=JSON.stringify([this.data.groupId,light,discoverOnly,scanAll]);
      if(this._v615DesktopCollecting){
        if(mode===this._v615DesktopCollectingMode)return this._v615DesktopCollecting;
        await this._v615DesktopCollecting.catch(()=>{});
        return this.v615CollectDesktopDownloads({light,discoverOnly,scanAll});
      }
      const previous=this._v5213DiscoveryTask;
      const group=this.data.groupId;
      const collecting=Promise.resolve().then(async()=>{
        if(previous)await previous.catch(()=>{});
        const fs=require('node:fs').promises,path=require('node:path');
        const adapter=this.app.vault.adapter;
        const base=adapter.getBasePath?.()||adapter.basePath;
        const exclude=base?[path.join(base,'VaultRelay-Transfer'),path.join(base,'.obsidian')]:[];
        if(this.data.windowsCloudDir)exclude.push(this.data.windowsCloudDir);
        const roots=light?[]:(await this.v5213GetDiscovery()).roots;
         const priority=[...(light?[this.data.windowsDownloadDir]:downloadRoots(this.data.windowsDownloadDir)),
           ...(this.data.v5213DownloadLocations||[])].filter(dir=>typeof dir==='string'&&path.isAbsolute(dir));
         const discovery=new Discovery({fs,path,roots:[...new Set([...roots,...priority])],exclude,
          looksLike:name=>isBaiduBatch(name)||/\.zip$/i.test(name)&&this.mobileDownloadLooksLikeExchange(name)});
        discovery.recursive=!light;
        discovery.scanAll=scanAll;
         const active=()=>!this._v5213Stopped&&this.data.groupId===group;
         try{
          let status=await discovery.batch({priority});
          while(active()&&status.pendingDirs)status=await discovery.batch();
          if(discoverOnly)return {...status,files:[...discovery.found.values()].map(item=>({...item,source:'desktop',unavailable:!discovery.canReceive(item.path)}))};
          for(const item of discovery.found.values()){
            if(!active())break;
            if(discovery.canReceive(item.path))await this.v5213ReceiveDiscovered(item,{collect:true,discovery});
           }
           return status;
         }finally{await discovery.stop();}
      });
      this._v615DesktopCollectingMode=mode;
      this._v615DesktopCollecting=collecting;
      try{return await collecting;}finally{this._v615DesktopCollecting=null;this._v615DesktopCollectingMode=null;}
    };
// END ORIGINAL batch_v615CollectDesktopDownloads
}
return {install,Discovery,managedTransferPath,outgoingTransferPath,isBaiduBatch,downloadRoots,localRoots};})();
const VR5213=DiscoveryModule;
class SourceMethods {
// BEGIN ORIGINAL batch_normalizeMobileSourcePath
  normalizeMobileSourcePath(value,{scanOnly=false}={}){
    const raw=String(value||'').trim();
    if(!raw)return '';
    if(raw.length>4096 || /[\x00-\x1f\\?#]/.test(raw) ||
       /(?:^|\/)\.{1,2}(?:\/|$)/.test(raw) ||
       /%2e|%2f|%5c/i.test(raw))throw Error('目录路径含有非法字符或上级跳转');
    const url=raw.startsWith('/')?'file://'+raw:raw;
    if(!url.startsWith('file:///'))throw Error('只接受 Android 公共存储的绝对路径');
    let parsed;
    try{parsed=new URL(url);}catch(_){throw Error('下载目录路径格式无效');}
    if(parsed.hostname || parsed.search || parsed.hash ||
       !/^\/(?:storage\/(?:emulated\/[0-9]+|[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4})|sdcard)(?:\/|$)/.test(parsed.pathname) ||
       (!scanOnly&&/\/Android\/(?:data|obb)(?:\/|$)/i.test(parsed.pathname)))
      throw Error('只接受当前 Android 可读取的共享存储路径，不允许进入 Android/data/obb');
    return parsed.href.endsWith('/')?parsed.href:parsed.href+'/';
  }
// END ORIGINAL batch_normalizeMobileSourcePath
// BEGIN ORIGINAL batch_setMobileSourcePath
  async setMobileSourcePath(value){
      if(OBS.Platform.isDesktopApp)throw Error('此项仅供移动端使用');
      const path=this.normalizeMobileSourcePath(value);
      this.data.mobileSourcePath=path;
      this.data.mobileLastSource=null;
      await this.persistTransport();
      await this.log('本机下载源目录已更新',path||'已关闭自动扫描外部下载目录');
      return;
  }
// END ORIGINAL batch_setMobileSourcePath
// BEGIN ORIGINAL batch_mobileCapacitorFilesystem
  mobileCapacitorFilesystem(){
    const host=globalThis?.Capacitor ||
      (typeof window!=='undefined'?window.Capacitor:null);
    const fs=host?.Plugins?.Filesystem;
    return fs && typeof fs.readdir==='function' &&
      typeof fs.stat==='function' && typeof fs.readFile==='function'?fs:null;
  }
// END ORIGINAL batch_mobileCapacitorFilesystem
// BEGIN ORIGINAL batch_mobileCapPathOptions
  mobileCapPathOptions(directory,name=null,{scanOnly=false}={}){
    const uri=this.normalizeMobileSourcePath(directory,{scanOnly});
    const raw=decodeURIComponent(new URL(uri).pathname).replace(/\/$/,'');
    const encoded=name===null?'':encodeURIComponent(name);
    const unescaped=name===null?'':name;
    const base=uri.replace(/\/$/,'');
    const list=[
      {path:base+(name===null?'':'/'+encoded),directory:null},
      {path:raw+(name===null?'':'/'+encoded),directory:null},
      {path:base+(name===null?'':'/'+unescaped)},
      {path:raw+(name===null?'':'/'+unescaped)}
    ];
    return list;
  }
// END ORIGINAL batch_mobileCapPathOptions
// BEGIN ORIGINAL batch_mobileCapCall
  async mobileCapCall(fs,method,options){
    let timer;
    try{
      return await Promise.race([
        Promise.resolve().then(()=>fs[method](options)),
        new Promise((_,reject)=>{timer=setTimeout(()=>
          reject(Error('Android '+method+' 接口超时')),10000);})
      ]);
    }finally{if(timer)clearTimeout(timer);}
  }
// END ORIGINAL batch_mobileCapCall
// BEGIN ORIGINAL batch_mobileCapTry
  async mobileCapTry(fs,method,opts,validator){
    let last=null;
    for(const options of opts){
      try{
        const answer=await this.mobileCapCall(fs,method,options);
        if(!validator || validator(answer))return answer;
        last=Error('Android '+method+' 返回了无效数据');
      }catch(e){last=e;}
    }
    throw last||Error('Android '+method+' 无可用路径调用');
  }
// END ORIGINAL batch_mobileCapTry
// BEGIN ORIGINAL batch_mobileCapStat
  async mobileCapStat(fs,directory,name){
    const opts=this.mobileCapPathOptions(directory,name);
    const st=await this.mobileCapTry(fs,'stat',opts,x=>
      x&&Number.isSafeInteger(x.size)&&x.size>=0);
    const m=st.mtime??st.lastModified;
    const mtime=Number.isFinite(m)?m:
      typeof m==='string'&&Number.isFinite(Date.parse(m))?Date.parse(m):null;
    return {size:st.size,mtime};
  }
// END ORIGINAL batch_mobileCapStat
// BEGIN ORIGINAL batch_mobileCapRead
  async mobileCapRead(fs,directory,name,size){
    const max=Math.min(24*1024*1024,Bridge.__testing.MAX_BUNDLE_BYTES);
    if(!Number.isSafeInteger(size)||size<1||size>max)
      throw Error('Android 原生自动读取单文件上限为 24 MiB');
    const attempts=this.mobileCapPathOptions(directory,name);
    let last;
    for(const opts of attempts){
      try{
        const result=await this.mobileCapCall(fs,'readFile',opts);
        const data=result?.data;
        let bytes;
        if(data&&typeof data.arrayBuffer==='function'){
          if(data.size>max)throw Error('Android Blob 大小超出上限');
          bytes=new Uint8Array(await data.arrayBuffer());
        }else{
          if(typeof data!=='string')throw Error('Android 原生读取未返回 base64');
          const start=data.startsWith('data:')?data.indexOf(',')+1:0;
          if(start<0)throw Error('Android data URI 不完整');
          const base64=data.slice(start).replace(/\s/g,'');
          if(base64.length>Math.ceil(max*4/3)+8 ||
             !/^[A-Za-z0-9+/]*={0,2}$/.test(base64))
            throw Error('Android 原生文件返回无效或过大的 base64');
          if(typeof atob!=='function')throw Error('WebView 不提供 base64 解码接口');
          const decoded=atob(base64);
          if(decoded.length>max)throw Error('Android 文件解码后超过 24 MiB');
          bytes=new Uint8Array(decoded.length);
          for(let i=0;i<decoded.length;i++)bytes[i]=decoded.charCodeAt(i);
        }
        if(bytes.length!==size)
          throw Error('Android 下载文件在读取中大小变化，拒绝复制');
        return Bridge.__testing.buffer(bytes);
      }catch(e){last=e;}
    }
    throw last||Error('Capacitor Filesystem.readFile 失败');
  }
// END ORIGINAL batch_mobileCapRead
// BEGIN ORIGINAL batch_getMobileDownloadEntries
  async getMobileDownloadEntries(path,{full=false,scanOnly=false}={}){
    // Prefer Capacitor: it has been verified on Redmi K60 to list and read
    // the Baidu download directory with no system file picker.
    const fs=this.mobileCapacitorFilesystem();
    if(fs){
      const opts=this.mobileCapPathOptions(path,null,{scanOnly});
      let listing;
      try{
        listing=await this.mobileCapTry(fs,'readdir',opts,x=>
          x&&Array.isArray(x.files));
      }catch(capErr){
        if(typeof window==='undefined' ||
           typeof window.resolveLocalFileSystemURL!=='function')throw capErr;
        // Fall back to the existing Cordova entry layer if another Android
        // host has it. Nothing is opened by the user in this path.
        await this.log('Capacitor 下载目录不可用',
          String(capErr.message||capErr)+'；尝试已存在的 Cordova 接口');
      }
      if(listing){
        if(!full && listing.files.length>1600)throw Error('目录超过 1600 项，本轮扫描无法覆盖此目录，请手动选择文件');
        const output=[],started=Date.now();let unknownCount=0;
        // Bound native bridge metadata calls on older Capacitor releases
        // whose directory listing supplies only filenames, not file types.
        for(let offset=0;offset<listing.files.length;offset+=8){
          if(this._mobileScanCancelled)throw Error("用户已停止目录读取");
          if(!full && Date.now()-started>4500)
            throw Error('目录类型识别耗时过长，未完成覆盖；请缩小扫描范围或使用系统选文件');
          const chunk=await Promise.all(listing.files.slice(offset,offset+8).map(async x=>{
          const name=typeof x==='string'?x:x?.name;
          let type=typeof x==='string'?'unknown':String(x?.type||'unknown'),mtime=x?.mtime??null;
          if(typeof name!=='string'||name.length>255 ||
             !/^[^\/\\:\x00-\x1f]{1,255}$/.test(name) ||
             name==='.' || name==='..' || /[. ]$/.test(name) ||
             /%2f|%5c|%2e/i.test(name))return null;
          if(type==='unknown' && typeof fs.stat==='function'){
            unknownCount++;
            if(!full && unknownCount>240)
              throw Error('无类型目录项超过 240 个，本轮停止以避免手机卡顿');
            try{
              const st=await this.mobileCapTry(fs,'stat',
                this.mobileCapPathOptions(path,name,{scanOnly}),v=>v&&typeof v.type==='string');
              type=String(st.type||'unknown');mtime=st.mtime??st.lastModified??mtime;
            }catch(_){/* Treat an unresolved unknown as a file, not an assumed directory. */}
          }
          const directory=/directory/i.test(type);
          const unknownType=!/^(?:file|directory)$/i.test(type);
          return {
            name,isFile:!directory,isDirectory:directory,unknownType,mtime,
            file:(resolve,reject)=>{
              this.mobileCapStat(fs,path,name).then(stat=>{
                resolve({
                  name,size:stat.size,lastModified:stat.mtime,
                  arrayBuffer:()=>this.mobileCapRead(fs,path,name,stat.size)
                });
              }).catch(reject);
            }
          };
          }));
          output.push(...chunk.filter(Boolean));
          if(offset%64===0)await new Promise(resolve=>setTimeout(resolve,0));
        }
        return output;
      }
    }
    if(typeof window==='undefined' ||
       typeof window.resolveLocalFileSystemURL!=='function')
      throw Error('Obsidian 未提供 Capacitor Filesystem 或 Cordova 目录读取接口');
    const dir=await new Promise((resolve,reject)=>
      window.resolveLocalFileSystemURL(path,resolve,reject));
    if(!dir?.isDirectory || typeof dir.createReader!=='function')
      throw Error('设置的下载路径不是可读取的文件夹');
    const reader=dir.createReader(),rows=[];
    for(let page=0;full||page<20;page++){
      const chunk=await new Promise((resolve,reject)=>
        reader.readEntries(resolve,reject));
      if(this._mobileScanCancelled)throw Error("用户已停止目录读取");
      await new Promise(resolve=>setTimeout(resolve,0));
      if(!chunk?.length)return rows;
      rows.push(...chunk);
      if(!full && rows.length>1600)throw Error('目录超过 1600 项，本轮扫描无法覆盖此目录');
    }
    throw Error('下载目录条目过多，停止自动读取');
  }
// END ORIGINAL batch_getMobileDownloadEntries
// BEGIN ORIGINAL batch_readMobileDownloadEntry
  async readMobileDownloadEntry(entry){
    const first=await new Promise((resolve,reject)=>entry.file(resolve,reject));
    const getTime=f=>{
      const m=f?.lastModifiedDate instanceof Date?
        f.lastModifiedDate.getTime():f?.lastModified;
      return Number.isFinite(m)?m:null;
    };
    if(!first || !Number.isSafeInteger(first.size))
      throw Error('无法取得源文件大小');
    if(getTime(first)!==null && Date.now()-getTime(first)<4500)
      return {pending:true};
    // Re-stat after a short common stability interval in caller.
    return {file:first,size:first.size,mtime:getTime(first)};
  }
// END ORIGINAL batch_readMobileDownloadEntry
// BEGIN ORIGINAL batch_mobileDownloadLooksLikeExchange
  mobileDownloadLooksLikeExchange(name){
    return /^VR-[A-Z][a-z]{1,2}[0-9][A-Z][a-z]{1,2}[0-9]-\d{12}-[0-9]{2}[a-f0-9]{12}\.zip$/.test(name);
  }
// END ORIGINAL batch_mobileDownloadLooksLikeExchange
// BEGIN ORIGINAL batch_scanMobileDownloadSource
  async scanMobileDownloadSource({reason='manual',discoverOnly=false}={}){
    if(!OBS.Platform.isAndroidApp)
      return {state:'not-applicable',copied:0,direct:0,paths:[]};
    const foreground=['manual','review','full'].includes(reason);
    const light=reason==='manual-light';
    const inspectTransferDirs=reason==='manual-full'||reason==='full';
    const full=foreground||['console','return','manual-results','manual-full'].includes(reason);
    const manualScan=light||reason==='manual-full';
    const group=this.data.groupId;
    const scope=full?'all-accessible':'priority';
    const mode=[group,discoverOnly,manualScan?reason:scope];
    const active=()=>group===this.data.groupId;
    if(this._mobileSourcePromise){
      const needsNewScan=manualScan||discoverOnly
        ?mode.some((value,index)=>value!==this._mobileSourceMode?.[index])
        :this._mobileSourceMode?.[0]!==group||this._mobileSourceMode?.[1]||full&&this._v5216ScanProgress?.scope!=='all-accessible';
      if(foreground)this.showMobileScanProgress?.({waitingForFull:needsNewScan});
      const existing=await this._mobileSourcePromise.catch(error=>{
        if(!needsNewScan)throw error;
        return null;
      });
      if(!needsNewScan)return existing;
      const result=await this.scanMobileDownloadSource({reason,discoverOnly});
      if(manualScan||discoverOnly)return result;
      return {...result,paths:[...new Set([...(existing?.paths||[]),...(result.paths||[])])],
        acceptedZips:[...(existing?.acceptedZips||[]),...(result.acceptedZips||[])]};
    }
    const session=this._v603Download;
    const scanId=String(Date.now())+'-'+String(this._v5218ScanSerial=(this._v5218ScanSerial||0)+1);
    const task=async()=>{
      const result={scanId,files:[],unreadablePaths:[],excludedDirs:0,state:'ok',scope:full?'all-accessible':'priority',
        copied:0,direct:0,skipped:0,errors:0,pending:0,paths:[],acceptedZips:[],detail:'',
        scannedDirs:0,unreadableDirs:0,pendingDirs:0,candidateFiles:0};
      const hasApi=!!this.mobileCapacitorFilesystem() ||
        typeof window!=='undefined' && typeof window.resolveLocalFileSystemURL==='function';
      if(!hasApi){result.state='no-native-api';result.detail='宿主未提供目录读取接口';return result;}
      const seen=new Set(),queue=[];let rankDirty=true;
      const add=(path,depth=0)=>{
        try{
          const normalized=this.normalizeMobileSourcePath(path,{scanOnly:manualScan&&full});
          if(!normalized||seen.has(normalized))return;
          const localPath=decodeURIComponent(new URL(normalized).pathname);
          const managed=VR5213.managedTransferPath(localPath);
          if(VR5213.outgoingTransferPath(localPath)){result.excludedDirs++;return;}
          if(managed&&!inspectTransferDirs){result.excludedDirs++;return;}
          const protectedPath=/(?:^|\/)(?:\.obsidian|lost\+found)(?:\/|$)|\/Android\/(?:data|obb)(?:\/|$)/i.test(localPath);
          seen.add(normalized);queue.push({path:normalized,depth,managed:managed||(manualScan&&full&&protectedPath)});rankDirty=true;
        }catch(_){}
      };
      // Priority order is intentional: previous successful folders first,
      // configured folders next, then broad shared-storage roots.
      const carry=!full&&!light?(this.data.v5217PendingDirs||[]):[];
      // Learned directories run first. Background continuation still gets
      // at least twelve of its sixteen directory slots to avoid starvation.
      const ranked=this.v5218RankedDirs({allGroups:manualScan});
      for(const dir of (manualScan?ranked:ranked.slice(0,full?500:4)))add(dir);
      for(const dir of carry.slice(0,500))add(dir.path,dir.depth);
      if(!light&&(!carry.length||full)||manualScan)for(const dir of (this.data.mobileRecentDirs||[]))add(dir);
      if(!carry.length||full)add(this.data.mobileSourcePath||(light?'':'/storage/emulated/0/Download/BaiduNetdisk/'));
      if(!carry.length||full)for(const dir of (full||manualScan?(this.data.mobileExtraSources||[]):(this.data.mobileExtraSources||[]).slice(0,20)))add(dir);
      if(full)for(const dir of (this.data.mobilePendingScanDirs||[])){
        if(typeof dir==='string')add(dir);
        else if(dir && typeof dir==='object')add(dir.path,Math.max(0,Number(dir.depth)||0));
      }
      if(!carry.length||full)for(const dir of ['/storage/emulated/0/Download/DLManager/','/storage/emulated/0/Download/BaiduNetdisk/',
        '/storage/emulated/0/Download/','/storage/emulated/0/Documents/'])add(dir);
      if(full){
        // Some Android hosts grant access to the entire public shared volume;
        // others permit only Download or the user-selected file. Both outcomes
        // are shown. Never claim that a denied root was scanned.
        add('/storage/emulated/0/');
      }
      if(!queue.length){result.state='not-configured';return result;}
      const candidates=[],dirCap=full||light?Infinity:16,entryCap=full||light?Infinity:1000;
      const started=Date.now(),maxMs=full||light?Infinity:2800,seenItems=new Set();
      let listed=0;
      const progress=()=>this.reportMobileScanProgress?.({...result,running:true,phase:this._v5218ScanPhase,searchStopped:!!this._mobileScanStopDiscovery,cancelRequested:!!this._mobileScanStopDiscovery});
      progress();
      // Iterate native directories in small chunks. On Android scoped storage
      // inaccessible roots/subdirectories are reported, never bypassed.
      while(queue.length && result.scannedDirs<dirCap && listed<entryCap &&
            Date.now()-started<maxMs && !this._mobileScanCancelled&&active()){
        result.pendingDirs=queue.length;progress();
        if(full&&!manualScan&&rankDirty){this.v5218RankQueue(queue);rankDirty=false;}
        const current=queue.shift();
        let entries;
        try{entries=await this.getMobileDownloadEntries(current.path,{full:full||manualScan,scanOnly:manualScan&&full});}
        catch(err){
          if(this._mobileScanCancelled){queue.unshift(current);break;}
          result.unreadableDirs++;result.unreadablePaths.push(current.path);
          if(result.unreadableDirs<=4)result.detail+=
            (result.detail?'；':'')+current.path+': '+String(err.message||err).slice(0,85);
          continue;
        }
        result.scannedDirs++;
        listed+=entries.length;
        // A host that omits native entry types may hide subdirectories.
        // Mark coverage partial even if matching filenames were processed.
        if(entries.some(e=>e?.unknownType)){
          result.unreadableDirs++;
          result.unreadablePaths.push(current.path);
          result.detail+=(result.detail?'；':'')+current.path+
            '：系统未报告部分目录项的类型，子目录覆盖不完整';
        }
        for(const entry of entries){
          if(!entry?.name)continue;
          if(entry.isDirectory && !light && (full || current.depth<1)){
            // Do not inspect hidden OS/application-specific subtrees, or the
            // app's private Android/data/obb directories.
            if(!manualScan&&(/^(?:\.obsidian|\.|lost\+found)$/i.test(entry.name)||
               (!inspectTransferDirs&&/^VaultRelay-Transfer$/i.test(entry.name))||
               (/\/Android\/$/i.test(current.path)&&/^(?:data|obb)$/i.test(entry.name)))){
              result.excludedDirs++;continue;
            }
            add(current.path+encodeURIComponent(entry.name)+'/',current.depth+1);
          }else if(entry.isFile && (this.mobileDownloadLooksLikeExchange(entry.name)||VR5213.isBaiduBatch(entry.name))){
            const key=current.path+encodeURIComponent(entry.name);
            if(seenItems.has(key))continue;
            seenItems.add(key);
            const finding={name:entry.name,path:key,mtime:entry.mtime??entry.lastModified??null,status:'已发现，等待检查'};
            result.files.push(finding);
            // Scan managed storage for visibility. Dbox and inbox retain their
            // dedicated intake, and stored history never becomes a download.
            if(current.managed){
              finding.status='传输目录中的文件，由原有流程管理';
              finding.unavailable=true;
              continue;
            }
            candidates.push({entry,key,dir:current.path,finding});
            result.candidateFiles=candidates.length;
          }
        }
        if(result.scannedDirs%8===0)await new Promise(resolve=>setTimeout(resolve,0));
      }
      result.pendingDirs=queue.length;
      if(discoverOnly||!active()){
        result.candidateFiles=result.files.length;
        result.cancelled=!!this._mobileScanCancelled||!active();
        if(result.unreadableDirs||result.pendingDirs)result.state='partial';
        this._mobileScanCancelled=false;
        return result;
      }
      const ledger=this.data.mobileSourceLedger ||= {};
      this._v5218ScanPhase='checking';
      result.searchStopped=!!this._mobileScanStopDiscovery;
      this._mobileScanCancelled=false;
      result.candidateFiles=candidates.length;progress();
      result.pendingDirs=queue.length;
      if(!full&&!light)this.data.v5217PendingDirs=queue.slice(0,500).map(x=>({path:x.path,depth:x.depth}));
      if(full){
        this.data.mobilePendingScanDirs=queue.slice(0,500).map(x=>({path:x.path,depth:x.depth}));
      }
      if(result.pendingDirs||result.unreadableDirs||this._mobileScanCancelled)
        result.state=result.scannedDirs?'partial':result.unreadableDirs?'access-denied':'partial';
      const jobs=[];let bytesBudget=0;
      const publicDownloadZip=(name,sourcePath)=>/\.zip$/i.test(name)&&
        ['Download','Documents'].some(dir=>sourcePath.startsWith('file:///storage/emulated/0/'+dir+'/'));
      const retryDownloadMove=(past,name,sourcePath)=>publicDownloadZip(name,sourcePath)&&
        (past?.status==='outgoing'||past?.status==='own-history'||
         past?.status==='batch-received'&&(!past.batchCleanupChecked||past.sourceRemoved)||
         (full&&['copied','received','direct'].includes(past?.status)));
      // No file contents read just for discovery. Only candidate ZIP/ACKs that
      // are new/changed by size+mtime are opened, and still require CRC/SHA.
      for(const row of candidates){
        if(this._mobileScanCancelled||!active()){result.state='partial';break;}
        try{
          const meta=await this.readMobileDownloadEntry(row.entry);row.finding.mtime=meta.mtime??null;
          if(meta.pending){row.finding.status='下载尚未稳定，保留待下次检查';result.pending++;continue;}
          const max=/\.zip$/i.test(row.entry.name)?
            Math.min(24*1024*1024,Bridge.__testing.MAX_BUNDLE_BYTES):1024*1024;
          if(meta.size<10||meta.size>max){row.finding.status='文件大小不符合安全限制，保留原件';result.errors++;continue;}
          const past=ledger[row.key];
          if(past && !retryDownloadMove(past,row.entry.name,row.key) && !this.v614IsSessionDownload(session,row.entry.name,past,meta,row.key) && !['copied','direct','received'].includes(past.status) && past.size===meta.size && past.mtime!==null &&
             meta.mtime!==null && past.mtime===meta.mtime &&
             await this.mobileSourceMaySkip(past,row.entry.name)){
            if(['copied','direct','received'].includes(past.status))this.v5218RankHit(row.dir,past.sha256);
            row.finding.status=past.detail||'已处理，跳过';row.finding.sha256=past.sha256;result.skipped++;continue;
          }
          jobs.push({...row,meta});
        }catch(err){row.finding.status='读取失败：'+String(err.message||err).slice(0,160);result.errors++;}
        progress();
      }
      jobs.sort((a,b)=>(b.meta.mtime||0)-(a.meta.mtime||0));
      const ready=[];
      for(const job of jobs){
        if(!full && !light && (ready.length>=8||bytesBudget+job.meta.size>100*1024*1024)){
          job.finding.status='后台本轮限额，留待续查';result.pending++;continue;
        }
        ready.push(job);bytesBudget+=job.meta.size;
      }
      if(ready.length)await new Promise(resolve=>setTimeout(resolve,1100));
      for(const {entry,meta,key,dir,finding} of ready){
        if(this._mobileScanCancelled||!active()){result.state='partial';break;}
        let hashed='';
        try{
          const second=await this.readMobileDownloadEntry(entry);
          if(second.pending || second.size!==meta.size ||
             (second.mtime!==null && meta.mtime!==null && second.mtime!==meta.mtime)){
            finding.status='文件仍在变化，保留待下次检查';result.pending++;continue;
          }
          const bytes=await this.readMobileSourceBlob(second.file);
          const last=await this.readMobileDownloadEntry(entry);
          if(last.pending || last.size!==meta.size || bytes.length!==meta.size ||
             (last.mtime!==null && meta.mtime!==null && last.mtime!==meta.mtime)){
            finding.status='读取时文件发生变化，保留原件';result.pending++;continue;
          }
          const sha=await Bridge.__testing.sha256(bytes);hashed=sha;finding.sha256=sha;
          const past=ledger[key];
          const downloaded=this.v614IsSessionDownload(session,entry.name,past,meta,key);
          const moveOwnSource=publicDownloadZip(entry.name,key);
          if(past?.sha256===sha&&!full&&!downloaded&&past.ownReceipt?.sources?.some(source=>
             source.state==='retained'&&Date.now()-past.at<60000)&&
             await this.app.vault.adapter.exists(past.ownReceipt.path)){
            finding.status='已归集 inbox，下载源仍在：'+(past.ownReceipt.sources[0].error||'等待重试');
            finding.target=past.ownReceipt.path;result.skipped++;continue;
          }
          if(past?.sha256===sha&&!downloaded&&!retryDownloadMove(past,entry.name,key)&&
             !(light&&publicDownloadZip(entry.name,key)&&['copied','received','direct'].includes(past.status))&&await this.mobileSourceMaySkip(past,entry.name)){
            if(['copied','direct','received'].includes(past.status))this.v5218RankHit(dir,sha);
            finding.status='相同内容已处理，跳过';result.skipped++;continue;
          }
          if(past?.sha256 && past.sha256!==sha &&
             ['copied','direct','received','own-history'].includes(past.status))
            throw Error('下载源同名文件的 SHA 已改变，拒绝覆盖旧接收记录');
          const chosen=this.mobileFileFromBytes(entry.name,bytes);
          if(VR5213.isBaiduBatch(chosen.name)){
            if(moveOwnSource)chosen._vr5217Source={kind:'android',path:key};
            const fresh=!!past&&(past.sourceRemoved||downloaded||past.size!==meta.size||past.mtime!==meta.mtime);
            const batch=await this.vrReceiveExternalBatch(chosen,bytes,{fresh});
            if(!batch)throw Error('批量 ZIP 内未找到增量包');
            result.acceptedZips.push(...batch.receipts.map(receipt=>({...receipt,mtime:meta.mtime,batch:true})));
            finding.batchMembers=batch.receipts.map(({path,sha})=>({path,sha}));
            result.copied+=batch.receipts.length;
            result.errors+=batch.errors;
            ledger[key]={sha256:sha,status:batch.errors?'batch-partial':'batch-received',batchCleanupChecked:true,sourceRemoved:batch.removed,
              size:meta.size,mtime:meta.mtime,at:Date.now()};
            finding.status='已核对内层增量 ZIP '+batch.receipts.length+' 个，失败 '+batch.errors+' 个，'+
              (batch.removed?'已删除外层 ZIP':'外层 ZIP 保留');
            if(downloaded){
              for(const receipt of batch.receipts)await this.v614QueueSessionReview(session,receipt.path,receipt.sha);
            }
            continue;
          }
          const check=await this.validateMobileInput(chosen,bytes,{stageFirst:true});
          if(check.status==='outgoing'&&/\.zip$/i.test(chosen.name)&&(moveOwnSource||downloaded||full)){
            const staged=await this.v611StageOwnHistory(chosen,bytes);
            const receipt={name:chosen.name,path:staged.path,sha256:sha,sources:[]};
            const entryRecord=ledger[key]={sha256:sha,status:'own-history',size:meta.size,
              mtime:meta.mtime,at:Date.now(),sourcePath:key};
            if(moveOwnSource){
              entryRecord.ownReceipt=receipt;
              await VR5217.installHelpers.moveSource(this,receipt,{kind:'android',path:key});
            }
            const origin=receipt.sources[0];
            finding.status=origin?.state==='removed'?'本机历史 ZIP 已移至 inbox':
              origin?.state==='retained'?'已归集 inbox，下载源仍在：'+origin.error:'本机历史 ZIP 已保存到 inbox';
            finding.target=staged.path;
            result.paths.push(staged.path);result.copied++;
            if(downloaded)await this.v614QueueSessionReview(session,staged.path,sha);
            continue;
          }
          if(check.status!=='incoming'){
            ledger[key]={sha256:sha,status:check.status,size:meta.size,
              mtime:meta.mtime,at:Date.now()};finding.status='非本机待接收文件，跳过';result.skipped++;continue;
          }
          if(moveOwnSource||!(/\.zip$/i.test(chosen.name)))chosen._vr5217Source={kind:'android',path:key};
          this.v5218RankHit(dir,sha);
          const stored=await this.copyMobileInputToTemporary(chosen,bytes,sha);
          finding.status='已归集 inbox，等待接收与审核';finding.target=stored.path;
          if(/\.zip$/i.test(chosen.name)){
            this.v614RememberInbox(stored.path,sha);
            if(downloaded)await this.v614QueueSessionReview(session,stored.path,sha);
          }
          result.paths.push(stored.path);if(stored.created)result.copied++;else result.verified=(result.verified||0)+1;progress();
          ledger[key]={sha256:sha,status:'copied',size:meta.size,
            mtime:meta.mtime,at:Date.now()};
          this.data.mobileRecentDirs=[dir,...(this.data.mobileRecentDirs||[]).filter(x=>x!==dir)].slice(0,24);
          if(stored.created)await this.log('Android 多目录安全转入',dir+entry.name+
            ' → '+stored.path+'；已回读校验 SHA，下载源移动结果请查看文件列表');
        }catch(err){
          finding.status='处理失败：'+String(err.message||err).slice(0,160);result.errors++;
          if(hashed)ledger[key]={sha256:hashed,status:'rejected',detail:finding.status,size:meta.size,
            mtime:meta.mtime,at:Date.now()};
          await this.log('Android 多目录文件拒绝',dir+entry.name+': '+
            String(err.message||err).slice(0,160)+'；正式笔记未改动');
        }
      }
      // A skipped or still-downloading candidate also means the pass has
      // NOT completed fully, even if every directory was listed.
      if(result.pending||result.errors)result.state='partial';
      if(Object.keys(ledger).length>3000){
        // Never discard an existing signature merely because its source
        // directory was not reached on a partial scan. Bound with oldest
        // entries first; keep the latest 3000 for stale file protection.
        const ordered=Object.entries(ledger).sort((a,b)=>(a[1]?.at||0)-(b[1]?.at||0));
        for(const [key] of ordered.slice(0,ordered.length-3000))delete ledger[key];
      }
      result.cancelled=!!this._mobileScanCancelled||!active();
      result.searchStopped=!!this._mobileScanStopDiscovery;
      for(const f of result.files)if(f.status==='已发现，等待检查')f.status=result.cancelled?'已停止，未处理':'未处理';
      this.data.mobileLastSource={at:Date.now(),state:result.state,
        scope:result.scope,scannedDirs:result.scannedDirs,
        unreadableDirs:result.unreadableDirs,pendingDirs:result.pendingDirs,
        candidateFiles:result.candidateFiles,detail:result.detail,
        copied:result.copied,skipped:result.skipped,errors:result.errors,
        pending:result.pending};
      await this.persistTransport();
      return result;
    };
    this._mobileScanCancelled=false;
    this._mobileScanStopDiscovery=false;this._v5218ScanPhase='discovering';
    this._v5216ScanProgress={scanId,files:[],running:true,phase:'discovering',
      scope:full?'all-accessible':'priority',scannedDirs:0,pendingDirs:0,candidateFiles:0,copied:0};
    const operation=Promise.resolve().then(task);
    this._mobileSourceMode=mode;
    this._mobileSourcePromise=operation;
    if(foreground||(full&&this._v5216ScanModal?.value.waitingForFull))this.showMobileScanProgress?.();
    let finalResult;
    try{finalResult=await operation;return finalResult;}
    catch(error){finalResult={...this._v5216ScanProgress,state:'failed'};throw error;}
    finally{
      this._mobileSourcePromise=null;
      this._mobileSourceMode=null;
      this.reportMobileScanProgress?.({...finalResult,scanId,running:false,cancelled:!!finalResult?.cancelled});
    }
  }
// END ORIGINAL batch_scanMobileDownloadSource
// BEGIN ORIGINAL batch_scanIosVaultDownloads
  async scanIosVaultDownloads({light=false,discoverOnly=false,scanAll=false}={}){
    const group=this.data.groupId,device=this.engine?.state?.deviceId||this.data.deviceId;
    const mode=JSON.stringify([group,device,light,discoverOnly,scanAll]);
    if(this._vrIosVaultScan){
      if(this._vrIosVaultScanMode===mode)return this._vrIosVaultScan;
      await this._vrIosVaultScan.catch(()=>{});
      return this.scanIosVaultDownloads({light,discoverOnly,scanAll});
    }
    const run=async()=>{
      const adapter=this.app.vault.adapter;
      const result={state:'ok',files:[],scannedDirs:0,unreadableDirs:0,pendingDirs:0,copied:0,errors:0,paths:[],acceptedZips:[]};
      const ledger=discoverOnly?null:(this.data.mobileSourceLedger ||= {});
      const dirKey=JSON.stringify([group,device]);
      const book=discoverOnly?(this.data.vr713VaultDownloadDirs||{}):(this.data.vr713VaultDownloadDirs||={});
      const dirs=new Set();
      if(light)for(const [key,paths] of Object.entries(book)){
        try{if(JSON.parse(key)?.[1]===device&&Array.isArray(paths))for(const path of paths)if(!VR5213.outgoingTransferPath(path))dirs.add(path);}catch(_){}
      }
      const queue=light?[...dirs]:[''];
      const active=()=>group===this.data.groupId&&device===(this.engine?.state?.deviceId||this.data.deviceId);
      for(let index=0;index<queue.length&&active();index++){
        if(index%8===0)await new Promise(resolve=>setTimeout(resolve,0));
        const dir=queue[index],prefix=dir?dir+'/':'';
        let listing;
        try{listing=await adapter.list(dir);}catch(_){result.unreadableDirs++;continue;}
        result.scannedDirs++;
        const children=(paths)=> (paths||[]).map(path=>path.replace(/^\//,'')).filter(path=>
          path.startsWith(prefix)&&/^[^/\\:\x00-\x1f]+$/.test(path.slice(prefix.length))&&(scanAll||!path.slice(prefix.length).startsWith('.')));
        if(!light)for(const path of children(listing.folders)){
          if(path===prefix+'.'||path===prefix+'..'||VR5213.outgoingTransferPath(path))continue;
          if(scanAll||!VR5213.managedTransferPath(path))queue.push(path);
        }
        for(const path of children(listing.files)){
          if(!active())break;
          const name=path.slice(prefix.length),batch=VR5213.isBaiduBatch(name);
          if(!batch&&(!/\.zip$/i.test(name)||!this.mobileDownloadLooksLikeExchange(name)))continue;
          const protectedPath=VR5213.managedTransferPath(path)||path.split('/').some(part=>part.startsWith('.'));
          if(discoverOnly||protectedPath){
            result.files.push({path,name,source:'vault',unavailable:protectedPath,status:protectedPath?'由原有流程管理':'已发现，等待检查'});
            continue;
          }
          try{
            const stat=await adapter.stat(path);
            if(!stat||stat.type!=='file'||stat.size<22)continue;
            const key='ios-vault:'+path,signature=JSON.stringify([stat.size,stat.mtime,stat.ctime]);
            if(ledger[key]?.signature===signature&&ledger[key].status==='received')continue;
            if(stat.size>Bridge.__testing.MAX_BUNDLE_BYTES)throw Error('ZIP 超过接收大小上限');
            const bytes=new Uint8Array(await adapter.readBinary(path)),after=await adapter.stat(path);
            if(!after||after.size!==stat.size||after.mtime!==stat.mtime||bytes.length!==stat.size){result.pending=(result.pending||0)+1;continue;}
            if(!active())break;
            const file=this.mobileFileFromBytes(name,bytes);
            const previousAccepted=result.acceptedZips.length;
            if(batch){
              const received=await this.vrReceiveExternalBatch(file,bytes);
              if(!received)throw Error('批量 ZIP 内未找到增量包');
              result.acceptedZips.push(...received.receipts);
              result.errors+=received.errors;
              if(received.errors)continue;
            }else{
              const {report,sender}=await this.v601ValidateReceivedPackage(this.v5218BaseName(name),bytes);
              if(sender!==device){
                const receipt=await this.v614ReceiveZip(file,bytes,report);
                result.acceptedZips.push({path:receipt.path,sha:report.hash});
              }
            }
            if(!light&&result.acceptedZips.length>previousAccepted)book[dirKey]=[...new Set([dir,...(book[dirKey]||[])])].slice(0,24);
            ledger[key]={signature,status:'received',at:Date.now()};
          }catch(error){
            result.errors++;
            await this.log('iOS 知识库 ZIP 未接收',name+'：'+String(error.message||error));
          }
        }
      }
      result.copied=result.acceptedZips.length;
      if(result.errors||result.unreadableDirs||result.pending)result.state='partial';
      if(result.copied)await this.persistTransport();
      return result;
    };
    this._vrIosVaultScanMode=mode;
    this._vrIosVaultScan=run();
    try{return await this._vrIosVaultScan;}finally{this._vrIosVaultScan=null;this._vrIosVaultScanMode=null;}
  }
// END ORIGINAL batch_scanIosVaultDownloads
// BEGIN ORIGINAL batch_createGroup
  async createGroup(cloudParent=''){
    if(this.engine?.state || this.data.groupId)throw Error('已经绑定群组；不能覆盖现有群组与版本历史');
    this.data.cloudParentHint=String(cloudParent||'').trim().slice(0,500);
    this.data.groupId='vg-'+Bridge.__testing.randomHex(32);
    this.data.vr713GroupOwner=this.data.deviceId;
    await this.persistTransport();
    await this.activateNativeEngine();
    await this.log('新群组已创建','GroupID '+this.data.groupId+
      '。云端文件夹可任意命名（例如 test1）；GroupID 只用来标识逻辑空间');
    return this.data.groupId;
  }
// END ORIGINAL batch_createGroup
// BEGIN ORIGINAL batch_joinGroup
  async joinGroup(groupId){
    if(this.engine?.state || this.data.groupId)throw Error('已经绑定群组；不能覆盖现有群组与版本历史');
    const id=String(groupId||'').trim();
    if(!/^vg-[a-z0-9]{16,40}$/.test(id))throw Error('请输入完整有效的 GroupID');
    this.data.groupId=id;
    delete this.data.vr713GroupOwner;
    await this.persistTransport();
    await this.activateNativeEngine();
    await this.log('已加入群组','本机 Device ID 保持不变；GroupID '+id);
    return id;
  }
// END ORIGINAL batch_joinGroup
// BEGIN ORIGINAL batch_updateSetting
  async updateSetting(key,value){
    if(key==='mobileSourcePath')return this.setMobileSourcePath(value);
    if(key==='mobileExtraSources'){
      if(OBS.Platform.isDesktopApp)throw Error('此设置仅供移动设备使用');
      const dirs=String(value||'').split(/[\n;,]+/).map(x=>x.trim()).filter(Boolean);
      if(dirs.length>20)throw Error('最多补充 20 个扫描目录');
      const normalized=[...new Set(dirs.map(x=>this.normalizeMobileSourcePath(x)))];
      this.data.mobileExtraSources=normalized;
      await this.persistTransport();
      await this.log('补充扫描目录已保存',normalized.length+' 个优先路径；系统可访问范围仍会遍历');
      return;
    }
    const val=String(value||'').trim();
    if(key==='groupId'){
      throw Error('请使用创建群组或加入群组入口设置 GroupID，避免意外更换身份');
    }else if(key==='groupShortName'||key==='deviceShortName'){
      if(!/^[A-Za-z]{2,3}[0-9]$/.test(val))
        throw Error('简称必须为 2–3 位英文字母加末尾 1 位数字，例如 Tes1 / Win1');
      this.data[key]=Bridge.__testing.shortName(val);
    }else if(key==='displayName'){
      if(val.length>80)throw Error('设备名称不超过80字符');
      this.data.displayName=val;if(this.engine?.state)this.engine.state.displayName=val;
    }else if(key==='groupName'){
      if(val.length>80)throw Error('群组名称不超过80字符');
      this.data.groupName=val;if(this.engine?.state)this.engine.state.groupName=val;
    }else if(key==='windowsCloudDir'){
      // This is a transport location, not an alias of GroupID.
      // Space identity is verified via VaultRelay-Space.json.
      if(!val)throw Error('请指定已经由百度网盘同步的完整本地文件夹路径');
      await this.bindWindowsSpace(val);
      return;
    }else if(key==='windowsDownloadDir'){
      if(!OBS.Platform.isDesktopApp)throw Error('此路径仅供 Windows 使用');
      const path=require('node:path'),fs=require('node:fs').promises;
      let directory='';
      if(val){
        if(!path.isAbsolute(val)||/[\x00-\x1f]/.test(val))throw Error('请填写下载文件夹的完整路径');
        directory=await fs.realpath(val);
        if(directory===path.parse(directory).root||!(await fs.stat(directory)).isDirectory())throw Error('请选择具体的下载文件夹');
        const adapter=this.app.vault.adapter;
        const base=adapter.getBasePath?.()||adapter.basePath;
        const within=(a,b)=>a.toLowerCase()===b.toLowerCase()||a.toLowerCase().startsWith(b.toLowerCase()+path.sep);
        const cloud=this.data.windowsCloudDir&&path.resolve(this.data.windowsCloudDir);
        if(cloud&&(within(directory,cloud)||within(cloud,directory)))throw Error('请选用百度同步目录以外的文件夹');
        if(base&&['VaultRelay-Transfer','.obsidian'].some(name=>within(directory,path.resolve(base,name))))throw Error('Dbox 已自动扫描，此处只填传输区以外的下载目录');
      }
      const previous=this.data.windowsDownloadDir;
      this.data.windowsDownloadDir=directory;
      try{await this.persistTransport();}catch(error){this.data.windowsDownloadDir=previous;throw error;}
      this._v5213Priorities=[this.data.windowsCloudDir,...VR5213.downloadRoots(directory),...(this.data.v5213DownloadLocations||[])].filter(Boolean);
      return;
    }else if(key==='shareUrl'){
      if(!val){
        this.data.shareUrl='';
        await this.persistTransport();
        return;
      }
      await this.saveGroupShare(val,this.data.shareCode||'');
      return;
    }else if(key==='shareCode'){
      if(val&&!/^[A-Za-z0-9]{4}$/.test(val))
        throw Error('提取码应是 4 位字母或数字');
      this.data.shareCode=val;
    }else throw Error('此设置不可修改');
    await this.persistTransport();
  }
// END ORIGINAL batch_updateSetting
}
// BEGIN ORIGINAL batch_VR5218ScanRank
const VR5218ScanRank=(()=>{
  const score=r=>Number.isSafeInteger(r?.count)&&r.count>0?r.count:0;
  function install(P){
    const book=p=>{
      const groups=p.data.v5218DirectoryRank ||= {};
      return groups[p.data.groupId||'ungrouped'] ||= {};
    };
    P.prototype.v5218RankedDirs=function({allGroups=false}={}){
      const groups=allGroups?Object.values(this.data.v5218DirectoryRank||{}):[book(this)];
      const rows=groups.flatMap(entries=>Object.entries(entries||{})).filter(([,r])=>score(r)>0);
      rows.sort((a,b)=>score(b[1])-score(a[1])||(b[1].lastHit||0)-(a[1].lastHit||0));
      return [...new Set(rows.map(([path])=>path))];
    };
    P.prototype.v5218RankHit=function(path,sha){
      if(!/^[a-f0-9]{64}$/i.test(sha))return;
      path=this.normalizeMobileSourcePath(path);
      const rows=book(this),row=rows[path] ||= {count:0,hashes:[],lastHit:0};
      if(!row.hashes.includes(sha)){
        row.count=score(row)+1;row.hashes.push(sha);
        // Keep exact identities so older duplicate downloads cannot inflate
        // the historical count. No note content or filename is stored here.
        row.lastHit=Date.now();
      }
      const keys=Object.keys(rows);
      if(keys.length>500)for(const key of keys.sort((a,b)=>(rows[a].lastHit||0)-(rows[b].lastHit||0)).slice(0,keys.length-500))delete rows[key];
    };
    P.prototype.v5218RankQueue=function(queue){
      const rows=book(this);
      queue.sort((a,b)=>score(rows[b.path])-score(rows[a.path])||(rows[b.path]?.lastHit||0)-(rows[a.path]?.lastHit||0));
    };
  }
  return {install};
})();
// END ORIGINAL batch_VR5218ScanRank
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
const VR71Settings=(()=>{
// BEGIN ORIGINAL batch_deviceManagement
  const api=VR70Privacy,clone=x=>JSON.parse(JSON.stringify(x)),scope=p=>api.key(p);
  const node=(p,t,text,cls)=>p.createEl(t,{text,cls});
  function action(parent,label,run,status){const b=node(parent,'button',label);b.addEventListener('click',async()=>{if(b.disabled)return;b.disabled=true;try{await run();}catch(e){if(status)status.textContent='保存失败：'+String(e.message||e);else new OBS.Notice(String(e.message||e),7000);}finally{b.disabled=false;}});return b;}
  const {registry,changeDevices,advertisedName}=VRSharedInfo;
  const trusted=(p,id)=>!!VR70Sealed.state(p).peers[id];
  const nameOf=row=>row.name||'设备 '+row.id.slice(-6);
  function devices(p,parent,onChange){
    if(!p.engine?.state)return;
    const identity=scope(p),box=node(parent,'details',undefined,'vru-settings vr71-devices');
    node(box,'summary','设备管理');
    const status=node(box,'p','', 'vru-meta');status.setAttribute('aria-live','polite');
    const rows=node(box,'div'),shown=[];
    box._vr71ReloadDevices=()=>{if(identity===scope(p))paint(true);};
    function run(work,repaint=true){
      const job=Promise.resolve().then(async()=>{
        if(identity!==scope(p))throw Error('群组或设备已变化，请重新打开');
        status.textContent='保存中…';await work();status.textContent='已保存';
        if(repaint)paint();onChange?.();
      });
      p._v71DeviceSaveTask=job;
      return job;
    }
    function input(line,label,value,commit,readOnly=false){
      const wrapper=node(line,'label',undefined,'vr71-device-field');
      node(wrapper,'span',label);
      const field=node(wrapper,'input');field.value=value;field.readOnly=readOnly;field.setAttribute('aria-label',label);
      if(!readOnly){
        const save=async()=>{
          const next=field.value;
          if(next===value)return;
          try{await commit(next);value=next;}catch(error){status.textContent='保存失败：'+String(error.message||error);}
        };
        field._vr71SetIfUnedited=next=>{if(field.value===value)field.value=value=next;};
        field.addEventListener('blur',save);
        field.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault?.();field.blur();}});
      }
      return field;
    }
    function confirm(entry){
      const dialog=new OBS.Modal(p.app),c=dialog.contentEl;
      node(c,'h3','信任设备');
      node(c,'p','请在对端查看本机设备 ID，核对它与下方一致后再确认。');
      const shown=node(c,'textarea');shown.value=entry.publicId;shown.readOnly=true;shown.setAttribute('aria-label','待确认设备 ID');
      const result=node(c,'p','','vru-meta');
      action(c,'复制设备 ID',()=>new Panel(p.app,p).copy(entry.publicId),result);
      action(c,'确认信任',async()=>{
        const {card}=await VR70Sealed.readIdentity(entry.publicId,p.data.groupId);
        if(identity!==scope(p)||!registry(p).some(row=>row.id===entry.id&&row.publicId===entry.publicId))
          throw Error('设备信息已变化，请重新核对');
        await VR70Sealed.trust(p,card,await VR70Sealed.fingerprint(card));
        p._v71PolicyRevision=(p._v71PolicyRevision||0)+1;
        paint();onChange?.();dialog.close();
      },result);
      action(c,'取消',()=>dialog.close());dialog.open();
    }
    async function forgetTrust(entry,remove){
      const assertIdle=()=>{
        if(p.engine?._v606Applying||p.engine?.busy||p.engine?.publishing||p._v611Recovering||p._v70Sealing)
          throw Error('同步处理中，请结束后再更改设备信任');
      };
      let peers,previous;
      await changeDevices(p,records=>{
        assertIdle();
        const index=records.findIndex(row=>row.id===entry.id&&row.publicId===entry.publicId);
        if(index===-1)throw Error('设备信息已变化，请重新打开');
        peers=VR70Sealed.state(p).peers;
        previous=peers[entry.id];
        if(remove)records.splice(index,1);
      },async()=>{
        delete peers[entry.id];
        try{await p.persistTransport();}
        catch(error){if(previous)peers[entry.id]=previous;throw error;}
      });
      p._v71PolicyRevision=(p._v71PolicyRevision||0)+1;
    }
    function deviceCard(title,trustLabel){
      const card=node(rows,'div',undefined,'vr71-device-row');
      const heading=node(card,'div',undefined,'vr71-device-heading');
      node(heading,'strong',title);
      if(trustLabel)node(heading,'span',trustLabel,'vru-meta');
      const fields=node(card,'div',undefined,'vr71-device-fields');
      const operations=node(card,'div',undefined,'vr71-device-actions');
      return {fields,operations};
    }
    function paint(refreshOnly=false){
      if(!refreshOnly){
        rows.empty();shown.length=0;
        const own=deviceCard('本机');
        input(own.fields,'简称',p.data.deviceShortName||'',value=>run(()=>p.updateSetting('deviceShortName',value),false));
        const id=p.data.v73Identity?.publicId||p.engine.state.deviceId;
        input(own.fields,'设备 ID',id,null,true);
        action(own.operations,'复制 ID',()=>new Panel(p.app,p).copy(id),status);
      }
      registry(p).forEach((entry,index)=>{
        if(refreshOnly&&shown[index]){
          const fields=shown[index];
          if(fields.id===entry.id)fields.alias._vr71SetIfUnedited(entry.name);
          return;
        }
        const confirmed=entry.id&&trusted(p,entry.id);
        const {fields,operations}=deviceCard('对端 '+(index+1),confirmed?'已信任':entry.publicId?'未信任':'待填写设备 ID');
        const update=change=>changeDevices(p,records=>{
          const row=records[index];
          if(!row||row.id!==entry.id)throw Error('设备信息已变化，请重新打开');
          return change(row,records);
        });
        const alias=input(fields,'简称',entry.name,value=>run(()=>update(row=>{
          const name=value.trim();if(name.length>40||/[\x00-\x1f\x7f]/.test(name))throw Error('设备简称最多 40 字符');
          row.nameSource=name?'manual':'automatic';
          row.name=name||advertisedName(p,row.id)||'';
        })));
        alias.placeholder='留空跟随对端';shown[index]={id:entry.id,alias};
        const idField=input(fields,'设备 ID',entry.publicId||entry.id,value=>run(async()=>{
          const publicId=value.trim();
          const {card}=await VR70Sealed.readIdentity(publicId,p.data.groupId);
          if(identity!==scope(p))throw Error('群组或设备已变化，请重新打开');
          if(card.deviceId===p.engine.state.deviceId)throw Error('请输入对端的设备 ID');
          await update((row,records)=>{
            if(trusted(p,row.id))throw Error('已信任设备的 ID 已绑定');
            const found=records.find(other=>other!==row&&other.id===card.deviceId);
            if(found){
              if(row.name&&row.nameSource!=='automatic'){found.name=row.name;found.nameSource='manual';}
              records.splice(index,1);return;
            }
            if(row.id!==card.deviceId&&row.nameSource==='automatic')
              row.name=advertisedName(p,card.deviceId)||'';
            row.id=card.deviceId;row.publicId=publicId;
          });
        }),!!confirmed);
        action(operations,'复制 ID',()=>new Panel(p.app,p).copy(idField.value.trim()),status);
        if(confirmed)action(operations,'解绑',()=>run(()=>forgetTrust(entry,false)),status);
        else if(entry.publicId)action(operations,'确认信任',()=>confirm(entry),status);
        action(operations,'删除',()=>run(async()=>{
          if(!window.confirm('删除此设备记录？已导入的资料和操作日志保留。'))return;
          await forgetTrust(entry,true);
        }),status);
      });
    }
    box.addEventListener('toggle',()=>{if(box.open)paint();});
    action(box,'添加设备',()=>run(()=>changeDevices(p,rows=>{rows.push({name:'',id:''});})),status);
    paint();return box;
  }
// END ORIGINAL batch_deviceManagement
return {devices,registry};})();
class Panel {constructor(app,p){this.app=app;this.plugin=p;}async copy(value){await navigator.clipboard.writeText(value);}}
// BEGIN ORIGINAL batch_nativePlanSignature
function planSignature(plan){return JSON.stringify(plan.items.map(x=>[x.path,x.status,x.localHash||null,x.version?.versionId||null,x.version?.sha256||null,x.version?.packSha256||null,x.heads||null]));}
// END ORIGINAL batch_nativePlanSignature
return {desktop,mobile,SourceMethods,discovery:DiscoveryModule,rank:VR5218ScanRank,selection,privacy:VR70Privacy,backups:VRLocalConflictBackup,shared:VRSharedInfo,sealed:VR70Sealed,inventory:VR606,comparison:VaultComparison,tools:Bridge.__testing,paths:VR527UI,devices:VR71Settings.devices,physical:VR601.physical,checkedWrite:VR601.checkedWrite,writer:VR761Vault,assertContent:assertVaultContentDestination,planSignature};
})();
