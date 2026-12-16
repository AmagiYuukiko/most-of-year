# 任务委托书：免 Key 外部媒体库统一适配器、聚合搜索路由与安全图片代理

- **日期**：2026-12-08
- **委派分类**：`tasks/`
- **可写文件白名单（严格遵守）**：
  - `src/lib/catalog/proxy-security.ts`
  - `src/lib/catalog/adapters.ts`
  - `src/lib/catalog/catalog.test.ts`
  - `src/app/api/catalog/search/route.ts`
  - `src/app/api/image-proxy/route.ts`
  - `dsh-workspace/tasks/2026-12-08_catalog-and-proxy/summary.md`
- **只读参考**：`src/types/superlative.ts`（严禁修改）

## 已实测验证的免 Key 数据源结论（直接按此实现，无需重复联网探测）
1. **Bangumi (`POST https://api.bgm.tv/v0/search/subjects?limit=12`)**
   - 必须携带 `User-Agent: YearMost2026/1.0 (https://github.com/year-most)` 与 `Content-Type: application/json`。
   - Body: `{ keyword: q, filter: { type: [typeCode] } }`：`type=2` 动漫、`type=6` 影视/三次元、`type=1` 书籍、`type=4` 游戏。
   - 封面优先取 `item.images?.large || item.images?.common || item.images?.medium`，中文名优先 `item.name_cn || item.name`，年份取 `item.date?.slice(0, 4)`。
2. **iTunes Search (`GET https://itunes.apple.com/search`)**
   - `song`: `media=music&entity=song&country=tw&limit=10`（若结果为空自动回退 `country=us`），封面将 `artworkUrl100` 中的 `100x100bb` 替换为 `600x600bb` 获得高清专辑图。
   - `artist`: 先查 Deezer 歌手头像（见下），并行查 iTunes `media=music&entity=album&country=tw&limit=10` 按 `artistName` 去重作为中文歌手补充（保留代表专辑封面）。
   - `podcast`: `media=podcast&country=cn&limit=10`（空则回退 `country=us`），封面升级 `600x600bb`。
3. **Deezer Public API (`GET https://api.deezer.com/search/artist?q=...&limit=8` & `/search/track`)**
   - 免 Key，返回歌手真实人像 `picture_xl || picture_big || picture_medium`（域名 `cdn-images.dzcdn.net` / `e-cdns-images.dzcdn.net`）。
4. **IMDb Suggestion API (`GET https://v3.sg.media-imdb.com/suggestion/{firstLetter}/{encodedQ}.json`)**
   - 免 Key！当查询含 ASCII 字母数字时取首字符小写（否则取 `x` 或跳过直接用 Bangumi），返回 `d[]`，过滤有 `i.imageUrl` 的电影/剧集条目（域名 `m.media-amazon.com`），注意把 `._V1_.jpg` 优化为 `._V1_UX600_.jpg` 减小体积提升加载速度。
5. **TVMaze (`GET https://api.tvmaze.com/search/shows?q=...`)**
   - 免 Key，英文剧集补充，封面 `show.image?.original || show.image?.medium`（域名 `static.tvmaze.com`）。
6. **Steam Store Search (`GET https://store.steampowered.com/api/storesearch/?term=...&l=schinese&cc=CN`)**
   - 免 Key，游戏补充，返回 `items[]`（封面 `tiny_image` 或拼接高清头图 `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${id}/header.jpg`）。
7. **Open Library (`GET https://openlibrary.org/search.json?q=...&limit=8`)**
   - 书籍英文补充，超时严格设为 **3500ms**，失败/超时静默忽略，绝不拖慢 Bangumi 主结果。

## 模块实现细则

### 1. `src/lib/catalog/proxy-security.ts`
- 定义严格的图片代理域名白名单 `ALLOWED_IMAGE_HOSTS`（支持精确域名和后缀匹配，例如：`lain.bgm.tv`, `bgm.tv`, `mzstatic.com`, `dzcdn.net`, `media-amazon.com`, `tvmaze.com`, `steamstatic.com`, `steamcdn-a.akamaihd.net`, `openlibrary.org`, `image.tmdb.org`, `wikimedia.org`）。
- 导出 `validateProxyImageUrl(rawUrl: string): { ok: true; url: URL } | { ok: false; reason: string }`：
  - 只允许 `https:`（拒绝 `http:`、`file:`、`data:`、`javascript:`）。
  - 拒绝带用户名/密码的 URL、IP 地址直连（IPv4/IPv6）、`localhost`、内网域名（防 SSRF）。
  - 严格匹配白名单后缀（注意防 `evil-mzstatic.com` 这种前缀欺骗：必须精确相等或以 `.allowedDomain` 结尾）。
- 导出 `toProxyImageUrl(rawUrl?: string): string | undefined`：如果合法则转为 `/api/image-proxy?url=${encodeURIComponent(rawUrl)}`。

### 2. `src/lib/catalog/adapters.ts`
- 实现每个数据源的独立适配器函数（每个请求自带 `AbortSignal.timeout(6000)`，单个源失败绝不抛错崩溃，记录 warning 或降级）。
- 导出 `searchCatalog(type: CatalogEntityType, query: string): Promise<CatalogSearchResponse>`：
  - 内置内存 LRU/TTL 缓存（最多 200 条，TTL 10 分钟），命中时返回 `cached: true`。
  - 路由策略（全部免 Key）：
    - `song`: 并行 `iTunes(tw -> us fallback)` + `Deezer track`，合并去重，最多 12 条。
    - `artist`: 并行 `Deezer artist` + `iTunes album-by-artist`，优先保留带头像的歌手条目，最多 12 条。
    - `anime`: `Bangumi(type=2)`，最多 12 条。
    - `movie_tv`: 并行 `Bangumi(type=6)` + `IMDb suggestion` + `TVMaze`（若输入纯中文则以 Bangumi 为主，仍可并行查其余源做补充），合并去重，最多 12 条。
    - `book`: 并行 `Bangumi(type=1)` + `OpenLibrary(3.5s timeout)`，最多 12 条。
    - `game`: 并行 `Bangumi(type=4)` + `Steam Store`，合并去重，最多 12 条。
    - `podcast`: `iTunes podcast(cn -> us fallback)`，最多 12 条。
  - 必须提供 `clearCatalogCache()` 便于单测。

### 3. `src/app/api/catalog/search/route.ts`
- `GET` 处理函数：校验 `type`（必须在 7 种 `CatalogEntityType` 中）与 `q`（去首尾空格，长度 1~80），非法参数返回 `400 JSON`，正常调用 `searchCatalog` 并返回 `200 JSON`（含 `Cache-Control: public, max-age=300`）。

### 4. `src/app/api/image-proxy/route.ts`
- `GET` 处理函数：读取 `url` query，用 `validateProxyImageUrl` 校验（非法返回 `400`），使用 `fetch(url, { redirect: 'error', signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'YearMost2026/1.0' } })`（或者对允许的重定向二次校验目标 URL！推荐二次校验 redirect 或禁用跳转，保证防 SSRF 绕过），校验上游 `Content-Type` 必须以 `image/` 开头且体积 ≤ 8MB，返回图片字节流并附带 `Cache-Control: public, max-age=86400` 与 `X-Content-Type-Options: nosniff`。

### 5. `src/lib/catalog/catalog.test.ts`
- 使用 `bun:test` 编写离线单元测试（mock `globalThis.fetch`，不依赖外部网络！）：
  - 全面测试 `validateProxyImageUrl` 的白名单通过、SSRF 拦截（localhost、127.0.0.1、169.254.169.254、`http://`、`evil-mzstatic.com`、`user:pass@lain.bgm.tv`）。
  - 测试 `searchCatalog` 对 7 种实体类型的解析、去重、缓存命中、单源超时/500 时的优雅降级。

## 验收标准
- `bun test src/lib/catalog/catalog.test.ts` 全通过。
- `bunx tsc --noEmit` 零报错。
- 严格遵守白名单，在 2 分钟内完成。
