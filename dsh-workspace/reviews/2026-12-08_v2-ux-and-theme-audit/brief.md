# 任务委托书：v2 引导流程、侧边工作栏与圣诞飘雪主题独立审计

- **日期**：2026-12-08
- **委派分类**：`reviews/`
- **写入边界（严格遵守）**：只读项目源码（严禁修改任何 `src/` 文件），仅将简明评审报告写入 `dsh-workspace/reviews/2026-12-08_v2-ux-and-theme-audit/review-report.md`。

## 审计范围（v2 新增与改动文件）
1. `src/components/OnboardingGate.tsx`
2. `src/components/SideWorkspace.tsx`
3. `src/components/ChristmasSnowOverlay.tsx` 与 `src/components/SeasonalMastheadDecor.tsx`
4. `src/components/TopNav.tsx`、`EditorialHeader.tsx`、`YearMostApp.tsx`
5. `src/store/useBoardStore.ts`

## 重点挑刺维度
1. 首访引导（`OnboardingGate`）是否简洁清晰、是否存在进入/返回死循环、刷新后是否正确记忆 `onboarded`？
2. 侧边工作栏（`SideWorkspace`）与主内容区 `BentoBoard` 宽度协同：桌面折叠/展开侧边栏时 `BentoBoard` 是否会平滑重新计算列宽？手机端（390px）抽屉是否遮挡或滚动穿透？
3. 圣诞飘雪（`ChristmasSnowOverlay`）：`z-index` 层级会不会遮挡浮层交互或显得突兀？4 套主题下雪花可见度与内存/RAF 清理是否严谨？
4. 是否有未清理的废弃文件（如旧版 `DeckPickerModal.tsx`）或明显边界 Bug？

请按 P0/P1/P2 输出简洁可执行的报告，90 秒内完成。
