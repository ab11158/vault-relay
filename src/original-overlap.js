// 9.6.0 exact shared helpers from original 8.7.5. Test wiring is separate.
const OriginalOverlap=(()=>{
const OBS=require("obsidian");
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
return {physical,vrLineDiff};
})();
