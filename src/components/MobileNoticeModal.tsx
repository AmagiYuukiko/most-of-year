'use client';

import { useEffect, useState } from 'react';
import { Monitor, Smartphone, Sparkles, X } from 'lucide-react';
import type { ThemeVisualSpec } from '@/lib/themes';
import { useBackdropClose } from '@/lib/ui/use-backdrop-close';

const STORAGE_KEY = 'year-most-mobile-tip-dismissed-v1';

interface MobileNoticeModalProps {
  theme: ThemeVisualSpec;
}

/**
 * 移动端首屏礼貌提示弹窗：
 * 仅在小屏手机（< 768px）初次打开时温和弹出一次，礼貌建议在电脑或平板端获得更佳策展体验，
 * 同时欢迎用户在手机上顺畅继续浏览、填写与导出。
 */
export function MobileNoticeModal({ theme }: MobileNoticeModalProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isMobile = window.innerWidth < 768;
    if (!isMobile) return;
    try {
      if (sessionStorage.getItem(STORAGE_KEY) === '1') return;
    } catch {
      // 无痕模式可能禁用 sessionStorage，忽略并正常展示一次
    }
    setVisible(true);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const handleDismiss = () => {
    setVisible(false);
    try {
      sessionStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // ignore
    }
  };

  const backdropClose = useBackdropClose(handleDismiss);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-5 backdrop-blur-xs md:hidden"
      {...backdropClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="移动端使用温馨提示"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: theme.surfaceBg,
          color: theme.pageText,
          borderColor: theme.borderColor,
          boxShadow: theme.cardShadow,
        }}
        className="relative w-full max-w-sm rounded-3xl border p-6 shadow-2xl space-y-4"
      >
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="关闭提示"
          style={{ color: theme.mutedText }}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 active:bg-black/10"
        >
          <X className="h-5 w-5" />
        </button>

        {/* 温和雅致的视觉头标 */}
        <div className="flex items-center gap-2.5 pr-8">
          <span
            style={{
              backgroundColor: theme.accentSoft,
              color: theme.accentColor,
            }}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
          >
            <Monitor className="h-5 w-5" />
          </span>
          <div>
            <div
              style={{ color: theme.accentColor }}
              className="inline-flex items-center gap-1 font-mono-meta text-[11px] font-semibold tracking-wider uppercase"
            >
              <Sparkles className="h-3 w-3" />
              温馨小提示
            </div>
            <h2 className="font-editorial text-lg font-bold leading-snug mt-0.5">
              电脑或平板上体验更佳
            </h2>
          </div>
        </div>

        <div
          style={{ color: theme.mutedText }}
          className="space-y-2.5 text-[14px] leading-relaxed"
        >
          <p>
            您好！欢迎来到「年度之最」。由于本页包含多列瀑布流排版、自由拖拽排序以及大尺寸高清海报预览，
            <strong style={{ color: theme.pageText }} className="font-semibold">
              如果您手边有电脑或平板，非常推荐在大屏设备上打开
            </strong>
            ，编辑与浏览会更加舒展从容。
          </p>
          <p
            style={{
              backgroundColor: theme.surfaceAltBg,
              borderColor: theme.borderColor,
            }}
            className="flex items-start gap-2 rounded-2xl border px-3.5 py-2.5 text-[13px]"
          >
            <Smartphone
              className="mt-0.5 h-4 w-4 shrink-0"
              style={{ color: theme.accentColor }}
            />
            <span>
              当然，手机端也已为您做好单列阅读与触控适配，随时可以记录灵感、生成海报并导出 JSON 备份传回电脑继续完善。
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          style={{
            backgroundColor: theme.accentColor,
            color: theme.isDark ? '#131116' : '#FFFDF8',
          }}
          className="w-full rounded-full py-3 text-[15px] font-semibold shadow-md transition-transform active:scale-[0.98]"
        >
          谢谢提醒，继续在手机上体验
        </button>
      </div>
    </div>
  );
}
