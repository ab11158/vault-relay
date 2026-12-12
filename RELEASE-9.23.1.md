# Vault Relay Mix 9.23.1

## Data Mix 更新

- 窄屏编辑时，每篇笔记的标题与操作按钮显示在同一行。标题超出可用宽度时显示省略号。分类内的笔记略微缩进，子分类中的笔记再缩进一点。
- 拖动标题或拖动柄至列表可见区域的上边缘或下边缘时自动滚动。插入线随落点更新，可以把笔记拖到另一屏的分类或子分类。
- 在笔记旁展开「详细内容与编辑」，通过「分类」下拉框选择已有分类、子分类或「未分类」。点击「保存」更新笔记属性和总目录。

## 安装或升级

在 Obsidian「设置 → 第三方插件 → 浏览」搜索 **Vault Relay Mix** 并安装。已安装时点击「检查更新」。

手动安装时，将 `Vault-Relay-Mix-9.23.1.zip` 内的 `main.js`、`manifest.json` 和 `styles.css` 解压到知识库的 `.obsidian/plugins/vault-relay-mix/`。保留 `data.json` 和知识库文件。替换文件后，退出并重新打开 Obsidian，在第三方插件列表确认显示 `9.23.1`。从旧插件 ID 迁移请参照 `USER-GUIDE.md`。

## 验证和复测

- `node tests/run.cjs` 完整回归通过。`node tests/verify-drag-dom.cjs` 在 Windows、Android 和 iPad 浏览器模拟环境通过，覆盖下拉选择及保存、缩进、窄屏标题、滚动和插入线。
- Windows Obsidian 1.13.6 独立测试库安装验证通过。已核对分类下拉框保存、鼠标拖到弹窗底边自动滚动、插入线更新及跨分类拖入子分类。Android、iPhone／iPad 实际 Obsidian 的触屏操作待真机复测。
- 可用 `tests/fixtures/Folder/` 中的虚构笔记，加入足够多的样本让编辑列表超过一屏。长按标题或拖动柄后移至列表底边，停留时应继续滚动。看到插入线后松手，再展开该笔记详情，核对下拉框中的分类并保存。
