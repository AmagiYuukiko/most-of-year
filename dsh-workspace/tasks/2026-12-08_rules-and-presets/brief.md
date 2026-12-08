# 任务委托书：三元规则引擎词库、预设套组与单元测试

- **日期**：2026-12-08
- **委派分类**：`tasks/`
- **可写文件白名单（严格遵守）**：
  - `src/lib/rules/catalog-rules.ts`
  - `src/lib/rules/catalog-rules.test.ts`
  - `dsh-workspace/tasks/2026-12-08_rules-and-presets/summary.md`（简短交付说明）
- **只读参考**：`src/types/superlative.ts`（严禁修改此文件）

## 任务目标
基于 `src/types/superlative.ts` 中已冻结的类型，构建「年度之最 · MOST」的核心规则引擎模块 `src/lib/rules/catalog-rules.ts`，并编写覆盖全面的 `bun:test` 单元测试。

## 必须导出的内容与要求
1. `MOOD_CONFIGS: Record<MoodCategory, { label: string; shortLabel: string; description: string; defaultStamp: string; cnStamp: string; accentClass: string; badgeBg: string; badgeText: string }>`
   - 覆盖全部 5 大情绪维度：`beloved`（挚爱高光）、`discovery`（惊喜发现）、`spicy`（锐评吐槽）、`bittersweet`（情绪切片）、`lifestyle`（烟火生活）。
2. `ENTITY_SCHEMAS: Record<EntityType, EntitySchema>`
   - 覆盖全部 14 种实体：`song`, `artist`, `anime`, `movie_tv`, `book`, `game`, `podcast`, `place`, `food`, `product`, `person`, `moment`, `quote`, `custom`。
   - 每个实体的 `dataSourceMode`、`aspectRatio`、`supportsPrivacyFilter`、中文占位文案与 `searchPlaceholder` 需贴切、自然、有趣。
   - `iconName` 使用合法的 `lucide-react` 图标名字符串（如 `Music`, `Mic2`, `Tv`, `Film`, `BookOpen`, `Gamepad2`, `Headphones`, `MapPin`, `Utensils`, `ShoppingBag`, `User`, `Sparkles`, `Quote`, `Star`）。
3. `MODIFIER_PRESETS: ModifierPreset[]`
   - 至少提供 24 个高质量中英文评价词，均匀覆盖 5 大情绪象限，既包含积极正向（喜欢、治愈、上头、感动、骄傲、值得、惊喜、相见恨晚、改变认知），也包含锐评吐槽与真实情绪（讨厌、过誉、踩雷、浪费时间、失望、抽象、难忘、遗憾、崩溃、社死、怀念、常去、最棒的一顿、最值消费、智商税）。
4. `PRESET_DECKS: PresetDeck[]`
   - 提供 4 套精心编排的预设套组：
     1. `classic-2026`（「2026 年度全景」，12 张：涵盖用户提到的最喜欢的人、景点、歌、歌手、动漫、影视、书 + 最惊喜、最值消费、最过誉、最讨厌、年度关键词）
     2. `acgn-culture`（「精神食粮 · 文娱榜」，9 张）
     3. `red-black-list`（「人间真实 · 毒舌红黑榜」，10 张，红黑成对呈现）
     4. `quick-grid-9`（「极简九宫格速填」，9 张）
5. 工具函数：
   - `formatCardPrompt(card: Pick<SuperlativeCard, 'modifier' | 'entityType' | 'customEntityLabel' | 'customPromptTitle'>, year?: number): string` — 例如返回 `"2026 最喜欢的动漫"` 或 `"最过誉的电影"`（妥善处理“最”字不重复，如用户已经输入了“最过誉”也能去重处理！）。
   - `inferMoodForModifier(modifier: string): MoodCategory` — 根据用户输入或选择的修饰词智能推断所属情绪象限。
   - `createCardFromRule(params: { modifier: string; entityType: EntityType; mood?: MoodCategory; customEntityLabel?: string; size?: CardSize; order: number }): SuperlativeCard` — 生成结构完整、带默认 stampText 的新卡片（使用 `crypto.randomUUID()`）。
   - `createBoardFromDeck(deckId: string, year?: number): AnnualBoard` — 从套组初始化完整看板，默认主题必须为 `'editorial-paper'`（暖色调）。
   - `getRandomSuperlativeIdea(excludeModifiers?: string[]): { modifier: string; entityType: EntityType; mood: MoodCategory; reason: string }` — “帮我想一个之最”随机灵感生成器。

## 验收标准
1. 严格通过 `bun test src/lib/rules/catalog-rules.test.ts` 与 `bunx tsc --noEmit`（零报错）。
2. 代码干净简洁，避免冗余，控制在 2 分钟内完成。
