'use client';

import { useEffect } from 'react';
import { Layers, Sparkles, Wand2, X } from 'lucide-react';
import { PRESET_DECKS, formatCardPrompt } from '@/lib/rules/catalog-rules';
import type { ThemeVisualSpec } from '@/lib/themes';

interface DeckPickerModalProps {
  open: boolean;
  filledCount: number;
  theme: ThemeVisualSpec;
  onClose: () => void;
  onSelectDeck: (deckId: string, mode: 'replace' | 'append') => void;
  onLoadDemo: () => void;
}

export function DeckPickerModal({
  open,
  filledCount,
  theme,
  onClose,
  onSelectDeck,
  onLoadDemo,
}: DeckPickerModalProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const confirmIfNeeded = (actionDesc: string): boolean => {
    if (filledCount <= 0) return true;
    return confirm(
      `当前看板已有 ${filledCount} 张已填写的卡片，${actionDesc}会替换当前内容（操作后可在提示条一键撤销），确定继续吗？`,
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="选择年度总结套组"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: theme.surfaceBg,
          color: theme.pageText,
          borderColor: theme.borderColor,
        }}
        className="flex max-h-[90dvh] w-full sm:max-w-2xl flex-col rounded-t-3xl sm:rounded-3xl border shadow-2xl overflow-hidden"
      >
        <div
          style={{ borderColor: theme.borderColor }}
          className="flex items-center justify-between border-b px-5 py-4"
        >
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5" style={{ color: theme.accentColor }} />
            <div>
              <h2 className="font-editorial text-lg font-bold">精选年度套组模板</h2>
              <p style={{ color: theme.mutedText }} className="text-xs">
                选一套顺手的起点，之后随时可以自由增删或改题
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            style={{ color: theme.mutedText }}
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-3.5 pb-safe">
          <div
            style={{
              backgroundColor: theme.accentSoft,
              borderColor: theme.borderColor,
            }}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border p-4"
          >
            <div>
              <div
                style={{ color: theme.accentColor }}
                className="inline-flex items-center gap-1 text-xs font-bold"
              >
                <Wand2 className="h-3.5 w-3.5" />
                想先看看填满后有多好看？
              </div>
              <p style={{ color: theme.mutedText }} className="mt-0.5 text-xs">
                一键载入 12 张示例文案（涵盖挚爱与毒舌锐评），随时可撤销或清空重写
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!confirmIfNeeded('载入示例内容')) return;
                onLoadDemo();
                onClose();
              }}
              style={{
                backgroundColor: theme.accentColor,
                color: theme.isDark ? '#131116' : '#FFFDF8',
              }}
              className="shrink-0 rounded-full px-4 py-2 text-xs font-semibold shadow-sm active:scale-95"
            >
              载入示例预览
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {PRESET_DECKS.map((deck) => (
              <div
                key={deck.id}
                style={{
                  backgroundColor: theme.surfaceAltBg,
                  borderColor: theme.borderColor,
                }}
                className="flex flex-col justify-between rounded-2xl border p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-editorial text-base font-bold">{deck.name}</h3>
                    <span
                      style={{
                        backgroundColor: theme.surfaceBg,
                        color: theme.accentColor,
                      }}
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold shrink-0"
                    >
                      {deck.badge}
                    </span>
                  </div>
                  <p style={{ color: theme.mutedText }} className="mt-1.5 text-xs leading-relaxed">
                    {deck.tagline}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {deck.cards.slice(0, 6).map((c, idx) => (
                      <span
                        key={idx}
                        style={{
                          backgroundColor: theme.surfaceBg,
                          color: theme.mutedText,
                        }}
                        className="rounded-md px-1.5 py-0.5 text-[10px]"
                      >
                        {formatCardPrompt(c)}
                      </span>
                    ))}
                    {deck.cards.length > 6 && (
                      <span style={{ color: theme.mutedText }} className="text-[10px] px-1">
                        +{deck.cards.length - 6} 项
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!confirmIfNeeded(`替换为「${deck.name}」套组`)) return;
                      onSelectDeck(deck.id, 'replace');
                      onClose();
                    }}
                    style={{
                      backgroundColor: theme.surfaceBg,
                      borderColor: theme.borderColor,
                      color: theme.pageText,
                    }}
                    className="flex-1 rounded-xl border py-2 text-xs font-semibold hover:opacity-85"
                  >
                    替换当前看板
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectDeck(deck.id, 'append');
                      onClose();
                    }}
                    style={{ color: theme.accentColor }}
                    className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-black/5"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    追加
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
