# v2 引导流程 / 侧边工作栏 / 圣诞初雪主题 独立只读审计

- **日期**：2026-12-08
- **审计人**：独立评审（lead）
- **范围**：`OnboardingGate`、`SideWorkspace`、`ChristmasSnowOverlay`、`SeasonalMastheadDecor`、`TopNav`、`EditorialHeader`、`YearMostApp`、`useBoardStore`
- **方式**：纯静态只读审阅；`src/` 零改动。另跑了 `tsc --noEmit`（0 报错）与 `bun test`（94 pass / 0 fail）
- **结论**：结构与主题完成度高，但存在 **1 个 P0**（从「开篇引导页」进入后无法返回，点开始即静默覆盖整本看板且不可撤销）、**3 个 P1**、**10 个 P2**。

| 级别 | 数量 | 关键词 |
| --- | --- | --- |
| P0 | 1 | 重进引导页 = 单程票，开始即清空当前看板、无确认无撤销 |
| P1 | 3 | 抽屉跨断点锁死滚动、引导页无返回、reduced-motion 雪花 resize 后消失 |
| P2 | 10 | 雪花层级/浅色可见度、废弃文件、示例署名、onboarded 记忆、宽度协同、性能、暗色对比度等 |

---

## P0（必须修复：整本看板可被静默覆盖）

### P0-1 「开篇引导页」是单程票：没有返回/取消，点「开始」直接重建看板，且不可撤销
- **文件**：`src/components/SideWorkspace.tsx:358-369`（入口）、`src/components/OnboardingGate.tsx:23-36, 313-362`（只有 `onComplete`，无 `onCancel`）、`src/store/useBoardStore.ts:246-275`（`completeOnboarding`）、`277-279`（`reopenOnboarding`）
- **问题**：
  1. 侧栏底部的「开篇引导页」文案听上去只是「看看选榜页」，但 `OnboardingGate` 没有任何返回按钮、没有 Esc、也没有路由可退；唯一两个出口都是 `onComplete`：
     - 「以「xx」开始」→ `completeOnboarding` 用 `createBoardFromDeck` **新建整块 board**，`schedulePersist(fresh, set, true)` 直接按年份覆盖落盘；
     - 「先载入示例」→ `loadShowcaseDemo` 覆盖全部卡片。
  2. `completeOnboarding` **不写 `lastSnapshot`**，toast 也不带 `allowUndo` → 已填文字、已传照片、卡片排序全部一次性消失，撤销按钮不出现。
  3. 这与 v2 已修好的 `applyDeck('replace')` 形成反差：侧栏换榜有 `confirm` + 快照可撤销（`SideWorkspace.tsx:90-101`、`useBoardStore.ts:348-363`），而「重进引导页」这条新路径绕过了全部保护。
  4. 附带：双击榜单卡（`OnboardingGate.tsx:208-214`）会直接 `onComplete`，在重进场景下等于「双击即清空」，且界面没有任何「双击开始」的提示。
- **影响**：用户点「开篇引导页」想换个榜看看 → 找不到返回 → 只能点开始 → 整本年刊被空模版覆盖，刷新也无法恢复（图片 blob 还留在 IndexedDB 变成孤儿）。
- **修复建议**（按最小改动排序）：
  1. `OnboardingGate` 增加 `onCancel`，仅在「非首访」时显示「← 返回当前看板」；`reopenOnboarding` 里记一个 `onboardingMode: 'first-visit' | 'review'`。
  2. `completeOnboarding` 在已有 `filledCount > 0` 时先 `confirm`，并把旧 board 写入 `lastSnapshot` + toast 带撤销（与 `applyDeck` 完全一致）。
  3. 重进场景若选中的就是当前 `deckId`，直接视为「取消」返回，不重建看板。

---

## P1（强烈建议：边界交互失效）

### P1-1 移动端抽屉打开时跨过 `lg` 断点 → `body` 滚动被永久锁死，且无法关闭
- **文件**：`src/components/SideWorkspace.tsx:76-88`（只在 `mobileOpen` 变化时加/解 `overflow:hidden`）、`460-479`（遮罩 `lg:hidden`）
- **问题**：在 900px 平板打开抽屉后旋转到横屏（≥1024px），或桌面窗口拉宽跨过 1024px：遮罩因 `lg:hidden` 直接 `display:none`，但 effect 不会重跑，`document.body.style.overflow` 仍是 `hidden`；此时关闭按钮、TopNav 的 `lg:hidden` 入口都不可见 → 页面完全不能滚动，只能刷新。
- **修复建议**：在同一个 effect 里加 `matchMedia('(min-width: 1024px)')` 监听，命中即 `onCloseMobile()`；或把抽屉容器改成 `mobileOpen &&` + `useMediaQuery` 双条件渲染，让状态与 DOM 同步。

### P1-2 `prefers-reduced-motion` 下窗口 resize 会把雪花全部擦掉（且不再重绘）
- **文件**：`src/components/ChristmasSnowOverlay.tsx:145-149`、`50-60`
- **问题**：静态分支注册了 `resize`，但 `resize()` 内部只改 `canvas.width/height`（赋值即清空画布）并重设 transform，**没有再次 `drawFrame(false)`**。开启「减弱动态效果」的用户只要缩放窗口 / 旋转设备 / iOS 地址栏收起，雪景就变成一张空白 canvas，直到开关主题或刷新。
- **修复建议**：`const resize = () => { ...; if (prefersReduced) drawFrame(false); }`（把 `prefersReduced` 提前到 resize 定义之前），非静态分支不受影响。

### P1-3 首访/重进引导页的 9 榜卡片在 390px 下约 3 屏，且「双击开始」是隐藏且危险的手势
- **文件**：`src/components/OnboardingGate.tsx:119-119`（注释称「1 屏极简两步仪式」）、`199-306`、`208-214`
- **问题**：三组共 9 张卡，每张含序号、图标、标题、tagline、最多 4 个题面胶囊，390px 下单卡约 140–160px，加分组标题整体约 1700–1900px——与「1 屏极简」的自我描述不符；固定底栏虽缓解了「找不到开始」，但中段信息密度偏高。
  - `onDoubleClick` 直接开始：移动端双击可能被浏览器当作缩放/双击事件，一旦触发就是 P0-1 的破坏性路径，且没有任何视觉提示。
- **修复建议**：移除 `onDoubleClick`（或仅在首访且无内容时保留）；把 9 张卡压成「序号 + 名称 + 1 行题面」的紧凑行（尤其 mobile），或默认只展开 `general` 两组、`awards` 折叠为「5 套垂类专榜」一行。

---

## P2（性价比高的打磨项）

1. **废弃文件未清理**：`src/components/DeckPickerModal.tsx`（211 行）全仓库零引用（`grep` 仅命中自身），其旧逻辑已被 `SideWorkspace` + `OnboardingGate` 取代，建议删除；`docs/README` 与 v1 评审里的引用一并更新。
2. **雪花层级盖在正文之上**：`YearMostApp.tsx:190-193` 的 canvas 是 `fixed z-20`，而主内容容器是 `z-10`（`231`），所以雪是**下在卡片文字和封面之上**；但引导页里内容为 `z-30`，雪又跑到面板背后，两个页面观感不一致（同一组件、两套层级）。浅色主题尤其明显：纯白雪花（`ChristmasSnowOverlay.tsx:135`）落在 `#FFFDF8` 卡片上只剩一圈灰影。建议 canvas 降到 `z-0`/`z-[1]`（正文 `z-10` 之上不加层），浅色主题改用冷灰白 `rgba(246,250,255,…)` 并保留暖灰 shadow。
3. **浅色主题雪花「可见度」不均衡**：`editorial-paper`/`polaroid`/`bold-tabloid` 三套浅底共用同一套白色 + 暖灰阴影参数；`bold-tabloid` 的卡片是接近纯白 `#FAF6EC`，雪几乎不可见，而在红黑大字上又偏亮。建议按 `theme.id` 给 3 档 alpha（0.35 / 0.5 / 0.65），而不是只按 `isDark` 二值。
4. **暗色主题上两处绿色写死导致对比度不足**：`OnboardingGate.tsx:108-112` 的雪花图标、`SideWorkspace.tsx:435-438` 折叠态雪花，都固定 `#3C664F`；在 `midnight-cinema`（`surfaceBg #1D1A22`）上几乎是黑绿对黑，基本看不见。建议与 TopNav（`#7AE3B8`）统一走 `theme.isDark ? '#7AE3B8' : '#3C664F'`。
5. **「看示例」会给用户塞一个假署名**：`useBoardStore.ts:476` `const author = current.authorName || 'Saki'`，首访留空署名点「先载入示例看看效果」，刊头会变成「2026 · Saki 的年度之最」，用户多半不会注意到。建议示例署名留空或固定写「示例」。
6. **`onboarded` 记忆的两个漏洞**：`completeOnboarding` 里 `void setMetaValue('onboarded', 1)`（`260`）是 fire-and-forget，点开始后立刻刷新可能被中断重进引导页；无痕/配额受限（`storageStatus === 'degraded'`）时写入永远失败，而空看板又过不了 `hasAnyFilled` 兜底（`205`），于是**每次刷新都回引导页**。建议 `await setMetaValue` 后再关引导页，并在 `board.deckId` 存在时也算已引导。
7. **桌面折叠在超大屏「折了个寂寞」**：`YearMostApp.tsx:250` 的 `main` 是 `flex-1 max-w-6xl`。视口 ≥ ~1428px 时，展开态主区已顶到 1152px，折叠后宽度不再增加，只是整体右移约 138px——用户感知为「内容突然跳一下」而不是「变宽」。若要保留折叠价值：折叠时给 `max-w-7xl`，或桌面端把侧栏改为 `absolute` 浮层不占列宽。
8. **折叠动画期间 masonry 每帧重算**：`BentoBoard.tsx:150-165` 的 `ResizeObserver` + `252-274` 的 `useMemo` 会在 200ms `transition-all` 里被触发约 12 次，每次全量 re-layout；卡片还有 220ms `left/top` 过渡（`91-107`），卡片数与过渡时长错位时会轻微「追不上」。建议折叠用 transform 或把过渡期间的重排 rAF 合并（一帧只算一次），并把卡片过渡缩到 180ms。
9. **侧栏未 memo，打字时整列 9 榜重渲染**：`SideWorkspace` 接收的全是内联箭头函数，`YearMostApp` 每敲一个字（`updateCard` 同步 `set(board)`）都会重渲染 9 张榜单卡。建议 `memo(SideWorkspace)` + `useCallback` 稳定回调，或 `decks` 列表单独抽成 memo 组件。
10. **其他小项**：
    - `desktopSidebarCollapsed` / `mobileSidebarOpen` 都不持久化，刷新后回到展开态（`YearMostApp.tsx:82-83`）。
    - 抽屉无焦点陷阱、无初始焦点、背景无 `aria-hidden`；遮罩顶部没有 safe-area padding（PWA/刘海屏下标题贴边），而底栏用了 `pb-safe`。
    - 雪花性能：浅色模式每帧对最多 50 个圆逐个设 `shadowBlur`（`129-138`），低端安卓可能掉帧；建议预渲染 3 种雪花 sprite（离屏 canvas）后 `drawImage`。
    - 雪花数量只在初始化时按宽度取 28/50（`62`），resize 后不重算；桌面缩到手机宽度会偏密。
    - `ChristmasSnowOverlay` 的 effect 依赖 `[enabled, theme.isDark]`（`169`），但绘制函数闭包引用了整个 `theme`；当前只用 `isDark` 所以无 bug，后续若按 `theme.id` 调色务必把 `theme.id` 加进依赖。
    - `completeOnboarding` 在 `loadDemo` 分支会连续两次 immediate persist（先空模版、后示例，`261` + `491`），存在极小概率后写先落；建议合并为一次落盘。
    - `applyDeck('append')` 用 `baseOrder = current.cards.length`（`365`），若历史数据 `order` 不连续会出现重复序号；建议按 `max(order)+1`。
    - 引导页榜单卡是 `<button>` 内嵌 `<h3>`（`246`），HTML 内容模型不合法，部分读屏器会把标题读成按钮名的一部分；建议 `h3` 换 `span` 或外层改 `div role="button"`。
    - 季节主题默认开启且对老用户无提示（`useBoardStore.ts:214-215`）：`seasonalMeta === undefined` 一律当作 `christmas-snow`，等于给所有存量用户默认下雪，建议只在 12 月或首访默认开启。

---

## 已验证正常 / 做得好的部分

- **刷新记忆**：`onboarded` meta + `hasAnyFilled` 双兜底（`useBoardStore.ts:189-227`），正常存储下首访只出现一次；重进引导页后刷新会正确回到看板（`onboarded` 仍为 1），不存在「刷新进不去」的死循环。
- **宽度协同主路径**：侧栏 `w-14 ↔ w-[276px]` 与 `BentoBoard` 的 `ResizeObserver`（`BentoBoard.tsx:150-165`）+ `computeBentoMasonryLayout` 配合正确，1024–1428px 区间折叠会真正增宽并平滑重排（仅超大屏是 P2-7）。
- **抽屉滚动**：`flex-1 overflow-y-auto overscroll-contain` + `body.overflow=hidden` + Esc + 点击遮罩关闭（`SideWorkspace.tsx:75-88, 155, 460-479`），390px 下无滚动穿透；遮罩 `z-50` 高于雪层 `z-20`、Toast `z-60` 高于抽屉，层级正确。
- **雪花清理**：RAF 在 cleanup 中 `cancelAnimationFrame`，`resize` 监听成对移除，`enabled=false` 时整块卸载；无 interval/监听泄漏。`pointer-events-none` 也确保不挡任何点击。
- **9 榜顺序与分类**：`getOrderedPresetDecks()` 按 `order` 升序返回副本，2 general + 5 awards + 2 express 共 9 套，两端（引导页与侧栏）分组一致，无遗漏。
- **类型与测试**：`tsc --noEmit` 0 报错；`bun test` 94 pass / 0 fail。

## 建议修复顺序

1. **P0-1**（30–40 分钟）：`onCancel` + 非首访确认 + 快照撤销 + 「同榜即返回」。这是唯一会吃掉用户内容的问题。
2. **P1-1 / P1-2**（各 10 分钟）：断点监听关闭抽屉；reduced-motion 的 `resize` 重绘。
3. **P1-3 + P2-1**（20 分钟）：去掉 `onDoubleClick`、压缩 9 榜卡片高度、删除 `DeckPickerModal.tsx`。
4. **P2-2/3/4**（30 分钟）：雪层降到正文之下 + 按主题给 3 档 alpha + 暗色绿色统一。
5. 其余 P2 按发布节奏择机处理。

## 本次未覆盖

- 未做浏览器/真机实测（纯静态审阅）；P1-1 的断点锁滚动、P1-2 的 resize 空白、P0-1 的重进覆盖，均建议在 390px + 1024px 两个断点各手验一次。
- 未评估导出海报中新增圣诞饰带的排版（`ExportStudioModal` 仅在本轮被 v2 改动边缘触及，不属本次重点）。
