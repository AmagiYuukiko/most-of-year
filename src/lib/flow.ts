// Keep DOM/keyboard order intact while placing each card in the shortest available run.
export function arrange(items: { height: number; span: number }[], columns: number, gap: number) {
  const bottom = Array<number>(columns).fill(0);
  const points = items.map((item) => {
    const span = Math.min(item.span, columns);
    let y = Infinity,
      x = 0;
    for (let i = 0; i <= columns - span; i++) {
      const top = Math.max(...bottom.slice(i, i + span));
      if (top < y) {
        x = i;
        y = top;
      }
    }
    bottom.fill(y + Math.ceil(item.height) + gap, x, x + span);
    return { x, y };
  });
  return { points, height: Math.max(0, ...bottom.map((h) => h - gap)) };
}
export function quoted(value: string) {
  return (
    '「' +
    value
      .trim()
      .replace(/^[「“"]+|[」”"]+$/g, '')
      .trim() +
    '」'
  );
}

// Try alternate column assignments for the last few items only. Retain the original
// order within every column, the first row and all measured heights, including spans.
export function balanceFlow(items: { height: number; span: number }[], columns: number, gap: number) {
  const plain = arrange(items, columns, gap);
  if (columns < 2 || items.length < 2) return plain;
  const start = Math.max(0, items.length - 10);
  const base = Array<number>(columns).fill(0);
  const span = (i: number) => Math.min(columns, items[i].span);
  const end = (i: number, y: number) => y + Math.ceil(items[i].height) + gap;
  for (let i = 0; i < start; i++) {
    const { x, y } = plain.points[i];
    base.fill(end(i, y), x, x + span(i));
  }
  type State = { bottom: number[]; tail: { x: number; y: number }[]; cost: number; backtrack: number };
  const score = (bottom: number[]) => Math.max(...bottom) * 1.5 - Math.min(...bottom) * 0.5;
  let beam: State[] = [{ bottom: base, tail: [], cost: 0, backtrack: 0 }];
  for (let i = start; i < items.length; i++) {
    const candidates = new Map<string, State>();
    for (const { bottom, tail, backtrack } of beam) {
      for (let x = 0; x <= columns - span(i); x++) {
        const y = Math.max(...bottom.slice(x, x + span(i)));
        if ((plain.points[i].y === 0 && x !== plain.points[i].x) || end(i, y) > plain.height + gap)
          continue;
        const next = bottom.slice();
        next.fill(end(i, y), x, x + span(i));
        const key = next.join(',');
        // Penalize visual jumps backwards. For identical column ends keep the
        // candidate that reads most naturally from top to bottom.
        const previous = tail.at(-1) ?? plain.points[start - 1];
        const reverse = backtrack + (previous ? Math.max(0, previous.y - y) : 0);
        const cost = score(next) + reverse * 0.72;
        if ((candidates.get(key)?.cost ?? Infinity) > cost)
          candidates.set(key, { bottom: next, tail: [...tail, { x, y }], cost, backtrack: reverse });
      }
    }
    beam = [...candidates.values()].sort((a, b) => a.cost - b.cost).slice(0, 48);
    if (!beam.length) return plain;
  }
  const best = beam[0];
  for (let i = start; i < items.length; i++) {
    const { x, y } = plain.points[i];
    base.fill(end(i, y), x, x + span(i));
  }
  const result =
    best.cost < score(base)
      ? {
          points: plain.points.slice(0, start).concat(best.tail),
          height: Math.max(...best.bottom) - gap,
        }
      : plain;
  // Only distribute a small amount of extra breathing room, never stretch a picture.
  if (items.every((item) => item.span === 1)) {
    for (let x = 0; x < columns; x++) {
      const ids = result.points.flatMap((point, i) => (point.x === x ? [i] : []));
      if (ids.length < 2) continue;
      const i = ids[ids.length - 1];
      const delta = Math.min(
        (result.height + gap - end(i, result.points[i].y)) / (ids.length - 1),
        gap * 0.55,
      );
      ids.forEach((id, j) => {
        result.points[id].y += Math.round(j * delta);
      });
    }
  }
  return result;
}
