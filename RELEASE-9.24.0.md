# Vault Relay Mix 9.24.0

2026-12-12

## 附件与图片保存

- 新附件按 `attachments/笔记所在目录/笔记名.md/` 归档，保留文件原始内容，重名时追加数字。
- 笔记中的图片及文件列表中的图片可选择「保存图片」。附件子文件夹可选择「保存所有图片」，包括下层目录中的图片。
- Android 保存到 `Pictures/Vault Relay Mix` 并请求媒体扫描。iPhone／iPad 在准备完成后打开系统面板，选择「存储图像」。桌面端通过系统对话框选择保存位置。
- 已有附件位置和链接保留。Obsidian 自带的粘贴、拖入使用宿主设置。

## 更新

社区插件中检查更新并安装。手动安装可下载 main.js、manifest.json、styles.css，替换当前插件目录内的三个安装文件，保留 data.json 和 VaultRelay-Transfer。旧 ID 迁移按 USER-GUIDE.md 操作。

## 验证

定向检查已通过。Windows Obsidian 1.13.6 独立测试库已核对附件插入、原生菜单、单张和批量保存、重名保留及取消。桌面保存检查使用预设对话框结果写入真实测试文件。完整回归 `node tests/run.cjs` 已全部通过。Android 图库显示与 iPhone／iPad 系统保存面板仍需真机确认。请在测试笔记中分别插入两张图片与一个 PDF，核对附件目录、图片单张保存、文件夹批量保存和非图片筛选。
