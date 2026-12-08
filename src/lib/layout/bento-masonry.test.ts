import { describe, expect, it } from 'bun:test';
import {
  computeBentoMasonryLayout,
  getResponsiveColumns,
  type MasonryInputItem,
} from './bento-masonry';

function boxesOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
): boolean {
  const eps = 0.01;
  return (
    a.x < b.x + b.width - eps &&
    a.x + a.width > b.x + eps &&
    a.y < b.y + b.height - eps &&
    a.y + a.height > b.y + eps
  );
}

describe('computeBentoMasonryLayout', () => {
  it('空列表返回零高度与空映射', () => {
    const res = computeBentoMasonryLayout([], {
      containerWidth: 1000,
      cols: 4,
      gap: 16,
    });
    expect(res.totalHeight).toBe(0);
    expect(res.orderedIds).toEqual([]);
    expect(res.columnHeights).toEqual([0, 0, 0, 0]);
  });

  it('每张单列卡保持自身高度且落入当前最矮列，无任何重叠', () => {
    const input: MasonryInputItem[] = [
      { id: 'a', span: 1, height: 180 },
      { id: 'b', span: 1, height: 420 }, // 带高海报的卡
      { id: 'c', span: 1, height: 160 },
      { id: 'd', span: 1, height: 200 },
      { id: 'e', span: 1, height: 190 }, // 应优先落入最矮列 c (col=2)
    ];

    const res = computeBentoMasonryLayout(input, {
      containerWidth: 1000,
      cols: 4,
      gap: 16,
    });

    // 短卡没有被拉高到 420
    expect(res.items.a.height).toBe(180);
    expect(res.items.b.height).toBe(420);
    expect(res.items.c.height).toBe(160);
    // e 落入 c 下方（第 2 列），而不是被 b 推到 436px
    expect(res.items.e.col).toBe(2);
    expect(res.items.e.y).toBe(160 + 16);

    const list = Object.values(res.items);
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        expect(boxesOverlap(list[i]!, list[j]!)).toBe(false);
      }
    }
  });

  it('跨两列宽卡精确占据 2*colWidth+gap 且与相邻高卡绝不重叠', () => {
    const input: MasonryInputItem[] = [
      { id: 'w1', span: 2, height: 220 },
      { id: 's1', span: 1, height: 460 },
      { id: 's2', span: 1, height: 180 },
      { id: 'w2', span: 2, height: 200 },
      { id: 's3', span: 1, height: 150 },
    ];

    const res = computeBentoMasonryLayout(input, {
      containerWidth: 1000,
      cols: 4,
      gap: 16,
    });

    const expectedColW = (1000 - 48) / 4;
    expect(res.items.w1.width).toBeCloseTo(expectedColW * 2 + 16, 4);
    expect(res.items.w2.span).toBe(2);
    // w2 应落在 col 0..1 (top=220)，而不是碰到 s1 (top=460)
    expect(res.items.w2.col).toBe(0);
    expect(res.items.w2.y).toBe(220 + 16);

    const list = Object.values(res.items);
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        expect(boxesOverlap(list[i]!, list[j]!)).toBe(false);
      }
    }
  });

  it('单列模式 (cols=1) 自动把宽卡降级为单列线性堆叠', () => {
    const input: MasonryInputItem[] = [
      { id: 'w1', span: 2, height: 200 },
      { id: 's1', span: 1, height: 150 },
    ];
    const res = computeBentoMasonryLayout(input, {
      containerWidth: 360,
      cols: 1,
      gap: 12,
    });
    expect(res.items.w1.span).toBe(1);
    expect(res.items.w1.width).toBe(360);
    expect(res.items.s1.y).toBe(212);
    expect(res.totalHeight).toBe(362);
  });

  it('balanceBottom 模式能显著减小参差不齐数据在多列底部的高度落差', () => {
    const input: MasonryInputItem[] = [
      { id: '1', span: 1, height: 160 },
      { id: '2', span: 1, height: 150 },
      { id: '3', span: 1, height: 140 },
      { id: '4', span: 1, height: 150 },
      { id: '5', span: 1, height: 480 },
    ];

    const strict = computeBentoMasonryLayout(input, {
      containerWidth: 760,
      cols: 2,
      gap: 16,
      balanceBottom: false,
    });
    const balanced = computeBentoMasonryLayout(input, {
      containerWidth: 760,
      cols: 2,
      gap: 16,
      balanceBottom: true,
    });

    const strictSpread =
      Math.max(...strict.columnHeights) - Math.min(...strict.columnHeights);
    const balancedSpread =
      Math.max(...balanced.columnHeights) - Math.min(...balanced.columnHeights);

    expect(balancedSpread).toBeLessThan(strictSpread);
  });

  it('getResponsiveColumns 按断点正确返回列数', () => {
    expect(getResponsiveColumns(390, 2)).toBe(2);
    expect(getResponsiveColumns(390, 1)).toBe(1);
    expect(getResponsiveColumns(768, 1)).toBe(2);
    expect(getResponsiveColumns(1100, 1)).toBe(3);
    expect(getResponsiveColumns(1400, 1)).toBe(4);
  });
});
