// Vault-bound adaptations of original Windows publication and confirmed import.
function loadHistoryWriters() {
  const {sha,uid,path:nodePath}=loadOriginalHelpers();
  const C=OriginalBatch.mobile().core;
  const VR_CONTENT_MANIFEST='vaultrelay-content.json';
  const utc=clock=>new Date(clock()).toISOString();
  const stamp=clock=>utc(clock).replace(/[-:.]/g,'');
  return async function publishVersions(parts,{kind='manual-merge'}={}){
    if(this.publishing)throw Error('Version publication already in progress');
    this.publishing=true;
    try{
      const current=await this.scanCatalog();
      if(current.warnings.length)throw Error('Historical catalog contains damaged or unverified ZIPs');
      if(!parts.length||parts.length>40)throw Error('Invalid publication size');
      const paths=new Set();
      for(const item of parts){
        C.safePath(item.path);
        this.notePath(item.path);
        if(paths.has(item.path))throw Error('Duplicate published path');
        paths.add(item.path);
        if(!Buffer.isBuffer(item.bytes)||item.bytes.length>C.MAX_FILE)
          throw Error('File exceeds allowed publication size');
        if(item.parentVersionId&&
           !current.byPath[item.path]?.some(v=>v.versionId===item.parentVersionId))
          throw Error('Chosen parent version is missing');
      }
      for (const item of parts) {
        if ((item.mergeParents || []).some(id => !current.byPath[item.path]?.some(v => v.versionId === id)))
          throw Error('Chosen merge parent version is missing');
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
      const writtenSha = await this.writeArtifact(dest,bytes);
      const verified=await this.readPack(dest,true);
      if(verified.manifest.packId!==packId||verified.sha256!==writtenSha)throw Error('Written ZIP did not verify');
      const equivalent = new Map();
      for (const item of parts) equivalent.set(item.path, await C.equivalentSha(item.bytes, item.path));
      this.state.seq=seq;
      for(const e of entries){
        this.state.known[e.path]={op:'upsert',sha256:e.sha256,
          equivalentSha:equivalent.get(e.path),
          versionId:e.versionId,at:e.eventAtUtc};
        if(this.state.authorizedRestores?.[e.path])delete this.state.authorizedRestores[e.path];
      }
      this.state.lastOperation={kind,at:this.clock(),zip:name,paths:[...paths]};
      this.state.schedule.lastContentAt=this.clock();
      await this.persist();
      return {pack:name,entries};
    }finally{this.publishing=false;}
  }
}
function loadHistoryImport() {
  const {sha}=loadOriginalHelpers();
  async function writeImported(path,bytes,expected){
    const current=this.noteDigest(path);
    if(current!==expected)throw Error('Local file changed during download: '+path);
    const backupPath=current!==null?await this.privateBackup(path,expected):null;
    if(this.noteDigest(path)!==expected)throw Error('Local file changed during write: '+path);
    const destination=this.notePath(path);
    const file=this.vault.getAbstractFileByPath(destination);
    if(current===null)await OriginalContent.create(this.vault,destination,bytes);
    else{
      if(!file||file.children)throw Error('文件列表尚未就绪，请重新审核：'+path);
      if(this.noteDigest(path)!==expected)throw Error('Local file changed during write: '+path);
      await OriginalContent.modify(this.vault,file,bytes);
    }
    if(this.noteDigest(path)!==sha(bytes))throw Error('Local write verification failed');
    return {backupPath,sha256:sha(bytes)};
  }
  return writeImported;
}
