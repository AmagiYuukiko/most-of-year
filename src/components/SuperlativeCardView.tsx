'use client';

import { memo, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  EyeOff,
  GripVertical,
  Maximize2,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  UserRound,
} from 'lucide-react';
import type { SuperlativeCard } from '@/types/superlative';
import {
  ENTITY_SCHEMAS,
  MODIFIER_PRESETS,
  MOOD_CONFIGS,
  formatCardPrompt,
} from '@/lib/rules/catalog-rules';
import type { ThemeVisualSpec } from '@/lib/themes';
import { renderPixelatedDataUrl } from '@/lib/storage/image-utils';
import { extractDirectImageUrl } from '@/lib/catalog/proxy-security';
import { EntityIcon } from './EntityIcon';
import { CardSnowCap } from './ChristmasArtwork';

const PIXELATE_CACHE = new Map<string, string>();
const MAX_PIXELATE_CACHE = 24;

interface SuperlativeCardViewProps {
  card: SuperlativeCard;
  year: number;
  theme: ThemeVisualSpec;
  localImages: Record<string, string>;
  /** 导出海报模式：隐藏一切交互控件与拖拽按钮，图片 eager 加载 */
  exportMode?: boolean;
  /** 单卡特写导出模式 */
  spotlight?: boolean;
  /** 移动端双列紧凑模式：窄卡优化印章与底栏排布，防止挤压与折行 */
  compact?: boolean;
  /** 当前卡是否实际跨两列渲染（用于在单列视图下避免强行横排） */
  isSpanningTwoCols?: boolean;
  /** 圣诞初雪季节模式：在卡片顶部覆一层自然积雪 */
  snowCap?: boolean;
  index?: number;
  totalCount?: number;
  onEdit?: () => void;
  onDelete?: () => void;
  onCycleSize?: () => void;
  onMoveStep?: (dir: 'up' | 'down') => void;
  dragHandleProps?: Record<string, unknown>;
}

const PROVIDER_LABELS: Record<string, string> = {
  bangumi: 'Bangumi',
  itunes: 'iTunes',
  deezer: 'Deezer',
  imdb: 'IMDb',
  tvmaze: 'TVMaze',
  steam: 'Steam',
  openlibrary: 'Open Library',
  tmdb: 'TMDB',
};

export const SuperlativeCardView = memo(function SuperlativeCardView({
  card,
  year,
  theme,
  localImages,
  exportMode = false,
  spotlight = false,
  compact = false,
  isSpanningTwoCols,
  snowCap = false,
  index = 0,
  totalCount = 1,
  onEdit,
  onDelete,
  onCycleSize,
  onMoveStep,
  dragHandleProps,
}: SuperlativeCardViewProps) {
  const schema = ENTITY_SCHEMAS[card.entityType] ?? ENTITY_SCHEMAS.custom;
  const moodTone = theme.moodColors[card.mood] ?? theme.moodColors.beloved;
  const moodMeta = MOOD_CONFIGS[card.mood] ?? MOOD_CONFIGS.beloved;
  const promptTitle = formatCardPrompt(card);
  const isFilled = Boolean(card.title.trim());

  const stampLabel = useMemo(() => {
    const preset = MODIFIER_PRESETS.find((p) => p.label === card.modifier);
    const defaultEn = preset?.stampText ?? moodMeta.defaultStamp;
    const isUserCustomStamp = Boolean(
      card.stampText && card.stampText.trim() && card.stampText !== defaultEn,
    );

    if (isUserCustomStamp) {
      return card.stampText!.trim();
    }
    if (theme.useCnStamp || compact) {
      return preset?.cnStampText ?? moodMeta.cnStamp;
    }
    return card.stampText || moodMeta.defaultStamp;
  }, [
    card.modifier,
    card.stampText,
    compact,
    moodMeta.cnStamp,
    moodMeta.defaultStamp,
    theme.useCnStamp,
  ]);

  const rawImageSrc = useMemo(() => {
    if (!card.image) return undefined;
    if (card.image.source === 'upload' && card.image.localBlobId) {
      return localImages[card.image.localBlobId];
    }
    return card.image.url;
  }, [card.image, localImages]);

  const privacyFilter = card.image?.privacyFilter ?? 'none';
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!confirmDelete) return;
    const timer = setTimeout(() => setConfirmDelete(false), 3500);
    return () => clearTimeout(timer);
  }, [confirmDelete]);

  const [pixelatedSrc, setPixelatedSrc] = useState<string | undefined>(() =>
    rawImageSrc && privacyFilter === 'pixelate'
      ? PIXELATE_CACHE.get(rawImageSrc)
      : undefined,
  );

  useEffect(() => {
    let active = true;
    if (rawImageSrc && privacyFilter === 'pixelate') {
      const cached = PIXELATE_CACHE.get(rawImageSrc);
      if (cached) {
        setPixelatedSrc(cached);
        return;
      }
      renderPixelatedDataUrl(rawImageSrc, 14).then((out) => {
        if (!active) return;
        if (PIXELATE_CACHE.size >= MAX_PIXELATE_CACHE) {
          const oldest = PIXELATE_CACHE.keys().next().value;
          if (oldest) PIXELATE_CACHE.delete(oldest);
        }
        PIXELATE_CACHE.set(rawImageSrc, out);
        setPixelatedSrc(out);
      });
    } else {
      setPixelatedSrc(undefined);
    }
    return () => {
      active = false;
    };
  }, [rawImageSrc, privacyFilter]);

  const displayImageSrc =
    privacyFilter === 'pixelate' ? pixelatedSrc ?? rawImageSrc : rawImageSrc;

  const isWide =
    !spotlight && (isSpanningTwoCols ?? card.size === 'wide');
  const isQuote = card.entityType === 'quote';
  const hasMedia = Boolean(displayImageSrc) || privacyFilter === 'silhouette';
  const isCompactNarrow = compact && !isWide;
  const borderWidth = theme.id === 'bold-tabloid' ? '2px' : '1px';

  return (
    <article
      onClick={!exportMode ? onEdit : undefined}
      style={{
        backgroundColor: theme.surfaceBg,
        color: theme.pageText,
        borderColor: theme.borderColor,
        borderWidth,
        borderStyle: isFilled ? 'solid' : 'dashed',
        borderRadius: theme.cardRadius,
        boxShadow: isFilled ? theme.cardShadow : 'none',
      }}
      className={[
        // 关键：严禁 h-full，让每张卡片精确贴合自身图片比例与文字多少；overflow-visible 允许圣诞厚积雪与顶部小装饰自然隆起超出卡顶
        'group relative flex flex-col transition-all duration-200 overflow-visible',
        !exportMode ? 'cursor-pointer active:scale-[0.99] hover:-translate-y-0.5' : '',
        isCompactNarrow
          ? snowCap
            ? 'px-3 pb-3 pt-6'
            : 'p-3'
          : theme.id === 'polaroid-scrapbook'
            ? snowCap
              ? 'px-3.5 sm:px-4 pb-4 pt-7 sm:pt-7.5'
              : 'p-3.5 sm:p-4 pb-4'
            : snowCap
              ? 'px-4 sm:px-4.5 pb-4 sm:pb-4.5 pt-7 sm:pt-7.5'
              : 'p-4 sm:p-4.5',
        spotlight ? (snowCap ? 'px-6 sm:px-8 pb-6 sm:pb-8 pt-10 sm:pt-11' : 'p-6 sm:p-8') : '',
      ].join(' ')}
    >
      {/* 圣诞初雪卡片顶部厚实隆起积雪帽与精致小装饰 */}
      {snowCap && (
        <CardSnowCap
          seed={card.id}
          orderIndex={index}
          theme={theme}
          compact={isCompactNarrow}
        />
      )}

      {/* 拍立得手账顶部的复古纸胶带 */}
      {theme.stampStyle === 'tape' && isFilled && !snowCap && (
        <div
          aria-hidden="true"
          className="scrapbook-tape pointer-events-none absolute -top-1.5 left-1/2 h-4 w-16 -translate-x-1/2 -rotate-2 rounded-[2px] opacity-90"
        />
      )}

      {/* 顶部栏：双列窄卡纵向两行防挤压；标准/宽卡左右分布 */}
      <div
        className={[
          'mb-2.5',
          isCompactNarrow
            ? 'flex flex-col gap-1.5'
            : 'flex items-start justify-between gap-2',
        ].join(' ')}
      >
        <div className="flex items-start gap-1.5 min-w-0 flex-1">
          <span
            style={{
              backgroundColor: moodTone.bg,
              color: moodTone.text,
              borderColor: moodTone.border,
            }}
            className="mt-0.5 inline-flex h-5 w-5 sm:h-6 sm:w-6 shrink-0 items-center justify-center rounded-full border"
          >
            <EntityIcon name={schema.iconName} className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span
                style={{ color: theme.mutedText }}
                className="font-mono-meta text-[10px] tracking-wider uppercase shrink-0"
              >
                {year}
              </span>
              <span
                style={{ backgroundColor: moodTone.dot }}
                className="h-1 w-1 rounded-full shrink-0"
              />
              <span
                style={{ color: moodTone.text }}
                className="text-[10px] sm:text-[11px] font-medium truncate"
              >
                {moodMeta.shortLabel}
              </span>
            </div>
            <h3
              className={[
                'font-editorial font-semibold leading-snug',
                isCompactNarrow
                  ? 'text-[13.5px] line-clamp-2'
                  : 'text-[15px] sm:text-[15px] truncate',
              ].join(' ')}
            >
              {promptTitle}
            </h3>
          </div>
        </div>

        <div
          className={
            isCompactNarrow
              ? 'flex items-center'
              : 'flex items-center max-w-[44%] shrink-0'
          }
        >
          <span
            style={{
              backgroundColor: moodTone.bg,
              color: moodTone.text,
              borderColor: moodTone.border,
            }}
            className={[
              'font-mono-meta inline-flex items-center max-w-full truncate px-2 py-0.5 text-[9px] sm:text-[10px] font-semibold tracking-wider uppercase border',
              theme.stampStyle === 'rubber'
                ? 'rotate-2 rounded-[3px] border-[1.5px]'
                : 'rounded-full',
            ].join(' ')}
          >
            {stampLabel}
          </span>
        </div>
      </div>

      {/* 主体内容区：完全随图文自然撑开 */}
      {!isFilled ? (
        <div className="flex flex-col items-center justify-center py-4 sm:py-6 text-center">
          <div
            style={{
              backgroundColor: theme.surfaceAltBg,
              color: theme.mutedText,
            }}
            className="mb-2 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105"
          >
            {schema.dataSourceMode === 'catalog' ? (
              <Search className="w-4 h-4" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
          </div>
          <p
            style={{ color: theme.pageText }}
            className="text-xs sm:text-sm font-medium opacity-80 px-1"
          >
            {schema.placeholderTitle}
          </p>
          {!isCompactNarrow && (
            <p style={{ color: theme.mutedText }} className="mt-1 text-[11px] px-2">
              {schema.dataSourceMode === 'catalog'
                ? '点击联网搜封面，或手动填写'
                : '点击写下故事，支持传图'}
            </p>
          )}
        </div>
      ) : isQuote && !hasMedia ? (
        <div className="py-1.5 sm:py-2.5">
          {(() => {
            const cleanQuote = card.title
              .trim()
              .replace(/^[「『“"']+/, '')
              .replace(/[」』”"']+$/, '')
              .trim();
            return (
              <p
                className={[
                  'font-editorial font-bold leading-snug tracking-tight break-words -indent-[0.42em] pl-[0.42em]',
                  spotlight
                    ? 'text-3xl sm:text-4xl'
                    : isCompactNarrow
                      ? 'text-base'
                      : 'text-xl sm:text-2xl',
                ].join(' ')}
              >
                <span style={{ color: moodTone.dot }} className="font-normal opacity-80">
                  「
                </span>
                <span>{cleanQuote || card.title}</span>
                <span style={{ color: moodTone.dot }} className="font-normal opacity-80">
                  」
                </span>
              </p>
            );
          })()}
          {card.subtitle && (
            <p
              style={{ color: theme.mutedText }}
              className="mt-2 text-xs sm:text-sm font-medium"
            >
              —— {card.subtitle}
            </p>
          )}
          {card.comment && (
            <p
              style={{
                color: theme.mutedText,
                borderColor: theme.borderColor,
              }}
              className="mt-2.5 border-t pt-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line break-words"
            >
              {card.comment}
            </p>
          )}
        </div>
      ) : (
        /* 宽卡有图时自动切换为「左图右文」杂志横向排版，其余按真实原图比例自然排布 */
        <div
          className={[
            'flex gap-2.5 sm:gap-4',
            isWide && hasMedia ? 'flex-row items-start' : 'flex-col',
          ].join(' ')}
        >
          {hasMedia && (
            <div
              style={{
                backgroundColor: theme.surfaceAltBg,
                borderColor: theme.borderColor,
              }}
              className={[
                'relative overflow-hidden border shrink-0',
                theme.id === 'polaroid-scrapbook' ? 'rounded-[4px]' : 'rounded-xl',
                isWide
                  ? 'w-[108px] sm:w-44 md:w-48'
                  : 'w-full',
              ].join(' ')}
            >
              {privacyFilter === 'silhouette' ? (
                <div
                  style={{
                    background: `linear-gradient(145deg, ${moodTone.bg}, ${theme.surfaceAltBg})`,
                    color: moodTone.text,
                  }}
                  className="flex aspect-square w-full flex-col items-center justify-center gap-1.5 p-3"
                >
                  <div
                    style={{ backgroundColor: moodTone.border }}
                    className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full opacity-80"
                  >
                    <UserRound className="h-7 w-7 sm:h-8 sm:w-8" />
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/10 px-2 py-0.5 text-[10px] font-medium">
                    <EyeOff className="h-3 w-3" /> 匿名剪影
                  </span>
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={displayImageSrc}
                  alt={card.title}
                  loading={exportMode ? 'eager' : 'lazy'}
                  decoding={exportMode ? 'sync' : 'async'}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (!displayImageSrc || img.dataset.fallbackFor === displayImageSrc) return;
                    const direct = extractDirectImageUrl(displayImageSrc);
                    if (!direct) return;
                    img.dataset.fallbackFor = displayImageSrc;
                    img.src = direct;
                  }}
                  style={{
                    objectPosition: card.image?.objectPosition || 'center',
                    filter: privacyFilter === 'blur' ? 'blur(14px) scale(1.08)' : undefined,
                  }}
                  className={[
                    // 关键：尊重图片真实原始比例，仅对超长/超扁极端图片做温和极值限高
                    'w-full h-auto block object-cover transition-transform duration-300 group-hover:scale-[1.02]',
                    spotlight
                      ? 'max-h-[520px] min-h-[140px]'
                      : isWide
                        ? 'max-h-[240px] sm:max-h-[280px] min-h-[96px]'
                        : isCompactNarrow
                          ? 'max-h-[250px] min-h-[76px]'
                          : 'max-h-[420px] min-h-[100px]',
                  ].join(' ')}
                />
              )}

              {privacyFilter !== 'none' && privacyFilter !== 'silhouette' && (
                <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[10px] text-white backdrop-blur-sm">
                  <EyeOff className="h-2.5 w-2.5" />
                  {privacyFilter === 'blur' ? '模糊' : '马赛克'}
                </span>
              )}

              {card.catalogMeta?.provider && !exportMode && !isCompactNarrow && (
                <span className="font-mono-meta absolute bottom-1.5 left-1.5 rounded-md bg-black/55 px-1.5 py-0.5 text-[9px] text-white/90 backdrop-blur-sm">
                  {PROVIDER_LABELS[card.catalogMeta.provider] ?? card.catalogMeta.provider}
                </span>
              )}
            </div>
          )}

          {/* 文字区：取消 line-clamp 截断，让写多少字自然撑开多高 */}
          <div className="flex flex-1 flex-col min-w-0">
            <h4
              className={[
                'font-editorial font-bold leading-snug break-words',
                spotlight
                  ? 'text-2xl sm:text-3xl'
                  : isCompactNarrow
                    ? 'text-[15px]'
                    : hasMedia
                      ? 'text-[17px] sm:text-lg'
                      : 'text-[19px] sm:text-xl',
              ].join(' ')}
            >
              {card.title}
            </h4>

            {card.subtitle && (
              <p
                style={{ color: theme.mutedText }}
                className="mt-1 text-[12.5px] sm:text-[13px] font-medium break-words"
              >
                {card.subtitle}
              </p>
            )}

            {typeof card.rating === 'number' && card.rating > 0 && (
              <div className="mt-1.5 flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className="h-3 w-3 sm:h-3.5 sm:w-3.5"
                    style={{
                      color: star <= card.rating! ? moodTone.dot : theme.borderColor,
                      fill: star <= card.rating! ? moodTone.dot : 'transparent',
                    }}
                  />
                ))}
              </div>
            )}

            {card.comment && (
              <p
                style={{ color: theme.pageText }}
                className={[
                  'mt-2 opacity-85 leading-relaxed whitespace-pre-line break-words',
                  spotlight
                    ? 'text-sm sm:text-base'
                    : isCompactNarrow
                      ? 'text-[12.5px]'
                      : 'text-[13.5px] sm:text-[13px]',
                ].join(' ')}
              >
                {card.comment}
              </p>
            )}

            {card.tags && card.tags.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1">
                {card.tags.slice(0, isCompactNarrow ? 3 : 5).map((tag) => (
                  <span
                    key={tag}
                    style={{
                      backgroundColor: theme.surfaceAltBg,
                      color: theme.mutedText,
                    }}
                    className="rounded-md px-1.5 py-0.5 text-[10px] font-medium"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 底部编辑交互条（导出海报时完全隐藏；紧贴内容底部，绝不留白） */}
      {!exportMode && (
        <div
          style={{ borderColor: theme.borderColor }}
          className={[
            'mt-2.5 pt-2 border-t flex items-center justify-between gap-1 transition-opacity',
            confirmDelete
              ? 'opacity-100'
              : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100',
          ].join(' ')}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              {...dragHandleProps}
              aria-label="拖拽排序"
              title="按住拖拽调整顺序"
              style={{ color: theme.mutedText }}
              className="hidden sm:inline-flex touch-none h-7 w-7 items-center justify-center rounded-lg hover:bg-black/5 cursor-grab active:cursor-grabbing"
            >
              <GripVertical className="h-3.5 w-3.5" />
            </button>

            {onMoveStep && (
              <div className="flex sm:hidden items-center gap-0.5">
                <button
                  type="button"
                  disabled={index <= 0}
                  onClick={() => onMoveStep('up')}
                  aria-label="上移卡片"
                  style={{ color: theme.mutedText }}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg disabled:opacity-30 active:bg-black/10"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={index >= totalCount - 1}
                  onClick={() => onMoveStep('down')}
                  aria-label="下移卡片"
                  style={{ color: theme.mutedText }}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg disabled:opacity-30 active:bg-black/10"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
              </div>
            )}

            {onCycleSize && (
              <button
                type="button"
                onClick={onCycleSize}
                title="切换标准 / 跨两列宽卡"
                aria-label="切换卡片宽度"
                style={{ color: theme.mutedText }}
                className="inline-flex h-8 sm:h-7 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-xs sm:text-[11px] hover:bg-black/5 active:bg-black/10"
              >
                <Maximize2 className="h-3.5 w-3.5 sm:h-3 sm:w-3 shrink-0" />
                {!isCompactNarrow && (
                  <span>{card.size === 'wide' ? '宽卡' : '标准'}</span>
                )}
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {onDelete && (
              <button
                type="button"
                onClick={() => {
                  if (confirmDelete) {
                    setConfirmDelete(false);
                    onDelete();
                  } else {
                    setConfirmDelete(true);
                  }
                }}
                aria-label={confirmDelete ? '再次点击确认删除卡片' : '删除卡片'}
                title={confirmDelete ? '再点一次确认删除' : '删除卡片（需点两次确认）'}
                className={[
                  'inline-flex h-8 sm:h-7 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg text-xs sm:text-[11px] font-medium transition-colors active:scale-95',
                  confirmDelete
                    ? 'bg-red-600 px-2.5 sm:px-2 text-white font-semibold shadow-xs'
                    : 'px-2 sm:px-1.5 text-red-600/80 hover:bg-red-500/10 hover:text-red-600',
                ].join(' ')}
              >
                <Trash2 className="h-3.5 w-3.5 sm:h-3 sm:w-3 shrink-0" />
                {confirmDelete && <span>{isCompactNarrow ? '确认删' : '确认删除'}</span>}
              </button>
            )}

            <button
              type="button"
              onClick={onEdit}
              style={{ color: theme.accentColor }}
              className="inline-flex h-8 sm:h-7 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg px-2.5 sm:px-2 text-xs sm:text-[11px] font-semibold hover:bg-black/5 active:bg-black/10"
            >
              <Pencil className="h-3.5 w-3.5 sm:h-3 sm:w-3 shrink-0" />
              <span>{isFilled ? '编辑' : '填写'}</span>
            </button>
          </div>
        </div>
      )}
    </article>
  );
});
