const ReviewExperiment = (() => {
  const OBS = require('obsidian');
  const inbox = 'VaultRelay-Transfer/review-9.16.0/inbox';
  const privateInbox = 'VaultRelay-Transfer/review-9.17.0/inbox';
  const stateKey = 'contentReviewExperiment917';
  const normalize = path => path.normalize('NFC').toLowerCase();
  const allowed = path => OriginalSyncReader.safeRel(path) && !/^(?:\.obsidian|vaultrelay-transfer)(?:\/|$)/i.test(path);
  const markdown = path => /\.(md|markdown)$/i.test(path);
  const text = bytes => new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  const copy = value => JSON.parse(JSON.stringify(value));
  const mutable = new Set(['create','safe-update','conflict','fork','local-update','delete-review']);
  const choices = ['import','backup','skip'];

  class Context {
    constructor(plugin) {
      this.plugin = plugin;
      this.download = plugin._downloadExperiment916 ||= new DownloadExperiment.Context(plugin);
      this.vault = plugin.app.vault;
      this.adapter = this.vault.adapter;
    }
    get group() { return this.download.saved.groupId; }
    get saved() { return this.plugin.data[stateKey]?.[this.group] || {}; }
    assertPath(path) {
      OriginalBatch.assertContent(this.vault,path);
      OriginalOverlap.physical(this.plugin,path);
    }
    assertNote(path) {
      this.assertPath(path);
      if (!markdown(path) || !allowed(path)) throw Error('请输入知识库中的 Markdown 相对路径。');
    }
    async locked(run) {
      if (this.busy) throw Error('已有审核任务正在运行。');
      this.busy = true;
      try { return await run(); } finally { this.busy = false; }
    }
    async persist(state,group=this.group) {
      if (!group || group !== this.group) throw Error('群组已变化，请重新审核。');
      const next = {...this.plugin.data,[stateKey]:{...this.plugin.data[stateKey],[group]:state}};
      await this.plugin.saveData(next);
      this.plugin.data = next;
    }
    pathsFor(path,rule) {
      const links = Object.keys(this.plugin.app.metadataCache?.resolvedLinks?.[path] || {});
      return [...new Set([...(rule?.attachments || []),...links])]
        .filter(name=>!markdown(name) && allowed(name));
    }
    exclusions() {
      const blocked = new Set(Object.keys(this.saved.backups || {}).map(normalize));
      for (const [path,rule] of Object.entries(this.saved.rules || {})) {
        blocked.add(normalize(path));
        this.pathsFor(path,rule).forEach(name=>blocked.add(normalize(name)));
      }
      return blocked;
    }
    async setRule(path,{inbound=[],outbound=[],attachments=[]}) {
      this.assertNote(path);
      const state = copy(this.saved);
      for (const id of [...inbound,...outbound]) if (!state.peers?.[id]) throw Error('请先登记并核对完整设备名片。');
      for (const name of attachments) {
        this.assertPath(name);
        if (markdown(name) || !allowed(name)) throw Error('附件路径无效：'+name);
      }
      const prior = state.rules?.[path];
      state.rules = {...state.rules,[path]:{inbound:[...new Set(inbound)],outbound:[...new Set(outbound)],
        attachments:[...new Set([...(prior?.attachments || []),...attachments])],scope:prior?.scope || null}};
      await this.persist(state);
    }
    async local() {
      const local = await this.plugin.signedExperimentIdentity();
      if (!this.group || this.download.saved.deviceId !== local.deviceId) throw Error('请先在群组验证入口确认接收普通首包。');
      return local;
    }
    async trust(publicId) {
      const group = this.group, local = await this.local();
      const {card} = await OriginalEnvelope.readIdentity(publicId,group);
      if (card.deviceId === local.deviceId) throw Error('这是本机设备名片。');
      const state = copy(this.saved);
      state.peers = {...state.peers,[card.deviceId]:publicId};
      await this.persist(state,group);
      return card.deviceId;
    }
    async bridge() {
      const local = await this.local(), group = this.group, state = this.saved;
      const peers = Object.fromEntries(await Promise.all(Object.entries(state.peers || {}).map(async ([id,value])=>{
        const {card} = await OriginalEnvelope.readIdentity(value,group);
        if (id !== card.deviceId) throw Error('本机设备名片记录不一致。');
        return [id,card];
      })));
      return {app:this.plugin.app,engine:{state:{deviceId:local.deviceId,known:{}}},
        data:{groupId:group,deviceId:local.deviceId,v73Identity:local,v70DeviceTrust:{
          [JSON.stringify([group,local.deviceId])]:{peers,known:state.privateKnown || {},sent:{}}}},
        assertGroup(){if (!group) throw Error('请先加入群组。');},
        recipients:path=>{
          const rule=state.rules?.[path];
          return (rule?.outbound || []).filter(id=>!rule.scope || rule.scope.includes(id));
        },attachments:path=>this.pathsFor(path,state.rules?.[path])};
    }
    async exportPrivate(path) {
      this.assertNote(path);
      const bridge = await this.bridge();
      for (const name of bridge.attachments(path)) this.assertPath(name);
      const token = Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');
      const stamp = new Date(Date.now()+8*3600000).toISOString().replace(/[-:T]/g,'');
      const name = `VR-Grp1Dev1-${stamp.slice(0,12)}-${stamp.slice(12,14)}${token.slice(0,12)}.zip`;
      const {bytes} = await ReviewSealed.make(bridge,[path],{buildOnly:true,name,bundleId:'br-review-917-'+token});
      if (this.group !== bridge.data.groupId) throw Error('群组已变化，请重新生成。');
      const dest = `VaultRelay-Transfer/outgoing/review-9.17.0/${name}`;
      this.assertPath(dest);
      await OriginalContent.create(this.vault,dest,bytes);
      if (await this.hash(dest) !== await sha256(bytes)) throw Error('生成的 ZIP 回读校验失败。');
      return dest;
    }
    async stagePrivate(file) {
      if (!OriginalDownloadDiscovery.sourceZipInfo(file.name) || file.size>30*1024*1024) throw Error('请选择原始定向增量 ZIP。');
      const raw = new Uint8Array(await file.arrayBuffer()), digest = await sha256(raw);
      await this.readPrivate(file.name,raw,digest);
      const dest = `${privateInbox}/${digest}/${file.name}`;
      if (await this.hash(dest) === null) await OriginalContent.create(this.vault,dest,raw);
      if (await this.hash(dest) !== digest) throw Error('收件 ZIP 校验失败。');
      return dest;
    }
    async readPrivate(name,raw,digest) {
      const files = OriginalEnvelope.zipDecode(raw), header = files.get('vaultrelay-sealed.json');
      if (!header || header.length>1024*1024) throw Error('此入口仅接收原始独立定向包。');
      const bridge = await this.bridge(), manifest = JSON.parse(text(header));
      if (manifest.nativeSenderDeviceId === bridge.data.deviceId) throw Error('本机发出的定向包不能用于接收。');
      if (!bridge.data.v70DeviceTrust[JSON.stringify([bridge.data.groupId,bridge.data.deviceId])].peers[manifest.nativeSenderDeviceId])
        throw Error('请先登记并核对发送设备名片。');
      return ReviewSealed.inspect(bridge,{name},{bytes:raw,archiveHash:digest},manifest);
    }
    async boxes() {
      const rows = [];
      for (const root of [inbox,privateInbox]) {
        this.assertPath(root);
        if (!await this.adapter.exists(root)) continue;
        for (const dir of (await this.adapter.list(root)).folders || []) {
          if (!dir.startsWith(root+'/') || !/^[a-f0-9]{64}$/.test(dir.slice(root.length+1))) continue;
          this.assertPath(dir);
          for (const path of (await this.adapter.list(dir)).files || []) {
            const name = path.slice(dir.length+1);
            if (!path.startsWith(dir+'/') || !OriginalDownloadDiscovery.sourceZipInfo(name)) continue;
            this.assertPath(path);
            const stat = await this.adapter.stat(path);
            if (stat?.type === 'file') rows.push({name,path,mtime:stat.mtime,detail:root===inbox?'普通增量包':'定向增量包'});
          }
        }
      }
      return rows;
    }
    async hash(path) {
      this.assertPath(path);
      const stat = await this.adapter.stat(path);
      if (!stat) return null;
      if (stat.type !== 'file' || stat.size>128*1024*1024) throw Error('无法核对目标文件：'+path);
      return sha256(await this.adapter.readBinary(path));
    }
    async ordinary(name,raw,digest) {
      const checked = await this.download.inspect(name,raw);
      if (checked.group !== this.group || this.download.saved.deviceId === checked.sender) throw Error('群组或发送设备不匹配。');
      const {m,files} = OriginalEnvelope.acceptedManifest(raw,checked.group);
      const versions = Object.create(null), payloads = new Map(), byPath = Object.create(null), locals = Object.create(null);
      const blocked = this.exclusions(), state = this.saved, known = Object.create(null);
      for (const member of m.files.filter(row=>row.path.startsWith('content/'))) {
        const pack = await OriginalContent.read(files.get(member.path),checked.group);
        for (const e of pack.manifest.entries) {
          if (!allowed(e.path)) throw Error('正文目标无效。');
          this.assertPath(e.path);
          const version = {...e,packSha256:pack.sha256};
          (versions[e.path] ||= []).push(version);
          payloads.set(version,()=>pack.zip.file(e.payload).async('uint8array'));
        }
      }
      if (new Set(Object.keys(versions).map(normalize)).size !== Object.keys(versions).length) throw Error('增量包包含相同目标路径。');
      const rows = [];
      for (const [path,entries] of Object.entries(versions)) {
        if (blocked.has(normalize(path))) { rows.push({path,status:'restricted'}); continue; }
        const sha256 = await this.hash(path);
        const record = state.ordinary?.[path];
        const history = record?.history || [];
        const head = record?.head;
        const finalized = new Set(record?.finalized || []);
        const fresh = entries.filter(e=>!finalized.has(e.versionId));
        for (const entry of entries) {
          const prior = history.find(v=>v.versionId===entry.versionId);
          if (prior && (prior.sha256!==entry.sha256 || prior.parentVersionId!==entry.parentVersionId ||
              prior.op!==entry.op || JSON.stringify(prior.mergeParents || [])!==JSON.stringify(entry.mergeParents || [])))
            throw Error('同一版本 ID 的记录不一致：'+path);
        }
        if (!fresh.length) { rows.push({path,status:'older',localHash:sha256}); continue; }
        byPath[path] = [...fresh,...history];
        if (sha256 !== null) locals[path] = {sha256,size:(await this.adapter.stat(path)).size};
        if (sha256 !== null && head) known[path] = head;
      }
      const Engine = OriginalBatch.mobile().MobileEngine;
      const engine = new Engine({vault:this.vault,adapter:this.adapter,state:{groupId:this.group,deviceId:this.download.saved.deviceId,known},zip:Zip});
      engine.scanCatalog = async()=>({byPath,warnings:[]});
      engine.scanVault = async()=>({files:locals,errors:[]});
      engine.payload = version=>payloads.get(version)?.();
      const plan = await engine.latestPlan();
      for (const item of plan.items) {
        const candidates = versions[item.path].filter(e=>[item.version?.versionId,...(item.heads || [])].includes(e.versionId));
        const incoming = candidates.length===1 ? candidates[0] : null;
        rows.push({...item,version:incoming,versions:versions[item.path],status:incoming ? item.status : item.status==='fork'?'fork':'older',
          load:incoming?.op==='upsert'?payloads.get(incoming):null});
      }
      return {group:checked.group,digest,rows,mtime:Date.parse(checked.inventory.createdAt)};
    }
    async privateReview(name,raw,digest) {
      const packet = await this.readPrivate(name,raw,digest), rules = this.saved.rules || {};
      const rows = [], paths = new Set();
      for (const item of packet.sealed.items) {
        const path = item.files[0].path, sender = packet.sealed.sender;
        const rule = rules[path];
        if (!rule?.inbound.includes(sender)) { rows.push({path,status:'restricted'}); continue; }
        const files = [];
        for (const entry of item.files) {
          this.assertPath(entry.path);
          if (paths.has(normalize(entry.path))) throw Error('定向包包含相同目标路径。');
          paths.add(normalize(entry.path));
          const localHash = await this.hash(entry.path);
          files.push({entry,localHash});
        }
        const conflict = files.some(({entry,localHash})=>localHash===null ? !!this.saved.privateKnown?.[entry.path] :
          localHash!==entry.sha256 && localHash!==entry.baseSha256);
        rows.push({path,status:conflict?'private-conflict':'private',scope:item.scope,sender,files,rule,
          localHash:files[0].localHash,load:()=>ReviewSealed.decodeEntry(files[0].entry)});
      }
      if (!rows.length) rows.push({path:name,status:'not-addressed'});
      return {group:packet.groupId,digest,rows};
    }
    async inspect(path) {
      this.assertPath(path);
      const [,digest,name] = path.match(/\/([a-f0-9]{64})\/([^/]+)$/) || [];
      const isPrivate = path.startsWith(privateInbox+'/');
      if (!name || !OriginalDownloadDiscovery.sourceZipInfo(name) || path !== `${isPrivate ? privateInbox : inbox}/${digest}/${name}`)
        throw Error('只能审核插件收件区 ZIP。');
      const stat = await this.adapter.stat(path);
      if (stat?.type !== 'file' || stat.size>75*1024*1024) throw Error('收件 ZIP 不存在或过大。');
      const raw = new Uint8Array(await this.adapter.readBinary(path));
      if (await sha256(raw) !== digest) throw Error('收件 ZIP 已变化，请重新接收。');
      const result = await (isPrivate ? this.privateReview(name,raw,digest) : this.ordinary(name,raw,digest));
      result.path = path;
      const done = this.saved.progress?.[digest] || [];
      result.rows = result.rows.filter(row=>!done.includes(row.path));
      result.signature = JSON.stringify([result.group,result.digest,result.rows.map(row=>[row.path,row.status,row.localHash,row.version?.versionId,
        row.heads,row.sender,row.rule,row.files?.map(f=>[f.entry.path,f.localHash])])]);
      return result;
    }
    async backup(path,hash) {
      const match = /^(.*?)(\.[^/.]+)?$/.exec(path), stem=match[1], ext=match[2] || '';
      let dest, i=0;
      do { dest=stem+'（本机备份'+(i?` ${i}`:'')+'）'+ext; i++; this.assertPath(dest); }
      while (await this.adapter.exists(dest));
      const raw = await this.adapter.readBinary(path);
      if (await sha256(raw)!==hash) throw Error('原稿已变化，请重新审核。');
      const state = copy(this.saved);
      state.backups = {...state.backups,[dest]:hash};
      await this.persist(state);
      await OriginalContent.create(this.vault,dest,raw);
      if (await this.hash(dest)!==hash) throw Error('本机备份校验失败，原稿保留。');
    }
    async write(path,raw,expected,after) {
      if (await this.hash(path)!==expected) throw Error('本机文件已变化，请重新审核：'+path);
      const file = this.vault.getAbstractFileByPath(path);
      if (expected===null) await OriginalContent.create(this.vault,path,raw);
      else {
        if (!file || file.children) throw Error('无法定位目标文件：'+path);
        await OriginalContent.modify(this.vault,file,raw);
      }
      if (await this.hash(path)!==after) throw Error('文件写入校验失败：'+path);
    }
    async applyPrivate(row) {
      const {sender,path,scope,files} = row;
      const state = copy(this.saved), prior = state.rules[path];
      if (!state.peers?.[sender] || !prior?.inbound.includes(sender)) throw Error('此笔记接收权限已变化。');
      const protectedPaths = files.slice(1).map(f=>f.entry.path);
      state.rules[path] = {...prior,attachments:[...new Set([...prior.attachments,...protectedPaths])],
        scope:prior.scope ? scope.filter(id=>prior.scope.includes(id)) : scope};
      await this.persist(state);
      const written = [];
      try {
        for (const {entry,localHash} of files) {
          if (entry.sha256===localHash) continue;
          const before = localHash===null ? null : await this.adapter.readBinary(entry.path);
          if (before && await sha256(before)!==localHash) throw Error('文件已变化：'+entry.path);
          const raw = await ReviewSealed.decodeEntry(entry);
          written.push({entry,before,localHash});
          await this.write(entry.path,raw,localHash,entry.sha256);
        }
      } catch (error) {
        const failures=[];
        for (const {entry,before,localHash} of written.reverse()) {
          try {
            if (await this.hash(entry.path)!==entry.sha256) continue;
            if (before) await this.write(entry.path,before,entry.sha256,localHash);
            else await this.vault.delete(this.vault.getAbstractFileByPath(entry.path));
          } catch (_) { failures.push(entry.path); }
        }
        if (failures.length) throw Error(error.message+'。需检查写入撤回：'+failures.join('、'));
        throw error;
      }
    }
    async apply(plan,decisions) {
      return this.locked(async()=>{
        const latest = await this.inspect(plan.path);
        if (latest.signature!==plan.signature) throw Error('内容或接收设置已变化，请重新审核。');
        for (const row of latest.rows) {
          const choice = decisions.get(row.path);
          if (!choice) continue;
          if (!choices.includes(choice)) throw Error('审核处理方式无效。');
          if (choice!=='skip') {
            if (row.status==='private' && choice==='import') await this.applyPrivate(row);
            else if (mutable.has(row.status) && row.version) {
              if (choice==='backup' && row.localHash) await this.backup(row.path,row.localHash);
              if (this.exclusions().has(normalize(row.path))) throw Error('本机隐私范围已变化，请重新审核。');
              if (row.version.op==='delete') {
                if (choice!=='backup' || !row.localHash || await this.hash(row.path)!==row.localHash)
                  throw Error('删除前需要确认本机备份。');
                await this.vault.delete(this.vault.getAbstractFileByPath(row.path));
              } else await this.write(row.path,await row.load(),row.localHash,row.version.sha256);
            } else if (choice!=='import' || !['same','equivalent','absent'].includes(row.status)) throw Error('此条目只能取消导入。');
          }
          const state = copy(this.saved);
          if (choice!=='skip' && row.version) {
            const prior = state.ordinary?.[row.path] || {};
            const record = {head:row.version,history:[...new Map([...(prior.history || []),...row.versions].map(v=>[v.versionId,v])).values()],
              finalized:[...new Set([...(prior.finalized || []),...row.versions.map(v=>v.versionId)])]};
            state.ordinary = {...state.ordinary,[row.path]:record};
          }
          if (choice!=='skip' && row.status==='private') {
            state.privateKnown ||= {};
            for (const {entry} of row.files) state.privateKnown[entry.path] = {sha256:entry.sha256,sender:row.sender};
          }
          const done = state.progress?.[plan.digest] || [];
          state.progress = {...state.progress,[plan.digest]:[...done,row.path]};
          state.log = [...state.log || [],{file:latest.path.split('/').pop(),digest:plan.digest,path:row.path,action:choice,at:new Date().toISOString()}];
          await this.persist(state,plan.group);
        }
        const remaining = latest.rows.filter(row=>!(this.saved.progress?.[plan.digest] || []).includes(row.path));
        if (remaining.length) return {remaining:remaining.length};
        if (await this.hash(plan.path)!==plan.digest) throw Error('收件文件已变化，保留供检查。');
        const file = this.vault.getAbstractFileByPath(plan.path);
        if (!file || file.children) throw Error('无法定位收件文件，已保留。');
        await this.vault.delete(file);
        return {remaining:0};
      });
    }
  }
  const labels = {create:'新增', 'safe-update':'安全更新',same:'正文相同',equivalent:'正文等效',
    conflict:'冲突，请选择如何处理',fork:'版本链存在分歧或缺失', 'local-update':'本机正文有改动',
    'local-deleted':'本机已删除', 'delete-review':'删除待确认', 'delete-kept':'已保留本机文件',absent:'本机没有文件',
    older:'已有相同或更新的版本',restricted:'本机设置限制此项导入', private:'定向笔记及附件可以导入',
    'private-conflict':'定向正文或附件有冲突', 'not-addressed':'包生成时未向本机开放'};
  const defaultChoice = row => ['create','safe-update','same','equivalent','absent','private'].includes(row.status)?'import':
    ['restricted','older','private-conflict','not-addressed','local-deleted','delete-kept'].includes(row.status)?'skip':'';
  function dialog(plugin,title) {
    const modal = new OBS.Modal(plugin.app);
    Object.assign(modal.modalEl.style,{width:'min(96vw, 1100px)',maxHeight:'94vh',overflowY:'auto'});
    modal.contentEl.createEl('h3',{text:title});
    return modal;
  }
  function action(parent,label,run) {
    const button = parent.createEl('button',{text:label});
    button.addEventListener('click',async()=>{
      if (button.disabled) return;
      button.disabled = true;
      try { await run(); } catch (error) { new OBS.Notice(error.message,8000); }
      finally { button.disabled = false; }
    });
    return button;
  }
  async function showDiff(context,row) {
    const modal = dialog(context.plugin,'本机原文与增量包正文');
    if (await context.hash(row.path)!==row.localHash) throw Error('原文已变化，请刷新审核。');
    if ((await context.adapter.stat(row.path))?.size>2*1024*1024 || row.version?.size>2*1024*1024)
      throw Error('正文超过对照窗口可显示的大小。');
    const old = row.localHash===null?'':text(await context.adapter.readBinary(row.path));
    const incoming = row.load ? text(await row.load()) : '';
    const grid = modal.contentEl.createDiv();
    Object.assign(grid.style,{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:'0 12px'});
    grid.createEl('strong',{text:'本机原文'});
    grid.createEl('strong',{text:'增量包正文'});
    try {
      for (const line of OriginalOverlap.vrLineDiff(old,incoming)) {
        const left=grid.createEl('div',{text:line.a===null?'':line.text || ' '});
        const right=grid.createEl('div',{text:line.b===null?'':line.text || ' '});
        for (const cell of [left,right]) Object.assign(cell.style,{whiteSpace:'pre-wrap',overflowWrap:'anywhere'});
        if (line.type==='remove') Object.assign(left.style,{color:'var(--text-error)',textDecoration:'line-through'});
        if (line.type==='add') right.style.color='var(--text-error)';
      }
    } catch (_) {
      grid.createEl('pre',{text:old}).style.whiteSpace='pre-wrap';
      grid.createEl('pre',{text:incoming}).style.whiteSpace='pre-wrap';
    }
    action(modal.contentEl,'关闭',()=>modal.close());
    modal.open();
  }
  function reviewModal(context, initial, after) {
    const modal = dialog(context.plugin,'审核增量包'), view=modal.contentEl;
    view.createEl('p',{text:initial.path.split('/').pop()});
    const status=view.createEl('p'), toolbar=view.createDiv(), body=view.createDiv();
    let plan=initial, selections, order, decisions, key='name', direction=1;
    const paint = () => {
      body.empty();
      order = plan.rows.map((row,i)=>i).sort((a,b)=>direction*(key==='name'?
        plan.rows[a].path.localeCompare(plan.rows[b].path,'zh-CN',{numeric:true}):
        (plan.rows[a].version?.mtimeMs || plan.mtime || 0)-(plan.rows[b].version?.mtimeMs || plan.mtime || 0)));
      for (const i of order) {
        const row=plan.rows[i], section=body.createEl('section');
        Object.assign(section.style,{padding:'8px',margin:'8px 0',border:'1px solid var(--background-modifier-border)'});
        const toggle=section.createEl('button',{text:row.path});
        const update=()=>{
          toggle.style.color=selections.selected.has(i)?'var(--text-accent)':'var(--text-muted)';
          toggle.setAttribute('aria-pressed',String(selections.selected.has(i)));
        };
        toggle.setAttribute('data-review-index',String(i));
        update();
        toggle.addEventListener('click',event=>{
          selections.toggle(i,!selections.selected.has(i),!!event.shiftKey,order);
          for (const button of body.querySelectorAll('[data-review-index]')) {
            const checked=selections.selected.has(Number(button.getAttribute('data-review-index')));
            button.style.color=checked?'var(--text-accent)':'var(--text-muted)';
            button.setAttribute('aria-pressed',String(checked));
          }
        });
        const details=section.createEl('details');
        details.style.marginLeft='20px';
        details.createEl('summary',{text:'详细内容与处理方式'});
        details.createEl('p',{text:labels[row.status] || row.status});
        const date=row.version?.mtimeMs || plan.mtime;
        details.createEl('p',{text:date?new Date(date).toLocaleString():'时间未提供'});
        if (row.files?.length>1) details.createEl('p',{text:`附件 ${row.files.length-1} 个`});
        if ((row.load || row.version?.op==='delete') && markdown(row.path) && row.localHash)
          action(details,'查看原文',()=>showDiff(context,row));
        const select=details.createEl('select');
        select.setAttribute('aria-label','处理方式');
        for (const [value,label] of [['','请选择'],['import','导入'],['backup','备份导入'],['skip','取消导入']]) {
          if (value==='import' && !(defaultChoice(row)==='import' || row.version?.op==='upsert' && mutable.has(row.status))) continue;
          if (value==='backup' && !(row.localHash && mutable.has(row.status) && row.version)) continue;
          select.createEl('option',{value,text:label});
        }
        select.value=decisions.get(row.path) || '';
        select.addEventListener('change',()=>decisions.set(row.path,select.value));
      }
    };
    const reset = (prior=new Map()) => {
      selections=OriginalBatch.selection(plan.rows.length);
      decisions=new Map(plan.rows.map((row,i)=>{
        const old=prior.get(row.path);
        if (!old || old.selected) selections.selected.add(i);
        const choice=old?.status===row.status ? old.choice : defaultChoice(row);
        return [row.path,choice];
      }));
      status.textContent=`可导入 ${plan.rows.filter(row=>defaultChoice(row)==='import').length} 项 · 待处理 ${plan.rows.length} 项`;
      paint();
    };
    action(toolbar,'全选',()=>{selections.all(true);paint();});
    action(toolbar,'反选',()=>{selections.invert();paint();});
    for (const [value,label] of [['name','文件名排序'],['time','时间排序']]) action(toolbar,label,()=>{
      if (key===value) direction=-direction; else {key=value;direction=1;}
      selections.resetAnchor();paint();
    });
    action(toolbar,'刷新',async()=>{
      const prior=new Map(plan.rows.map((row,i)=>[row.path,{status:row.status,selected:selections.selected.has(i),choice:decisions.get(row.path)}]));
      plan=await BatchRuntime.progress(context.plugin,'正在刷新审核内容',()=>context.inspect(plan.path));reset(prior);
    });
    action(toolbar,'确认导入',async()=>{
      const chosen=new Map([...selections.selected].map(i=>[plan.rows[i].path,decisions.get(plan.rows[i].path)]));
      if ([...chosen.values()].some(choice=>!choice)) throw Error('请展开有冲突的条目并选择处理方式。');
      if (!chosen.size && plan.rows.length) throw Error('请勾选需要处理的条目。');
      const result=await BatchRuntime.progress(context.plugin,'正在复核并处理所选条目',()=>context.apply(plan,chosen));
      if (!result.remaining) {modal.close();await after();}
      else {plan=await context.inspect(plan.path);reset();}
    });
    action(toolbar,'关闭',()=>modal.close());
    reset();modal.open();return modal;
  }
  function input(parent,label) {const field=parent.createEl('label',{text:label});return field.createEl('input',{type:'text'});}
  const ids = value => value.split(/[，,\s]+/).filter(Boolean);
  function open(plugin) {
    const context=plugin.reviewContext(), modal=dialog(plugin,'普通审核、冲突和隐私定向开放验证'), view=modal.contentEl;
    const status=view.createEl('p'), box=view.createDiv();
    let list;
    const refresh=async()=>{
      const rows=await BatchRuntime.progress(plugin,'正在读取实验收件区',()=>context.boxes());
      box.empty();list=BatchRuntime.list(box,rows,{selected:false});
      status.textContent=`收件区有 ${rows.length} 个增量包。`;
    };
    action(view,'刷新收件列表',refresh);
    action(view,'审核所选 ZIP',async()=>{
      const rows=list?.selected() || [];
      if (rows.length!==1) throw Error('请选择一个收件 ZIP 进行审核。');
      const plan=await BatchRuntime.progress(plugin,'正在比对收件 ZIP 和本机文件',()=>context.inspect(rows[0].path));
      reviewModal(context,plan,refresh);
    });
    action(view,'添加外部定向 ZIP',()=>{
      const picker=document.createElement('input');
      picker.type='file';picker.accept='.zip';picker.hidden=true;
      picker.addEventListener('change',async()=>{
        const file=picker.files?.[0];picker.remove();if (!file) return;
        try {await BatchRuntime.progress(plugin,'正在核验定向 ZIP',()=>context.locked(()=>context.stagePrivate(file)));await refresh();}
        catch (error) {new OBS.Notice(error.message,8000);}
      });
      picker.addEventListener('cancel',()=>picker.remove());
      document.body.appendChild(picker);picker.click();
    });
    const privacy=view.createEl('details');privacy.createEl('summary',{text:'定向开放设置'});
    const myCard=input(privacy,'本机设备名片');myCard.readOnly=true;
    action(privacy,'显示本机名片',async()=>{myCard.value=(await context.local()).publicId;});
    const card=input(privacy,'已核对的对端设备名片');
    action(privacy,'登记对端名片',async()=>{status.textContent='已登记 '+await context.locked(()=>context.trust(card.value.trim()));});
    const note=input(privacy,'笔记相对路径');
    const inbound=input(privacy,'允许更新的设备 ID');
    const outbound=input(privacy,'定向开放的设备 ID');
    const attachments=input(privacy,'附件相对路径（多个路径用分号隔开）');
    action(privacy,'读取本机规则',()=>{
      const rule=context.saved.rules?.[note.value.trim()];
      inbound.value=(rule?.inbound || []).join(', ');outbound.value=(rule?.outbound || []).join(', ');
      attachments.value=(rule?.attachments || []).join('; ');
    });
    action(privacy,'保存规则',async()=>{
      await context.locked(()=>context.setRule(note.value.trim(),{inbound:ids(inbound.value),outbound:ids(outbound.value),
        attachments:attachments.value.split(/[；;]/).map(s=>s.trim()).filter(Boolean)}));
      status.textContent='已保存本机定向开放规则。';
    });
    action(privacy,'生成定向 ZIP',async()=>{
      status.textContent=await BatchRuntime.progress(plugin,'正在生成加密定向 ZIP',()=>context.locked(()=>context.exportPrivate(note.value.trim())));
    });
    action(view,'关闭',()=>modal.close());
    modal.open();void refresh().catch(error=>new OBS.Notice(error.message,8000));return modal;
  }
  return {Context,open,reviewModal};
})();

const runDesktopReviewFixture = DesktopPackRuntime.Context.prototype.run;
DesktopPackRuntime.Context.prototype.run = async function () {
  if (this.plugin.reviewContext().exclusions().has(NOTE.normalize('NFC').toLowerCase()))
    throw Error('实验笔记已受限，请使用定向 ZIP。');
  return runDesktopReviewFixture.call(this);
};

const PassedDownloadPlugin = module.exports;
module.exports = class ReviewDiagnosticPlugin extends PassedDownloadPlugin {
  reviewContext() {return this._review917 ||= new ReviewExperiment.Context(this);}
  async exportArchive() {
    if (this.reviewContext().exclusions().has(NOTE.normalize('NFC').toLowerCase())) throw Error('实验笔记已受限，请使用定向 ZIP。');
    return super.exportArchive();
  }
  async writeOriginalMarkdown(path, bytes) {
    if (this.reviewContext().exclusions().has(path.normalize('NFC').toLowerCase())) throw Error('实验笔记已受限，请使用定向 ZIP。');
    return super.writeOriginalMarkdown(path,bytes);
  }
  async writeMarkdown(path, text) {
    if (this.reviewContext().exclusions().has(path.normalize('NFC').toLowerCase())) throw Error('实验笔记已受限，请使用定向 ZIP。');
    return super.writeMarkdown(path,text);
  }
  batchContext() {
    const context=super.batchContext();
    if (!context.reviewExclusions) {
      const excluded=context.excluded.bind(context);
      context.excluded=()=>new Set([...excluded(),...this.reviewContext().exclusions()]);
      context.reviewExclusions=true;
    }
    return context;
  }
  async onload() {
    await super.onload();
    this.addCommand({id:'open-content-review-diagnostic',name:'拆分排查：普通审核、冲突和隐私定向开放',callback:()=>ReviewExperiment.open(this)});
  }
};
