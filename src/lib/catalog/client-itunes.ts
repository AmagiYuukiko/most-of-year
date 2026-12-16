import type { CatalogEntityType, CatalogSearchItem } from '@/types/superlative';
import { toProxyImageUrl } from './proxy-security';

type ItunesSupportedType = 'song' | 'artist' | 'podcast';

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
}

interface ItunesResponse<T> {
  results?: T[];
}

function cleanText(value: unknown, maxLength = 200): string | undefined {
  if (typeof value !== 'string') return undefined;
  const text = value
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text ? text.slice(0, maxLength) : undefined;
}

function normalizeTitle(title: string): string {
  return title
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, '');
}

function extractYear(raw?: string): string | undefined {
  return typeof raw === 'string' ? raw.match(/\d{4}/)?.[0] : undefined;
}

function safeExternalUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      ? parsed.toString()
      : undefined;
  } catch {
    return undefined;
  }
}

function upgradeArtwork(raw?: string): string | undefined {
  if (!raw) return undefined;
  const upgraded = raw.trim().replace(/^http:\/\//i, 'https://').replace(/\d+x\d+bb/, '600x600bb');
  return toProxyImageUrl(upgraded);
}

function buildItunesUrl(params: Record<string, string | number>): string {
  const url = new URL('https://itunes.apple.com/search');
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, String(v));
  }
  return url.toString();
}

async function fetchItunesClientJson<T>(
  url: string,
  signal?: AbortSignal,
): Promise<ItunesResponse<T>> {
  const timeoutController = new AbortController();
  const timer = setTimeout(() => timeoutController.abort(), 5500);
  const onParentAbort = () => timeoutController.abort();
  signal?.addEventListener('abort', onParentAbort, { once: true });

  try {
    const res = await fetch(url, {
      signal: timeoutController.signal,
      mode: 'cors',
      credentials: 'omit',
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as ItunesResponse<T>;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onParentAbort);
  }
}

async function withCountryFallback<T>(
  run: (country: string) => Promise<T[]>,
  primary: string,
  fallback: string,
): Promise<T[]> {
  try {
    const first = await run(primary);
    if (first.length > 0) return first;
  } catch {
    return run(fallback);
  }
  return run(fallback);
}

export function supportsBrowserItunesFallback(
  type: string,
): type is ItunesSupportedType {
  return type === 'song' || type === 'artist' || type === 'podcast';
}

/**
 * 浏览器端直连 Apple iTunes Search API（原生支持 `Access-Control-Allow-Origin: *`）：
 * 用于绕开云端服务器共享出口 IP 触发 iTunes `HTTP 429` 限流的问题；
 * 封面图仍统一封装为同源 `/api/image-proxy`（并在前端带直连兜底），确保 2× 海报导出不污染画布。
 */
export async function searchItunesDirectInBrowser(
  type: ItunesSupportedType,
  rawQuery: string,
  signal?: AbortSignal,
): Promise<CatalogSearchItem[]> {
  const query = rawQuery.trim().slice(0, 80);
  if (!query) return [];

  if (type === 'song') {
    return withCountryFallback(
      async (country) => {
        const data = await fetchItunesClientJson<ItunesTrack>(
          buildItunesUrl({
            term: query,
            media: 'music',
            entity: 'song',
            country,
            limit: 10,
          }),
          signal,
        );
        const tracks = Array.isArray(data.results) ? data.results : [];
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
              imageUrl: upgradeArtwork(track.artworkUrl100),
              provider: 'itunes',
              externalUrl: safeExternalUrl(track.trackViewUrl),
              badge: 'iTunes',
            },
          ];
        });
      },
      'tw',
      'us',
    );
  }

  if (type === 'artist') {
    return withCountryFallback(
      async (country) => {
        const data = await fetchItunesClientJson<ItunesCollection>(
          buildItunesUrl({
            term: query,
            media: 'music',
            entity: 'album',
            country,
            limit: 10,
          }),
          signal,
        );
        const collections = Array.isArray(data.results) ? data.results : [];
        const seen = new Set<string>();
        const out: CatalogSearchItem[] = [];
        for (const col of collections) {
          const artistName = cleanText(col.artistName);
          if (!artistName) continue;
          const key = normalizeTitle(artistName);
          if (!key || seen.has(key)) continue;
          seen.add(key);
          const albumName = cleanText(col.collectionName);
          out.push({
            id: `itunes:artist:${key}`,
            title: artistName,
            subtitle: albumName ? `代表专辑 · ${albumName}` : 'Apple Music 专辑',
            year: extractYear(col.releaseDate),
            imageUrl: upgradeArtwork(col.artworkUrl100),
            provider: 'itunes',
            externalUrl: safeExternalUrl(col.artistViewUrl ?? col.collectionViewUrl),
            badge: 'iTunes',
          });
        }
        return out;
      },
      'tw',
      'us',
    );
  }

  return withCountryFallback(
    async (country) => {
      const data = await fetchItunesClientJson<ItunesPodcast>(
        buildItunesUrl({
          term: query,
          media: 'podcast',
          country,
          limit: 10,
        }),
        signal,
      );
      const podcasts = Array.isArray(data.results) ? data.results : [];
      return podcasts.flatMap<CatalogSearchItem>((pod) => {
        const title = cleanText(pod.collectionName);
        if (!pod.collectionId || !title) return [];
        return [
          {
            id: `itunes:podcast:${pod.collectionId}`,
            title,
            subtitle: cleanText(pod.artistName),
            year: extractYear(pod.releaseDate),
            imageUrl: upgradeArtwork(pod.artworkUrl100),
            provider: 'itunes',
            externalUrl: safeExternalUrl(pod.collectionViewUrl),
            badge: 'Podcast',
          },
        ];
      });
    },
    'cn',
    'us',
  );
}

/** 合并客户端直连 iTunes 与服务端结果：按归一化标题去重，并补齐缺图条目。 */
export function mergeClientCatalogItems(
  primary: CatalogSearchItem[],
  secondary: CatalogSearchItem[],
  limit = 12,
): CatalogSearchItem[] {
  const merged: CatalogSearchItem[] = [];
  const byTitle = new Map<string, number>();

  for (const list of [primary, secondary]) {
    for (const item of list) {
      const key = normalizeTitle(item.title);
      if (!key) continue;
      const idx = byTitle.get(key);
      if (idx === undefined) {
        byTitle.set(key, merged.length);
        merged.push({ ...item });
      } else if (!merged[idx]!.imageUrl && item.imageUrl) {
        merged[idx]!.imageUrl = item.imageUrl;
      }
      if (merged.length >= limit) return merged.slice(0, limit);
    }
  }
  return merged;
}
