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

可选环境变量：`STUDIO_PORT`（默认 4310）、`STUDIO_PUSH=0`（只提交到本地、不推送）、`STUDIO_PASSWORD`（开启密码登录）。演示或测试时建议使用 `STUDIO_PUSH=0 npm run studio`。

## 手动写一篇手记

1. 在 `src/posts` 下复制一组中英文 Markdown 文件，例如 `garden.zh.md` 和 `garden.en.md`。换一个两种语言共用的英文短名，如 `autumn`。
2. 修改开头的标题、日期和分类。日期要保留双引号。分类可选 `essay` 随笔、`reading` 读书笔记、`travel` 旅行、`life` 生活或 `ideas` 知识管理。
3. 将文章封面放进 `public` 目录，使用 WebP 格式。图片名写入 `image`，省略扩展名。用 `related` 指向另一篇手记的英文短名。正式文章将 `sample` 改为 `false`。正文内嵌图片写成 `uploads/name.webp`，构建时会自动补上站点子路径。
4. 保持两个版本段落顺序大致一致，方便切换语言时定位。两份文件都提交后，首页按日期显示最新三篇文章。

## 更换头像、书目和影集

将方形头像保存为 `public/avatar.webp`，重新构建后会出现在导航、关于页、页脚和 Garden Studio。书目、影集、音乐、个人资料和站点文案在 `src/data/` 下的 JSON 文件中维护，也可以直接使用 Garden Studio 的对应页面。替换示例影像时记得同步更新相册的来源说明。上传个人照片前请自行决定是否保留定位等元数据。

## 启用 Gmail 收件

没有配置时，联系页仅在本地试印。试印不上传表单内容。

1. 在 [Formspree](https://formspree.io/) 创建表单，并按提示验证收件 Gmail。
2. 复制表单端点 `https://formspree.io/f/xxxxxxxx` 最后一段的表单 ID。
3. 在仓库的 **Settings → Secrets and variables → Actions → Variables** 创建 `PUBLIC_FORMSPREE_ID`，填入该 ID。这个 ID 会公开出现在网页里。不要在这里填写密码、私钥或令牌。
4. 在 **Actions → Publish garden → Run workflow** 重新构建。联系页面的按钮将从「试印」变为「发送」。发送一封测试信并在 Gmail 查看。回执表示表单服务确认接收，最终投递情况以邮箱为准。

## 本地运行与发布

使用 Node.js 22.14+，在项目目录运行以下命令。

```sh
npm ci
npm run dev
```

在本机有 Chrome 的环境中，运行 `npm run build` 后执行 `npm test`。测试会模拟服务响应，并在 `.studio-test/` 中建立临时仓库副本验证 Garden Studio，不会改动真实文章。推送到 main 后，GitHub Actions 会构建网站并上传 dist。GitHub Pages 的 Source 选择 GitHub Actions。

## 音乐

巴赫《平均律键盘曲集》两首前奏曲使用 1866 年 Breitkopf & Härtel 版公版乐谱。公版电子编谱来自 Mutopia 的 [BWV 870](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2223) 和 [BWV 862](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1045)。音频由本地合成器演奏。若需重新渲染，运行 `npm ci --prefix scores` 和 `node scores/render.mjs`。
