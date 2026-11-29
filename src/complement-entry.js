// New diagnostic assembly. The passed baseline and original mobile business
// logic are separately preserved; no native Windows replacement is supplied.
const PassedBaseline940 = module.exports;
module.exports = class VaultRelayComplement940 extends PassedBaseline940 {
  async onload() {
    await super.onload();
    const save=this.saveData.bind(this);
    this.saveData=async data=>{
      await save(data);
      if(this._originalComplement) this._originalComplement.data=data;
    };
    this.addCommand({
      id:'review-original-complement',
      name:'9.4 反向对照：打开原版控制台（手机／平板）',
      callback:() => this.openOriginalComplement(),
    });
  }

  async startOriginalComplement() {
    const {Platform, Notice} = require('obsidian');
    if (Platform.isDesktopApp) {
      new Notice('9.4 排查版已隔离 Windows 原引擎；电脑可继续使用三个基础 ZIP 实验命令。原版控制台请在手机或平板测试。',10000);
      return null;
    }
    if (!this._complementStart) this._complementStart=(async()=>{
      const Type=loadOriginalComplement();
      const child=new Type(this.app,this.manifest);
      this._originalComplement=child;
      // Register resources with the installed plugin, so Obsidian unloads them.
      for(const key of ['addCommand','addRibbonIcon','addSettingTab','register','registerEvent','registerDomEvent','registerInterval']) {
        if(typeof this[key]==='function') child[key]=this[key].bind(this);
      }
      child.loadData=()=>this.loadData();
      child.saveData=async data=>{
        await this.saveData(data);
        this.data=data;
      };
      // Original source startup is explicit and uses this vault's real settings.
      // Future baseline operations see all settings saved by the full complement.
      this.register(()=>child.onunload?.());
      await child.onload();
      return child;
    })();
    return this._complementStart;
  }

  async openOriginalComplement() {
    try {
      const child=await this.startOriginalComplement();
      if(child) new (child.constructor.__testing.panel)(this.app,child).open();
      return child;
    } catch(error) {
      new (require('obsidian').Notice)('原版补集未启动：'+String(error.message||error),10000);
      return null;
    }
  }
};
