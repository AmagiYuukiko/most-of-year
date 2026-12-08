'use client';

import { Snowflake } from 'lucide-react';
import type { ThemeVisualSpec } from '@/lib/themes';

/**
 * 与暖纸杂志 / 手账 / 暗夜影院 / 红黑报和谐相融的极简北欧圣诞刊头饰带。
 * 低饱和松针绿 + 蔓越莓红 + 香槟金星芒，克制有质感，不廉价、不喧宾夺主。
 */
export function SeasonalMastheadDecor({
  theme,
  compact = false,
}: {
  theme: ThemeVisualSpec;
  compact?: boolean;
}) {
  const pine = theme.isDark ? '#6EA884' : '#3C664F';
  const berry = theme.isDark ? '#E87A74' : '#B83B32';
  const gold = theme.isDark ? '#E5B974' : '#C78E3A';

  return (
    <div className="inline-flex items-center gap-2 select-none">
      {/* 极简松枝与冬青果 SVG 徽饰 */}
      <svg
        width={compact ? 22 : 28}
        height={compact ? 14 : 16}
        viewBox="0 0 28 16"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M2 12C6 10 10 8 14 8C18 8 22 10 26 12"
          stroke={pine}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M6 10L4 5M10 8.5L9 4M18 8.5L19 4M22 10L24 5"
          stroke={pine}
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.85"
        />
        <circle cx="14" cy="7.5" r="2.2" fill={berry} />
        <circle cx="11.2" cy="9.5" r="1.4" fill={berry} opacity="0.85" />
        <circle cx="16.8" cy="9.5" r="1.4" fill={berry} opacity="0.85" />
        <circle cx="14" cy="2.6" r="1" fill={gold} />
      </svg>

      <span
        style={{
          backgroundColor: theme.isDark
            ? 'rgba(110, 168, 132, 0.14)'
            : 'rgba(60, 102, 79, 0.1)',
          color: pine,
          borderColor: theme.isDark
            ? 'rgba(110, 168, 132, 0.3)'
            : 'rgba(60, 102, 79, 0.22)',
        }}
        className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono-meta text-[10px] font-semibold tracking-wider uppercase"
      >
        <Snowflake className="h-2.5 w-2.5" />
        <span>{compact ? '圣诞初雪' : 'WINTER · CHRISTMAS EDITION'}</span>
      </span>
    </div>
  );
}
