import { useLayoutEffect, useRef, type RefObject, type ReactNode } from 'react';
import { arrange, balanceFlow } from '@/lib/flow';
export function gridMetrics(root: HTMLDivElement, columns?: number) {
  const w = root.clientWidth;
  const count =
    columns ?? (w >= 845 ? 3 : w >= 320 && (!root.classList.contains('reading') || w >= 554) ? 2 : 1);
  const style = getComputedStyle(root),
    gap = parseFloat(style.columnGap);
  return { count, gap, vertical: parseFloat(style.rowGap), step: (w + gap) / count };
}
export function Flow({
  nodeRef,
  children,
  columns,
  balance = false,
  className,
}: {
  nodeRef?: RefObject<HTMLDivElement | null>;
  children: ReactNode;
  columns?: number;
  balance?: boolean;
  className: string;
}) {
  const inner = useRef<HTMLDivElement>(null);
  const ref = nodeRef ?? inner;
  useLayoutEffect(() => {
    const root = ref.current!;
    const articles = Array.from(root.children) as HTMLElement[];
    function layout() {
      const w = root.clientWidth;
      if (!w) return;
      const { count, gap, vertical, step } = gridMetrics(root, columns);
      const spans = articles.map((el) => (el.classList.contains('wide') ? Math.min(2, count) : 1));
      // Batch width writes before measuring, so newly decoded images need a single reflow.
      articles.forEach((el, i) => {
        el.style.width = step * spans[i] - gap + 'px';
      });
      const { height, points } = (balance ? balanceFlow : arrange)(
        articles.map((a, i) => ({ height: a.offsetHeight, span: spans[i] })),
        count,
        vertical,
      );
      articles.forEach((el, i) => {
        el.style.left = points[i].x * step + 'px';
        el.style.top = points[i].y + 'px';
      });
      root.style.height = height + 'px';
    }
    layout();
    let frame = 0;
    const watcher = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(layout);
    });
    watcher.observe(root);
    articles.forEach((el) => watcher.observe(el));
    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
    };
  }, [columns, children, balance, className, ref]);
  return (
    <div className={'flow ' + className} ref={ref}>
      {children}
    </div>
  );
}
