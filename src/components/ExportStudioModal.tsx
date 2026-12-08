'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  Eye,
  FileJson,
  Loader2,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { domToPng } from 'modern-screenshot';
import type { AnnualBoard, SeasonalThemeId, SuperlativeCard, ThemeId } from '@/types/superlative';
import { formatCardPrompt } from '@/lib/rules/catalog-rules';
import { THEMES, THEME_LIST, type ThemeVisualSpec } from '@/lib/themes';
import { sanitizeExportPayload } from '@/lib/storage/db';
import { useBackdropClose } from '@/lib/ui/use-backdrop-close';
import {
  computeBentoMasonryLayout,
  type MasonryInputItem,
} from '@/lib/layout/bento-masonry';
import { SuperlativeCardView } from './SuperlativeCardView';
import { SiteQrCode } from './SiteQrCode';
import {
  ChristmasTreeGiftsScene,
  PosterWinterSnowOverlay,
  SantaSleighArt,
} from './ChristmasArtwork';

type ExportLayout = 'vertical' | 'grid3' | 'landscape' | 'single';

interface ExportStudioModalProps {
  open: boolean;
  board: AnnualBoard;
  seasonalTheme: SeasonalThemeId;
  localImages: Record<string, string>;
  onClose: () => void;
  onExportJson: () => Promise<unknown>;
  onImportJson: (rawPayload: unknown) => Promise<boolean>;
  onToast: (msg: string) => void;
}

const LAYOUT_OPTIONS: Array<{
  id: ExportLayout;
  label: string;
  desc: string;
  width: number;
  cols: number;
  allowWideSpan: boolean;
}> = [
  { id: 'vertical', label: '杂志长图', desc: '朋友圈 / 小红书', width: 760, cols: 2, allowWideSpan: true },
  { id: 'grid3', label: '三列瀑布流', desc: '错落画册感', width: 920, cols: 3, allowWideSpan: true },
  { id: 'landscape', label: '横版展板', desc: '桌面 / 宽屏', width: 1120, cols: 4, allowWideSpan: true },
  { id: 'single', label: '单卡特写', desc: '单独晒一张', width: 480, cols: 1, allowWideSpan: false },
];

const MAX_SAFE_CANVAS_PIXELS = 15_500_000;
const POSTER_HORIZONTAL_PADDING = 64; // p-8 (32px * 2)

/**
 * 海报专用有机 Bento Masonry 渲染器：
 * 在固定像素宽的海报画布内自动测量每张卡真实图文高度，确保导出 PNG 与主画布拥有同样自然错落的不规则美感。
 */
function PosterBentoMasonry({
  cards,
  year,
  theme,
  localImages,
  innerWidth,
  cols,
  allowWideSpan,
  balanceBottom,
  snowCap,
}: {
  cards: SuperlativeCard[];
  year: number;
  theme: ThemeVisualSpec;
  localImages: Record<string, string>;
  innerWidth: number;
  cols: number;
  allowWideSpan: boolean;
  balanceBottom: boolean;
  snowCap: boolean;
}) {
  const nodesRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const roRef = useRef<ResizeObserver | null>(null);
  const rafRef = useRef<number | null>(null);
  const [heights, setHeights] = useState<Record<string, number>>({});

  useEffect(() => {
    const ro = new ResizeObserver((entries) => {
      const updates: Record<string, number> = {};
      let changed = false;
      for (const entry of entries) {
        const el = entry.target as HTMLDivElement;
        const id = el.dataset.posterCardId;
        if (!id) continue;
        const h = Math.ceil(el.offsetHeight);
        if (h > 0) {
          updates[id] = h;
          changed = true;
        }
      }
      if (!changed) return;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        setHeights((prev) => {
          let dirty = false;
          const next = { ...prev };
          for (const [k, v] of Object.entries(updates)) {
            if (Math.abs((prev[k] ?? 0) - v) >= 2) {
              next[k] = v;
              dirty = true;
            }
          }
          return dirty ? next : prev;
        });
      });
    });

    roRef.current = ro;
    for (const el of nodesRef.current.values()) {
      ro.observe(el);
    }
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      ro.disconnect();
      roRef.current = null;
    };
  }, []);

  const registerCard = useCallback((id: string, el: HTMLDivElement | null) => {
    const prev = nodesRef.current.get(id);
    if (prev && prev !== el) {
      roRef.current?.unobserve(prev);
      nodesRef.current.delete(id);
    }
    if (el) {
      el.dataset.posterCardId = id;
      nodesRef.current.set(id, el);
      roRef.current?.observe(el);
      const h = Math.ceil(el.offsetHeight);
      if (h > 0) {
        setHeights((curr) =>
          Math.abs((curr[id] ?? 0) - h) >= 2 ? { ...curr, [id]: h } : curr,
        );
      }
    }
  }, []);

  // 圣诞初雪模式下为超出卡顶的厚积雪留出舒适纵向留白
  const gap = snowCap ? 26 : 18;
  const inputs = useMemo<MasonryInputItem[]>(
    () =>
      cards.map((c) => ({
        id: c.id,
        span: allowWideSpan && c.size === 'wide' && cols >= 2 ? 2 : 1,
        height: heights[c.id] ?? 220,
      })),
    [allowWideSpan, cards, cols, heights],
  );

  const layout = useMemo(
    () =>
      computeBentoMasonryLayout(inputs, {
        containerWidth: innerWidth,
        cols,
        gap,
        balanceBottom,
      }),
    [balanceBottom, cols, gap, innerWidth, inputs],
  );

  return (
    <div
      style={{ height: `${Math.max(layout.totalHeight, 120)}px` }}
      className={['relative w-full', snowCap ? 'mt-5' : ''].join(' ')}
    >
      {cards.map((card, cardIdx) => {
        const pos = layout.items[card.id];
        return (
          <div
            key={card.id}
            ref={(el) => registerCard(card.id, el)}
            style={
              pos
                ? {
                    position: 'absolute',
                    left: `${pos.x}px`,
                    top: `${pos.y}px`,
                    width: `${pos.width}px`,
                  }
                : { position: 'relative' }
            }
          >
            <SuperlativeCardView
              card={card}
              year={year}
              theme={theme}
              localImages={localImages}
              exportMode
              snowCap={snowCap}
              index={cardIdx}
              isSpanningTwoCols={pos ? pos.span === 2 : false}
            />
          </div>
        );
      })}
    </div>
  );
}

export function ExportStudioModal({
  open,
  board,
  seasonalTheme,
  localImages,
  onClose,
  onExportJson,
  onImportJson,
  onToast,
}: ExportStudioModalProps) {
  const [layout, setLayout] = useState<ExportLayout>('vertical');
  const [posterThemeId, setPosterThemeId] = useState<ThemeId>(board.theme);
  const [onlyFilled, setOnlyFilled] = useState(true);
  const [balanceBottom, setBalanceBottom] = useState(false);
  const [includeSeasonalDecor, setIncludeSeasonalDecor] = useState(
    seasonalTheme === 'christmas-snow',
  );
  const [showQrCode, setShowQrCode] = useState(true);
  const [spotlightCardId, setSpotlightCardId] = useState<string>('');
  const backdropClose = useBackdropClose(onClose);
  const [exporting, setExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [previewContainerWidth, setPreviewContainerWidth] = useState(760);
  const [posterMeasuredHeight, setPosterMeasuredHeight] = useState(900);
  const [mobileTab, setMobileTab] = useState<'preview' | 'settings'>('preview');
  const [mobileZoomed, setMobileZoomed] = useState(false);

  const previewViewportRef = useRef<HTMLDivElement | null>(null);
  const posterCaptureRef = useRef<HTMLDivElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (open) {
      setPosterThemeId(board.theme);
      setIncludeSeasonalDecor(seasonalTheme === 'christmas-snow');
      setMobileTab('preview');
      setMobileZoomed(false);
    }
  }, [open, board.theme, seasonalTheme]);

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
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
    };
  }, [open, onClose]);

  const activeLayoutSpec =
    LAYOUT_OPTIONS.find((l) => l.id === layout) ?? LAYOUT_OPTIONS[0];

  useEffect(() => {
    if (!open) return;
    const viewportEl = previewViewportRef.current;
    const posterEl = posterCaptureRef.current;

    const measure = () => {
      if (viewportEl) {
        const inner = Math.max(260, viewportEl.clientWidth - 32);
        setPreviewContainerWidth(inner);
      }
      if (posterEl) {
        setPosterMeasuredHeight(posterEl.offsetHeight || 900);
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    if (viewportEl) ro.observe(viewportEl);
    if (posterEl) ro.observe(posterEl);
    return () => ro.disconnect();
  }, [
    open,
    layout,
    posterThemeId,
    onlyFilled,
    balanceBottom,
    includeSeasonalDecor,
    showQrCode,
    spotlightCardId,
    board.cards.length,
  ]);

  const uiTheme = THEMES[board.theme] ?? THEMES['editorial-paper'];
  const posterTheme = THEMES[posterThemeId] ?? THEMES['editorial-paper'];

  const filledCards = useMemo(
    () => board.cards.filter((c) => c.title.trim().length > 0),
    [board.cards],
  );

  const cardsToRender = useMemo(() => {
    return onlyFilled && filledCards.length > 0 ? filledCards : board.cards;
  }, [board.cards, filledCards, onlyFilled]);

  const activeSpotlightCard = useMemo(() => {
    if (spotlightCardId) {
      const found = cardsToRender.find((c) => c.id === spotlightCardId);
      if (found) return found;
    }
    return filledCards[0] ?? board.cards[0] ?? null;
  }, [board.cards, cardsToRender, filledCards, spotlightCardId]);

  if (!open) return null;

  const fitScale = Math.min(1, previewContainerWidth / activeLayoutSpec.width);
  const previewScale = mobileZoomed ? Math.min(1, Math.max(fitScale * 1.65, 0.78)) : fitScale;
  const scaledHeight = Math.ceil(posterMeasuredHeight * previewScale);
  const innerPosterWidth = activeLayoutSpec.width - POSTER_HORIZONTAL_PADDING;

  const handleDownloadPng = async () => {
    const captureNode = posterCaptureRef.current;
    if (!captureNode) return;
    setExporting(true);
    setExportSuccess(false);

    try {
      await document.fonts?.ready;

      const imgs = Array.from(captureNode.querySelectorAll('img'));
      await Promise.allSettled(
        imgs.map((img) => {
          if (img.complete && img.naturalWidth > 0) {
            return img.decode?.().catch(() => undefined);
          }
          return new Promise<void>((resolve) => {
            const done = () => resolve();
            img.addEventListener('load', done, { once: true });
            img.addEventListener('error', done, { once: true });
            setTimeout(done, 4500);
          });
        }),
      );

      // 给瀑布流 ResizeObserver 留 1 帧完成图片加载后的最终高度回流
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

      const w = activeLayoutSpec.width;
      const h = Math.max(captureNode.scrollHeight, 400);
      let exportScale = 2;
      if (w * h * 4 > MAX_SAFE_CANVAS_PIXELS) {
        exportScale = w * h * 2.25 <= MAX_SAFE_CANVAS_PIXELS ? 1.5 : 1;
      }

      const dataUrl = await domToPng(captureNode, {
        width: w,
        height: h,
        scale: exportScale,
        backgroundColor: posterTheme.pageBg,
        style: {
          transform: 'none',
          transformOrigin: 'top left',
        },
        fetch: {
          requestInit: {
            mode: 'cors',
            credentials: 'same-origin',
          },
        },
      });

      const link = document.createElement('a');
      const suffix =
        layout === 'single' && activeSpotlightCard
          ? `-${formatCardPrompt(activeSpotlightCard)}`
          : `-${layout}`;
      link.download = `MOST-${board.year}${suffix}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setExportSuccess(true);
      onToast(
        exportScale < 2
          ? `卡片较多，已自动按 ${exportScale}× 高兼容分辨率生成海报并开始下载`
          : '2× 高清年度海报已生成并开始下载！',
      );
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
      successTimerRef.current = setTimeout(() => setExportSuccess(false), 2600);
    } catch (err) {
      console.error('[export] PNG 导出失败', err);
      onToast('海报渲染失败，请确认所有外部封面已加载后重试，或切换为单卡导出');
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadJson = async () => {
    const payload = await onExportJson();
    if (!payload) return;
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `year-most-${board.year}-backup.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    onToast('本地备份 JSON（含已上传图片）已开始下载');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const validated = sanitizeExportPayload(parsed);
      if (!validated) {
        onToast('备份文件格式无效，请选择本应用导出的 JSON 文件');
        return;
      }
      if (
        filledCards.length > 0 &&
        !confirm(
          `导入将覆盖 ${validated.board.year} 年的当前看板内容（之后可撤销），确定继续吗？`,
        )
      ) {
        return;
      }
      const ok = await onImportJson(validated);
      if (ok) onClose();
    } catch {
      onToast('导入失败：JSON 文件解析错误');
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4 backdrop-blur-xs"
      {...backdropClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="年度海报导出与备份工坊"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: uiTheme.surfaceBg,
          color: uiTheme.pageText,
          borderColor: uiTheme.borderColor,
        }}
        className="flex h-[94dvh] sm:h-[90dvh] w-full max-w-6xl flex-col rounded-t-3xl sm:rounded-3xl border shadow-2xl overflow-hidden"
      >
        {/* 顶部标题栏 */}
        <div
          style={{ borderColor: uiTheme.borderColor }}
          className="flex items-center justify-between gap-3 border-b px-4 sm:px-5 py-3 sm:py-3.5 shrink-0"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              style={{
                backgroundColor: uiTheme.accentSoft,
                color: uiTheme.accentColor,
              }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            >
              <Share2 className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-editorial text-base sm:text-lg font-bold truncate">
                年度海报导出工坊
              </h2>
              <p style={{ color: uiTheme.mutedText }} className="text-[11px] truncate">
                {activeLayoutSpec.label} · {posterTheme.shortName} · {activeLayoutSpec.width}px（2× 出图）
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭导出工坊"
            style={{ color: uiTheme.mutedText }}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-black/5 active:bg-black/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 移动端专属双标签切换（彻底告别上下挤压，预览与设置各占全屏舒展空间） */}
        <div
          style={{
            borderColor: uiTheme.borderColor,
            backgroundColor: uiTheme.surfaceBg,
          }}
          className="flex lg:hidden items-center gap-2 border-b px-4 py-2.5 shrink-0"
        >
          <button
            type="button"
            onClick={() => setMobileTab('preview')}
            style={{
              backgroundColor:
                mobileTab === 'preview' ? uiTheme.accentColor : uiTheme.surfaceAltBg,
              color:
                mobileTab === 'preview'
                  ? uiTheme.isDark
                    ? '#131116'
                    : '#FFFDF8'
                  : uiTheme.pageText,
              borderColor:
                mobileTab === 'preview' ? uiTheme.accentColor : uiTheme.borderColor,
            }}
            className="flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border text-sm font-semibold transition-colors"
          >
            <Eye className="h-4 w-4" />
            海报预览
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('settings')}
            style={{
              backgroundColor:
                mobileTab === 'settings' ? uiTheme.accentColor : uiTheme.surfaceAltBg,
              color:
                mobileTab === 'settings'
                  ? uiTheme.isDark
                    ? '#131116'
                    : '#FFFDF8'
                  : uiTheme.pageText,
              borderColor:
                mobileTab === 'settings' ? uiTheme.accentColor : uiTheme.borderColor,
            }}
            className="flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border text-sm font-semibold transition-colors"
          >
            <SlidersHorizontal className="h-4 w-4" />
            版式与设置
          </button>
        </div>

        {/* 主体区：移动端覆盖切换（保证 posterCaptureRef 始终挂载可导出），桌面端左右并排 */}
        <div className="relative flex-1 overflow-hidden lg:flex lg:flex-row">
          <aside
            style={{
              borderColor: uiTheme.borderColor,
              backgroundColor: uiTheme.surfaceBg,
            }}
            className={[
              'w-full lg:w-80 shrink-0 lg:border-r p-4 sm:p-5 overflow-y-auto overscroll-contain space-y-5',
              mobileTab === 'settings'
                ? 'absolute inset-0 z-20 block lg:static lg:z-auto lg:block'
                : 'hidden lg:block',
            ].join(' ')}
          >
            <div className="space-y-2.5">
              <span className="text-sm lg:text-xs font-bold block">1. 选择出图版式</span>
              <div className="grid grid-cols-2 gap-2.5">
                {LAYOUT_OPTIONS.map((opt) => {
                  const active = layout === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLayout(opt.id)}
                      style={{
                        backgroundColor: active ? uiTheme.accentSoft : uiTheme.surfaceAltBg,
                        borderColor: active ? uiTheme.accentColor : uiTheme.borderColor,
                        color: active ? uiTheme.accentColor : uiTheme.pageText,
                      }}
                      className="rounded-xl border p-3 lg:p-2.5 text-left transition-all active:scale-[0.98]"
                    >
                      <div className="text-sm lg:text-xs font-bold">{opt.label}</div>
                      <div style={{ color: uiTheme.mutedText }} className="text-xs lg:text-[10px] mt-0.5">
                        {opt.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {layout === 'single' && (
              <div className="space-y-2">
                <label className="text-sm lg:text-xs font-bold block">选择要特写分享的卡片</label>
                <select
                  value={activeSpotlightCard?.id ?? ''}
                  onChange={(e) => setSpotlightCardId(e.target.value)}
                  style={{
                    backgroundColor: uiTheme.surfaceAltBg,
                    borderColor: uiTheme.borderColor,
                    color: uiTheme.pageText,
                  }}
                  className="w-full rounded-xl border px-3 py-2.5 lg:py-2 text-sm lg:text-xs outline-none"
                >
                  {cardsToRender.map((c) => (
                    <option key={c.id} value={c.id}>
                      {formatCardPrompt(c)} — {c.title || '（未填写）'}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-2.5">
              <span className="text-sm lg:text-xs font-bold block">2. 海报专属皮肤（仅影响本次出图）</span>
              <div className="grid grid-cols-2 gap-2.5">
                {THEME_LIST.map((t) => {
                  const active = posterThemeId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPosterThemeId(t.id)}
                      style={{
                        backgroundColor: active ? uiTheme.accentSoft : uiTheme.surfaceAltBg,
                        borderColor: active ? uiTheme.accentColor : uiTheme.borderColor,
                      }}
                      className="flex items-center gap-2 rounded-xl border px-3 py-2.5 lg:px-2.5 lg:py-2 text-left active:scale-[0.98]"
                    >
                      <span className="flex -space-x-1 shrink-0">
                        {t.swatch.map((hex, i) => (
                          <span
                            key={i}
                            style={{ backgroundColor: hex }}
                            className="h-4 w-4 lg:h-3.5 lg:w-3.5 rounded-full border border-black/15"
                          />
                        ))}
                      </span>
                      <span className="text-sm lg:text-xs font-semibold truncate">{t.shortName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-sm lg:text-xs font-bold block">3. 细节开关</span>
              <label className="flex min-h-[40px] lg:min-h-0 items-center justify-between gap-3 rounded-xl px-1 py-1 text-sm lg:text-xs cursor-pointer">
                <span>仅导出已填写的卡片</span>
                <input
                  type="checkbox"
                  checked={onlyFilled}
                  onChange={(e) => setOnlyFilled(e.target.checked)}
                  className="h-5 w-5 lg:h-4 lg:w-4 accent-[#C65336] shrink-0"
                />
              </label>
              {layout !== 'single' && (
                <label className="flex min-h-[40px] lg:min-h-0 items-center justify-between gap-3 rounded-xl px-1 py-1 text-sm lg:text-xs cursor-pointer">
                  <span>自动平衡海报底部高度</span>
                  <input
                    type="checkbox"
                    checked={balanceBottom}
                    onChange={(e) => setBalanceBottom(e.target.checked)}
                    className="h-5 w-5 lg:h-4 lg:w-4 accent-[#C65336] shrink-0"
                  />
                </label>
              )}
              <label className="flex min-h-[40px] lg:min-h-0 items-center justify-between gap-3 rounded-xl px-1 py-1 text-sm lg:text-xs cursor-pointer">
                <span>圣诞初雪版（季节限定）</span>
                <input
                  type="checkbox"
                  checked={includeSeasonalDecor}
                  onChange={(e) => setIncludeSeasonalDecor(e.target.checked)}
                  className="h-5 w-5 lg:h-4 lg:w-4 accent-[#C65336] shrink-0"
                />
              </label>
              <label className="flex min-h-[40px] lg:min-h-0 items-center justify-between gap-3 rounded-xl px-1 py-1 text-sm lg:text-xs cursor-pointer">
                <span>显示网站二维码</span>
                <input
                  type="checkbox"
                  checked={showQrCode}
                  onChange={(e) => setShowQrCode(e.target.checked)}
                  className="h-5 w-5 lg:h-4 lg:w-4 accent-[#C65336] shrink-0"
                />
              </label>
            </div>

            <div
              style={{ borderColor: uiTheme.borderColor }}
              className="border-t pt-4 space-y-2.5"
            >
              <span className="text-sm lg:text-xs font-bold block">本地隐私备份（手机/电脑互通）</span>
              <input
                ref={importInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadJson}
                  style={{
                    backgroundColor: uiTheme.surfaceAltBg,
                    borderColor: uiTheme.borderColor,
                  }}
                  className="flex-1 inline-flex h-11 lg:h-auto items-center justify-center gap-1.5 rounded-xl border py-2 text-sm lg:text-xs font-medium hover:opacity-85 active:scale-[0.98]"
                >
                  <FileJson className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
                  导出 JSON
                </button>
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  style={{
                    backgroundColor: uiTheme.surfaceAltBg,
                    borderColor: uiTheme.borderColor,
                  }}
                  className="flex-1 inline-flex h-11 lg:h-auto items-center justify-center gap-1.5 rounded-xl border py-2 text-sm lg:text-xs font-medium hover:opacity-85 active:scale-[0.98]"
                >
                  <Upload className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
                  导入恢复
                </button>
              </div>
            </div>

            {/* 移动端设置页底部的快捷返回预览按钮 */}
            <div className="pt-2 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileTab('preview')}
                style={{
                  backgroundColor: uiTheme.accentSoft,
                  color: uiTheme.accentColor,
                  borderColor: uiTheme.borderColor,
                }}
                className="w-full h-11 rounded-xl border text-sm font-semibold"
              >
                查看调整后的海报预览 →
              </button>
            </div>
          </aside>

          {/* 右侧实时海报画布预览区（始终保持在 DOM 中渲染以确保随时可导出） */}
          <div
            ref={previewViewportRef}
            style={{ backgroundColor: posterTheme.isDark ? '#0A090D' : '#E7DEC9' }}
            className="absolute inset-0 lg:static lg:flex-1 overflow-auto overscroll-contain p-3.5 sm:p-8 flex flex-col items-center"
          >
            {/* 移动端预览缩放与设置快捷条 */}
            <div className="sticky top-0 z-10 mb-3 flex lg:hidden w-full items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMobileZoomed((z) => !z)}
                style={{
                  backgroundColor: uiTheme.surfaceBg,
                  borderColor: uiTheme.borderColor,
                  color: uiTheme.pageText,
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold shadow-sm active:scale-95"
              >
                {mobileZoomed ? (
                  <>
                    <ZoomOut className="h-3.5 w-3.5" style={{ color: uiTheme.accentColor }} />
                    适应屏幕
                  </>
                ) : (
                  <>
                    <ZoomIn className="h-3.5 w-3.5" style={{ color: uiTheme.accentColor }} />
                    放大看细节
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setMobileTab('settings')}
                style={{
                  backgroundColor: uiTheme.surfaceBg,
                  borderColor: uiTheme.borderColor,
                  color: uiTheme.mutedText,
                }}
                className="inline-flex h-9 items-center gap-1 rounded-full border px-3 text-xs font-medium shadow-sm active:scale-95"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: uiTheme.accentColor }} />
                <span>改版式 / 皮肤</span>
              </button>
            </div>

            <div
              className={[
                'w-full flex',
                mobileZoomed ? 'justify-start' : 'justify-center',
              ].join(' ')}
            >
              <div
                style={{
                  width: `${Math.round(activeLayoutSpec.width * previewScale)}px`,
                  height: `${scaledHeight}px`,
                }}
                className="relative shrink-0 shadow-2xl rounded-xl overflow-hidden"
              >
              <div
                style={{
                  width: `${activeLayoutSpec.width}px`,
                  transform: `scale(${previewScale})`,
                  transformOrigin: 'top left',
                }}
              >
                <div
                  ref={posterCaptureRef}
                  style={{
                    width: `${activeLayoutSpec.width}px`,
                    backgroundColor: posterTheme.pageBg,
                    color: posterTheme.pageText,
                  }}
                  className={[
                    'relative overflow-hidden p-8',
                    posterTheme.isDark ? 'cinema-glow-bg' : 'paper-grain-bg',
                  ].join(' ')}
                >
                  {/* 圣诞季节版海报底纹飘雪与星芒 */}
                  {includeSeasonalDecor && (
                    <PosterWinterSnowOverlay theme={posterTheme} />
                  )}

                  <header
                    style={{ borderColor: posterTheme.borderColor }}
                    className="relative z-10 pb-6 mb-6 border-b flex items-end justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 font-mono-meta text-[11px] uppercase tracking-[0.2em] opacity-85">
                        <span className="inline-flex items-center gap-1.5">
                          <Sparkles
                            className="h-3.5 w-3.5"
                            style={{ color: posterTheme.accentColor }}
                          />
                          <span>ANNUAL SUPERLATIVES · VOL. {board.year}</span>
                        </span>
                      </div>
                      <h1 className="font-editorial mt-2 text-3xl sm:text-4xl font-bold tracking-tight">
                        {board.boardTitle}
                      </h1>
                      {board.bio && (
                        <p
                          style={{ color: posterTheme.mutedText }}
                          className="mt-2 text-sm leading-relaxed max-w-xl"
                        >
                          {board.bio}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      {includeSeasonalDecor && (
                        <SantaSleighArt
                          theme={posterTheme}
                          className={
                            layout === 'single'
                              ? 'w-32 h-auto opacity-95'
                              : 'w-44 h-auto opacity-95'
                          }
                        />
                      )}
                      {board.authorName && (
                        <div className="text-right">
                          <span
                            style={{ color: posterTheme.mutedText }}
                            className="font-mono-meta block text-[10px] uppercase tracking-widest"
                          >
                            CURATED BY
                          </span>
                          <span className="font-editorial text-lg font-semibold">
                            {board.authorName}
                          </span>
                        </div>
                      )}
                    </div>
                  </header>

                  <div className="relative z-10">
                    {layout === 'single' && activeSpotlightCard ? (
                      <div className={includeSeasonalDecor ? 'mt-5' : ''}>
                        <SuperlativeCardView
                          card={activeSpotlightCard}
                          year={board.year}
                          theme={posterTheme}
                          localImages={localImages}
                          exportMode
                          spotlight
                          snowCap={includeSeasonalDecor}
                        />
                      </div>
                    ) : (
                      <PosterBentoMasonry
                        cards={cardsToRender}
                        year={board.year}
                        theme={posterTheme}
                        localImages={localImages}
                        innerWidth={innerPosterWidth}
                        cols={activeLayoutSpec.cols}
                        allowWideSpan={activeLayoutSpec.allowWideSpan}
                        balanceBottom={balanceBottom}
                        snowCap={includeSeasonalDecor}
                      />
                    )}
                  </div>

                  {/* 圣诞季节版海报底部覆雪圣诞树、礼物盒与提灯雪人 */}
                  {includeSeasonalDecor && (
                    <div className="relative z-10 mt-6 -mb-3">
                      <ChristmasTreeGiftsScene theme={posterTheme} compact />
                    </div>
                  )}

                  <footer
                    style={{
                      borderColor: posterTheme.borderColor,
                      color: posterTheme.mutedText,
                    }}
                    className="relative z-10 mt-5 pt-4 border-t flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div
                        style={{ color: posterTheme.pageText }}
                        className="font-editorial text-sm font-bold tracking-tight"
                      >
                        MOST · {board.year} 年度特刊
                      </div>
                      <div className="font-mono-meta text-[11px] opacity-85">
                        {board.year} EDITION · {cardsToRender.length} ENTRIES
                      </div>
                    </div>

                    {/* 右侧引导扫码区：可选开关控制 */}
                    {showQrCode && (
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right leading-snug">
                          <div
                            style={{ color: posterTheme.pageText }}
                            className="text-xs font-semibold"
                          >
                            扫码制作你的年度之最
                          </div>
                          <div className="font-mono-meta text-[10px] opacity-80 mt-0.5">
                            most-of-year.cc
                          </div>
                        </div>
                        <SiteQrCode
                          size={layout === 'single' ? 48 : 54}
                          fgColor="#2A2018"
                        />
                      </div>
                    )}
                  </footer>
                </div>
              </div>
            </div>
            </div>
          </div>
        </div>

        <div
          style={{ borderColor: uiTheme.borderColor }}
          className="flex items-center justify-between gap-3 border-t px-4 sm:px-5 py-3 sm:py-3.5 pb-safe shrink-0"
        >
          <p style={{ color: uiTheme.mutedText }} className="text-xs hidden lg:block">
            提示：海报与画布同源瀑布流，每张卡片按自身图文比例自然舒展，零多余空白。
          </p>
          <div className="flex w-full lg:w-auto items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              style={{
                color: uiTheme.mutedText,
                borderColor: uiTheme.borderColor,
              }}
              className="rounded-full border lg:border-0 px-4 py-2.5 lg:py-2 text-sm font-medium hover:bg-black/5 shrink-0"
            >
              返回编辑
            </button>
            <button
              type="button"
              disabled={exporting || cardsToRender.length === 0}
              onClick={handleDownloadPng}
              style={{
                backgroundColor: uiTheme.accentColor,
                color: uiTheme.isDark ? '#131116' : '#FFFDF8',
              }}
              className="inline-flex flex-1 lg:flex-none items-center justify-center gap-2 rounded-full px-5 sm:px-6 py-2.5 text-sm font-semibold shadow-md disabled:opacity-50 active:scale-95"
            >
              {exporting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  正在渲染高清海报…
                </>
              ) : exportSuccess ? (
                <>
                  <Check className="h-4 w-4" />
                  已开始下载 PNG
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  下载高清海报 PNG
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
