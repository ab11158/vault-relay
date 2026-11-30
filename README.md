# Vault Relay Mix

**9.18.0 验证控制台、高级恢复、知识库比对和跨库复制。** 见 [操作与发布说明](RELEASE-9.18.0.md)。

**9.17.0 验证普通审核、笔记冲突处理和隐私笔记定向开放。** 请在测试库使用，见 [操作与发布说明](RELEASE-9.17.0.md)。

**9.13.1 仅修正安装清单描述和版本元数据。** 移除description中的宿主名称，运行代码与9.13.0逐字相同。见 [发布说明](RELEASE-9.13.1.md)。正式审核待确认。以下保留9.13.0及历史实验范围。

**9.13.0 是文件写入方式的修复验证版。** 从正式审核已通过的9.11独立副本接入 Obsidian 文件接口，实际写入正文、等待完成、回读校验并清理。保留原ZIP基准、独占创建和路径保护；仍非完整功能版，正式审核与真机待确认。见 [发布说明](RELEASE-9.13.0.md)、[本轮范围](MODULE-1-API-WRITE-REMEDIATION.md)、[测试流程](REVIEW-TEST-GUIDE.md)。以下保留各历史版本的说明。

**9.11.0 是空临时文件对照测试版。** 用户报告 9.10 的正式审核仍有目标红错；9.9 仍是最近通过对照。本版只移除新增临时流程的正文写入，保留创建、fsync、关闭、回读和清理，回读检查调整为空文件。输入正文只计算校验值，不写入新临时文件。正式审核及真机待确认。见 [发布说明](RELEASE-9.11.0.md)、[对照范围](MODULE-1-EMPTY-TEMP-SPLIT.md) 和 [测试流程](REVIEW-TEST-GUIDE.md)。以下内容按各历史版本范围解释。

**9.10.0 是 Windows 临时落盘阶段对照版。** 9.9 已获用户报告正式通过，本轮保持其完整运行前缀，只追加原版临时创建、写入、fsync/关闭和清理片段及独立调用。不加入最终比较/重命名；实际临时回读后清理，可能留下空目录。正式审核及真机待确认，请使用测试库。见 [发布说明](RELEASE-9.10.0.md)、[拆分范围](MODULE-1-TEMP-STAGE-SPLIT.md) 与 [测试流程](REVIEW-TEST-GUIDE.md)。以下为历史范围说明。

**9.9.0 是 Windows 只读辅助函数对照版。** 9.8.0 仍有目标红错，本轮重新从用户报告通过的 9.6.0 副本出发，只加原版 sha/uid/exists 和只读验证入口；临时写入代码不加入。既有 ZIP 和移动功能保持。正式审核及真机待确认，请在测试库使用。见 [发布说明](RELEASE-9.9.0.md)、[拆分范围](MODULE-1-HELPERS-SPLIT.md) 和 [测试流程](REVIEW-TEST-GUIDE.md)。以下为历史说明。

**9.6.0 是共同辅助代码对照版。** 以已通过的 9.5.0 为原样运行前缀，只新增原版真实路径检查和正文差异比较，以及可实际执行的第五个只读命令。详见 [9.6.0 范围与验证](RELEASE-9.6.0.md) 和 [第①与第②的不同性质代码分析](MODULE-1-DIFFERENCES.md)。本版正式社区审核待确认，下面 9.5/8.x 内容保留作各自版本说明。

**9.5.0 是第②部分的单独排查版，不是完整 8.x 同步流程。请在测试知识库中使用。**

本版以用户报告正式扫描已通过的 9.0.0 为原样基准，只加入第②的手机／平板普通增量与同步状态代码和必要依赖。第① Windows 原生引擎与③—⑧完整产品模块不加入。新增命令先预览、再明确确认写入；原有三个基准命令保留。具体范围、本地验证与限制见 [9.5.0 说明](RELEASE-9.5.0.md)。本轮正式扫描结果待确认。

**下面的 8.x 功能与安装说明属于历史完整版本，本版操作以 [本轮排查说明](REVIEW-TEST-GUIDE.md) 为准。** 完整原版保留在 8.7.5 的发布附件与源码提交中；尚未加入的原代码不以注释形式放入本版。

## Historical full 8.x documentation

The following describes the preserved full 8.x version, not the reduced 9.5.0 diagnostic runtime. See [the diagnostic guide](REVIEW-TEST-GUIDE.md) for the current build.

Sync notes and attachments between Obsidian vaults on Windows, Android, iPhone, and iPad using incremental ZIP packages. Review incoming changes before writing to the receiving vault. Share access to restricted notes with selected devices.

Vault Relay is free to use. You can transfer ZIPs through the Baidu Netdisk website or app, or move them yourself. There is no Vault Relay account, relay server, Baidu API key, or paid Baidu membership requirement.

## Installation

Once Vault Relay is listed in Obsidian Community Plugins, you can install it there. For manual installation, extract `main.js`, `manifest.json`, and `styles.css` from the [8.7.5 release](https://github.com/ab11158/vault-relay/releases/tag/8.7.5) into the vault's plugins folder under `vault-relay-mix`. Requires Obsidian 1.5.0 or later. If you are upgrading from the original `vault-relay-v4` ID, [migrate your existing settings before enabling Vault Relay Mix](USER-GUIDE.md#从旧插件-id-迁移).

## Network and file access

- The upload and download controls open Baidu Netdisk (`pan.baidu.com`) in your browser. When you use Baidu for transfer, use your own Baidu account in its website or app. Vault Relay prepares ZIPs locally and leaves the cloud upload and download to you. You can also share the ZIP directly between devices.
- To find and collect ZIPs, Vault Relay reads download folders the platform makes accessible, such as the system Downloads directory, Baidu Netdisk download folders, or a folder you select. These can be outside your vault. The file picker can read ZIPs you explicitly select. It can also read and write a configured Windows transfer folder for exchanging packages. After you confirm processing, Vault Relay can move or remove the processed ZIP according to your choice and the source's permissions.
- Ordinary notes are readable within the ZIP. Restricted notes use per-note encryption and device-based access rules. See [privacy and authorization](PRIVACY.md) before sharing a package.

## 中文使用说明

Vault Relay 使用增量 ZIP 在多端传输笔记和附件。同步前先审核，可核对同一路径的冲突内容，也可以把受限笔记定向开放给指定设备。可以通过百度网盘网页或 App 传包，也可以用其他方式传包。使用百度网盘无需申请 API、开通网盘会员或自建同步服务器。

- [插件特点、详细使用说明和问答](USER-GUIDE.md)
- [旧版迁移](USER-GUIDE.md#从旧插件-id-迁移)
- [隐私与授权](PRIVACY.md)
- [版本历史](CHANGELOG.md)

## 自愿赞助

[自愿赞助 Vault Relay（爱发电）](https://afdian.com/a/ab11158)

赞助自愿，插件功能、安装和更新均可免费使用。

## License

The [Vault Relay license](LICENSE) permits free installation and use in Obsidian. Permission from the copyright holder is required to reuse original Vault Relay code in other apps or plugins, subject to applicable law. Bundled components retain their [third-party licenses](THIRD_PARTY_LICENSES.md).
