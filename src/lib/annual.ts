export const moods = {
  beloved: '挚爱高光',
  discovery: '惊喜发现',
  spicy: '锐评吐槽',
  bittersweet: '情绪切片',
  lifestyle: '烟火生活',
};
export const entities = {
  person: '人',
  place: '景点',
  song: '歌',
  artist: '歌手',
  anime: '动漫',
  movie_tv: '影视',
  book: '书',
  game: '游戏',
  podcast: '播客',
  food: '美食',
  product: '好物',
  moment: '瞬间',
  quote: '金句',
  custom: '自定义',
};
export const themes = {
  'editorial-paper': '纸上特刊',
  'midnight-cinema': '午夜放映',
  'polaroid-scrapbook': '旅行手账',
  'bold-tabloid': '红黑快报',
};
export type Entity = keyof typeof entities;
export type Mood = keyof typeof moods;
export type Theme = keyof typeof themes;
export const keys = <T extends object>(o: T) => Object.keys(o) as (keyof T)[];
export const media = ['song', 'artist', 'anime', 'movie_tv', 'book', 'game', 'podcast'];
export function mode(e: Entity) {
  return media.includes(e)
    ? 'catalog'
    : ['food', 'place', 'product'].includes(e)
      ? 'hybrid'
      : 'subjective';
}
export const filters = { none: '原图', blur: '柔和模糊', pixelate: '马赛克', silhouette: '匿名剪影' };
export type Cover = {
  source: 'upload' | 'catalog';
  localBlobId?: string;
  url?: string;
  privacyFilter?: keyof typeof filters;
};
export type Card = {
  id: string;
  order: number;
  modifier: string;
  entityType: Entity;
  mood: Mood;
  customEntityLabel?: string;
  customPromptTitle?: string;
  title: string;
  subtitle?: string;
  comment?: string;
  tags?: string[];
  rating?: number;
  stamp?: (typeof import('./memory').stamps)[number];
  image?: Cover;
  catalogMeta?: { provider: string; externalId: string; externalUrl?: string };
  size?: 'md' | 'wide';
};
export type Board = {
  id: string;
  year: number;
  boardTitle: string;
  authorName?: string;
  bio?: string;
  theme: Theme;
  winter?: boolean;
  deckId?: string;
  cards: Card[];
  updatedAt: number;
};
export const uid = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => n.toString(36)).join('-');
const vocabulary: Record<Mood, string> = {
  beloved: '喜欢 治愈 上头 感动 骄傲 值得 封神 心动 珍惜 想感谢 想重温 热血 想念',
  discovery: '惊喜 相见恨晚 改变认知 黑马 宝藏 意外 耳目一新 冷门 惊艳 被低估 意想不到',
  spicy: '讨厌 过誉 踩雷 浪费时间 失望 无语 抽象 离谱 不值 后悔 智商税 烂 想吐槽 想跳过',
  bittersweet: '难忘 遗憾 崩溃 社死 怀念 意难平 想哭 孤独 不舍 心酸 尴尬 纠结 想回到 emo',
  lifestyle: '常去 常听 下饭 值消费 好吃 想再去 实用 常用 划算 关键词 有烟火气 好喝 想回购',
};
export const words = keys(moods).flatMap((mood) =>
  vocabulary[mood].split(' ').map((word) => ({ mood, word })),
);
export function inferMoodForModifier(s: string) {
  if (
    /不喜欢|不想|不认同|不值得|想跳过|想避开|难吃|鸡肋|下头|想卸载|想弃|想快进|读不下去|想退掉/.test(s)
  )
    return 'spicy';
  if (/压抑|疏远/.test(s)) return 'bittersweet';
  return words.find((w) => s.toLowerCase().includes(w.word))?.mood ?? 'beloved';
}
export function question(
  c: Pick<Card, 'entityType' | 'modifier' | 'customEntityLabel' | 'customPromptTitle'>,
) {
  return (
    c.customPromptTitle?.trim() ||
    '最' +
      c.modifier.trim().replace(/^最/, '') +
      '的' +
      (c.customEntityLabel?.trim() || entities[c.entityType])
  );
}
type Rule = Pick<Card, 'modifier' | 'entityType' | 'customEntityLabel' | 'customPromptTitle' | 'mood'>;
const rule = (
  entityType: Entity,
  modifier = '喜欢',
  customPromptTitle?: string,
  customEntityLabel?: string,
): Rule => ({
  entityType,
  modifier,
  customPromptTitle,
  customEntityLabel,
  mood: inferMoodForModifier(modifier),
});
export function card(r: Rule = rule('moment', '难忘'), order = 0): Card {
  return { ...r, id: uid(), title: '', order };
}
export function getRandomSuperlativeIdea(exclude: string[]) {
  const available = words.filter((w) => !exclude.includes(w.word));
  const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  const { mood, word } = pick(available.length ? available : words);
  const pool: Partial<Record<string, Entity[]>> = {
    常听: ['song', 'podcast'],
    常去: ['place'],
    好喝: ['food'],
    好吃: ['food'],
    想再去: ['place'],
    值消费: ['product'],
    想感谢: ['person'],
    想回购: ['product'],
    关键词: ['quote'],
    划算: ['product'],
    实用: ['product'],
    想回到: ['moment'],
  };
  const entity = pick<Entity>(
    pool[word] ||
      (
        {
          beloved: ['anime', 'song', 'person', 'game'],
          discovery: ['book', 'game', 'podcast', 'artist'],
          spicy: ['movie_tv', 'product', 'game'],
          bittersweet: ['moment', 'song', 'movie_tv'],
          lifestyle: ['food', 'product', 'place'],
        } as Record<Mood, Entity[]>
      )[mood],
  );
  return {
    draft: card(rule(entity, word, word === '关键词' ? '年度关键词' : undefined)),
    reason: {
      beloved: '如果只能把一份热爱带到明年，你会留下什么？',
      discovery: '翻翻收藏夹，找找那些年初还没听说过的名字。',
      spicy: '给踩过的坑留个记号，明年的你会感谢自己。',
      bittersweet: '再看一眼那张舍不得删的照片，想起了什么？',
      lifestyle: '从一张小票、一次散步、一顿晚饭里找找答案。',
    }[mood],
  };
}
const fav = (...es: Entity[]) => es.map((e) => rule(e));
const set = (e: Entity, s: string) =>
  s.split(' ').map((a) => {
    const [w, q] = a.split('/');
    return rule(e, w, q);
  });
const keyword = rule('quote', '关键词', '年度关键词');
const classic = [
  ...fav('person', 'place', 'song', 'artist', 'anime', 'movie_tv', 'book'),
  rule('custom', '惊喜', undefined, '发现'),
  rule('product', '值消费', '最值的一笔消费'),
  rule('movie_tv', '过誉', '最过誉的作品'),
  rule('custom', '讨厌', undefined, '事'),
  keyword,
];
export const categories = ['全部', '综合榜单', '兴趣专榜', '轻量速填'];
function deck(id: string, name: string, desc: string, color: string, group: number, rules: Rule[]) {
  return { id, name, desc, color, group, rules };
}
export const decks = [
  deck('classic-2026', '我的年度总结', '一份包罗万象的年终回顾', '#ffe5a1', 1, classic),
  deck('spicy-red-black', '我的年度红黑清单', '真心推荐，也尽情吐槽', '#faccc3', 1, [
    ...set('person', '喜欢 讨厌'),
    ...set('movie_tv', '封神/年度神作 过誉'),
    ...set('product', '值消费/最值的一笔消费 智商税/年度智商税'),
    ...set('moment', '治愈 崩溃'),
    ...set('place', '想再去 踩雷/绝不再去的地方'),
  ]),
  deck(
    'game-awards',
    '我的年度游戏',
    '颁给那些忘了时间的夜晚',
    '#cedfc3',
    2,
    set(
      'game',
      '喜欢/最喜欢的游戏 热血/最佳动作游戏 难忘/最佳剧情 惊艳/最佳美术设计 宝藏/最佳独立游戏 上头/最上头的多人游戏 治愈/最佳休闲游戏 感动/最佳游戏配乐 黑马/年度黑马 过誉 失望 想重温',
    ),
  ),
  deck('anime-awards', '我的年度动漫', '追番路上的心动与意难平', '#ded5f4', 2, [
    ...set(
      'anime',
      '喜欢 热血/最燃的战斗 治愈 惊艳/最佳作画 惊喜/最惊喜的新番 难忘/最佳单集 感动/最佳配乐 意难平 失望 想重温',
    ),
    rule('person', '喜欢', '最喜欢的角色'),
    rule('song', '上头', '最上头的动画主题曲'),
  ]),
  deck('movie-tv-awards', '我的年度影视', '留住散场后还在想的画面', '#cadfed', 2, [
    ...set(
      'movie_tv',
      '喜欢/最喜欢的电影 喜欢/最喜欢的剧集 下饭/最下饭的剧 想哭/最催泪的作品 惊喜/最惊喜的处女作 惊艳/最佳摄影 热血/最佳动作片 宝藏/最被低估的纪录片 过誉 失望 难忘/最难忘的结局',
    ),
    rule('person', '喜欢', '最喜欢的演员'),
  ]),
  deck('music-awards', '我的年度音乐', '属于这一年的私人原声带', '#ffd3ac', 2, [
    ...set(
      'song',
      '喜欢 常听/单曲循环最多的歌 治愈/最治愈的旋律 emo/最适合深夜的歌 上头/最上头的副歌 难忘/最佳歌词 热血/最适合运动的歌',
    ),
    ...set('artist', '喜欢 宝藏/最惊喜的新声 喜欢/最喜欢的乐队'),
    rule('podcast'),
    rule('moment', '难忘', '最难忘的现场'),
  ]),
  deck('book-awards', '我的年度书单', '那些被折过角的书页', '#f1d4d6', 2, [
    ...set(
      'book',
      '喜欢 不舍/最舍不得读完的书 改变认知 上头/一口气读完的书 惊喜/最惊喜的小说 宝藏/最佳非虚构作品 治愈/最治愈的散文 惊艳/最喜欢的装帧 过誉 想重温/最想重读的书',
    ),
    rule('person', '喜欢', '最喜欢的作家'),
    rule('quote', '难忘', '最难忘的书摘'),
  ]),
  deck('quick-nine', '我的年度九宫格', '九个瞬间，拼出这一年', '#c4e4de', 3, [
    ...fav('person', 'place', 'food', 'song', 'movie_tv', 'book'),
    rule('product', '实用'),
    rule('moment', '难忘'),
    keyword,
  ]),
  deck('acgn-culture', '我的年度书影音游', '一口气盘点精神食粮', '#e9ddc4', 3, [
    ...fav('anime', 'movie_tv', 'book', 'game', 'song', 'artist'),
    rule('anime', '意难平'),
    rule('movie_tv', '过誉'),
    rule('game', '黑马'),
  ]),
].map((d, i) => ({ ...d, order: i + 1 }));
export type Deck = (typeof decks)[number];
export const makeBoard = (year = 2026, d = decks[0], authorName = ''): Board => ({
  year,
  authorName,
  id: uid(),
  deckId: d.id,
  boardTitle: d === decks[0] ? '我的年度之最' : d.name,
  bio: '',
  theme: 'editorial-paper',
  cards: d.rules.map(card),
  updatedAt: Date.now(),
});
export function example(year: number) {
  const b = makeBoard(year, decks[0], '小满');
  b.bio = '好在还有晚风、朋友，和回家路上恰好播到的那首歌。';
  const lines = [
    ['深夜食堂搭子', '阿禾 · 大学同桌', '凌晨一点，一句「饿不饿」，十分钟后就在老地方碰头。'],
    ['鸭川的落日', '京都 · 五月', '等一场日落，坐到河岸的灯一盏一盏亮起来。'],
    ['晴天', '周杰伦 · 叶惠美', '骑车穿过树荫，前奏响起，又回到了十七岁。'],
    ['陈绮贞', '旅行的意义', '旧唱片里的气声，刚好填满清晨的房间。'],
    ['葬送的芙莉莲', '奇幻 · 冒险', '直到旅程结束，才开始真正认识一个人。'],
    ['沙丘 2', '丹尼斯·维伦纽瓦', '散场以后，耳边还有风吹过沙丘的声音。'],
    ['我与地坛', '史铁生', '读到一半就想合上书，出去走走。'],
    ['周日早市', '每周日 07:30', '两块钱一把的栀子花，香到下周三。'],
    ['一张慢车票', '靠窗座位', '多坐了一个小时，看到了整片富士山。'],
    ['那部悬疑大片', '周五夜场', '预告片已经把所有悬念都剪完了。'],
    ['临时加会', '工作日 17:59', '那封邮件明明只有三行。'],
    ['慢一点', '给明年的自己', '哪怕只是为了看清沿途的树。'],
  ];
  b.cards.forEach((c, i) =>
    Object.assign(c, {
      title: lines[i][0],
      subtitle: lines[i][1],
      comment: lines[i][2],
      rating: i < 9 ? 5 : i === 11 ? undefined : 2,
      image: i < 9 ? { source: 'catalog', url: '/art/photo' + i + '.webp' } : undefined,
    }),
  );
  return b;
}
