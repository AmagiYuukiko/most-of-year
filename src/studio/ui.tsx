import { useEffect, useRef, type ReactNode } from 'react';
import { X, ChevronDown, CalendarDays } from 'lucide-react';
import { useStudio } from '@/lib/studio';
export function Mark() {
  return (
    <span className="brand">
      <svg viewBox="0 0 40 40" aria-hidden>
        <path
          stroke="currentColor"
          strokeWidth="6.4"
          d="M0 20H40M20 0V40M3 10L37 30M10 3L30 37M3 30L37 10M10 37L30 3"
        />
      </svg>
      MOST
    </span>
  );
}
export function Year({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const years = useStudio((s) => s.years);
  const list = [...new Set([value, ...Object.keys(years).map(Number), 2026, 2025])];
  return (
    <label className="year">
      <CalendarDays size={17} />
      {value}
      <ChevronDown size={15} />
      <select aria-label="选择年份" value={value} onChange={(e) => onChange(+e.target.value)}>
        {list.map((y) => (
          <option key={y} value={y}>
            {y}
            {years[y] ? ' · 已存档' : ''}
          </option>
        ))}
        <optgroup label="其他年份">
          {Array.from({ length: 111 }, (_, i) => 1990 + i)
            .filter((y) => !list.includes(y))
            .map((y) => (
              <option key={y}>{y}</option>
            ))}
        </optgroup>
      </select>
    </label>
  );
}
export function Dialog({
  title,
  children,
  close,
  kind = '',
  action,
  heading,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  kind?: string;
  action?: ReactNode;
  heading?: ReactNode;
}) {
  const modal = useRef<HTMLDialogElement>(null),
    start = useRef(false);
  useEffect(() => {
    const d = modal.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={modal}
      aria-label={title}
      className={kind}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onPointerDown={(e) => (start.current = e.target === e.currentTarget)}
      onClick={(e) => {
        if (start.current && e.currentTarget === e.target) close();
      }}
    >
      <section>
        <div className="dialogTop">
          <h2 aria-label={heading ? title : undefined}>{heading ?? title}</h2>
          {action}
          <button className="icon" aria-label="关闭" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
export function download(href: string, name: string) {
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
}
