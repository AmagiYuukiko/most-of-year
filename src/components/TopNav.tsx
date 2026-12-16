'use client';

import { useState } from 'react';
import {
  Dices,
  Download,
  Layers,
  Palette,
  PanelLeft,
  Plus,
  RotateCcw,
  Snowflake,
  Sparkles,
  X,
} from 'lucide-react';
import type { SeasonalThemeId, ThemeId } from '@/types/superlative';
import { THEME_LIST, type ThemeVisualSpec } from '@/lib/themes';
import { useBackdropClose } from '@/lib/ui/use-backdrop-close';

interface TopNavProps {
  year: number;
  savedYears: number[];
  theme: ThemeVisualSpec;
  seasonalTheme: SeasonalThemeId;
  onSwitchYear: (year: number) => void;
  onSetTheme: (theme: ThemeId) => void;
  onToggleSeasonal: () => void;
  onOpenMobileSidebar: () => void;
  onOpenRuleBuilder: () => void;
  onOpenExportStudio: () => void;
  onSpinRandomCard: () => void;
  onClearFilled: () => void;
}

export function TopNav({
  year,
  savedYears,
  theme,
  seasonalTheme,
  onSwitchYear,
  onSetTheme,
  onToggleSeasonal,
  onOpenMobileSidebar,
  onOpenRuleBuilder,
  onOpenExportStudio,
  onSpinRandomCard,
  onClearFilled,
}: TopNavProps) {
  const [showThemePopover, setShowThemePopover] = useState(false);
  const themePopoverBackdropClose = useBackdropClose(() => setShowThemePopover(false));

  const yearChoices = Array.from(new Set([2027, 2026, 2025, ...savedYears])).sort(
    (a, b) => b - a,
  );

  const isSnowOn = seasonalTheme === 'christmas-snow';

  return (
    <>
      <nav
        style={{
          backgroundColor: theme.isDark
            ? 'rgba(19, 17, 22, 0.88)'
            : 'rgba(247, 241, 229, 0.9)',
          borderColor: theme.borderColor,
          color: theme.pageText,
        }}
        className="sticky top-0 z-30 border-b backdrop-blur-md"
      >
        <div className="flex w-full items-center justify-between gap-2 px-3.5 sm:px-6 h-14 sm:h-16">
          {/* 左侧：移动端工作栏入口 + 品牌 + 年份切换 */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenMobileSidebar}
              aria-label="打开榜单侧边工作栏"
              style={{
                backgroundColor: theme.surfaceBg,
                borderColor: theme.borderColor,
                color: theme.pageText,
              }}
              className="inline-flex lg:hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
            >
              <PanelLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2">
              <span
                style={{
                  backgroundColor: theme.accentColor,
                  color: theme.isDark ? '#131116' : '#FFFDF8',
                }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-editorial font-bold text-sm shadow-xs"
              >
                最
              </span>
              <div className="leading-none">
                <span className="font-editorial text-sm sm:text-base font-bold tracking-tight block">
                  年度之最
                </span>
                <span
                  style={{ color: theme.mutedText }}
                  className="font-mono-meta text-[9px] tracking-widest uppercase hidden sm:block mt-0.5"
                >
                  MOST ARCHIVE
                </span>
              </div>
            </div>

            <select
              aria-label="切换总结年份"
              value={year}
              onChange={(e) => onSwitchYear(Number(e.target.value))}
              style={{
                backgroundColor: theme.surfaceBg,
                borderColor: theme.borderColor,
                color: theme.pageText,
              }}
              className="font-mono-meta rounded-full border px-2.5 py-1 text-xs font-semibold outline-none cursor-pointer"
            >
              {yearChoices.map((y) => (
                <option key={y} value={y}>
                  {y} 年
                </option>
              ))}
            </select>
          </div>

          {/* 桌面端操作区 */}
          <div className="hidden md:flex items-center gap-2">
            {/* 圣诞初雪季节主题快捷开关 */}
            <button
              type="button"
              onClick={onToggleSeasonal}
              title="开启或关闭圣诞飘雪季节主题"
              style={{
                backgroundColor: isSnowOn
                  ? theme.isDark
                    ? 'rgba(110, 168, 132, 0.16)'
                    : 'rgba(60, 102, 79, 0.1)'
                  : theme.surfaceBg,
                borderColor: isSnowOn
                  ? theme.isDark
                    ? 'rgba(110, 168, 132, 0.35)'
                    : 'rgba(60, 102, 79, 0.28)'
                  : theme.borderColor,
                color: isSnowOn
                  ? theme.isDark
                    ? '#7AE3B8'
                    : '#2E5A42'
                  : theme.mutedText,
              }}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors"
            >
              <Snowflake className="h-3.5 w-3.5" />
              <span>{isSnowOn ? '圣诞初雪' : '飘雪 · 关'}</span>
            </button>

            {/* 4 套主题胶囊切换 */}
            <div
              style={{
                backgroundColor: theme.surfaceBg,
                borderColor: theme.borderColor,
              }}
              className="flex items-center gap-1 rounded-full border p-1"
            >
              {THEME_LIST.map((t) => {
                const active = t.id === theme.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSetTheme(t.id)}
                    title={t.tagline}
                    style={{
                      backgroundColor: active ? theme.accentSoft : 'transparent',
                      color: active ? theme.accentColor : theme.mutedText,
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors"
                  >
                    <span
                      style={{ backgroundColor: t.swatch[2] }}
                      className="h-2 w-2 rounded-full"
                    />
                    {t.shortName}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onSpinRandomCard}
              title="随机生成一张有意思的年度之最卡片"
              style={{
                backgroundColor: theme.surfaceBg,
                borderColor: theme.borderColor,
              }}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium hover:opacity-85"
            >
              <Dices className="h-3.5 w-3.5" style={{ color: theme.accentColor }} />
              随机灵感
            </button>

            <button
              type="button"
              onClick={onOpenRuleBuilder}
              style={{
                backgroundColor: theme.surfaceBg,
                borderColor: theme.borderColor,
              }}
              className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold hover:opacity-85"
            >
              <Plus className="h-3.5 w-3.5" style={{ color: theme.accentColor }} />
              新增之最
            </button>

            <button
              type="button"
              onClick={onOpenExportStudio}
              style={{
                backgroundColor: theme.accentColor,
                color: theme.isDark ? '#131116' : '#FFFDF8',
              }}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold shadow-sm transition-transform active:scale-95"
            >
              <Download className="h-3.5 w-3.5" />
              导出海报
            </button>
          </div>

          {/* 移动端顶部紧凑按钮 */}
          <div className="flex md:hidden items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleSeasonal}
              aria-label="切换圣诞初雪飘雪"
              style={{
                backgroundColor: isSnowOn
                  ? theme.isDark
                    ? 'rgba(110, 168, 132, 0.18)'
                    : 'rgba(60, 102, 79, 0.12)'
                  : theme.surfaceBg,
                borderColor: theme.borderColor,
                color: isSnowOn ? (theme.isDark ? '#7AE3B8' : '#2E5A42') : theme.mutedText,
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border"
            >
              <Snowflake className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowThemePopover(true)}
              aria-label="切换皮肤主题"
              style={{
                backgroundColor: theme.surfaceBg,
                borderColor: theme.borderColor,
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border"
            >
              <Palette className="h-4 w-4" style={{ color: theme.accentColor }} />
            </button>
          </div>
        </div>
      </nav>

      {/* 移动端专属底部拇指操作栏 */}
      <div
        style={{
          backgroundColor: theme.isDark
            ? 'rgba(29, 26, 34, 0.96)'
            : 'rgba(255, 253, 248, 0.96)',
          borderColor: theme.borderColor,
          color: theme.pageText,
        }}
        className="fixed inset-x-0 bottom-0 z-30 flex md:hidden items-center justify-around border-t px-2 pt-2 pb-safe backdrop-blur-md shadow-[0_-6px_24px_rgba(0,0,0,0.08)]"
      >
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="flex min-w-[56px] flex-col items-center gap-0.5 px-2 py-1.5 text-xs font-medium active:scale-95"
        >
          <Layers className="h-5 w-5" style={{ color: theme.accentColor }} />
          <span>榜单栏</span>
        </button>

        <button
          type="button"
          onClick={onOpenRuleBuilder}
          className="flex min-w-[56px] flex-col items-center gap-0.5 px-2 py-1.5 text-xs font-medium active:scale-95"
        >
          <Plus className="h-5 w-5" style={{ color: theme.mutedText }} />
          <span>新增</span>
        </button>

        <button
          type="button"
          onClick={() => setShowThemePopover(true)}
          className="flex min-w-[56px] flex-col items-center gap-0.5 px-2 py-1.5 text-xs font-medium active:scale-95"
        >
          <Sparkles className="h-5 w-5" style={{ color: theme.mutedText }} />
          <span>皮肤</span>
        </button>

        <button
          type="button"
          onClick={onOpenExportStudio}
          style={{
            backgroundColor: theme.accentColor,
            color: theme.isDark ? '#131116' : '#FFFDF8',
          }}
          className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold shadow-sm active:scale-95"
        >
          <Download className="h-4 w-4" />
          <span>导出海报</span>
        </button>
      </div>

      {/* 移动端皮肤与氛围快捷抽屉 */}
      {showThemePopover && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/45 md:hidden backdrop-blur-[2px]"
          {...themePopoverBackdropClose}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: theme.surfaceBg,
              color: theme.pageText,
              borderColor: theme.borderColor,
            }}
            className="w-full rounded-t-3xl border-t p-5 pb-safe space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-base font-bold">特刊皮肤与季节氛围</h3>
              <button
                type="button"
                onClick={() => setShowThemePopover(false)}
                aria-label="关闭"
                style={{ color: theme.mutedText }}
                className="flex h-8 w-8 items-center justify-center rounded-full"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {THEME_LIST.map((t) => {
                const active = t.id === theme.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onSetTheme(t.id);
                      setShowThemePopover(false);
                    }}
                    style={{
                      backgroundColor: active ? theme.accentSoft : theme.surfaceAltBg,
                      borderColor: active ? theme.accentColor : theme.borderColor,
                    }}
                    className="rounded-2xl border p-3 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex -space-x-1">
                        {t.swatch.map((hex, i) => (
                          <span
                            key={i}
                            style={{ backgroundColor: hex }}
                            className="h-4 w-4 rounded-full border border-black/15"
                          />
                        ))}
                      </span>
                      <span className="text-xs font-bold">{t.name}</span>
                    </div>
                    <p
                      style={{ color: theme.mutedText }}
                      className="mt-1.5 text-[11px] leading-snug line-clamp-2"
                    >
                      {t.tagline}
                    </p>
                  </button>
                );
              })}
            </div>

            <div
              style={{ borderColor: theme.borderColor }}
              className="border-t pt-3 flex items-center justify-between"
            >
              <button
                type="button"
                onClick={() => {
                  if (confirm('确定要清空所有卡片内已填写的文字和图片吗？（保留卡片题目）')) {
                    onClearFilled();
                    setShowThemePopover(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs text-red-600 font-medium"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                清空已填内容
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowThemePopover(false);
                  onOpenExportStudio();
                }}
                style={{ color: theme.accentColor }}
                className="text-xs font-semibold"
              >
                去导出 / JSON 备份 →
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
