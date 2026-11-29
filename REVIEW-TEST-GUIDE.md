# Vault Relay Mix 9.0.0 精简排查版

本版只测试单篇 Markdown 的 ZIP 导出、手动传输、选择 ZIP 直接导入，以及已逐步加入的原版清单、签名、公共资料读取、内层 ZIP 读取和正文写入代码。公共资料仅保存为隔离的实验记录，不会加入真实群组、授予信任或修改真实隐私规则。

完整的控制台、下载目录扫描、审核页、冲突处理、历史恢复、受限笔记加密及实际群组管理尚未加入。没有审核弹窗，选择测试 ZIP 后会直接处理笔记；同路径不同正文会被替换，相同正文跳过。不要用本版处理实际同步包或实际受限笔记。

## 测试步骤

1. 在两个测试知识库中安装本版 `main.js` 和 `manifest.json`，均启用 Vault Relay Mix。
2. 在发送库根目录新建 `Vault Relay MD 实验.md`，写入任意测试正文。
3. 打开 Obsidian 命令面板，执行 `ZIP 实验：导出笔记变更`，生成 `Vault Relay MD 实验-传输.zip`。
4. 用微信、网盘或其他方式传递该 ZIP。`ZIP 实验：打开百度网盘上传或下载` 仅打开百度网页，上传下载仍由用户操作。
5. 在接收库执行 `ZIP 实验：选择下载的 ZIP 并直接导入`，选中新生成的测试 ZIP，核对正文。
6. 重新导入相同包，确认正文相同会跳过；修改发送端正文后重新导出并导入，确认同路径正文更新。
7. 空笔记继续使用已批准的 0.9.0 读取路线，非空笔记使用原版内层 ZIP 读取器和正文写入器。此例外与 0.10.0 一致。

导出固定为上述单篇笔记；导入支持测试 ZIP 中的一篇有效 Markdown 相对路径，父目录须已存在。笔记上限 2 MiB、外层 ZIP 上限 4 MiB、实验清单上限 16 KiB，与 0.10.0 一致。目标配置目录、绝对路径及越界路径保持保护。

安装后仍显示 Vault Relay Mix，入口位于命令面板，命令名称保留 0.10.0 的“ZIP 实验”字样，以保持运行代码一致。

## 已有设置

使用原插件 ID 会读取该 ID 已保存的数据。本版启动不会自动保存，导出和导入只增加或更新 `signedIdentityExperiment`、`lastImportedSync`、`sharedInfoExperiment` 实验字段，保留其他已有设置。本版不会维护完整 8.x 同步状态，因此应使用测试知识库；已有正式数据留在原完整版本中。

## 代码来源与正式扫描

运行 `main.js` 和运行源代码、依赖、构建脚本与 [Markdown Note Relay 0.10.0](https://github.com/ab11158/markdown-note-relay/releases/tag/0.10.0) 完全一致。本次只改变安装清单身份、版本与说明，并增加回归检查。另一条目的通过不能代替本条目的正式扫描。

完整原版保留在 [8.7.5 Release](https://github.com/ab11158/vault-relay/releases/tag/8.7.5) 和 [原始源码提交](https://github.com/ab11158/vault-relay/tree/012634fc94dd4224ee7fe73a8c03bf2653a5d52e)。后续分块加入实际原代码，每版等待正式结果。仓库保留的 8.x 使用说明属于历史完整版本，不代表本精简版本已具备这些功能。

- [REVIEW-BASELINE.json](REVIEW-BASELINE.json)：0.10.0 基准、完整原版保留位置及未改动文件的 SHA-256。
- [ORIGINAL-SYNC-SOURCE.json](ORIGINAL-SYNC-SOURCE.json)：35 段原版代码的位置和校验值。
- [RELEASE-9.0.0.md](RELEASE-9.0.0.md)：本次变动与验证范围。

构建与验证：

```text
node scripts/build.cjs
node --check main.js
node scripts/check-original.cjs <8.7.5 main.js 的本地路径>
node tests/run.cjs
git diff --check
```

自动检查验证构建可复现、运行文件与 0.10.0 一致、原版摘录未改动、桌面和无 Node 全局对象的移动环境模拟，以及原 ID 下的设置保留和目标路径保护。真机互测及原社区条目的正式扫描结果另行确认。
