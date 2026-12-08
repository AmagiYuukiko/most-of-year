import type {
  AnnualBoard,
  CardSize,
  DeckCategory,
  EntitySchema,
  EntityType,
  ModifierPreset,
  MoodCategory,
  PresetDeck,
  SuperlativeCard,
} from '@/types/superlative';

/* -------------------------------------------------------------------------- */
/*                                  情绪象限                                   */
/* -------------------------------------------------------------------------- */

export const MOOD_CONFIGS: Record<
  MoodCategory,
  {
    label: string;
    shortLabel: string;
    description: string;
    defaultStamp: string;
    cnStamp: string;
    accentClass: string;
    badgeBg: string;
    badgeText: string;
  }
> = {
  beloved: {
    label: '挚爱高光',
    shortLabel: '挚爱',
    description: '把心尖上的东西郑重地摆在最亮的地方。',
    defaultStamp: 'TOP PICK',
    cnStamp: '心头好',
    accentClass: 'text-amber-700',
    badgeBg: 'bg-amber-100/80',
    badgeText: 'text-amber-900',
  },
  discovery: {
    label: '惊喜发现',
    shortLabel: '惊喜',
    description: '今年意外撞见、并庆幸没有错过的宝藏。',
    defaultStamp: 'HIDDEN GEM',
    cnStamp: '宝藏发现',
    accentClass: 'text-emerald-700',
    badgeBg: 'bg-emerald-100/80',
    badgeText: 'text-emerald-900',
  },
  spicy: {
    label: '锐评吐槽',
    shortLabel: '锐评',
    description: '不吐不快，给今年踩过的坑一个公道。',
    defaultStamp: 'OVERRATED',
    cnStamp: '锐评',
    accentClass: 'text-red-700',
    badgeBg: 'bg-red-100/80',
    badgeText: 'text-red-900',
  },
  bittersweet: {
    label: '情绪切片',
    shortLabel: '情绪',
    description: '说不清是甜是苦，但确实构成了这一年。',
    defaultStamp: 'MEMORY',
    cnStamp: '意难平',
    accentClass: 'text-slate-600',
    badgeBg: 'bg-slate-200/80',
    badgeText: 'text-slate-800',
  },
  lifestyle: {
    label: '烟火生活',
    shortLabel: '生活',
    description: '认真吃饭、认真花钱、认真过日子的证据。',
    defaultStamp: 'DAILY BEST',
    cnStamp: '日常之光',
    accentClass: 'text-orange-700',
    badgeBg: 'bg-orange-100/80',
    badgeText: 'text-orange-900',
  },
};

/* -------------------------------------------------------------------------- */
/*                                  榜单分类                                   */
/* -------------------------------------------------------------------------- */

export const DECK_CATEGORY_LABELS: Record<DeckCategory, { label: string; desc: string }> = {
  general: {
    label: '综合榜单',
    desc: '一张清单总结这一年，或直接列一份爱恨分明的红黑榜。',
  },
  awards: {
    label: '我的兴趣专榜',
    desc: '游戏 / 动漫 / 影视 / 音乐 / 阅读，按爱好单独评一份年度榜。',
  },
  express: {
    label: '轻量速填',
    desc: '几分钟填完出图的九宫格，和书影音游大合集。',
  },
};

/* -------------------------------------------------------------------------- */
/*                                  实体 Schema                                */
/* -------------------------------------------------------------------------- */

export const ENTITY_SCHEMAS: Record<EntityType, EntitySchema> = {
  song: {
    type: 'song',
    label: '歌曲',
    pluralLabel: '歌曲',
    dataSourceMode: 'catalog',
    aspectRatio: '1:1',
    iconName: 'Music',
    placeholderTitle: '哪首歌被你循环了一整年？',
    placeholderSubtitle: '歌手 / 专辑',
    placeholderComment: '第一次听到它时，你在做什么？',
    supportsPrivacyFilter: false,
    searchPlaceholder: '搜索歌名、歌手或专辑…',
  },
  artist: {
    type: 'artist',
    label: '歌手',
    pluralLabel: '歌手',
    dataSourceMode: 'catalog',
    aspectRatio: '1:1',
    iconName: 'Mic2',
    placeholderTitle: '今年最常出现在你耳机里的人',
    placeholderSubtitle: '乐队 / 流派 / 出道年',
    placeholderComment: 'TA 的哪首歌陪你走过最多路？',
    supportsPrivacyFilter: false,
    searchPlaceholder: '搜索歌手、乐队或组合…',
  },
  anime: {
    type: 'anime',
    label: '动漫',
    pluralLabel: '动漫',
    dataSourceMode: 'catalog',
    aspectRatio: '2:3',
    iconName: 'Tv',
    placeholderTitle: '今年让你熬夜追完的那部番',
    placeholderSubtitle: '原名 / 首播年份',
    placeholderComment: '哪一集让你按了暂停键？',
    supportsPrivacyFilter: false,
    searchPlaceholder: '搜索番剧中文名或日文原名…',
  },
  movie_tv: {
    type: 'movie_tv',
    label: '影视',
    pluralLabel: '影视',
    dataSourceMode: 'catalog',
    aspectRatio: '2:3',
    iconName: 'Film',
    placeholderTitle: '今年最想安利的电影或剧',
    placeholderSubtitle: '导演 / 年份 / 集数',
    placeholderComment: '一句话影评，不剧透。',
    supportsPrivacyFilter: false,
    searchPlaceholder: '搜索片名、剧名或导演…',
  },
  book: {
    type: 'book',
    label: '书籍',
    pluralLabel: '书籍',
    dataSourceMode: 'catalog',
    aspectRatio: '2:3',
    iconName: 'BookOpen',
    placeholderTitle: '今年翻到最后一页的书',
    placeholderSubtitle: '作者 / 出版年',
    placeholderComment: '哪一页被你折了角？',
    supportsPrivacyFilter: false,
    searchPlaceholder: '搜索书名或作者…',
  },
  game: {
    type: 'game',
    label: '游戏',
    pluralLabel: '游戏',
    dataSourceMode: 'catalog',
    aspectRatio: '16:9',
    iconName: 'Gamepad2',
    placeholderTitle: '今年投入最多小时数的游戏',
    placeholderSubtitle: '平台 / 年份',
    placeholderComment: '通关了吗？还是仍在路上？',
    supportsPrivacyFilter: false,
    searchPlaceholder: '搜索游戏名或系列…',
  },
  podcast: {
    type: 'podcast',
    label: '播客',
    pluralLabel: '播客',
    dataSourceMode: 'catalog',
    aspectRatio: '1:1',
    iconName: 'Headphones',
    placeholderTitle: '今年陪你通勤的那档播客',
    placeholderSubtitle: '主播 / 电台',
    placeholderComment: '哪一期让你在地铁上笑出声？',
    supportsPrivacyFilter: false,
    searchPlaceholder: '搜索节目名或主播…',
  },
  place: {
    type: 'place',
    label: '景点',
    pluralLabel: '地点',
    dataSourceMode: 'hybrid',
    aspectRatio: '4:3',
    iconName: 'MapPin',
    placeholderTitle: '今年去过、还想再去的地方',
    placeholderSubtitle: '城市 / 到访月份',
    placeholderComment: '那天的天气和心情。',
    supportsPrivacyFilter: false,
    searchPlaceholder: '搜索城市、地标或小店…',
  },
  food: {
    type: 'food',
    label: '美食',
    pluralLabel: '美食',
    dataSourceMode: 'hybrid',
    aspectRatio: '4:3',
    iconName: 'Utensils',
    placeholderTitle: '今年最念念不忘的一口',
    placeholderSubtitle: '店名 / 城市',
    placeholderComment: '值得排队吗？值得。',
    supportsPrivacyFilter: false,
    searchPlaceholder: '搜索店名或菜名…',
  },
  product: {
    type: 'product',
    label: '好物',
    pluralLabel: '好物',
    dataSourceMode: 'hybrid',
    aspectRatio: '1:1',
    iconName: 'ShoppingBag',
    placeholderTitle: '今年买得最值（或最想退货）的东西',
    placeholderSubtitle: '价格 / 入手月份',
    placeholderComment: '它改变了你的哪一点日常？',
    supportsPrivacyFilter: false,
    searchPlaceholder: '搜索商品名或品牌…',
  },
  person: {
    type: 'person',
    label: '人物',
    pluralLabel: '人物',
    dataSourceMode: 'subjective',
    aspectRatio: '1:1',
    iconName: 'User',
    placeholderTitle: '今年最想感谢（或最想拉黑）的人',
    placeholderSubtitle: '称呼 / 关系',
    placeholderComment: '写一句颁奖词，或者一句吐槽。',
    supportsPrivacyFilter: true,
  },
  moment: {
    type: 'moment',
    label: '瞬间',
    pluralLabel: '瞬间',
    dataSourceMode: 'subjective',
    aspectRatio: '4:3',
    iconName: 'Sparkles',
    placeholderTitle: '一个你不想忘记的瞬间',
    placeholderSubtitle: '日期 / 地点',
    placeholderComment: '当时以为很普通，后来才知道很珍贵。',
    supportsPrivacyFilter: true,
  },
  quote: {
    type: 'quote',
    label: '金句',
    pluralLabel: '金句',
    dataSourceMode: 'subjective',
    aspectRatio: 'text',
    iconName: 'Quote',
    placeholderTitle: '一句你今年反复想起的话',
    placeholderSubtitle: '出处 / 说话的人',
    placeholderComment: '为什么是这一句？',
    supportsPrivacyFilter: false,
  },
  custom: {
    type: 'custom',
    label: '自定义',
    pluralLabel: '自定义',
    dataSourceMode: 'subjective',
    aspectRatio: '1:1',
    iconName: 'Star',
    placeholderTitle: '自己命题，自己颁奖',
    placeholderSubtitle: '补充说明（选填）',
    placeholderComment: '只有你懂的评选理由。',
    supportsPrivacyFilter: true,
  },
};

/* -------------------------------------------------------------------------- */
/*                                  评价词库                                   */
/* -------------------------------------------------------------------------- */

export const MODIFIER_PRESETS: ModifierPreset[] = [
  // ── beloved 挚爱高光 ──
  {
    id: 'like',
    label: '喜欢',
    displayLabel: '最喜欢',
    mood: 'beloved',
    stampText: 'TOP PICK',
    cnStampText: '心头好',
    suggestedEntities: ['song', 'artist', 'anime', 'movie_tv', 'book', 'game', 'person', 'place', 'food', 'product'],
  },
  {
    id: 'healing',
    label: '治愈',
    displayLabel: '最治愈',
    mood: 'beloved',
    stampText: 'COMFORT',
    cnStampText: '被治愈了',
    suggestedEntities: ['song', 'movie_tv', 'anime', 'book', 'podcast', 'moment', 'food', 'place'],
  },
  {
    id: 'on-repeat',
    label: '上头',
    displayLabel: '最上头',
    mood: 'beloved',
    stampText: 'ON REPEAT',
    cnStampText: '循环爆表',
    suggestedEntities: ['song', 'anime', 'game', 'podcast', 'movie_tv'],
  },
  {
    id: 'touched',
    label: '感动',
    displayLabel: '最感动',
    mood: 'beloved',
    stampText: 'TEARJERKER',
    cnStampText: '破防了',
    suggestedEntities: ['movie_tv', 'anime', 'book', 'song', 'moment', 'person'],
  },
  {
    id: 'proud',
    label: '骄傲',
    displayLabel: '最骄傲',
    mood: 'beloved',
    stampText: 'MVP',
    cnStampText: '高光时刻',
    suggestedEntities: ['moment', 'person', 'custom'],
  },
  {
    id: 'worth-it',
    label: '值得',
    displayLabel: '最值得',
    mood: 'beloved',
    stampText: 'WORTH IT',
    cnStampText: '人间值得',
    suggestedEntities: ['product', 'place', 'food', 'book', 'moment'],
  },
  {
    id: 'otp',
    label: '本命',
    displayLabel: '最本命',
    mood: 'beloved',
    stampText: 'OTP',
    cnStampText: '本命',
    suggestedEntities: ['anime', 'game', 'artist', 'person', 'movie_tv'],
  },
  {
    id: 'masterpiece',
    label: '神作',
    displayLabel: '最神作',
    mood: 'beloved',
    stampText: 'MASTERPIECE',
    cnStampText: '封神',
    suggestedEntities: ['anime', 'movie_tv', 'game', 'book'],
  },
  {
    id: 'best',
    label: '冠军',
    displayLabel: '年度最佳',
    mood: 'beloved',
    stampText: 'BEST OF THE YEAR',
    cnStampText: '年度最佳',
    suggestedEntities: ['game', 'movie_tv', 'anime', 'book', 'song', 'artist', 'podcast'],
  },
  {
    id: 'action',
    label: '动作',
    displayLabel: '最爽动作',
    mood: 'beloved',
    stampText: 'ACTION',
    cnStampText: '动作拉满',
    suggestedEntities: ['game', 'movie_tv', 'anime'],
  },
  {
    id: 'story',
    label: '剧情',
    displayLabel: '最佳剧情',
    mood: 'beloved',
    stampText: 'STORYLINE',
    cnStampText: '剧情封神',
    suggestedEntities: ['game', 'movie_tv', 'anime', 'book', 'podcast'],
  },
  {
    id: 'art',
    label: '美术',
    displayLabel: '最佳美术',
    mood: 'beloved',
    stampText: 'ART STYLE',
    cnStampText: '美术封神',
    suggestedEntities: ['game', 'anime', 'movie_tv'],
  },
  {
    id: 'indie',
    label: '独立',
    displayLabel: '最佳独立',
    mood: 'beloved',
    stampText: 'INDIE',
    cnStampText: '独立之光',
    suggestedEntities: ['game', 'anime', 'movie_tv', 'artist'],
  },
  {
    id: 'coop',
    label: '联机',
    displayLabel: '最佳联机',
    mood: 'beloved',
    stampText: 'CO-OP',
    cnStampText: '开黑快乐',
    suggestedEntities: ['game', 'podcast'],
  },
  {
    id: 'snack',
    label: '电子榨菜',
    displayLabel: '最电子榨菜',
    mood: 'beloved',
    stampText: 'BACKGROUND NOISE',
    cnStampText: '电子榨菜',
    suggestedEntities: ['game', 'movie_tv', 'anime', 'podcast'],
  },
  {
    id: 'dominance',
    label: '霸权',
    displayLabel: '最霸权',
    mood: 'beloved',
    stampText: 'DOMINANT',
    cnStampText: '本季霸权',
    suggestedEntities: ['anime', 'game', 'movie_tv'],
  },
  {
    id: 'hype',
    label: '燃',
    displayLabel: '最燃',
    mood: 'beloved',
    stampText: 'HYPE',
    cnStampText: '燃到爆',
    suggestedEntities: ['anime', 'game', 'movie_tv', 'moment'],
  },
  {
    id: 'god-episode',
    label: '神回',
    displayLabel: '最神回',
    mood: 'beloved',
    stampText: 'GOD TIER EP',
    cnStampText: '神回',
    suggestedEntities: ['anime', 'movie_tv'],
  },
  {
    id: 'audiovisual',
    label: '视听震撼',
    displayLabel: '最视听震撼',
    mood: 'beloved',
    stampText: 'AUDIOVISUAL',
    cnStampText: '视听封神',
    suggestedEntities: ['movie_tv', 'anime', 'game', 'song'],
  },
  {
    id: 'chill',
    label: '解压',
    displayLabel: '最解压',
    mood: 'beloved',
    stampText: 'CHILL',
    cnStampText: '解压神器',
    suggestedEntities: ['movie_tv', 'anime', 'game', 'podcast', 'food', 'place'],
  },
  {
    id: 'binge-watch',
    label: '下饭',
    displayLabel: '最下饭',
    mood: 'beloved',
    stampText: 'BINGE-WATCH',
    cnStampText: '下饭神剧',
    suggestedEntities: ['movie_tv', 'anime', 'podcast'],
  },
  {
    id: 'on-loop',
    label: '单曲循环',
    displayLabel: '最单曲循环',
    mood: 'beloved',
    stampText: 'LOOP KING',
    cnStampText: '单曲循环',
    suggestedEntities: ['song', 'artist'],
  },

  // ── discovery 惊喜发现 ──
  {
    id: 'surprise',
    label: '惊喜',
    displayLabel: '最惊喜',
    mood: 'discovery',
    stampText: 'HIDDEN GEM',
    cnStampText: '意外之喜',
    suggestedEntities: ['anime', 'movie_tv', 'book', 'game', 'song', 'place', 'food', 'product'],
  },
  {
    id: 'better-late',
    label: '相见恨晚',
    displayLabel: '最相见恨晚',
    mood: 'discovery',
    stampText: 'WHERE HAVE YOU BEEN',
    cnStampText: '相见恨晚',
    suggestedEntities: ['anime', 'artist', 'song', 'podcast', 'book', 'game'],
  },
  {
    id: 'mindshift',
    label: '改变认知',
    displayLabel: '最改变认知',
    mood: 'discovery',
    stampText: 'MINDSET SHIFT',
    cnStampText: '认知刷新',
    suggestedEntities: ['book', 'podcast', 'movie_tv', 'person', 'quote', 'moment'],
  },
  {
    id: 'dark-horse',
    label: '黑马',
    displayLabel: '最黑马',
    mood: 'discovery',
    stampText: 'DARK HORSE',
    cnStampText: '年度黑马',
    suggestedEntities: ['anime', 'movie_tv', 'game', 'song', 'product'],
  },
  {
    id: 'treasure',
    label: '宝藏',
    displayLabel: '最宝藏',
    mood: 'discovery',
    stampText: 'GEM FOUND',
    cnStampText: '宝藏发现',
    suggestedEntities: ['podcast', 'artist', 'place', 'food', 'custom'],
  },
  {
    id: 'new-hobby',
    label: '意外的新爱好',
    displayLabel: '最意外的新爱好',
    mood: 'discovery',
    stampText: 'PLOT TWIST',
    cnStampText: '入坑了',
    suggestedEntities: ['custom', 'moment', 'game', 'place'],
  },
  {
    id: 'brainy',
    label: '烧脑',
    displayLabel: '最烧脑',
    mood: 'discovery',
    stampText: 'MIND BENDER',
    cnStampText: '烧脑反转',
    suggestedEntities: ['movie_tv', 'anime', 'book', 'game', 'podcast'],
  },

  // ── spicy 锐评吐槽 ──
  {
    id: 'hate',
    label: '讨厌',
    displayLabel: '最讨厌',
    mood: 'spicy',
    stampText: 'SKIP',
    cnStampText: '退退退',
    suggestedEntities: ['person', 'anime', 'movie_tv', 'food', 'product', 'custom', 'moment'],
  },
  {
    id: 'overrated',
    label: '过誉',
    displayLabel: '最过誉',
    mood: 'spicy',
    stampText: 'OVERRATED',
    cnStampText: '过誉了',
    suggestedEntities: ['anime', 'movie_tv', 'book', 'game', 'song', 'food', 'place'],
  },
  {
    id: 'landmine',
    label: '踩雷',
    displayLabel: '最踩雷',
    mood: 'spicy',
    stampText: 'AVOID',
    cnStampText: '踩雷预警',
    suggestedEntities: ['food', 'place', 'product', 'game', 'movie_tv'],
  },
  {
    id: 'waste-of-time',
    label: '浪费时间',
    displayLabel: '最浪费时间',
    mood: 'spicy',
    stampText: 'WASTE OF TIME',
    cnStampText: '时间刺客',
    suggestedEntities: ['movie_tv', 'anime', 'game', 'book', 'podcast'],
  },
  {
    id: 'letdown',
    label: '失望',
    displayLabel: '最失望',
    mood: 'spicy',
    stampText: 'LETDOWN',
    cnStampText: '高开低走',
    suggestedEntities: ['movie_tv', 'anime', 'game', 'book', 'product', 'place'],
  },
  {
    id: 'speechless',
    label: '无语',
    displayLabel: '最无语',
    mood: 'spicy',
    stampText: 'NO WORDS',
    cnStampText: '大无语',
    suggestedEntities: ['person', 'moment', 'custom', 'food', 'product'],
  },
  {
    id: 'abstract',
    label: '抽象',
    displayLabel: '最抽象',
    mood: 'spicy',
    stampText: 'WHAT',
    cnStampText: '太抽象了',
    suggestedEntities: ['moment', 'person', 'custom', 'product'],
  },
  {
    id: 'nope',
    label: '劝退',
    displayLabel: '最劝退',
    mood: 'spicy',
    stampText: 'DO NOT',
    cnStampText: '快跑',
    suggestedEntities: ['place', 'food', 'product', 'game', 'movie_tv'],
  },

  // ── bittersweet 情绪切片 ──
  {
    id: 'unforgettable',
    label: '难忘',
    displayLabel: '最难忘',
    mood: 'bittersweet',
    stampText: 'MEMORY',
    cnStampText: '难忘',
    suggestedEntities: ['moment', 'person', 'place', 'movie_tv', 'song', 'food'],
  },
  {
    id: 'regret',
    label: '遗憾',
    displayLabel: '最遗憾',
    mood: 'bittersweet',
    stampText: 'REGRET',
    cnStampText: '意难平',
    suggestedEntities: ['moment', 'person', 'anime', 'movie_tv', 'custom'],
  },
  {
    id: 'breakdown',
    label: '崩溃',
    displayLabel: '最崩溃',
    mood: 'bittersweet',
    stampText: 'MELTDOWN',
    cnStampText: '原地崩溃',
    suggestedEntities: ['moment', 'custom', 'game', 'product'],
  },
  {
    id: 'emo',
    label: 'emo',
    displayLabel: '最emo',
    mood: 'bittersweet',
    stampText: 'EMO',
    cnStampText: '深夜emo',
    suggestedEntities: ['song', 'movie_tv', 'moment', 'quote'],
  },
  {
    id: 'social-death',
    label: '社死',
    displayLabel: '最社死',
    mood: 'bittersweet',
    stampText: 'CRINGE',
    cnStampText: '现场社死',
    suggestedEntities: ['moment', 'custom', 'person'],
  },
  {
    id: 'nostalgia',
    label: '怀念',
    displayLabel: '最怀念',
    mood: 'bittersweet',
    stampText: 'THROWBACK',
    cnStampText: '想回去了',
    suggestedEntities: ['moment', 'place', 'food', 'song', 'person'],
  },
  {
    id: 'unresolved',
    label: '意难平',
    displayLabel: '最意难平',
    mood: 'bittersweet',
    stampText: 'UNRESOLVED',
    cnStampText: '意难平',
    suggestedEntities: ['anime', 'movie_tv', 'book', 'person', 'moment'],
  },
  {
    id: 'tearjerker',
    label: '催泪',
    displayLabel: '最催泪',
    mood: 'bittersweet',
    stampText: 'UGLY CRY',
    cnStampText: '哭到脱妆',
    suggestedEntities: ['movie_tv', 'anime', 'book', 'song', 'moment'],
  },
  {
    id: 'suffering',
    label: '受苦',
    displayLabel: '最受苦',
    mood: 'bittersweet',
    stampText: 'SUFFERING',
    cnStampText: '破防受苦',
    suggestedEntities: ['game', 'moment', 'anime'],
  },

  // ── lifestyle 烟火生活 ──
  {
    id: 'regular',
    label: '常去',
    displayLabel: '最常去',
    mood: 'lifestyle',
    stampText: 'REGULAR',
    cnStampText: '老地方',
    suggestedEntities: ['place', 'food', 'custom'],
  },
  {
    id: 'best-bite',
    label: '棒的一顿',
    displayLabel: '最棒的一顿',
    mood: 'lifestyle',
    stampText: 'BEST BITE',
    cnStampText: '年度之餐',
    suggestedEntities: ['food', 'place'],
  },
  {
    id: 'money-well-spent',
    label: '值消费',
    displayLabel: '最值消费',
    mood: 'lifestyle',
    stampText: 'MONEY WELL SPENT',
    cnStampText: '值回票价',
    suggestedEntities: ['product', 'custom', 'place'],
  },
  {
    id: 'iq-tax',
    label: '智商税',
    displayLabel: '最智商税',
    mood: 'lifestyle',
    stampText: 'IQ TAX',
    cnStampText: '智商税',
    suggestedEntities: ['product', 'custom'],
  },
  {
    id: 'keyword',
    label: '关键词',
    displayLabel: '年度关键词',
    mood: 'lifestyle',
    stampText: 'WORD OF THE YEAR',
    cnStampText: '年度词',
    suggestedEntities: ['quote', 'custom'],
  },
  {
    id: 'ritual',
    label: '日常',
    displayLabel: '最日常',
    mood: 'lifestyle',
    stampText: 'DAILY RITUAL',
    cnStampText: '小确幸',
    suggestedEntities: ['moment', 'food', 'place', 'custom'],
  },
];

/* -------------------------------------------------------------------------- */
/*                                  内部工具                                   */
/* -------------------------------------------------------------------------- */

/** 去掉开头的“最”和结尾的“的”，保证拼接时不会出现“最最”。 */
function stripZui(input: string): string {
  return (input ?? '')
    .trim()
    .replace(/^最+/, '')
    .replace(/的$/, '')
    .trim();
}

function findModifierPreset(input: string): ModifierPreset | undefined {
  const raw = (input ?? '').trim();
  const key = stripZui(raw);
  return MODIFIER_PRESETS.find(
    (preset) =>
      preset.id === raw ||
      preset.label === key ||
      preset.displayLabel === raw ||
      stripZui(preset.displayLabel) === key,
  );
}

function pickOne<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)]!;
}

type DeckCard = Omit<SuperlativeCard, 'id' | 'order' | 'title'>;

const MOOD_KEYWORDS: Array<{ mood: MoodCategory; keywords: string[] }> = [
  {
    mood: 'spicy',
    keywords: ['讨厌', '过誉', '踩雷', '避雷', '浪费', '失望', '无语', '抽象', '离谱', '烂', '翻车', '劝退', '灾难', '折磨', '生气', '后悔', '难吃', '难看', '高开低走'],
  },
  {
    mood: 'bittersweet',
    keywords: ['难忘', '遗憾', '崩溃', 'emo', '社死', '尴尬', '怀念', '意难平', '破防', '心碎', '失落', '孤独', '眼泪', '告别', '想念', '催泪', '受苦'],
  },
  {
    mood: 'discovery',
    keywords: ['惊喜', '相见恨晚', '改变认知', '意外', '黑马', '宝藏', '冷门', '发现', '入坑', '新爱好', '刷新', '没想到', '烧脑', '反转'],
  },
  {
    mood: 'beloved',
    keywords: ['喜欢', '爱', '治愈', '上头', '感动', '骄傲', '值得', '香', '神作', '本命', '循环', '温暖', '开心', '幸福', '封神', '白月光', '绝了', '棒', '燃', '霸权', '神回', '解压', '下饭', '榨菜'],
  },
  {
    mood: 'lifestyle',
    keywords: ['常去', '消费', '一顿', '智商税', '划算', '关键词', '口头禅', '日常', '打卡', '好吃', '好喝', '买', '值'],
  },
];

/* -------------------------------------------------------------------------- */
/*                                  预设套组                                   */
/* -------------------------------------------------------------------------- */

function deckCard(modifier: string, entityType: EntityType, extra: Partial<DeckCard> = {}): DeckCard {
  const preset = findModifierPreset(modifier);
  const mood = extra.mood ?? preset?.mood ?? inferMoodForModifier(modifier);
  const keepPresetStamp = preset && (!extra.mood || extra.mood === preset.mood);
  return {
    size: 'md',
    modifier: preset?.label ?? stripZui(modifier),
    mood,
    entityType,
    stampText: (keepPresetStamp ? preset.stampText : undefined) ?? MOOD_CONFIGS[mood].defaultStamp,
    ...extra,
  };
}

export const PRESET_DECKS: PresetDeck[] = [
  {
    id: 'classic-2026',
    order: 1,
    category: 'general',
    iconName: 'Sparkles',
    name: '我的年度总结',
    tagline: '一张看板总结这一年：最喜欢的人、景点、歌、影、番、书和年度关键词。',
    badge: '默认推荐 · 12 张',
    cards: [
      deckCard('喜欢', 'person', { size: 'wide', customPromptTitle: '最喜欢的人' }),
      deckCard('喜欢', 'place'),
      deckCard('喜欢', 'song'),
      deckCard('喜欢', 'artist'),
      deckCard('喜欢', 'anime'),
      deckCard('喜欢', 'movie_tv'),
      deckCard('喜欢', 'book'),
      deckCard('惊喜', 'custom', {
        customEntityLabel: '发现',
        customPromptTitle: '最惊喜的发现',
        mood: 'discovery',
      }),
      deckCard('值消费', 'product', {
        customPromptTitle: '最值的一笔消费',
        mood: 'lifestyle',
      }),
      deckCard('过誉', 'movie_tv'),
      deckCard('讨厌', 'custom', {
        customEntityLabel: '事',
        customPromptTitle: '最讨厌的事',
        mood: 'spicy',
      }),
      deckCard('关键词', 'quote', {
        customPromptTitle: '年度关键词',
        size: 'wide',
        mood: 'lifestyle',
      }),
    ],
  },
  {
    id: 'red-black-list',
    order: 2,
    category: 'general',
    iconName: 'Star',
    name: '我的年度红黑榜',
    tagline: '五组红黑对照：喜欢与讨厌、神作与过誉、超值与踩雷一页写清。',
    badge: '红黑对照 · 10 张',
    cards: [
      deckCard('喜欢', 'person', { size: 'wide' }),
      deckCard('讨厌', 'person'),
      deckCard('神作', 'anime'),
      deckCard('过誉', 'anime'),
      deckCard('值消费', 'product'),
      deckCard('智商税', 'product'),
      deckCard('治愈', 'moment'),
      deckCard('崩溃', 'moment'),
      deckCard('常去', 'place'),
      deckCard('踩雷', 'place', {
        customPromptTitle: '绝不再去的店',
        stampText: 'NEVER AGAIN',
      }),
    ],
  },
  {
    id: 'game-awards',
    order: 3,
    category: 'awards',
    iconName: 'Gamepad2',
    name: '我的 TGA · 游戏榜',
    tagline: '个人版年度游戏榜：年度最佳、动作、剧情、美术、独立黑马与最踩雷。',
    badge: '游戏专榜 · 10 张',
    cards: [
      deckCard('冠军', 'game', {
        size: 'wide',
        customPromptTitle: '今年最封神的本命游戏',
        stampText: 'MY GOTY',
      }),
      deckCard('动作', 'game', { customPromptTitle: '打起来最爽的动作游戏' }),
      deckCard('剧情', 'game', { customPromptTitle: '剧情最戳我的游戏' }),
      deckCard('美术', 'game', { customPromptTitle: '美术 / 配乐最惊艳的游戏' }),
      deckCard('独立', 'game', { customPromptTitle: '挖到的最宝藏独立游戏' }),
      deckCard('黑马', 'game', { customPromptTitle: '最超出预期的黑马游戏' }),
      deckCard('电子榨菜', 'game', { customPromptTitle: '最杀时间的电子榨菜' }),
      deckCard('联机', 'game', { customPromptTitle: '和朋友开黑最快乐的游戏' }),
      deckCard('过誉', 'game', {
        mood: 'spicy',
        customPromptTitle: '最过誉 / 高开低走的游戏',
        stampText: 'OVERHYPED',
      }),
      deckCard('受苦', 'moment', {
        mood: 'bittersweet',
        customPromptTitle: '最受苦 / 差点摔手柄的瞬间',
      }),
    ],
  },
  {
    id: 'anime-awards',
    order: 4,
    category: 'awards',
    iconName: 'Tv',
    name: '我的年度动漫榜',
    tagline: '今年追过的番剧：年度最爱、最治愈、最燃打戏、神回、意难平与本命角色。',
    badge: '动漫专榜 · 10 张',
    cards: [
      deckCard('霸权', 'anime', {
        size: 'wide',
        customPromptTitle: '今年最爱的本命动画',
        stampText: 'MY ANIME #1',
      }),
      deckCard('治愈', 'anime', { customPromptTitle: '最治愈我的番剧' }),
      deckCard('燃', 'anime', { customPromptTitle: '最燃 / 打戏最爽的动画' }),
      deckCard('神回', 'anime', { customPromptTitle: '有年度神回的剧情番' }),
      deckCard('美术', 'anime', { customPromptTitle: '作画 / 配乐最顶的动画' }),
      deckCard('意难平', 'anime', {
        mood: 'bittersweet',
        customPromptTitle: '最让我意难平的动画',
      }),
      deckCard('相见恨晚', 'anime', {
        mood: 'discovery',
        customPromptTitle: '最相见恨晚的补番',
      }),
      deckCard('黑马', 'anime', {
        mood: 'discovery',
        customPromptTitle: '最惊喜的冷门黑马番',
      }),
      deckCard('过誉', 'anime', {
        mood: 'spicy',
        customPromptTitle: '最过誉 / 高开低走的番',
      }),
      deckCard('本命', 'person', {
        mood: 'beloved',
        customPromptTitle: '今年最喜欢的二次元角色',
      }),
    ],
  },
  {
    id: 'cinema-awards',
    order: 5,
    category: 'awards',
    iconName: 'Film',
    name: '我的年度影视榜',
    tagline: '今年看过的电影和剧：最难忘、最下饭、最催泪、最烧脑与最烂片。',
    badge: '影视专榜 · 10 张',
    cards: [
      deckCard('冠军', 'movie_tv', {
        size: 'wide',
        customPromptTitle: '今年最难忘的电影',
        stampText: 'MY FILM #1',
      }),
      deckCard('下饭', 'movie_tv', { customPromptTitle: '最舍不得看完的剧 / 下饭剧' }),
      deckCard('催泪', 'movie_tv', {
        mood: 'bittersweet',
        customPromptTitle: '最催泪 / 看破防的片子',
      }),
      deckCard('烧脑', 'movie_tv', {
        mood: 'discovery',
        customPromptTitle: '最烧脑 / 反转最绝的作品',
      }),
      deckCard('视听震撼', 'movie_tv', {
        mood: 'beloved',
        customPromptTitle: '大银幕视听最震撼的片',
      }),
      deckCard('解压', 'movie_tv', { customPromptTitle: '最治愈解压的片子' }),
      deckCard('相见恨晚', 'movie_tv', {
        mood: 'discovery',
        customPromptTitle: '最相见恨晚的老片补看',
      }),
      deckCard('过誉', 'movie_tv', {
        mood: 'spicy',
        customPromptTitle: '最过誉的营销大片',
      }),
      deckCard('浪费时间', 'movie_tv', {
        mood: 'spicy',
        customPromptTitle: '最浪费时间的烂片',
      }),
      deckCard('难忘', 'quote', {
        mood: 'bittersweet',
        customPromptTitle: '今年最忘不掉的一句台词',
      }),
    ],
  },
  {
    id: 'music-awards',
    order: 6,
    category: 'awards',
    iconName: 'Music',
    name: '我的年度音乐榜',
    tagline: '今年听得最多的歌：单曲循环、最爱歌手、通勤神曲、深夜 emo 与播客。',
    badge: '音乐专榜 · 9 张',
    cards: [
      deckCard('单曲循环', 'song', {
        size: 'wide',
        customPromptTitle: '今年单曲循环最多次的歌',
        stampText: 'ON REPEAT',
      }),
      deckCard('喜欢', 'artist', { customPromptTitle: '今年耳机里常驻的歌手 / 乐队' }),
      deckCard('治愈', 'song', { customPromptTitle: '最治愈 / 睡前常听的歌' }),
      deckCard('上头', 'song', { customPromptTitle: '最上头 / 通勤提神神曲' }),
      deckCard('emo', 'song', {
        mood: 'bittersweet',
        customPromptTitle: '深夜最 emo 的一首歌',
      }),
      deckCard('相见恨晚', 'artist', {
        mood: 'discovery',
        customPromptTitle: '最相见恨晚的宝藏歌手',
      }),
      deckCard('宝藏', 'podcast', {
        mood: 'lifestyle',
        customPromptTitle: '今年听得最多的播客',
      }),
      deckCard('过誉', 'song', {
        mood: 'spicy',
        customPromptTitle: '听吐了 / 最过誉的网红歌',
      }),
      deckCard('感动', 'quote', {
        mood: 'bittersweet',
        customPromptTitle: '今年最戳心的一句歌词',
      }),
    ],
  },
  {
    id: 'reading-awards',
    order: 7,
    category: 'awards',
    iconName: 'BookOpen',
    name: '我的年度书单',
    tagline: '今年读完的书：最舍不得读完、刷新认知、一口气读完、最过誉与书摘。',
    badge: '阅读专榜 · 8 张',
    cards: [
      deckCard('冠军', 'book', {
        size: 'wide',
        customPromptTitle: '今年最舍不得读完的书',
        stampText: 'MY BOOK #1',
      }),
      deckCard('改变认知', 'book', {
        mood: 'discovery',
        customPromptTitle: '最刷新我认知的一本书',
      }),
      deckCard('治愈', 'book', { customPromptTitle: '最治愈常翻的枕边书' }),
      deckCard('上头', 'book', { customPromptTitle: '最上头一口气读完的书' }),
      deckCard('意难平', 'book', {
        mood: 'bittersweet',
        customPromptTitle: '后劲最大 / 最意难平的书',
      }),
      deckCard('过誉', 'book', {
        mood: 'spicy',
        customPromptTitle: '最过誉 / 实在看不下去的书',
      }),
      deckCard('喜欢', 'quote', {
        mood: 'lifestyle',
        customPromptTitle: '今年最喜欢的一句书摘',
      }),
      deckCard('喜欢', 'place', {
        mood: 'lifestyle',
        customPromptTitle: '最喜欢看书的角落',
      }),
    ],
  },
  {
    id: 'quick-grid-9',
    order: 8,
    category: 'express',
    iconName: 'Sparkles',
    name: '年度九宫格',
    tagline: '挑九个年度之最，几分钟就能填完生成朋友圈九宫格海报。',
    badge: '3 分钟速填 · 9 张',
    cards: [
      deckCard('喜欢', 'song', { size: 'wide' }),
      deckCard('喜欢', 'food'),
      deckCard('喜欢', 'place'),
      deckCard('惊喜', 'product', { customPromptTitle: '最惊喜的发现' }),
      deckCard('上头', 'anime'),
      deckCard('治愈', 'moment'),
      deckCard('常去', 'place'),
      deckCard('遗憾', 'custom', { customEntityLabel: '的事', customPromptTitle: '最遗憾的事' }),
      deckCard('关键词', 'quote', {
        customPromptTitle: '年度关键词',
        size: 'wide',
        mood: 'lifestyle',
      }),
    ],
  },
  {
    id: 'acgn-culture',
    order: 9,
    category: 'express',
    iconName: 'Headphones',
    name: '年度书影音游榜',
    tagline: '把今年看过的动漫、电影、书、玩过的游戏和听过的歌放进同一张榜。',
    badge: '文娱合集 · 9 张',
    cards: [
      deckCard('喜欢', 'anime', { size: 'wide' }),
      deckCard('喜欢', 'movie_tv'),
      deckCard('喜欢', 'book'),
      deckCard('喜欢', 'game'),
      deckCard('喜欢', 'song'),
      deckCard('喜欢', 'artist'),
      deckCard('意难平', 'anime'),
      deckCard('过誉', 'movie_tv'),
      deckCard('黑马', 'anime', { customPromptTitle: '最黑马的作品' }),
    ],
  },
];

/* -------------------------------------------------------------------------- */
/*                                  公开函数                                   */
/* -------------------------------------------------------------------------- */

/** 拼出 “2026 最喜欢的动漫” 这类完整题面，自动去重“最”字。 */
export function formatCardPrompt(
  card: Pick<SuperlativeCard, 'modifier' | 'entityType' | 'customEntityLabel' | 'customPromptTitle'>,
  year?: number,
): string {
  const override = card.customPromptTitle?.trim();
  if (override) {
    return year ? `${year} ${override}` : override;
  }

  const entityLabel =
    card.customEntityLabel?.trim() || ENTITY_SCHEMAS[card.entityType]?.label || '事物';
  const modifier = stripZui(card.modifier);
  const prompt = modifier ? `最${modifier}的${entityLabel}` : `年度${entityLabel}`;

  return year ? `${year} ${prompt}` : prompt;
}

/** 根据用户输入的评价词推断情绪象限；无法识别时归入挚爱高光。 */
export function inferMoodForModifier(modifier: string): MoodCategory {
  const preset = findModifierPreset(modifier);
  if (preset) return preset.mood;

  const text = stripZui(modifier).toLowerCase();
  if (!text) return 'beloved';

  for (const group of MOOD_KEYWORDS) {
    if (group.keywords.some((keyword) => text.includes(keyword.toLowerCase()))) {
      return group.mood;
    }
  }
  return 'beloved';
}

/** 兼容局域网非 HTTPS 环境下（无 crypto.randomUUID）的安全随机 ID 生成器。 */
export function safeRandomId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    globalThis.crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6]! & 0x0f) | 0x40;
    bytes[8] = (bytes[8]! & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** 由“评价词 × 实体”生成一张结构完整、等待填写内容的新卡片。 */
export function createCardFromRule(params: {
  modifier: string;
  entityType: EntityType;
  mood?: MoodCategory;
  customEntityLabel?: string;
  size?: CardSize;
  order: number;
}): SuperlativeCard {
  const preset = findModifierPreset(params.modifier);
  const mood = params.mood ?? preset?.mood ?? inferMoodForModifier(params.modifier);
  const keepPresetStamp = preset && (!params.mood || params.mood === preset.mood);

  return {
    id: safeRandomId(),
    order: params.order,
    size: params.size ?? 'md',
    modifier: preset?.label ?? stripZui(params.modifier),
    mood,
    entityType: params.entityType,
    customEntityLabel: params.customEntityLabel,
    stampText: (keepPresetStamp ? preset.stampText : undefined) ?? MOOD_CONFIGS[mood].defaultStamp,
    title: '',
  };
}

/** 按 `order` 升序返回精选榜单副本，保证 UI 展示顺序与数据契约一致。 */
export function getOrderedPresetDecks(): PresetDeck[] {
  return [...PRESET_DECKS]
    .sort((a, b) => a.order - b.order)
    .map((deck) => ({ ...deck, cards: [...deck.cards] }));
}

/** 从预设套组初始化一张完整看板；默认暖纸杂志主题。 */
export function createBoardFromDeck(deckId: string, year: number = new Date().getFullYear()): AnnualBoard {
  const deck = PRESET_DECKS.find((item) => item.id === deckId);
  if (!deck) {
    throw new Error(`未知的预设套组：${deckId}`);
  }

  const cards: SuperlativeCard[] = deck.cards.map((card, index) => ({
    ...card,
    id: safeRandomId(),
    order: index,
    title: '',
  }));

  return {
    id: safeRandomId(),
    year,
    deckId: deck.id,
    boardTitle: `${year} · ${deck.name}`,
    theme: 'editorial-paper',
    cards,
    updatedAt: Date.now(),
  };
}

/** “帮我想一个之最”随机灵感生成器，可排除已经用过的评价词。 */
export function getRandomSuperlativeIdea(excludeModifiers: string[] = []): {
  modifier: string;
  entityType: EntityType;
  mood: MoodCategory;
  reason: string;
} {
  const excluded = new Set((excludeModifiers ?? []).map(stripZui));
  const pool = MODIFIER_PRESETS.filter(
    (preset) => !excluded.has(stripZui(preset.label)) && !excluded.has(stripZui(preset.displayLabel)),
  );
  const preset = pickOne(pool.length > 0 ? pool : MODIFIER_PRESETS);
  const entityType = pickOne(preset.suggestedEntities);
  const moodConfig = MOOD_CONFIGS[preset.mood];
  const entityLabel = ENTITY_SCHEMAS[entityType]?.label ?? '事物';

  return {
    modifier: preset.label,
    entityType,
    mood: preset.mood,
    reason: `「${preset.displayLabel}的${entityLabel}」属于${moodConfig.label}，${moodConfig.description}`,
  };
}
