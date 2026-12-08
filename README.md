# 年度之最 · MOST 2026

一个高颜值、本地优先（Local-First）、支持「免 Key 联网媒体库搜图 + 主观自由配图 + 有机瀑布流杂志排版」的个人年度“之最”策展与海报生成网页。

## 核心特性
- **三元规则引擎（最 XX 的 YY）**：覆盖 5 大情绪象限（挚爱高光 / 惊喜发现 / 锐评吐槽 / 情绪切片 / 烟火生活）、35 个评价词与 14 类实体，内置 4 套精选套组与自由拼装器。
- **全品类免 API Key 联网搜图**：开箱直连 Bangumi（动漫/影视/书籍/游戏）、iTunes（音乐/播客）、Deezer（歌手头像）、IMDb & TVMaze（海外影视）与 Steam，配合白名单同源图片代理防跨域、防 SSRF。
- **有机 Bento Masonry 瀑布流**：每张卡片贴合自身原图比例与正文长短，支持跨两列宽卡「左图右文」排版；手机端默认双列小红书式瀑布流（可一键切单列）。
- **4 套杂志级皮肤 & 2× 高清海报工坊**：默认暖纸杂志风，另有拍立得手账、暗夜影院、毒舌红黑报；支持长图 / 三列瀑布流 / 横版展板 / 单卡特写与底部高度自动平衡。
- **本地优先隐私安全**：全部内容与上传照片保存在浏览器 `IndexedDB`，支持带图 JSON 导入导出与隐私模糊/马赛克/匿名剪影滤镜。

## 本地运行

### 使用 Bun（推荐本机运行）
```bash
bun install
bun run dev:bun
# 或生产构建与启动
bun run build:bun
bun run start:bun
```

### 使用 Node.js / npm
```bash
npm install
npm run dev
```

### 运行单元测试
```bash
bun test
```

## 部署到 Netlify（免费）

本项目已内置 [netlify.toml](./netlify.toml)，无需配置任何环境变量或 API Key：

1. 在 GitHub 创建一个新仓库（Public 或 Private 均可）。
2. 将本地仓库推送到 GitHub：
   ```bash
   git remote add origin https://github.com/<你的用户名>/<仓库名>.git
   git push -u origin main
   ```
3. 登录 [Netlify](https://app.netlify.com/) → 点击 **Add new site** → **Import an existing project** → 选择 **GitHub** 并选中刚创建的仓库。
4. Netlify 会自动读取 `netlify.toml`（构建命令 `npm run build`、发布目录 `.next`、Node 20），直接点击 **Deploy**，约 1~2 分钟即可获得免费 HTTPS 网址上线！
