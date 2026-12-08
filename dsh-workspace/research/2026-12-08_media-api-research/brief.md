# 任务委托书：免 Key 公开媒体库 API 实测调研与规则边界评审

- **日期**：2026-12-08
- **委派分类**：`research/`
- **写入边界（严格遵守）**：只读项目文件（`DEVELOPMENT_PLAN.md`、`src/types/superlative.ts`），**禁止修改任何业务源码**；仅将调研与评审结论写入 `dsh-workspace/research/2026-12-08_media-api-research/api-benchmark-report.md`。

## 任务背景
我们要构建「年度之最 · MOST」网页（基于 Next.js App Router + Bun 运行时）。用户明确要求：
1. **包括影视在内的所有联网媒体库，都必须做到开箱即用、完全免 API Key**（不强求用户申请 TMDB Key）。
2. 中文搜索体验必须优秀（覆盖华语歌曲/歌手、中日美动漫/番剧、华语与好莱坞电影剧集、中英文书籍、热门游戏、播客）。
3. 返回的封面图需要能在前端通过同源 `/api/image-proxy` 稳定加载并用于 Canvas 导出高清海报。

## 需要调研与实测的内容
请使用你的 shell / curl / bun 工具，在本机实际请求并测试以下免 Key 公开 API，验证真实可用性、响应延迟、中文搜索命中率、返回封面分辨率及域名（用于图片代理白名单）：

1. **歌曲 (`song`) & 歌手 (`artist`) & 播客 (`podcast`)**：
   - iTunes Search API (`https://itunes.apple.com/search`) — 测试 `country=cn` / `country=hk` / `lang=zh_cn`，验证 `artworkUrl100` 替换为 `600x600bb.jpg` 是否稳定有效；测试歌手头像获取（iTunes artist 是否缺头像？可否用 Deezer API `https://api.deezer.com/search/artist` 或取其热门专辑封面兜底？）。
2. **动漫 (`anime`) & 书籍 (`book`) & 游戏 (`game`) & 影视 (`movie_tv`)**：
   - Bangumi API (`https://api.bgm.tv/v0/search/subjects` POST，携带自定义 `User-Agent`) — 测试 `type=2`(动画)、`type=1`(书籍)、`type=4`(游戏)、`type=6`(三次元/影视) 对中文关键词（如“葬送的芙莉莲”、“沙丘”、“黑神话”、“三体”、“周杰伦”）的命中率与封面域名（如 `lain.bgm.tv`）。
   - iTunes Movie & TV Search (`entity=movie`, `entity=tvSeason`) — 测试对电影/剧集（中文与英文）的免 Key 覆盖率和封面清晰度，能否与 Bangumi 三次元互补？
   - Open Library Search API (`https://openlibrary.org/search.json`) 与 Steam Store Search (`https://store.steampowered.com/api/storesearch/`) — 测试书籍/游戏补充效果。
3. **规则模型边界审计**：
   - 阅读 `src/types/superlative.ts`，指出数据模型或 API 聚合中潜在的边界风险（如重名去重、封面防盗链/防 404、空结果降级、超长标题排版、特殊字符注入等），给出简明可执行建议。

## 验收标准
产出 `dsh-workspace/research/2026-12-08_media-api-research/api-benchmark-report.md`，必须包含：
1. 每个 `CatalogEntityType`（`song` / `artist` / `anime` / `movie_tv` / `book` / `game` / `podcast`）的**实测结果表格**（实测请求 URL、HTTP 状态、真实返回样本字段、中文命中质量评分）。
2. 明确的**主源 + 备选源路由策略**（全部免 Key）。
3. 经过实测验证的 **图片代理域名白名单列表**（供 `/api/image-proxy` 使用）。
4. 对 `src/types/superlative.ts` 的简明边界评审意见。
