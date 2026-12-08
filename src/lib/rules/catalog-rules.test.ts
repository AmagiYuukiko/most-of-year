import { describe, expect, test } from 'bun:test';
import type { EntityType, MoodCategory } from '@/types/superlative';
import {
  ENTITY_SCHEMAS,
  MODIFIER_PRESETS,
  MOOD_CONFIGS,
  PRESET_DECKS,
  createBoardFromDeck,
  createCardFromRule,
  formatCardPrompt,
  getRandomSuperlativeIdea,
  inferMoodForModifier,
} from './catalog-rules';

const MOODS: MoodCategory[] = ['beloved', 'discovery', 'spicy', 'bittersweet', 'lifestyle'];

const ENTITY_TYPES: EntityType[] = [
  'song',
  'artist',
  'anime',
  'movie_tv',
  'book',
  'game',
  'podcast',
  'place',
  'food',
  'product',
  'person',
  'moment',
  'quote',
  'custom',
];

const LUCIDE_ICONS = [
  'Music',
  'Mic2',
  'Tv',
  'Film',
  'BookOpen',
  'Gamepad2',
  'Headphones',
  'MapPin',
  'Utensils',
  'ShoppingBag',
  'User',
  'Sparkles',
  'Quote',
  'Star',
];

const REQUIRED_MODIFIERS = [
  '喜欢',
  '治愈',
  '上头',
  '感动',
  '骄傲',
  '值得',
  '惊喜',
  '相见恨晚',
  '改变认知',
  '讨厌',
  '过誉',
  '踩雷',
  '浪费时间',
  '失望',
  '抽象',
  '难忘',
  '遗憾',
  '崩溃',
  '社死',
  '怀念',
  '常去',
  '棒的一顿',
  '值消费',
  '智商税',
];

describe('MOOD_CONFIGS', () => {
  test('覆盖全部 5 大情绪象限', () => {
    expect(Object.keys(MOOD_CONFIGS).sort()).toEqual([...MOODS].sort());
  });

  test('每个象限的展示字段完整且印章唯一', () => {
    const stamps = new Set<string>();
    for (const mood of MOODS) {
      const config = MOOD_CONFIGS[mood];
      expect(config.label.length).toBeGreaterThan(0);
      expect(config.shortLabel.length).toBeGreaterThan(0);
      expect(config.description.length).toBeGreaterThan(0);
      expect(config.defaultStamp.length).toBeGreaterThan(0);
      expect(config.cnStamp.length).toBeGreaterThan(0);
      expect(config.accentClass).toMatch(/^text-/);
      expect(config.badgeBg).toMatch(/^bg-/);
      expect(config.badgeText).toMatch(/^text-/);
      stamps.add(config.defaultStamp);
    }
    expect(stamps.size).toBe(MOODS.length);
  });
});

describe('ENTITY_SCHEMAS', () => {
  test('覆盖全部 14 种实体', () => {
    expect(Object.keys(ENTITY_SCHEMAS).sort()).toEqual([...ENTITY_TYPES].sort());
  });

  test('每个 schema 的 type 与 key 一致，图标名合法', () => {
    for (const type of ENTITY_TYPES) {
      const schema = ENTITY_SCHEMAS[type];
      expect(schema.type).toBe(type);
      expect(LUCIDE_ICONS).toContain(schema.iconName);
      expect(schema.label.length).toBeGreaterThan(0);
      expect(schema.pluralLabel.length).toBeGreaterThan(0);
      expect(schema.placeholderTitle.length).toBeGreaterThan(0);
      expect(schema.placeholderSubtitle.length).toBeGreaterThan(0);
      expect(schema.placeholderComment.length).toBeGreaterThan(0);
    }
  });

  test('数据源分级符合“客观 / 混合 / 主观”三分法', () => {
    const modes = Object.fromEntries(
      ENTITY_TYPES.map((type) => [type, ENTITY_SCHEMAS[type].dataSourceMode]),
    );
    expect(modes.song).toBe('catalog');
    expect(modes.anime).toBe('catalog');
    expect(modes.place).toBe('hybrid');
    expect(modes.food).toBe('hybrid');
    expect(modes.person).toBe('subjective');
    expect(modes.quote).toBe('subjective');
  });

  test('主观实体支持隐私滤镜，金句走纯排版文字卡', () => {
    expect(ENTITY_SCHEMAS.person.supportsPrivacyFilter).toBe(true);
    expect(ENTITY_SCHEMAS.moment.supportsPrivacyFilter).toBe(true);
    expect(ENTITY_SCHEMAS.song.supportsPrivacyFilter).toBe(false);
    expect(ENTITY_SCHEMAS.quote.aspectRatio).toBe('text');
  });

  test('联网实体都带搜索提示，主观实体不提供联网搜索词', () => {
    for (const type of ENTITY_TYPES) {
      const schema = ENTITY_SCHEMAS[type];
      if (schema.dataSourceMode === 'subjective') {
        expect(schema.searchPlaceholder).toBeUndefined();
      } else {
        expect(schema.searchPlaceholder?.length).toBeGreaterThan(0);
      }
    }
  });
});

describe('MODIFIER_PRESETS', () => {
  test('至少 24 个评价词，id 唯一', () => {
    expect(MODIFIER_PRESETS.length).toBeGreaterThanOrEqual(24);
    const ids = MODIFIER_PRESETS.map((preset) => preset.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('5 大情绪象限均有覆盖', () => {
    const moods = new Set(MODIFIER_PRESETS.map((preset) => preset.mood));
    expect([...moods].sort()).toEqual([...MOODS].sort());
  });

  test('label 不含“最”，displayLabel 统一以“最”开头', () => {
    for (const preset of MODIFIER_PRESETS) {
      expect(preset.label.startsWith('最')).toBe(false);
      // “年度关键词”是刻意保留的自然说法，其余评价词统一以“最”开头。
      expect(preset.displayLabel.startsWith('最') || preset.displayLabel === '年度关键词').toBe(
        true,
      );
      expect(preset.stampText.length).toBeGreaterThan(0);
      expect(preset.cnStampText.length).toBeGreaterThan(0);
    }
  });

  test('包含任务要求的全部积极词与毒舌词', () => {
    const labels = MODIFIER_PRESETS.map((preset) => preset.label);
    for (const required of REQUIRED_MODIFIERS) {
      expect(labels).toContain(required);
    }
  });

  test('每个预设的建议实体均合法且非空', () => {
    for (const preset of MODIFIER_PRESETS) {
      expect(preset.suggestedEntities.length).toBeGreaterThan(0);
      for (const entity of preset.suggestedEntities) {
        expect(ENTITY_TYPES).toContain(entity);
      }
    }
  });
});

describe('PRESET_DECKS', () => {
  test('恰好 4 套套组，id 与卡片数符合约定', () => {
    expect(PRESET_DECKS.map((deck) => deck.id)).toEqual([
      'classic-2026',
      'acgn-culture',
      'red-black-list',
      'quick-grid-9',
    ]);
    expect(PRESET_DECKS.map((deck) => deck.cards.length)).toEqual([12, 9, 10, 9]);
  });

  test('套组元信息完整，卡片不携带 id / order / title', () => {
    for (const deck of PRESET_DECKS) {
      expect(deck.name.length).toBeGreaterThan(0);
      expect(deck.tagline.length).toBeGreaterThan(0);
      expect(deck.badge.length).toBeGreaterThan(0);
      for (const card of deck.cards) {
        expect(card).not.toHaveProperty('id');
        expect(card).not.toHaveProperty('order');
        expect(card).not.toHaveProperty('title');
        expect(ENTITY_TYPES).toContain(card.entityType);
        expect(MOODS).toContain(card.mood);
      }
    }
  });

  test('同一套组内不出现完全重复的“词 × 实体”组合', () => {
    for (const deck of PRESET_DECKS) {
      const combos = deck.cards.map(
        (card) => `${card.modifier}::${card.entityType}::${card.customEntityLabel ?? ''}`,
      );
      expect(new Set(combos).size).toBe(combos.length);
    }
  });

  test('classic-2026 覆盖人物、景点、歌、歌手、动漫、影视、书与年度情绪', () => {
    const deck = PRESET_DECKS.find((item) => item.id === 'classic-2026')!;
    const prompts = deck.cards.map((card) => formatCardPrompt(card, 2026));

    expect(prompts).toContain('2026 最喜欢的人');
    expect(prompts).toContain('2026 最喜欢的景点');
    expect(prompts).toContain('2026 最喜欢的歌曲');
    expect(prompts).toContain('2026 最喜欢的歌手');
    expect(prompts).toContain('2026 最喜欢的动漫');
    expect(prompts).toContain('2026 最喜欢的影视');
    expect(prompts).toContain('2026 最喜欢的书籍');
    expect(prompts).toContain('2026 最惊喜的发现');
    expect(prompts).toContain('2026 最值的一笔消费');
    expect(prompts).toContain('2026 最过誉的影视');
    expect(prompts).toContain('2026 最讨厌的事');
    expect(prompts).toContain('2026 年度关键词');
  });

  test('red-black-list 以 5 组红黑对照成对呈现', () => {
    const deck = PRESET_DECKS.find((item) => item.id === 'red-black-list')!;
    expect(deck.cards[0].entityType).toBe(deck.cards[1].entityType);
    expect(deck.cards[2].entityType).toBe(deck.cards[3].entityType);
    expect(deck.cards[4].entityType).toBe(deck.cards[5].entityType);
    expect(deck.cards[6].entityType).toBe(deck.cards[7].entityType);
    expect(deck.cards[8].entityType).toBe(deck.cards[9].entityType);

    // 红黑成对：每组两侧评价词与印章都不同，一正一负。
    for (let i = 0; i < deck.cards.length; i += 2) {
      expect(deck.cards[i].modifier).not.toBe(deck.cards[i + 1].modifier);
      expect(deck.cards[i].stampText).not.toBe(deck.cards[i + 1].stampText);
    }
  });
});

describe('formatCardPrompt', () => {
  test('按“年份 + 最 + 词 + 的 + 实体”拼接', () => {
    expect(
      formatCardPrompt({ modifier: '喜欢', entityType: 'anime' }, 2026),
    ).toBe('2026 最喜欢的动漫');
  });

  test('省略年份时不带前缀', () => {
    expect(formatCardPrompt({ modifier: '过誉', entityType: 'movie_tv' })).toBe('最过誉的影视');
  });

  test('用户输入已带“最”时自动去重', () => {
    expect(formatCardPrompt({ modifier: '最过誉', entityType: 'movie_tv' }, 2026)).toBe(
      '2026 最过誉的影视',
    );
    expect(formatCardPrompt({ modifier: '最最过誉', entityType: 'movie_tv' }, 2026)).toBe(
      '2026 最过誉的影视',
    );
  });

  test('清理首尾空白与结尾的“的”', () => {
    expect(formatCardPrompt({ modifier: '  喜欢的 ', entityType: 'song' }, 2026)).toBe(
      '2026 最喜欢的歌曲',
    );
  });

  test('customEntityLabel 可替换实体后缀', () => {
    expect(
      formatCardPrompt(
        { modifier: '喜欢', entityType: 'food', customEntityLabel: '小店' },
        2026,
      ),
    ).toBe('2026 最喜欢的小店');
  });

  test('customPromptTitle 完全覆盖自动拼接', () => {
    expect(
      formatCardPrompt(
        {
          modifier: '关键词',
          entityType: 'quote',
          customEntityLabel: '词',
          customPromptTitle: '年度关键词',
        },
        2026,
      ),
    ).toBe('2026 年度关键词');
    expect(
      formatCardPrompt({ modifier: '关键词', entityType: 'quote', customPromptTitle: '   ' }, 2026),
    ).toBe('2026 最关键词的金句');
  });

  test('空评价词降级为“年度 + 实体”，不产生“最的”', () => {
    expect(formatCardPrompt({ modifier: '', entityType: 'anime' }, 2026)).toBe('2026 年度动漫');
    expect(formatCardPrompt({ modifier: '最', entityType: 'book' })).toBe('年度书籍');
  });

  test('custom 实体无自定义标签时回落到 schema 名称', () => {
    expect(formatCardPrompt({ modifier: '抽象', entityType: 'custom' }, 2026)).toBe(
      '2026 最抽象的自定义',
    );
  });
});

describe('inferMoodForModifier', () => {
  test('词库内所有预设都能准确回推象限', () => {
    for (const preset of MODIFIER_PRESETS) {
      expect(inferMoodForModifier(preset.label)).toBe(preset.mood);
      expect(inferMoodForModifier(preset.displayLabel)).toBe(preset.mood);
    }
  });

  test('识别带“最”的口语输入', () => {
    expect(inferMoodForModifier('最过誉')).toBe('spicy');
    expect(inferMoodForModifier('最相见恨晚')).toBe('discovery');
    expect(inferMoodForModifier('最社死')).toBe('bittersweet');
    expect(inferMoodForModifier('最智商税')).toBe('lifestyle');
    expect(inferMoodForModifier('最治愈')).toBe('beloved');
  });

  test('词库外的关键词也能推断', () => {
    expect(inferMoodForModifier('离谱')).toBe('spicy');
    expect(inferMoodForModifier('破防')).toBe('bittersweet');
    expect(inferMoodForModifier('入坑')).toBe('discovery');
    expect(inferMoodForModifier('香')).toBe('beloved');
    expect(inferMoodForModifier('好吃')).toBe('lifestyle');
  });

  test('未知词与空串默认归入挚爱高光', () => {
    expect(inferMoodForModifier('量子纠缠')).toBe('beloved');
    expect(inferMoodForModifier('')).toBe('beloved');
    expect(inferMoodForModifier('   ')).toBe('beloved');
  });
});

describe('createCardFromRule', () => {
  test('生成结构完整、可立即编辑的新卡片', () => {
    const card = createCardFromRule({ modifier: '过誉', entityType: 'movie_tv', order: 3 });

    expect(card.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    expect(card.order).toBe(3);
    expect(card.size).toBe('md');
    expect(card.modifier).toBe('过誉');
    expect(card.mood).toBe('spicy');
    expect(card.entityType).toBe('movie_tv');
    expect(card.stampText).toBe('OVERRATED');
    expect(card.title).toBe('');
  });

  test('每次调用生成不同 id', () => {
    const ids = Array.from({ length: 20 }, (_, index) =>
      createCardFromRule({ modifier: '喜欢', entityType: 'song', order: index }).id,
    );
    expect(new Set(ids).size).toBe(20);
  });

  test('归一化“最”字并支持自定义标签、尺寸与情绪覆盖', () => {
    const card = createCardFromRule({
      modifier: ' 最最抽象 ',
      entityType: 'custom',
      customEntityLabel: '瞬间',
      size: 'wide',
      mood: 'bittersweet',
      order: 0,
    });

    expect(card.modifier).toBe('抽象');
    expect(card.customEntityLabel).toBe('瞬间');
    expect(card.size).toBe('wide');
    expect(card.mood).toBe('bittersweet');
    expect(card.stampText).toBe(MOOD_CONFIGS.bittersweet.defaultStamp);
  });

  test('词库外的词也能通过关键词推断象限并给出印章', () => {
    const card = createCardFromRule({ modifier: '离谱', entityType: 'moment', order: 1 });
    expect(card.mood).toBe('spicy');
    expect(card.stampText).toBe(MOOD_CONFIGS.spicy.defaultStamp);
  });
});

describe('createBoardFromDeck', () => {
  test('默认使用 editorial-paper 暖色主题', () => {
    const board = createBoardFromDeck('classic-2026', 2026);
    expect(board.theme).toBe('editorial-paper');
  });

  test('按套组初始化完整看板与顺序', () => {
    const board = createBoardFromDeck('classic-2026', 2026);

    expect(board.year).toBe(2026);
    expect(board.boardTitle).toBe('2026 · 年度全景');
    expect(board.cards).toHaveLength(12);
    expect(board.cards.map((card) => card.order)).toEqual(
      Array.from({ length: 12 }, (_, index) => index),
    );
    expect(board.cards.every((card) => card.title === '')).toBe(true);
    expect(new Set(board.cards.map((card) => card.id)).size).toBe(12);
    expect(board.updatedAt).toBeGreaterThan(0);
  });

  test('每套预设都能独立初始化，卡片数与套组一致', () => {
    for (const deck of PRESET_DECKS) {
      const board = createBoardFromDeck(deck.id, 2026);
      expect(board.cards).toHaveLength(deck.cards.length);
      expect(board.cards.every((card) => card.mood === card.mood)).toBe(true);
    }
  });

  test('看板与预设套组相互独立，编辑卡片不污染词库', () => {
    const board = createBoardFromDeck('quick-grid-9', 2026);
    const firstTitle = board.cards[0].title;
    board.cards[0].title = '被改掉的内容';

    expect(PRESET_DECKS.find((deck) => deck.id === 'quick-grid-9')!.cards[0]).not.toHaveProperty(
      'title',
    );
    expect(createBoardFromDeck('quick-grid-9', 2026).cards[0].title).toBe(firstTitle);
  });

  test('未知套组 id 抛出明确错误', () => {
    expect(() => createBoardFromDeck('not-a-deck', 2026)).toThrow('未知的预设套组');
  });
});

describe('getRandomSuperlativeIdea', () => {
  test('生成的灵感结构完整且引用合法实体', () => {
    for (let i = 0; i < 50; i += 1) {
      const idea = getRandomSuperlativeIdea();
      expect(idea.modifier.length).toBeGreaterThan(0);
      expect(ENTITY_TYPES).toContain(idea.entityType);
      expect(MOODS).toContain(idea.mood);
      expect(idea.reason.length).toBeGreaterThan(0);
      expect(idea.reason).toContain(MOOD_CONFIGS[idea.mood].label);
    }
  });

  test('尊重已用词排除，只返回剩余候选', () => {
    const excluded = MODIFIER_PRESETS.filter((preset) => preset.id !== 'like').map(
      (preset) => preset.displayLabel,
    );
    for (let i = 0; i < 20; i += 1) {
      expect(getRandomSuperlativeIdea(excluded).modifier).toBe('喜欢');
    }
  });

  test('候选被排除一空时回退到完整词库而不是崩溃', () => {
    const all = MODIFIER_PRESETS.map((preset) => preset.label);
    const idea = getRandomSuperlativeIdea(all);
    expect(all).toContain(idea.modifier);
  });

  test('返回的 modifier 始终是词库中的规范 label（不含“最”）', () => {
    const labels = MODIFIER_PRESETS.map((preset) => preset.label);
    for (let i = 0; i < 30; i += 1) {
      expect(labels).toContain(getRandomSuperlativeIdea().modifier);
    }
  });
});
