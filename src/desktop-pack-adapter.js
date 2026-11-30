// Diagnostic wiring for the original Windows normal pack generation loop.
const DesktopPackRuntime = (() => {
  const OBS = require('obsidian');
  const ROOT = 'VaultRelay-Transfer/review-9.14.0/content';
  const NAME = /^\d{8}T\d{9}Z__vr-[a-z0-9]{16,64}__\d{6,12}__[a-f0-9]{8}\.zip$/;
  const PARTIAL = /^\.partial-[a-f0-9]{32}$/;

  function desktop() {
    if (!OBS.Platform.isDesktopApp) throw Error('请在电脑测试库运行。');
  }

  const contexts = new WeakMap();

  class Context {
    constructor(plugin) {
      this.plugin = plugin;
      this.vault = plugin.app.vault;
      this.clock = Date.now;
      this.zip = Zip;
      this.state = {
        groupId: 'vg-9014000000000000', deviceId: 'vr-9014000000000000',
        displayName: 'Windows ZIP test', seq: 0, known: {}, schedule: {}
      };
    }

    guard(relative) {
      OriginalBatch.assertContent(this.vault, relative);
      OriginalOverlap.physical(this.plugin, relative);
    }

    absolute(relative) {
      this.guard(relative);
      const {fs, path} = this.disk;
      const adapter = this.vault.adapter;
      const base = fs.realpathSync(adapter.getBasePath?.() || adapter.basePath);
      const full = path.resolve(base, ...relative.split('/'));
      if (!full.startsWith(base + path.sep)) throw Error('路径超出当前知识库');
      return full;
    }

    vaultFile(relative) {
      if (relative !== NOTE) throw Error('只能读取固定实验笔记');
      return this.absolute(relative);
    }

    dirs() { return {content: this.absolute(ROOT)}; }

    async persist() {
      // The diagnostic state lives only for the current plugin instance.
    }

    async readPack(file) {
      const {path, fs} = this.disk;
      const name = path.basename(file);
      if (!NAME.test(name) || file !== this.absolute(ROOT + '/' + name)) throw Error('ZIP 路径无效');
      return OriginalContent.read(fs.readFileSync(file), this.state.groupId);
    }

    async publishPack(target, bytes) {
      const {fs, path, sha, stageTemporary} = this.disk;
      const name = path.basename(target), relative = ROOT + '/' + name;
      if (!NAME.test(name) || target !== this.absolute(relative)) throw Error('ZIP 路径无效');
      const adapter = this.vault.adapter;
      if (typeof adapter.writeBinary !== 'function') throw Error('当前知识库没有二进制写入接口');
      const expected = sha(bytes);
      const guardTemp = temp => {
        const suffix = temp.slice(target.length);
        if (!temp.startsWith(target) || !PARTIAL.test(suffix)) throw Error('临时路径无效');
        const candidate = relative + suffix;
        if (this.absolute(candidate) !== temp) throw Error('临时路径已变化');
        return candidate;
      };
      const checkExisting = () => {
        if (this.absolute(relative) !== target) throw Error('ZIP 路径已变化');
        const existing = fs.lstatSync(target, {throwIfNoEntry: false});
        if (!existing) return false;
        if (!existing.isFile() || existing.size !== bytes.length || sha(fs.readFileSync(target)) !== expected)
          throw Error('同名 ZIP 内容不同，已保留原文件');
        return true;
      };
      if (checkExisting()) return expected;
      let published = false;
      try {
        await stageTemporary(target, bytes, async (temp, body) => {
          const tempRelative = guardTemp(temp);
          const data = new Uint8Array(body);
          await adapter.writeBinary(tempRelative, data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
        }, temp => {
          guardTemp(temp);
          const actual = fs.readFileSync(temp);
          if (actual.length !== bytes.length || sha(actual) !== expected) throw Error('临时 ZIP 回读校验失败');
          if (checkExisting()) return;
          try {
            // Both names point at the same verified bytes. Creating the final name cannot replace an existing file.
            fs.linkSync(temp, target);
            published = true;
          } catch (error) {
            if (error.code === 'EEXIST' && checkExisting()) return;
            throw error;
          }
        }, guardTemp);
      } catch (error) {
        if (!published || !checkExisting()) throw error;
        this.cleanupWarning = 'ZIP 已生成，临时文件清理失败：' + error.message;
      }
      return expected;
    }

    async run() {
      desktop();
      if (this.running) throw Error('正在生成实验 ZIP');
      this.running = true;
      this.cleanupWarning = '';
      try {
        this.disk ||= loadOriginalTempStage();
        const {fs, sha} = this.disk;
        const file = this.vault.getAbstractFileByPath(NOTE);
        if (!file || file.children) throw Error('请先在测试库根目录创建「' + NOTE + '」。');
        const source = this.vaultFile(NOTE);
        const stat = fs.statSync(source);
        if (!stat.isFile() || stat.size > MAX_NOTE) throw Error('实验笔记必须是 2 MiB 以内的普通文件');
        const bytes = fs.readFileSync(source);
        if (bytes.length > MAX_NOTE) throw Error('实验笔记超过 2 MiB');
        const old = this.state.known[NOTE];
        const digest = sha(bytes);
        if (old?.sha256 === digest) return {rows: [], message: '实验笔记没有变化。'};
        const entry = {path: NOTE, op: 'upsert', size: bytes.length, sha256: digest, mtime: stat.mtimeMs,
          baseSha256: old?.sha256 || null, parentVersionId: old?.versionId || null};
        const summary = await loadDesktopPack(this.disk).call(this, [[entry]], {written: 0, files: 0, packages: []});
        return {rows: summary.packages.map(name => ({name, path: ROOT + '/' + name, mtime: this.clock(),
          detail: '已校验 ZIP 清单与正文，登记实验版本 ' + this.state.seq + '。位置：' + ROOT + '/' + name})),
          message: this.cleanupWarning || 'ZIP 已生成并完成版本登记。'};
      } finally {
        this.running = false;
      }
    }
  }

  function button(parent, label, action) {
    const b = parent.createEl('button', {text: label});
    b.type = 'button';
    b.addEventListener('click', () => void Promise.resolve().then(action).catch(e => new OBS.Notice(e.message, 7000)));
    return b;
  }

  function open(plugin) {
    const modal = new OBS.Modal(plugin.app);
    const content = modal.contentEl;
    Object.assign(modal.modalEl.style, {width: 'min(94vw, 1000px)', maxHeight: '90vh'});
    Object.assign(content.style, {overflowY: 'auto', maxHeight: '82vh'});
    content.createEl('h3', {text: 'Windows 普通增量 ZIP 写入验证'});
    if (OBS.Platform.isDesktopApp) {
      if (!contexts.has(plugin)) contexts.set(plugin, new Context(plugin));
      const context = contexts.get(plugin);
      content.createEl('p', {text: '在测试库根目录准备「' + NOTE + '」。生成的 ZIP 会留在库内实验目录，版本记录仅在本次启用期间用于测试。'});
      const status = content.createEl('p', {text: '等待生成。'});
      const list = content.createDiv();
      const generate = button(content, '生成并校验实验 ZIP', async () => {
        if (generate.disabled) return;
        generate.disabled = true;
        try {
          status.textContent = '正在生成并校验 ZIP。';
          const result = await BatchRuntime.progress(plugin, '正在写入并校验普通增量 ZIP', () => context.run());
          if (result.rows.length) {
            list.empty();
            BatchRuntime.list(list, result.rows);
          }
          status.textContent = result.message;
        } catch (error) {
          status.textContent = error.message;
        } finally {
          generate.disabled = false;
        }
      });
    } else {
      content.createEl('p', {text: '请在电脑测试库运行。'});
    }
    button(content, '关闭', () => modal.close());
    modal.open();
    return modal;
  }
  return {Context, open, ROOT};
})();

const PassedTemporaryStagePlugin = module.exports;
module.exports = class DesktopPackTestPlugin extends PassedTemporaryStagePlugin {
  async onload() {
    await super.onload();
    this.addCommand({id: 'open-desktop-pack-diagnostic', name: '拆分排查：Windows 普通增量 ZIP 写入验证',
      callback: () => { DesktopPackRuntime.open(this); }});
  }
};
