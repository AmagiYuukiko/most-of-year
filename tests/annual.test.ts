import { test, expect } from 'bun:test';
import {
  makeBoard,
  example,
  getRandomSuperlativeIdea,
  inferMoodForModifier,
  question,
  card,
  decks,
  entities,
  keys,
  words,
  mode,
} from '../src/lib/annual';
import { backup, sanitizeExportPayload, sanitizeBoard } from '../src/lib/archive';
import { angles } from '../src/lib/angles';
import { memory, seal } from '../src/lib/memory';
import { balanceFlow, arrange, quoted } from '../src/lib/flow';
import { approved, merge, proxy, bookSearchUrl, coverChoices } from '../src/lib/media';
test('presets build independent annual boards', () => {
  expect(decks).toHaveLength(9);
  expect(decks.map((d) => d.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  expect(makeBoard().cards).toHaveLength(12);
  expect(makeBoard(2026, decks[7]).cards).toHaveLength(9);
  for (const deck of decks) {
    const first = makeBoard(1990, deck),
      second = makeBoard(2100, deck);
    expect(
      first.cards.map((c) => c.id).some((id) => second.cards.some((c) => c.id === id)),
    ).toBeFalse();
    expect(first.cards.every((c, i) => question(c) && c.order === i)).toBeTrue();
  }
  expect(example(2025).cards.every((c) => !!c.title)).toBeTrue();
});
test('rule coverage, custom labels, inference and random exclusions', () => {
  expect(keys(entities)).toHaveLength(14);
  expect(keys(entities).filter((e) => mode(e) === 'catalog')).toHaveLength(7);
  expect(words.length).toBeGreaterThan(40);
  expect(question({ ...card(), modifier: '最喜欢', customEntityLabel: '日子' })).toBe('最喜欢的日子');
  expect(inferMoodForModifier('最崩溃')).toBe('bittersweet');
  expect(inferMoodForModifier('超级离谱')).toBe('spicy');
  expect(getRandomSuperlativeIdea(words.slice(1).map((w) => w.word)).draft.modifier).toBe(
    words[0].word,
  );
});
test('archives isolate uploads, preserve privacy and reject missing images', () => {
  const b = makeBoard();
  b.cards[0].image = { source: 'upload', localBlobId: 'test', privacyFilter: 'pixelate' };
  const src = 'data:image/jpeg;base64,/9j/AA==';
  const data = backup(b, { test: src, other: 'unrelated' });
  expect(data.embeddedImages).toEqual({ test: src });
  const restored = sanitizeExportPayload(JSON.parse(JSON.stringify(data)));
  const im = restored.board.cards[0].image!;
  expect(im.localBlobId).not.toBe('test');
  expect(im.privacyFilter).toBe('pixelate');
  expect(restored.photos[im.localBlobId!]).toBe(src);
  expect(() => sanitizeExportPayload({ ...data, embeddedImages: {} })).toThrow();
  expect(() => sanitizeExportPayload({ version: 1, board: {} })).toThrow();
});
test('legacy and malformed fields cannot break rendering', () => {
  const legacy = sanitizeBoard({
    year: 2026,
    theme: 'constructor',
    cards: [
      { id: '1', title: 42, entityType: '__proto__', mood: 3 },
      null,
      { id: '1', image: { url: 'https://invalid.example/1' } },
    ],
  });
  expect(legacy.theme).toBe('editorial-paper');
  expect(legacy.cards[0].entityType).toBe('custom');
  expect(legacy.cards[0].id).not.toBe(legacy.cards[1].id);
  expect(legacy.cards[1].image).toBeUndefined();
});
test('CDN images stay on the approved proxy', () => {
  for (const u of [
    'http://lain.bgm.tv/a',
    'https://lain.bgm.tv.example.org/a',
    'https://user:pass@lain.bgm.tv/a',
    'https://localhost/a',
    'https://127.0.0.1/a',
    'https://lain.bgm.tv:8443/a',
    'data:image/svg+xml,x',
  ])
    expect(approved(u)).toBeFalse();
  const u = 'https://lain.bgm.tv/pic/cover/x.jpg';
  expect(approved(u)).toBeTrue();
  expect(proxy(proxy(u))).toBe(proxy(u));
  const hit = { title: 'demo', provider: 'itunes', id: '1' };
  expect(merge([hit], [{ ...hit, imageUrl: proxy(u) }])).toEqual([{ ...hit, imageUrl: proxy(u) }]);
});

test('personalized deck titles and specific questions follow the new brief', () => {
  expect(decks.map((d) => d.name)).toEqual(
    '总结 红黑清单 游戏 动漫 影视 音乐 书单 九宫格 书影音游'.split(' ').map((x) => '我的年度' + x),
  );
  for (const d of decks.filter((d) => d.group === 2))
    expect(new Set(d.rules.map(question)).size).toBe(12);
  expect(decks[2].rules.map(question)).toContain('最佳动作游戏');
});
test('quotes are wrapped once, including imported curly quotes', () => {
  for (const s of ['慢一点', '「慢一点」', ' “慢一点” ', '「「慢一点」」'])
    expect(quoted(s)).toBe('「慢一点」');
});
test('placement is based on measured heights, including two-column spans', () => {
  const items = [250, 100, 80, 62, 320].map((height, i) => ({ height, span: i === 3 ? 2 : 1 }));
  const result = arrange(items, 2, 10);
  expect(result.points).toEqual([
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 110 },
    { x: 0, y: 260 },
    { x: 0, y: 332 },
  ]);
  expect(result.height).toBe(652);
  expect(arrange(items, 1, 15).height).toBe(items.reduce((n, c) => n + c.height, 0) + 60);
  expect(arrange([], 3, 8).height).toBe(0);
});
test('seasonal effects default to off, round-trip as booleans only', () => {
  const board = makeBoard();
  expect(!!board.winter).toBeFalse();
  expect(sanitizeBoard({ ...board, winter: 'false' }).winter).toBeFalse();
  expect(sanitizeExportPayload(backup({ ...board, winter: true }, {})).board.winter).toBeTrue();
});
test('short book titles avoid the general query length restriction', () => {
  for (const title of ['三体', '活', 'It'])
    expect(new URL(bookSearchUrl(title)).searchParams.get('title')).toBe(title);
  expect(new URL(bookSearchUrl('Dune')).searchParams.get('q')).toBe('Dune');
});
test('alternate covers use same-origin validated variants only', () => {
  const url = proxy('https://lain.bgm.tv/pic/cover/l/xx.jpg')!;
  const candidates = coverChoices(url);
  expect(candidates).toHaveLength(3);
  expect(candidates.every((c) => c === proxy(c))).toBeTrue();
  expect(coverChoices('/api/image-proxy?url=http%3A%2F%2Flocalhost')).toEqual([]);
});

test('every preset has at least fourteen distinct prompts and criticism avoids praise', () => {
  for (const d of decks)
    for (const rule of d.rules) {
      const cue = memory(card(rule));
      expect(cue.questions.length).toBeGreaterThanOrEqual(14);
      expect(new Set(cue.questions).size).toBe(cue.questions.length);
      expect(cue.title.length > 0 && cue.sub.length > 0).toBeTrue();
    }
  const film = card(decks[0].rules[9]);
  expect(memory(film).questions[0]).toContain('说服');
  expect(memory(film).questions.join('')).not.toContain('打动');
  expect(memory(card(decks[2].rules[7])).questions[0]).toContain('音');
});
test('paired headings survive storage and reverse without changing an answer', () => {
  for (const deck of decks) {
    const board = makeBoard(2026, deck);
    for (const original of board.cards) {
      const alt = angles(original);
      if (!alt) continue;
      const updated = sanitizeBoard({
        ...board,
        cards: [{ ...original, title: '我的答案', comment: '我的故事', ...alt.patch }],
      }).cards[0];
      expect(question(updated)).toBe(alt.label);
      expect(updated.title).toBe('我的答案');
      expect(updated.comment).toBe('我的故事');
      const prompts = memory(updated).questions;
      expect(new Set(prompts).size).toBe(prompts.length);
      expect(prompts.length).toBeGreaterThanOrEqual(14);
      const restored = { ...updated, ...angles(updated)?.patch };
      expect(question(restored)).toBe(question(original));
      expect(restored.mood).toBe(original.mood);
      expect(restored.modifier).toBe(original.modifier);
    }
  }
});
test('personal prompts make room for difficult feelings and anonymity', () => {
  const [person, , song] = makeBoard().cards;
  expect(angles(person)?.label).toBe('最讨厌的人');
  expect(angles(song)?.label).toBe('最想跳过的歌');
  const negative = { ...person, ...angles(person)?.patch };
  expect(memory(person).questions.length).toBeGreaterThanOrEqual(18);
  expect(memory(negative).questions.length).toBeGreaterThanOrEqual(18);
  expect(memory(negative).title).toContain('代号');
  expect(memory(negative).questions.join('')).not.toMatch(/感谢|合照|打动|像对方/);
  expect(memory(negative).questions.join('')).toContain('不写名字');
  expect(seal(negative)).toBe('无');
  expect(seal({ ...negative, stamp: '意难平' })).toBe('意难平');
  expect(angles({ ...person, customPromptTitle: '没来得及说的话' })).toBeUndefined();
});
test('user stamp overrides recommendations, hidden option survives backup', () => {
  const board = example(2026),
    song = board.cards[2];
  expect(seal(song)).toBe('循环');
  song.stamp = '珍藏';
  expect(seal(sanitizeBoard(board).cards[2])).toBe('珍藏');
  song.stamp = '无';
  expect(seal(sanitizeExportPayload(backup(board, {})).board.cards[2])).toBe('无');
  expect(
    sanitizeBoard({ ...board, cards: [{ ...song, stamp: '未知' }] }).cards[0].stamp,
  ).toBeUndefined();
});
test('balance reduces height without stretching the last row', () => {
  const items = [30, 51, 44, 150, 87, 74].map((height) => ({ height, span: 1 }));
  expect(balanceFlow(items, 2, 10).height).toBeLessThan(arrange(items, 2, 10).height);
  expect(balanceFlow([], 3, 15)).toEqual({ points: [], height: 0 });
});
test('balanced columns respect card widths, heights and gaps across irregular boards', () => {
  for (let columns = 1; columns <= 4; columns++)
    for (let n = 1; n <= 30; n++) {
      const cards = Array.from({ length: n }, (_, i) => ({
        height: 43 + ((i * 173 + n * 101) % 270),
        span: n % 2 && i % 5 === 0 ? 2 : 1,
      }));
      const result = balanceFlow(cards, columns, 13);
      expect(result.height).toBeLessThanOrEqual(arrange(cards, columns, 13).height);
      const ends = Array(columns).fill(-13);
      result.points.forEach(({ x, y }, i) => {
        const width = Math.min(columns, cards[i].span);
        if (x < 0 || x + width > columns || y < Math.max(...ends.slice(x, x + width)) + 13)
          throw Error('invalid placement');
        ends.fill(y + cards[i].height, x, x + width);
      });
      expect(Math.max(...ends)).toBe(result.height);
    }
});
