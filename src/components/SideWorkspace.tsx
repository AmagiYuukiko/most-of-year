'use client';

import { useEffect, useMemo } from 'react';
import {
  Compass,
  Dices,
  Layers,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Snowflake,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import type { DeckCategory, SeasonalThemeId, ThemeId } from '@/types/superlative';
import {
  DECK_CATEGORY_LABELS,
  getOrderedPresetDecks,
} from '@/lib/rules/catalog-rules';
import { THEME_LIST, type ThemeVisualSpec } from '@/lib/themes';
import { useBackdropClose } from '@/lib/ui/use-backdrop-close';
import { EntityIcon } from './EntityIcon';

interface SideWorkspaceProps {
  activeDeckId?: string;
  filledCount: number;
  theme: ThemeVisualSpec;
  seasonalTheme: SeasonalThemeId;
  /** 桌面端折叠状态 */
  desktopCollapsed: boolean;
  onToggleDesktopCollapse: () => void;
  /** 移动端抽屉开关 */
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectDeck: (deckId: string, mode: 'replace' | 'append') => void;
  onSetTheme: (theme: ThemeId) => void;
  onToggleSeasonal: () => void;
  onOpenRuleBuilder: () => void;
  onSpinRandomCard: () => void;
  onLoadDemo: () => void;
  onReopenOnboarding: () => void;
}

const CATEGORY_ORDER: DeckCategory[] = ['general', 'awards', 'express'];

export function SideWorkspace({
  activeDeckId,
  filledCount,
  theme,
  seasonalTheme,
  desktopCollapsed,
  onToggleDesktopCollapse,
  mobileOpen,
  onCloseMobile,
  onSelectDeck,
  onSetTheme,
  onToggleSeasonal,
  onOpenRuleBuilder,
  onSpinRandomCard,
  onLoadDemo,
  onReopenOnboarding,
}: SideWorkspaceProps) {
  const orderedDecks = useMemo(() => getOrderedPresetDecks(), []);
  const mobileBackdropClose = useBackdropClose(onCloseMobile);

  const groupedDecks = useMemo(
    () =>
      CATEGORY_ORDER.map((category) => ({
        category,
        meta: DECK_CATEGORY_LABELS[category],
        decks: orderedDecks.filter((d) => d.category === category),
      })),
    [orderedDecks],
  );

  // 移动端抽屉打开时锁定背景滚动 + 支持 Esc 关闭 + 跨越 1024px 断点自动关闭防锁死
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    const mql = window.matchMedia('(min-width: 1024px)');
    const onBpChange = (e: MediaQueryListEvent) => {
      if (e.matches) onCloseMobile();
    };
    window.addEventListener('keydown', onKey);
    mql.addEventListener('change', onBpChange);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
      mql.removeEventListener('change', onBpChange);
    };
  }, [mobileOpen, onCloseMobile]);

  const handleReplaceDeck = (deckId: string, deckName: string) => {
    if (
      filledCount > 0 &&
      !confirm(
        `当前看板已有 ${filledCount} 张已填写卡片，切换为「${deckName}」会替换当前内容（操作后可一键撤销），确定继续吗？`,
      )
    ) {
      return;
    }
    onSelectDeck(deckId, 'replace');
    onCloseMobile();
  };

  const handleAppendDeck = (deckId: string) => {
    onSelectDeck(deckId, 'append');
    onCloseMobile();
  };

  const handleLoadDemo = () => {
    if (
      filledCount > 0 &&
      !confirm(`当前已有 ${filledCount} 张已填卡片，载入示例会替换当前内容（可撤销），确定吗？`)
    ) {
      return;
    }
    onLoadDemo();
    onCloseMobile();
  };

  const renderFullContent = (isMobileDrawer: boolean) => (
    <div className="flex h-full flex-col overflow-hidden">
      {/* 侧栏头部 */}
      <div
        style={{ borderColor: theme.borderColor }}
        className="flex items-center justify-between gap-2 border-b px-4 py-3.5 shrink-0"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Layers className="h-4 w-4 shrink-0" style={{ color: theme.accentColor }} />
          <span className="font-editorial text-sm font-bold truncate">榜单工作栏</span>
        </div>
        {isMobileDrawer ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="关闭侧边工作栏"
            style={{ color: theme.mutedText }}
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleDesktopCollapse}
            title="收起侧边工作栏"
            aria-label="收起侧边工作栏"
            style={{ color: theme.mutedText }}
            className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-black/5"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* 可滚动工作区主体 */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-3.5 py-3.5 space-y-5">
        {/* 快捷创作工具 */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              onOpenRuleBuilder();
              onCloseMobile();
            }}
            style={{
              backgroundColor: theme.accentSoft,
              color: theme.accentColor,
              borderColor: theme.borderColor,
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" />
            自定义之最
          </button>
          <button
            type="button"
            onClick={() => {
              onSpinRandomCard();
              onCloseMobile();
            }}
            style={{
              backgroundColor: theme.surfaceAltBg,
              color: theme.pageText,
              borderColor: theme.borderColor,
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium active:scale-95"
          >
            <Dices className="h-3.5 w-3.5" style={{ color: theme.accentColor }} />
            随机灵感
          </button>
        </div>

        {/* 有序 9 大榜单库 */}
        <div className="space-y-4">
          {groupedDecks.map(({ category, meta, decks }) => (
            <div key={category} className="space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <span
                  style={{ color: theme.mutedText }}
                  className="text-[11px] font-bold tracking-wide"
                >
                  {meta.label}
                </span>
                <span
                  style={{ color: theme.mutedText }}
                  className="font-mono-meta text-[10px] opacity-70"
                >
                  {decks.length} 套
                </span>
              </div>

              <div className="space-y-1.5">
                {decks.map((deck) => {
                  const isCurrent = activeDeckId === deck.id;
                  const orderTag = String(deck.order).padStart(2, '0');
                  return (
                    <div
                      key={deck.id}
                      style={{
                        backgroundColor: isCurrent ? theme.accentSoft : theme.surfaceAltBg,
                        borderColor: isCurrent ? theme.accentColor : theme.borderColor,
                      }}
                      className="rounded-xl border p-2.5 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleReplaceDeck(deck.id, deck.name)}
                          className="flex items-start gap-2 min-w-0 flex-1 text-left group"
                        >
                          <span
                            style={{
                              backgroundColor: isCurrent
                                ? theme.accentColor
                                : theme.surfaceBg,
                              color: isCurrent
                                ? theme.isDark
                                  ? '#131116'
                                  : '#FFFDF8'
                                : theme.mutedText,
                            }}
                            className="font-mono-meta mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold"
                          >
                            {orderTag}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1">
                              <EntityIcon
                                name={deck.iconName}
                                className="h-3 w-3 shrink-0 opacity-75"
                              />
                              <span className="text-xs font-bold truncate group-hover:underline">
                                {deck.name}
                              </span>
                            </div>
                            <p
                              style={{ color: theme.mutedText }}
                              className="mt-0.5 text-[10px] line-clamp-1"
                            >
                              {deck.cards.length} 张 · {deck.tagline}
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleAppendDeck(deck.id)}
                          title={`把「${deck.name}」的卡片追加到当前看板`}
                          style={{
                            backgroundColor: theme.surfaceBg,
                            borderColor: theme.borderColor,
                            color: theme.mutedText,
                          }}
                          className="shrink-0 rounded-lg border px-1.5 py-1 text-[10px] font-medium hover:opacity-80"
                        >
                          +追加
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* 季节主题与皮肤控制 */}
        <div
          style={{ borderColor: theme.borderColor }}
          className="border-t pt-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold opacity-80">季节主题 · 圣诞初雪</span>
            <button
              type="button"
              onClick={onToggleSeasonal}
              style={{
                backgroundColor:
                  seasonalTheme === 'christmas-snow'
                    ? theme.isDark
                      ? 'rgba(110, 168, 132, 0.2)'
                      : 'rgba(60, 102, 79, 0.14)'
                    : theme.surfaceAltBg,
                color:
                  seasonalTheme === 'christmas-snow'
                    ? theme.isDark
                      ? '#7AE3B8'
                      : '#2E5A42'
                    : theme.mutedText,
                borderColor: theme.borderColor,
              }}
              className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold"
            >
              <Snowflake className="h-3 w-3" />
              {seasonalTheme === 'christmas-snow' ? '下雪中' : '已关闭'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {THEME_LIST.map((t) => {
              const active = t.id === theme.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSetTheme(t.id)}
                  style={{
                    backgroundColor: active ? theme.accentSoft : theme.surfaceAltBg,
                    borderColor: active ? theme.accentColor : theme.borderColor,
                  }}
                  className="flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left"
                >
                  <span
                    style={{ backgroundColor: t.swatch[2] }}
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                  />
                  <span className="text-[11px] font-semibold truncate">{t.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 底部辅功能：示例 / 重回开篇选榜 */}
      <div
        style={{ borderColor: theme.borderColor }}
        className="border-t px-3.5 py-2.5 pb-safe flex items-center justify-between gap-2 shrink-0 text-[11px]"
      >
        <button
          type="button"
          onClick={handleLoadDemo}
          style={{ color: theme.mutedText }}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 hover:bg-black/5"
        >
          <Wand2 className="h-3 w-3" />
          载入示例
        </button>
        <button
          type="button"
          onClick={() => {
            onReopenOnboarding();
            onCloseMobile();
          }}
          style={{ color: theme.accentColor }}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium hover:bg-black/5"
        >
          <Compass className="h-3 w-3" />
          开篇引导页
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* 桌面端固定可折叠左侧工作栏 */}
      <aside
        style={{
          backgroundColor: theme.surfaceBg,
          borderColor: theme.borderColor,
          color: theme.pageText,
        }}
        className={[
          'hidden lg:flex shrink-0 sticky top-16 h-[calc(100vh-4rem)] border-r flex-col transition-all duration-200 z-20',
          desktopCollapsed ? 'w-14' : 'w-[276px]',
        ].join(' ')}
      >
        {desktopCollapsed ? (
          <div className="flex flex-col items-center py-3 gap-2.5">
            <button
              type="button"
              onClick={onToggleDesktopCollapse}
              title="展开榜单工作栏"
              aria-label="展开榜单工作栏"
              style={{ color: theme.accentColor }}
              className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-black/5"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleDesktopCollapse}
              title="切换 9 大垂类榜单"
              aria-label="切换榜单"
              style={{ color: theme.mutedText }}
              className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-black/5"
            >
              <Layers className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenRuleBuilder}
              title="新增自定义之最"
              aria-label="新增自定义之最"
              style={{ color: theme.mutedText }}
              className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-black/5"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onSpinRandomCard}
              title="随机灵感"
              aria-label="随机灵感"
              style={{ color: theme.mutedText }}
              className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-black/5"
            >
              <Dices className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleSeasonal}
              title="切换圣诞初雪氛围"
              aria-label="切换圣诞初雪氛围"
              style={{
                color:
                  seasonalTheme === 'christmas-snow'
                    ? theme.isDark
                      ? '#7AE3B8'
                      : '#3C664F'
                    : theme.mutedText,
              }}
              className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-black/5"
            >
              <Snowflake className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onReopenOnboarding}
              title="打开开篇选榜引导"
              aria-label="打开开篇选榜引导"
              style={{ color: theme.mutedText }}
              className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-black/5"
            >
              <Sparkles className="h-4 w-4" />
            </button>
          </div>
        ) : (
          renderFullContent(false)
        )}
      </aside>

      {/* 移动端 & 平板端左侧滑出工作栏抽屉 */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden bg-black/45 backdrop-blur-[2px]"
          {...mobileBackdropClose}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="榜单侧边工作栏"
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: theme.surfaceBg,
              color: theme.pageText,
              borderColor: theme.borderColor,
            }}
            className="h-full w-[86vw] max-w-[320px] border-r shadow-2xl"
          >
            {renderFullContent(true)}
          </div>
        </div>
      )}
    </>
  );
}
