'use client';

import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  AnnualBoard,
  BoardExportPayload,
  CardSize,
  EntityType,
  MoodCategory,
  PrivacyFilter,
  SuperlativeCard,
  ThemeId,
} from '@/types/superlative';
import {
  ENTITY_SCHEMAS,
  MOOD_CONFIGS,
  inferMoodForModifier,
  safeRandomId,
} from '@/lib/rules/catalog-rules';
import { THEMES } from '@/lib/themes';

interface YearMostDB extends DBSchema {
  boards: {
    key: number; // year, e.g. 2026
    value: AnnualBoard;
  };
  images: {
    key: string; // localBlobId
    value: {
      id: string;
      dataUrl: string;
      updatedAt: number;
    };
  };
  meta: {
    key: string;
    value: string | number;
  };
}

const DB_NAME = 'year-most-studio-db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<YearMostDB>> | null = null;

function getDb(): Promise<IDBPDatabase<YearMostDB>> {
  if (!dbPromise) {
    dbPromise = openDB<YearMostDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('boards')) {
          db.createObjectStore('boards');
        }
        if (!db.objectStoreNames.contains('images')) {
          db.createObjectStore('images', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta');
        }
      },
    });
  }
  return dbPromise;
}

/** 写入探针：检测当前浏览器（如 Safari 无痕/隐私模式）IndexedDB 是否可正常写入 */
export async function probeStorageWritable(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const db = await getDb();
    const token = Date.now();
    await db.put('meta', token, '__probe__');
    const readBack = await db.get('meta', '__probe__');
    return readBack === token;
  } catch {
    return false;
  }
}

export async function loadBoardByYear(year: number): Promise<AnnualBoard | undefined> {
  if (typeof window === 'undefined') return undefined;
  try {
    const db = await getDb();
    const raw = await db.get('boards', year);
    return raw ? sanitizeBoard(raw) : undefined;
  } catch (err) {
    console.warn('[storage] loadBoardByYear failed', err);
    return undefined;
  }
}

export async function saveBoard(board: AnnualBoard): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const db = await getDb();
    await db.put('boards', board, board.year);
    await db.put('meta', board.year, 'activeYear');
    return true;
  } catch (err) {
    console.warn('[storage] saveBoard failed', err);
    return false;
  }
}

export async function setActiveYearMeta(year: number): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const db = await getDb();
    await db.put('meta', year, 'activeYear');
    return true;
  } catch {
    return false;
  }
}

export async function listSavedYears(): Promise<number[]> {
  if (typeof window === 'undefined') return [];
  try {
    const db = await getDb();
    const keys = await db.getAllKeys('boards');
    return keys.sort((a, b) => b - a);
  } catch {
    return [];
  }
}

export async function getLastActiveYear(): Promise<number | undefined> {
  if (typeof window === 'undefined') return undefined;
  try {
    const db = await getDb();
    const val = await db.get('meta', 'activeYear');
    return typeof val === 'number' ? val : undefined;
  } catch {
    return undefined;
  }
}

export async function getMetaValue(key: string): Promise<string | number | undefined> {
  if (typeof window === 'undefined') return undefined;
  try {
    const db = await getDb();
    return await db.get('meta', key);
  } catch {
    return undefined;
  }
}

export async function setMetaValue(key: string, value: string | number): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const db = await getDb();
    await db.put('meta', value, key);
    return true;
  } catch {
    return false;
  }
}

export async function saveLocalImageBlob(id: string, dataUrl: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const db = await getDb();
    await db.put('images', { id, dataUrl, updatedAt: Date.now() });
    return true;
  } catch (err) {
    console.warn('[storage] saveLocalImageBlob failed', err);
    return false;
  }
}

export async function loadAllLocalImages(): Promise<Record<string, string>> {
  if (typeof window === 'undefined') return {};
  try {
    const db = await getDb();
    const rows = await db.getAll('images');
    const map: Record<string, string> = {};
    for (const row of rows) {
      map[row.id] = row.dataUrl;
    }
    return map;
  } catch {
    return {};
  }
}

export async function deleteLocalImageBlob(id: string): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const db = await getDb();
    await db.delete('images', id);
  } catch {
    // ignore
  }
}

export async function resetAllLocalStorage(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const db = await getDb();
    await Promise.all([db.clear('boards'), db.clear('images'), db.clear('meta')]);
  } catch {
    // ignore
  }
}

export async function buildExportPayload(
  board: AnnualBoard,
  imageMap: Record<string, string>,
): Promise<BoardExportPayload> {
  const embeddedImages: Record<string, string> = {};
  for (const card of board.cards) {
    const blobId = card.image?.localBlobId;
    if (blobId && imageMap[blobId]) {
      embeddedImages[blobId] = imageMap[blobId];
    }
  }
  return {
    version: 1,
    exportedAt: Date.now(),
    board,
    embeddedImages,
  };
}

const VALID_SIZES = new Set<CardSize>(['sm', 'md', 'wide']);
const VALID_PRIVACY = new Set<PrivacyFilter>(['none', 'blur', 'pixelate', 'silhouette']);

/**
 * 严格归一化看板数据，杜绝畸形/旧版/手改 JSON 导入后导致渲染白屏。
 */
export function sanitizeBoard(raw: unknown): AnnualBoard | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;

  const rawYear = Number(obj.year);
  const year =
    Number.isInteger(rawYear) && rawYear >= 1990 && rawYear <= 2100
      ? rawYear
      : new Date().getFullYear();

  const rawTheme = String(obj.theme ?? '');
  const theme: ThemeId = rawTheme in THEMES ? (rawTheme as ThemeId) : 'editorial-paper';

  const rawCards = Array.isArray(obj.cards) ? obj.cards : [];
  const cards: SuperlativeCard[] = [];

  for (let i = 0; i < rawCards.length; i++) {
    const item = rawCards[i];
    if (!item || typeof item !== 'object') continue;
    const c = item as Record<string, unknown>;

    const rawEntity = String(c.entityType ?? 'custom');
    const entityType: EntityType =
      rawEntity in ENTITY_SCHEMAS ? (rawEntity as EntityType) : 'custom';

    const modifier =
      typeof c.modifier === 'string' && c.modifier.trim()
        ? c.modifier.trim()
        : '喜欢';

    const rawMood = String(c.mood ?? '');
    const mood: MoodCategory =
      rawMood in MOOD_CONFIGS
        ? (rawMood as MoodCategory)
        : inferMoodForModifier(modifier);

    const rawSize = String(c.size ?? 'md') as CardSize;
    const size: CardSize = VALID_SIZES.has(rawSize) ? rawSize : 'md';

    let image: SuperlativeCard['image'] | undefined;
    if (c.image && typeof c.image === 'object') {
      const img = c.image as Record<string, unknown>;
      const source = img.source === 'upload' ? 'upload' : 'catalog';
      const rawPrivacy = String(img.privacyFilter ?? 'none') as PrivacyFilter;
      const privacyFilter: PrivacyFilter = VALID_PRIVACY.has(rawPrivacy)
        ? rawPrivacy
        : 'none';
      const url =
        typeof img.url === 'string' &&
        (img.url.startsWith('/api/image-proxy?') || img.url.startsWith('https://'))
          ? img.url
          : undefined;
      const localBlobId =
        typeof img.localBlobId === 'string' && img.localBlobId.trim()
          ? img.localBlobId
          : undefined;
      if (url || localBlobId || privacyFilter === 'silhouette') {
        image = {
          source,
          url,
          localBlobId,
          privacyFilter,
          objectPosition:
            typeof img.objectPosition === 'string' ? img.objectPosition : undefined,
        };
      }
    }

    const rawRating = typeof c.rating === 'number' ? Math.round(c.rating) : undefined;
    const rating =
      rawRating !== undefined && rawRating >= 1 && rawRating <= 5
        ? rawRating
        : undefined;

    const tags = Array.isArray(c.tags)
      ? c.tags
          .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
          .map((t) => t.trim())
          .slice(0, 5)
      : undefined;

    cards.push({
      id: typeof c.id === 'string' && c.id.trim() ? c.id : safeRandomId(),
      order: cards.length,
      size,
      modifier,
      mood,
      entityType,
      customEntityLabel:
        typeof c.customEntityLabel === 'string' ? c.customEntityLabel : undefined,
      customPromptTitle:
        typeof c.customPromptTitle === 'string' ? c.customPromptTitle : undefined,
      stampText: typeof c.stampText === 'string' ? c.stampText : undefined,
      title: typeof c.title === 'string' ? c.title : '',
      subtitle: typeof c.subtitle === 'string' ? c.subtitle : undefined,
      comment: typeof c.comment === 'string' ? c.comment : undefined,
      rating,
      tags: tags && tags.length > 0 ? tags : undefined,
      image,
      catalogMeta:
        c.catalogMeta && typeof c.catalogMeta === 'object'
          ? (c.catalogMeta as SuperlativeCard['catalogMeta'])
          : undefined,
    });
  }

  return {
    id: typeof obj.id === 'string' && obj.id.trim() ? obj.id : safeRandomId(),
    year,
    deckId: typeof obj.deckId === 'string' ? obj.deckId : undefined,
    boardTitle:
      typeof obj.boardTitle === 'string' && obj.boardTitle.trim()
        ? obj.boardTitle.trim()
        : `${year} · 我的年度之最`,
    authorName: typeof obj.authorName === 'string' ? obj.authorName : undefined,
    bio: typeof obj.bio === 'string' ? obj.bio : undefined,
    theme,
    cards,
    updatedAt: typeof obj.updatedAt === 'number' ? obj.updatedAt : Date.now(),
  };
}

export function sanitizeExportPayload(raw: unknown): BoardExportPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.version !== 1) return null;
  const board = sanitizeBoard(obj.board);
  if (!board) return null;

  const embeddedImages: Record<string, string> = {};
  if (obj.embeddedImages && typeof obj.embeddedImages === 'object') {
    for (const [key, val] of Object.entries(obj.embeddedImages as Record<string, unknown>)) {
      if (typeof val === 'string' && val.startsWith('data:image/')) {
        embeddedImages[key] = val;
      }
    }
  }

  return {
    version: 1,
    exportedAt: typeof obj.exportedAt === 'number' ? obj.exportedAt : Date.now(),
    board,
    embeddedImages,
  };
}

export function isValidExportPayload(raw: unknown): raw is BoardExportPayload {
  return sanitizeExportPayload(raw) !== null;
}
