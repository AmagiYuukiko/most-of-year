import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { Board, Card, question } from '@/lib/annual';
import { quoted } from '@/lib/flow';
import { seal } from '@/lib/memory';
import { Dialog, Mark } from './ui';
import { Photo } from './Photo';

export function Reader({
  board,
  entries,
  close,
  print,
}: {
  board: Board;
  entries: Card[];
  close: () => void;
  print: (id: string) => void;
}) {
  const [index, go] = useState(0);
  const touch = useRef<[number, number]>([0, 0]);
  const current = entries[index];
  function flip(delta: number) {
    go((i) => Math.max(0, Math.min(entries.length - 1, i + delta)));
  }
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft') flip(-1);
      if (e.key === 'ArrowRight') flip(1);
    }
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [entries.length]);
  return (
    <Dialog kind="reader" close={close} title={board.boardTitle}>
      <div
        className="readSpread"
        key={current.id}
        onTouchStart={(e) => {
          touch.current = [e.touches[0].clientX, e.touches[0].clientY];
        }}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - touch.current[0],
            dy = e.changedTouches[0].clientY - touch.current[1];
          if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.4) flip(dx < 0 ? 1 : -1);
        }}
      >
        {current.image && (
          <div className="readPhoto">
            <Photo image={current.image} />
          </div>
        )}
        <div className={'readStory ' + current.mood} aria-live="polite">
          <div className="eyebrow">
            <i />
            {board.year}　/　{board.authorName || '个人特刊'}
          </div>
          <div className="readQuestion">
            {question(current)} {seal(current) !== '无' && <em className="stamp">{seal(current)}</em>}
          </div>
          {current.title && (
            <h1>{current.entityType === 'quote' ? quoted(current.title) : current.title}</h1>
          )}
          {current.subtitle && <p>{current.subtitle}</p>}
          {current.rating && <div className="stars">{'★'.repeat(current.rating)}</div>}
          {current.comment && <blockquote>{current.comment}</blockquote>}
          {!!current.tags?.length && (
            <div className="tags">{current.tags.map((t) => '#' + t).join('　')}</div>
          )}
        </div>
      </div>
      <div className="readFoot">
        <Mark />
        <div>
          <button aria-label="上一篇" disabled={index === 0} onClick={() => flip(-1)}>
            <ChevronLeft />
          </button>
          {index + 1} / {entries.length}
          <button aria-label="下一篇" disabled={index === entries.length - 1} onClick={() => flip(1)}>
            <ChevronRight />
          </button>
        </div>
        <button onClick={() => print(current.id)}>
          <Download size={17} />
          单卡海报
        </button>
      </div>
    </Dialog>
  );
}
