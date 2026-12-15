# 范铠闻 — HUMAN.RESUME

整屏幻灯片式个人简历，当前开发分支为 `v2-humanmd`。旧版保留在 `main`，可以随时回退。

## 页面结构

8 个分屏分别对应 8 个 URL hash：

| 分屏 | Hash |
| --- | --- |
| 封面 | `#cover` |
| 关于我 | `#about` |
| 教育经历 | `#education` |
| 技能 | `#skills` |
| 项目 | `#projects` |
| 正在做的事 | `#now` |
| 联系 | `#contact` |
| 索引与 Markdown 原稿 | `#index` |

主要文件：

```text
index.html                 页面结构、真实简历内容、原创 SVG 图形
assets/css/style.css       设计变量、排版、响应式与微动画
assets/js/main.js          导航、动效、拖拽、复制与降级逻辑
assets/fonts/             自托管 woff2 字体与 OFL 许可证
assets/img/portrait.png    可选个人照片，不存在时显示“范”字占位
vendor/                   本地 GSAP、ScrollTrigger、Lenis
```

## 本地预览

在项目目录运行：

```powershell
python -m http.server 8000
```

然后访问 `http://localhost:8000`。也可以把整个目录直接放入任意静态服务器；无需 npm、构建工具或 CDN。

## 操作方式

- 滚轮、触屏纵向滑动或点击底部页码翻屏。
- `↑` / `↓`、`PageUp` / `PageDown`、空格翻屏；`Shift + 空格` 向上。
- `Home` / `End` 跳到首尾；浏览器前进、后退可用。
- 点击右上角 `INDEX` 打开目录，`Esc` 关闭。
- 桌面端可拖拽技能贴纸；贴纸聚焦后也可用方向键移动。
- 点击邮箱复制地址，或使用“直接写邮件”。

## 视觉与动效

- 字体层级：`##` 前缀的粗体大标题 + 斜体衬线英文点缀（括号式表达）+ 等宽大写小标签。
- 分屏色块：纸白、粉、黄、紫、蓝、深绿、橙红依次切换，背景色在换屏时平滑过渡。
- 拼贴素材：描边大数字、胶带、邮戳、旋转徽章、手绘箭头、涂鸦圈、半调网点、条码、蒸汽，全部为原创 SVG/CSS。
- 滚动运镜：分屏内容随滚动轻微推拉；道具层与描边数字以不同速度漂移，形成前后景纵深。
- 文字出场：标题按行遮罩上浮，其余元素按顺序错位浮现；首屏另有独立的时间轴开场。
- 翻页转场：键盘、页码与目录跳转时播放整屏色块遮板 + 页码大字，滚轮与触摸保持连续滚动。

## 字体与许可

字体均来自 Fontsource 发布的开源包，仅保留拉丁字符 woff2，许可证原文在 `assets/fonts/`：

- Bricolage Grotesque Variable：`@fontsource-variable/bricolage-grotesque@5.3.2`，SIL OFL 1.1。
- Instrument Serif：`@fontsource/instrument-serif@5.3.1`，SIL OFL 1.1。
- Cutive Mono：`@fontsource/cutive-mono@5.3.1`，SIL OFL 1.1。

中文不额外下载大字库，使用系统 `Noto Sans SC` / `Microsoft YaHei` 等回退字体。

## 动效库与素材

- GSAP 与 ScrollTrigger：`gsap@3.15.1`，使用 GSAP 标准许可，压缩文件保留原始许可头。
- Lenis：`lenis@1.3.30`，MIT，许可证见 `vendor/Lenis-LICENSE.txt`。
- 星形、箭头、胶带、票根、邮戳、信封、噪点等均为本项目原创 HTML/CSS/SVG，没有引用第三方图片或插画。
- 如添加 `assets/img/portrait.png`，应为本人照片或已获授权的图片。页面加载成功后才用照片替换“范”字占位。

## 性能与可访问性

- 当前页面实际加载资源（含字体、库和许可证文本）约 **330 KB**，低于 5 MB 目标。
- 首屏字体 preload，全部资源同源自托管。
- 支持 `prefers-reduced-motion`：关闭平滑位移、视差、跑马灯和自定义光标，内容直接显示。
- 禁用 JavaScript 时，8 屏内容仍按文档顺序完整可读。
- 提供 skip link、语义化标题、焦点态、原生 `dialog` 焦点约束及状态播报。
- 390px 移动端减少装饰并关闭贴纸拖拽；内容较多的分屏会纵向自然增高，避免裁切文字。

## 部署与回退

新版是纯静态文件，可沿用现有 Nginx 流程：推送分支、在服务器拉取对应分支、刷新站点。当前分支尚未合并到 `main`。

需要查看旧版时：

```powershell
git switch main
```

新版目录不需要构建，Nginx 直接指向项目根目录即可。
