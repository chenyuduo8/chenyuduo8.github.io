# Elysian Garden 设计与维护指南

写给接手本站的 Agent。开始修改前，先看[中文首页](https://chenyuduo8.github.io/zh/)、[一篇手记](https://chenyuduo8.github.io/zh/journal/garden/)和[联系页](https://chenyuduo8.github.io/zh/contact/)，再切换一次语言和主题。这三个页面分别展示了本站如何吸引读者、让人专心阅读，以及邀请读者回信。写作与管理通过本地后台 **Garden Studio** 完成：在项目目录运行 `npm run studio`，打开 `http://127.0.0.1:4310`。

## 1. 这是谁的花园

**Elysian Garden** 是 **Cosimo** 的个人数字花园。英文站名取意于希腊神话中的极乐原野。Cosimo 在这里积累随笔、读书笔记、知识线索、摄影、旅行与生活记录。书架和音乐室让访客了解他读什么、听什么。

设计的优先顺序是 **读写顺畅、个人气质、交互趣味**。当三者冲突时，先保证读者能看清正文、找到下一篇、写完一封信。例如，手机空间不足时，把播放器移到打印机下方，让发送键始终可用。

| 场景 | 设计意图 | 延续方式 |
| --- | --- | --- |
| 首页 | 让人记住这座花园 | 用可手动切换的高清画作铺满横幅。中部用柔和的渐变衬托站名、短问候与播放器，两侧放半透明箭头。底部显示双语图注并渐变融进页面背景。 |
| 手记与文章 | 让读者愿意读完 | 列表用封面、分类文字、日期、阅读时长、标题和两行摘要建立层次。正文收窄到 680px，长文靠段落和小标题组织，文末用带缩略图的关联手记卡片引出下一篇；顶部 2px 进度条提示阅读位置。 |
| 影集、书架与音乐室 | 让作品成为主角 | 照片保留构图，图注放在照片下方，查看器带计数；书籍用有厚度的书封呈现；音乐用黑胶唱片表达播放状态，选中曲目有均衡器动效。控件只围绕当前作品。 |
| 关于与联系 | 让访客知道正在与谁交流 | 用第一人称和自然的短句。关于页是头像环、简介与一枚实心胶囊按钮。联系页把填写表单的过程做成写信、送纸和收到回执的体验。 |

全站借鉴现代 Apple 的留白、排版层次和克制的动效。**早期 Apple 与 Braun 的工业设计细节集中在可操作的物件上**。键帽阴影提示按压方向，滚轴解释信纸怎样移动，指示灯说明当前状态。新增装饰前，先判断它能否帮助读者理解页面或操作。避免给每段文字加卡片、给所有按钮套玻璃效果，或用滚动动画打断阅读。悬停只做轻微上浮、颜色变化和 1.05 倍图片缩放。

## 2. 视觉基准

优先复用 [全站样式](src/garden.css) 和 [打印机样式](src/printer.css) 中的变量。下表记录当前基准，调整时同时检查日夜两套配色。

| 用途 | 浅色 | 深色 |
| --- | --- | --- |
| 页面背景 `--bg` | `#faf9f6` | `#151719` |
| 正文 `--ink` | `#242522` | `#f5f4ef` |
| 辅助文字 `--sub` | `#65665f` | `#b8b9b4` |
| 植物绿 `--accent` | `#546c58` | `#b9cfaa` |
| 浅底 `--soft` | `#f1efea` | `#202423` |
| 分隔线 `--line` | `#e3e1da` | `#313534` |
| 强调浅底 `--accent-soft` | `#48604014` | `#b9cfaa17` |
| 机身 `--case` | `#dddcd5` | `#44474a` |
| 信纸 `--paper` | `#fffef9` | `#eae7de` |

- **字体**采用 Cormorant Garamond 站名与斜体 *Garden*。界面沿用系统无衬线和 Inter。文章中文使用宋体或 Noto Serif SC，18px、约 1.95 倍行高。英文使用 EB Garamond，桌面 20px、手机 19px。
- **布局宽度**随屏幕调整。导航最大宽度 1280px，内容区 1100px，文章容器 840px，文章正文 680px。首页顶部导航透明，滚动后增加半透明背景与轻微投影。宽度不超过 850px 时折叠为圆角下拉面板，右上角保留语言与主题控件。顶栏桌面 76px、窄屏 66px。
- **标题层次**由首页细线、编号和衬线标题建立。文章标题在桌面端 44–52px，手机 30–34px。分类、日期和阅读时间用小号文字。
- **文章页**和实时预览共用 [reading.css](src/reading.css)。长文、短笺、阅读、影像随笔通过 `format` 区分。图像圆角 4–6px，文末保留署名与回信入口。
- **首页画作**在 Garden Studio 的「网站设置 → 首页背景」管理。顺序、双语图注和取景位置保存在 [backgrounds.json](src/data/backgrounds.json)，图片位于 [public/backgrounds](public/backgrounds)。访客选择保存在 `garden-art`。切换深浅模式时保留选中的画作，用渐变保证标题和导航清晰可读。联系页邮票使用 [stamp.webp](public/stamp.webp)。
- **主题过渡**约 450ms。尊重 `prefers-reduced-motion`，关闭动画后仍须看得出当前状态。所有交互都应有可见焦点和文字或图标反馈。

## 3. 切换时保留读者正在做的事

| 功能 | 后续修改要保留的行为 |
| --- | --- |
| 语言 | 从根路径进入时优先读 `localStorage.lang`，否则中文浏览器进入 `/zh/`，其余进入 `/en/`。直接打开带语言的链接时尊重该网址。切换语言留在同一篇文章、同一段附近。 |
| 主题 | `localStorage.theme` 优先于系统偏好。保留页面头部首次绘制前的主题初始化，以及站内换页时的主题同步，避免深色刷新闪白。 |
| 文案 | 导航、提示、表单、校验、回执、空状态和无障碍标签都要有中英文版本。英文按语境重写，保留相近的段落结构。站点标题、问候、简介和页脚来自 `src/data/site.json` 与 `src/data/profile.json`。 |
| 音乐 | 访客主动播放后，站内换页和切换语言保持曲目与进度。首页、浮动播放器和音乐室共用同一个音频元素。保留 `transition:persist="bach"`。 |
| 写信 | 在联系页切换语言或主题时保留内容与发送状态。保留 `transition:persist="letter"`，避免重复绑定键盘事件。不要把邮件内容写入网址、日志或本地偏好设置。 |
| 浏览 | 影集查看器显示 `当前 / 总数`，支持方向键与 Esc；筛选、搜索和阅读定位继续使用 `data-anchor` 与 `.prose` 内容块顺序。 |

阅读定位使用 [app.ts](src/app.ts) 中的 `readingMark()`。列表优先通过 `data-anchor` 对齐，正文依赖 `.prose` 下的内容块顺序。给正文增加包装层或合并译文段落时，实测文章中段的切换效果。文章页的 `<div class="article-head">` 不要改回 `<header>`，否则会命中全站固定顶栏的 `header` 样式。

## 4. 私人通信设备

这台设备把复古打字机和回执打印机结合在一起。保留暖灰或深空灰机身、磨砂表面、实体键帽、金属滚轴、橙色指针、LED 和带花园邮票的信纸。工业橙 `#ff6a1c` 重点留给发送键。

1. **输入时**，访客能直接在信纸上打字，也能点击机身键盘。实体按键应触发对应键帽的下沉与回弹。中文输入法选字时，回车不能误跳栏或发送。测试选区替换、退格、换行和触屏输入。
2. **发送前**先校验，校验通过后进入 `busy`，卷入信纸并锁定输入，避免重复提交。正式环境通过 Formspree 转发至 Gmail。前端只使用公开表单编号 `PUBLIC_FORMSPREE_ID`，收件邮箱留在服务端配置。
3. **打印回执前**，等待 Formspree 确认接收，再显示「信件已提交」。只有在 Gmail 中查到对应邮件，才能确认实际送达。失败或超时应退纸、保留正文并允许重试。未配置有效编号时进入本地试印，明确显示「未发送任何邮件」。
4. **机械声**在用户操作后由 Web Audio 播放。[typewriter.wav](public/typewriter.wav) 前 1.2 秒为六次各 200 毫秒的实录敲击，随后是回车声。替换时同步检查 [machine-audio.ts](src/machine-audio.ts) 的采样位置。走纸与加载失败时的备用键声使用合成音。静音偏好使用 `machine-muted`，与音乐播放器相互独立。当前回执用 1.55 秒走完 35 步。

## 5. 修改入口与内容约定

| 要修改的内容 | 优先查看 |
| --- | --- |
| 语言入口、静态路由、页面结构 | [index.astro](src/pages/index.astro)、[页面模板](src/pages/%5B...page%5D.astro) |
| 导航、分类、书目、影集、音乐、资料与站点文案 | [garden.ts](src/garden.ts)、[内容数据](src/data/) |
| 文章摘要与阅读时长 | [garden.ts](src/garden.ts) 的 `posts()`（读取原始 Markdown 计算） |
| Markdown 内嵌图片的路径前缀 | [astro.config.mjs](astro.config.mjs) 的 `remarkAssetBase` |
| 换页、阅读定位与进度、筛选、图片浏览与播放控制 | [app.ts](src/app.ts) |
| 播放器外观、曲目与资源路径 | [Player.astro](src/Player.astro)、[music.ts](src/music.ts) |
| 打印机结构与发送状态 | [Contact.astro](src/Contact.astro)、[mail.ts](src/mail.ts) |
| 键帽联动与机械声 | [keyboard.ts](src/keyboard.ts)、[machine-audio.ts](src/machine-audio.ts) |
| 管理后台服务与界面 | [server.mjs](studio/server.mjs)、[studio/public](studio/public/) |

- 文章按 `slug.zh.md` 和 `slug.en.md` 成对维护。短名使用小写英文、数字和连字符。改名时同步检查文章的 `related`、书架的 `slug` 和旧网址。缺少对应译文会导致语言切换目标不存在，所以 Garden Studio 发布时要求中英文标题与正文都已填写。
- 日期用带引号的 `"YYYY-MM-DD"`，首页由 [Home.astro](src/Home.astro) 编排精选、最近五篇、影集、在读书目和写信入口。封面放在 `public/`，`image` 只填文件名，不含 `.webp`。字段和发布步骤见 [README](README.md)。
- 正文内嵌图片在 Markdown 中写 `uploads/name.webp`（相对 `public/`），构建时由 remark 插件补上 `BASE_PATH`；Garden Studio 上传的正文图片会自动保存到 `public/uploads/`。
- 书目、影集、音乐、个人资料和站点文案分别保存在 `src/data/books.json`、`pictures.json`、`music.json`、`profile.json`、`site.json`，前台构建时导入。Garden Studio 直接读写这些文件并自动提交。
- **草稿不会自动隐藏**。`sample: true` 仅显示示例标记，未来日期也不会延迟发布。Garden Studio 的草稿保存在 `.studio/drafts/`（已 gitignore），不会进入公开仓库；发布时才写入 `src/posts/` 并提交。仓库公开，其他私人草稿请留在仓库之外。
- 首批文章、书目和影集含示例内容。避免把示例写成 Cosimo 已确认的经历。替换图片时核对来源与定位信息。添加 `public/avatar.webp` 后会自动替换导航、关于页、页脚和 Garden Studio 中的枝叶图标。
- 当前两首巴赫前奏曲依据公版乐谱在本地合成。更换音乐时分别核对作品和录音的使用权，保留来源说明。

## 6. Garden Studio 管理后台

独立于静态网站的本地 Node 服务（`studio/`），不需要构建步骤，风格延续 Apple Notes 与 Notion：暖白纸张、半透明侧栏、圆角分段控件，支持明暗主题。

- **启动**：`npm run studio` → `http://127.0.0.1:4310`，默认只监听 `127.0.0.1`。环境变量：`STUDIO_PORT`、`STUDIO_ROOT`（切换仓库根目录）、`STUDIO_PUSH=0`（只提交到本地，不推送）、`STUDIO_PASSWORD`（设置后需要密码登录）。
- **写作**：可视化编辑器（contenteditable + Markdown 双向转换，见 `studio/public/markdown.js`）。工具栏提供加粗、斜体、H2、H3、引用、列表、图片、链接、分割线和预览。在 H2/H3 末尾按回车会自动开始普通段落；空白编辑器的裸文本节点会被 `normalizeEditor()` 包进 `<p>`，保证回车和 `formatBlock` 行为稳定。粘贴时只保留纯文本，粘贴或拖入图片会直接上传并插入。
- **自动保存**：约 1.1 秒防抖，`Ctrl/⌘+S` 立即保存，离开编辑器或关闭页面前用 `keepalive` 再存一次。底部状态栏显示「已自动保存 HH:MM」与字数（中文按字、英文按词，并排时同时显示两种）。
- **中英文并排**：分段控件切换「中文 / EN / 并排」。并排时两栏各带标题与正文，工具栏作用于最近聚焦的栏。
- **图片**：封面与正文图片都可点击、拖拽或粘贴上传，服务端用 sharp 自动旋转（EXIF）、限制尺寸并转为 WebP（封面 1600px q82、正文 1400px q80、头像 320px 方形裁切、影集 1800px q82）。上传接口只接受常见位图格式，像素上限 60MP。音频只接受 MP3（校验 ID3/帧同步头）。
- **发布**：发布前校验短名、日期、分类、封面以及中英文标题和正文；重复短名会询问是否覆盖。发布流程为写入 `src/posts/<slug>.zh.md` 与 `.en.md` → 删除草稿 → `git add -A -- <两个文件>` → `git commit -m "Publish: <中文标题> (<slug>)"`（修改已发布文章时为 `Update: …`）→ `git push`。推送失败时保留本地提交并提示原因。删除已发布文章提交 `Remove: …`；数据文件修改提交 `Update <name>`。
- **内容管理**：影集管理（更换图片、增删、排序、中英文说明）、书架管理（书名、作者、年份、笔记、关联短名、书封颜色）、音乐管理（专辑信息、曲目、替换 `public/bwv<编号>.mp3`）、个人资料（头像、名字、问候、简介、联系按钮）、网站设置（站点标题、副标题、描述、页脚短句）。所有表单自动保存并提交。
- **接口**：`GET /api/health`、`GET /api/overview`、`POST /api/posts`、`GET|PUT|DELETE /api/posts/:id`、`POST /api/posts/:id/publish`、`POST /api/upload?kind=cover|inline|avatar|photo|audio`、`GET /api/data`、`PUT /api/data/:name`、`POST /api/login`。文章 ID 为 `p:<slug>`（已发布）或 `d:<id>`（草稿）。
- **测试**：[studio.spec.ts](tests/studio.spec.ts) 通过 [start-studio.mjs](tests/start-studio.mjs) 在 `.studio-test/` 建立临时仓库副本并启动（`STUDIO_PUSH=0`），不会改动真实文章。修改 Markdown 转换或编辑器行为时，同步更新 round-trip 与写作流程用例。
- **注意**：`.studio/` 与 `.studio-test/` 已加入 `.gitignore`；不要把密码、令牌或 `.studio/` 提交到公开仓库。`STUDIO_PUSH` 默认开启，测试或演示前请设为 `0`。

## 7. 交付前检查

本站使用 Astro 静态构建，免费托管在 GitHub Pages。保留 `BASE_PATH` 和 `asset()` 对子路径的支持。修改源文件，构建产物 `dist/` 会被重新生成。

- [ ] 在中英文、日夜主题下检查受影响页面。覆盖桌面和窄屏，注意长英文标签、图片裁切、键盘焦点以及播放器遮挡。
- [ ] 修改交互后，验证文章中段切换语言、音乐跨页播放和联系页草稿保留。涉及打印机时再检查触屏、中文输入法、静音、失败重试与回执。
- [ ] 依赖未安装时运行 `npm ci`。用 `npm run dev` 预览，代码变更后运行 `npm run build` 和 `npm test`。Playwright 使用本机 Chrome，测试见 [garden.spec.ts](tests/garden.spec.ts)、[machine.spec.ts](tests/machine.spec.ts) 和 [studio.spec.ts](tests/studio.spec.ts)；测试配置会自动启动预览服务与沙盒版 Garden Studio。
- [ ] 修改后台后运行 `npm run studio`，手动检查写作、并排编辑、自动保存、封面上传、发布与删除。演示时用 `STUDIO_PUSH=0 npm run studio` 避免推送。
- [ ] 默认模拟表单请求。真实提交会占用额度并发信，先取得用户授权。不要把密码、令牌或私人邮件提交到公开仓库。
- [ ] 发布前确认本次任务包含上线。推送到 `main` 或 `master` 会触发 [Publish garden](.github/workflows/pages.yml)。发布后检查工作流结果和受影响的线上页面。仅编写文档时，核对链接和文件变更即可。
