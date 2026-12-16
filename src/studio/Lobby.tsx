import { useState } from 'react';
import { ArrowRight, ArrowUpRight, Layers3, Eye, Copy, Check, Plus } from 'lucide-react';
import { categories, decks, Deck, Board, question, makeBoard, card } from '@/lib/annual';
import { showDemo, useStudio, save } from '@/lib/studio';
import { Dialog, Year } from './ui';
export function Lobby({ choose, resume }: { choose: (d: Deck) => void; resume?: () => void }) {
  const year = useStudio((s) => s.board?.year || 2026);
  const [filter, filterBy] = useState(0);
  return (
    <main className="wrap">
      <section className="hero">
        <div className="heroText">
          <div className="eyebrow">
            <i /> YEAR IN REVIEW <span>✦</span> {year}
          </div>
          <h1>
            我的年度
            <span>
              之最
              <svg viewBox="0 0 200 24" aria-hidden>
                <path
                  fill="currentColor"
                  d="M2 16Q65 -2 187 4L199 8 183 9Q96 8 12 20L1 19Z M43 22Q130 7 183 12L188 15Q114 14 53 24Z"
                />
              </svg>
            </span>
          </h1>
          <p>把这一年的热爱、惊喜与吐槽，做成你的专属海报。</p>
          <div className="actions">
            <button
              className="cta"
              onClick={
                resume ||
                (() =>
                  document.getElementById('pick-deck')?.scrollIntoView({
                    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                      ? 'instant'
                      : 'smooth',
                  }))
              }
            >
              {resume ? '继续创作' : '开始创作'}
              <ArrowRight size={21} />
            </button>
            <button className="outline" onClick={showDemo}>
              <Eye size={19} />
              查看示例
            </button>
          </div>
        </div>
        <div className="heroArt">
          {year !== 2026 && <strong>{year}</strong>}
          <img fetchPriority="high" src="/art/cover.webp" alt="富士山照片、黑胶唱片和胶片相机" />
        </div>
      </section>
      <div id="pick-deck" className="collection">
        <h2>
          <Layers3 size={25} strokeWidth={2.4} />
          精选榜单
        </h2>
        <div className="tabs">
          {categories.map((t, i) => (
            <button key={t} aria-pressed={i === filter} onClick={() => filterBy(i)}>
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className="decks">
        {decks
          .filter((d) => !filter || d.group === filter)
          .map((d) => (
            <button
              key={d.id}
              className="deck"
              style={{ backgroundColor: d.color }}
              onClick={() => choose(d)}
            >
              <div className="deckTop">
                NO. 0{d.order}
                {d.order === 1 && <b>推荐</b>}
              </div>
              <h3>{d.name}</h3>
              <p>{d.desc}</p>
              <div className="deckBottom">
                <Copy size={14} />
                {d.rules.length} 项
              </div>
              <img alt="" src={'/art/deck' + d.order + '.webp'} />
              <span className="go">
                <ArrowUpRight size={18} />
              </span>
            </button>
          ))}
      </div>
    </main>
  );
}
export function Setup({ board, deck, close }: { board: Board; deck: Deck; close: () => void }) {
  const years = useStudio((s) => s.years);
  const [year, setYear] = useState(board.year);
  const [author, rename] = useState(board.authorName || '');
  const demo = useStudio((s) => s.demo);
  const degraded = useStudio((s) => s.degraded);
  const current = demo ? board : years[year];
  const [confirm, setConfirm] = useState(false);
  const [excluded, exclude] = useState<number[]>([]);
  const selected = deck.rules.filter((_, i) => !excluded.includes(i));
  function apply(append: boolean) {
    if (!append && current && !confirm) {
      setConfirm(true);
      return;
    }
    const next = makeBoard(year, deck, author.trim());
    next.cards = selected.map(card);
    next.winter = current?.winter ?? board.winter;
    next.theme = current?.theme || board.theme;
    save(
      append && current
        ? { ...current, authorName: author.trim(), cards: [...current.cards, ...next.cards] }
        : next,
      current ? (append ? '榜单已追加' : '已替换榜单') : '',
      undefined,
      true,
    );
    close();
  }
  return (
    <Dialog title={deck.name} close={close}>
      <div className="fields">
        <div className="paperSample" style={{ background: deck.color }}>
          <img src={'/art/deck' + deck.order + '.webp'} alt="" />
          <b>{deck.rules.length} 个年度之最</b>
          <p>{deck.desc}</p>
        </div>
        <div className="pickCount">
          <b>
            挑选题目 · {selected.length}/{deck.rules.length}
          </b>
          <button onClick={() => exclude(excluded.length ? [] : deck.rules.map((_, i) => i))}>
            {excluded.length ? '全部选中' : '全部取消'}
          </button>
        </div>
        <div className="prompts">
          {deck.rules.map((r, i) => (
            <button
              key={i}
              aria-pressed={!excluded.includes(i)}
              onClick={() =>
                exclude(excluded.includes(i) ? excluded.filter((n) => n !== i) : [...excluded, i])
              }
            >
              <Check size={13} />
              {question(r)}
            </button>
          ))}
        </div>
        <div className="line">
          {!demo && (
            <div className="yearRow">
              年份
              <Year
                value={year}
                onChange={(y) => {
                  setYear(y);
                  rename(years[y]?.authorName || '');
                  setConfirm(false);
                }}
              />
            </div>
          )}
          <label className="grow">
            署名（选填）
            <input
              value={author}
              placeholder="怎么称呼你？"
              maxLength={28}
              onChange={(e) => rename(e.target.value)}
            />
          </label>
        </div>
        {confirm && (
          <p className="warn">
            将替换 {year} 年看板及其中的 {current?.cards.length} 个条目。确认继续吗？
          </p>
        )}
        <div className="actions">
          {current && (
            <button className="outline" disabled={!selected.length} onClick={() => apply(true)}>
              <Plus size={17} />
              追加到看板
            </button>
          )}
          <button className="cta grow" disabled={!selected.length} onClick={() => apply(false)}>
            {current ? (confirm ? '确认替换' : '替换当前看板') : '开始填写'}
            <ArrowRight size={18} />
          </button>
        </div>
        <small>
          <Check size={14} />{' '}
          {demo
            ? '示例仅供试用，退出后不会保存。'
            : degraded
              ? '本次仅临时保存，离开前请下载备份。'
              : '不用一次填完，保存后可在本机继续。'}
        </small>
      </div>
    </Dialog>
  );
}
