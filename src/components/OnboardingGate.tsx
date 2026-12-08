'use client';

import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Pencil,
  Snowflake,
  Sparkles,
  UserRound,
  Wand2,
} from 'lucide-react';
import type { DeckCategory, SeasonalThemeId } from '@/types/superlative';
import {
  DECK_CATEGORY_LABELS,
  formatCardPrompt,
  getOrderedPresetDecks,
} from '@/lib/rules/catalog-rules';
import type { ThemeVisualSpec } from '@/lib/themes';
import { EntityIcon } from './EntityIcon';
import { SeasonalMastheadDecor } from './SeasonalMastheadDecor';
import {
  CardSnowCap,
  ChristmasTreeGiftsScene,
  SantaSleighArt,
} from './ChristmasArtwork';

interface OnboardingGateProps {
  year: number;
  initialAuthorName?: string;
  initialDeckId?: string;
  filledCount: number;
  canCancel: boolean;
  theme: ThemeVisualSpec;
  seasonalTheme: SeasonalThemeId;
  onToggleSeasonal: () => void;
  onCancel?: () => void;
  onComplete: (params: {
    deckId: string;
    authorName?: string;
    year?: number;
    loadDemo?: boolean;
  }) => void;
}

const CATEGORY_ORDER: DeckCategory[] = ['general', 'awards', 'express'];

export function OnboardingGate({
  year,
  initialAuthorName = '',
  initialDeckId,
  filledCount,
  canCancel,
  theme,
  seasonalTheme,
  onToggleSeasonal,
  onCancel,
  onComplete,
}: OnboardingGateProps) {
  const orderedDecks = useMemo(() => getOrderedPresetDecks(), []);
  const [authorName, setAuthorName] = useState(initialAuthorName);
  const [selectedDeckId, setSelectedDeckId] = useState(
    initialDeckId || orderedDecks[0]?.id || 'classic-2026',
  );
  const [categoryFilter, setCategoryFilter] = useState<DeckCategory | 'all'>('all');

  const selectedDeck =
    orderedDecks.find((d) => d.id === selectedDeckId) ?? orderedDecks[0]!;

  const deckTitleWithoutMy = selectedDeck.name.replace(/^我的\s*/, '');
  const liveMasthead = authorName.trim()
    ? `${year} · ${authorName.trim()}的${/^[A-Za-z0-9]/.test(deckTitleWithoutMy) ? ' ' : ''}${deckTitleWithoutMy}`
    : `${year} · ${selectedDeck.name}`;

  const groupedDecks = useMemo(() => {
    const categories =
      categoryFilter === 'all' ? CATEGORY_ORDER : [categoryFilter];
    return categories.map((category) => ({
      category,
      meta: DECK_CATEGORY_LABELS[category],
      decks: orderedDecks.filter((d) => d.category === category),
    }));
  }, [categoryFilter, orderedDecks]);

  const confirmAndComplete = (params: {
    deckId: string;
    authorName?: string;
    year?: number;
    loadDemo?: boolean;
  }) => {
    if (
      filledCount > 0 &&
      !confirm(
        `你当前看板已有 ${filledCount} 张已填卡片，重新开榜会替换当前内容（进入后可一键撤销），确定继续吗？`,
      )
    ) {
      return;
    }
    onComplete(params);
  };

  return (
    <div
      style={{
        backgroundColor: theme.pageBg,
        color: theme.pageText,
      }}
      className={[
        'relative min-h-screen flex flex-col justify-between transition-colors',
        theme.isDark ? 'cinema-glow-bg' : 'paper-grain-bg',
      ].join(' ')}
    >
      {/* 顶栏：极简品牌 + 返回当前看板（非首访）+ 圣诞初雪开关 */}
      <div className="relative z-30 mx-auto w-full max-w-5xl px-4 sm:px-6 pt-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {canCancel && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              style={{
                backgroundColor: theme.surfaceBg,
                borderColor: theme.borderColor,
                color: theme.pageText,
              }}
              className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold hover:opacity-85"
            >
              ← 返回看板
            </button>
          )}
          <div className="flex items-center gap-2">
            <span
              style={{
                backgroundColor: theme.accentColor,
                color: theme.isDark ? '#131116' : '#FFFDF8',
              }}
              className="flex h-8 w-8 items-center justify-center rounded-xl font-editorial font-bold text-sm shadow-xs"
            >
              最
            </span>
            <span className="font-editorial text-sm sm:text-base font-bold">
              年度之最 · MOST {year}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleSeasonal}
          style={{
            backgroundColor: theme.surfaceBg,
            borderColor: theme.borderColor,
            color: theme.mutedText,
          }}
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium hover:opacity-90"
        >
          <Snowflake
            className="h-3.5 w-3.5"
            style={{
              color:
                seasonalTheme === 'christmas-snow'
                  ? theme.isDark
                    ? '#7AE3B8'
                    : '#3C664F'
                  : theme.mutedText,
            }}
          />
          <span>{seasonalTheme === 'christmas-snow' ? '圣诞初雪 · 开' : '飘雪 · 关'}</span>
        </button>
      </div>

      {/* 主体：1 屏极简两步仪式（署名 + 按顺序选榜单） */}
      <main className="relative z-30 mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 pt-6 sm:pt-10 pb-28 sm:pb-14 space-y-7">
        {/* 开篇刊头与署名区 */}
        <section
          style={{
            backgroundColor: theme.surfaceBg,
            borderColor: theme.borderColor,
            boxShadow: theme.cardShadow,
          }}
          className={[
            'relative overflow-visible rounded-3xl border p-5 sm:p-7 space-y-4',
            seasonalTheme === 'christmas-snow' ? 'mt-5 pt-8 sm:pt-9' : '',
          ].join(' ')}
        >
          {seasonalTheme === 'christmas-snow' && (
            <CardSnowCap seed="onboarding-hero" theme={theme} />
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                style={{
                  backgroundColor: theme.accentSoft,
                  color: theme.accentColor,
                }}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono-meta text-[11px] font-semibold"
              >
                <Sparkles className="h-3 w-3" />
                VOL. {year}
              </span>
              {seasonalTheme === 'christmas-snow' && (
                <SeasonalMastheadDecor theme={theme} compact />
              )}
            </div>
            <span
              style={{ color: theme.mutedText }}
              className="inline-flex items-center gap-1 text-[11px]"
            >
              <Pencil className="h-3 w-3" />
              进入后点击顶部刊头随时可改标题与署名
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-7 space-y-1.5">
              <h1 className="font-editorial text-2xl sm:text-3xl font-bold tracking-tight leading-snug">
                {liveMasthead}
              </h1>
              <p style={{ color: theme.mutedText }} className="text-xs sm:text-sm">
                先写下你的署名，再挑一份顺手的起点榜单——之后在左侧工作栏随时可以换榜或混搭。
              </p>
            </div>

            <div className="md:col-span-5 space-y-2">
              {seasonalTheme === 'christmas-snow' && (
                <div className="hidden md:flex justify-end -mt-2 -mb-1">
                  <SantaSleighArt theme={theme} className="w-44 h-auto opacity-90" />
                </div>
              )}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold">
                  <UserRound className="h-3.5 w-3.5" style={{ color: theme.accentColor }} />
                  <span>这本特刊的署名（选填）</span>
                </label>
                <input
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="输入你的名字或昵称，如 小悠"
                  maxLength={24}
                  style={{
                    backgroundColor: theme.surfaceAltBg,
                    borderColor: theme.borderColor,
                    color: theme.pageText,
                  }}
                  className="w-full rounded-2xl border px-3.5 py-2.5 text-sm font-medium outline-none focus:ring-2 focus:ring-[#C65336]/30"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 有先后顺序的 9 大榜单精选（带快捷分类筛选，手机端更轻盈） */}
        <section className="space-y-5">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(
              [
                ['all', `全部榜单 (${orderedDecks.length})`],
                ['general', '01-02 综合榜单'],
                ['awards', '03-07 游戏·动漫·影视·音乐·书单'],
                ['express', '08-09 九宫格与书影音游'],
              ] as Array<[DeckCategory | 'all', string]>
            ).map(([cat, label]) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  style={{
                    backgroundColor: active ? theme.accentColor : theme.surfaceBg,
                    color: active
                      ? theme.isDark
                        ? '#131116'
                        : '#FFFDF8'
                      : theme.mutedText,
                    borderColor: active ? theme.accentColor : theme.borderColor,
                  }}
                  className="shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors"
                >
                  {label}
                </button>
              );
            })}
          </div>

          {groupedDecks.map(({ category, meta, decks }) => (
            <div key={category} className="space-y-3">
              <div className="flex items-baseline justify-between gap-2 px-1">
                <h2 className="font-editorial text-base sm:text-lg font-bold">
                  {meta.label}
                </h2>
                <span style={{ color: theme.mutedText }} className="text-xs">
                  {meta.desc}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {decks.map((deck) => {
                  const active = deck.id === selectedDeckId;
                  const orderTag = String(deck.order).padStart(2, '0');
                  return (
                    <button
                      key={deck.id}
                      type="button"
                      onClick={() => setSelectedDeckId(deck.id)}
                      style={{
                        backgroundColor: active ? theme.accentSoft : theme.surfaceBg,
                        borderColor: active ? theme.accentColor : theme.borderColor,
                        boxShadow: active ? theme.cardShadow : 'none',
                      }}
                      className="group relative flex flex-col justify-between rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5 active:scale-[0.99]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              style={{
                                backgroundColor: active
                                  ? theme.accentColor
                                  : theme.surfaceAltBg,
                                color: active
                                  ? theme.isDark
                                    ? '#131116'
                                    : '#FFFDF8'
                                  : theme.mutedText,
                              }}
                              className="font-mono-meta inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold"
                            >
                              {orderTag}
                            </span>
                            <span
                              style={{ color: active ? theme.accentColor : theme.mutedText }}
                              className="shrink-0"
                            >
                              <EntityIcon name={deck.iconName} className="h-4 w-4" />
                            </span>
                            <h3 className="font-editorial text-sm sm:text-[15px] font-bold truncate">
                              {deck.name}
                            </h3>
                          </div>

                          {active ? (
                            <span
                              style={{
                                backgroundColor: theme.accentColor,
                                color: theme.isDark ? '#131116' : '#FFFDF8',
                              }}
                              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                            >
                              <Check className="h-3 w-3" />
                            </span>
                          ) : (
                            <span
                              style={{ color: theme.mutedText }}
                              className="font-mono-meta text-[10px] shrink-0"
                            >
                              {deck.cards.length} 项
                            </span>
                          )}
                        </div>

                        <p
                          style={{ color: theme.mutedText }}
                          className="text-xs leading-relaxed line-clamp-2"
                        >
                          {deck.tagline}
                        </p>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1">
                        {deck.cards.slice(0, 4).map((c, idx) => (
                          <span
                            key={idx}
                            style={{
                              backgroundColor: active
                                ? theme.surfaceBg
                                : theme.surfaceAltBg,
                              color: theme.mutedText,
                            }}
                            className="rounded-md px-1.5 py-0.5 text-[10px]"
                          >
                            {formatCardPrompt(c)}
                          </span>
                        ))}
                        {deck.cards.length > 4 && (
                          <span
                            style={{ color: theme.mutedText }}
                            className="text-[10px] px-1"
                          >
                            +{deck.cards.length - 4}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </section>

        {seasonalTheme === 'christmas-snow' && (
          <div className="pt-2">
            <ChristmasTreeGiftsScene theme={theme} compact />
          </div>
        )}
      </main>

      {/* 底部固定开始操作栏（桌面/手机端始终一触即达） */}
      <div
        style={{
          backgroundColor: theme.isDark
            ? 'rgba(29, 26, 34, 0.94)'
            : 'rgba(255, 253, 248, 0.94)',
          borderColor: theme.borderColor,
        }}
        className="fixed inset-x-0 bottom-0 z-40 border-t px-4 sm:px-6 py-3 pb-safe backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={() =>
              confirmAndComplete({
                deckId: 'classic-2026',
                authorName,
                year,
                loadDemo: true,
              })
            }
            style={{ color: theme.mutedText }}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium hover:bg-black/5 shrink-0"
          >
            <Wand2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">先载入示例看看效果</span>
            <span className="sm:hidden">看示例</span>
          </button>

          <button
            type="button"
            onClick={() =>
              confirmAndComplete({
                deckId: selectedDeck.id,
                authorName,
                year,
              })
            }
            style={{
              backgroundColor: theme.accentColor,
              color: theme.isDark ? '#131116' : '#FFFDF8',
            }}
            className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold shadow-md transition-transform active:scale-95"
          >
            <span className="truncate">
              以「{String(selectedDeck.order).padStart(2, '0')} {selectedDeck.name}」开始
            </span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
}
