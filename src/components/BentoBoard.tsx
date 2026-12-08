'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Plus, Sparkles } from 'lucide-react';
import type { SuperlativeCard } from '@/types/superlative';
import type { ThemeVisualSpec } from '@/lib/themes';
import {
  computeBentoMasonryLayout,
  getResponsiveColumns,
  type MasonryInputItem,
} from '@/lib/layout/bento-masonry';
import { SuperlativeCardView } from './SuperlativeCardView';

const ADD_TILE_ID = '__bento_add_tile__';

interface BentoBoardProps {
  cards: SuperlativeCard[];
  year: number;
  theme: ThemeVisualSpec;
  localImages: Record<string, string>;
  mobileCols: 1 | 2;
  snowCap?: boolean;
  onEditCard: (id: string) => void;
  onDeleteCard: (id: string) => void;
  onCycleSize: (id: string) => void;
  onReorder: (activeId: string, overId: string) => void;
  onMoveStep: (id: string, dir: 'up' | 'down') => void;
  onOpenRuleBuilder: () => void;
}

function SortableMasonryItem({
  card,
  year,
  theme,
  localImages,
  compact,
  isSpanningTwoCols,
  snowCap,
  index,
  totalCount,
  pos,
  registerNode,
  onEdit,
  onDelete,
  onCycleSize,
  onMoveStep,
}: {
  card: SuperlativeCard;
  year: number;
  theme: ThemeVisualSpec;
  localImages: Record<string, string>;
  compact: boolean;
  isSpanningTwoCols: boolean;
  snowCap: boolean;
  index: number;
  totalCount: number;
  pos?: { x: number; y: number; width: number };
  registerNode: (id: string, el: HTMLDivElement | null) => void;
  onEdit: () => void;
  onDelete: () => void;
  onCycleSize: () => void;
  onMoveStep: (dir: 'up' | 'down') => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: card.id });

  const combinedRef = useCallback(
    (el: HTMLDivElement | null) => {
      setNodeRef(el);
      registerNode(card.id, el);
    },
    [card.id, registerNode, setNodeRef],
  );

  const style: React.CSSProperties = pos
    ? {
        position: 'absolute',
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        width: `${pos.width}px`,
        transform: CSS.Transform.toString(transform),
        transition: isDragging
          ? transition
          : 'left 220ms cubic-bezier(0.22, 1, 0.36, 1), top 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        zIndex: isDragging ? 40 : 1,
        opacity: isDragging ? 0.78 : 1,
      }
    : {
        position: 'relative',
        opacity: 0,
      };

  return (
    <div ref={combinedRef} style={style}>
      <SuperlativeCardView
        card={card}
        year={year}
        theme={theme}
        localImages={localImages}
        compact={compact}
        isSpanningTwoCols={isSpanningTwoCols}
        snowCap={snowCap}
        index={index}
        totalCount={totalCount}
        onEdit={onEdit}
        onDelete={onDelete}
        onCycleSize={onCycleSize}
        onMoveStep={onMoveStep}
        dragHandleProps={{ ...attributes, ...listeners }}
      />
    </div>
  );
}

export function BentoBoard({
  cards,
  year,
  theme,
  localImages,
  mobileCols,
  snowCap = false,
  onEditCard,
  onDeleteCard,
  onCycleSize,
  onReorder,
  onMoveStep,
  onOpenRuleBuilder,
}: BentoBoardProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemNodesRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const roRef = useRef<ResizeObserver | null>(null);
  const rafRef = useRef<number | null>(null);

  const [containerWidth, setContainerWidth] = useState(0);
  const [heights, setHeights] = useState<Record<string, number>>({});

  // 监测整个看板容器宽度变化（响应窗口缩放与手机横竖屏切换）
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const next = Math.floor(el.clientWidth);
      if (next > 0) {
        setContainerWidth((prev) => (prev === next ? prev : next));
      }
    };

    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // 共享 ResizeObserver 监测每张卡片真实渲染高度（图片加载完成 / 输入更多文字 / 切主题都会自动重排）
  useEffect(() => {
    const ro = new ResizeObserver((entries) => {
      const deltas: Record<string, number> = {};
      let changed = false;
      for (const entry of entries) {
        const el = entry.target as HTMLDivElement;
        const id = el.dataset.masonryId;
        if (!id) continue;
        const h = Math.ceil(el.offsetHeight);
        if (h > 0) {
          deltas[id] = h;
          changed = true;
        }
      }
      if (!changed) return;

      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        setHeights((prev) => {
          let dirty = false;
          const next = { ...prev };
          for (const [k, v] of Object.entries(deltas)) {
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
    for (const el of itemNodesRef.current.values()) {
      ro.observe(el);
    }

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      ro.disconnect();
      roRef.current = null;
    };
  }, []);

  const registerNode = useCallback((id: string, el: HTMLDivElement | null) => {
    const prev = itemNodesRef.current.get(id);
    if (prev && prev !== el) {
      roRef.current?.unobserve(prev);
      itemNodesRef.current.delete(id);
    }
    if (el) {
      el.dataset.masonryId = id;
      itemNodesRef.current.set(id, el);
      roRef.current?.observe(el);
      const h = Math.ceil(el.offsetHeight);
      if (h > 0) {
        setHeights((curr) =>
          Math.abs((curr[id] ?? 0) - h) >= 2 ? { ...curr, [id]: h } : curr,
        );
      }
    }
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      onReorder(String(active.id), String(over.id));
    }
  };

  const isMobileViewport = containerWidth > 0 && containerWidth < 640;
  const cols = containerWidth > 0 ? getResponsiveColumns(containerWidth, mobileCols) : mobileCols;
  // 圣诞初雪模式下为超出卡顶的厚积雪留出舒适纵向间距
  const gap = snowCap
    ? isMobileViewport && cols === 2
      ? 22
      : 28
    : isMobileViewport && cols === 2
      ? 12
      : 18;
  const isCompactMobileTwoCol = isMobileViewport && cols === 2;

  const masonryInputs = useMemo<MasonryInputItem[]>(() => {
    const list: MasonryInputItem[] = cards.map((card) => ({
      id: card.id,
      span: card.size === 'wide' && cols >= 2 ? 2 : 1,
      height: heights[card.id] ?? (card.title.trim() ? 220 : 170),
    }));
    list.push({
      id: ADD_TILE_ID,
      span: isCompactMobileTwoCol ? 2 : 1,
      height: heights[ADD_TILE_ID] ?? 148,
    });
    return list;
  }, [cards, cols, heights, isCompactMobileTwoCol]);

  const layout = useMemo(() => {
    if (containerWidth <= 0) return null;
    return computeBentoMasonryLayout(masonryInputs, {
      containerWidth,
      cols,
      gap,
      balanceBottom: false,
    });
  }, [cols, containerWidth, gap, masonryInputs]);

  if (cards.length === 0) {
    return (
      <div
        style={{
          backgroundColor: theme.surfaceBg,
          borderColor: theme.borderColor,
          color: theme.mutedText,
          borderRadius: theme.cardRadius,
        }}
        className="flex flex-col items-center justify-center border border-dashed py-16 px-6 text-center"
      >
        <Sparkles className="h-8 w-8 mb-3 opacity-60" style={{ color: theme.accentColor }} />
        <p className="font-editorial text-lg font-semibold" style={{ color: theme.pageText }}>
          这个分类下还没有卡片
        </p>
        <p className="mt-1 text-sm">试试切换回“全部”，或者自己拼装一张新的「年度之最」</p>
        <button
          type="button"
          onClick={onOpenRuleBuilder}
          style={{
            backgroundColor: theme.accentColor,
            color: theme.isDark ? '#131116' : '#FFFDF8',
          }}
          className="mt-5 inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-medium shadow-sm transition-transform active:scale-95"
        >
          <Plus className="h-4 w-4" />
          新增一项之最
        </button>
      </div>
    );
  }

  const addTilePos = layout?.items[ADD_TILE_ID];

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={cards.map((c) => c.id)} strategy={rectSortingStrategy}>
        <div
          ref={containerRef}
          style={{
            minHeight: layout ? `${Math.max(layout.totalHeight, 260)}px` : '480px',
          }}
          className={['relative w-full', snowCap ? 'mt-5 sm:mt-6' : ''].join(' ')}
        >
          {cards.map((card, index) => {
            const pos = layout?.items[card.id];
            return (
              <SortableMasonryItem
                key={card.id}
                card={card}
                year={year}
                theme={theme}
                localImages={localImages}
                compact={isCompactMobileTwoCol}
                isSpanningTwoCols={pos ? pos.span === 2 : card.size === 'wide' && cols >= 2}
                snowCap={snowCap}
                index={index}
                totalCount={cards.length}
                pos={pos}
                registerNode={registerNode}
                onEdit={() => onEditCard(card.id)}
                onDelete={() => onDeleteCard(card.id)}
                onCycleSize={() => onCycleSize(card.id)}
                onMoveStep={(dir) => onMoveStep(card.id, dir)}
              />
            );
          })}

          {/* 末尾「+ 新增一项之最」有机瀑布流卡片 */}
          <div
            ref={(el) => registerNode(ADD_TILE_ID, el)}
            style={
              addTilePos
                ? {
                    position: 'absolute',
                    left: `${addTilePos.x}px`,
                    top: `${addTilePos.y}px`,
                    width: `${addTilePos.width}px`,
                    transition:
                      'left 220ms cubic-bezier(0.22, 1, 0.36, 1), top 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }
                : { position: 'relative', opacity: 0 }
            }
          >
            <button
              type="button"
              onClick={onOpenRuleBuilder}
              style={{
                borderColor: theme.borderColor,
                color: theme.mutedText,
                borderRadius: theme.cardRadius,
              }}
              className="group flex w-full min-h-[144px] flex-col items-center justify-center gap-2 border border-dashed p-5 text-center transition-all hover:border-solid hover:bg-black/[0.02] active:scale-[0.99]"
            >
              <span
                style={{
                  backgroundColor: theme.accentSoft,
                  color: theme.accentColor,
                }}
                className="flex h-10 w-10 items-center justify-center rounded-2xl transition-transform group-hover:scale-110"
              >
                <Plus className="h-5 w-5" />
              </span>
              <span
                className="font-editorial text-sm font-semibold"
                style={{ color: theme.pageText }}
              >
                自定义新的「年度之最」
              </span>
              <span className="text-xs opacity-75">自由组合 评价词 × 对象类型</span>
            </button>
          </div>
        </div>
      </SortableContext>
    </DndContext>
  );
}
