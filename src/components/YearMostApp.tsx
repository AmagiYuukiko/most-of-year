'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Columns2,
  Dices,
  LayoutList,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react';
import type { MoodCategory, SuperlativeCard } from '@/types/superlative';
import {
  MOOD_CONFIGS,
  createCardFromRule,
  getRandomSuperlativeIdea,
  safeRandomId,
} from '@/lib/rules/catalog-rules';
import { THEMES } from '@/lib/themes';
import { useBoardStore } from '@/store/useBoardStore';
import { TopNav } from './TopNav';
import { EditorialHeader } from './EditorialHeader';
import { BentoBoard } from './BentoBoard';
import { CardEditorModal } from './CardEditorModal';
import { RuleBuilderModal } from './RuleBuilderModal';
import { ExportStudioModal } from './ExportStudioModal';
import { SideWorkspace } from './SideWorkspace';
import { OnboardingGate } from './OnboardingGate';
import { ChristmasSnowOverlay } from './ChristmasSnowOverlay';
import { ChristmasTreeGiftsScene } from './ChristmasArtwork';
import { MobileNoticeModal } from './MobileNoticeModal';

const MOOD_FILTERS: Array<{ id: MoodCategory | 'all'; label: string }> = [
  { id: 'all', label: '全部维度' },
  { id: 'beloved', label: MOOD_CONFIGS.beloved.label },
  { id: 'discovery', label: MOOD_CONFIGS.discovery.label },
  { id: 'spicy', label: MOOD_CONFIGS.spicy.label },
  { id: 'bittersweet', label: MOOD_CONFIGS.bittersweet.label },
  { id: 'lifestyle', label: MOOD_CONFIGS.lifestyle.label },
];

export function YearMostApp() {
  const board = useBoardStore((s) => s.board);
  const savedYears = useBoardStore((s) => s.savedYears);
  const localImages = useBoardStore((s) => s.localImages);
  const activeCardId = useBoardStore((s) => s.activeCardId);
  const activeMoodFilter = useBoardStore((s) => s.activeMoodFilter);
  const isHydrated = useBoardStore((s) => s.isHydrated);
  const needsOnboarding = useBoardStore((s) => s.needsOnboarding);
  const guideDismissed = useBoardStore((s) => s.guideDismissed);
  const seasonalTheme = useBoardStore((s) => s.seasonalTheme);
  const storageStatus = useBoardStore((s) => s.storageStatus);
  const toastMessage = useBoardStore((s) => s.toastMessage);
  const canUndo = useBoardStore((s) => s.canUndo);

  const hydrate = useBoardStore((s) => s.hydrate);
  const completeOnboarding = useBoardStore((s) => s.completeOnboarding);
  const reopenOnboarding = useBoardStore((s) => s.reopenOnboarding);
  const cancelOnboarding = useBoardStore((s) => s.cancelOnboarding);
  const dismissGuide = useBoardStore((s) => s.dismissGuide);
  const toggleSeasonalTheme = useBoardStore((s) => s.toggleSeasonalTheme);
  const flushPersist = useBoardStore((s) => s.flushPersist);
  const showToast = useBoardStore((s) => s.showToast);
  const undoLastBoardChange = useBoardStore((s) => s.undoLastBoardChange);
  const switchYear = useBoardStore((s) => s.switchYear);
  const setTheme = useBoardStore((s) => s.setTheme);
  const updateBoardMeta = useBoardStore((s) => s.updateBoardMeta);
  const applyDeck = useBoardStore((s) => s.applyDeck);
  const loadShowcaseDemo = useBoardStore((s) => s.loadShowcaseDemo);
  const clearFilledContents = useBoardStore((s) => s.clearFilledContents);
  const setActiveCardId = useBoardStore((s) => s.setActiveCardId);
  const setActiveMoodFilter = useBoardStore((s) => s.setActiveMoodFilter);
  const commitDraftCard = useBoardStore((s) => s.commitDraftCard);
  const updateCard = useBoardStore((s) => s.updateCard);
  const deleteCard = useBoardStore((s) => s.deleteCard);
  const cycleCardSize = useBoardStore((s) => s.cycleCardSize);
  const reorderCards = useBoardStore((s) => s.reorderCards);
  const moveCardStep = useBoardStore((s) => s.moveCardStep);
  const attachLocalImage = useBoardStore((s) => s.attachLocalImage);
  const removeCardImage = useBoardStore((s) => s.removeCardImage);
  const exportBackup = useBoardStore((s) => s.exportBackup);
  const importBackup = useBoardStore((s) => s.importBackup);

  const [ruleBuilderOpen, setRuleBuilderOpen] = useState(false);
  const [exportStudioOpen, setExportStudioOpen] = useState(false);
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [draftCard, setDraftCard] = useState<SuperlativeCard | null>(null);
  const [draftLocalImages, setDraftLocalImages] = useState<Record<string, string>>({});
  // 手机端默认单列杂志视图（图文舒展易读、按钮不拥挤），用户可随时切回双列总览
  const [mobileCols, setMobileCols] = useState<1 | 2>(1);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') {
        void flushPersist();
      }
    };
    const onBeforeUnload = () => {
      void flushPersist();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [flushPersist]);

  const theme = THEMES[board?.theme ?? 'editorial-paper'] ?? THEMES['editorial-paper'];

  const visibleCards = useMemo(() => {
    if (!board) return [];
    if (activeMoodFilter === 'all') return board.cards;
    return board.cards.filter((c) => c.mood === activeMoodFilter);
  }, [activeMoodFilter, board]);

  const activeCard = useMemo(() => {
    if (!board || !activeCardId) return null;
    return board.cards.find((c) => c.id === activeCardId) ?? null;
  }, [activeCardId, board]);

  const editorCard = draftCard ?? activeCard;
  const editorLocalImages = useMemo(
    () =>
      Object.keys(draftLocalImages).length > 0
        ? { ...localImages, ...draftLocalImages }
        : localImages,
    [draftLocalImages, localImages],
  );

  const filledCount = useMemo(
    () => board?.cards.filter((c) => c.title.trim().length > 0).length ?? 0,
    [board],
  );

  const moodCounts = useMemo(() => {
    const counts: Record<string, number> = { all: board?.cards.length ?? 0 };
    for (const c of board?.cards ?? []) {
      counts[c.mood] = (counts[c.mood] ?? 0) + 1;
    }
    return counts;
  }, [board]);

  const openDraftFromRule = (params: {
    modifier: string;
    entityType: SuperlativeCard['entityType'];
    mood?: MoodCategory;
    customEntityLabel?: string;
  }) => {
    if (!board) return;
    const nextDraft = createCardFromRule({
      modifier: params.modifier,
      entityType: params.entityType,
      mood: params.mood,
      customEntityLabel: params.customEntityLabel,
      size: params.entityType === 'quote' ? 'wide' : 'md',
      order: board.cards.length,
    });
    setActiveCardId(null);
    setDraftLocalImages({});
    setDraftCard(nextDraft);
  };

  const handleSpinRandomCard = () => {
    if (!board) return;
    const existingMods = board.cards.map((c) => c.modifier);
    const idea = getRandomSuperlativeIdea(existingMods);
    openDraftFromRule({
      modifier: idea.modifier,
      entityType: idea.entityType,
      mood: idea.mood,
    });
    showToast(`🎲 随机灵感预览：${idea.reason}`);
  };

  const handleCloseEditor = () => {
    if (draftCard) {
      setDraftCard(null);
      setDraftLocalImages({});
    } else {
      setActiveCardId(null);
    }
  };

  const handleConfirmAddDraft = async () => {
    if (!draftCard) return;
    const pendingCard = draftCard;
    const pendingImages = draftLocalImages;
    setDraftCard(null);
    setDraftLocalImages({});
    await commitDraftCard(pendingCard, pendingImages);
  };

  const handleEditorUpdate = (id: string, patch: Partial<SuperlativeCard>) => {
    if (draftCard && draftCard.id === id) {
      setDraftCard((prev) => (prev ? { ...prev, ...patch } : prev));
      return;
    }
    updateCard(id, patch);
  };

  const handleEditorAttachLocalImage = async (cardId: string, dataUrl: string) => {
    if (draftCard && draftCard.id === cardId) {
      const blobId = `img-${safeRandomId()}`;
      setDraftLocalImages((prev) => ({ ...prev, [blobId]: dataUrl }));
      setDraftCard((prev) =>
        prev
          ? {
              ...prev,
              image: {
                source: 'upload',
                localBlobId: blobId,
                privacyFilter: prev.image?.privacyFilter ?? 'none',
              },
            }
          : prev,
      );
      return true;
    }
    return attachLocalImage(cardId, dataUrl);
  };

  const handleEditorRemoveImage = (cardId: string) => {
    if (draftCard && draftCard.id === cardId) {
      setDraftCard((prev) => (prev ? { ...prev, image: undefined } : prev));
      return;
    }
    removeCardImage(cardId);
  };

  if (!isHydrated || !board) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7F1E5] text-[#2A2018] paper-grain-bg px-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C65336] text-[#FFFDF8] font-editorial text-xl font-bold shadow-md animate-pulse">
          最
        </div>
        <p className="font-editorial mt-4 text-lg font-semibold">正在展开你的年度特刊…</p>
      </div>
    );
  }

  // 首次访问引导与自主选榜页（带圣诞初雪氛围 + 移动端礼貌提示）
  if (needsOnboarding) {
    return (
      <>
        <MobileNoticeModal theme={theme} />
        <ChristmasSnowOverlay
          enabled={seasonalTheme === 'christmas-snow'}
          theme={theme}
        />
        <OnboardingGate
          year={board.year}
          initialAuthorName={board.authorName}
          initialDeckId={board.deckId}
          filledCount={filledCount}
          canCancel={Boolean(board.deckId)}
          theme={theme}
          seasonalTheme={seasonalTheme}
          onToggleSeasonal={toggleSeasonalTheme}
          onCancel={cancelOnboarding}
          onComplete={completeOnboarding}
        />
      </>
    );
  }

  return (
    <div
      style={{
        backgroundColor: theme.pageBg,
        color: theme.pageText,
      }}
      className={[
        'relative min-h-screen transition-colors duration-300',
        theme.isDark ? 'cinema-glow-bg' : 'paper-grain-bg',
      ].join(' ')}
    >
      {/* 移动端首屏礼貌提示弹窗（仅小屏显示一次） */}
      <MobileNoticeModal theme={theme} />

      {/* 全局圣诞初雪飘雪层（不挡交互） */}
      <ChristmasSnowOverlay
        enabled={seasonalTheme === 'christmas-snow'}
        theme={theme}
      />

      <TopNav
        year={board.year}
        savedYears={savedYears}
        theme={theme}
        seasonalTheme={seasonalTheme}
        onSwitchYear={(y) => void switchYear(y)}
        onSetTheme={setTheme}
        onToggleSeasonal={toggleSeasonalTheme}
        onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
        onOpenRuleBuilder={() => setRuleBuilderOpen(true)}
        onOpenExportStudio={() => setExportStudioOpen(true)}
        onSpinRandomCard={handleSpinRandomCard}
        onClearFilled={clearFilledContents}
      />

      {storageStatus === 'degraded' && (
        <div className="relative z-20 bg-amber-600/15 border-b border-amber-600/30 px-4 py-2 text-xs">
          <div className="mx-auto max-w-7xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
              <span>
                当前浏览器处于无痕模式或本地存储空间受限，关闭页面后内容可能丢失，请及时通过「导出海报 → 导出 JSON」保存备份。
              </span>
            </div>
            <button
              type="button"
              onClick={() => setExportStudioOpen(true)}
              className="shrink-0 rounded-full bg-amber-700 px-3 py-1 text-[11px] font-semibold text-white"
            >
              去备份
            </button>
          </div>
        </div>
      )}

      {/* 主体：左侧榜单工作栏 + 右侧杂志瀑布流画布（不设外层 z-index，避免截断移动端 z-50 侧栏抽屉） */}
      <div className="flex w-full">
        <SideWorkspace
          activeDeckId={board.deckId}
          filledCount={filledCount}
          theme={theme}
          seasonalTheme={seasonalTheme}
          desktopCollapsed={desktopSidebarCollapsed}
          onToggleDesktopCollapse={() => setDesktopSidebarCollapsed((v) => !v)}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onSelectDeck={applyDeck}
          onSetTheme={setTheme}
          onToggleSeasonal={toggleSeasonalTheme}
          onOpenRuleBuilder={() => setRuleBuilderOpen(true)}
          onSpinRandomCard={handleSpinRandomCard}
          onLoadDemo={loadShowcaseDemo}
          onReopenOnboarding={reopenOnboarding}
        />

        <main className="flex-1 min-w-0 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-5 sm:pt-8 pb-28 md:pb-16">
          {/* 单行可关闭全局极简引导条（不冗长、随未来演进也不碍眼） */}
          {!guideDismissed && (
            <div
              style={{
                backgroundColor: theme.surfaceBg,
                borderColor: theme.borderColor,
                color: theme.mutedText,
              }}
              className="mb-4 flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-[11px] sm:text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: theme.accentColor }}
                />
                <span className="truncate sm:whitespace-normal">
                  点刊头改标题与署名 · 点卡片随写随存，不用一次填完下次接着写 · 左侧「榜单栏」可切换 9 套榜单
                </span>
              </div>
              <button
                type="button"
                onClick={dismissGuide}
                aria-label="关闭引导提示"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full hover:bg-black/5"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <EditorialHeader
            board={board}
            theme={theme}
            filledCount={filledCount}
            totalCount={board.cards.length}
            storageStatus={storageStatus}
            onUpdateMeta={updateBoardMeta}
            onLoadDemo={loadShowcaseDemo}
          />

          {/* 情绪象限筛选条 + 移动端单/双列切换 */}
          <div className="mb-5 sm:mb-6 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 flex-1">
              {MOOD_FILTERS.map((f) => {
                const active = activeMoodFilter === f.id;
                const count = moodCounts[f.id] ?? 0;
                const moodTone = f.id !== 'all' ? theme.moodColors[f.id] : null;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setActiveMoodFilter(f.id)}
                    style={{
                      backgroundColor: active
                        ? moodTone
                          ? moodTone.bg
                          : theme.accentColor
                        : theme.surfaceBg,
                      color: active
                        ? moodTone
                          ? moodTone.text
                          : theme.isDark
                            ? '#131116'
                            : '#FFFDF8'
                        : theme.mutedText,
                      borderColor: active
                        ? moodTone
                          ? moodTone.border
                          : theme.accentColor
                        : theme.borderColor,
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 sm:py-1.5 text-[13px] sm:text-xs font-medium transition-all active:scale-95"
                  >
                    {moodTone && (
                      <span
                        style={{ backgroundColor: moodTone.dot }}
                        className="h-1.5 w-1.5 rounded-full"
                      />
                    )}
                    <span>{f.label}</span>
                    <span className="font-mono-meta text-[11px] sm:text-[10px] opacity-70">{count}</span>
                  </button>
                );
              })}
            </div>

            <div
              style={{
                backgroundColor: theme.surfaceBg,
                borderColor: theme.borderColor,
              }}
              className="flex sm:hidden shrink-0 items-center rounded-full border p-0.5"
            >
              <button
                type="button"
                onClick={() => setMobileCols(1)}
                aria-label="单列杂志视图"
                style={
                  mobileCols === 1
                    ? { backgroundColor: theme.accentSoft, color: theme.accentColor }
                    : { color: theme.mutedText }
                }
                className="flex h-8 w-8 items-center justify-center rounded-full"
              >
                <LayoutList className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setMobileCols(2)}
                aria-label="双列紧凑视图"
                style={
                  mobileCols === 2
                    ? { backgroundColor: theme.accentSoft, color: theme.accentColor }
                    : { color: theme.mutedText }
                }
                className="flex h-8 w-8 items-center justify-center rounded-full"
              >
                <Columns2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          <BentoBoard
            cards={visibleCards}
            year={board.year}
            theme={theme}
            localImages={localImages}
            mobileCols={mobileCols}
            snowCap={seasonalTheme === 'christmas-snow'}
            onEditCard={(id) => {
              setDraftCard(null);
              setDraftLocalImages({});
              setActiveCardId(id);
            }}
            onDeleteCard={deleteCard}
            onCycleSize={cycleCardSize}
            onReorder={reorderCards}
            onMoveStep={moveCardStep}
            onOpenRuleBuilder={() => setRuleBuilderOpen(true)}
          />

          {/* 圣诞初雪底部圣诞树与礼物盒温馨景致 */}
          {seasonalTheme === 'christmas-snow' && (
            <div className="mt-10 -mb-6">
              <ChristmasTreeGiftsScene theme={theme} />
            </div>
          )}

          <footer
            style={{
              borderColor: theme.borderColor,
              color: theme.mutedText,
            }}
            className="mt-12 pt-6 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: theme.accentColor }} />
              <span>
                本地优先存储：你的文字与私密照片全部仅保存在当前浏览器 IndexedDB，随时可在导出工坊备份 JSON。
              </span>
            </div>

            <div className="hidden md:flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleSpinRandomCard}
                className="inline-flex items-center gap-1 hover:underline"
              >
                <Dices className="h-3.5 w-3.5" />
                随机抽一张之最
              </button>
              <button
                type="button"
                onClick={() => setRuleBuilderOpen(true)}
                className="inline-flex items-center gap-1 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" />
                拼装规则卡片
              </button>
              {filledCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (
                      confirm('确定清空当前看板所有卡片的文字和图片吗？（保留题面，清空后可一键撤销）')
                    ) {
                      clearFilledContents();
                    }
                  }}
                  className="inline-flex items-center gap-1 text-red-600/80 hover:text-red-600"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  清空内容
                </button>
              )}
            </div>
          </footer>
        </main>
      </div>

      <CardEditorModal
        card={editorCard}
        isDraft={Boolean(draftCard)}
        year={board.year}
        theme={theme}
        localImages={editorLocalImages}
        onClose={handleCloseEditor}
        onConfirmAdd={() => void handleConfirmAddDraft()}
        onUpdate={handleEditorUpdate}
        onDelete={deleteCard}
        onAttachLocalImage={handleEditorAttachLocalImage}
        onRemoveImage={handleEditorRemoveImage}
      />

      <RuleBuilderModal
        open={ruleBuilderOpen}
        year={board.year}
        existingModifiers={board.cards.map((c) => c.modifier)}
        theme={theme}
        onClose={() => setRuleBuilderOpen(false)}
        onCreate={(params) => openDraftFromRule(params)}
      />

      <ExportStudioModal
        open={exportStudioOpen}
        board={board}
        seasonalTheme={seasonalTheme}
        localImages={localImages}
        onClose={() => setExportStudioOpen(false)}
        onExportJson={exportBackup}
        onImportJson={importBackup}
        onToast={showToast}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 z-[60] -translate-x-1/2 px-4 w-full max-w-md pointer-events-none flex justify-center"
        >
          <div
            style={{
              backgroundColor: theme.isDark ? '#F5EFE6' : '#2A2018',
              color: theme.isDark ? '#131116' : '#FFFDF8',
            }}
            className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full px-4 py-2.5 text-xs sm:text-sm font-medium shadow-xl"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{toastMessage}</span>
            {canUndo && (
              <button
                type="button"
                onClick={undoLastBoardChange}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-bold hover:bg-white/25"
              >
                <Undo2 className="h-3 w-3" />
                撤销
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
