// Windows normal pack loop from original 8.7.5, lines 4690–4724, with two documented substitutions.
function loadDesktopPack(h){
const {sha,fs:nodeFs,path:nodePath}=h;
const {uid}=loadOriginalHelpers();
const VR_CONTENT_MANIFEST='vaultrelay-content.json';
const nodeCrypto=require('node:crypto'),C={...OriginalBatch.mobile().core,equivalentSha};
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
function utc(clock){return new Date(clock()).toISOString();}
function stamp(clock){return utc(clock).replace(/[-:]/g,'').replace('.','').replace('Z','Z');}
return async function publishGroups(groups,summary){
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
      const writtenSha256=await this.publishPack(dest,bytes);
      const reread=await this.readPack(dest,true);
      const equivalent=new Map();
      for(const e of entries)if(e.op==='upsert')equivalent.set(e.path,C.equivalentSha(await reread.zip.file(e.payload).async('nodebuffer'),e.path));
      if(reread.manifest.packId!==packId||reread.sha256!==writtenSha256)throw Error('Written pack verification failed');
      this.state.seq=seq;
      for(const e of entries)this.state.known[e.path]={op:e.op,sha256:e.sha256,
        equivalentSha:e.op==='upsert'?equivalent.get(e.path):null,
        versionId:e.versionId,at:e.eventAtUtc};
      this.state.schedule.lastContentAt=this.clock();
      this.state.lastOperation={kind:'backup',at:this.clock(),fileCount:entries.length,zip:name,localOnly:true};
      await this.persist();
      summary.written++;summary.files+=entries.length;summary.packages.push(name);
    }
  return summary;
};
}
