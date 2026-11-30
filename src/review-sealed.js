const ReviewSealed = (() => {
  const tools={sha256,zipEncode:OriginalEnvelope.zipEncode,zipDecode:OriginalEnvelope.zipDecode,MAX_ITEM_BYTES:30*1024*1024,validTransportDeviceId:id=>/^vr-[a-z0-9]{16,64}$/.test(id)};
  const VaultComparison={allowed:path=>OriginalSyncReader.safeRel(path)&&!/^(?:\.obsidian|vaultrelay-transfer)(?:\/|$)/i.test(path)}, OBS=require("obsidian"), VR601=OriginalOverlap;
  const VR_SEALED_MANIFEST="vaultrelay-sealed.json", privateZipPath=/^private\/[a-f0-9]{32}\.zip$/;
  const VR70Privacy={recipients:(p,path)=>p.recipients(path),attachments:(p,path)=>p.attachments(path)};
  const format='vault-relay-sealed-notes',identityFormat='vault-relay-device-key';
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
  async function publicKeys(card){
    const [verify,wrap]=await Promise.all([
      subtle().importKey('spki',from64(card.signingKey,180),signing,false,['verify']),
      subtle().importKey('spki',from64(card.encryptionKey,520),encryption,false,['encrypt'])
    ]);
    if(wrap.algorithm.modulusLength!==2048)throw Error('设备加密密钥长度无效');
    return {verify,wrap};
  }
  function localIdentity(p){
    const local=p.data.v73Identity;
    if(!local)return state(p).identity;
    if(local.deviceId!==own(p))throw Error('本机设备身份不一致');
    return {...local,card:{format:identityFormat,groupId:p.data.groupId,deviceId:local.deviceId,
      signingKey:local.signingKey,encryptionKey:local.encryptionKey}};
  }
  const ownKeys=async p=>localIdentity(p);
  const header=m=>[format,1,m.groupId,m.nativeSenderDeviceId,m.transportDeviceId,m.bundleId,m.createdAt,m.routes,[],m.inventorySha256];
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
      return {bytes:zipped,noteVersions,versions,routes:m.routes};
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
    if(card){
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
  return {format,make,inspect,decodeEntry};
})();
