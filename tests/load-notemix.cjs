const fs=require('fs'), Module=require('module'), path=require('path');
const source=path.resolve(__dirname,'../main.js');
class Plugin{}; class Modal{constructor(app){this.app=app;this.modalEl={addClass(){}};this.contentEl={}}}; class Setting{}; class Notice{};
const old=Module._load; Module._load=function(n,...a){if(n==='obsidian')return {Platform:{isDesktopApp:true,isAndroidApp:false,isMobileApp:false,isIosApp:false},Plugin,Modal,Setting,Notice}; return old.call(this,n,...a)};
const m=new Module(source,module);m.filename=source;m.paths=Module._nodeModulePaths(path.dirname(source));m._compile(fs.readFileSync(source,'utf8'),source);Module._load=old;
module.exports=m.exports.__testing.noteMix;
