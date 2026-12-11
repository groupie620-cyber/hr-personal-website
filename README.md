# Portfolio OS · 个人网站框架

React + Vite + CSS 静态网站，参考 [holalilyliu 的作品集](https://holalilyliu-portfolio.pages.dev/) 的复古桌面呈现：蓝色系统界面、奶油色窗口、黄色硬阴影、像素图标、错落 launcher 和 FOOTPRINTS 摄影地图。

这是通用个人作品集框架。个人资料保留为 **To be filled in**；每个栏目有明确标记的 **Sample content, to be replaced · 示例内容，待替换**。已有 18 部电影保留，《你的婚礼》不在列表中。

参考站作者的个人信息、真人照片和作品不会成为你的内容。图标与占位人像由可编辑 SVG 代码绘制，PNG 在 GitHub 云端生成。首次构建仅由 GitHub Actions 从你已有的公开网站恢复原有电影海报；不下载参考站、TMDB 或任意外站海报。覆盖范围与差异见 [还原范围](docs/还原范围.md)。

发布使用云端文本编辑方式：只创建本次生成的源码、配置、Markdown 和 SVG 文本，不从公司电脑上传图片、截图、附件或其他文件。云端生成图片并保存到仓库，后续文字修改直接复用。

## 你以后主要修改这些文件

| 想做什么 | 修改哪里 |
| --- | --- |
| 改名字、介绍、联系方式和首页文字 | `src/content/site.json` |
| 新增文章、项目或电影 | `src/content/articles/对应栏目/新文件.md` |
| 在允许使用的个人设备添加头像、照片和海报 | `public/images/` |
| 在允许使用的个人设备添加 PDF 和其他附件 | `public/attachments/` |
| 复制现成模板 | `templates/` |

从 [中文修改指南](docs/修改指南.md) 开始，按照 GitHub 网页上的铅笔按钮、**Add file** 和 **Commit changes** 操作即可，不需要编程。配置顶部 `_notes` 有编号备注；[字段位置对照](docs/字段位置对照.md) 和 [编号示意图](public/images/guide-field-map.png) 告诉你每项修改最终出现在什么画面。

新增 Markdown 文件会自动进入对应栏目。`order` 控制顺序；`published: false` 暂时隐藏网页内容；`sample: false` 去掉示例标记。公开仓库中的文件与历史仍可被读取，网页隐藏不等于保密。

## 栏目与交互

首页保留 ABOUT、SKILLS、EXPERIENCE、PROJECTS、ARTIFACTS、PLAY、ACADEMIC、AWARDS、CONTACT，并加入 MOVIES。顶部提供文件柜、个人资料、项目和联系菜单；摄影地图保留顶部摄像机和底部 FOOTPRINTS 两个入口。

栏目使用同一种系统弹窗，支持长内容滚动、关闭、Escape、返回和可分享链接。MOVIES 提供不循环的轮播、全部海报和单片详情；详情只保留海报、片名、年份、导演、地区和类型。ABOUT 的头像可以打开个人相册。FOOTPRINTS 收录 Markdown 地点、照片和随笔。

原站桌面图标的错落来自固定布局，并不能拖动。新框架沿用这种行为，不引入旧洞洞板的挂钩、拖拽或复位按钮。桌面采用错落布局，窄屏采用可读的排列；从内页返回统一进入同一个首页。

File 文件柜还提供学习笔记、工具收藏、灵感记录和阅读清单入口，内容分别放在 `articles/notes`、`tools`、`ideas`、`reading`。这些入口使用统一系统窗口，不增加首页 launcher 图标。

## 本地预览与检查

需要 Node.js 22.13 或更新版本：

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm run dev
```

开发预览默认地址：http://localhost:5174/ 。生产检查及预览：

```bash
pnpm run check
pnpm run preview
```

`check` 会执行内容解析回归检查、准备图片、导出 PNG、检查内容格式和地点坐标，再生成 `dist/`。本地缺失原海报时不会下载，自动恢复仅允许在自己的 GitHub Actions 云端运行。页面路径使用 hash，适合 GitHub Pages 和 Netlify；刷新或直接分享详情不需要服务器重写规则。

## 自动部署

仓库：https://github.com/groupie620-cyber/hr-personal-website 。正式网站地址：https://groupie620-cyber.github.io/hr-personal-website/ 。线上版本以 GitHub Actions 最新成功发布的提交为准；本地预览与线上版本可能不同。

GitHub 仓库 **Settings → Pages → Source** 选择 **GitHub Actions**。提交 `main` 后，工作流准备云端图片、检查并构建网站，将指定图片目录写回仓库，成功后发布 `dist/`；构建使用 `/hr-personal-website/` 路径。可以在 **Actions** 查看结果。后续已存在的海报不重新下载。

首次 GitHub 云端构建成功并将图片保存进仓库后，再启用 Netlify。Netlify 中选择 **Import an existing project → GitHub → 本仓库**，选择 `main`，构建命令 `npm run check`，发布目录 `dist`，Node.js 22。`netlify.toml` 已提供配置。登录与授权只在你的 GitHub、Netlify 官网完成，不需要把密码或令牌交给我。

日常内容更新与回退步骤见 [修改指南的发布说明](docs/修改指南.md)。公司电脑不执行文件上传或 git push；需要添加新照片或附件时，另在你允许使用的个人设备操作。
