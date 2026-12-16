'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  CardSize,
  CatalogSearchItem,
  CatalogSearchResponse,
  MoodCategory,
  PrivacyFilter,
  SuperlativeCard,
} from '@/types/superlative';
import {
  ENTITY_SCHEMAS,
  MOOD_CONFIGS,
  formatCardPrompt,
  inferMoodForModifier,
} from '@/lib/rules/catalog-rules';
import type { ThemeVisualSpec } from '@/lib/themes';
import {
  PRIVACY_FILTER_OPTIONS,
  compressUploadedImage,
} from '@/lib/storage/image-utils';
import { extractDirectImageUrl } from '@/lib/catalog/proxy-security';
import {
  mergeClientCatalogItems,
  searchItunesDirectInBrowser,
  supportsBrowserItunesFallback,
} from '@/lib/catalog/client-itunes';
import { useBackdropClose } from '@/lib/ui/use-backdrop-close';
import { EntityIcon } from './EntityIcon';

function handleProxyImageError(
  event: React.SyntheticEvent<HTMLImageElement>,
  originalSrc?: string,
) {
  const img = event.currentTarget;
  if (!originalSrc || img.dataset.fallbackFor === originalSrc) return;
  const direct = extractDirectImageUrl(originalSrc);
  if (!direct) return;
  img.dataset.fallbackFor = originalSrc;
  img.referrerPolicy = 'no-referrer';
  img.src = direct;
}

interface CardEditorModalProps {
  card: SuperlativeCard | null;
  /** 是否处于“新增待确认”草稿模式（如随机灵感/新增之最）：未点「保存添加」前不写入看板 */
  isDraft?: boolean;
  year: number;
  theme: ThemeVisualSpec;
  localImages: Record<string, string>;
  onClose: () => void;
  onConfirmAdd?: () => void;
  onUpdate: (id: string, patch: Partial<SuperlativeCard>) => void;
  onDelete: (id: string) => void;
  onAttachLocalImage: (cardId: string, dataUrl: string) => Promise<boolean>;
  onRemoveImage: (cardId: string) => void;
}

const MOOD_LIST: MoodCategory[] = [
  'beloved',
  'discovery',
  'spicy',
  'bittersweet',
  'lifestyle',
];

const PROVIDER_BADGE: Record<string, string> = {
  bangumi: 'Bangumi',
  itunes: 'iTunes',
  deezer: 'Deezer',
  imdb: 'IMDb',
  tvmaze: 'TVMaze',
  steam: 'Steam',
  openlibrary: 'OpenLibrary',
  tmdb: 'TMDB',
};

export function CardEditorModal({
  card,
  isDraft = false,
  year,
  theme,
  localImages,
  onClose,
  onConfirmAdd,
  onUpdate,
  onDelete,
  onAttachLocalImage,
  onRemoveImage,
}: CardEditorModalProps) {
  const backdropClose = useBackdropClose(onClose);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CatalogSearchItem[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchWarning, setSearchWarning] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [mediaTab, setMediaTab] = useState<'search' | 'upload'>('search');
  const [showRuleTuning, setShowRuleTuning] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const reqCounterRef = useRef(0);

  const cardId = card?.id ?? null;
  const cardEntityType = card?.entityType ?? null;
  const schema = cardEntityType ? ENTITY_SCHEMAS[cardEntityType] : null;
  const isCatalogEntity = schema?.dataSourceMode === 'catalog';

  // 切换卡片或关闭时重置局部状态并中止旧请求
  useEffect(() => {
    abortRef.current?.abort();
    reqCounterRef.current += 1;
    setSearchQuery('');
    setSearchResults([]);
    setSearchLoading(false);
    setSearchWarning(null);
    setHasSearched(false);
    setShowRuleTuning(false);
    setTagInput('');
    setConfirmDelete(false);
    setMediaTab(isCatalogEntity ? 'search' : 'upload');
  }, [cardId, isCatalogEntity]);

  // Esc 关闭 + 锁定底层滚动防止 iOS 穿透
  useEffect(() => {
    if (!cardId) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      abortRef.current?.abort();
    };
  }, [cardId, onClose]);

  const runSearch = useCallback(
    async (rawQuery: string) => {
      if (!cardEntityType || !isCatalogEntity) return;
      const q = rawQuery.trim();
      if (!q) {
        abortRef.current?.abort();
        reqCounterRef.current += 1;
        setSearchResults([]);
        setSearchLoading(false);
        setHasSearched(false);
        setSearchWarning(null);
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const reqId = ++reqCounterRef.current;

      setSearchLoading(true);
      setSearchWarning(null);
      try {
        let serverItems: CatalogSearchItem[] = [];
        let serverWarning: string | undefined;
        let serverFailed = false;

        try {
          const res = await fetch(
            `/api/catalog/search?type=${encodeURIComponent(cardEntityType)}&q=${encodeURIComponent(q)}`,
            { signal: controller.signal },
          );
          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }
          const data = (await res.json()) as CatalogSearchResponse;
          serverItems = data.items ?? [];
          serverWarning = data.warning;
        } catch (err) {
          if ((err as Error).name === 'AbortError' || reqId !== reqCounterRef.current) {
            return;
          }
          serverFailed = true;
        }

        if (reqId !== reqCounterRef.current) return;

        let finalItems = serverItems;
        let finalWarning = serverWarning;

        // 歌曲 / 歌手 / 播客：若云端节点遇 Apple iTunes 429 限流或结果偏少，自动由用户浏览器直连 iTunes 补齐
        const needsBrowserItunes =
          supportsBrowserItunesFallback(cardEntityType) &&
          (serverFailed ||
            Boolean(serverWarning && /itunes|429/i.test(serverWarning)) ||
            serverItems.length < 4);

        if (needsBrowserItunes) {
          try {
            const browserItems = await searchItunesDirectInBrowser(
              cardEntityType,
              q,
              controller.signal,
            );
            if (reqId !== reqCounterRef.current) return;
            if (browserItems.length > 0) {
              finalItems =
                cardEntityType === 'artist'
                  ? mergeClientCatalogItems(serverItems, browserItems)
                  : mergeClientCatalogItems(browserItems, serverItems);
              // 浏览器直连成功后，清理掉服务端 iTunes 429 的误导提示
              const cleanedWarnings = (serverWarning ?? '')
                .split('；')
                .map((s) => s.trim())
                .filter((s) => s && !/itunes/i.test(s) && !s.includes('没有找到相关结果'));
              finalWarning = cleanedWarnings.length > 0 ? cleanedWarnings.join('；') : undefined;
              serverFailed = false;
            }
          } catch (browserErr) {
            if (
              (browserErr as Error).name === 'AbortError' ||
              reqId !== reqCounterRef.current
            ) {
              return;
            }
          }
        }

        if (reqId !== reqCounterRef.current) return;

        if (serverFailed && finalItems.length === 0) {
          setSearchWarning('网络波动或媒体库暂时繁忙，可直接手动填写或上传图片');
          setSearchResults([]);
        } else {
          setSearchResults(finalItems);
          setSearchWarning(finalWarning ?? null);
        }
        setHasSearched(true);
      } finally {
        if (reqId === reqCounterRef.current) {
          setSearchLoading(false);
        }
      }
    },
    [cardEntityType, isCatalogEntity],
  );

  // 输入防抖自动搜索；仅依赖 searchQuery 与 runSearch（不再受标题/颁奖词打字影响！）
  useEffect(() => {
    if (!isCatalogEntity) return;
    if (!searchQuery.trim()) {
      abortRef.current?.abort();
      reqCounterRef.current += 1;
      setSearchResults([]);
      setSearchLoading(false);
      setHasSearched(false);
      setSearchWarning(null);
      return;
    }
    const timer = setTimeout(() => {
      void runSearch(searchQuery);
    }, 420);
    return () => clearTimeout(timer);
  }, [isCatalogEntity, runSearch, searchQuery]);

  if (!card || !schema) return null;

  const moodTone = theme.moodColors[card.mood] ?? theme.moodColors.beloved;
  const promptTitle = formatCardPrompt(card, year);

  const previewImgSrc =
    card.image?.source === 'upload' && card.image.localBlobId
      ? localImages[card.image.localBlobId]
      : card.image?.url;

  const handleSelectCatalogItem = (item: CatalogSearchItem) => {
    const subtitleParts = [item.subtitle, item.year].filter(Boolean);
    onUpdate(card.id, {
      title: item.title,
      subtitle: subtitleParts.join(' · ') || undefined,
      image: item.imageUrl
        ? {
            source: 'catalog',
            url: item.imageUrl,
            privacyFilter: 'none',
          }
        : card.image,
      catalogMeta: {
        provider: item.provider,
        externalId: item.id,
        externalUrl: item.externalUrl,
      },
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const compressed = await compressUploadedImage(file, 1200, 0.85);
      await onAttachLocalImage(card.id, compressed);
    } catch {
      alert('图片处理失败，请换一张 JPG/PNG/WebP 图片重试');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddTag = () => {
    const clean = tagInput.trim().replace(/^#/, '');
    if (!clean) return;
    const current = card.tags ?? [];
    if (!current.includes(clean)) {
      onUpdate(card.id, { tags: [...current, clean].slice(0, 5) });
    }
    setTagInput('');
  };

  const handleRemoveTag = (tag: string) => {
    onUpdate(card.id, {
      tags: (card.tags ?? []).filter((t) => t !== tag),
    });
  };

  const inputStyle = {
    backgroundColor: theme.surfaceAltBg,
    color: theme.pageText,
    borderColor: theme.borderColor,
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-black/45 backdrop-blur-[2px]"
      {...backdropClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={promptTitle}
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: theme.surfaceBg,
          color: theme.pageText,
          borderColor: theme.borderColor,
        }}
        className="flex h-[92dvh] sm:h-full w-full sm:max-w-lg flex-col rounded-t-3xl sm:rounded-none sm:border-l shadow-2xl overflow-hidden"
      >
        <div className="flex sm:hidden justify-center pt-2.5 pb-1">
          <div
            style={{ backgroundColor: theme.borderColor }}
            className="h-1.5 w-11 rounded-full"
          />
        </div>

        {/* 抽屉顶部栏 */}
        <div
          style={{ borderColor: theme.borderColor }}
          className="flex items-center justify-between gap-3 border-b px-5 py-3.5"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              style={{
                backgroundColor: moodTone.bg,
                color: moodTone.text,
                borderColor: moodTone.border,
              }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
            >
              <EntityIcon name={schema.iconName} className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="font-editorial text-base font-bold truncate">{promptTitle}</p>
              <p style={{ color: theme.mutedText }} className="text-[11px] truncate">
                {isCatalogEntity
                  ? '联网免 Key 搜图 · 也可手动填图'
                  : '主观自由创作 · 支持本地配图'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭编辑器"
            style={{ color: theme.mutedText }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-black/5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 抽屉可滚动主体（overscroll-contain 避免手机穿透滚动） */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 space-y-5">
          {/* 区块 1：联网搜图 / 本地传图切换 */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wide uppercase opacity-75">
                {isCatalogEntity ? '封面与媒体库检索' : '配图与视觉呈现（选填）'}
              </span>
              {isCatalogEntity && (
                <div
                  style={{
                    backgroundColor: theme.surfaceAltBg,
                    borderColor: theme.borderColor,
                  }}
                  className="inline-flex rounded-full border p-0.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => setMediaTab('search')}
                    style={
                      mediaTab === 'search'
                        ? {
                            backgroundColor: theme.surfaceBg,
                            color: theme.accentColor,
                          }
                        : { color: theme.mutedText }
                    }
                    className="rounded-full px-3 py-1 font-medium transition-colors"
                  >
                    联网搜库
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaTab('upload')}
                    style={
                      mediaTab === 'upload'
                        ? {
                            backgroundColor: theme.surfaceBg,
                            color: theme.accentColor,
                          }
                        : { color: theme.mutedText }
                    }
                    className="rounded-full px-3 py-1 font-medium transition-colors"
                  >
                    本地传图
                  </button>
                </div>
              )}
            </div>

            {isCatalogEntity && mediaTab === 'search' && (
              <div className="space-y-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void runSearch(searchQuery);
                  }}
                  className="flex gap-2"
                >
                  <div className="relative flex-1">
                    <Search
                      style={{ color: theme.mutedText }}
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setHasSearched(false);
                      }}
                      placeholder={schema.searchPlaceholder || '输入关键词搜索…'}
                      style={inputStyle}
                      className="w-full rounded-xl border py-2.5 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-[#C65336]/30"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={searchLoading || !searchQuery.trim()}
                    style={{
                      backgroundColor: theme.accentColor,
                      color: theme.isDark ? '#131116' : '#FFFDF8',
                    }}
                    className="inline-flex shrink-0 items-center justify-center rounded-xl px-4 text-sm font-medium disabled:opacity-45"
                  >
                    {searchLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      '搜索'
                    )}
                  </button>
                </form>

                {searchLoading && (
                  <div className="grid grid-cols-2 gap-2.5">
                    {[1, 2, 3, 4].map((n) => (
                      <div
                        key={n}
                        style={{ backgroundColor: theme.surfaceAltBg }}
                        className="h-20 animate-pulse rounded-xl"
                      />
                    ))}
                  </div>
                )}

                {!searchLoading && searchResults.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {searchResults.slice(0, 8).map((item) => {
                      const isSelected =
                        card.catalogMeta?.externalId === item.id &&
                        card.catalogMeta?.provider === item.provider;
                      return (
                        <button
                          key={`${item.provider}-${item.id}`}
                          type="button"
                          onClick={() => handleSelectCatalogItem(item)}
                          style={{
                            backgroundColor: isSelected
                              ? theme.accentSoft
                              : theme.surfaceAltBg,
                            borderColor: isSelected
                              ? theme.accentColor
                              : theme.borderColor,
                          }}
                          className="flex items-center gap-2.5 rounded-xl border p-2 text-left transition-all hover:opacity-95 active:scale-[0.99]"
                        >
                          <div
                            style={{ backgroundColor: theme.surfaceBg }}
                            className="h-14 w-11 shrink-0 overflow-hidden rounded-lg border border-black/5"
                          >
                            {item.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.imageUrl}
                                alt={item.title}
                                referrerPolicy="no-referrer"
                                onError={(e) => handleProxyImageError(e, item.imageUrl)}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center opacity-40">
                                <EntityIcon name={schema.iconName} className="h-4 w-4" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold leading-snug line-clamp-2">
                              {item.title}
                            </p>
                            <p
                              style={{ color: theme.mutedText }}
                              className="mt-0.5 text-[11px] truncate"
                            >
                              {[item.subtitle, item.year].filter(Boolean).join(' · ') ||
                                item.badge ||
                                '点击选用'}
                            </p>
                            <span
                              style={{ color: theme.mutedText }}
                              className="font-mono-meta mt-0.5 inline-block text-[9px] uppercase opacity-75"
                            >
                              {PROVIDER_BADGE[item.provider] ?? item.provider}
                            </span>
                          </div>
                          {isSelected && (
                            <Check
                              style={{ color: theme.accentColor }}
                              className="h-4 w-4 shrink-0"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {!searchLoading && hasSearched && searchResults.length === 0 && (
                  <div
                    style={{
                      backgroundColor: theme.surfaceAltBg,
                      color: theme.mutedText,
                    }}
                    className="rounded-xl p-3 text-xs leading-relaxed"
                  >
                    {searchWarning || '没有搜到完全匹配的条目，你可以换个关键词，或在下方直接手动填写并切换到「本地传图」。'}
                  </div>
                )}
              </div>
            )}

            {(mediaTab === 'upload' ||
              !isCatalogEntity ||
              previewImgSrc ||
              card.image?.privacyFilter === 'silhouette') && (
              <div
                style={{
                  backgroundColor: theme.surfaceAltBg,
                  borderColor: theme.borderColor,
                }}
                className="rounded-2xl border p-3.5 space-y-3"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {previewImgSrc ? (
                  <div className="flex items-center gap-3.5">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-black/10">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={previewImgSrc}
                        alt="当前图片预览"
                        referrerPolicy="no-referrer"
                        onError={(e) => handleProxyImageError(e, previewImgSrc)}
                        style={{
                          filter:
                            card.image?.privacyFilter === 'blur'
                              ? 'blur(6px)'
                              : undefined,
                        }}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex-1 space-y-2">
                      <p className="text-xs font-medium">
                        {card.image?.source === 'catalog'
                          ? '已关联媒体库封面'
                          : '已上传本地照片（仅保存在本机浏览器）'}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploading}
                          style={{
                            backgroundColor: theme.surfaceBg,
                            borderColor: theme.borderColor,
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium hover:opacity-85"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          更换本地图
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveImage(card.id)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          移除图片
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    style={{
                      borderColor: theme.borderColor,
                      color: theme.mutedText,
                    }}
                    className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed py-5 text-center transition-colors hover:bg-black/[0.02]"
                  >
                    {uploading ? (
                      <Loader2 className="h-6 w-6 animate-spin" />
                    ) : (
                      <ImagePlus className="h-6 w-6 opacity-75" />
                    )}
                    <span className="text-xs font-medium" style={{ color: theme.pageText }}>
                      {uploading ? '正在压缩保存…' : '点击从相册或电脑导入图片'}
                    </span>
                    <span className="text-[11px] opacity-75">
                      纯本地存储，不上传服务器 · 也可不传图直接文字展示
                    </span>
                  </button>
                )}

                {(schema.supportsPrivacyFilter || card.image?.source === 'upload') && (
                  <div className="pt-1 space-y-1.5">
                    <span
                      style={{ color: theme.mutedText }}
                      className="block text-[11px] font-medium"
                    >
                      晒图隐私滤镜（填“最讨厌的人”或保护朋友头像时超好用）
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {PRIVACY_FILTER_OPTIONS.map((opt) => {
                        const active = (card.image?.privacyFilter ?? 'none') === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              const nextFilter: PrivacyFilter = opt.id;
                              if (nextFilter === 'silhouette' && !card.image) {
                                onUpdate(card.id, {
                                  image: { source: 'upload', privacyFilter: 'silhouette' },
                                });
                              } else if (card.image) {
                                onUpdate(card.id, {
                                  image: { ...card.image, privacyFilter: nextFilter },
                                });
                              }
                            }}
                            style={{
                              backgroundColor: active
                                ? theme.accentSoft
                                : theme.surfaceBg,
                              borderColor: active
                                ? theme.accentColor
                                : theme.borderColor,
                              color: active ? theme.accentColor : theme.pageText,
                            }}
                            className="rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors"
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 区块 2：核心内容填写 */}
          <section className="space-y-3.5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                你的选择 / 标题 <span style={{ color: theme.accentColor }}>*</span>
              </label>
              <input
                type="text"
                value={card.title}
                onChange={(e) => onUpdate(card.id, { title: e.target.value })}
                placeholder={schema.placeholderTitle}
                style={inputStyle}
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm font-medium outline-none focus:ring-2 focus:ring-[#C65336]/30"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold opacity-80">
                补充信息（作者 / 歌手 / 地点 / 日期，选填）
              </label>
              <input
                type="text"
                value={card.subtitle ?? ''}
                onChange={(e) =>
                  onUpdate(card.id, { subtitle: e.target.value || undefined })
                }
                placeholder={schema.placeholderSubtitle}
                style={inputStyle}
                className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-[#C65336]/30"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold opacity-80">
                一句话颁奖词 / 真实锐评（选填）
              </label>
              <textarea
                rows={3}
                value={card.comment ?? ''}
                onChange={(e) =>
                  onUpdate(card.id, { comment: e.target.value || undefined })
                }
                placeholder={schema.placeholderComment}
                style={inputStyle}
                className="w-full resize-none rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed outline-none focus:ring-2 focus:ring-[#C65336]/30"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold opacity-80">
                  个人评分 / 情绪指数（选填）
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => {
                    const active = (card.rating ?? 0) >= n;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() =>
                          onUpdate(card.id, {
                            rating: card.rating === n ? undefined : n,
                          })
                        }
                        aria-label={`${n} 星`}
                        className="p-1 transition-transform active:scale-90"
                      >
                        <Star
                          className="h-5 w-5"
                          style={{
                            color: active ? moodTone.dot : theme.borderColor,
                            fill: active ? moodTone.dot : 'transparent',
                          }}
                        />
                      </button>
                    );
                  })}
                  {card.rating && (
                    <span style={{ color: theme.mutedText }} className="ml-1 text-xs">
                      {card.rating}/5
                    </span>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold opacity-80">
                  卡片宽度
                </label>
                <div className="flex gap-1.5">
                  {(
                    [
                      ['md', '标准单列'],
                      ['wide', '跨两列宽卡'],
                    ] as Array<[CardSize, string]>
                  ).map(([sz, label]) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => onUpdate(card.id, { size: sz })}
                      style={{
                        backgroundColor:
                          (card.size === 'wide' ? 'wide' : 'md') === sz
                            ? theme.accentSoft
                            : theme.surfaceAltBg,
                        borderColor:
                          (card.size === 'wide' ? 'wide' : 'md') === sz
                            ? theme.accentColor
                            : theme.borderColor,
                        color:
                          (card.size === 'wide' ? 'wide' : 'md') === sz
                            ? theme.accentColor
                            : theme.pageText,
                      }}
                      className="flex-1 rounded-lg border py-1.5 text-xs font-medium"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold opacity-80">
                自定义标签（最多 5 个，按回车添加）
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  placeholder="例如：真香、年度MVP、避雷"
                  style={inputStyle}
                  className="flex-1 rounded-xl border px-3 py-2 text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  style={{
                    backgroundColor: theme.surfaceAltBg,
                    borderColor: theme.borderColor,
                  }}
                  className="rounded-xl border px-3 text-xs font-medium hover:opacity-80"
                >
                  添加
                </button>
              </div>
              {card.tags && card.tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {card.tags.map((tag) => (
                    <span
                      key={tag}
                      style={{
                        backgroundColor: moodTone.bg,
                        color: moodTone.text,
                      }}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        aria-label={`移除标签 ${tag}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* 区块 3：高级规则自定义（折叠） */}
          <section
            style={{ borderColor: theme.borderColor }}
            className="rounded-2xl border overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setShowRuleTuning((v) => !v)}
              style={{ backgroundColor: theme.surfaceAltBg }}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold"
            >
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" style={{ color: theme.accentColor }} />
                调整题目规则、情绪色彩与印章
              </span>
              {showRuleTuning ? (
                <ChevronUp className="h-4 w-4 opacity-60" />
              ) : (
                <ChevronDown className="h-4 w-4 opacity-60" />
              )}
            </button>

            {showRuleTuning && (
              <div className="p-4 space-y-3.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium opacity-75">
                      评价词（最 XX）
                    </label>
                    <input
                      type="text"
                      value={card.modifier}
                      onChange={(e) => {
                        const val = e.target.value;
                        onUpdate(card.id, {
                          modifier: val,
                          customPromptTitle: undefined,
                          mood: inferMoodForModifier(val),
                        });
                      }}
                      style={inputStyle}
                      className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium opacity-75">
                      印章文字
                    </label>
                    <input
                      type="text"
                      value={card.stampText ?? ''}
                      onChange={(e) =>
                        onUpdate(card.id, { stampText: e.target.value || undefined })
                      }
                      placeholder={MOOD_CONFIGS[card.mood].defaultStamp}
                      style={inputStyle}
                      className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium opacity-75">
                    自定义完整题面（留空则自动拼接）
                  </label>
                  <input
                    type="text"
                    value={card.customPromptTitle ?? ''}
                    onChange={(e) =>
                      onUpdate(card.id, {
                        customPromptTitle: e.target.value || undefined,
                      })
                    }
                    placeholder={formatCardPrompt({
                      ...card,
                      customPromptTitle: undefined,
                    })}
                    style={inputStyle}
                    className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-medium opacity-75">
                    情绪象限色系
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {MOOD_LIST.map((m) => {
                      const active = card.mood === m;
                      const tone = theme.moodColors[m];
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => onUpdate(card.id, { mood: m })}
                          style={{
                            backgroundColor: active ? tone.bg : theme.surfaceAltBg,
                            color: active ? tone.text : theme.mutedText,
                            borderColor: active ? tone.border : theme.borderColor,
                          }}
                          className="rounded-full border px-2.5 py-1 text-xs font-medium"
                        >
                          {MOOD_CONFIGS[m].label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* 底部操作栏 */}
        <div
          style={{
            borderColor: theme.borderColor,
            backgroundColor: theme.surfaceBg,
          }}
          className="flex items-center justify-between gap-3 border-t px-5 py-3.5 pb-safe"
        >
          {isDraft ? (
            <button
              type="button"
              onClick={onClose}
              style={{ color: theme.mutedText }}
              className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-medium hover:bg-black/5"
            >
              放弃添加
            </button>
          ) : confirmDelete ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onDelete(card.id)}
                className="rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold text-white"
              >
                确认删除
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                style={{ color: theme.mutedText }}
                className="px-2 py-2 text-xs"
              >
                取消
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              删除卡片
            </button>
          )}

          <div className="flex items-center gap-3">
            <span
              style={{ color: theme.mutedText }}
              className="hidden sm:inline text-[11px]"
            >
              {isDraft
                ? '尚未加入看板 · 确认后再保存添加'
                : '不用一次填完 · 改动自动保存本机'}
            </span>
            <button
              type="button"
              onClick={isDraft ? onConfirmAdd : onClose}
              style={{
                backgroundColor: theme.accentColor,
                color: theme.isDark ? '#131116' : '#FFFDF8',
              }}
              className="inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-sm font-semibold shadow-sm active:scale-95"
            >
              {isDraft ? (
                <>
                  <Plus className="h-4 w-4" />
                  保存添加
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  完成保存
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
