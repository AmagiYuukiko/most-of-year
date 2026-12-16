import { Reader } from './Reader';
import { DeckRail } from './DeckRail';
import { Friends, SnowCap } from './Winter';
import { Flow } from './Flow';
import type { Deck } from '@/lib/annual';
import { useStudio } from '@/lib/studio';
import { useState, useLayoutEffect, useRef } from 'react';
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Pencil,
  Layers,
  BookOpen,
  Palette,
  Download,
  LayoutGrid,
  Check,
  Columns2,
  Rows2,
  ArrowUp,
  ArrowDown,
  GripVertical,
  Plus,
  Shuffle,
  Maximize2,
  Minimize2,
  Trash2,
} from 'lucide-react';
import { card, Card, Board, getRandomSuperlativeIdea, keys, moods, Mood, decks } from '@/lib/annual';
import { save, notify } from '@/lib/studio';
import { Editor } from './Editor';
import { Dialog } from './ui';
import { Content, filled } from './CardFace';
function Tile({
  c,
  edit,
  move,
  resize,
  last,
  winter,
  sorting,
}: {
  c: Card;
  edit: () => void;
  move: (step: number) => void;
  resize: () => void;
  last: boolean;
  winter?: boolean;
  sorting: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: c.id,
  });
  return (
    <article
      ref={setNodeRef}
      className={'slip ' + c.mood + ' ' + (c.size ?? 'md')}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 3 : undefined,
      }}
    >
      {winter && <SnowCap />}
      <button className="face" onClick={edit}>
        <Content c={c} suggest />
      </button>
      {sorting && (
        <div className="tools">
          <span>{moods[c.mood]}</span>
          <button aria-label="切换卡片大小" title="切换卡片大小" onClick={resize}>
            {c.size === 'wide' ? <Minimize2 /> : <Maximize2 />}
          </button>
          <button aria-label="上移" title="上移" disabled={!c.order} onClick={() => move(-1)}>
            <ArrowUp />
          </button>
          <button aria-label="下移" title="下移" disabled={last} onClick={() => move(1)}>
            <ArrowDown />
          </button>
          <button {...attributes} {...listeners} aria-label="拖动排序">
            <GripVertical />
          </button>
        </div>
      )}
    </article>
  );
}
export function Workspace({
  board: b,
  clear,
  choose,
  panel,
  print,
}: {
  board: Board;
  clear: () => void;
  choose: (d: Deck) => void;
  panel: (name: 'decks' | 'theme') => void;
  print: (id?: string) => void;
}) {
  const wall = useRef<HTMLDivElement>(null);
  const demo = useStudio((s) => s.demo);
  const [album, read] = useState(false);
  const [sorting, organize] = useState(false);
  const [reading, toggle] = useState(false);
  const degraded = useStudio((s) => s.degraded);
  const [filter, by] = useState<Mood | 'all'>('all'),
    [meta, update] = useState<Board>();
  const [draft, edit] = useState<{ draft: Card; reason?: string }>();
  const cards = b.cards;
  const previousCount = useRef(cards.length);
  useLayoutEffect(() => {
    // Appending a deck should reveal its questions even under a mood filter.
    if (cards.length > previousCount.current) by('all');
    previousCount.current = cards.length;
  }, [cards.length]);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const entries = cards.filter(filled);
  const count = entries.length;
  const nextEmpty =
    cards.find((c) => c.id !== draft?.draft.id && c.order > (draft?.draft.order ?? -1) && !filled(c)) ||
    cards.find((c) => c.id !== draft?.draft.id && !filled(c));
  const shown = cards.filter((c) => filter === 'all' || filter === c.mood);
  const change = (cards: Card[], msg = '') => save({ ...b, cards }, msg);
  function random() {
    edit(getRandomSuperlativeIdea([...cards.map((c) => c.modifier), draft?.draft.modifier || '']));
  }
  const fresh = !cards.some((c) => c.id === draft?.draft.id);
  const deck = decks.find((d) => d.id === b.deckId);
  return (
    <main className={'wrap work' + (b.winter ? ' winter' : '') + (sorting ? ' sorting' : '')}>
      <div className="mast">
        <button onClick={() => update(b)} className="meta" title="编辑刊头、署名和年度寄语">
          <div className="eyebrow">
            <i />
            {b.year}　/　{b.authorName || '个人特刊'}
          </div>
          <h1>
            {b.boardTitle} <Pencil size={21} />
          </h1>
          {b.bio && <p>{b.bio}</p>}
        </button>
        <div className="progress">
          {b.winter ? <Friends /> : deck && <img src={'/art/deck' + deck.order + '.webp'} alt="" />}
          <div>
            已填写 <b>{count}</b> / {cards.length}
            <div>
              <i style={{ width: (count / Math.max(cards.length, 1)) * 100 + '%' }} />
            </div>
          </div>
        </div>
      </div>
      <div className="workGrid">
        <div className="deskRail">
          <DeckRail board={b} choose={choose} />
        </div>
        <div className="workspace">
          <div className="utilities">
            <button className="hint" onClick={() => update(b)}>
              <Pencil size={15} />
              <span>
                点击刊头修改署名和寄语{!demo && !degraded && <em> · 自动保存，下次接着填</em>}
              </span>
            </button>
            <div className="actions">
              <button
                className="density"
                aria-label={reading ? '双列瀑布流' : '单列阅读'}
                title={reading ? '双列瀑布流' : '单列阅读'}
                onClick={() => toggle(!reading)}
              >
                {reading ? <Columns2 size={19} /> : <Rows2 size={19} />}
              </button>
              <button className="outline" onClick={random}>
                <Shuffle size={16} />
                随机灵感
              </button>
              <button
                className="outline sortButton"
                aria-pressed={sorting}
                onClick={() => organize(!sorting)}
              >
                {sorting ? <Check size={16} /> : <LayoutGrid size={16} />}
                {sorting ? '完成整理' : '整理'}
              </button>
              {count > 0 && (
                <button className="outline readButton" onClick={() => read(true)}>
                  <BookOpen size={17} />
                  翻阅年刊
                </button>
              )}
              <button className="cta addCard" onClick={() => edit({ draft: card() })}>
                <Plus size={17} />
                新增卡片
              </button>
            </div>
          </div>
          <div className="collection">
            <div className="tabs">
              {(['all', ...keys(moods)] as const).map((k) => (
                <button key={k} aria-pressed={filter === k} onClick={() => by(k)}>
                  {k === 'all' ? '全部' : moods[k]}{' '}
                  <small>{k === 'all' ? cards.length : cards.filter((c) => c.mood === k).length}</small>
                </button>
              ))}
            </div>
          </div>
          {sorting && <div className="sortingNote">拖动手柄调整顺序，或用箭头移动卡片</div>}
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={({ active, over }) => {
              if (over && active.id !== over.id)
                change(
                  arrayMove(
                    cards,
                    cards.findIndex((c) => c.id === active.id),
                    cards.findIndex((c) => c.id === over.id),
                  ),
                );
            }}
          >
            <SortableContext items={shown} strategy={rectSortingStrategy}>
              <Flow nodeRef={wall} className={reading ? 'wall reading' : 'wall'}>
                {shown.map((c) => (
                  <Tile
                    key={c.id}
                    c={c}
                    winter={b.winter}
                    sorting={sorting}
                    edit={() => edit({ draft: c })}
                    last={c.order === cards.length - 1}
                    move={(s) => change(arrayMove(cards, c.order, c.order + s))}
                    resize={() =>
                      change(
                        cards.map((x) =>
                          x === c ? { ...c, size: c.size === 'wide' ? 'md' : 'wide' } : x,
                        ),
                      )
                    }
                  />
                ))}
              </Flow>
            </SortableContext>
          </DndContext>
          {!shown.length && (
            <div className="empty">
              <p>还没有这一类卡片</p>
              <button
                className="outline"
                onClick={() =>
                  edit({ draft: { ...card(), mood: filter === 'all' ? 'bittersweet' : filter } })
                }
              >
                添加一张
              </button>
            </div>
          )}
          {count > 0 && (
            <button className="reset" onClick={clear}>
              <Trash2 size={14} />
              清空已填内容
            </button>
          )}
        </div>
      </div>
      <div className="dock" role="navigation" aria-label="看板工具">
        <button aria-label="换榜单" onClick={() => panel('decks')}>
          <Layers />
          榜单
        </button>
        <button aria-label="新增卡片" onClick={() => edit({ draft: card() })}>
          <Plus />
          新增
        </button>
        <button aria-label="翻阅年刊" disabled={!count} onClick={() => read(true)}>
          <BookOpen />
          翻阅
        </button>
        <button aria-label="切换主题" onClick={() => panel('theme')}>
          <Palette />
          主题
        </button>
        <button className="cta" aria-label="导出海报" onClick={() => print()}>
          <Download />
          导出海报
        </button>
      </div>
      {album && count > 0 && (
        <Reader
          board={b}
          entries={entries}
          close={() => read(false)}
          print={(id) => {
            read(false);
            print(id);
          }}
        />
      )}
      {meta && (
        <Dialog title="编辑刊头" close={() => update(undefined)}>
          <div className="fields">
            {(['boardTitle', 'authorName', 'bio'] as const).map((k, i) => (
              <label key={k}>
                {['看板标题', '作者署名', '年度寄语'][i]}
                <input
                  value={meta[k] || ''}
                  maxLength={[50, 28, 120][i]}
                  onChange={(e) => update({ ...meta, [k]: e.target.value })}
                />
              </label>
            ))}
            <button
              className="cta"
              disabled={!meta.boardTitle.trim()}
              onClick={() => {
                save(meta);
                update(undefined);
              }}
            >
              保存
            </button>
          </div>
        </Dialog>
      )}
      {draft && (
        <Editor
          key={draft.draft.id}
          initial={fresh ? { ...draft.draft, order: cards.length } : draft.draft}
          wall={wall}
          winter={b.winter}
          fresh={fresh}
          reason={draft.reason}
          again={random}
          close={() => edit(undefined)}
          remove={() => {
            change(
              cards.filter((c) => c.id !== draft.draft.id),
              '已删除卡片',
            );
            edit(undefined);
          }}
          cards={cards}
          nextEmpty={fresh ? undefined : nextEmpty}
          commit={(c, img, next) => {
            save(
              { ...b, cards: fresh ? [...cards, c] : cards.map((x) => (x.id === c.id ? c : x)) },
              '',
              img ? { [c.image!.localBlobId!]: img } : undefined,
            );
            if (fresh || (filter !== 'all' && filter !== c.mood)) by('all');
            if (next) {
              by('all');
              edit({ draft: next });
              return;
            }
            edit(undefined);
            notify(fresh ? '已添加到看板末尾' : '卡片已保存');
          }}
        />
      )}
    </main>
  );
}
