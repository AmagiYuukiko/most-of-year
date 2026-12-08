'use client';

import { create } from 'zustand';
import type {
  AnnualBoard,
  BoardExportPayload,
  CardSize,
  MoodCategory,
  SeasonalThemeId,
  SuperlativeCard,
  ThemeId,
} from '@/types/superlative';
import {
  PRESET_DECKS,
  createBoardFromDeck,
  createCardFromRule,
  safeRandomId,
} from '@/lib/rules/catalog-rules';
import {
  buildExportPayload,
  deleteLocalImageBlob,
  getLastActiveYear,
  getMetaValue,
  listSavedYears,
  loadAllLocalImages,
  loadBoardByYear,
  probeStorageWritable,
  sanitizeExportPayload,
  saveBoard,
  saveLocalImageBlob,
  setActiveYearMeta,
  setMetaValue,
} from '@/lib/storage/db';

const DEFAULT_YEAR = Math.max(2026, new Date().getFullYear());

interface BoardState {
  board: AnnualBoard | null;
  savedYears: number[];
  localImages: Record<string, string>;
  activeCardId: string | null;
  activeMoodFilter: MoodCategory | 'all';
  isHydrated: boolean;
  needsOnboarding: boolean;
  guideDismissed: boolean;
  seasonalTheme: SeasonalThemeId;
  storageStatus: 'ok' | 'degraded';
  toastMessage: string | null;
  canUndo: boolean;
  lastSnapshot: AnnualBoard | null;

  // Lifecycle & Onboarding
  hydrate: () => Promise<void>;
  completeOnboarding: (params: {
    deckId: string;
    authorName?: string;
    year?: number;
    loadDemo?: boolean;
  }) => void;
  reopenOnboarding: () => void;
  cancelOnboarding: () => void;
  dismissGuide: () => void;
  toggleSeasonalTheme: () => void;
  setSeasonalTheme: (seasonal: SeasonalThemeId) => void;
  flushPersist: () => Promise<void>;
  showToast: (msg: string, opts?: { allowUndo?: boolean }) => void;
  clearToast: () => void;
  undoLastBoardChange: () => void;

  // Board-level actions
  switchYear: (year: number) => Promise<void>;
  setTheme: (theme: ThemeId) => void;
  updateBoardMeta: (patch: Partial<Pick<AnnualBoard, 'boardTitle' | 'authorName' | 'bio'>>) => void;
  applyDeck: (deckId: string, mode: 'replace' | 'append') => void;
  loadShowcaseDemo: () => void;
  clearFilledContents: () => void;

  // Card-level actions
  setActiveCardId: (id: string | null) => void;
  setActiveMoodFilter: (filter: MoodCategory | 'all') => void;
  addCardFromRule: (params: {
    modifier: string;
    entityType: SuperlativeCard['entityType'];
    mood?: MoodCategory;
    customEntityLabel?: string;
    size?: CardSize;
    openEditor?: boolean;
  }) => void;
  commitDraftCard: (
    draft: SuperlativeCard,
    pendingImages?: Record<string, string>,
  ) => Promise<void>;
  updateCard: (id: string, patch: Partial<SuperlativeCard>) => void;
  deleteCard: (id: string) => void;
  cycleCardSize: (id: string) => void;
  reorderCards: (activeId: string, overId: string) => void;
  moveCardStep: (id: string, direction: 'up' | 'down') => void;

  // Local image & backup
  attachLocalImage: (cardId: string, dataUrl: string) => Promise<boolean>;
  removeCardImage: (cardId: string) => void;
  exportBackup: () => Promise<BoardExportPayload | null>;
  importBackup: (rawPayload: unknown) => Promise<boolean>;
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;
let persistTimer: ReturnType<typeof setTimeout> | null = null;
let pendingBoardToSave: AnnualBoard | null = null;

function schedulePersist(
  board: AnnualBoard,
  set: (partial: Partial<BoardState>) => void,
  immediate = false,
) {
  const updated: AnnualBoard = { ...board, updatedAt: Date.now() };
  set({ board: updated });
  pendingBoardToSave = updated;

  const commit = async () => {
    const target = pendingBoardToSave;
    pendingBoardToSave = null;
    if (!target) return;
    const ok = await saveBoard(target);
    if (!ok) {
      set({ storageStatus: 'degraded' });
    }
  };

  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }

  if (immediate) {
    void commit();
  } else {
    persistTimer = setTimeout(() => {
      persistTimer = null;
      void commit();
    }, 320);
  }
}

export const useBoardStore = create<BoardState>((set, get) => ({
  board: null,
  savedYears: [DEFAULT_YEAR],
  localImages: {},
  activeCardId: null,
  activeMoodFilter: 'all',
  isHydrated: false,
  needsOnboarding: false,
  guideDismissed: false,
  seasonalTheme: 'christmas-snow',
  storageStatus: 'ok',
  toastMessage: null,
  canUndo: false,
  lastSnapshot: null,

  showToast: (msg, opts) => {
    if (toastTimer) clearTimeout(toastTimer);
    const allowUndo = Boolean(opts?.allowUndo && get().lastSnapshot);
    set({ toastMessage: msg, canUndo: allowUndo });
    toastTimer = setTimeout(() => {
      set({ toastMessage: null, canUndo: false });
    }, allowUndo ? 7500 : 3000);
  },

  clearToast: () => set({ toastMessage: null, canUndo: false }),

  flushPersist: async () => {
    if (persistTimer) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }
    const target = pendingBoardToSave;
    pendingBoardToSave = null;
    if (target) {
      const ok = await saveBoard(target);
      if (!ok) set({ storageStatus: 'degraded' });
    }
  },

  undoLastBoardChange: () => {
    const snapshot = get().lastSnapshot;
    if (!snapshot) return;
    schedulePersist(snapshot, set, true);
    set({ lastSnapshot: null, canUndo: false, activeCardId: null });
    get().showToast('已撤销刚才的操作，恢复原看板内容');
  },

  hydrate: async () => {
    if (get().isHydrated) return;
    try {
      const [writable, lastYear, savedYears, localImages, onboardedMeta, guideMeta, seasonalMeta] =
        await Promise.all([
          probeStorageWritable(),
          getLastActiveYear(),
          listSavedYears(),
          loadAllLocalImages(),
          getMetaValue('onboarded'),
          getMetaValue('guideDismissed'),
          getMetaValue('seasonalTheme'),
        ]);

      const targetYear = lastYear ?? DEFAULT_YEAR;
      const existingBoard = await loadBoardByYear(targetYear);
      const hasAnyFilled = Boolean(
        existingBoard?.cards.some((c) => c.title.trim().length > 0),
      );
      const hasOnboarded = onboardedMeta === 1 || hasAnyFilled;

      let board = existingBoard;
      if (!board) {
        board = createBoardFromDeck('classic-2026', targetYear);
        board.boardTitle = `${targetYear} · 我的年度之最`;
        board.bio = '把这一年爱过的、去过的、单曲循环和忍无可忍的，都诚实存进这本特刊。';
      }

      const seasonalTheme: SeasonalThemeId =
        seasonalMeta === 'none' ? 'none' : 'christmas-snow';

      const yearsSet = new Set<number>([DEFAULT_YEAR, DEFAULT_YEAR - 1, targetYear, ...savedYears]);
      set({
        board,
        savedYears: Array.from(yearsSet).sort((a, b) => b - a),
        localImages,
        needsOnboarding: !hasOnboarded,
        guideDismissed: guideMeta === 1,
        seasonalTheme,
        storageStatus: writable ? 'ok' : 'degraded',
        isHydrated: true,
      });
    } catch (err) {
      console.warn('[store] hydrate fallback', err);
      const fallback = createBoardFromDeck('classic-2026', DEFAULT_YEAR);
      fallback.boardTitle = `${DEFAULT_YEAR} · 我的年度之最`;
      fallback.bio = '把这一年爱过的、去过的、单曲循环和忍无可忍的，都诚实存进这本特刊。';
      set({
        board: fallback,
        savedYears: [DEFAULT_YEAR, DEFAULT_YEAR - 1],
        localImages: {},
        needsOnboarding: true,
        guideDismissed: false,
        seasonalTheme: 'christmas-snow',
        storageStatus: 'degraded',
        isHydrated: true,
      });
    }
  },

  completeOnboarding: ({ deckId, authorName, year, loadDemo }) => {
    const current = get().board;
    const targetYear = year ?? current?.year ?? DEFAULT_YEAR;
    const currentTheme = current?.theme ?? 'editorial-paper';
    const deck = PRESET_DECKS.find((d) => d.id === deckId) ?? PRESET_DECKS[0]!;
    const cleanName = authorName?.trim() || undefined;

    if (current && current.cards.some((c) => c.title.trim().length > 0)) {
      set({ lastSnapshot: current });
    }

    const fresh = createBoardFromDeck(deck.id, targetYear);
    fresh.theme = currentTheme;
    fresh.authorName = cleanName;
    const deckSuffix = deck.name.replace(/^我的\s*/, '');
    fresh.boardTitle = cleanName
      ? `${targetYear} · ${cleanName}的${/^[A-Za-z0-9]/.test(deckSuffix) ? ' ' : ''}${deckSuffix}`
      : `${targetYear} · ${deck.name}`;
    fresh.bio = deck.tagline;

    void setMetaValue('onboarded', 1);
    schedulePersist(fresh, set, true);
    const yearsSet = new Set<number>([...get().savedYears, targetYear]);
    set({
      needsOnboarding: false,
      savedYears: Array.from(yearsSet).sort((a, b) => b - a),
      activeCardId: null,
      activeMoodFilter: 'all',
    });

    if (loadDemo) {
      get().loadShowcaseDemo();
    } else {
      get().showToast(`已开启「${deck.name}」，点击任意卡片即可搜图或填写`, {
        allowUndo: Boolean(get().lastSnapshot),
      });
    }
  },

  reopenOnboarding: () => {
    set({ needsOnboarding: true, activeCardId: null });
  },

  cancelOnboarding: () => {
    set({ needsOnboarding: false });
    void setMetaValue('onboarded', 1);
  },

  dismissGuide: () => {
    set({ guideDismissed: true });
    void setMetaValue('guideDismissed', 1);
  },

  setSeasonalTheme: (seasonal) => {
    set({ seasonalTheme: seasonal });
    void setMetaValue('seasonalTheme', seasonal);
  },

  toggleSeasonalTheme: () => {
    const next: SeasonalThemeId =
      get().seasonalTheme === 'christmas-snow' ? 'none' : 'christmas-snow';
    set({ seasonalTheme: next });
    void setMetaValue('seasonalTheme', next);
    get().showToast(
      next === 'christmas-snow' ? '❄️ 已开启圣诞初雪季节氛围' : '已关闭飘雪氛围',
    );
  },

  switchYear: async (year) => {
    await get().flushPersist();
    const existing = await loadBoardByYear(year);
    const currentTheme = get().board?.theme ?? 'editorial-paper';
    const currentAuthor = get().board?.authorName;
    let nextBoard = existing;
    if (!nextBoard) {
      nextBoard = createBoardFromDeck('classic-2026', year);
      nextBoard.boardTitle = currentAuthor
        ? `${year} · ${currentAuthor} 的年度之最`
        : `${year} · 我的年度之最`;
      nextBoard.authorName = currentAuthor;
      nextBoard.bio = `记录 ${year} 年最值得纪念与吐槽的一切。`;
      nextBoard.theme = currentTheme;
      const ok = await saveBoard(nextBoard);
      if (!ok) set({ storageStatus: 'degraded' });
    } else {
      await setActiveYearMeta(year);
    }

    const yearsSet = new Set<number>([...get().savedYears, year]);
    set({
      board: nextBoard,
      savedYears: Array.from(yearsSet).sort((a, b) => b - a),
      activeCardId: null,
      activeMoodFilter: 'all',
    });
    get().showToast(`已切换到 ${year} 年度特刊`);
  },

  setTheme: (theme) => {
    const board = get().board;
    if (!board) return;
    schedulePersist({ ...board, theme }, set, true);
  },

  updateBoardMeta: (patch) => {
    const board = get().board;
    if (!board) return;
    schedulePersist({ ...board, ...patch }, set, false);
  },

  applyDeck: (deckId, mode) => {
    const current = get().board;
    if (!current) return;
    const deck = PRESET_DECKS.find((d) => d.id === deckId);
    const fresh = createBoardFromDeck(deckId, current.year);
    if (mode === 'replace') {
      set({ lastSnapshot: current });
      const deckSuffix = deck ? deck.name.replace(/^我的\s*/, '') : '';
      const next: AnnualBoard = {
        ...fresh,
        id: current.id,
        theme: current.theme,
        authorName: current.authorName,
        boardTitle: current.authorName && deck
          ? `${current.year} · ${current.authorName}的${/^[A-Za-z0-9]/.test(deckSuffix) ? ' ' : ''}${deckSuffix}`
          : fresh.boardTitle,
        bio: deck?.tagline ?? current.bio,
      };
      schedulePersist(next, set, true);
      set({ activeCardId: null, activeMoodFilter: 'all', needsOnboarding: false });
      void setMetaValue('onboarded', 1);
      get().showToast(`已切换榜单：${deck?.name ?? fresh.boardTitle}`, { allowUndo: true });
    } else {
      const baseOrder = current.cards.length;
      const appended = fresh.cards.map((c, idx) => ({ ...c, order: baseOrder + idx }));
      schedulePersist({ ...current, cards: [...current.cards, ...appended] }, set, true);
      get().showToast(`已追加「${deck?.name ?? '新套组'}」${appended.length} 张卡片`);
    }
  },

  loadShowcaseDemo: () => {
    const current = get().board;
    if (!current) return;
    set({ lastSnapshot: current });

    const demo = createBoardFromDeck('classic-2026', current.year);
    const demoEntries: Array<{
      title: string;
      subtitle?: string;
      comment: string;
      rating?: number;
      tags?: string[];
    }> = [
      {
        title: '一起吃夜宵的好朋友',
        subtitle: '随时能摇出来的饭搭子',
        comment: '谢谢你在最忙的十月，凌晨一点还愿意陪我在路边喝热豆浆。',
        rating: 5,
        tags: ['年度MVP', '情绪价值拉满'],
      },
      {
        title: '京都鸭川的黄昏',
        subtitle: '日本 · 2026.05',
        comment: '坐在河岸台阶上吹晚风发呆两小时，什么计划都没做却最治愈。',
        rating: 5,
        tags: ['想再去一次'],
      },
      {
        title: '晴天',
        subtitle: '周杰伦 · 叶惠美',
        comment: '绕了一大圈，耳机里单曲循环次数最多的还是老朋友。',
        rating: 5,
      },
      {
        title: '宇多田光',
        subtitle: 'J-Pop / R&B',
        comment: '通勤地铁和深夜加班时的精神保护罩。',
        rating: 5,
      },
      {
        title: '葬送的芙莉莲',
        subtitle: 'TV 动画 · 奇幻 / 治愈',
        comment: '把漫长的时间讲得温柔又克制，每一集都像秋日午后的阳光。',
        rating: 5,
        tags: ['封神'],
      },
      {
        title: '沙丘 2',
        subtitle: '电影 · 丹尼斯·维伦纽瓦',
        comment: '大银幕声浪把人按在座椅里的两小时，真正的视听奇观。',
        rating: 5,
      },
      {
        title: '我与地坛',
        subtitle: '史铁生',
        comment: '每次觉得焦虑内耗，翻开几页就能慢慢安静下来。',
        rating: 5,
      },
      {
        title: '周末早起去菜市场',
        subtitle: '意外的新生活仪式',
        comment: '原来早上八点刚出炉的烧饼和带露水的青菜，比熬夜刷手机爽一万倍。',
        tags: ['真香'],
      },
      {
        title: '人体工学午睡枕',
        subtitle: '¥149 · 办公室续命神器',
        comment: '花得最值的一笔小钱，拯救了全年颈椎。',
        rating: 5,
      },
      {
        title: '某部营销满天飞的网红大片',
        subtitle: '院线电影 · 期望越高失望越大',
        comment: '预告片把最好看的三分钟全剪完了，正片坐如针毡。',
        rating: 2,
        tags: ['过誉预警'],
      },
      {
        title: '永远开不完的无意义对齐会',
        subtitle: '工作日日常消耗',
        comment: '本来三句话能在聊天窗口说清的事，非要拉八个人开一小时。',
        rating: 1,
        tags: ['退退退'],
      },
      {
        title: '「松弛地认真生活」',
        subtitle: '2026 年度关键词',
        comment: '允许偶尔摆烂，但对真正在乎的人和事依然全情投入。',
      },
    ];

    const populatedCards = demo.cards.map((card, idx) => {
      const sample = demoEntries[idx];
      if (!sample) return card;
      return {
        ...card,
        title: sample.title,
        subtitle: sample.subtitle,
        comment: sample.comment,
        rating: sample.rating,
        tags: sample.tags,
      };
    });

    const author = current.authorName?.trim();
    schedulePersist(
      {
        ...current,
        deckId: 'classic-2026',
        boardTitle: author
          ? `${current.year} · ${author} 的年度之最`
          : `${current.year} · 我的年度之最`,
        authorName: author || undefined,
        bio: '把这一年爱过的、去过的、单曲循环和忍无可忍的，都诚实存进这本特刊。',
        cards: populatedCards,
      },
      set,
      true,
    );
    set({ needsOnboarding: false });
    void setMetaValue('onboarded', 1);
    get().showToast('已载入示例灵感，点任意卡片可搜封面或修改', { allowUndo: true });
  },

  clearFilledContents: () => {
    const current = get().board;
    if (!current) return;
    set({ lastSnapshot: current });

    const cleared = current.cards.map((c) => ({
      ...c,
      title: '',
      subtitle: undefined,
      comment: undefined,
      rating: undefined,
      tags: undefined,
      image: undefined,
      catalogMeta: undefined,
    }));
    schedulePersist({ ...current, cards: cleared }, set, true);
    get().showToast('已清空所有卡片内容，保留当前版式', { allowUndo: true });
  },

  setActiveCardId: (id) => {
    if (id === null) {
      void get().flushPersist();
    }
    set({ activeCardId: id });
  },

  setActiveMoodFilter: (filter) => set({ activeMoodFilter: filter }),

  addCardFromRule: ({
    modifier,
    entityType,
    mood,
    customEntityLabel,
    size,
    openEditor = true,
  }) => {
    const board = get().board;
    if (!board) return;
    const newCard = createCardFromRule({
      modifier,
      entityType,
      mood,
      customEntityLabel,
      size: size ?? (entityType === 'quote' ? 'wide' : 'md'),
      order: board.cards.length,
    });
    schedulePersist({ ...board, cards: [...board.cards, newCard] }, set, true);
    set({
      activeMoodFilter: 'all',
      activeCardId: openEditor ? newCard.id : get().activeCardId,
    });
    get().showToast('已添加新卡片');
  },

  commitDraftCard: async (draft, pendingImages) => {
    const board = get().board;
    if (!board) return;

    const blobId = draft.image?.source === 'upload' ? draft.image.localBlobId : undefined;
    if (blobId && pendingImages?.[blobId]) {
      const dataUrl = pendingImages[blobId]!;
      const saved = await saveLocalImageBlob(blobId, dataUrl);
      if (!saved && get().storageStatus === 'ok') {
        set({ storageStatus: 'degraded' });
        get().showToast('浏览器本地存储空间不足，照片仅在当前页面临时展示，请尽快导出海报或 JSON 备份');
      }
      set({ localImages: { ...get().localImages, [blobId]: dataUrl } });
    }

    const cardToAppend: SuperlativeCard = {
      ...draft,
      order: board.cards.length,
    };
    schedulePersist({ ...board, cards: [...board.cards, cardToAppend] }, set, true);
    set({
      activeMoodFilter: 'all',
      activeCardId: null,
    });
    get().showToast('已保存并添加到看板');
  },

  updateCard: (id, patch) => {
    const board = get().board;
    if (!board) return;
    const nextCards = board.cards.map((c) => (c.id === id ? { ...c, ...patch } : c));
    schedulePersist({ ...board, cards: nextCards }, set, false);
  },

  deleteCard: (id) => {
    const board = get().board;
    if (!board) return;
    set({ lastSnapshot: board });
    const nextCards = board.cards
      .filter((c) => c.id !== id)
      .map((c, idx) => ({ ...c, order: idx }));
    schedulePersist({ ...board, cards: nextCards }, set, true);
    if (get().activeCardId === id) {
      set({ activeCardId: null });
    }
    get().showToast('已删除该卡片', { allowUndo: true });
  },

  cycleCardSize: (id) => {
    const board = get().board;
    if (!board) return;
    const nextCards = board.cards.map((c) =>
      c.id === id ? { ...c, size: c.size === 'wide' ? ('md' as const) : ('wide' as const) } : c,
    );
    schedulePersist({ ...board, cards: nextCards }, set, true);
  },

  reorderCards: (activeId, overId) => {
    const board = get().board;
    if (!board || activeId === overId) return;
    const oldIndex = board.cards.findIndex((c) => c.id === activeId);
    const newIndex = board.cards.findIndex((c) => c.id === overId);
    if (oldIndex < 0 || newIndex < 0) return;

    const next = [...board.cards];
    const [moved] = next.splice(oldIndex, 1);
    next.splice(newIndex, 0, moved);
    const normalized = next.map((c, idx) => ({ ...c, order: idx }));
    schedulePersist({ ...board, cards: normalized }, set, true);
  },

  moveCardStep: (id, direction) => {
    const board = get().board;
    if (!board) return;
    const idx = board.cards.findIndex((c) => c.id === id);
    if (idx < 0) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= board.cards.length) return;
    const next = [...board.cards];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    const normalized = next.map((c, i) => ({ ...c, order: i }));
    schedulePersist({ ...board, cards: normalized }, set, true);
  },

  attachLocalImage: async (cardId, dataUrl) => {
    const board = get().board;
    if (!board) return false;
    const existing = board.cards.find((c) => c.id === cardId);
    const oldBlobId = existing?.image?.localBlobId;
    const blobId = `img-${safeRandomId()}`;

    const saved = await saveLocalImageBlob(blobId, dataUrl);
    if (!saved && get().storageStatus === 'ok') {
      set({ storageStatus: 'degraded' });
      get().showToast('浏览器本地存储空间不足，照片仅在当前页面临时展示，请尽快导出海报或 JSON 备份');
    }

    const nextImages = { ...get().localImages, [blobId]: dataUrl };
    set({ localImages: nextImages });

    const nextCards = board.cards.map((c) =>
      c.id === cardId
        ? {
            ...c,
            image: {
              source: 'upload' as const,
              localBlobId: blobId,
              privacyFilter: c.image?.privacyFilter ?? 'none',
            },
          }
        : c,
    );
    schedulePersist({ ...board, cards: nextCards }, set, true);

    if (saved && oldBlobId) {
      const stillUsed = nextCards.some((c) => c.image?.localBlobId === oldBlobId);
      if (!stillUsed) {
        void deleteLocalImageBlob(oldBlobId);
      }
    }
    return saved;
  },

  removeCardImage: (cardId) => {
    const board = get().board;
    if (!board) return;
    const target = board.cards.find((c) => c.id === cardId);
    const oldBlobId = target?.image?.localBlobId;
    const nextCards = board.cards.map((c) =>
      c.id === cardId ? { ...c, image: undefined } : c,
    );
    schedulePersist({ ...board, cards: nextCards }, set, true);

    if (oldBlobId) {
      const stillUsed = nextCards.some((c) => c.image?.localBlobId === oldBlobId);
      if (!stillUsed) {
        void deleteLocalImageBlob(oldBlobId);
      }
    }
  },

  exportBackup: async () => {
    await get().flushPersist();
    const board = get().board;
    if (!board) return null;
    return buildExportPayload(board, get().localImages);
  },

  importBackup: async (rawPayload) => {
    const sanitized = sanitizeExportPayload(rawPayload);
    if (!sanitized) {
      get().showToast('导入失败：文件格式无效或已损坏，原看板未受影响');
      return false;
    }

    const current = get().board;
    if (current) {
      set({ lastSnapshot: current });
    }

    const mergedImages = { ...get().localImages };
    let allImagesSaved = true;
    for (const [id, dataUrl] of Object.entries(sanitized.embeddedImages)) {
      const ok = await saveLocalImageBlob(id, dataUrl);
      if (!ok) allImagesSaved = false;
      mergedImages[id] = dataUrl;
    }

    const boardSaved = await saveBoard(sanitized.board);
    if (!boardSaved || !allImagesSaved) {
      set({ storageStatus: 'degraded' });
    }

    void setMetaValue('onboarded', 1);
    const yearsSet = new Set<number>([...get().savedYears, sanitized.board.year]);
    set({
      board: sanitized.board,
      localImages: mergedImages,
      savedYears: Array.from(yearsSet).sort((a, b) => b - a),
      needsOnboarding: false,
      activeCardId: null,
      activeMoodFilter: 'all',
    });
    get().showToast(`已成功导入 ${sanitized.board.year} 年度备份`, { allowUndo: true });
    return true;
  },
}));
