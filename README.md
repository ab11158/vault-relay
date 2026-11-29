# Vault Relay Mix 纯 Markdown 预扫实验

在两个专用测试库中皆可手动安装本实验插件。实验插件沿用 Vault Relay Mix 的 ID，便于在同一社区目录条目下比较预扫结果。

1. 在发送库根目录创建 `Vault Relay MD 实验.md`，写入任意测试内容。
2. 在命令面板执行「纯 MD 实验：导出笔记变更」。库根目录会生成 `Vault Relay MD 实验-传输.md`。再次导出时只有正文改变才会更新这个文件。传输的是变更笔记的完整 Markdown 正文。
3. 执行「纯 MD 实验：打开百度网盘上传或下载」。在百度网盘网页或客户端手动上传这个 `.md`，再在接收设备上下载。
4. 在接收库执行「纯 MD 实验：选择下载的 MD 并直接导入」，选中下载文件。第一次导入会创建固定的 `Vault Relay MD 实验.md`。改动正文、重新导出并传输后，再次导入会直接更新该笔记。正文相同则跳过。所选文件名不会改变写入目的地。

社区预扫在 Vault Relay Mix 管理页点 `Review branch`，填写 `codex/md-only-preview`，再点 `Run preview scan`。