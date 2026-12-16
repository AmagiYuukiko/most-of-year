import { useEffect, useLayoutEffect, useRef, type RefObject, useState } from 'react';
import { angles } from '@/lib/angles';
import { memory, seal, stamps } from '@/lib/memory';
import { Content, filled } from './CardFace';
import { gridMetrics } from './Flow';
import { SnowCap } from './Winter';
import {
  Eye,
  Pencil,
  RefreshCw,
  ChevronLeft,
  Stamp,
  Check,
  Search,
  Star,
  Trash2,
  Upload,
  Shuffle,
} from 'lucide-react';
import {
  Card,
  card,
  Entity,
  Mood,
  entities,
  keys,
  moods,
  filters,
  words,
  mode,
  question,
  inferMoodForModifier,
  uid,
} from '@/lib/annual';
import { Hit, apple, merge, music } from '@/lib/media';
import { Dialog } from './ui';
import { compressUploadedImage, Photo } from './Photo';
const hints: Partial<Record<Entity, string>> = {
  song: '搜歌名、歌手或专辑',
  artist: '搜歌手或乐队',
  game: '搜游戏名',
  book: '搜书名或作者',
  movie_tv: '搜电影或剧集',
  anime: '搜动漫作品',
  podcast: '搜播客节目',
};
function Finder({
  entity,
  select,
  disabled,
}: {
  entity: Entity;
  disabled: boolean;
  select: (hit: Hit) => void;
}) {
  const [notice, message] = useState('');
  const [term, set] = useState(''),
    [items, show] = useState<Hit[]>([]),
    [busy, wait] = useState(false);
  useEffect(() => {
    const q = term.trim();
    show([]);
    message('');
    wait(!!q);
    if (!q) return;
    const controller = new AbortController(),
      signal = controller.signal;
    const timer = setTimeout(async () => {
      const server = fetch('/api/catalog/search?type=' + entity + '&q=' + encodeURIComponent(q), {
        signal,
      })
        .then((r) => r.json())
        .then((d) => {
          if (!signal.aborted) message(d.warning || '');
          return d.items || [];
        })
        .catch(() => {
          if (!signal.aborted) message('无法连接媒体库，请重试或直接填写。');
          return [];
        });
      const direct = music(entity) ? apple(entity, q, signal).catch(() => []) : Promise.resolve([]);
      await Promise.all(
        [server, direct].map(async (job) => {
          const result = await job;
          if (!signal.aborted) show((items) => merge(items, result));
        }),
      );
      clearTimeout(timeout);
      if (!signal.aborted) wait(false);
    }, 300);
    const timeout = setTimeout(() => {
      controller.abort();
      message('搜索超时，请重试或直接填写。');
      wait(false);
    }, 10500);
    return () => {
      clearTimeout(timer);
      clearTimeout(timeout);
      controller.abort();
    };
  }, [entity, term]);
  return (
    <div className="finder">
      <label>
        <Search size={18} />
        <input
          type="search"
          aria-label={'搜索' + entities[entity]}
          placeholder={hints[entity] || '输入名称搜封面'}
          value={term}
          maxLength={80}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {term.trim() && (
        <div className="results">
          {items.map((h) => (
            <button
              key={h.provider + h.id}
              disabled={disabled}
              onClick={() => {
                select(h);
                set('');
              }}
            >
              {h.imageUrl ? (
                <Photo image={{ source: 'catalog', url: h.imageUrl }} thumbnail />
              ) : (
                <Search />
              )}
              <span>
                {h.title}
                <small>{[h.subtitle, h.year, h.provider].filter(Boolean).join(' · ')}</small>
              </span>
            </button>
          ))}
          {busy ? (
            <small>正在查找…</small>
          ) : (
            !items.length && <small>{notice || '没有找到结果，请直接在下方填写或上传图片。'}</small>
          )}
        </div>
      )}
    </div>
  );
}
type PreviewProps = { wall: RefObject<HTMLDivElement | null>; winter?: boolean };
function CardPreview({ wall, winter, card, temp }: PreviewProps & { card: Card; temp?: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const [size, set] = useState({ width: 0, zoom: 1, layout: 'flow wall' });
  useLayoutEffect(() => {
    const root = wall.current!,
      container = frame.current!;
    function measure() {
      const { step, gap, count } = gridMetrics(root);
      const width = step * (card.size === 'wide' ? Math.min(count, 2) : 1) - gap;
      if (width > 0)
        set({ width, layout: root.className, zoom: Math.min(1, (container.clientWidth - 40) / width) });
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    observer.observe(container);
    return () => observer.disconnect();
  }, [wall, card.size]);
  return (
    <div className={'proof' + (winter ? ' winter' : '')} ref={frame}>
      <div className={size.layout}>
        <article
          className={'slip ' + card.mood + ' ' + (card.size || 'md')}
          style={{ width: size.width, zoom: size.zoom }}
        >
          {winter && <SnowCap />}
          <div className="face">
            <Content c={card} temp={temp} />
          </div>
        </article>
      </div>
      <small>看板预览 · {Math.round(size.zoom * 100)}%</small>
    </div>
  );
}
type Props = PreviewProps & {
  initial: Card;
  fresh: boolean;
  reason?: string;
  again: () => void;
  close: () => void;
  remove: () => void;
  nextEmpty?: Card;
  cards: Card[];
  commit: (c: Card, img?: string, next?: Card) => void;
};
export function Editor({
  wall,
  winter,
  initial,
  fresh,
  reason,
  again,
  close,
  remove,
  commit,
  nextEmpty,
  cards,
}: Props) {
  const [c, set] = useState(initial),
    [tags, tag] = useState(c.tags?.join('，') || ''),
    [temp, picture] = useState<string>(),
    [pending, wait] = useState(false),
    [error, warn] = useState('');
  function change(p: Partial<Card>) {
    if (
      'modifier' in p ||
      'mood' in p ||
      'entityType' in p ||
      'customEntityLabel' in p ||
      'customPromptTitle' in p
    )
      turn(0);
    set((old) => ({ ...old, ...p }));
  }
  const entity = c.entityType;
  const available = mode(entity) === 'catalog';
  function pick(h: Hit) {
    picture(undefined);
    change({
      title: h.title,
      subtitle: [h.subtitle, h.year].filter(Boolean).join(' · '),
      image: h.imageUrl
        ? { source: 'catalog', url: h.imageUrl, privacyFilter: c.image?.privacyFilter }
        : undefined,
      catalogMeta: { provider: h.provider, externalId: h.id, externalUrl: h.externalUrl },
    });
  }
  const custom = entity === 'custom';
  const [angle, turn] = useState(0);
  const cue = memory(c);
  const contrast = angles(c);
  function switchAngle() {
    if (!contrast) return;
    const original = initial.entityType === c.entityType && question(initial) === contrast.label;
    change(
      original
        ? {
            modifier: initial.modifier,
            mood: initial.mood,
            customPromptTitle: initial.customPromptTitle,
          }
        : contrast.patch,
    );
  }
  const blocked =
    pending ||
    !c.modifier.trim() ||
    (custom && !c.customEntityLabel?.trim() && !c.customPromptTitle?.trim());
  const [preview, togglePreview] = useState(false);
  const value = {
    ...c,
    title: c.title.trim(),
    tags: Array.from(
      new Set(
        tags
          .split(/[，,、]/)
          .map((x) => x.trim())
          .filter(Boolean),
      ),
    ).slice(0, 5),
  };
  const companion =
    contrast &&
    cards.find(
      (item) => item.id !== c.id && item.entityType === entity && question(item) === contrast.label,
    );
  function submit(next?: Card) {
    commit(value, temp, next);
  }
  return (
    <Dialog
      title={fresh && !contrast ? '新增年度之最' : question(c)}
      heading={
        !preview && contrast ? (
          <span className="pairedTitle">
            最
            {contrast.pair.map((word, i) => (
              <span key={word}>
                {i === 1 && <i aria-hidden>/</i>}
                {word === contrast.word ? (
                  <strong>{word}</strong>
                ) : (
                  <button
                    type="button"
                    onClick={switchAngle}
                    aria-label={'切换为' + contrast.label}
                    title={'也可以写「' + contrast.label + '」'}
                  >
                    {word}
                  </button>
                )}
              </span>
            ))}
            {contrast.suffix}
          </span>
        ) : undefined
      }
      close={preview ? () => togglePreview(false) : close}
      kind="editor"
      action={
        <button
          className="proofButton"
          aria-pressed={preview}
          disabled={pending}
          onClick={() => togglePreview(!preview)}
        >
          {preview ? (
            <>
              <Pencil size={16} />
              继续编辑
            </>
          ) : (
            <>
              <Eye size={16} />
              预览
            </>
          )}
        </button>
      }
    >
      {preview && <CardPreview wall={wall} winter={winter} card={value} temp={temp} />}
      <div className="fields" hidden={preview}>
        {reason && (
          <div className="line idea">
            <p>{question(c) === question(initial) ? reason : '跟着自己的感受写就好。'}</p>
            <button onClick={again}>
              <Shuffle size={16} />
              换一条
            </button>
          </div>
        )}
        <details open={fresh || undefined} className="rules">
          <summary>{fresh && !contrast ? question(c) : '调整题目与情绪'}</summary>
          <div className="line">
            <label className="grow">
              评价词
              <input
                list="words"
                maxLength={25}
                placeholder="选择或输入"
                value={c.modifier}
                onChange={(e) =>
                  change({
                    modifier: e.target.value,
                    mood: inferMoodForModifier(e.target.value),
                    customPromptTitle: '',
                  })
                }
              />
              <datalist id="words">
                {words.map((w) => (
                  <option key={w.word} value={w.word}>
                    {moods[w.mood]}
                  </option>
                ))}
              </datalist>
            </label>
            <label className="grow">
              对象
              <select
                value={entity}
                onChange={(e) =>
                  change({
                    entityType: e.target.value as Entity,
                    customEntityLabel: '',
                    customPromptTitle: '',
                    catalogMeta: undefined,
                  })
                }
              >
                {keys(entities).map((k) => (
                  <option key={k} value={k}>
                    {entities[k]}
                  </option>
                ))}
              </select>
            </label>
            <label className="grow">
              情绪
              <select value={c.mood} onChange={(e) => change({ mood: e.target.value as Mood })}>
                {keys(moods).map((k) => (
                  <option key={k} value={k}>
                    {moods[k]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {custom && (
            <label>
              对象名称
              <input
                placeholder="例如：梦、博主、穿搭"
                value={c.customEntityLabel || ''}
                onChange={(e) => change({ customEntityLabel: e.target.value })}
              />
            </label>
          )}
          <label>
            自定义题目（选填）
            <input
              value={c.customPromptTitle || ''}
              maxLength={64}
              placeholder={question({ ...c, customPromptTitle: '' })}
              onChange={(e) => change({ customPromptTitle: e.target.value })}
            />
          </label>
        </details>
        <div className={'writingCue ' + c.mood}>
          <div>
            <span>
              ✳　回忆线索{' '}
              <small>
                {angle + 1} / {cue.questions.length}
              </small>
            </span>
            <div className="cueNav">
              <button
                aria-label="上一条线索"
                disabled={angle === 0}
                title="上一条线索"
                onClick={() => turn((n) => n - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              <button onClick={() => turn((n) => (n + 1) % cue.questions.length)}>
                <RefreshCw size={13} />
                换个问法
              </button>
            </div>
          </div>
          <p aria-live="polite">{cue.questions[angle]}</p>
        </div>
        {available && <Finder key={entity} entity={entity} select={pick} disabled={pending} />}
        <div className="answer">
          <div className="photoBox">
            {c.image && <Photo image={c.image} temp={temp} />}
            <label className="uploader">
              <Upload size={18} />
              {pending ? '处理中' : c.image ? '更换配图' : '上传配图'}
              <input
                type="file"
                accept="image/*"
                disabled={pending}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  wait(true);
                  warn('');
                  try {
                    const img = await compressUploadedImage(file);
                    picture(img);
                    const key = uid();
                    set((latest) => ({
                      ...latest,
                      image: {
                        source: 'upload',
                        localBlobId: key,
                        privacyFilter: latest.image?.privacyFilter || 'none',
                      },
                    }));
                  } catch {
                    warn('无法读取这张图片，请尝试 JPEG 或 PNG。');
                  } finally {
                    wait(false);
                  }
                }}
              />
            </label>
          </div>
          <div className="grow">
            <label>
              {available ? '名称 · 可手动填写' : '我的答案'}
              <input
                value={c.title}
                maxLength={120}
                aria-label="我的答案"
                placeholder={cue.title}
                onChange={(e) => change({ title: e.target.value, catalogMeta: undefined })}
              />
            </label>
            <label>
              补充信息
              <input
                value={c.subtitle || ''}
                maxLength={120}
                placeholder={cue.sub}
                onChange={(e) => change({ subtitle: e.target.value })}
              />
            </label>
          </div>
        </div>
        {c.image && (
          <div className="line filter">
            <select
              disabled={pending}
              aria-label="照片隐私"
              value={c.image.privacyFilter || 'none'}
              onChange={(e) =>
                change({
                  image: { ...c.image!, privacyFilter: e.target.value as keyof typeof filters },
                })
              }
            >
              {keys(filters).map((f) => (
                <option key={f} value={f}>
                  隐私 · {filters[f]}
                </option>
              ))}
            </select>
            <button
              disabled={pending}
              onClick={() => {
                picture(undefined);
                change({ image: undefined });
              }}
            >
              移除配图
            </button>
          </div>
        )}
        <label>
          这一年的故事
          <textarea
            maxLength={320}
            value={c.comment || ''}
            placeholder={c.mood === 'spicy' ? '写下你的真实感受…' : '把刚才想起的画面写下来…'}
            onChange={(e) => change({ comment: e.target.value })}
          />
        </label>
        <div className="line score">
          <label className="grow">
            标签
            <input
              placeholder="逗号分隔，最多 5 个"
              value={tags}
              onChange={(e) => tag(e.target.value)}
            />
          </label>
          <div>
            评分
            <div>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  aria-label={n + ' 星'}
                  key={n}
                  onClick={() => change({ rating: c.rating === n ? undefined : n })}
                >
                  <Star size={21} fill={(c.rating || 0) >= n ? 'currentColor' : 'none'} />
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="line markOptions">
          <label className="grow">
            <Stamp size={15} /> 情绪印章
            <select
              aria-label="情绪印章"
              value={c.stamp || ''}
              onChange={(e) => change({ stamp: (e.target.value || undefined) as Card['stamp'] })}
            >
              <option value="">自动 · {seal({ ...c, stamp: undefined })}</option>
              {stamps.map((x) => (
                <option key={x} value={x}>
                  {x === '无' ? '不盖章' : x}
                </option>
              ))}
            </select>
          </label>
          <label className="grow">
            卡片宽度
            <select
              aria-label="卡片宽度"
              value={c.size || 'md'}
              onChange={(e) => change({ size: e.target.value as Card['size'] })}
            >
              <option value="md">标准</option>
              <option value="wide">跨两列</option>
            </select>
          </label>
        </div>
        {contrast && filled(value) && (!companion || !filled(companion)) && (
          <button
            className="alsoWrite"
            disabled={blocked}
            onClick={() =>
              submit(
                companion ??
                  card({
                    entityType: entity,
                    customEntityLabel: c.customEntityLabel,
                    ...contrast.patch,
                  }),
              )
            }
          >
            保存，再写「{contrast.label}」
          </button>
        )}
        {error && <p className="warn">{error}</p>}
      </div>
      <div className="editorFoot actions">
        {!fresh && (
          <button className="danger" onClick={remove}>
            <Trash2 size={16} />
            删除
          </button>
        )}
        {nextEmpty ? (
          <button
            className="nextBlank"
            disabled={blocked || !filled(value)}
            onClick={() => submit(nextEmpty)}
          >
            保存并写下一题
          </button>
        ) : (
          <button onClick={close}>取消</button>
        )}
        <button className="cta" disabled={blocked} onClick={() => submit()}>
          <Check size={17} />
          {fresh ? '确认添加' : '保存卡片'}
        </button>
      </div>
    </Dialog>
  );
}
