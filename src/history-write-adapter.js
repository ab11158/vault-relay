// 9.15.0 validates history publication and backup-before-overwrite on generated fixtures.
const HistoryWriteRuntime = (() => {
  const OBS = require('obsidian');
  const ROOT = 'VaultRelay-Transfer/review-9.15.0';
  const NOTE = '历史写入实验.md';
  const ZIP_NAME = /^\d{8}T\d{9}Z__vr-9015000000000000__\d{8}__[a-f0-9]{8}\.zip$/;
  const FIRST = '实验历史版本\n';
  const SECOND = '实验分支版本\n';
  const LOCAL = '等待备份的本机实验原稿\n';
  const MERGED = '实验合并版本\n';

  class Context extends DesktopPackRuntime.Context {
    constructor(plugin) {
      super(plugin);
      if (!OBS.Platform.isDesktopApp) throw Error('请在电脑测试库运行。');
      this.disk = loadOriginalTempStage();
      this.root = ROOT + '/' + loadOriginalHelpers().uid();
      this.state = {
        groupId: 'vg-9015000000000000', deviceId: 'vr-9015000000000000',
        displayName: 'Windows history test', seq: 0, known: {}, schedule: {}
      };
    }

    dirs() { return {content: this.absolute(this.root + '/content')}; }
    notePath(relative) {
      if (relative !== NOTE) throw Error('实验只允许写入独立测试笔记');
      return this.root + '/' + NOTE;
    }

    vaultFile(relative) { return this.absolute(this.notePath(relative)); }

    noteDigest(relative) {
      const target = this.vaultFile(relative);
      const {fs, sha} = this.disk;
      return fs.existsSync(target) ? sha(fs.readFileSync(target)) : null;
    }

    approvedArtifact(target) {
      const {path} = this.disk;
      const name = path.basename(target);
      const parent = ZIP_NAME.test(name) ? 'content' : name === 'local-original.bin' ? 'backups' : null;
      if (!parent) throw Error('实验文件类型无效');
      const relative = this.root + '/' + parent + '/' + name;
      if (target !== this.absolute(relative)) throw Error('实验写入目标无效');
      return relative;
    }

    async writeArtifact(target, bytes) {
      const relative = this.approvedArtifact(target);
      const {fs, sha, stageTemporary} = this.disk;
      const adapter = this.vault.adapter;
      const digest = sha(bytes);
      if (typeof adapter.writeBinary !== 'function') throw Error('当前知识库没有二进制写入接口');
      const guard = temp => {
        const suffix = temp.slice(target.length);
        if (!temp.startsWith(target) || !/^\.partial-[a-f0-9]{32}$/.test(suffix) ||
            this.absolute(relative + suffix) !== temp) throw Error('临时文件路径无效');
        return relative + suffix;
      };
      await stageTemporary(target, bytes, async (temp, body) => {
        const data = new Uint8Array(body);
        await adapter.writeBinary(guard(temp), data.buffer);
      }, temp => {
        guard(temp);
        if (sha(fs.readFileSync(temp)) !== digest) throw Error('临时文件校验失败');
        this.approvedArtifact(target);
        fs.linkSync(temp, target);
      }, guard);
      this.approvedArtifact(target);
      if (sha(fs.readFileSync(target)) !== digest) throw Error('写入文件回读校验失败');
      return digest;
    }

    async privateBackup(path, expected) {
      const {fs, sha} = this.disk;
      const original = fs.readFileSync(this.vaultFile(path));
      if (sha(original) !== expected) throw Error('备份前实验原稿已更改');
      const target = this.absolute(this.root + '/backups/local-original.bin');
      await this.writeArtifact(target, original);
      return target;
    }

    async readPack(target) {
      const {fs, path, sha} = this.disk;
      const relative = this.approvedArtifact(target);
      if (!ZIP_NAME.test(path.basename(target))) throw Error('历史 ZIP 名称无效');
      const bytes = fs.readFileSync(target);
      const pack = await OriginalContent.read(bytes, this.state.groupId);
      const m = pack.manifest;
      const suffix = '__' + m.originDeviceId + '__' + String(m.originSeq).padStart(8,'0') + '__' + m.packId.slice(0,8) + '.zip';
      if (!relative.endsWith(suffix) || pack.sha256 !== sha(bytes)) throw Error('历史 ZIP 名称或校验值不匹配');
      return pack;
    }

    async scanCatalog() {
      const {fs, path} = this.disk;
      const directory = this.dirs().content;
      const packages = [], byPath = Object.create(null), warnings = [];
      if (!fs.existsSync(directory)) return {packages, byPath, warnings};
      for (const name of fs.readdirSync(directory)) {
        if (!ZIP_NAME.test(name)) continue;
        try {
          const {manifest} = await this.readPack(path.join(directory,name));
          packages.push(manifest);
          for (const entry of manifest.entries) (byPath[entry.path] ||= []).push(entry);
        } catch (error) { warnings.push(error.message); }
      }
      return {packages, byPath, warnings};
    }

    async run() {
      const {fs, path, sha} = this.disk;
      // A new context owns a fresh directory. Never reuse an experiment directory.
      fs.mkdirSync(this.absolute(ROOT), {recursive: true});
      fs.mkdirSync(this.absolute(this.root));
      const publish = loadHistoryWriters().bind(this);
      const first = await publish([{path: NOTE, bytes: Buffer.from(FIRST)}], {kind: 'history-seed'});
      const branch = await publish([{path: NOTE, bytes: Buffer.from(SECOND)}], {kind: 'first-join-branch'});
      const base = first.entries[0];
      const merged = await publish([{
        path: NOTE, bytes: Buffer.from(MERGED), parentVersionId: base.versionId,
        baseSha256: base.sha256, mergeParents: [branch.entries[0].versionId]
      }], {kind: 'manual-merge'});
      const mergedPack = await this.readPack(path.join(this.dirs().content, merged.pack));
      const mergedEntry = mergedPack.manifest.entries[0];
      const imported = await mergedPack.zip.file(mergedEntry.payload).async('nodebuffer');
      const local = Buffer.from(LOCAL);
      await OriginalContent.create(this.vault, this.notePath(NOTE), local);
      const backup = await loadHistoryImport().call(this, NOTE, imported, sha(local));
      return {first, branch, merged, backup, root: this.root};
    }
  }

  function open(plugin) {
    const modal = new OBS.Modal(plugin.app);
    const content = modal.contentEl;
    content.createEl('h3', {text: 'Windows 历史 ZIP 与原稿备份验证'});
    if (OBS.Platform.isDesktopApp) {
      const status = content.createEl('p', {text: '将在知识库内新建实验目录和实验笔记。'});
      const list = content.createDiv();
      const button = content.createEl('button', {text: '生成并验证实验文件'});
      button.type = 'button';
      button.addEventListener('click', async () => {
        if (button.disabled) return;
        button.disabled = true;
        try {
          const result = await BatchRuntime.progress(plugin, '正在验证历史 ZIP、备份和覆盖写入', () => new Context(plugin).run());
          const now = Date.now();
          list.empty();
          BatchRuntime.list(list, [
            ...[[result.first,'历史版本'],[result.branch,'分支版本'],[result.merged,'合并版本']].map(([pack, detail]) =>
              ({name: pack.pack, mtime: now, detail, path: result.root + '/content/' + pack.pack})),
            {name: 'local-original.bin', mtime: now, detail: '已校验覆盖前的本机原稿', path: result.root + '/backups/local-original.bin'},
            {name: NOTE, mtime: now, detail: '已覆盖为合并版本', path: result.root + '/' + NOTE}
          ]);
          status.textContent = '验证完成。' + result.root;
        } catch (error) { status.textContent = error.message; }
        finally { button.disabled = false; }
      });
    } else content.createEl('p', {text: '请在电脑测试库运行。'});
    modal.open();
  }
  return {Context, open};
})();

const PassedDesktopPackPlugin = module.exports;
module.exports = class HistoryWriteTestPlugin extends PassedDesktopPackPlugin {
  async onload() {
    await super.onload();
    this.addCommand({id: 'open-history-write-diagnostic', name: '拆分排查：Windows 历史 ZIP 与原稿备份验证',
      callback: () => HistoryWriteRuntime.open(this)});
  }
};
