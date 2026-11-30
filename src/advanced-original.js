const AdvancedOriginal = (() => {
  const tools={sha256};
  const MAX_FILES=500,MAX_BYTES=64*1024*1024;
  const safePath=raw=>{if(!OriginalSyncReader.safeRel(raw)||raw!==raw.normalize("NFC")||/[%?#]/.test(raw)||raw.split("/").some(x=>x.startsWith(".")))throw Error("复制路径不安全");return raw;};
    async function encodeCopy(items){
      const zip=new Zip(),manifest={format:'vaultrelay.copy.v1',files:items.map(x=>({path:x.path,size:x.bytes.length,sha256:x.sha256}))};
      zip.file('vaultrelay-copy.json',JSON.stringify(manifest),{createFolders:false});for(const item of items)zip.file('files/'+item.path,item.bytes,{createFolders:false});
      return zip.generateAsync({type:'uint8array',compression:'STORE'});
    }
    function readBounded(entry,limit){
      return new Promise((resolve,reject)=>{let total=0,done=false;const chunks=[],stream=entry.internalStream('uint8array');
        stream.on('data',chunk=>{if(done)return;total+=chunk.length;if(total>limit){done=true;stream.pause();reject(Error('解压内容超过声明上限'));return;}chunks.push(chunk);});
        stream.on('error',e=>{if(!done){done=true;reject(e);}});
        stream.on('end',()=>{if(done)return;done=true;const out=new Uint8Array(total);let offset=0;for(const chunk of chunks){out.set(chunk,offset);offset+=chunk.length;}resolve(out);});stream.resume();
      });
    }
    async function decodeCopy(raw){
      // Do not inflate every entry before checking declared sizes. SHA validates
      // each selected payload after bounded decompression.
      if(raw.length>MAX_BYTES+1024*1024)throw Error('复制包过大');const zip=await Zip.loadAsync(raw,{checkCRC32:false,createFolders:false});
      if(Object.keys(zip.files).length>MAX_FILES*12+1)throw Error('复制包目录项过多');
      const mf=zip.file('vaultrelay-copy.json');if(!mf||mf._data.uncompressedSize>200000)throw Error('不是有效的知识库复制包');
      const doc=JSON.parse(new TextDecoder().decode(await readBounded(mf,200000)));if(doc.format!=='vaultrelay.copy.v1'||!Array.isArray(doc.files)||!doc.files.length||doc.files.length>MAX_FILES)throw Error('复制包清单无效');
      const items=[],seen=new Set(),allowed=new Set(['vaultrelay-copy.json']);let total=0;
      for(const entry of doc.files){const path=safePath(entry.path),key=path.toLowerCase();if(seen.has(key))throw Error('复制包路径重复');seen.add(key);
        if(!Number.isSafeInteger(entry.size)||entry.size<0||entry.size>MAX_BYTES||!/^[a-f0-9]{64}$/.test(entry.sha256))throw Error('复制包元数据无效');total+=entry.size;if(total>MAX_BYTES)throw Error('复制包解压后过大');
        const f=zip.file('files/'+path);if(!f||f._data.uncompressedSize!==entry.size||f.unsafeOriginalName&&f.unsafeOriginalName!==f.name)throw Error('复制包文件路径或大小不匹配');
        allowed.add(f.name);const data=await readBounded(f,entry.size);if(data.length!==entry.size||await tools.sha256(data)!==entry.sha256)throw Error('复制包 SHA 或大小不符');items.push({path,bytes:data,sha256:entry.sha256});
      }
      if(Object.values(zip.files).some(f=>!f.dir&&!allowed.has(f.name)))throw Error('复制包包含未声明内容');return items;
    }
    async function copyPlan(items,target,folder){
      const prefix=folder.trim()?safePath(folder.trim())+'/':'';const plan=[];
      for(const item of items){const path=safePath(prefix+item.path),old=await target.read(path);plan.push({...item,path,status:old===null?'新增':await tools.sha256(old)===item.sha256?'相同跳过':'冲突'});}return plan;
    }
    async function applyCopy(plan,target){
      if(plan.some(x=>x.status==='冲突'))throw Error('存在同名不同内容；请更换目标目录，本次不写入');
      for(const item of plan){if(await tools.sha256(item.bytes)!==item.sha256)throw Error('预览后源内容变化');const old=await target.read(item.path);if((old===null?'新增':await tools.sha256(old)===item.sha256?'相同跳过':'冲突')!==item.status)throw Error('预览后目标变化，请重新预览');}
      const result={written:[],skipped:[],errors:[]};
      for(const item of plan){if(item.status==='相同跳过'){result.skipped.push(item.path);continue;}
        try{await target.write(item.path,item.bytes);if(await tools.sha256(await target.read(item.path))!==item.sha256)throw Error('写后 SHA 核验失败');result.written.push(item.path);}catch(e){result.errors.push(item.path+'：'+e.message);break;}}
      return result;
    }
  function compare(local,remote,excluded=new Set()){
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
  return {safePath,encodeCopy,decodeCopy,copyPlan,applyCopy,compare,MAX_FILES,MAX_BYTES};
})();

const VR73Zoom=(()=>{
  const viewSelector='.markdown-preview-view, .markdown-source-view';
  const distance=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  const scale=(initial,delta)=>Math.max(.65,Math.min(2.5,initial*Math.pow(1.25,delta/95)));
  function install(plugin){
    if(typeof document==='undefined'||!document.body)return null;
    const body=document.body,levels=new Map();
    let enabled=false,gesture=null;
    function setEnabled(value){
      enabled=value;body.classList.toggle('vr73-note-zoom',value);
      if(value)return;
      gesture=null;
      for(const view of levels.keys())view.style.removeProperty('--vr73-note-scale');
      levels.clear();
    }
    function start(event){
      if(!enabled||event.touches.length!==2){gesture=null;return;}
      const [first,second]=Array.from(event.touches);
      const view=first.target.closest?.(viewSelector);
      if(!view||view!==second.target.closest?.(viewSelector))return;
      for(const old of levels.keys())if(!old.isConnected)levels.delete(old);
      gesture={view,distance:distance(first,second),level:levels.get(view)||1};
      if(event.cancelable)event.preventDefault();
    }
    function move(event){
      if(!gesture||event.touches.length!==2)return;
      if(event.cancelable)event.preventDefault();
      const level=scale(gesture.level,distance(...Array.from(event.touches))-gesture.distance);
      levels.set(gesture.view,level);
      gesture.view.style.setProperty('--vr73-note-scale',level.toFixed(3));
    }
    const stop=()=>{gesture=null;};
    plugin.registerDomEvent(document,'touchstart',start,{capture:true,passive:false});
    plugin.registerDomEvent(document,'touchmove',move,{capture:true,passive:false});
    plugin.registerDomEvent(document,'touchend',stop,{capture:true});
    plugin.registerDomEvent(document,'touchcancel',stop,{capture:true});
    plugin.register?.(()=>setEnabled(false));
    setEnabled(!!plugin.data.v606Options?.pageZoom);
    return {setEnabled};
  }
  return {install,scale};
})();
