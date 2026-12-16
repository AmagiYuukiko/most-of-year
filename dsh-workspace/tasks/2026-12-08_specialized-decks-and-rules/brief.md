# 任务委托书：有序多垂类榜单（游戏/动漫/影视/音乐/阅读）与规则词库升级

- **日期**：2026-12-08
- **委派分类**：`tasks/`
- **可写文件白名单（严格遵守）**：
  - `src/types/superlative.ts`（仅允许向后兼容的增量字段，禁止破坏已有类型）
  - `src/lib/rules/catalog-rules.ts`
  - `src/lib/rules/catalog-rules.test.ts`
  - `dsh-workspace/tasks/2026-12-08_specialized-decks-and-rules/summary.md`

## 任务目标
用户希望进入网页时自己选择榜单，且榜单有清晰的**先后顺序**，并新增细分垂类榜单（参考 TGA 游戏大赏、社区动漫盘点、豆瓣/奥斯卡影视榜、音乐年度报告、年度阅读榜等）。

## 具体修改要求

### 1. `src/types/superlative.ts`（增量扩展）
- 新增类型：
  ```ts
  export type DeckCategory = 'general' | 'awards' | 'express';
  export type SeasonalThemeId = 'christmas-snow' | 'none';
  ```
- 扩展 `PresetDeck` 接口，增加：
  ```ts
  order: number;          // 严格从 1 开始递增的展示先后顺序
  category: DeckCategory; // 'general' 综合入门 | 'awards' 垂类专榜 | 'express' 速填与合集
  iconName: string;       // 合法 lucide-react 图标名（必须与 EntityIcon 支持的一致：Sparkles, Flame, Gamepad2, Tv, Film, Music, BookOpen, Layers, Star 等，注意 EntityIcon 当前支持：Music, Mic2, Tv, Film, BookOpen, Gamepad2, Headphones, MapPin, Utensils, ShoppingBag, User, Sparkles, Quote, Star）
  ```
- 扩展 `AnnualBoard`（可选字段，保持老备份向后兼容）：
  ```ts
  deckId?: string;
  ```

### 2. `src/lib/rules/catalog-rules.ts`
- 新增导出 `DECK_CATEGORY_LABELS: Record<DeckCategory, { label: string; desc: string }>`：
  - `general`: 综合与红黑榜
  - `awards`: 垂类颁奖专榜（游戏 / 动漫 / 影视 / 音乐 / 阅读）
  - `express`: 速填与全能合集
- 扩充 `MODIFIER_PRESETS`（在原有 35 个基础上，增补游戏/动漫/影视/音乐/阅读常见的高质量评价词，例如：动作、剧情、美术、独立、联机、电子榨菜、受苦、霸权、神回、催泪、烧脑、视听震撼、解压、下饭、单曲循环、年度最佳 等，同时保证所有 `label` 不含“最”、`displayLabel` 以“最”开头或贴合既有规范——注意保持原有测试规则 `displayLabel.startsWith('最') || displayLabel.startsWith('年度')` 一致！）。
- 将 `PRESET_DECKS` 升级为 **9 套严格按 `order: 1..9` 排序的精选榜单**（每套卡片的 `entityType` 必须能触发对应的免 Key 联网搜图，且首张主奖卡为 `size: 'wide'` 突出主视觉）：
  1. `order: 1` · `classic-2026`（`general`）「年度全景综合榜」（12 张，保留经典全覆盖）
  2. `order: 2` · `red-black-list`（`general`）「人间真实 · 毒舌红黑榜」（10 张，5 组红黑成对对照）
  3. `order: 3` · `game-awards`（`awards`）「年度游戏大赏 · TGA 风」（10 张）：
     - 参考 TGA 与玩家社区：年度最佳游戏 (`wide`, `game`)、最爽动作/战斗游戏 (`game`)、最佳叙事/剧情游戏 (`game`)、最美美术/配乐游戏 (`game`)、最宝藏独立游戏 (`game`)、最惊喜黑马游戏 (`game`)、最杀时间电子榨菜 (`game`)、最佳联机开黑游戏 (`game`)、最过誉/高开低走游戏 (`game`, `spicy`)、最受苦/破防名场面 (`moment`, `bittersweet`)。
  4. `order: 4` · `anime-awards`（`awards`）「年度二次元 · 动漫专榜」（10 张）：
     - 年度霸权/最爱动画 (`wide`, `anime`)、最治愈番剧 (`anime`)、最燃/打戏最炸动画 (`anime`)、最佳剧情/神回动画 (`anime`)、最美作画/配乐动画 (`anime`)、最意难平动画 (`anime`, `bittersweet`)、最相见恨晚补番 (`anime`, `discovery`)、最惊喜黑马番 (`anime`, `discovery`)、最过誉/高开低走番 (`anime`, `spicy`)、年度最爱二次元角色 (`person`, `beloved`)。
  5. `order: 5` · `cinema-awards`（`awards`）「年度光影 · 影视专榜」（10 张）：
     - 年度最佳电影 (`wide`, `movie_tv`)、年度最佳剧集/下饭剧 (`movie_tv`)、最催泪/破防影视 (`movie_tv`, `bittersweet`)、最烧脑/反转神作 (`movie_tv`, `discovery`)、最震撼视听大银幕 (`movie_tv`, `beloved`)、最治愈解压影视 (`movie_tv`, `beloved`)、最相见恨晚经典补片 (`movie_tv`, `discovery`)、最过誉营销大片 (`movie_tv`, `spicy`)、最浪费时间烂片 (`movie_tv`, `spicy`)、年度最难忘台词 (`quote`, `bittersweet`)。
  6. `order: 6` · `music-awards`（`awards`）「年度耳机 · 音乐专榜」（9 张）：
     - 年度单曲循环王 (`wide`, `song`)、年度最爱歌手/乐队 (`artist`)、最治愈/睡前神曲 (`song`)、最上头/提神神曲 (`song`)、深夜最 emo 的歌 (`song`, `bittersweet`)、最相见恨晚宝藏歌手 (`artist`, `discovery`)、今年最爱听的播客 (`podcast`, `lifestyle`)、最过誉网红神曲 (`song`, `spicy`)、年度最触动歌词 (`quote`, `bittersweet`)。
  7. `order: 7` · `reading-awards`（`awards`）「年度书房 · 阅读专榜」（8 张）：
     - 年度最佳书籍 (`wide`, `book`)、最改变认知的书 (`book`, `discovery`)、最治愈常翻的书 (`book`, `beloved`)、最上头一口气读完的书 (`book`, `beloved`)、最意难平/后劲最大的书 (`book`, `bittersweet`)、最过誉/看不下去的书 (`book`, `spicy`)、年度最喜欢的一句摘录 (`quote`, `lifestyle`)、最喜欢的阅读角落 (`place`, `lifestyle`)。
  8. `order: 8` · `quick-grid-9`（`express`）「极简九宫格速填」（9 张）
  9. `order: 9` · `acgn-culture`（`express`）「全能文娱总榜」（9 张）
- 新增导出 `getOrderedPresetDecks(): PresetDeck[]`（按 `order` 升序返回副本）。
- 更新 `createBoardFromDeck(deckId, year)`：同时写入 `deckId: deck.id`！

### 3. `src/lib/rules/catalog-rules.test.ts`
- 更新并补充单元测试：验证 9 套榜单的 `order` 严格递增（1..9）、无重复 id、三大分类全覆盖、游戏/动漫/影视/音乐/阅读专榜均包含对应实体与正反情绪维度，且 `getOrderedPresetDecks()` 顺序正确。

## 验收标准
- `bun test src/lib/rules/catalog-rules.test.ts` 与 `bun test` 全部通过。
- `bunx tsc --noEmit` 零报错。
- 严格遵守白名单，在 2 分钟内完成。
