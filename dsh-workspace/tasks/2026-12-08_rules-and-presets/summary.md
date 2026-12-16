# 交付说明：三元规则引擎词库、预设套组与单元测试

- **日期**：2026-12-08
- **状态**：已完成，测试与类型检查全部通过

## 交付文件

| 文件 | 说明 |
| --- | --- |
| `src/lib/rules/catalog-rules.ts` | 规则引擎词库、预设套组与工具函数（新增） |
| `src/lib/rules/catalog-rules.test.ts` | `bun:test` 单元测试，42 个用例（新增） |
| `dsh-workspace/tasks/2026-12-08_rules-and-presets/summary.md` | 本说明 |

未修改任何白名单之外的文件，`src/types/superlative.ts` 保持只读原样。

## 实现内容

### 1. 情绪象限 `MOOD_CONFIGS`
覆盖 `beloved` / `discovery` / `spicy` / `bittersweet` / `lifestyle` 五象限，每项包含中英文标签、气质描述、默认英文印章与中文印章，以及 Tailwind 暖色系配色（`accentClass` / `badgeBg` / `badgeText`）。

### 2. 实体 Schema `ENTITY_SCHEMAS`
覆盖全部 14 种实体，严格按三分法标注数据源：

- `catalog`：song、artist、anime、movie_tv、book、game、podcast
- `hybrid`：place、food、product
- `subjective`：person、moment、quote、custom

每项包含贴切的中文占位标题/副标题/短评、合法的 `lucide-react` 图标名、默认封面比例；联网类型提供 `searchPlaceholder`，`person` / `moment` / `custom` 开启隐私滤镜（`supportsPrivacyFilter`），`quote` 使用纯排版 `text` 比例。

### 3. 评价词库 `MODIFIER_PRESETS`
共 **35** 个预设，均匀覆盖 5 大情绪象限，包含积极词（喜欢、治愈、上头、感动、骄傲、值得、惊喜、相见恨晚、改变认知等）与锐评/真实情绪词（讨厌、过誉、踩雷、浪费时间、失望、抽象、难忘、遗憾、崩溃、社死、怀念、常去、棒的一顿、值消费、智商税等）。`label` 不含“最”，`displayLabel` 负责展示；每个词附带中英印章与建议实体。

### 4. 预设套组 `PRESET_DECKS`
| id | 名称 | 卡片数 |
| --- | --- | --- |
| `classic-2026` | 年度全景 | 12 |
| `acgn-culture` | 精神食粮 · 文娱榜 | 9 |
| `red-black-list` | 人间真实 · 毒舌红黑榜 | 10（5 组红黑对照） |
| `quick-grid-9` | 极简九宫格速填 | 9 |

套组卡片为 `Omit<SuperlativeCard, 'id' | 'order' | 'title'>`，不携带运行时字段，可安全复用。

### 5. 工具函数
- `formatCardPrompt`：拼接 `2026 最喜欢的动漫`，自动去除用户输入中的前导“最”（支持“最最过誉”→“最过誉”）与结尾“的”；`customPromptTitle` 完全覆盖，空评价词降级为“年度 + 实体”，避免出现“最的”。
- `inferMoodForModifier`：先精确匹配词库（label / displayLabel / id），再按关键词表回退推断，未知词默认 `beloved`。
- `createCardFromRule`：用 `crypto.randomUUID()` 生成完整卡片，自动推断象限、套用预设印章；显式覆盖 `mood` 时改用该象限默认印章。
- `createBoardFromDeck`：默认年份为当前年、主题固定 `'editorial-paper'`；未知套组抛出明确错误；卡片与套组数据相互独立。
- `getRandomSuperlativeIdea`：支持排除已用词，候选耗尽时回退到完整词库；返回带象限与推荐理由的灵感。

## 验证结果

```bash
bun test src/lib/rules/catalog-rules.test.ts
# 42 pass / 0 fail / 1214 expect() calls

bunx tsc --noEmit
# 退出码 0，零报错
```

测试覆盖：词库完整性与唯一性、14 种实体字段合法性、四套套组结构、题面拼接（含“最”去重与覆盖逻辑）、象限推断、卡片生成（UUID、尺寸、印章、情绪覆盖）、看板初始化（主题、年份、顺序、数据隔离、异常分支）、随机灵感（排除与回退）。
