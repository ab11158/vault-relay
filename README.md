# Vault Relay Mix

Sync notes and attachments between Obsidian vaults on Windows, Android, iPhone, and iPad using incremental ZIP packages. Review incoming changes before writing to the receiving vault. Share access to restricted notes with selected devices.

Vault Relay is free to use. You can transfer ZIPs through the Baidu Netdisk website or app, or move them yourself. There is no Vault Relay account, relay server, Baidu API key, or paid Baidu membership requirement.

Data Mix maintains a live, index-only folder catalog with categories, subcategories, note names, and links. Note bodies, images, and attachments stay in their owner notes. Adding or importing note attachments leaves the catalog file untouched. Existing managed catalogs are normalized after import verification, preserving their metadata, category order, owner-note references, and attachment originals. Organize notes in a compact editor, move selected notes across categories, and use the category dropdown to choose a destination. Drag near the visible list's top or bottom edge to scroll through a long list. Narrow screens keep each note on one line and shorten long titles with an ellipsis. New notes appear under Unclassified.

Table Mix provides a live clickable outline and a heading editor that moves headings with their text and child headings. Drag horizontally in Table Mix to change heading depth and preview it with the insertion line. The note toolbar includes local search, multi-file attachment insertion, Table Mix, and General Settings. On Windows, Android, iPhone, and iPad, search uses the note header slot formerly occupied by the zoom shortcut. Page zoom remains available in General Settings. Search from a Data Mix catalog covers all notes in the current vault; search from a note stays in that note and its attachments. Search covers note names, headings, body text, attachment names, text files and searchable PDFs. It does not run OCR or transcribe audio. Each top-level folder has its own `.attachments` directory. For example, `Courses/Math.md` uses `Courses/.attachments/Math.md/`. Notes at the vault root use the root `.attachments`. The consolidation command can move older files with a confirmed owner and update their links. Batch insertion leaves a blank line between items. Images preview inline; other attachments open from a file link. Image menus can rotate, crop, and flip static PNG and JPEG attachments locally. Saving overwrites the same file and keeps its links. Image menus also save one picture. Current and legacy attachment folder menus save all pictures recursively, with a count and confirmation when selecting the attachment container itself. Android creates a local `.nomedia` marker at each `.attachments` root to reduce gallery and media-library recent-list indexing. The marker is not synchronized, and file managers that keep their own recent index may still show old entries. Explicitly saved images still go to `Pictures/Vault Relay Mix` for gallery indexing. iPhone and iPad use the system share sheet, where you choose Save Image. Desktop uses the system save dialog for one image or a destination folder for a batch. Settings include device and group details, Baidu transfer folders, and package records.

Version 9.35.0 lets you choose a replacement image from a `.attachments` folder and preview it before updating one link. Consolidation lists individual failures and continues with the remaining files. This version keeps hidden attachment paths intact during reviewed sync. Update both endpoints before exchanging packages that include `.attachments`. Review permissions and regenerate older packages containing restricted material before sharing them.

## Installation

In Obsidian, open Settings → Community plugins, browse for **Vault Relay Mix**, and select Install and Enable. To update an existing installation, use Check for updates in Community plugins. For manual installation, extract `main.js`, `manifest.json`, and `styles.css` from the installation ZIP for your version ([published releases](https://github.com/ab11158/vault-relay/releases)) into the vault's plugins folder under `vault-relay-mix`. Requires Obsidian 1.5.0 or later. After manually replacing the installation files, reopen Obsidian and confirm the version shown in Community plugins. If you are upgrading from the original `vault-relay-v4` ID, [migrate your existing settings before enabling Vault Relay Mix](USER-GUIDE.md#从旧插件-id-迁移).

## Network and file access

- The upload and download controls open Baidu Netdisk (`pan.baidu.com`) in your browser. When you use Baidu for transfer, use your own Baidu account in its website or app. Vault Relay prepares ZIPs locally and leaves the cloud upload and download to you. You can also share the ZIP directly between devices.
- To find and collect ZIPs, Vault Relay reads download folders the platform makes accessible, such as the system Downloads directory, Baidu Netdisk download folders, or a folder you select. These can be outside your vault. The file picker can read ZIPs you explicitly select. It can also read and write a configured Windows transfer folder for exchanging packages. After you confirm processing, Vault Relay can move or remove the processed ZIP according to your choice and the source's permissions.
- Ordinary notes are readable within the ZIP. Restricted notes use per-note encryption and device-based access rules. See [privacy and authorization](PRIVACY.md) before sharing a package.

## 中文使用说明

Vault Relay 使用增量 ZIP 在多端传输笔记和附件，并在写入前审核变更、处理冲突或向指定设备开放受限笔记。Data Mix 维护纯目录索引，只展示分类、子分类、笔记名称和链接。正文、图片及附件属于各自笔记，新增或导入笔记附件时总目录文件保持原样。已有目录中混入的内容会自动清理，原笔记引用与附件原件完整保留。支持跨分类拖动和下拉选择分类，拖到列表边缘会自动滚动。窄屏上一行显示一篇笔记，长标题使用省略号，笔记随分类层级略微缩进。Table Mix 提供可编辑的标题目录，支持左右拖动调整标题层级并预览插入线。Windows、Android、iPhone 和 iPad 的笔记页头将原「放大镜＋」改为搜索，缩放仍可在「一般设置」启用。总目录搜当前库全部笔记，普通笔记只搜本篇及附件。可搜笔记名、标题、正文、附件名、纯文本内容及 PDF 文字层，不做 OCR 或录音转写。批量附件之间留一空行，图片预览，其他附件点击文件名打开。各分库使用自己的 `.attachments`，根目录的 `.attachments` 存放根目录笔记的附件。单项链接异常不再中断其他归并，可右键从 `.attachments` 子文件夹选图并预览，确认后只修改指定链接。收发端请一起升级至 9.35.0，受限笔记的专属附件跟随笔记权限。旧附件可按笔记归属迁回分库，同时更新笔记链接。图片右键或长按可编辑静态 PNG 与 JPEG、保存单张图片，新旧附件文件夹菜单可递归保存所有图片，选择附件主文件夹时会先显示数量并请用户确认。安卓保存到 `Pictures/Vault Relay Mix` 并请求图库扫描，iPhone／iPad 通过系统面板选择「存储图像」，电脑端选择保存位置。增量包可通过百度网盘网页或 App 传输，也可使用其他方式；无需申请百度 API、开通网盘会员或自建同步服务器。

- [插件特点、详细使用说明和问答](USER-GUIDE.md)
- [旧版迁移](USER-GUIDE.md#从旧插件-id-迁移)
- [归并旧附件](USER-GUIDE.md#归并旧附件)
- [隐私与授权](PRIVACY.md)
- [版本历史](CHANGELOG.md)

## 自愿赞助

[自愿赞助 Vault Relay（爱发电）](https://afdian.com/a/ab11158)

赞助自愿，插件功能、安装和更新均可免费使用。

## License

The [Vault Relay license](LICENSE) permits free installation and use in Obsidian. Permission from the copyright holder is required to reuse original Vault Relay code in other apps or plugins, subject to applicable law. Bundled components retain their [third-party licenses](THIRD_PARTY_LICENSES.md).
