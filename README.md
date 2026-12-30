# Elysian Garden

Cosimo 的双语数字花园，使用 Astro 构建并发布到 [GitHub Pages](https://chenyuduo8.github.io/)。站内首批手记和书目是排版示例，花园插画和影集示例由 AI 生成。

## 使用 Garden Studio 写作（推荐）

Garden Studio 是随仓库提供的本地管理后台，界面延续 Apple Notes 与 Notion 的风格。在项目目录运行：

```sh
npm run studio
```

然后打开 `http://127.0.0.1:4310`。

- **可视化写作**：像使用 Word 一样排版，工具栏支持加粗、斜体、H2/H3、引用、列表、图片、链接、分割线和预览；保存时自动转换为站内使用的 Markdown。
- **自动保存**：草稿实时保存在 `.studio/drafts/`（已忽略提交），不会进入公开仓库。
- **中英文并排**：在「中文 / EN / 并排」之间切换，两栏各自带标题和正文，切换语言时阅读位置不变。
- **图片上传**：点击、拖拽或粘贴图片，服务端用 sharp 自动旋转、压缩并转为 WebP（封面 1600px、正文 1400px、影集 1800px、头像 320px 方形）。
- **一键发布**：发布前会校验短名、日期、分类、封面与中英文标题和正文，随后写入 `src/posts/`、删除草稿、执行 `git commit` 并 `git push`。修改、删除文章同理。
- **内容管理**：影集、书架、音乐、个人资料和网站设置都在后台中编辑，直接写入 `src/data/*.json` 并自动提交。

可选环境变量包括 `STUDIO_PORT`（默认 4310）、`STUDIO_COMMIT=0`（只保存本地文件，关闭提交与推送）、`STUDIO_PUSH=0`（提交到本地、不推送）和 `STUDIO_PASSWORD`（开启密码登录）。

## 首页选编、文章形式和实时预览

在「网站设置 → 首页选编」指定精选手记和正在阅读的书。未指定时，首页显示最新手记与书架第一本书。精选手记不会在最近书写中重复出现。

编辑器里的「分类」控制文章归档，「形式」控制阅读排版。选择「实时预览」可以边写边看，在中文与英文间切换，或用「手机宽度」查看窄屏效果。选择「并排」会切回中英文对照编辑。

| 形式 | Markdown 字段 | 用途 |
| --- | --- | --- |
| 长文 | `format: essay` | 正文宽度 680px，适合分章节书写 |
| 短笺 | `format: note` | 标题左对齐，无需封面 |
| 阅读 | `format: reading` | 显示关联书籍资料和摘录。书架的关联短名需与文章短名一致 |
| 影像随笔 | `format: photo` | 使用宽幅封面和原比例插图，保留较窄的文字段落 |

旧文章无需补写字段。读书笔记默认使用阅读排版，其他文章默认使用长文。后台在文章列表、编辑器和书架提示失效的站内链接。修复时可以清空失效的关联短名，或指向仍存在的文章。没有对应手记的书仍会显示，访客看不到无效入口。

`npm run build` 完成后自动检查生成页面中的本地链接、锚点、图片和脚本，并尝试用 HEAD 检查文章内的外链。仅把 404 和 410 判为外链失效，其他网络错误会提示无法确认。设置 `CHECK_EXTERNAL=0` 可以离线检查。运行 `npm run check:links` 可对已有构建结果做严格检查。草稿中的外链不会触发网络检查。

## 首页背景和打字机音效

进入「网站设置 → 首页背景」添加或更换图片，填写中英文图注，拖动取景滑块，分别查看电脑和手机的裁切效果。首图用于首次访问，浏览器会记住访客手动选择的画作。移除只会从列表撤下图片，原文件仍在 `public/backgrounds/`。新增图片会生成两种尺寸的 AVIF 和 WebP，单次上传上限 40 MB、6000 万像素。

内置画作来自大都会艺术博物馆的梵高[《麦田与柏树》](https://www.metmuseum.org/art/collection/search/436535)、[《向日葵》](https://www.metmuseum.org/art/collection/search/436524)，以及克利夫兰艺术博物馆的莫奈[《睡莲》](https://www.clevelandart.org/art/1960.81)、[《普尔维尔的低潮》](https://www.clevelandart.org/art/1947.196)。

`public/typewriter.wav` 由 Nox_Sound 的[打字机实录](https://freesound.org/people/Nox_Sound/sounds/550340/)剪辑而成，采用 [CC0](https://creativecommons.org/publicdomain/zero/1.0/) 授权。

## 手动写一篇手记

1. 在 `src/posts` 下复制一组中英文 Markdown 文件，例如 `garden.zh.md` 和 `garden.en.md`。换一个两种语言共用的英文短名，如 `autumn`。
2. 修改开头的标题、日期和分类。日期要保留双引号。分类可选 `essay` 随笔、`reading` 读书笔记、`travel` 旅行、`life` 生活或 `ideas` 知识管理。
3. 将文章封面放进 `public` 目录，使用 WebP 格式。图片名写入 `image`，省略扩展名。用 `related` 指向另一篇手记的英文短名。正式文章将 `sample` 改为 `false`。正文内嵌图片写成 `uploads/name.webp`，构建时会自动补上站点子路径。
4. 保持两个版本段落顺序大致一致，方便切换语言时定位。两份文件都提交后，首页按日期显示精选之外最近的五篇文章。

## 更换头像、书目和影集

将方形头像保存为 `public/avatar.webp`，重新构建后会出现在导航、关于页、页脚和 Garden Studio。书目、影集、音乐、个人资料和站点文案在 `src/data/` 下的 JSON 文件中维护，也可以直接使用 Garden Studio 的对应页面。替换示例影像时记得同步更新相册的来源说明。上传个人照片前请自行决定是否保留定位等元数据。

## 启用 Gmail 收件

没有配置时，联系页仅在本地试印。试印不上传表单内容。

1. 在 [Formspree](https://formspree.io/) 创建表单，并按提示验证收件 Gmail。
2. 复制表单端点 `https://formspree.io/f/xxxxxxxx` 最后一段的表单 ID。
3. 在仓库的 **Settings → Secrets and variables → Actions → Variables** 创建 `PUBLIC_FORMSPREE_ID`，填入该 ID。这个 ID 会公开出现在网页里。不要在这里填写密码、私钥或令牌。
4. 在 **Actions → Publish garden → Run workflow** 重新构建。联系页面的按钮将从「试印」变为「发送」。发送一封测试信并在 Gmail 查看。回执表示表单服务确认接收，最终投递情况以邮箱为准。回执号在访客设备上随机生成，试印编号以 TEST 开头，正式回执以 EG 开头，均不能查询邮件投递状态。

## 本地运行与发布

使用 Node.js 22.14+，在项目目录运行以下命令。

```sh
npm ci
npm run dev
```

在本机有 Chrome 的环境中，运行 `npm run build` 后执行 `npm test`。测试会模拟服务响应，并在 `.studio-test/` 中建立临时仓库副本验证 Garden Studio，不会改动真实文章。推送到 main 后，GitHub Actions 会构建网站并上传 dist。GitHub Pages 的 Source 选择 GitHub Actions。

## 音乐

巴赫《平均律键盘曲集》两首前奏曲使用 1866 年 Breitkopf & Härtel 版公版乐谱。公版电子编谱来自 Mutopia 的 [BWV 870](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2223) 和 [BWV 862](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1045)。音频由本地合成器演奏。若需重新渲染，运行 `npm ci --prefix scores` 和 `node scores/render.mjs`。
