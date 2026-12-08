'use client';

import { useEffect, useState } from 'react';
import { Dices, Plus, Sparkles, X } from 'lucide-react';
import type { EntityType, MoodCategory } from '@/types/superlative';
import {
  ENTITY_SCHEMAS,
  MODIFIER_PRESETS,
  MOOD_CONFIGS,
  formatCardPrompt,
  getRandomSuperlativeIdea,
  inferMoodForModifier,
} from '@/lib/rules/catalog-rules';
import type { ThemeVisualSpec } from '@/lib/themes';
import { useBackdropClose } from '@/lib/ui/use-backdrop-close';
import { EntityIcon } from './EntityIcon';

interface RuleBuilderModalProps {
  open: boolean;
  year: number;
  existingModifiers: string[];
  theme: ThemeVisualSpec;
  onClose: () => void;
  onCreate: (params: {
    modifier: string;
    entityType: EntityType;
    mood: MoodCategory;
    customEntityLabel?: string;
  }) => void;
}

const MOOD_TABS: Array<{ id: MoodCategory | 'all'; label: string }> = [
  { id: 'all', label: '全部词库' },
  { id: 'beloved', label: '挚爱高光' },
  { id: 'discovery', label: '惊喜发现' },
  { id: 'spicy', label: '锐评吐槽' },
  { id: 'bittersweet', label: '情绪切片' },
  { id: 'lifestyle', label: '烟火生活' },
];

const ENTITY_ORDER: EntityType[] = [
  'anime',
  'movie_tv',
  'song',
  'artist',
  'book',
  'game',
  'podcast',
  'place',
  'food',
  'product',
  'person',
  'moment',
  'quote',
  'custom',
];

export function RuleBuilderModal({
  open,
  year,
  existingModifiers,
  theme,
  onClose,
  onCreate,
}: RuleBuilderModalProps) {
  const [moodTab, setMoodTab] = useState<MoodCategory | 'all'>('all');
  const [modifier, setModifier] = useState('过誉');
  const [entityType, setEntityType] = useState<EntityType>('movie_tv');
  const [customEntityLabel, setCustomEntityLabel] = useState('');
  const [ideaReason, setIdeaReason] = useState<string | null>(null);
  const backdropClose = useBackdropClose(onClose);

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

  const inferredMood = inferMoodForModifier(modifier);
  const moodTone = theme.moodColors[inferredMood];
  const schema = ENTITY_SCHEMAS[entityType];
  const filteredModifiers =
    moodTab === 'all'
      ? MODIFIER_PRESETS
      : MODIFIER_PRESETS.filter((p) => p.mood === moodTab);

  const previewTitle = formatCardPrompt(
    {
      modifier,
      entityType,
      customEntityLabel: entityType === 'custom' ? customEntityLabel : undefined,
    },
    year,
  );

  const handleSpinIdea = () => {
    const idea = getRandomSuperlativeIdea(existingModifiers);
    setModifier(idea.modifier);
    setEntityType(idea.entityType);
    setCustomEntityLabel('');
    setIdeaReason(idea.reason);
  };

  const handleSubmit = () => {
    const cleanMod = modifier.trim() || '喜欢';
    onCreate({
      modifier: cleanMod,
      entityType,
      mood: inferredMood,
      customEntityLabel:
        entityType === 'custom' ? customEntityLabel.trim() || '事物' : undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4 backdrop-blur-[2px]"
      {...backdropClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="自定义年度之最规则拼装器"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: theme.surfaceBg,
          color: theme.pageText,
          borderColor: theme.borderColor,
        }}
        className="flex max-h-[92dvh] w-full sm:max-w-2xl flex-col rounded-t-3xl sm:rounded-3xl border shadow-2xl overflow-hidden"
      >
        {/* 头部 */}
        <div
          style={{ borderColor: theme.borderColor }}
          className="flex items-center justify-between border-b px-5 py-4"
        >
          <div>
            <h2 className="font-editorial text-lg font-bold">拼装一张新的「年度之最」</h2>
            <p style={{ color: theme.mutedText }} className="text-xs mt-0.5">
              自由组合 评价词 × 对象类型，系统自动匹配联网搜图与印章风格
            </p>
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

        {/* 内容 */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 space-y-5">
          {/* 实时推导预览条 */}
          <div
            style={{
              backgroundColor: moodTone.bg,
              borderColor: moodTone.border,
              color: moodTone.text,
            }}
            className="rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider opacity-80">
                <Sparkles className="h-3.5 w-3.5" />
                <span>规则引擎实时推导 · {MOOD_CONFIGS[inferredMood].label}</span>
              </div>
              <p className="font-editorial mt-1 text-xl font-bold">{previewTitle}</p>
              <p className="mt-1 text-xs opacity-85">
                {schema.dataSourceMode === 'catalog'
                  ? `将自动启用免 Key「${schema.label}」联网封面检索（同时支持手动上传）`
                  : schema.dataSourceMode === 'hybrid'
                    ? `将启用图文混合模式，支持本地相册导入与标签记录`
                    : `将启用主观创作模式${schema.supportsPrivacyFilter ? '，自带隐私马赛克/匿名剪影保护' : '，纯排版大字报也出片'}`}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSpinIdea}
              style={{
                backgroundColor: theme.surfaceBg,
                color: theme.pageText,
                borderColor: moodTone.border,
              }}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-sm active:scale-95"
            >
              <Dices className="h-4 w-4" />
              随机给灵感
            </button>
          </div>

          {ideaReason && (
            <p style={{ color: theme.mutedText }} className="text-xs px-1 -mt-2">
              🎲 灵感提示：{ideaReason}
            </p>
          )}

          {/* Step 1: 选择或自填评价词 */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold">1. 选择或输入评价词（最 XX）</span>
              <input
                type="text"
                value={modifier}
                onChange={(e) => {
                  setModifier(e.target.value);
                  setIdeaReason(null);
                }}
                placeholder="自填如：离谱 / 上头 / 怀念"
                style={{
                  backgroundColor: theme.surfaceAltBg,
                  borderColor: theme.borderColor,
                }}
                className="w-40 sm:w-48 rounded-lg border px-2.5 py-1 text-xs outline-none"
              />
            </div>

            {/* 情绪象限过滤 Tab */}
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {MOOD_TABS.map((t) => {
                const active = moodTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setMoodTab(t.id)}
                    style={{
                      backgroundColor: active ? theme.accentColor : theme.surfaceAltBg,
                      color: active
                        ? theme.isDark
                          ? '#131116'
                          : '#FFFDF8'
                        : theme.mutedText,
                    }}
                    className="shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors"
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
              {filteredModifiers.map((preset) => {
                const active = modifier === preset.label;
                const pTone = theme.moodColors[preset.mood];
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setModifier(preset.label);
                      setIdeaReason(null);
                    }}
                    style={{
                      backgroundColor: active ? pTone.bg : theme.surfaceAltBg,
                      color: active ? pTone.text : theme.pageText,
                      borderColor: active ? pTone.border : theme.borderColor,
                    }}
                    className="rounded-full border px-3 py-1 text-xs font-medium transition-transform active:scale-95"
                  >
                    {preset.displayLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: 选择对象实体类型 */}
          <div className="space-y-2.5">
            <span className="block text-xs font-bold">2. 选择对象类型（的 YY）</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ENTITY_ORDER.map((type) => {
                const item = ENTITY_SCHEMAS[type];
                const active = entityType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setEntityType(type)}
                    style={{
                      backgroundColor: active ? theme.accentSoft : theme.surfaceAltBg,
                      borderColor: active ? theme.accentColor : theme.borderColor,
                      color: active ? theme.accentColor : theme.pageText,
                    }}
                    className="flex items-center gap-2 rounded-xl border p-2.5 text-left transition-all active:scale-[0.98]"
                  >
                    <EntityIcon name={item.iconName} className="h-4 w-4 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{item.label}</div>
                      <div
                        style={{ color: theme.mutedText }}
                        className="text-[10px] truncate"
                      >
                        {item.dataSourceMode === 'catalog'
                          ? '联网搜图'
                          : item.dataSourceMode === 'hybrid'
                            ? '图文混合'
                            : '主观创作'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {entityType === 'custom' && (
              <div className="pt-1">
                <input
                  type="text"
                  value={customEntityLabel}
                  onChange={(e) => setCustomEntityLabel(e.target.value)}
                  placeholder="输入自定义对象名称，如：一次决定 / 播客单集 / UP主 / 梦境"
                  style={{
                    backgroundColor: theme.surfaceAltBg,
                    borderColor: theme.borderColor,
                  }}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
            )}
          </div>
        </div>

        {/* 底部按钮 */}
        <div
          style={{ borderColor: theme.borderColor }}
          className="flex items-center justify-end gap-2.5 border-t px-5 py-3.5 pb-safe"
        >
          <button
            type="button"
            onClick={onClose}
            style={{ color: theme.mutedText }}
            className="rounded-full px-4 py-2 text-sm font-medium hover:bg-black/5"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            style={{
              backgroundColor: theme.accentColor,
              color: theme.isDark ? '#131116' : '#FFFDF8',
            }}
            className="inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-sm font-semibold shadow-sm active:scale-95"
          >
            <Plus className="h-4 w-4" />
            下一步：填写内容
          </button>
        </div>
      </div>
    </div>
  );
}
