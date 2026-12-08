# 前端 / 持久化 / 移动端 独立只读审计报告

- **日期**：2026-12-08
- **审计人**：独立评审（lead）
- **范围**：`src/**`（store、storage、components、app 样式与 layout、catalog 接口衔接）
- **方式**：纯静态只读审阅（未修改任何 `src/` 文件，未新增依赖，未运行任何写操作）
- **结论**：整体架构干净、功能完整度很高，但存在 **4 个 P0**（数据可静默丢失 / 导入可白屏且不可自愈 / 移动端导出被压扁 / 破坏性操作无确认）、**6 个 P1**、**12 个 P2**。P0-1 / P0-2 属于「用户数据只有一份，且失败不告知」类问题，优先级高于任何视觉打磨。

| 级别 | 数量 | 关键词 |
| --- | --- | --- |
| P0 | 4 | 导入白屏不可自愈、IndexedDB 静默失败、移动端海报被 `maxWidth` 压扁、替换/示例无确认 |
| P1 | 6 | 搜索竞态与重复请求、双列印章挤压题面、拖拽 touch-action、每键全量落盘、`crypto.randomUUID`、模态框滚动/焦点 |
| P2 | 12 | 年份记忆、a11y、blob 泄漏、导出细节、主题语义、懒加载等 |

---

## P0（必须修复，涉及数据丢失或核心功能失效）

### P0-1 导入畸形/跨版本备份 → 全站白屏，且已落盘，刷新也无法自愈
- **文件**：`src/lib/storage/db.ts:147-157`、`src/components/ExportStudioModal.tsx:137-154`、`src/store/useBoardStore.ts:456-472`、`src/lib/themes.ts:62`、`src/components/SuperlativeCardView.tsx:70-71`
- **问题**：`isValidExportPayload` 只校验 `version === 1`、`board.year` 是 number、`board.boardTitle` 是 string、`cards` 是数组。随后 `importBackup` **先 `saveBoard(payload.board)` 落盘**，再 `set({ board })`。
  - `board.theme` 非法 → `THEMES[board.theme]` 为 `undefined` → `YearMostApp.tsx:74` / `TopNav` 立即抛错；
  - `card.mood` 非法 → `theme.moodColors[card.mood]` 为 `undefined` → `SuperlativeCardView.tsx:71` 的 `moodTone.bg` 抛错。
  - 全站没有任何 ErrorBoundary，也没有「重置看板 / 清空站点数据」入口 → **崩溃被持久化，用户刷新后仍然白屏，只能手动清 IndexedDB**。
- **影响**：一次错误导入（旧版备份、手改 JSON、跨分支文件）即永久锁死应用。这是本次审计中最严重的一条。
- **修复建议**：
  1. 落盘前做**完整归一化**：`theme` 不在 `THEMES` 内则回退 `'editorial-paper'`；`mood` 不在 `MOOD_CONFIGS` 内则 `inferMoodForModifier(card.modifier)` 或回退 `'beloved'`；`entityType` / `size` / `privacyFilter` / `rating` 逐项白名单收敛；`cards` 逐张过滤（丢弃无法修复的项）并重排 `order`。
  2. `importBackup` 改为「先校验 + 归一化 → 再 save → 再 set」，失败时 `showToast` 明确报错且保持原看板。
  3. 在 `src/app/page.tsx` 外包一层 ErrorBoundary，fallback 提供「导出当前数据 / 重置为空白看板」两个按钮，保证任何渲染异常都可自救。

### P0-2 IndexedDB 全链路静默失败 → 用户以为已保存，实际全部丢失
- **文件**：`src/lib/storage/db.ts:54-56, 66-68, 98-100, 118-125`、`src/store/useBoardStore.ts:77-81, 407-435`
- **问题**：`saveBoard` / `saveLocalImageBlob` / `deleteLocalImageBlob` / `loadBoardByYear` 全部 `try/catch → console.warn`，返回值仍是 `void`。Store 侧 `persist()` 只 `void saveBoard(...)`，`attachLocalImage` 也是「先 `await saveLocalImageBlob`（永不 reject）→ 再更新内存 `localImages`」。
  - Safari 无痕 / 站点数据被拦截 / iOS 存储配额耗尽（用户传了多张 1200px 照片，base64 体积 ×1.33）时：界面一切正常、图片正常显示、toast 正常，**刷新后文字与照片全部消失**。
  - `attachLocalImage` 更隐蔽：`saveLocalImageBlob` 失败 → 已把新 blobId 写入卡片并 `set(localImages)` → 界面有图，刷新后卡片指向不存在的 blob（空白图），且旧 blob 已被 `deleteLocalImageBlob(oldBlobId)` 删掉，原图也没了。
- **影响**：本应用唯一持久化层，失败 100% 无感知；属于「必须修复」的数据安全问题。
- **修复建议**：
  1. `db.ts` 的写操作改为 `Promise<boolean>`（或直接 throw），由调用方决定 UI；读取失败保持降级但不静默写。
  2. Store 增加 `storageStatus: 'ok' | 'degraded'`；`hydrate` 时做一次「写入探针」（写一条 meta 再读回），失败即在 `YearMostApp` 顶部常驻一条横幅：「当前浏览器无痕/隐私模式，内容只在本次会话有效，请立即导出 JSON 备份」。
  3. `attachLocalImage` 必须先确认写入成功再切换卡片 `image` 与删除旧 blob；失败保留旧图并 toast「照片保存失败（空间不足）」。
  4. 上传前用 `navigator.storage.estimate()` 预估配额，接近上限时提示清理。

### P0-3 移动端导出海报被 `maxWidth: 100%` 压到视口宽，与「2× 高清 760px」不符
- **文件**：`src/components/ExportStudioModal.tsx:370-384`（重点 `375-377`）、`93-102`
- **问题**：截图根节点同时写了 `width: ${activeLayoutSpec.width}px` 和 `maxWidth: '100%'`。在 390px 屏上，父级 `p-4` 后可用宽约 358px，节点实际布局宽度被压到 358px（`domToPng` 按节点实际 box 取尺寸）。
  - 结果：`vertical` 导出为 716×N 而非承诺的 1520×N；`landscape`（设计 1120）被压到 358 后 4 列网格每列仅约 70px，卡片内文字严重挤压/截断——**用户看到的预览与拿到的图都走形**，但 UI 仍显示「2× 高清」。
  - 同时 `scale: 2` 作用于「已撑高」的整块海报：12 张卡约 1520×8000 ≈ 12MP，卡量多时（30+）轻易超过 iOS Safari 约 16.7MP 的 canvas 上限 → 导出**空白图或半截图**，且当前 `catch` 只能捕获异常，捕获不到「画布被静默清空」。
- **修复建议**：
  1. 拆分「预览」与「截图」两个节点：预览用 `transform: scale(var(--fit))` + `transform-origin: top center`（不改变布局宽），截图始终用固定宽度节点（可放在 `position: fixed; left: -10000px` 的离屏容器，或 `createPortal` 到一个不参与布局的 holder），彻底移除捕获节点上的 `maxWidth: 100%`。
  2. 导出前按 `width * estimatedHeight * scale²` 估算像素量，超过 16M 时自动把 `scale` 降到 1（并 toast 说明），或分批导出。
  3. 导出失败时给出明确原因（画布过大 / 图片加载失败 / 网络），而不是统一「请检查网络」。

### P0-4 破坏性操作无二次确认、无撤销：一指点掉整本年刊
- **文件**：`src/components/DeckPickerModal.tsx:86-99`（载入示例）、`150-177`（替换/追加）、`src/store/useBoardStore.ts:160-181`（`applyDeck` replace）、`183-296`（`loadShowcaseDemo`）、`src/store/useBoardStore.ts:456-472`（导入覆盖）
- **问题**：
  - 「替换当前看板」与「追加」是同一张卡片的两个相邻按钮，replace 直接丢弃当前全部卡片与已填内容，**无 confirm、无快照**；移动端误触概率高。
  - 「载入示例预览」在 DeckPicker 中**始终可点**（`EditorialHeader` 里那份只在 `filledCount === 0` 时出现，是安全的），会直接覆盖所有已填文案。
  - `importBackup` 同一年份直接 `put` 覆盖，也没有确认。
  - 对比：`清空内容` 反而有 `confirm()`，说明这是遗漏而非设计。
- **修复建议**：
  1. 三处统一走一个 `confirmDestructive()`（或自绘确认弹层，带「把当前看板导出 JSON 备份」的快捷按钮）。
  2. `applyDeck('replace')` / `loadShowcaseDemo` 前把旧 board 存入 `meta` 的 `lastSnapshot`，toast 里提供「撤销」按钮（8s 内有效），成本极低、收益很大。
  3. 至少：`loadShowcaseDemo` 在 `filledCount > 0` 时也要确认。

---

## P1（强烈建议，直接影响体验/稳定性）

### P1-1 搜索防抖竞态 + 依赖整个 `card` 对象导致重复请求与「旧结果可点」
- **文件**：`src/components/CardEditorModal.tsx:120-169`（关键 `131-157`、`163-169`）
- **问题**（三重）：
  1. **loading 竞态**：`abortRef.current?.abort()` 会触发上一请求的 `AbortError`，但其 `finally { setSearchLoading(false) }` 仍会执行，而新请求已把 `searchLoading` 置 `true`。于是 spinner 提前消失、`!searchLoading && results.length === 0 && hasSearched` 可能闪现「没有搜到」的空态。
  2. **重复请求**：`runSearch` 的依赖是 `[card, isCatalogEntity]`，而 `onUpdate` 每次输入都生成新的 `card` 对象 → 用户在标题/颁奖词里打字，`runSearch` 身份变化 → 防抖 effect 重跑 → **停顿 420ms 就重新发一次同关键词请求，并把结果列表整个替换掉**。
  3. **陈旧结果**：`searchQuery` 变化时既不清 `searchResults` 也不清 `hasSearched`，新查询 pending 期间列表仍显示上一个关键词的结果且可点选 → 会把 A 作品的封面挂到 B 关键词的卡上。
- **修复建议**：
  1. 用 `useRef` 保存当前请求 id：`const reqId = ++reqCounter.current`，只有 `reqId === reqCounter.current` 时才 `setSearchResults / setSearchLoading / setSearchWarning`；abort 的 `finally` 一律不写状态。
  2. `runSearch` 依赖改为 `[card?.id, card?.entityType]`（或把 `entityType` 作为参数传入），不再依赖对象本身。
  3. `setSearchQuery` 时同步 `setHasSearched(false)` 并清空结果（或置 `isStale` 给列表加 `opacity-60 pointer-events-none`）。
  4. 卸载时 `abortRef.current?.abort()`。

### P1-2 双列紧凑模式下，右上角英文印章 `shrink-0` 把题面挤到不可读
- **文件**：`src/components/SuperlativeCardView.tsx:170-226`（`208` 的 `shrink-0`、`209-224` 印章、`201` 的 `truncate`）、`src/components/BentoBoard.tsx:74-79, 163-168`
- **问题**：390px + 双列时单卡内容宽约 144px，而 `WHERE HAVE YOU BEEN` / `MONEY WELL SPENT` / `WASTE OF TIME` 这类 10px mono 印章宽约 120–130px，且容器 `shrink-0`；左侧 `min-w-0` + `truncate` 只能被压到几像素 → **题面（`2026 最相见恨晚的动漫`）几乎完全消失，只剩印章**。这正是「双列文字挤压」的具体成因。
- **修复建议**：印章容器加 `max-w-[45%]` + 内部 `truncate`（或 `hidden min-[420px]:inline-flex`）；再给印章一个短标签映射（`WHERE HAVE YOU BEEN → WYHB` 不优雅，建议双列时只显示中文 mood 短标签）。同时给左侧块 `flex-1`，让题面优先获得空间。

### P1-3 平板/横屏拖拽缺 `touch-action: none`；键盘用户完全无法排序
- **文件**：`src/components/BentoBoard.tsx:111-115`、`src/components/SuperlativeCardView.tsx:453-462`
- **问题**：
  - 拖拽手柄是 `hidden sm:inline-flex`，即 ≥640px（iPad、横屏手机）可见，但 `PointerSensor` 未配 `touch-action` 样式。触摸拖拽时浏览器会把手势判为滚动并 `pointercancel`，表现为「拖不动 / 拖一半回弹」。
  - 桌面端只有手柄可拖，未启用 `KeyboardSensor`，键盘用户没有任何排序手段（移动端的上/下移按钮是 `sm:hidden`）。
- **修复建议**：手柄加 `style={{ touchAction: 'none' }}`（或 `className="touch-none"`）；`useSensors(..., useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))`；`activationConstraint` 建议对触摸用 `{ delay: 180, tolerance: 6 }`，避免与点击编辑冲突。

### P1-4 每敲一个键就全量结构化克隆 + 全量重渲染
- **文件**：`src/store/useBoardStore.ts:77-81, 345-350`、`src/components/CardEditorModal.tsx:632-671`、`src/components/YearMostApp.tsx:35-63`
- **问题**：
  - `updateCard` → `persist` → `saveBoard` 立即 `db.put` 整块 board。打字 30 字 = 30 次 IndexedDB 事务；移动端会与输入法合成相互抢主线程，出现输入延迟（尤其卡片多、`comment` 长时）。
  - `YearMostApp` 用 `useBoardStore()` 无 selector 订阅整个 store，`SuperlativeCardView` 未 `memo` → 每次按键 **所有卡片全部 re-render**（含 `formatCardPrompt`、`line-clamp` 布局计算）。
  - `EditorialHeader` 的刊头输入（`57-97`）同理：每键一次落盘。
- **修复建议**：`persist` 内做 300–500ms 防抖 + `flush()`（在 `onClose`、`visibilitychange`、`beforeunload` 时立即落盘）；`SuperlativeCardView` 用 `memo`；`YearMostApp` 改为逐个 `useBoardStore(s => s.xxx)` 选择器（zustand v5 已默认 `Object.is`）。

### P1-5 `crypto.randomUUID` 在非安全上下文不存在 → 卡在「正在展开你的年度特刊…」
- **文件**：`src/lib/rules/catalog-rules.ts:814, 835, 841`、`src/store/useBoardStore.ts:102-125, 412`、`src/components/YearMostApp.tsx:113-122`
- **问题**：`crypto.randomUUID` 仅在 secure context（https / localhost）可用。用手机通过 `http://192.168.x.x:3000` 预览时，`createBoardFromDeck` 直接抛 `TypeError`；`hydrate` 没有 `try/catch`，`isHydrated` 永远为 `false` → 永久 loading 页，且控制台只有一条未捕获 rejection。
- **修复建议**：加 `uid()` 工具函数（`crypto.randomUUID?.() ?? crypto.getRandomValues(...)` 兜底）；`hydrate` 包 `try/catch/finally`，失败时也要 `set({ isHydrated: true })` 并进入「新建空白看板 + 存储降级横幅」，绝不无限 loading。

### P1-6 模态框无滚动锁定 / 焦点陷阱 / Esc；iOS 背景会跟着滚
- **文件**：`src/components/ExportStudioModal.tsx:156-172`、`src/components/RuleBuilderModal.tsx:110-126`、`src/components/DeckPickerModal.tsx:24-40`、`src/components/CardEditorModal.tsx:239-254`（仅此处有 Esc）、`src/app/globals.css:15-20`
- **问题**：
  - 只有 `CardEditorModal` 注册了 Esc；其余三个弹层键盘关不掉。
  - 未锁 `body` 滚动、无焦点捕获/恢复、打开后焦点仍在背后的按钮上；iOS 上手指在遮罩上滑动会滚动底层页面（弹层关闭后位置已跑偏）。
  - 内部 `.overflow-y-auto` 缺 `overscroll-behavior: contain`，滚到底会「传染」给 body（橡皮筋）。
- **修复建议**：抽一个 `<Sheet>` 基座：`useEffect` 锁 `document.body.style.overflow='hidden'` + 记录并恢复焦点 + `focus-trap`（首个可聚焦元素）+ 统一 Esc 关闭 + 滚动容器 `overscroll-contain`。顺带补 `aria-labelledby`。

---

## P2（锦上添花，性价比高）

1. **切换年份后刷新会回到旧年份** — `useBoardStore.ts:127-146`：`switchYear` 命中已存在看板时不调用 `saveBoard`，`meta.activeYear` 不更新。修复：分支末尾 `void saveBoard(nextBoard)`（或单独 `setActiveYear(year)`）。
2. **`clearFilledContents` / `applyDeck` 造成 blob 泄漏** — `useBoardStore.ts:298-313, 160-181`：清空/替换时把 `image` 置空但从不 `deleteLocalImageBlob`，旧图片永久占据配额（叠加 P0-2 会加速触顶）。另：多张卡共用同一 `localBlobId` 时，`deleteCard`/`removeCardImage` 会误删别人的图。建议改为按「引用计数」清理。
3. **`localImages` 一次性全量读入** — `db.ts:103-116` + `useBoardStore.ts:104-108`：多年份、多照片时首屏要把所有 base64 字符串读进内存（5 年 × 12 张 ≈ 十几 MB），移动端首屏明显变慢。建议按卡 `getLocalImage(id)` 懒加载。
4. **像素化滤镜每次挂载重算** — `SuperlativeCardView.tsx:96-111`：每张 `pixelate` 卡各自 decode + 建两个 canvas，30 张卡同时挂载会有明显卡顿。建议按 `src+blocks` 做 module 级 `Map` 缓存（LRU 20）。
5. **切图/清空搜索后旧结果不清** — `CardEditorModal.tsx:124-129, 163-169`：查询清空时 `runSearch` 早退但不清 `searchResults`；建议清空时同步重置。
6. **搜索列表与抽屉双层滚动** — `CardEditorModal.tsx:405`（`max-h-64 overflow-y-auto` 嵌在 `301` 的滚动容器里），手机端两指误触易滚错层；建议改为不设 `max-h`，直接把结果铺在抽屉主滚动流里。
7. **导出 JSON 的下载细节** — `ExportStudioModal.tsx:122-135`：`URL.revokeObjectURL(url)` 紧跟 `click()` 即执行，Safari/Firefox 可能取消下载；`<a>` 未 `appendChild` 到文档；含 base64 的大备份（几十 MB）在 iOS 上 `download` 可能静默失效却仍提示成功。建议 `setTimeout(revoke, 4000)`、`document.body.appendChild(a)`、大文件改用 `navigator.share`/分片；同时 `link.click()` 后不要立刻判定成功。
8. **导出按钮「假成功」与定时器泄漏** — `ExportStudioModal.tsx:110-113`：`setExportSuccess(true)` 在浏览器真正落盘前就执行；`setTimeout` 未在卸载/关闭时清理。建议仅在 `click()` 无异常 + 用户可见提示「已开始下载」，并在 `useEffect` 清理 timer。
9. **导出工坊里「切换海报皮肤」实际改的是全站主题并持久化** — `ExportStudioModal.tsx:269-297` + `YearMostApp.tsx:349`：文案是「实时切换海报皮肤」，实际 `onChangeTheme` 调用 store 的 `setTheme`。建议要么改文案为「切换全站皮肤」，要么给导出加一个仅海报生效的 `posterTheme` 局部状态。
10. **中文主题下用户自定义印章被忽略** — `SuperlativeCardView.tsx:76-82`：`theme.useCnStamp` 时先查 preset，查不到就回退 mood 印章，`card.stampText` 永远不生效。建议优先级改为 `card.stampText → preset.cnStampText → mood.cnStamp`。
11. **标签上限与渲染不一致** — `CardEditorModal.tsx:221` 允许 5 个，`SuperlativeCardView.tsx:426` 只渲染前 4 个（`.slice(0, 4)`）；用户填第 5 个会以为没保存。统一为 4 或渲染 5。
12. **其他小项**：`TopNav.tsx:44-46` 年份硬编码 `2027/2026/2025` 且 `DEFAULT_YEAR=2026` 写死（`useBoardStore.ts:27`），2028 年就要改代码；`globals.css:19` `body { overflow-x: hidden }` 建议改 `overflow-x: clip`（`hidden` 会让 body 成为滚动容器，个别 Safari 版本下会让 `TopNav` 的 `sticky` 失效——**需真机确认**）；`.pb-safe`（`globals.css:68-69`）未分层，会覆盖 `py-3.5` 的底部内边距；`layout.tsx:15` `themeColor` 只有浅色一个值，暗色主题下状态栏仍是米色（建议两条 `media="(prefers-color-scheme: dark)"`）；全站无 `:focus-visible` 样式、无 `prefers-reduced-motion`、toast 缺 `aria-live`（`YearMostApp.tsx:358-371`）；`accentColor #C65336` 用于 11px 小字对比度约 3.6:1，未达 AA；`framer-motion` 已安装但全仓库无引用（`package.json`），可移除。
13. **导出海报里的图片是 `loading="lazy"`** — `SuperlativeCardView.tsx:342`：首屏以下的卡片在预览区未真正加载，虽然 `modern-screenshot` 会自行 fetch `src`，但在弱网下仍可能导出一两张空白图。建议 `exportMode` 时传 `loading="eager"`，并在 `domToPng` 前 `await` 一轮 `requestAnimationFrame` + 所有 `img.decode()`。

---

## 建议修复顺序（按投入产出）

1. **P0-1 + P0-2**（1–2 小时）：归一化校验 + 写操作返回结果 + 存储降级横幅 + ErrorBoundary。这是「数据只有一份」的兜底，必须最先做。
2. **P0-3**（1–2 小时）：预览与截图节点分离，去掉 `maxWidth: 100%`，加像素量估算。移动端核心卖点。
3. **P0-4**（30 分钟）：三处 `confirm` + 8 秒撤销快照。
4. **P1-1 / P1-2 / P1-5**（各 20–30 分钟）：搜索请求序号、印章 `max-w`/`truncate`、`uid()` + `hydrate` 兜底。
5. **P1-4 + P1-3 + P1-6**（各 30–60 分钟）：落盘防抖 + `memo` + selector；`touch-none` + KeyboardSensor；统一 Sheet 基座。

## 本次未覆盖 / 需真机验证

- 未做真机/浏览器实测（当前环境无可用无头浏览器），所有移动端结论基于 390px 下的盒模型推算（`2 × padding 32 + gap 14` → 单卡内容宽 144px）。
- `body { overflow-x: hidden }` 对 `position: sticky` 的影响需在 iOS Safari 与 Chrome 上各验一次。
- iOS Safari 的 canvas 面积上限（约 16.7MP）与 `download` + 大 data URL 行为，建议用 30 张卡的看板在真机上导一次 `landscape` 确认。
- 未复跑 `bun test` / `next build`（委托书已声明 71 pass 且 build 绿，本次为纯静态审阅）。
