# Vault Relay Mix 9.23.0

## 本版更新

- Data Mix 改为紧凑列表，笔记不再套卡片边框，保留小型勾选控件。分类及笔记标题旁显示「详细内容与编辑」，展开区位于对应条目下方。
- Data Mix 只保留「上移／下移」。在分类标题旁可直接增加或删除子分类；删除分类不会删除笔记，受影响的笔记回到「未分类」。Table Mix 原有层级按钮保持不变。
- Data Mix 拖标题或拖动柄时显示插入线。落在笔记前后会进入该笔记的分类，落在分类行可直接拖入，包括空分类、折叠分类和子分类。左右偏移不参与层级判断。
- 修复实时预览下 Obsidian 原生区块编辑图标遮挡总目录「编辑」按钮的问题。保留笔记工具栏的插入附件、生成或编辑 Table Mix、页面缩放和一般设置。

## 安装或升级

下载 `Vault-Relay-Mix-9.23.0.zip`，把 `main.js`、`manifest.json`、`styles.css` 放在知识库的 `.obsidian/plugins/vault-relay-mix/` 中，重新载入插件。升级只替换这三个文件，不删除 `data.json` 或知识库内容。从旧插件 ID 迁移时请按 `USER-GUIDE.md` 中的迁移说明处理。

## 实际核对与复测

- 完整自动回归 `node tests/run.cjs` 已通过；定向 `node tests/verify-drag-dom.cjs` 在 Windows、Android、iPad 浏览器模拟下通过。Android、iPhone／iPad 实际 Obsidian 的触屏拖动仍待真机复测。
- 在 Windows Obsidian 1.13.6 的独立测试库中核对了实时预览编辑入口、列表和详情布局、实际鼠标拖动多选标题的跨分类插入线、保存后 A／B 笔记属性、增加／删除子分类、笔记工具栏及 Table Mix 方向按钮。
- 可重复使用 `tests/fixtures/Folder/` 里的四篇虚构笔记：在测试库打开 A，执行 Data Mix 命令进入总目录并点「编辑」。勾选 A、B，将 A 的标题拖到 C 上方，松手前应看到插入线；保存后 A、B 进入「分类2」，顺序分别为 1、2。再在分类2下增加子分类，将 D 拖入后删除子分类；D 应回到「未分类」，文件不被删除。打开 A 核对四个工具栏入口。
