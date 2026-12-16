import { stamps } from './memory';
import { Board, Card, entities, filters, inferMoodForModifier, moods, themes, uid } from './annual';
import { proxy } from './media';
export type Photos = Record<string, string>;
const string = (v: unknown) => (typeof v === 'string' ? v : '');
export function sanitizeBoard(b: any): Board {
  if (!Array.isArray(b?.cards) || !Number.isInteger(b.year) || b.year < 1990 || b.year > 2100)
    throw Error('无效的年度记录');
  const ids = new Set<string>();
  const cards: Card[] = b.cards
    .filter((v: unknown) => v && typeof v === 'object')
    .map((v: any, order: number) => {
      const modifier = string(v.modifier).trim() || '喜欢';
      const id = string(v.id) && !ids.has(v.id) ? v.id : uid();
      ids.add(id);
      const image = v.image;
      const url = proxy(string(image?.url));
      const localBlobId = string(image?.localBlobId);
      const meta = v.catalogMeta;
      return {
        id,
        order,
        title: string(v.title),
        subtitle: string(v.subtitle),
        comment: string(v.comment),
        customEntityLabel: string(v.customEntityLabel),
        customPromptTitle: string(v.customPromptTitle),
        modifier,
        entityType: Object.hasOwn(entities, string(v.entityType)) ? v.entityType : 'custom',
        mood: Object.hasOwn(moods, string(v.mood)) ? v.mood : inferMoodForModifier(modifier),
        tags: Array.isArray(v.tags) ? v.tags.map(string).filter(Boolean).slice(0, 5) : [],
        stamp: stamps.includes(v.stamp) ? v.stamp : undefined,
        rating: [1, 2, 3, 4, 5].includes(v.rating) ? v.rating : undefined,
        size: v.size === 'wide' ? 'wide' : 'md',
        image:
          url || localBlobId || image?.privacyFilter === 'silhouette'
            ? {
                source: localBlobId ? 'upload' : 'catalog',
                localBlobId: localBlobId || undefined,
                url,
                privacyFilter: Object.hasOwn(filters, string(image.privacyFilter))
                  ? image.privacyFilter
                  : 'none',
              }
            : undefined,
        catalogMeta:
          meta && string(meta.provider)
            ? {
                provider: string(meta.provider),
                externalId: string(meta.externalId),
                externalUrl: string(meta.externalUrl),
              }
            : undefined,
      };
    });
  return {
    id: string(b.id) || uid(),
    year: b.year,
    deckId: string(b.deckId),
    authorName: string(b.authorName),
    bio: string(b.bio),
    boardTitle: string(b.boardTitle).trim() || '我的年度之最',
    winter: b.winter === true,
    theme: Object.hasOwn(themes, string(b.theme)) ? b.theme : 'editorial-paper',
    cards,
    updatedAt: Date.now(),
  };
}
export function sanitizeExportPayload(data: any) {
  if (data?.version !== 1) throw Error('未知格式');
  const board = sanitizeBoard(data.board);
  const photos: Photos = {};
  for (const c of board.cards) {
    const old = c.image?.localBlobId;
    if (!old) continue;
    const src = string(data.embeddedImages?.[old]);
    if (!/^data:image\/(?:jpeg|png|webp|gif);base64,[a-z0-9+/]+=*$/i.test(src)) throw Error('图片缺失');
    const id = uid();
    photos[id] = src;
    c.image!.localBlobId = id;
  }
  return { board, photos };
}
export function backup(board: Board, photos: Photos) {
  const embeddedImages: Photos = {};
  for (const c of board.cards) {
    const key = c.image?.localBlobId;
    if (key && Object.hasOwn(photos, key)) embeddedImages[key] = photos[key];
  }
  return { version: 1, exportedAt: Date.now(), board, embeddedImages };
}
