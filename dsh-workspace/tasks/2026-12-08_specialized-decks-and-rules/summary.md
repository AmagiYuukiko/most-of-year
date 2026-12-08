# 交付说明：有序 9 大榜单、垂类规则词库与单元测试

- **日期**：2026-12-08
- **状态**：已完成，`bun test` 与 `bunx tsc --noEmit` 全部通过

## 交付文件

| 文件 | 说明 |
| --- | --- |
| `src/types/superlative.ts` | 增量新增 `DeckCategory` / `SeasonalThemeId`，扩展 `PresetDeck` 与 `AnnualBoard` |
| `src/lib/rules/catalog-rules.ts` | 榜单分类、9 套有序榜单、词库扩充、`getOrderedPresetDecks`、`createBoardFromDeck` 写入 `deckId` |
| `src/lib/rules/catalog-rules.test.ts` | 59 个用例，覆盖顺序、分类、垂类实体与正反情绪维度 |
| `dsh-workspace/tasks/2026-12-08_specialized-decks-and-rules/summary.md` | 本说明 |

白名单外文件零改动。

## 1. 类型契约增量（向后兼容）

```ts
export type DeckCategory = 'general' | 'awards' | 'express';
export type SeasonalThemeId = 'christmas-snow' | 'none';
```

- `PresetDeck` 新增必填 `order: number`、`category: DeckCategory`、`iconName: string`，原有字段语义不变。
- `AnnualBoard` 新增可选 `deckId?: string`，老备份（无该字段）仍可正常反序列化。
- `ThemeId` 未改动，季节主题走独立的 `SeasonalThemeId`，不与看板主题耦合。

## 2. 9 套有序榜单（`PRESET_DECKS`，共 87 张卡）

`DECK_CATEGORY_LABELS` 同步提供三分类文案：

| order | id | category | 名称 | 张数 | iconName |
| --- | --- | --- | --- | --- | --- |
| 1 | `classic-2026` | general | 年度全景综合榜 | 12 | Sparkles |
| 2 | `red-black-list` | general | 人间真实 · 毒舌红黑榜 | 10 | Star |
| 3 | `game-awards` | awards | 年度游戏大赏 · TGA 风 | 10 | Gamepad2 |
| 4 | `anime-awards` | awards | 年度二次元 · 动漫专榜 | 10 | Tv |
| 5 | `cinema-awards` | awards | 年度光影 · 影视专榜 | 10 | Film |
| 6 | `music-awards` | awards | 年度耳机 · 音乐专榜 | 9 | Music |
| 7 | `reading-awards` | awards | 年度书房 · 阅读专榜 | 8 | BookOpen |
| 8 | `quick-grid-9` | express | 极简九宫格速填 | 9 | Sparkles |
| 9 | `acgn-culture` | express | 全能文娱总榜 | 9 | Headphones |

设计约束：

- `order` 严格 1..9 且与数组顺序一致，`id` 全局唯一；`iconName` 全部取自 `EntityIcon` 的 `ICON_MAP`（Music / Mic2 / Tv / Film / BookOpen / Gamepad2 / Headphones / MapPin / Utensils / ShoppingBag / User / Sparkles / Quote / Star）。
- 每套首张主奖卡固定 `size: 'wide'`，突出主视觉（含原 `quick-grid-9` 的首张歌曲卡）。
- 垂类专榜全部走 `catalog` / `subjective` 实体，`game` / `anime` / `movie_tv` / `song` / `artist` / `book` / `podcast` 均可直接触发免 Key 联网搜图；`movie_tv`、`book`、`music` 榜额外保留 `quote` 卡承接台词、摘录、歌词。
- 正反情绪兼备：每个 awards 榜同时包含 `beloved` 与 `spicy`，并保留 `bittersweet`（意难平 / 破防）与 `discovery`（黑马 / 相见恨晚）维度；TGA 榜保留 `moment` 承接“最受苦/破防名场面”，动漫榜保留 `person` 承接“年度最爱二次元角色”。
- 卡片题面通过 `customPromptTitle` 覆盖为自然的颁奖措辞（如“年度最佳游戏”“最杀时间电子榨菜”“最意难平 / 后劲最大的书”），避免机械拼接出“最动作的游戏”这类别扭表达。

## 3. 规则词库升级

`MODIFIER_PRESETS` 由 35 个扩到 **52** 个，新增 17 个垂类高质量评价词：

- 游戏：动作、剧情、美术、独立、联机、电子榨菜、受苦
- 动漫：霸权、神回、燃
- 影视：催泪、烧脑、视听震撼、解压、下饭
- 音乐：单曲循环
- 通用：冠军（`displayLabel: '年度最佳'`）

规范性保持不变：`label` 一律不含“最”，`displayLabel` 以“最”或“年度”开头；`stampText` / `cnStampText` 全部非空。`MOOD_KEYWORDS` 同步补充“高开低走 / 催泪 / 受苦 / 烧脑 / 反转 / 燃 / 霸权 / 神回 / 解压 / 下饭 / 榨菜”等回退关键词。

两处配套细节：

1. `findModifierPreset` 增加 `displayLabel === raw` 的精确命中，使“最佳剧情”“最爽动作”“年度最佳”这类自然说法也能回推象限，同时保持原有 label / stripZui 命中逻辑不变。
2. “年度最佳”因 `label` 不能含“最”，改用 `label: '冠军'` + `displayLabel: '年度最佳'` 承载，榜单通过 `customPromptTitle` 输出颁奖措辞。

## 4. 新增导出

- `DECK_CATEGORY_LABELS`：`general` 综合与红黑榜 / `awards` 垂类颁奖专榜（游戏·动漫·影视·音乐·阅读）/ `express` 速填与全能合集，每项含 `label` 与 `desc`。
- `getOrderedPresetDecks()`：按 `order` 升序返回 9 套榜单**副本**（数组、deck、cards 均为新引用），调用方排序或增删不会污染 `PRESET_DECKS`。
- `createBoardFromDeck(deckId, year)`：额外写入 `deckId: deck.id`，卡片 `order` 仍从 0 递增。

## 5. 测试与验证

```bash
bun test src/lib/rules/catalog-rules.test.ts
# 59 pass / 0 fail / 2057 expect() calls

bun test
# 94 pass / 0 fail / 2267 expect() calls（3 个测试文件）

bunx tsc --noEmit
# 退出码 0，零报错
```

新增/更新断言：

- `order` 严格递增 1..9、`id` 唯一且数组顺序与 `order` 一致；卡片数 `[12,10,10,10,10,9,8,9,9]`。
- 三大分类全覆盖（2 general + 5 awards + 2 express）且 `category` 与 id 一一对应；`DECK_CATEGORY_LABELS` 键集与文案校验。
- 9 套榜单 `iconName` 均在 `EntityIcon` 支持列表内、首卡 `wide`、卡内无 `id/order/title`、同套组无重复“词 × 实体”。
- 五套垂类专榜逐一断言实体构成（如 game 榜 9 张 game + 1 张 moment、music 榜 5 song + artist/podcast/quote）、正反情绪象限与关键题面文案。
- 词库扩到 ≥50、新增 17 个垂类词齐全、`label` 不含“最”且 `displayLabel` 前缀合规、label 与 displayLabel 均可回推象限。
- `getOrderedPresetDecks()` 顺序正确且为深一层副本；`createBoardFromDeck` 写入 `deckId`、标题为“年份 · 榜单名”、卡片顺序与 id 唯一性、看板与词库数据隔离、未知 id 抛错。
