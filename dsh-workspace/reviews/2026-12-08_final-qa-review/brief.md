# 任务委托书：全量代码质量、安全与移动端边界只读审计

- **日期**：2026-12-08
- **委派分类**：`reviews/`
- **写入边界（严格遵守）**：**只读**项目全部业务源码（`src/**`），**严禁修改任何业务源码**；仅将独立评审报告写入 `dsh-workspace/reviews/2026-12-08_final-qa-review/review-report.md`。

## 审计范围
重点审阅主控（Antigravity）完成的前端与持久化代码，以及与你此前开发的后端适配层之间的衔接：
1. `src/store/useBoardStore.ts` 与 `src/lib/storage/db.ts`、`src/lib/storage/image-utils.ts`
2. `src/components/YearMostApp.tsx`、`BentoBoard.tsx`、`SuperlativeCardView.tsx`、`CardEditorModal.tsx`、`RuleBuilderModal.tsx`、`ExportStudioModal.tsx`、`TopNav.tsx`、`EditorialHeader.tsx`
3. `src/app/globals.css`、`src/app/layout.tsx`

## 重点挑刺维度
1. **移动端适配边界**：390px 窄屏是否存在横向溢出、弹窗/底栏遮挡、双列紧凑模式卡片文字挤压、移动端拖拽与滚动冲突、导出工坊窄屏预览溢出。
2. **前后端衔接与导出稳定性**：搜索防抖竞态、同源图片代理在海报导出 (`modern-screenshot`) 时的边界、隐私滤镜在导出时的还原度、IndexedDB 隐私模式（Safari 无痕）异常降级。
3. **代码质量与交互细节**：未清理的异步状态、表单输入边界、无障碍/键盘操作细节、明显 Bug 或可快速修复的高价值体验改进点。

## 输出格式要求
请在 `dsh-workspace/reviews/2026-12-08_final-qa-review/review-report.md` 输出结构化评审报告，按 **P0（必须修复）/ P1（强烈建议）/ P2（锦上添花）** 分级，每条标明具体文件路径与行号及简明修复建议。控制在 90 秒内完成。
