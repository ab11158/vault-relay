# Vault Relay Mix 9.19.1 本地验证版

9.19.1 针对 Android 新知识库的启用失败做了两处调整：移动端 ZIP 组件不再向 Obsidian 请求 Node.js `stream`；读取插件配置、首次生成设备密钥或保存配置失败时，会在手机上提示具体环节。增量包格式、同步规则和原有设备身份保持不变。

1. 退出 Obsidian。解压安装 ZIP，将 `vault-relay-mix` 文件夹放入测试库的 `.obsidian/plugins/`。如果 Obsidian 使用自定义配置文件夹，打开该文件夹下的 `plugins/`。
2. 同一插件 ID 已安装 9.19.0 时，只替换 `main.js`、`manifest.json` 和 `styles.css`，保留 `data.json` 与知识库中的 `VaultRelay-Transfer`。不要先卸载。
3. 打开原先失败的测试库。在「设置 → 第三方插件」确认显示 9.19.1，然后打开开关。预期：开关保持开启，控制台可以打开，未入组的新库显示待设置群组。若仍失败，请记录完整通知文字；启用阶段新增的提示以「Vault Relay Mix 启用失败：」开头。
4. 启用成功后，使用一篇虚构笔记互测。让 Windows 生成包含 `启动验证.md` 的当前格式 ZIP，在 Android 审核并导入；确认正文一致，再从 Android 发一篇 `安卓回传.md` 供 Windows 导入。

本版是在 Windows 上生成的本地测试包。手机上的实际异常尚未从日志确认，仍需在原设备复测。
