import { apple, Hit, merge, proxy, music, bookSearchUrl } from '@/lib/media';
import { media } from '@/lib/annual';
const cache = new Map<string, { until: number; result: { items: Hit[]; providersTried: string[] } }>();
const output = (data: object) =>
  Response.json(data, {
    headers: {
      'Cache-Control':
        'items' in data && Array.isArray(data.items) && data.items.length
          ? 'public, max-age=300'
          : 'no-store',
    },
  });
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const type = params.get('type') || '',
    q = params.get('q')?.trim() || '';
  if (!media.includes(type) || !q || q.length > 80)
    return Response.json({ items: [], warning: '无效的类型或搜索词' }, { status: 400 });
  const query = encodeURIComponent(q),
    key = type + ':' + q;
  const cached = cache.get(key);
  if (cached && cached.until > Date.now()) return output({ ...cached.result, cached: true });
  const signal = AbortSignal.timeout(7000);
  const jobs: Record<string, Promise<Hit[]>> = {};
  async function get(url: string, init: RequestInit = {}) {
    const res = await fetch(url, {
      signal,
      ...init,
      cache: 'no-store',
      headers: { 'User-Agent': 'MostAnnual/1.0 (https://most-of-year.cc)', ...init.headers },
    });
    if (!res.ok) throw Error('provider ' + res.status);
    return res.json();
  }
  function item(
    provider: string,
    id: string | number,
    title: string,
    subtitle?: string,
    image?: string,
    date?: unknown,
    externalUrl?: string,
  ): Hit {
    return {
      provider,
      id: String(id),
      title,
      subtitle,
      year: String(date || '').match(/\d{4}/)?.[0],
      imageUrl: proxy(image?.replace(/^http:/, 'https:')),
      externalUrl,
    };
  }
  const category = ({ anime: 2, book: 1, game: 4, movie_tv: 6 } as Record<string, number>)[type];
  if (category) {
    jobs.bangumi = (async () => {
      const map = (a: any) =>
        item(
          'bangumi',
          a.id,
          a.name_cn || a.name,
          a.name_cn ? a.name : undefined,
          a.images?.large || a.images?.common,
          a.date || a.air_date,
          'https://bgm.tv/subject/' + a.id,
        );
      try {
        const x = await get('https://api.bgm.tv/v0/search/subjects?limit=12', {
          signal: AbortSignal.timeout(4100),
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ keyword: q, filter: { type: [category], nsfw: false } }),
        });
        if (x.data?.length) return x.data.map(map);
      } catch {}
      const x = await get(
        'https://api.bgm.tv/search/subject/' +
          query +
          '?type=' +
          category +
          '&responseGroup=large&max_results=12',
      );
      return (x.list || []).map(map);
    })();
  }
  if (music(type)) jobs.itunes = apple(type, q, signal);
  if (type === 'artist' || type === 'song')
    jobs.deezer = get(
      'https://api.deezer.com/search/' +
        (type === 'artist' ? 'artist' : 'track') +
        '?limit=10&q=' +
        query,
    ).then((d) =>
      d.data.map((x: any) =>
        item(
          'deezer',
          x.id,
          x.name || x.title,
          x.artist?.name,
          x.picture_big || x.album?.cover_big,
          x.release_date,
          x.link,
        ),
      ),
    );
  if (type === 'game')
    jobs.steam = get(
      'https://store.steampowered.com/api/storesearch/?term=' + query + '&l=schinese&cc=CN',
    ).then((d) =>
      d.items.map((x: any) =>
        item(
          'steam',
          x.id,
          x.name,
          'Steam',
          x.tiny_image,
          undefined,
          'https://store.steampowered.com/app/' + x.id,
        ),
      ),
    );
  if (type === 'book')
    jobs.openlibrary = get(bookSearchUrl(q)).then((d) =>
      d.docs.map((x: any) =>
        item(
          'openlibrary',
          x.key,
          x.title,
          x.author_name?.join(' / '),
          x.cover_i ? 'https://covers.openlibrary.org/b/id/' + x.cover_i + '-L.jpg' : undefined,
          x.first_publish_year,
          'https://openlibrary.org' + x.key,
        ),
      ),
    );
  if (type === 'movie_tv') {
    jobs.tvmaze = get('https://api.tvmaze.com/search/shows?q=' + query).then((d) =>
      d.map(({ show: x }: any) =>
        item('tvmaze', x.id, x.name, x.network?.name, x.image?.original, x.premiered, x.url),
      ),
    );
    jobs.imdb = get('https://v3.sg.media-imdb.com/suggestion/x/' + query + '.json').then((d) =>
      d.d
        .filter((x: any) => x.id.startsWith('tt'))
        .map((x: any) =>
          item('imdb', x.id, x.l, x.s, x.i?.imageUrl, x.y, 'https://www.imdb.com/title/' + x.id + '/'),
        ),
    );
    if (process.env.TMDB_API_KEY)
      jobs.tmdb = get(
        'https://api.themoviedb.org/3/search/multi?language=zh-CN&query=' +
          query +
          '&api_key=' +
          encodeURIComponent(process.env.TMDB_API_KEY),
      ).then((d) =>
        d.results
          .filter((x: any) => x.media_type !== 'person')
          .map((x: any) =>
            item(
              'tmdb',
              x.id,
              x.title || x.name,
              x.original_title || x.original_name,
              x.poster_path ? 'https://image.tmdb.org/t/p/w500' + x.poster_path : undefined,
              x.release_date || x.first_air_date,
            ),
          ),
      );
  }
  const providersTried = Object.keys(jobs);
  const failed: string[] = [];
  const lists = await Promise.all(
    Object.entries(jobs).map(([name, p]) =>
      p.catch(() => {
        failed.push(name);
        return [];
      }),
    ),
  );
  const rank = (x: Hit) => (x.title === q ? 2 : x.title.includes(q) ? 1 : 0);
  const items = merge(...lists).sort((a, b) => rank(b) - rank(a));
  const result = { items, providersTried };
  if (items.length && !failed.length) {
    if (cache.size >= 100) cache.delete(cache.keys().next().value!);
    cache.set(key, { until: Date.now() + 600000, result });
  }
  return output({
    ...result,
    cached: false,
    warning: items.length
      ? undefined
      : failed.length
        ? '部分媒体库暂时不可用，请重试或直接填写。'
        : '暂时没有匹配项，换个关键词或直接填写。',
  });
}
