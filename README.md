# 白术麦集团 - 静态站使用说明

## 目录结构

```
newsite/
├── index.html            # 首页（hero + 文章列表）
├── 404.html              # 404 错误页
├── assets/
│   ├── css/
│   │   └── style.css     # 全部样式（复刻原站风格）
│   ├── js/
│   │   └── articles.js   # 自动识别渲染逻辑
│   └── fonts/
│       ├── comfortaa.woff2
│       └── dancingscript.woff2
├── articles/
│   ├── manifest.json      # ★ 文章索引（新增文章在这里追加）
│   ├── jsrt-steam-loco.html
│   └── bai-shu-mai-diet-yi-hao.html
├── tags/
│   ├── 追加包/index.html
│   ├── 软件/index.html
│   └── 素材/index.html
├── media/
│   └── posts/            # 文章图片资源
└── authors/
    └── 小猪迪克/
```

## 新增文章（自动识别）

1. 在 `articles/` 目录下新建文章 `.html` 文件（可复制现有文章模板）
2. 在 `articles/manifest.json` 的 `articles` 数组里追加一条记录：

```json
{
  "id": "my-new-article",
  "title": "新文章标题",
  "file": "my-new-article.html",
  "date": "2025-01-01",
  "author": "小猪迪克",
  "tags": ["追加包"],
  "summary": "文章摘要...",
  "image": "media/my-new-article.png"
}
```

3. 保存后，首页和标签页自动识别并渲染，无需改动其他文件。

## 风格说明

- **深色紫灰背景** `hsl(248,11%,15%)` + **亮黄 accent** `hsl(25,100%,71%)`
- Comfortaa 正文 + Dancing Script 手写风格标题
- 顶部 logo 带虚线装饰（repeating-linear-gradient）
- 文章卡片：标题 / 日期 / 作者 / 标签 / 摘要 / 阅读全文
- 标签页：按 tag 过滤文章列表
- 图片懒加载 + 淡入动画

## 本地预览

在 `newsite/` 目录下起一个静态服务器即可：

```bash
# Python 3
python -m http.server 8080

# 或 Node.js
npx http-server -p 8080
```

然后浏览器打开 `http://localhost:8080/`。

## 与原站差异

原站是 Publii CMS 生成的静态站，每篇文章都是独立 HTML + 内嵌 CSS。本站重构为更标准的目录结构，文章列表由 `manifest.json` 驱动，新增文章只需加一条 JSON 记录。
