const DownloadExperiment = (() => {
  const OBS = require('obsidian');
  const source = OriginalDownloadDiscovery;
  const dbox = 'VaultRelay-Transfer/Dbox';
  const inbox = 'VaultRelay-Transfer/inbox';
  const experimentInbox = 'VaultRelay-Transfer/review-9.16.0/inbox';
  const stateKey = 'downloadGroupExperiment916';
  const maxBytes = 75 * 1024 * 1024;
  const groups = /^vg-[a-z0-9]{16,40}$/;
  const nativeDefaults = ['/storage/emulated/0/Download/DLManager/', '/storage/emulated/0/Download/BaiduNetdisk/',
    '/storage/emulated/0/Download/', '/storage/emulated/0/Documents/'];
  const looksLike = name => !!source.sourceZipInfo(name) || source.isBaiduBatch(name);

  class Context {
    constructor(plugin) {
      this.plugin = plugin;
      this.vault = plugin.app.vault;
      this.adapter = this.vault.adapter;
      this.android = new source.AndroidSource();
      this.busy = false;
    }

    get saved() { return this.plugin.data[stateKey] || {}; }

    async vaultScan(full, rows) {
      const todo = full ? ['', dbox, inbox] : [dbox, inbox, ...(this.saved.dirs?.vault || [])];
      const seen = new Set();
      let denied = 0;
      for (let index = 0; index < todo.length; index++) {
        const dir = todo[index];
        if (seen.has(dir) || source.outgoingTransferPath(dir) || OriginalContent.isObsidianConfigPath(this.vault, dir)) continue;
        if (dir && !OriginalSyncReader.safeRel(dir)) continue;
        seen.add(dir);
        let listing;
        try {
          if (OBS.Platform.isDesktopApp && dir) OriginalOverlap.physical(this.plugin, dir);
          if (dir && this.adapter.exists && !await this.adapter.exists(dir)) continue;
          listing = await this.adapter.list(dir);
        } catch (_) { denied++; continue; }
        const prefix = dir ? dir + '/' : '';
        const children = paths => (paths || []).map(path => path.replace(/^\//, '')).filter(path =>
          path.startsWith(prefix) && !path.slice(prefix.length).includes('/') && OriginalSyncReader.safeRel(path));
        if (full) todo.push(...children(listing.folders));
        for (const path of children(listing.files)) {
          const name = path.slice(prefix.length);
          if (!looksLike(name) || source.outgoingTransferPath(path) || OriginalContent.isObsidianConfigPath(this.vault,path)) continue;
          try {
            if (OBS.Platform.isDesktopApp) OriginalOverlap.physical(this.plugin, path);
            const stat = await this.adapter.stat(path);
            if (stat?.type === 'file') rows.push({source:'vault', dir, path, name, size:stat.size, mtime:stat.mtime});
          } catch (_) { denied++; }
        }
        if (index % 8 === 0) await new Promise(resolve => setTimeout(resolve, 0));
      }
      return denied;
    }

    async androidScan(full, rows) {
      let denied = 0;
      const todo = [], seen = new Set(), discovered = new Set();
      const add = value => {
        try {
          const dir = this.android.normalizeMobileSourcePath(value,{scanOnly:full});
          if (!dir || seen.has(dir) || source.outgoingTransferPath(decodeURIComponent(new URL(dir).pathname))) return;
          seen.add(dir);
          todo.push(dir);
        } catch (_) { denied++; }
      };
      const data = this.plugin.data;
      for (const dir of [...this.saved.dirs?.android || [], ...data.mobileRecentDirs || [], data.mobileSourcePath,
        ...data.mobileExtraSources || [], ...nativeDefaults, ...(full ? ['/storage/emulated/0/'] : [])]) if (dir) add(dir);
      for (let index = 0; index < todo.length; index++) {
        const dir = todo[index];
        let entries;
        try { entries = await this.android.getMobileDownloadEntries(dir, {full:true, scanOnly:full}); }
        catch (_) { denied++; continue; }
        for (const entry of entries) {
          const name = entry.name;
          if (!name || /[\/\\]/.test(name) || name === '.' || name === '..') continue;
          const path = dir + encodeURIComponent(name);
          if (entry.isDirectory && full) add(path + '/');
          else if (entry.isFile && looksLike(name) && !discovered.has(path)) {
            discovered.add(path);
            rows.push({source:'android', dir, path, name, entry, mtime:entry.mtime});
          } else if (entry.unknownType) denied++;
        }
        if (index % 8 === 0) await new Promise(resolve => setTimeout(resolve, 0));
      }
      return denied;
    }

    async windowsScan(full, rows) {
      const fs = require('node:fs').promises, path = require('node:path');
      const data = this.plugin.data;
      const known = [...this.saved.dirs?.desktop || [], ...data.v5213DownloadLocations || []];
      const priority = [...new Set([...source.downloadRoots(data.windowsDownloadDir), ...known])].filter(dir => path.isAbsolute(dir));
      const drives = full ? await source.localRoots() : {roots:[],error:''};
      const roots = [...new Set([...drives.roots,...priority])];
      if (!roots.length) return Number(!!drives.error);
      const scanner = new source.Discovery({fs,path,roots,looksLike});
      scanner.recursive = full;
      // The selected roots bound light discovery. Full discovery skips outgoing and never follows links.
      scanner.scanAll = true;
      try {
        let result = await scanner.batch({priority});
        while (result.pendingDirs) result = await scanner.batch();
        for (const row of scanner.found.values()) {
          const base = this.adapter.getBasePath?.() || this.adapter.basePath;
          const relative = base ? path.relative(base,row.path).split(path.sep).join('/') : '';
          if (relative && OriginalContent.isObsidianConfigPath(this.vault,relative)) continue;
          rows.push({...row,source:'desktop',dir:path.dirname(row.path),reader:scanner});
        }
        return result.unreadableDirs + Number(!!drives.error);
      } finally { await scanner.stop(); }
    }

    async scan(full) {
      const rows = [];
      let denied = await this.vaultScan(full, rows);
      if (OBS.Platform.isDesktopApp) denied += await this.windowsScan(full, rows);
      if (OBS.Platform.isAndroidApp) denied += await this.androidScan(full, rows);
      // An in-vault file can be discovered by both the vault and desktop filesystem adapters.
      if (OBS.Platform.isDesktopApp) {
        const path = require('node:path'), base = this.adapter.getBasePath?.() || this.adapter.basePath;
        if (base) {
          const vaultPaths = new Set(rows.filter(row=>row.source==='vault').map(row=>path.resolve(base,row.path).toLowerCase()));
          return {denied,rows:rows.filter(row=>row.source!=='desktop'||!vaultPaths.has(row.path.toLowerCase()))};
        }
      }
      return {denied,rows};
    }

    async read(row) {
      if (row.path && source.outgoingTransferPath(row.source==='android' ? decodeURIComponent(new URL(row.path).pathname) : row.path))
        throw Error('outgoing 中的文件不参与接收。');
      let bytes;
      if (row.source === 'picker') {
        if (row.file.size > maxBytes) throw Error('ZIP 文件过大。');
        bytes = new Uint8Array(await row.file.arrayBuffer());
      } else if (row.source === 'desktop') {
        bytes = new Uint8Array(await row.reader.read(row.path,maxBytes));
      } else if (row.source === 'android') {
        const first = await this.android.readMobileDownloadEntry(row.entry);
        if (first.pending || first.size > maxBytes) throw Error('ZIP 仍在下载或超过读取上限。');
        bytes = new Uint8Array(await first.file.arrayBuffer());
        const last = await this.android.readMobileDownloadEntry(row.entry);
        if (last.pending || last.size !== first.size || last.mtime !== first.mtime || bytes.length !== first.size)
          throw Error('ZIP 在读取时发生变化，请刷新。');
      } else {
        OriginalBatch.assertContent(this.vault,row.path);
        OriginalOverlap.physical(this.plugin,row.path);
        const before = await this.adapter.stat(row.path);
        if (before?.type !== 'file' || before.size > maxBytes || (row.size !== undefined && before.size !== row.size) ||
            (row.mtime !== undefined && before.mtime !== row.mtime)) throw Error('ZIP 已变化，请刷新。');
        bytes = new Uint8Array(await this.adapter.readBinary(row.path));
        const after = await this.adapter.stat(row.path);
        if (after?.size !== before.size || after.mtime !== before.mtime || bytes.length !== before.size)
          throw Error('ZIP 在读取时发生变化，请刷新。');
      }
      if (!bytes.length || bytes.length > maxBytes) throw Error('ZIP 文件为空或过大。');
      return bytes;
    }

    async inspect(name, raw) {
      if (!source.sourceZipInfo(name)) throw Error('请选择发送端原始增量 ZIP。');
      const files = OriginalEnvelope.zipDecode(raw);
      const meta = files.get(PACKAGE);
      if (!meta || meta.length > 8 * 1024 * 1024) throw Error('缺少增量包清单。');
      const group = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(meta)).groupId;
      if (!groups.test(group)) throw Error('增量包群组 ID 无效。');
      const {m} = OriginalEnvelope.acceptedManifest(raw, group);
      if (m.privateNotes || !m.syncInventory || !m.files.some(item=>item.path.startsWith('content/')) ||
          m.files.some(item=>!item.path.startsWith('content/') && !item.path.startsWith('info/')))
        throw Error('本轮只接收带签名的普通增量 ZIP。');
      const inventory = await OriginalEnvelope.inspectInventory(m, files);
      const sender = inventory?.identity?.card.deviceId;
      if (!sender) throw Error('发送设备签名缺失。');
      inventory.inventorySha = m.syncInventory.sha256;
      const entries = [];
      for (const item of m.files) {
        const bytes = files.get(item.path);
        if (!bytes || item.bytes !== bytes.length || await sha256(bytes) !== item.sha256)
          throw Error('增量包成员校验失败。');
        if (!item.path.startsWith('content/')) continue;
        const pack = await OriginalContent.read(bytes,group);
        if (pack.manifest.originDeviceId !== sender) throw Error('正文包与发送设备不一致。');
        for (const entry of pack.manifest.entries) {
          OriginalBatch.assertContent(this.vault,entry.path);
          entries.push(entry);
        }
      }
      return {name,raw,group,sender,inventory,entries,digest:await sha256(raw)};
    }

    async inspectRow(row) {
      const bytes = await this.read(row);
      if (!source.isBaiduBatch(row.name)) return [{...(await this.inspect(row.name,bytes)),row}];
      const batch = await Zip.loadAsync(bytes,{createFolders:false});
      const matches = Object.values(batch.files).filter(entry => !entry.dir &&
        (!entry.unsafeOriginalName || entry.name === entry.unsafeOriginalName) &&
        !source.outgoingTransferPath(entry.name) && OriginalSyncReader.safeRel(entry.name) &&
        source.sourceZipInfo(entry.name.split('/').pop()));
      const packets = [];
      let total = 0;
      for (const entry of matches) {
        const inner = await readBounded(entry, maxBytes-total, '批量下载中的增量 ZIP');
        total += inner.length;
        packets.push({...(await this.inspect(entry.name.split('/').pop(),inner)),row});
      }
      if (!packets.length) throw Error('批量下载中没有可接收的原始增量 ZIP。');
      return packets;
    }

    async accept(packet, {join=false}={}) {
      if (this.busy) throw Error('正在接收，请稍候。');
      this.busy = true;
      try {
        const old = this.saved;
        if (old.groupId && old.groupId !== packet.group) throw Error('此增量包属于其他群组。');
        if (!old.groupId && !join) throw Error('请先确认加入群组。');
        if (!old.groupId && !packet.entries.some(entry=>entry.op==='upsert')) throw Error('首个增量包需要包含笔记正文。');
        const local = await this.plugin.signedExperimentIdentity();
        if (packet.sender === local.deviceId) throw Error('本机发出的增量包不能用于接收。');
        const p = {data:{...old,groupId:packet.group,deviceId:local.deviceId}, engine:{state:{deviceId:local.deviceId}}};
        p.data = JSON.parse(JSON.stringify(p.data));
        const snapshot = p.data.peers?.[packet.sender];
        if (snapshot?.sequence === packet.inventory.sequence && packet.inventory.inventorySha !== snapshot.inventorySha)
          throw Error('收到同序号的不同设备资料。');
        if (!snapshot || packet.inventory.sequence > snapshot.sequence) {
          OriginalSharedInfo.updateGroup(p,packet.inventory.shared);
          await OriginalSharedInfo.discover(p,packet.inventory.identity,snapshot?.name,async()=>{});
          p.data.peers ||= {};
          p.data.peers[packet.sender] = {name:packet.inventory.identity.name,short:packet.inventory.shared?.deviceShortName || '',
            publicId:packet.inventory.identity.id,sequence:packet.inventory.sequence,inventorySha:packet.inventory.inventorySha};
        }
        const row = packet.row;
        if (row?.dir && ['vault','desktop','android'].includes(row.source)) {
          p.data.dirs ||= {};
          p.data.dirs[row.source] = [...new Set([row.dir,...p.data.dirs[row.source] || []])];
        }
        const destination = experimentInbox + '/' + packet.digest + '/' + packet.name;
        OriginalBatch.assertContent(this.vault,destination);
        OriginalOverlap.physical(this.plugin,destination);
        const existing = await this.adapter.exists(destination);
        if (existing) {
          const bytes = await this.adapter.readBinary(destination);
          if (await sha256(bytes) !== packet.digest) throw Error('收件区已有不同内容，已保留。');
        } else await OriginalContent.create(this.vault,destination,packet.raw);
        if (await sha256(await this.adapter.readBinary(destination)) !== packet.digest) throw Error('收件 ZIP 回读失败。');
        const next = {...this.plugin.data,[stateKey]:p.data};
        await this.plugin.saveData(next);
        this.plugin.data = next;
        return {destination,entries:packet.entries.length};
      } finally { this.busy = false; }
    }

    async exportFixture() {
      if (this.busy) throw Error('已有收发任务正在运行。');
      this.busy = true;
      try { return await this.writeFixture(); } finally { this.busy = false; }
    }

    async writeFixture() {
      await this.plugin.exportArchive();
      const file = this.vault.getAbstractFileByPath(TRANSFER);
      const raw = new Uint8Array(await this.vault.readBinary(file));
      const {m,files} = OriginalEnvelope.acceptedManifest(raw,TEST_BASIC.groupId);
      const sent = this.plugin.data.downloadGroupSent916;
      const unsigned = {...m};
      delete unsigned.deviceSignature;
      const now = new Date();
      const timestamp = new Date(now.getTime()+8*3600000).toISOString().replace(/[-:T]/g,'').slice(0,14);
      const random = Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,'0')).join('');
      const name = 'VR-Grp1Win1-' + timestamp.slice(0,12) + '-' + timestamp.slice(12) + random.slice(0,12) + '.zip';
      unsigned.bundleId = 'br-review-916-' + random;
      unsigned.createdAt = now.toISOString();
      unsigned.syncInventory = {...unsigned.syncInventory,sequence:(sent?.sequence || 0)+1,
        previous:sent ? {id:sent.id,name:sent.name,sha256:sent.digest} : null};
      const local = await this.plugin.signedExperimentIdentity();
      await OriginalEnvelope.signEnvelope({data:{v73Identity:local}},unsigned);
      files.set(PACKAGE,new TextEncoder().encode(JSON.stringify(unsigned)));
      const bytes = OriginalEnvelope.zipEncode([...files].map(([name,data])=>({name,data})));
      const packet = await this.inspect(name,bytes);
      const dest = 'VaultRelay-Transfer/outgoing/review-9.16.0/' + name;
      OriginalOverlap.physical(this.plugin,dest);
      await OriginalContent.create(this.vault,dest,bytes);
      if (await sha256(await this.adapter.readBinary(dest)) !== packet.digest) throw Error('发送 ZIP 回读失败。');
      const next = {...this.plugin.data,downloadGroupSent916:{sequence:packet.inventory.sequence,id:unsigned.bundleId,name,digest:packet.digest}};
      await this.plugin.saveData(next);
      this.plugin.data = next;
      return dest;
    }
  }

  function open(plugin) {
    const context = plugin._downloadExperiment916 ||= new Context(plugin);
    const modal = new OBS.Modal(plugin.app), view = modal.contentEl;
    Object.assign(modal.modalEl.style,{width:'min(94vw, 1000px)',maxHeight:'90vh'});
    Object.assign(view.style,{overflowY:'auto',maxHeight:'82vh'});
    const action = (parent,label,run) => {
      const b = parent.createEl('button',{text:label});
      b.addEventListener('click',async()=>{
        if (b.disabled) return;
        b.disabled = true;
        try { await run(); } catch (error) { new OBS.Notice(error.message,7000); }
        finally { b.disabled = false; }
      });
      return b;
    };
    view.createEl('h3',{text:'群组资料与下载扫描验证'});
    const settings = view.createEl('p');
    const showSettings = () => {
      const state = context.saved;
      const peers = Object.values(state.peers || {}).map(peer=>[peer.name,peer.short].filter(Boolean).join(' / '));
      settings.textContent = state.groupId ? [state.groupName || state.groupId,state.groupShortName,peers.join('、'),
        state.cloudDirectoryTarget?.path,state.downloadDirectoryTarget?.path].filter(Boolean).join(' · ') : '实验群组未绑定';
    };
    showSettings();
    const status = view.createEl('p',{text:'等待扫描。'});
    const listing = view.createDiv(), review = view.createDiv();
    let rows = [], list, revision = 0;
    const paint = () => {revision++; listing.empty();list = BatchRuntime.list(listing,rows.map(row=>({...row,detail:row.path || '外部选择'})),{selected:false});};
    const scan = async full => {
      const result = await BatchRuntime.progress(plugin,full?'正在全盘扫描':'正在轻量扫描',()=>context.scan(full));
      rows = result.rows;
      paint();
      review.empty();
      status.textContent = `找到 ${rows.length} 个候选 ZIP · 无法读取 ${result.denied} 处。`;
    };
    action(view,'轻量扫描',()=>scan(false));
    action(view,'全盘扫描',()=>scan(true));
    action(view,'添加外部 ZIP',()=>{
      const picker = document.createElement('input');
      picker.type = 'file';
      picker.accept = '.zip';
      picker.multiple = true;
      picker.hidden = true;
      picker.addEventListener('change',()=>{
        rows = [...rows,...Array.from(picker.files || []).map(file=>({source:'picker',name:file.name,file,mtime:file.lastModified}))];
        paint();
        review.empty();
        picker.remove();
      });
      picker.addEventListener('cancel',()=>picker.remove());
      document.body.appendChild(picker);
      picker.click();
    });
    action(view,'审核所选 ZIP',async()=>{
      const current = ++revision;
      const selected = list?.selected() || [];
      if (!selected.length) { status.textContent = '可审核 0 个 ZIP，请先选择。'; return; }
      if (!context.saved.groupId && selected.length !== 1) throw Error('首次加入群组时请只选择一个原始增量 ZIP。');
      const packets = await BatchRuntime.progress(plugin,'正在校验增量 ZIP',async()=>{
        const checked = [];
        for (const row of selected) checked.push(...await context.inspectRow(row));
        return checked;
      });
      if (!context.saved.groupId && (packets.length!==1 || source.isBaiduBatch(packets[0].row.name)))
        throw Error('首次加入群组时请选择一个原始增量 ZIP。');
      if (current !== revision) return;
      review.empty();
      for (const packet of packets) {
        const section = review.createEl('section');
        section.createEl('p',{text:packet.name});
        const detail = section.createEl('details');
        detail.style.marginLeft = '20px';
        detail.createEl('summary',{text:'群组、发送设备和处理方式'});
        detail.createEl('p',{text:[packet.inventory.shared?.groupName || packet.group,packet.inventory.identity.name,`正文条目 ${packet.entries.length}`].join(' · ')});
        if (context.saved.groupId && context.saved.groupId !== packet.group) {
          detail.createEl('p',{text:'此包属于另一个群组。'});
          continue;
        }
        const join = !context.saved.groupId;
        const b = action(detail,join?'确认加入并存入收件区':'确认接收',async()=>{
          if (current !== revision) throw Error('列表已刷新，请重新审核。');
          const result = await BatchRuntime.progress(plugin,'正在登记群组资料和接收 ZIP',()=>context.accept(packet,{join}));
          status.textContent = `已接收 ${result.entries} 条正文记录 · ${result.destination}`;
          showSettings();
          b.remove();
        });
      }
    });
    action(view,'生成实验发送 ZIP',async()=>{
      status.textContent = await BatchRuntime.progress(plugin,'正在生成实验发送 ZIP',()=>context.exportFixture());
    });
    action(view,'关闭',()=>modal.close());
    paint();
    modal.open();
    return modal;
  }
  return {Context,open};
})();

const PassedHistoryPlugin = module.exports;
module.exports = class DownloadReviewTestPlugin extends PassedHistoryPlugin {
  async onload() {
    await super.onload();
    this.addCommand({id:'open-download-group-diagnostic',name:'拆分排查：群组资料与下载扫描验证',callback:()=>DownloadExperiment.open(this)});
  }
};
