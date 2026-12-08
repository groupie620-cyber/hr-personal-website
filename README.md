# 陈德基-PORTFOLIO 个人作品网站

React + Vite + CSS 静态网站。参考洞洞板和吊牌风格，包含六个栏目、可拖动卡片、孔位吸附、可滚动详情弹窗、前后导航、邮箱复制、外链和未来附件入口。

本仓库的代码和占位文章直接在 GitHub 网页创建，不包含工作电脑上的原文件或其他项目资料。个人信息全部为 **To be filled in**；HR 栏目使用 **Sample content, to be replaced** 示例，Movie Shelf 已录入用户提供的电影清单。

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

## 05 Movie Shelf：电影片单与详情

05 同时保留立体轮播和全部电影网格。点击轮播中的海报或网格中的任意电影，会在当前弹窗内展开详情；返回后保留原来的轮播位置和滚动位置。前后按钮、左右方向键与手机横向滑动都在两端停止，不自动播放或循环。详情只显示海报、片名、导演、年份、地区与类型，不显示已看标签、主演、片长、评分或个人评价。

当前录入截图中可见的 18 部电影，已排除《你的婚礼》。电影年份按截图记录保留；部分数据库使用公映年份，可能与首映年份不同。

一部电影对应 src/content/articles/movies/ 中一个 Markdown 文件。可直接复制 [独立电影模板](docs/movie-template.md)，docs 中的模板不会出现在片单。进入 movies 目录，点击 Add file → Create new file，使用英文文件名，如 film-01.md。元信息示例：

```markdown
---
title: To be filled in
sample: false
order: 19
tag: Movie
date:
poster: /images/movies/film-01.webp
posterSource:
year: To be filled in
director: To be filled in
genre: 剧情 / 动画
country: To be filled in
source:
attachment:
attachmentLabel: Download attachment
---
<!-- 此文件只保存电影客观资料。 -->
```

修改 title（片名）、year（年份）、director（导演）、country（地区）和 genre（类型，多项用 / 分隔）。order 越小越靠前。提交后列表和详情自动更新，无需修改页面代码。

海报集中使用 /images/movies/ 路径。目前的清晰海报由云端构建时从 posterSource 下载、压缩为 500 像素宽的 WebP，并发布为本站静态图片，访客无需连接外站图片服务器。source 是单片详情中的电影资料链接。

替换或新增自己的海报时，在允许上传图片的设备上，将文件通过 GitHub 的 Add file → Upload files 放到 public/images/movies/，再填写 poster 路径，posterSource 留空。可使用 JPG、PNG 或 WebP；文件名和路径必须一致。若使用远程 posterSource 自动获取海报，则 poster 需要使用 /images/movies/英文文件名.webp，来源图片至少 500 像素宽。已上传的本地海报优先使用，不会被构建脚本覆盖。

## GitHub Pages 自动发布（当前在线版本）

在线地址：https://groupie620-cyber.github.io/hr-personal-website/

仓库 Settings → Pages 的 Source 已设为 GitHub Actions。网页编辑后点击 Commit changes，Actions 中的 Publish website to GitHub Pages 会自动检查内容、生成清晰海报、构建并发布。工作流只发布这个网站，不会读取工作电脑文件；多个连续提交会自动取消过时构建。公开仓库使用免费的 GitHub Pages 托管。

日常仍可按上面的 GitHub 网页步骤修改内容。需要一次修改多个文件时，可使用 GitHub 的 github.dev 网页编辑器统一提交，避免重复构建。

## Netlify 自动部署（兼容保留）

Netlify 当前免费部署额度已耗尽，最新版暂由 GitHub Pages 提供。代码仍兼容 Netlify；额度恢复后可按以下设置发布。使用自己的 GitHub 与 Netlify 账号。Netlify 选择 Import an existing project → GitHub → 本仓库，部署分支 main，Base directory 留空。构建命令 npm run check，发布目录 dist，Node.js 22；netlify.toml 已配置。

连接成功后，GitHub 的每次提交会自动触发 Netlify 构建。可在 Deploys 查看日志。内容检查或构建失败时，上一份成功版本继续提供访问。

## 交互

电脑上可拖动卡片任意位置；手机和平板请用手指拖动卡片顶部的金属挂钩（至少 44px 触控区域），在卡片正文上滑动仍可滚动页面。点击卡片打开详情，顶部“复位”可恢复默认布局。

挂钩可使用洞洞板上所有可见孔位，包括最外侧一列、第一排和最后一排。卡片主体允许自然悬出板边，挂钩始终限制在板上；松手后按拖动速度产生短暂惯性，减速后吸附最近孔位。拖动结束不会误开详情，取消触摸时会直接归位；开启系统“减少动态效果”后关闭惯性和吸附动画。初次显示、刷新、复位和窗口尺寸变化后会重新对齐孔位。

弹窗可以关闭、点外部关闭或按 Escape 关闭；上一项 / 下一项和左右方向键按文章顺序循环。长内容在中间区域滚动，关闭和导航保持可见。手机为个人介绍在上、卡片纵向排列，平板为双列。

## 可选本地开发

在允许开发的个人环境安装 Node.js 22.13 或更高版本，运行 npm install、npm run dev。生产构建运行 npm run check，构建预览运行 npm run preview。
