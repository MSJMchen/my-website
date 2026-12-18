# 范铠闻 — HUMAN.RESUME

一个以「摄影棚场景 + 黑胶唱片」为视觉主题的个人简历网站。整站共 9 个章节，每一屏是一张原创场景图叠加可动的道具元素，滚动时以圆形遮罩、擦除、推近等转场切换。

- **在线地址**：<http://47.109.84.234/>（阿里云轻量应用服务器 · Ubuntu 22.04 · Nginx）
- **仓库地址**：<https://github.com/MSJMchen/my-website>
- **作者**：范铠闻 · 四川传媒学院 计算机科学与技术 2026 级

## 页面结构

| 章节 | Hash | 内容 |
| --- | --- | --- |
| 00 开场 | `#intro` | 33⅓ RPM 唱盘，滚动后镜头拉远进入封面 |
| 01 封面 | `#cover` | FKevin. / 范铠闻、专业年级、引言、贴纸拼版 |
| 02 关于 | `#about` | 一份还在写的简历 |
| 03 教育经历 | `#education` | 四川传媒学院（2026—2030）、高新一中陆港中学（2023—2026） |
| 04 技能 | `#skills` | 命令行 / Markdown / Git / Python |
| 05 项目 | `#projects` | 这个网站：纯静态、无构建工具、手写 HTML / CSS / JS |
| 06 近况 | `#now` | 大提琴、拍立得、旅行 |
| 07 喜好 | `#taste` | 黑胶、雕塑、杂志、美剧 |
| 08 联系 | `#contact` | 邮箱、GitHub |

## 目录结构

```text
index.html                    页面结构、九屏内容与原创 SVG 贴纸
assets/css/style.css          设计变量、排版、响应式、场景与动效
assets/js/main.js             翻屏、转场、视差、视差相机、贴纸拖拽、目录
assets/fonts/                 Bricolage Grotesque / Instrument Serif / Cutive Mono
assets/img/scenes/            场景图 scene-0 ~ scene-7
assets/img/ref/               参考图（雕塑、贴纸、剧集截图等）
assets/img/props/             透明底道具图（黑胶唱片、杂志等）
vendor/                       本地 GSAP、ScrollTrigger、Lenis
README.md
```

## 本地预览

```powershell
python -m http.server 8000
```

浏览器访问 `http://localhost:8000`。也可以直接双击 `index.html` 打开；全站字体、脚本、图片都在本地，不依赖 CDN 或构建工具。

## 操作方式

- 滚轮、触屏纵向滑动，或点底部 `scroll` 按钮翻屏
- `↑` / `↓`、`PageUp` / `PageDown`、空格翻屏；`Home` / `End` 跳首尾
- 点右上角 `INDEX` 打开九章总览，点击卡片跳转，`Esc` 关闭
- `watch` 可自动巡场；点击右下角圆章或品牌回到开场
- 联系屏可点击邮箱复制地址

## 视觉与动效

- 开场：黑胶唱片自转，滚动后唱片飞向封面场景中的真实唱机位置
- 场景：8 张摄影棚场景图，每屏配独立道具动效（呼吸、摇摆、旋转、反光扫过、电视换台、来电晃动）
- 视差：滚动进度驱动场景推拉；鼠标位置驱动多层景深位移
- 转场：翻屏时使用圆形遮罩 / 擦除 / 推近等六种转场轮换
- 文字：标题逐行上浮、内容错位浮现；配等宽小标签与描边章节数字
- 细节：纸张噪点、半调网点、旋转徽章、竖向跑马灯、自定义光标、顶部进度条

## 技术栈

- HTML5 + CSS3 + 原生 JavaScript，无构建工具、无框架
- GSAP 3.15.1 + ScrollTrigger + Lenis 1.3.30（压缩文件放在 `vendor/`，本地引用）
- 字体全部自托管：Bricolage Grotesque Variable、Instrument Serif、Cutive Mono（SIL OFL 1.1，许可证在 `assets/fonts/`）

## 部署方式

网站部署在阿里云轻量应用服务器（Ubuntu 22.04 + Nginx 1.18）上，Nginx 的 `root` 指向 `/var/www/portfolio`，`server_name` 为公网 IP `47.109.84.234`。服务器上的目录是 GitHub 仓库的克隆，更新流程：

```bash
# 本地
git add .
git commit -m "更新说明"
git push origin main

# 服务器
ssh root@47.109.84.234
cd /var/www/portfolio
git pull
```

静态文件更新后刷新浏览器即可，无需重启 Nginx。

## 字体与素材

- 字体：Fontsource 开源包，仅保留拉丁字符 woff2，许可证原文在 `assets/fonts/`
- 原创：场景图、贴纸、图标、页面结构与动效均为本项目制作
- 参考剧照、唱片封面等图片仅用于个人简历展示，版权归原作者所有
- 场景图位于 `assets/img/scenes/`，替换同名文件即可更换画面
