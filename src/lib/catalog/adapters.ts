import type {
  CatalogEntityType,
  CatalogProvider,
  CatalogSearchItem,
  CatalogSearchResponse,
} from '@/types/superlative';
import { toProxyImageUrl } from './proxy-security';

/* -------------------------------------------------------------------------- */
/*                                  常量与类型                                 */
/* -------------------------------------------------------------------------- */

const DEFAULT_TIMEOUT_MS = 6000;
const OPEN_LIBRARY_TIMEOUT_MS = 3500;
const MAX_RESULTS = 12;
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_MAX_ENTRIES = 200;
const USER_AGENT = 'YearMost2026/1.0 (https://github.com/year-most)';

/** Bangumi 的 subject type 代码。 */
const BANGUMI_TYPES: Partial<Record<CatalogEntityType, number>> = {
  anime: 2,
  book: 1,
  game: 4,
  movie_tv: 6,
};

const PROVIDER_LABELS: Record<CatalogProvider, string> = {
  itunes: 'iTunes',
  bangumi: 'Bangumi',
  openlibrary: 'Open Library',
  steam: 'Steam',
  deezer: 'Deezer',
  tvmaze: 'TVMaze',
  imdb: 'IMDb',
  tmdb: 'TMDB',
};

interface SourceOutcome {
  provider: CatalogProvider;
  items: CatalogSearchItem[];
  warning?: string;
}

interface CacheEntry {
  items: CatalogSearchItem[];
  providersTried: CatalogProvider[];
  warning?: string;
  expiresAt: number;
}

const catalogCache = new Map<string, CacheEntry>();

/* -------------------------------------------------------------------------- */
/*                                  基础工具                                   */
/* -------------------------------------------------------------------------- */

type WorkersFetchInit = RequestInit & {
  cf?: {
    cacheTtl?: number;
    cacheEverything?: boolean;
  };
};

/** 带超时的 JSON 请求；任何非 2xx 都会抛错，由上层统一降级。 */
async function fetchJson<T>(
  url: string,
  init: RequestInit = {},
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<T> {
  const isGet = !init.method || init.method.toUpperCase() === 'GET';
  const fetchInit: WorkersFetchInit = {
    ...init,
    signal: AbortSignal.timeout(timeoutMs),
    ...(isGet
      ? {
          cf: {
            cacheTtl: 1800,
            cacheEverything: true,
          },
        }
      : {}),
  };

  const response = await fetch(url, fetchInit);

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  return (await response.json()) as T;
}

/** 清洗外部文本：去控制字符、折叠空白并限制长度，避免超长标题撑破卡片。 */
function cleanText(value: unknown, maxLength = 200): string | undefined {
  if (typeof value !== 'string') return undefined;
  const text = value
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return undefined;
  return text.slice(0, maxLength);
}

/** 仅接受 http(s) 外链，防止把 `javascript:` 之类写进 href。 */
function safeExternalUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

/** 补全协议相对地址（并将已知媒体源的 http 升级为 https），再转成同源图片代理地址。 */
function proxyImage(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  const absolute = trimmed.startsWith('//')
    ? `https:${trimmed}`
    : trimmed.startsWith('http://')
      ? `https://${trimmed.slice('http://'.length)}`
      : trimmed;
  return toProxyImageUrl(absolute);
}

function extractYear(raw?: string): string | undefined {
  return typeof raw === 'string' ? raw.match(/\d{4}/)?.[0] : undefined;
}

function normalizeTitle(title: string): string {
  return title
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, '');
}

/** 合并多源结果：优先保留先出现的条目，同标题去重，并让无图条目继承后续源的封面。 */
function mergeCatalogItems(lists: CatalogSearchItem[][], limit = MAX_RESULTS): CatalogSearchItem[] {
  const merged: CatalogSearchItem[] = [];
  const indexByTitle = new Map<string, number>();

  for (const list of lists) {
    for (const rawItem of list) {
      const title = cleanText(rawItem.title);
      if (!title) continue;

      const item: CatalogSearchItem = { ...rawItem, title };
      const key = normalizeTitle(title);
      const existingIndex = indexByTitle.get(key);

      if (existingIndex === undefined) {
        indexByTitle.set(key, merged.length);
        merged.push(item);
      } else {
        const existing = merged[existingIndex]!;
        if (!existing.imageUrl && item.imageUrl) {
          existing.imageUrl = item.imageUrl;
        }
      }

      if (merged.length >= limit) return merged.slice(0, limit);
    }
  }

  return merged.slice(0, limit);
}

function describeError(error: unknown): string {
  if (error instanceof Error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') return '请求超时';
    const message = cleanText(error.message, 80);
    return message || error.name;
  }
  return '未知错误';
}

async function runSource(
  provider: CatalogProvider,
  task: () => Promise<CatalogSearchItem[]>,
): Promise<SourceOutcome> {
  try {
    return { provider, items: await task() };
  } catch (error) {
    return {
      provider,
      items: [],
      warning: `${PROVIDER_LABELS[provider]} 暂不可用（${describeError(error)}）`,
    };
  }
}

/* -------------------------------------------------------------------------- */
/*                                   Bangumi                                  */
/* -------------------------------------------------------------------------- */

interface BangumiSubject {
  id?: number | string;
  name?: string;
  name_cn?: string;
  date?: string;
  images?: {
    large?: string;
    common?: string;
    medium?: string;
    small?: string;
  };
  rating?: { score?: number };
  eps?: number;
  volumes?: number;
}

interface BangumiResponse {
  data?: BangumiSubject[];
}

export async function searchBangumi(
  type: CatalogEntityType,
  query: string,
): Promise<CatalogSearchItem[]> {
  const typeCode = BANGUMI_TYPES[type];
  if (typeCode === undefined) return [];

  const payload = await fetchJson<BangumiResponse>('https://api.bgm.tv/v0/search/subjects?limit=12', {
    method: 'POST',
    headers: {
      'User-Agent': USER_AGENT,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ keyword: query, filter: { type: [typeCode] } }),
  });

  const subjects = Array.isArray(payload.data) ? payload.data : [];

  return subjects.flatMap<CatalogSearchItem>((subject) => {
    const id = subject.id;
    const title = cleanText(subject.name_cn) ?? cleanText(subject.name);
    if (id === undefined || id === null || !title) return [];

    const originalName = cleanText(subject.name);
    const score = typeof subject.rating?.score === 'number' ? subject.rating.score : undefined;
    const subtitle =
      originalName && originalName !== title
        ? originalName
        : score !== undefined
          ? `Bangumi 评分 ${score.toFixed(1)}`
          : undefined;

    return [
      {
        id: `bangumi:${id}`,
        title,
        subtitle,
        year: extractYear(subject.date),
        imageUrl: proxyImage(
          subject.images?.large ?? subject.images?.common ?? subject.images?.medium,
        ),
        provider: 'bangumi',
        externalUrl: safeExternalUrl(`https://bgm.tv/subject/${id}`),
        badge: score !== undefined ? `BGM ${score.toFixed(1)}` : 'Bangumi',
      },
    ];
  });
}

/* -------------------------------------------------------------------------- */
/*                                   iTunes                                   */
/* -------------------------------------------------------------------------- */

interface ItunesTrack {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  releaseDate?: string;
  artworkUrl100?: string;
  trackViewUrl?: string;
}

interface ItunesCollection {
  collectionId?: number;
  collectionName?: string;
  artistName?: string;
  releaseDate?: string;
  artworkUrl100?: string;
  collectionViewUrl?: string;
  artistViewUrl?: string;
}

interface ItunesPodcast {
  collectionId?: number;
  collectionName?: string;
  artistName?: string;
  releaseDate?: string;
  artworkUrl100?: string;
  collectionViewUrl?: string;
  trackCount?: number;
}

interface ItunesResponse<T> {
  resultCount?: number;
  results?: T[];
}

/** 把 100x100bb 的缩略图升级为 600x600bb 高清图。 */
function upgradeItunesArtwork(raw?: string): string | undefined {
  if (!raw) return undefined;
  return raw.replace(/\d+x\d+bb/, '600x600bb');
}

function itunesSearchUrl(params: Record<string, string | number>): string {
  const url = new URL('https://itunes.apple.com/search');
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }
  return url.toString();
}

/** 主国家无结果时回退美国区，兼顾华语与英文内容。 */
async function withCountryFallback<T>(
  task: (country: string) => Promise<T[]>,
  primaryCountry: string,
  fallbackCountry: string,
): Promise<T[]> {
  try {
    const primary = await task(primaryCountry);
    if (primary.length > 0) return primary;
  } catch (primaryError) {
    try {
      return await task(fallbackCountry);
    } catch {
      throw primaryError;
    }
  }

  return task(fallbackCountry);
}

async function fetchItunesSongs(query: string, country: string): Promise<CatalogSearchItem[]> {
  const payload = await fetchJson<ItunesResponse<ItunesTrack>>(
    itunesSearchUrl({
      term: query,
      media: 'music',
      entity: 'song',
      country,
      limit: 10,
    }),
  );

  const tracks = Array.isArray(payload.results) ? payload.results : [];

  return tracks.flatMap<CatalogSearchItem>((track) => {
    const title = cleanText(track.trackName);
    if (!track.trackId || !title) return [];

    const subtitle = [cleanText(track.artistName), cleanText(track.collectionName)]
      .filter(Boolean)
      .join(' · ');

    return [
      {
        id: `itunes:${track.trackId}`,
        title,
        subtitle: subtitle || undefined,
        year: extractYear(track.releaseDate),
        imageUrl: proxyImage(upgradeItunesArtwork(track.artworkUrl100)),
        provider: 'itunes',
        externalUrl: safeExternalUrl(track.trackViewUrl),
        badge: 'iTunes',
      },
    ];
  });
}

export async function searchItunesSongs(query: string): Promise<CatalogSearchItem[]> {
  return withCountryFallback(
    (country) => fetchItunesSongs(query, country),
    'tw',
    'us',
  );
}

/** 用 iTunes 专辑结果按歌手去重，作为中文歌手条目与代表专辑封面的补充。 */
export async function searchItunesArtists(query: string): Promise<CatalogSearchItem[]> {
  const payload = await fetchJson<ItunesResponse<ItunesCollection>>(
    itunesSearchUrl({
      term: query,
      media: 'music',
      entity: 'album',
      country: 'tw',
      limit: 10,
    }),
  );

  const collections = Array.isArray(payload.results) ? payload.results : [];
  const seen = new Set<string>();
  const items: CatalogSearchItem[] = [];

  for (const collection of collections) {
    const artistName = cleanText(collection.artistName);
    const albumName = cleanText(collection.collectionName);
    if (!artistName) continue;

    const key = normalizeTitle(artistName);
    if (!key || seen.has(key)) continue;
    seen.add(key);

    items.push({
      id: `itunes:artist:${key}`,
      title: artistName,
      subtitle: albumName ? `代表专辑 · ${albumName}` : 'Apple Music 专辑',
      year: extractYear(collection.releaseDate),
      imageUrl: proxyImage(upgradeItunesArtwork(collection.artworkUrl100)),
      provider: 'itunes',
      externalUrl: safeExternalUrl(collection.artistViewUrl ?? collection.collectionViewUrl),
      badge: 'iTunes',
    });
  }

  return items;
}

async function fetchItunesPodcasts(query: string, country: string): Promise<CatalogSearchItem[]> {
  const payload = await fetchJson<ItunesResponse<ItunesPodcast>>(
    itunesSearchUrl({
      term: query,
      media: 'podcast',
      country,
      limit: 10,
    }),
  );

  const podcasts = Array.isArray(payload.results) ? payload.results : [];

  return podcasts.flatMap<CatalogSearchItem>((podcast) => {
    const title = cleanText(podcast.collectionName);
    if (!podcast.collectionId || !title) return [];

    return [
      {
        id: `itunes:podcast:${podcast.collectionId}`,
        title,
        subtitle: cleanText(podcast.artistName),
        year: extractYear(podcast.releaseDate),
        imageUrl: proxyImage(upgradeItunesArtwork(podcast.artworkUrl100)),
        provider: 'itunes',
        externalUrl: safeExternalUrl(podcast.collectionViewUrl),
        badge: 'Podcast',
      },
    ];
  });
}

export async function searchItunesPodcasts(query: string): Promise<CatalogSearchItem[]> {
  return withCountryFallback(
    (country) => fetchItunesPodcasts(query, country),
    'cn',
    'us',
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Deezer                                   */
/* -------------------------------------------------------------------------- */

interface DeezerArtist {
  id?: number;
  name?: string;
  picture_xl?: string;
  picture_big?: string;
  picture_medium?: string;
  nb_album?: number;
  link?: string;
}

interface DeezerTrack {
  id?: number;
  title?: string;
  link?: string;
  artist?: { name?: string };
  album?: {
    title?: string;
    cover_xl?: string;
    cover_big?: string;
    cover_medium?: string;
  };
}

interface DeezerResponse<T> {
  data?: T[];
  total?: number;
  error?: { message?: string };
}

export async function searchDeezerArtists(query: string): Promise<CatalogSearchItem[]> {
  const payload = await fetchJson<DeezerResponse<DeezerArtist>>(
    `https://api.deezer.com/search/artist?q=${encodeURIComponent(query)}&limit=8`,
  );
  const artists = Array.isArray(payload.data) ? payload.data : [];

  return artists.flatMap<CatalogSearchItem>((artist) => {
    const title = cleanText(artist.name);
    if (!artist.id || !title) return [];

    return [
      {
        id: `deezer:artist:${artist.id}`,
        title,
        subtitle:
          typeof artist.nb_album === 'number' && artist.nb_album > 0
            ? `${artist.nb_album} 张专辑`
            : 'Deezer 歌手',
        imageUrl: proxyImage(
          artist.picture_xl ?? artist.picture_big ?? artist.picture_medium,
        ),
        provider: 'deezer',
        externalUrl: safeExternalUrl(artist.link),
        badge: 'Deezer',
      },
    ];
  });
}

export async function searchDeezerTracks(query: string): Promise<CatalogSearchItem[]> {
  const payload = await fetchJson<DeezerResponse<DeezerTrack>>(
    `https://api.deezer.com/search/track?q=${encodeURIComponent(query)}&limit=8`,
  );
  const tracks = Array.isArray(payload.data) ? payload.data : [];

  return tracks.flatMap<CatalogSearchItem>((track) => {
    const title = cleanText(track.title);
    if (!track.id || !title) return [];

    const subtitle = [cleanText(track.artist?.name), cleanText(track.album?.title)]
      .filter(Boolean)
      .join(' · ');

    return [
      {
        id: `deezer:track:${track.id}`,
        title,
        subtitle: subtitle || undefined,
        imageUrl: proxyImage(
          track.album?.cover_xl ?? track.album?.cover_big ?? track.album?.cover_medium,
        ),
        provider: 'deezer',
        externalUrl: safeExternalUrl(track.link),
        badge: 'Deezer',
      },
    ];
  });
}

/* -------------------------------------------------------------------------- */
/*                                    IMDb                                    */
/* -------------------------------------------------------------------------- */

interface ImdbSuggestion {
  id?: string;
  l?: string;
  y?: number;
  q?: string;
  qid?: string;
  s?: string;
  i?: {
    imageUrl?: string;
    width?: number;
    height?: number;
  };
}

interface ImdbResponse {
  d?: ImdbSuggestion[];
}

/** IMDb 建议接口支持的影视类型；游戏、人物等一律过滤。 */
const IMDB_VIDEO_TYPES = new Set([
  'movie',
  'tvMovie',
  'tvSeries',
  'tvMiniSeries',
  'tvSpecial',
  'tvShort',
  'short',
  'video',
]);

/** 取查询中第一个 ASCII 字母/数字作为建议接口的分区字母，纯中文回退 `x`。 */
function imdbSuggestionLetter(query: string): string {
  const match = query.match(/[a-z0-9]/i);
  return match ? match[0]!.toLowerCase() : 'x';
}

/** IMDb 图片统一压到 600px 宽，显著减小海报体积。 */
function optimizeImdbImage(raw?: string): string | undefined {
  if (!raw) return undefined;
  const absolute = raw.startsWith('//') ? `https:${raw}` : raw;
  return absolute.replace(/\._V1_.*\.(jpe?g|png)$/i, '._V1_UX600_.jpg');
}

export async function searchImdb(query: string): Promise<CatalogSearchItem[]> {
  const letter = imdbSuggestionLetter(query);
  const payload = await fetchJson<ImdbResponse>(
    `https://v3.sg.media-imdb.com/suggestion/${letter}/${encodeURIComponent(query)}.json`,
  );
  const suggestions = Array.isArray(payload.d) ? payload.d : [];

  return suggestions.flatMap<CatalogSearchItem>((entry) => {
    const title = cleanText(entry.l);
    const image = optimizeImdbImage(entry.i?.imageUrl);
    if (!entry.id || !title || !image) return [];

    const typeId = entry.qid ?? '';
    if (typeId && !IMDB_VIDEO_TYPES.has(typeId)) return [];

    const typeLabel =
      typeId === 'tvSeries' || typeId === 'tvMiniSeries'
        ? '剧集'
        : typeId === 'movie' || typeId === 'tvMovie'
          ? '电影'
          : cleanText(entry.q, 20);

    const subtitle = [cleanText(entry.s, 120), typeLabel].filter(Boolean).join(' · ');

    return [
      {
        id: `imdb:${entry.id}`,
        title,
        subtitle: subtitle || undefined,
        year: typeof entry.y === 'number' ? String(entry.y) : extractYear(String(entry.y ?? '')),
        imageUrl: proxyImage(image),
        provider: 'imdb',
        externalUrl: safeExternalUrl(`https://www.imdb.com/title/${entry.id}/`),
        badge: 'IMDb',
      },
    ];
  });
}

/* -------------------------------------------------------------------------- */
/*                                   TVMaze                                  */
/* -------------------------------------------------------------------------- */

interface TvmazeShow {
  id?: number;
  name?: string;
  premiered?: string;
  url?: string;
  type?: string;
  genres?: string[];
  network?: { name?: string };
  webChannel?: { name?: string };
  image?: { medium?: string; original?: string };
}

interface TvmazeResult {
  score?: number;
  show?: TvmazeShow;
}

export async function searchTvmaze(query: string): Promise<CatalogSearchItem[]> {
  const payload = await fetchJson<TvmazeResult[]>(
    `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`,
  );
  const results = Array.isArray(payload) ? payload : [];

  return results.flatMap<CatalogSearchItem>((result) => {
    const show = result.show;
    const title = cleanText(show?.name);
    if (!show?.id || !title) return [];

    const subtitle = [
      cleanText(show.network?.name ?? show.webChannel?.name),
      Array.isArray(show.genres) ? show.genres.slice(0, 2).join(' / ') : undefined,
    ]
      .filter(Boolean)
      .join(' · ');

    return [
      {
        id: `tvmaze:${show.id}`,
        title,
        subtitle: subtitle || cleanText(show.type),
        year: extractYear(show.premiered),
        imageUrl: proxyImage(show.image?.original ?? show.image?.medium),
        provider: 'tvmaze',
        externalUrl: safeExternalUrl(show.url),
        badge: 'TVMaze',
      },
    ];
  });
}

/* -------------------------------------------------------------------------- */
/*                                    Steam                                   */
/* -------------------------------------------------------------------------- */

interface SteamItem {
  id?: number;
  name?: string;
  tiny_image?: string;
  metascore?: number;
  price?: { final_formatted?: string };
}

interface SteamResponse {
  items?: SteamItem[];
}

export async function searchSteam(query: string): Promise<CatalogSearchItem[]> {
  const payload = await fetchJson<SteamResponse>(
    `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(query)}&l=schinese&cc=CN`,
  );
  const games = Array.isArray(payload.items) ? payload.items : [];

  return games.flatMap<CatalogSearchItem>((game) => {
    const title = cleanText(game.name);
    if (!game.id || !title) return [];

    const headerImage = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${game.id}/header.jpg`;
    const subtitle = cleanText(game.price?.final_formatted, 40);

    return [
      {
        id: `steam:${game.id}`,
        title,
        subtitle: subtitle || 'Steam 商店',
        imageUrl: proxyImage(headerImage) ?? proxyImage(game.tiny_image),
        provider: 'steam',
        externalUrl: safeExternalUrl(`https://store.steampowered.com/app/${game.id}`),
        badge:
          typeof game.metascore === 'number' && game.metascore > 0
            ? `MC ${game.metascore}`
            : 'Steam',
      },
    ];
  });
}

/* -------------------------------------------------------------------------- */
/*                                 Open Library                               */
/* -------------------------------------------------------------------------- */

interface OpenLibraryDoc {
  key?: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  edition_count?: number;
}

interface OpenLibraryResponse {
  docs?: OpenLibraryDoc[];
}

export async function searchOpenLibrary(query: string): Promise<CatalogSearchItem[]> {
  let payload: OpenLibraryResponse;
  try {
    payload = await fetchJson<OpenLibraryResponse>(
      `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=8&fields=key,title,author_name,first_publish_year,cover_i`,
      {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'application/json',
        },
      },
      OPEN_LIBRARY_TIMEOUT_MS,
    );
  } catch (error) {
    // Open Library 对少于 3 个字符的书名（如「三体」「活着」）会返回 HTTP 422，属于正常无结果而非故障
    if (error instanceof Error && error.message === 'HTTP 422') {
      return [];
    }
    throw error;
  }
  const docs = Array.isArray(payload.docs) ? payload.docs : [];

  return docs.flatMap<CatalogSearchItem>((doc) => {
    const title = cleanText(doc.title);
    if (!doc.key || !title) return [];

    const authors = Array.isArray(doc.author_name)
      ? doc.author_name.map((author) => cleanText(author, 80)).filter(Boolean).join(' / ')
      : '';

    return [
      {
        id: `openlibrary:${doc.key}`,
        title,
        subtitle: authors || 'Open Library',
        year:
          typeof doc.first_publish_year === 'number'
            ? String(doc.first_publish_year)
            : undefined,
        imageUrl:
          typeof doc.cover_i === 'number'
            ? proxyImage(`https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`)
            : undefined,
        provider: 'openlibrary',
        externalUrl: safeExternalUrl(`https://openlibrary.org${doc.key}`),
        badge: 'Open Library',
      },
    ];
  });
}

/* -------------------------------------------------------------------------- */
/*                                  聚合搜索                                   */
/* -------------------------------------------------------------------------- */

/**
 * 按实体类型路由到免 Key 数据源，并行请求、单源失败静默降级，
 * 最终合并去重并截断到 12 条。结果带 10 分钟内存缓存（最多 200 条）。
 */
export async function searchCatalog(
  type: CatalogEntityType,
  query: string,
): Promise<CatalogSearchResponse> {
  const keyword = (query ?? '').trim().slice(0, 80);
  if (!keyword) {
    return {
      items: [],
      providersTried: [],
      cached: false,
      warning: '请输入搜索关键词',
    };
  }

  const cacheKey = `${type}:${keyword.toLowerCase()}`;
  const cachedEntry = catalogCache.get(cacheKey);
  if (cachedEntry && cachedEntry.expiresAt > Date.now()) {
    // 刷新 LRU 顺序：Map 的插入顺序即淘汰顺序。
    catalogCache.delete(cacheKey);
    catalogCache.set(cacheKey, cachedEntry);

    return {
      items: cachedEntry.items.map((item) => ({ ...item })),
      providersTried: [...cachedEntry.providersTried],
      cached: true,
      warning: cachedEntry.warning,
    };
  }
  if (cachedEntry) {
    catalogCache.delete(cacheKey);
  }

  const sources: Array<{
    provider: CatalogProvider;
    run: () => Promise<CatalogSearchItem[]>;
  }> = [];

  switch (type) {
    case 'song':
      sources.push(
        { provider: 'itunes', run: () => searchItunesSongs(keyword) },
        { provider: 'deezer', run: () => searchDeezerTracks(keyword) },
      );
      break;
    case 'artist':
      sources.push(
        { provider: 'deezer', run: () => searchDeezerArtists(keyword) },
        { provider: 'itunes', run: () => searchItunesArtists(keyword) },
      );
      break;
    case 'anime':
      sources.push({ provider: 'bangumi', run: () => searchBangumi('anime', keyword) });
      break;
    case 'movie_tv':
      sources.push(
        { provider: 'bangumi', run: () => searchBangumi('movie_tv', keyword) },
        { provider: 'imdb', run: () => searchImdb(keyword) },
        { provider: 'tvmaze', run: () => searchTvmaze(keyword) },
      );
      break;
    case 'book':
      sources.push(
        { provider: 'bangumi', run: () => searchBangumi('book', keyword) },
        { provider: 'openlibrary', run: () => searchOpenLibrary(keyword) },
      );
      break;
    case 'game':
      sources.push(
        { provider: 'bangumi', run: () => searchBangumi('game', keyword) },
        { provider: 'steam', run: () => searchSteam(keyword) },
      );
      break;
    case 'podcast':
      sources.push({ provider: 'itunes', run: () => searchItunesPodcasts(keyword) });
      break;
    default:
      return {
        items: [],
        providersTried: [],
        cached: false,
        warning: '不支持的实体类型',
      };
  }

  const outcomes = await Promise.all(
    sources.map((source) => runSource(source.provider, source.run)),
  );

  const items = mergeCatalogItems(outcomes.map((outcome) => outcome.items));
  const warnings = outcomes
    .map((outcome) => outcome.warning)
    .filter((warning): warning is string => Boolean(warning));

  let warning = warnings.length > 0 ? warnings.join('；') : undefined;
  if (items.length === 0 && warnings.length === 0) {
    warning = '没有找到相关结果，试试更短或更通用的关键词';
  }

  const providersTried = [...new Set(sources.map((source) => source.provider))];

  // 空结果不缓存，避免一次网络抖动把「暂无结果」锁死 10 分钟。
  if (items.length > 0) {
    if (catalogCache.size >= CACHE_MAX_ENTRIES) {
      const oldestKey = catalogCache.keys().next().value;
      if (oldestKey !== undefined) catalogCache.delete(oldestKey);
    }
    catalogCache.set(cacheKey, {
      items,
      providersTried,
      warning,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });
  }

  return { items, providersTried, cached: false, warning };
}

/** 清空聚合搜索缓存（供单元测试与手动刷新使用）。 */
export function clearCatalogCache(): void {
  catalogCache.clear();
}
