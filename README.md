# 范铠闻 · 个人主页

一个用原生 HTML / CSS / JavaScript 手写的单页个人主页，用于展示个人信息、教育经历、技能与联系方式。

- **在线地址**：<http://47.109.84.234/>
- **仓库地址**：<https://github.com/MSJMchen/my-website>
- **作者**：范铠闻 · 四川传媒学院 计算机科学与技术 2026 级

## 页面内容

- 首屏：姓名、可拖拽的卡片式装饰、一句话定位
- 01 关于我
- 02 教育经历
- 03 技能
- 04 联系（邮箱、GitHub）

支持响应式布局、滚动呈现动效与拖拽卡片交互。

## 目录结构

```
.
├── index.html        # 页面全部内容（样式与脚本内联，单文件）
├── images/           # 头像等图片（未放置时页面显示"范"字占位）
├── about-me.md       # 个人介绍草稿
├── website-plan.md   # 网站规划
├── sample.txt        # 课程练习记录
├── notes.md
├── report.txt
├── errors.txt
├── log.txt
└── README.md
```

## 本地预览

不需要任何环境，双击 `index.html` 即可。也可以起一个本地服务：

```bash
python -m http.server 8000
# 浏览器打开 http://localhost:8000
```

## 头像

页面引用 `./images/avatar.png`。放入一张正方形照片即可；如果文件不存在，页面会自动隐藏图片并显示"范"字占位。

## 部署方式

网站部署在云服务器（Ubuntu 22.04 + Nginx）上，服务器目录从本仓库克隆，更新流程：

```bash
# 本地
git add .
git commit -m "更新内容"
git push

# 服务器
cd /var/www/portfolio
git pull
# 若只改静态文件，无需重启 Nginx，刷新浏览器即可
```

## 技术说明

- 纯静态页面，无任何第三方依赖
- 字体使用系统字体，不加载外部字体
- 页面内联 CSS 与 JavaScript，部署时只需一个文件
