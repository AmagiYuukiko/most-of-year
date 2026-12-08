'use client';

import { useState } from 'react';
import { Pencil, Sparkles, Wand2 } from 'lucide-react';
import type { AnnualBoard, SeasonalThemeId } from '@/types/superlative';
import type { ThemeVisualSpec } from '@/lib/themes';
import { SeasonalMastheadDecor } from './SeasonalMastheadDecor';

interface EditorialHeaderProps {
  board: AnnualBoard;
  theme: ThemeVisualSpec;
  seasonalTheme: SeasonalThemeId;
  filledCount: number;
  totalCount: number;
  onUpdateMeta: (
    patch: Partial<Pick<AnnualBoard, 'boardTitle' | 'authorName' | 'bio'>>,
  ) => void;
  onLoadDemo: () => void;
}

export function EditorialHeader({
  board,
  theme,
  seasonalTheme,
  filledCount,
  totalCount,
  onUpdateMeta,
  onLoadDemo,
}: EditorialHeaderProps) {
  const [editingMeta, setEditingMeta] = useState(false);

  const progress = totalCount > 0 ? Math.round((filledCount / totalCount) * 100) : 0;
  const hasAuthor = Boolean(board.authorName?.trim());

  return (
    <header
      style={{ borderColor: theme.borderColor }}
      className="pb-5 sm:pb-7 mb-5 border-b"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="flex-1 min-w-0">
          {/* 杂志刊号 + 圣诞初雪极简饰带 */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-meta uppercase tracking-[0.16em]">
            <span
              style={{
                backgroundColor: theme.accentSoft,
                color: theme.accentColor,
              }}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold"
            >
              <Sparkles className="h-3 w-3" />
              VOL. {board.year}
            </span>
            {seasonalTheme === 'christmas-snow' ? (
              <SeasonalMastheadDecor theme={theme} />
            ) : (
              <span style={{ color: theme.mutedText }}>
                PERSONAL ANNUAL SUPERLATIVES ARCHIVE
              </span>
            )}
          </div>

          {editingMeta ? (
            <div className="mt-3 space-y-2.5 max-w-2xl">
              <input
                type="text"
                value={board.boardTitle}
                onChange={(e) => onUpdateMeta({ boardTitle: e.target.value })}
                placeholder="例如：2026 · 我的年度之最"
                style={{
                  backgroundColor: theme.surfaceBg,
                  borderColor: theme.borderColor,
                  color: theme.pageText,
                }}
                className="font-editorial w-full rounded-xl border px-3.5 py-2 text-xl sm:text-2xl font-bold outline-none"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={board.authorName ?? ''}
                  onChange={(e) =>
                    onUpdateMeta({ authorName: e.target.value || undefined })
                  }
                  placeholder="你的署名（如 Saki）"
                  style={{
                    backgroundColor: theme.surfaceBg,
                    borderColor: theme.borderColor,
                    color: theme.pageText,
                  }}
                  className="rounded-xl border px-3 py-2 text-xs sm:text-sm outline-none"
                />
                <input
                  type="text"
                  value={board.bio ?? ''}
                  onChange={(e) =>
                    onUpdateMeta({ bio: e.target.value || undefined })
                  }
                  placeholder="一句话写给这一年的导语"
                  style={{
                    backgroundColor: theme.surfaceBg,
                    borderColor: theme.borderColor,
                    color: theme.pageText,
                  }}
                  className="sm:col-span-2 rounded-xl border px-3 py-2 text-xs sm:text-sm outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setEditingMeta(false)}
                style={{
                  backgroundColor: theme.accentColor,
                  color: theme.isDark ? '#131116' : '#FFFDF8',
                }}
                className="rounded-full px-4 py-1.5 text-xs font-semibold"
              >
                完成刊头编辑
              </button>
            </div>
          ) : (
            <div className="mt-2.5 group">
              <div className="flex flex-wrap items-center gap-2">
                <h1
                  onClick={() => setEditingMeta(true)}
                  className="font-editorial text-2xl sm:text-4xl font-bold tracking-tight leading-tight cursor-pointer hover:opacity-85"
                >
                  {board.boardTitle}
                </h1>
                {/* 未填署名时给一个轻巧明显的刊头引导胶囊，填完后自动收起为精致小图标 */}
                {!hasAuthor ? (
                  <button
                    type="button"
                    onClick={() => setEditingMeta(true)}
                    style={{
                      backgroundColor: theme.accentSoft,
                      color: theme.accentColor,
                      borderColor: theme.borderColor,
                    }}
                    className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-transform active:scale-95"
                  >
                    <Pencil className="h-3 w-3" />
                    填署名 · 改刊头
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingMeta(true)}
                    aria-label="编辑标题和署名"
                    title="点击修改刊头标题、署名和寄语"
                    style={{ color: theme.mutedText }}
                    className="inline-flex h-7 items-center gap-1 rounded-full px-2 text-[11px] opacity-75 hover:opacity-100 hover:bg-black/5"
                  >
                    <Pencil className="h-3 w-3" />
                    <span className="hidden sm:inline">改刊头</span>
                  </button>
                )}
              </div>
              <p
                onClick={() => setEditingMeta(true)}
                style={{ color: theme.mutedText }}
                className="mt-1.5 text-xs sm:text-sm leading-relaxed max-w-2xl cursor-pointer"
              >
                {board.bio || '点击此处写下年度寄语与署名…'}
                {hasAuthor && (
                  <span
                    style={{ color: theme.pageText }}
                    className="ml-2 font-medium opacity-90"
                  >
                    —— {board.authorName}
                  </span>
                )}
              </p>
            </div>
          )}
        </div>

        {/* 右侧策展进度胶囊 & 空榜示例按钮 */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {filledCount === 0 && (
            <button
              type="button"
              onClick={onLoadDemo}
              style={{
                backgroundColor: theme.accentSoft,
                color: theme.accentColor,
                borderColor: theme.borderColor,
              }}
              className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-transform active:scale-95"
            >
              <Wand2 className="h-3.5 w-3.5" />
              先填入示例看看
            </button>
          )}

          <div
            style={{
              backgroundColor: theme.surfaceBg,
              borderColor: theme.borderColor,
            }}
            className="flex items-center gap-3 rounded-2xl border px-3.5 py-2"
          >
            <div>
              <div
                style={{ color: theme.mutedText }}
                className="font-mono-meta text-[10px] uppercase"
              >
                策展进度
              </div>
              <div className="text-xs sm:text-sm font-bold">
                {filledCount} <span className="font-normal opacity-60">/ {totalCount}</span>
              </div>
            </div>
            <div
              style={{ backgroundColor: theme.surfaceAltBg }}
              className="h-2 w-16 sm:w-20 overflow-hidden rounded-full"
            >
              <div
                style={{
                  width: `${progress}%`,
                  backgroundColor: theme.accentColor,
                }}
                className="h-full rounded-full transition-all duration-300"
              />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
