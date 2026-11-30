// Local discovery and Android filesystem calls from the 8.7.5 reference.
const OriginalDownloadDiscovery = (()=>{
  function isWithin(path,candidate,root){
    const relative=path.relative(root,candidate);
    return relative===''||relative!=='..'&&!relative.startsWith('..'+path.sep)&&!path.isAbsolute(relative);
  }
  const managedTransferPath=x=>/(?:^|[\\/])VaultRelay-Transfer[\\/](?:Dbox|inbox|outbox|outgoing|internal|recovery)(?:$|[\\/])/i.test(x);
  const outgoingTransferPath=x=>/(?:^|[\\/])VaultRelay-Transfer[\\/]outgoing(?:$|[\\/])/i.test(x);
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
  function execFile(command,args,options){return new Promise((resolve,reject)=>require('node:child_process').execFile(command,args,{windowsHide:true,timeout:15000,maxBuffer:65536,...options},(err,stdout)=>err?reject(err):resolve(stdout)));}
  function isBaiduBatch(name){return /^【批量下载】[^/\\]+\.zip$/i.test(name);}
  function downloadRoots(configured){
    const os=require('node:os'),path=require('node:path');
    return [...new Set([...['Downloads','BaiduNetdiskDownload'].map(name=>path.join(os.homedir(),name)),configured].filter(Boolean))];
  }
  async function localRoots(){
    if(process.platform!=='win32')return {roots:[],error:'当前桌面不是 Windows，保留系统选文件。'};
    const code="Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=2 OR DriveType=3' | Select-Object -ExpandProperty DeviceID";
    try{const output=await execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command',code]);const roots=output.split(/\r?\n/).map(x=>x.trim()).filter(x=>/^[A-Z]:$/i.test(x)).map(x=>x+'\\');if(!roots.length)throw Error('没有可枚举的本地磁盘');return {roots,error:''};}
    catch(e){return {roots:[],error:'无法枚举本地固定磁盘；可手动选择原件。'+String(e.message||e).slice(0,100)};}
  }
function sourceZipInfo(name){
  const m=/^VR-([A-Z][a-z]{1,2}[0-9])([A-Z][a-z]{1,2}[0-9])-(\d{12})-([0-9]{2}[0-9a-f]{12})\.zip$/.exec(String(name||''));
  return m?{groupShort:m[1],senderShort:m[2],timestamp:m[3],id:m[4]}:null;
}
class AndroidSource {
  async log() {}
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
  mobileCapacitorFilesystem(){
    const host=globalThis?.Capacitor ||
      (typeof window!=='undefined'?window.Capacitor:null);
    const fs=host?.Plugins?.Filesystem;
    return fs && typeof fs.readdir==='function' &&
      typeof fs.stat==='function' && typeof fs.readFile==='function'?fs:null;
  }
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
  async mobileCapStat(fs,directory,name){
    const opts=this.mobileCapPathOptions(directory,name);
    const st=await this.mobileCapTry(fs,'stat',opts,x=>
      x&&Number.isSafeInteger(x.size)&&x.size>=0);
    const m=st.mtime??st.lastModified;
    const mtime=Number.isFinite(m)?m:
      typeof m==='string'&&Number.isFinite(Date.parse(m))?Date.parse(m):null;
    return {size:st.size,mtime};
  }
  async mobileCapRead(fs,directory,name,size){
    const max=Math.min(24*1024*1024,75 * 1024 * 1024);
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
        return bytes.buffer;
      }catch(e){last=e;}
    }
    throw last||Error('Capacitor Filesystem.readFile 失败');
  }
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
}
return {Discovery,downloadRoots,localRoots,isBaiduBatch,sourceZipInfo,outgoingTransferPath,AndroidSource};
})();
