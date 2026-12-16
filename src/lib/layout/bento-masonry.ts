export interface MasonryInputItem {
  id: string;
  span: 1 | 2;
  height: number;
}

export interface MasonryPositionedItem {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  col: number;
  span: 1 | 2;
}

export interface MasonryLayoutResult {
  items: Record<string, MasonryPositionedItem>;
  orderedIds: string[];
  totalHeight: number;
  colWidth: number;
  columnHeights: number[];
}

export interface MasonryOptions {
  containerWidth: number;
  cols: number;
  gap: number;
  /** 若开启，自动按高度重排单列卡以尽量让各列底部齐平（适合海报导出） */
  balanceBottom?: boolean;
}

export function getResponsiveColumns(
  containerWidth: number,
  mobileCols: 1 | 2,
): number {
  if (containerWidth < 640) return mobileCols;
  if (containerWidth < 1024) return 2;
  if (containerWidth < 1280) return 3;
  return 4;
}

/**
 * 计算支持「不等高瀑布流 + 跨两列宽卡」的 Bento Masonry 精确坐标。
 *
 * 特点：
 * 1. 每张卡只占自身内容高度，绝不强行拉齐同排邻居；
 * 2. 单列卡优先落入当前最矮的列（同高优先靠左），保证自然从左到右阅读顺序；
 * 3. 跨两列宽卡自动寻找连续两列中 max(h[c], h[c+1]) 最低且空隙最小的槽位；
 * 4. balanceBottom 模式会将较长的卡片优先安放、短卡填缝，让导出海报底部更加整齐。
 */
export function computeBentoMasonryLayout(
  input: readonly MasonryInputItem[],
  options: MasonryOptions,
): MasonryLayoutResult {
  const cols = Math.max(1, Math.floor(options.cols));
  const gap = Math.max(0, options.gap);
  const containerWidth = Math.max(120, options.containerWidth);
  const colWidth = (containerWidth - gap * (cols - 1)) / cols;

  if (input.length === 0) {
    return {
      items: {},
      orderedIds: [],
      totalHeight: 0,
      colWidth,
      columnHeights: Array.from({ length: cols }, () => 0),
    };
  }

  // 若开启底部平衡模式，仅在多列时对顺序做贪心高度平衡（宽卡作为节奏锚点保留相对位置，段内单列卡按高到矮降序填缝）
  let sequence: MasonryInputItem[];
  if (options.balanceBottom && cols >= 2) {
    sequence = buildBalancedSequence(input, cols);
  } else {
    sequence = [...input];
  }

  const colHeights = Array.from({ length: cols }, () => 0);
  const items: Record<string, MasonryPositionedItem> = {};
  const orderedIds: string[] = [];

  for (const item of sequence) {
    const effectiveSpan: 1 | 2 = item.span === 2 && cols >= 2 ? 2 : 1;
    const h = Math.max(40, Math.round(item.height));

    if (effectiveSpan === 1) {
      let bestCol = 0;
      let minH = colHeights[0]!;
      for (let c = 1; c < cols; c++) {
        if (colHeights[c]! < minH - 1) {
          minH = colHeights[c]!;
          bestCol = c;
        }
      }

      const y = minH === 0 ? 0 : minH + gap;
      const x = bestCol * (colWidth + gap);
      items[item.id] = {
        id: item.id,
        x,
        y,
        width: colWidth,
        height: h,
        col: bestCol,
        span: 1,
      };
      colHeights[bestCol] = y + h;
      orderedIds.push(item.id);
    } else {
      // 跨 2 列：找连续两列中起始高度最低、其次两列高度差最小的区间
      let bestCol = 0;
      let bestTop = Math.max(colHeights[0]!, colHeights[1]!);
      let bestDiff = Math.abs(colHeights[0]! - colHeights[1]!);

      for (let c = 1; c <= cols - 2; c++) {
        const top = Math.max(colHeights[c]!, colHeights[c + 1]!);
        const diff = Math.abs(colHeights[c]! - colHeights[c + 1]!);
        if (top < bestTop - 1 || (Math.abs(top - bestTop) <= 1 && diff < bestDiff)) {
          bestTop = top;
          bestDiff = diff;
          bestCol = c;
        }
      }

      const y = bestTop === 0 ? 0 : bestTop + gap;
      const x = bestCol * (colWidth + gap);
      const w = colWidth * 2 + gap;
      items[item.id] = {
        id: item.id,
        x,
        y,
        width: w,
        height: h,
        col: bestCol,
        span: 2,
      };
      const newBottom = y + h;
      colHeights[bestCol] = newBottom;
      colHeights[bestCol + 1] = newBottom;
      orderedIds.push(item.id);
    }
  }

  const totalHeight = Math.max(0, ...colHeights);

  return {
    items,
    orderedIds,
    totalHeight,
    colWidth,
    columnHeights: colHeights,
  };
}

/**
 * 底部平衡排序：
 * - 把第一张卡固定在开头（保持主视觉开篇感），其余单列卡按高度降序优先排布（Longest Processing Time First），
 *   短卡自然落在末尾补齐高度差；跨列宽卡尽量均匀插入，避免全堆在底部或顶部。
 */
function buildBalancedSequence(
  input: readonly MasonryInputItem[],
  cols: number,
): MasonryInputItem[] {
  if (input.length <= cols) return [...input];

  const first = input[0]!;
  const rest = input.slice(1);
  const wides = rest.filter((i) => i.span === 2);
  const singles = rest
    .filter((i) => i.span === 1)
    .sort((a, b) => b.height - a.height);

  if (wides.length === 0) {
    return [first, ...singles];
  }

  const result: MasonryInputItem[] = [first];
  const step = Math.max(2, Math.floor(singles.length / (wides.length + 1)));
  let sIdx = 0;
  let wIdx = 0;

  while (sIdx < singles.length || wIdx < wides.length) {
    for (let k = 0; k < step && sIdx < singles.length; k++) {
      result.push(singles[sIdx++]!);
    }
    if (wIdx < wides.length) {
      result.push(wides[wIdx++]!);
    }
  }

  return result;
}
