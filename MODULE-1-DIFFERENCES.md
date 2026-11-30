# 第①与已通过的第②：相同代码与不同性质的代码

9.10.0 补注：9.9 只读辅助已获用户报告正式通过。本轮保留 9.9 原样前缀，只追加临时落盘/同步关闭/清理片段和独立装配，不加最终比较/rename；当前范围见 MODULE-1-TEMP-STAGE-SPLIT.md，后续历史段落按各自版本解释。

9.9.0 补注：9.6 已获用户反馈通过，9.7 与 9.8 仍失败。本轮从 9.6 只追加 sha/uid/exists 及只读装配，详见 MODULE-1-HELPERS-SPLIT.md。下表格式恢复函数的实际名称为 restoreFormatOnly（原版 5680 行起），不是 restoreFormatVersion。

2026-11-30。这是对冻结的完整 8.7.5 原文和 9.3/9.5 发布副本所作的本地代码分析；社区结果来自用户报告。对照基准为已通过的 9.5.0，不代表已经知道扫描器具体命中了哪一行。

| 范围 | 第① Windows 原生代码 | 第②已通过的移动实现 | 判断与下一步 |
| --- | --- | --- | --- |
| 路径、清单、版本关系 | 与移动端有 6 个相同函数体 | `isSyncExcludedPath`、`safePath`、`manifest`、`parentsOf`、`heads`、`isAncestor` 已存在 | 单凭这些相同函数体的文本，优先级下降；调用组合仍未排除 |
| 配置目录保护与 Obsidian 正文写入 | 使用共用配置保护和 `VR761Vault` | 同样使用，已在通过版本中 | 保留全部保护，不因排查而放宽写入范围 |
| 真实路径辅助检查 | `physical` 出现在失败的第①及失败补集中 | 9.5.0 没有该摘录 | 9.6.0 加入原文并实际执行桌面路径测试；函数本身只读路径信息 |
| 按行比较正文 | `vrLineDiff` 出现在失败第①依赖中，原版差异界面也用 | 9.5.0 没有该摘录 | 9.6.0 加入原文并提供可操作的正文比较；函数本身只计算差异 |
| 读取 ZIP 与正文 | `readPack` 用 Node `statSync/readFileSync`，ZIP 输出 `nodebuffer`；`payload` 再读取并校验 | `checkedPack`/`payload` 用 vault adapter 和 `uint8array` | 都有 ZIP 读取，但实际文件接口和数据类型不同，属于后续需要独立验证的范围 |
| 创建不可变文件 | `atomicWrite` 创建临时文件，`writeFileSync`、`fsyncSync`、`renameSync`，重名时核对哈希 | `adapter.writeBinary` 后读回核验 | 第①包含直接磁盘落盘、临时文件及重命名流程；不能因目的相同便当成已通过的②代码 |
| 正文覆盖 | `writeImported` 在绑定 vault 时使用 `VR761Vault`，未绑定时转 `writeVault`；后者把暂存文件重命名至目标 | `safeApply` 用 `VR761Vault.create/modify`，写前、写后校验 | 第①存在不同性质的直接替换分支。9.3 装配绑定了 vault，普通导入实际走 Obsidian 分支，但直接替换的代码仍在安装文件中 |
| 备份与恢复 | `privateBackup` 用 Node 磁盘读取与 `atomicWrite`；`restoreFormatVersion` 可直接调用 `writeVault` | 普通更新/删除前用 adapter 保存备份；未加入 Windows 高级恢复 | 直接替换并非仅有未绑定 vault 的备用入口；高级格式恢复也是调用者，须单独分析及测试 |
| 本机枚举与摘要 | Node 目录枚举、文件 stat/read 和 Node crypto | `vault.getFiles`、`vault.readBinary` 与 Web Crypto | 接口和可读范围不同。哈希目的相同，不代表整个文件访问实现相同 |

以上差异的原版定位：`VREngine` 从 4403 行开始，`atomicWrite` 约 4415 行，`vaultFile` 约 4514 行，`readPack` 4583 行，`privateBackup` 5110 行，`writeVault` 5118 行，`writeImported` 5143 行，格式恢复的末端调用在 5696 行附近。冻结原文 SHA-256：`72e41774a3c011b74891b0b3fb37d59d54184209b9f2ad2a86547a41559cb699`。精确单位来源见 ORIGINAL-SYNC-SOURCE.json（基准移动原文）以及失败对照 9.3.0 的来源记录。

没有据此发现一条已证实能把收到的 ZIP 写成插件自身 `main.js` 或安装 `manifest.json` 的调用。第①的 `vaultFile` 有相对路径、配置目录和符号链接保护。但直接磁盘写入、ZIP 读取和目标替换在同一引擎内存在，是与②有实质差异的代码组合，值得正式对照，不能用“普通导入当前未调用”来排除静态审核的可能关注。

9.6.0 本轮只加入上表两段共同辅助函数和只读测试装配，保持 9.5.0 为原样运行前缀。不加入 `VREngine`、`atomicWrite`、`writeVault` 或其高级恢复分支。先取得共同辅助范围的正式结果，再决定从读包、不可变写入、正文替换/备份恢复中如何继续拆分。若共同辅助通过，这些不同性质的代码优先级上升；若失败，继续拆分两段及其装配，仍不能直接断言每段都有问题。

本轮不删除保护、不隐藏现有功能、不改已发布版本，也不把本地测试当成正式社区审核。
