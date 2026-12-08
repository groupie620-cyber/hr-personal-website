# HR-PORTFOLIO 个人作品网站

React + Vite + CSS 静态网站。参考洞洞板和吊牌风格，包含六个栏目、可拖动卡片、孔位吸附、可滚动详情弹窗、前后导航、邮箱复制、外链和未来附件入口。

本仓库的代码和占位文章直接在 GitHub 网页创建，不包含工作电脑上的原文件或其他项目资料。个人信息全部为 **To be filled in**；每栏一篇 **Sample content, to be replaced** 示例。

## 修改个人信息

1. 在 GitHub 打开 src/content/site.json，点击铅笔 Edit this file。
2. 修改 personal.name、role、summary、location 和 skills 的文字。
3. 邮箱在 contact.email；额外联系链接在 contact.links，使用完整 https:// 地址。
4. 头像路径为 personal.avatar，例如 /images/avatar.jpg。
5. 网站名称在 site.title；左栏大字在 site.statement，其中 \n 表示换行。
6. 栏目完整名称在 sections.name；卡片标题在 cardTitle，小标题在 cardSubtitle，示例标签在 previewRows。保留 id、style、position 以保持目录和布局。
7. 点击 Commit changes 保存。JSON 使用英文双引号，字段之间保留逗号，最后一项后面不加逗号。

## 新增 Markdown 文章

栏目目录：

| 栏目 | 目录 |
| --- | --- |
| 关于我 | src/content/articles/about/ |
| 招聘案例 | src/content/articles/cases/ |
| 招聘工具 | src/content/articles/toolbox/ |
| 学习笔记 | src/content/articles/notes/ |
| 候选人指南 | src/content/articles/guide/ |
| Movie Shelf | src/content/articles/movies/ |

进入目录，选择 Add file → Create new file，使用英文文件名，结尾 .md。一篇文章一个文件，直接放在栏目文件夹里。

复制现有 sample.md 的开头元信息和正文后修改：title 为标题，sample: false 表示正式内容，order 数字越小越靠前，tag 是类型，date 可留空或使用 YYYY-MM-DD，attachment 可留空。

元信息前后两行 --- 必须保留，每行一个 键: 值，不支持嵌套 YAML。正文使用 Markdown：## 标题、**加粗**、- 列表、[链接](https://example.com)。段落之间留空行。

提交后，部署自动重新构建；对应卡片文章数量和详情文章列表自动更新，无需修改页面代码。正式内容准备好后，把 sample 改为 false 并替换正文中的示例说明。

## 图片和附件

图片集中放在 public/images/，引用路径不写 public：![图片说明](/images/example.jpg)。空头像或缺失图片会自动显示占位。

附件集中放在 public/attachments/。文章元信息可填写 attachment: /attachments/example.pdf 与 attachmentLabel: 下载附件；正文也可写 [下载附件](/attachments/example.pdf)。

简历下载在 contact.attachment.path 与 label 中设置。额外联系链接和简历入口放在 About Me 详情里。文件未提供时显示灰色 SOON。

如果需要上传个人图片或附件，请在允许上传个人资料的设备上，通过 GitHub 的 Add file → Upload files 处理。

## 03 头像与个人照片集

在 GitHub 网页编辑 src/content/site.json：personal.avatar 是头像路径；personal.photos 是额外照片列表，每项有 src（图片路径）、alt（图片说明）、caption（照片备注）。例如：

```json
"avatar": "/images/photos/avatar.jpg",
"photos": [
  { "src": "/images/photos/photo-01.jpg", "alt": "To be filled in", "caption": "To be filled in" },
  { "src": "/images/photos/photo-02.jpg", "alt": "To be filled in", "caption": "To be filled in" }
]
```

在允许上传个人资料的设备上，将照片通过 GitHub 的 Add file → Upload files 放到 public/images/photos/，再修改对应路径并 Commit changes。点击 03 详情内的头像会展开照片集，点击缩略图查看大图；上一张 / 下一张到两端停止。没有图片时显示占位图。

03 的履历文字在 src/content/articles/about/sample.md。使用 `## 教育背景`、`## 专业经历` 等二级标题，页面会自动将各部分排成参考网站的白色信息卡。真实内容填写后，把 sample 改为 false，并移除正文中的示例说明。

## 05 Movie Shelf：添加电影

一部电影对应 src/content/articles/movies/ 中一个 Markdown 文件。可直接复制 [独立电影模板](docs/movie-template.md)；docs 中的模板不会出现在网站电影架。进入这个目录，点击 Add file → Create new file，使用英文文件名（例如 film-01.md），复制 sample.md 后修改。海报集中放在 public/images/movies/；引用路径不写 public。开头元信息示例：

```markdown
---
title: To be filled in
sample: false
order: 1
tag: Movie
date:
poster: /images/movies/film-01.jpg
year: To be filled in
director: To be filled in
genre: To be filled in
runtime: To be filled in
rating: To be filled in
attachment:
attachmentLabel: Download attachment
---
## 观影笔记

To be filled in
```

poster 是海报路径，year / director / genre / runtime / rating 分别是年份、导演、类型、片长和个人评分；不准备填写的字段可以留空。正文用于记录自己的观影笔记。order 越小越靠前。每次提交后，电影列表自动更新，无需修改页面代码。

电影以弧面立体卡片展示，点击侧面的海报、前后按钮或左右方向键手动切换；手机可横向滑动海报区。没有自动播放，也不会从最后一部回到第一部。目前只有一张明确标记的示例，旁边的浅色空海报是布局占位；上传更多电影后会自动替换为实际海报。

## Netlify 自动部署

使用自己的 GitHub 与 Netlify 账号。Netlify 选择 Import an existing project → GitHub → 本仓库，部署分支 main，Base directory 留空。构建命令 npm run check，发布目录 dist，Node.js 22；netlify.toml 已配置。

连接成功后，GitHub 的每次提交会自动触发 Netlify 构建。可在 Deploys 查看日志。内容检查或构建失败时，上一份成功版本继续提供访问。

## 交互

电脑上可拖动卡片任意位置；手机和平板请用手指拖动卡片顶部的金属挂钩（至少 44px 触控区域），在卡片正文上滑动仍可滚动页面。点击卡片打开详情，顶部“复位”可恢复默认布局。

挂钩可使用洞洞板上所有可见孔位，包括最外侧一列、第一排和最后一排。卡片主体允许自然悬出板边，挂钩始终限制在板上；松手后按拖动速度产生短暂惯性，减速后吸附最近孔位。拖动结束不会误开详情，取消触摸时会直接归位；开启系统“减少动态效果”后关闭惯性和吸附动画。初次显示、刷新、复位和窗口尺寸变化后会重新对齐孔位。

弹窗可以关闭、点外部关闭或按 Escape 关闭；上一项 / 下一项和左右方向键按文章顺序循环。长内容在中间区域滚动，关闭和导航保持可见。手机为个人介绍在上、卡片纵向排列，平板为双列。

## 可选本地开发

在允许开发的个人环境安装 Node.js 22.13 或更高版本，运行 npm install、npm run dev。生产构建运行 npm run check，构建预览运行 npm run preview。
