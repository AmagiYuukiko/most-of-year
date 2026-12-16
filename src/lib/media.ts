export type Hit = {
  id: string;
  provider: string;
  title: string;
  subtitle?: string;
  year?: string;
  imageUrl?: string;
  externalUrl?: string;
};
const hosts =
  'bgm.tv bangumi.tv mzstatic.com dzcdn.net media-amazon.com imdb.com tvmaze.com steamstatic.com steamcdn-a.akamaihd.net openlibrary.org archive.org image.tmdb.org upload.wikimedia.org'.split(
    ' ',
  );
export function approved(value: string) {
  if (!value || value.length > 4096) return false;
  try {
    const u = new URL(value);
    return (
      u.protocol === 'https:' &&
      !u.username &&
      !u.password &&
      !u.port &&
      hosts.some((h) => u.hostname === h || u.hostname.endsWith('.' + h))
    );
  } catch {
    return false;
  }
}
export function proxy(value?: string) {
  if (!value) return;
  if (/^\/art\/photo[0-8]\.webp$/.test(value)) return value;
  const src = value.startsWith('/api/image-proxy?')
    ? new URLSearchParams(value.split('?')[1]).get('url') || ''
    : value;
  if (approved(src)) return '/api/image-proxy?url=' + encodeURIComponent(src);
}
export const music = (type: string) => ['artist', 'song', 'podcast'].includes(type);
export async function apple(type: string, q: string, signal: AbortSignal) {
  const params = new URLSearchParams({
    term: q,
    entity: type === 'artist' ? 'musicArtist' : type,
    country: type === 'song' ? 'HK' : 'CN',
    limit: '12',
    lang: 'zh_cn',
  });
  const r = await fetch('https://itunes.apple.com/search?' + params, { signal });
  if (!r.ok) throw Error('iTunes ' + r.status);
  const json = await r.json();
  // Artist records often have no artwork. Match an album from the same artist ID.
  const artwork = new Map<string, string>();
  if (type === 'artist' && json.results.some((a: any) => !a.artworkUrl100)) {
    params.set('entity', 'album');
    params.set('country', 'HK');
    try {
      const records = await fetch('https://itunes.apple.com/search?' + params, { signal });
      if (records.ok)
        for (const rec of (await records.json()).results) {
          if (rec.artworkUrl100 && !artwork.has(String(rec.artistId)))
            artwork.set(String(rec.artistId), rec.artworkUrl100);
        }
    } catch {}
  }
  return json.results.map((a: any): Hit => ({
    provider: 'itunes',
    id: String(a.trackId || a.artistId || a.collectionId),
    title: type === 'artist' ? a.artistName : a.trackName || a.collectionName,
    subtitle:
      type === 'artist'
        ? a.primaryGenreName
        : [a.artistName, type === 'song' ? a.collectionName : ''].filter(Boolean).join(' · '),
    year: a.releaseDate?.slice(0, 4),
    imageUrl: proxy(
      (a.artworkUrl100 || artwork.get(String(a.artistId)))?.replace('100x100', '600x600'),
    ),
    externalUrl: a.trackViewUrl || a.artistLinkUrl,
  })) as Hit[];
}
export function merge(...lists: Hit[][]) {
  const unique = new Map<string, Hit>();
  for (const x of lists.flat())
    if (x?.title) {
      const k = (x.title + '|' + (x.subtitle || '').split(' · ')[0]).toLowerCase();
      if (!unique.has(k) || (!unique.get(k)?.imageUrl && x.imageUrl)) unique.set(k, x);
    }
  return [...unique.values()].sort((a, b) => Number(!!b.imageUrl) - Number(!!a.imageUrl)).slice(0, 24);
}

// The q endpoint returns 422 for one- and two-character queries. The title field accepts them.
export function bookSearchUrl(q: string) {
  const params = new URLSearchParams({
    [Array.from(q).length < 3 ? 'title' : 'q']: q,
    limit: '8',
    fields: 'key,title,author_name,first_publish_year,cover_i',
  });
  return 'https://openlibrary.org/search.json?' + params;
}
export function coverChoices(src: string) {
  if (!src.startsWith('/api/image-proxy?')) return [src];
  const raw = new URLSearchParams(src.slice(src.indexOf('?') + 1)).get('url');
  if (!raw || !approved(raw)) return [];
  const host = new URL(raw).hostname;
  const fallback = host.endsWith('.mzstatic.com')
    ? [raw.replace('600x600', '300x300'), raw.replace('600x600', '100x100')]
    : host.endsWith('.bgm.tv')
      ? [raw.replace('/cover/l/', '/cover/c/'), raw.replace('/cover/l/', '/cover/m/')]
      : host.endsWith('.dzcdn.net')
        ? [raw.replace('500x500', '250x250')]
        : host === 'covers.openlibrary.org'
          ? [raw.replace('-L.jpg', '-M.jpg')]
          : [];
  // Retry transient errors at the same resolution if there is no smaller variant.
  const urls = [...new Set([src, ...fallback.map(proxy).filter((x): x is string => !!x)])];
  return urls.length === 1 ? [src, src + '&retry=1'] : urls;
}
