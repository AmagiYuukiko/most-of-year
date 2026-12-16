import { afterAll, beforeEach, describe, expect, test } from 'bun:test';
import type { CatalogEntityType, CatalogProvider } from '@/types/superlative';
import {
  clearCatalogCache,
  searchCatalog,
} from './adapters';
import {
  ALLOWED_IMAGE_HOSTS,
  extractDirectImageUrl,
  isAllowedImageHost,
  toProxyImageUrl,
  validateProxyImageUrl,
} from './proxy-security';
import { GET as searchRoute } from '@/app/api/catalog/search/route';
import { GET as imageProxyRoute } from '@/app/api/image-proxy/route';

/* -------------------------------------------------------------------------- */
/*                                  fetch mock                                */
/* -------------------------------------------------------------------------- */

type MockHandler = (url: URL, init: RequestInit) => unknown | Promise<unknown>;

const originalFetch = globalThis.fetch;
let activeHandler: MockHandler = defaultFixtures;
let fetchCalls: Array<{ url: string; init: RequestInit }> = [];

globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const rawUrl =
    typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
  const url = new URL(rawUrl);
  fetchCalls.push({ url: rawUrl, init: init ?? {} });

  const result = await activeHandler(url, init ?? {});
  if (result instanceof Response) return result;

  return new Response(JSON.stringify(result), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}) as typeof fetch;

function installMock(handler: MockHandler): void {
  activeHandler = handler;
}

function timeoutError(): Error {
  const error = new Error('The operation timed out.');
  error.name = 'TimeoutError';
  return error;
}

/** 覆盖七个实体类型的完整离线 fixture。 */
function defaultFixtures(url: URL, init: RequestInit): unknown {
  const host = url.hostname;

  if (host === 'api.bgm.tv') {
    const body = JSON.parse(String(init.body ?? '{}')) as {
      filter?: { type?: number[] };
    };
    const typeCode = body.filter?.type?.[0];
    const subjects: Record<number, { id: number; name: string; name_cn: string }> = {
      2: { id: 201, name: 'Sousou no Frieren', name_cn: '葬送的芙莉莲' },
      6: { id: 202, name: 'Dune', name_cn: '沙丘' },
      1: { id: 203, name: 'The Three-Body Problem', name_cn: '三体' },
      4: { id: 204, name: 'Black Myth: Wukong', name_cn: '黑神话：悟空' },
    };
    const subject = subjects[typeCode ?? -1] ?? { id: 200, name: 'Test', name_cn: '测试' };

    return {
      data: [
        {
          ...subject,
          date: '2024-01-01',
          images: { large: 'https://lain.bgm.tv/pic/cover/l/abc.jpg' },
          rating: { score: 8.6 },
        },
      ],
    };
  }

  if (host === 'itunes.apple.com') {
    const media = url.searchParams.get('media');
    const entity = url.searchParams.get('entity');
    const country = url.searchParams.get('country');

    if (media === 'podcast') {
      if (country === 'cn') return { resultCount: 0, results: [] };
      return {
        resultCount: 1,
        results: [
          {
            collectionId: 501,
            collectionName: 'The Daily',
            artistName: 'The New York Times',
            releaseDate: '2024-01-01T00:00:00Z',
            artworkUrl100:
              'https://is1-ssl.mzstatic.com/image/thumb/Podcasts/100x100bb.jpg',
            collectionViewUrl: 'https://podcasts.apple.com/us/podcast/the-daily/id501',
          },
        ],
      };
    }

    if (entity === 'song') {
      if (country === 'us') {
        return {
          resultCount: 1,
          results: [
            {
              trackId: 12,
              trackName: 'Sunny Day',
              artistName: 'Jay Chou',
              collectionName: 'Sunny',
              releaseDate: '2003-07-31T00:00:00Z',
              artworkUrl100:
                'https://is1-ssl.mzstatic.com/image/thumb/Music/100x100bb.jpg',
              trackViewUrl: 'https://music.apple.com/us/album/12',
            },
          ],
        };
      }

      return {
        resultCount: 1,
        results: [
          {
            trackId: 11,
            trackName: '晴天',
            artistName: '周杰伦',
            collectionName: '叶惠美',
            releaseDate: '2003-07-31T00:00:00Z',
            artworkUrl100:
              'https://is1-ssl.mzstatic.com/image/thumb/Music/100x100bb.jpg',
            trackViewUrl: 'https://music.apple.com/tw/album/11',
          },
        ],
      };
    }

    if (entity === 'album') {
      return {
        resultCount: 1,
        results: [
          {
            collectionId: 21,
            artistName: '周杰伦',
            collectionName: '最伟大的作品',
            releaseDate: '2022-07-15T00:00:00Z',
            artworkUrl100:
              'https://is1-ssl.mzstatic.com/image/thumb/Music/100x100bb.jpg',
            artistViewUrl: 'https://music.apple.com/tw/artist/21',
          },
        ],
      };
    }

    return { resultCount: 0, results: [] };
  }

  if (host === 'api.deezer.com') {
    if (url.pathname === '/search/artist') {
      return {
        data: [
          {
            id: 31,
            name: '周杰伦',
            picture_xl:
              'https://cdn-images.dzcdn.net/images/artist/abc/1000x1000-000000-80-0-0.jpg',
            nb_album: 30,
            link: 'https://www.deezer.com/artist/31',
          },
        ],
      };
    }

    return {
      data: [
        {
          id: 41,
          title: '晴天',
          artist: { name: '周杰伦' },
          album: {
            title: '叶惠美',
            cover_big: 'https://cdn-images.dzcdn.net/images/cover/abc/500x500.jpg',
          },
          link: 'https://www.deezer.com/track/41',
        },
        {
          id: 42,
          title: '七里香',
          artist: { name: '周杰伦' },
          album: {
            title: '七里香',
            cover_medium:
              'https://cdn-images.dzcdn.net/images/cover/def/250x250.jpg',
          },
          link: 'https://www.deezer.com/track/42',
        },
      ],
    };
  }

  if (host === 'v3.sg.media-imdb.com') {
    return {
      d: [
        {
          id: 'tt0111161',
          l: 'The Shawshank Redemption',
          y: 1994,
          q: 'feature',
          qid: 'movie',
          s: 'Tim Robbins, Morgan Freeman',
          i: { imageUrl: 'https://m.media-amazon.com/images/M/abc._V1_.jpg' },
        },
        {
          id: 'nm0000001',
          l: 'Some Actor',
          qid: 'name',
          i: { imageUrl: 'https://m.media-amazon.com/images/M/actor._V1_.jpg' },
        },
      ],
    };
  }

  if (host === 'api.tvmaze.com') {
    return [
      {
        score: 1,
        show: {
          id: 82,
          name: 'Game of Thrones',
          premiered: '2011-04-17',
          url: 'https://www.tvmaze.com/shows/82/game-of-thrones',
          type: 'Scripted',
          genres: ['Drama', 'Adventure'],
          network: { name: 'HBO' },
          image: {
            original: 'https://static.tvmaze.com/uploads/images/original_untouched/1/2.jpg',
          },
        },
      },
    ];
  }

  if (host === 'store.steampowered.com') {
    return {
      items: [
        {
          id: 2358720,
          name: '黑神话：悟空',
          tiny_image:
            'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2358720/capsule_231x87.jpg',
          metascore: 81,
          price: { final_formatted: '¥ 268.00' },
        },
      ],
    };
  }

  if (host === 'openlibrary.org') {
    return {
      docs: [
        {
          key: '/works/OL1W',
          title: 'The Three-Body Problem',
          author_name: ['Cixin Liu'],
          first_publish_year: 2008,
          cover_i: 12345,
        },
      ],
    };
  }

  throw new Error(`未 mock 的请求：${url.toString()}`);
}

beforeEach(() => {
  clearCatalogCache();
  fetchCalls = [];
  activeHandler = defaultFixtures;
});

afterAll(() => {
  globalThis.fetch = originalFetch;
});

/* -------------------------------------------------------------------------- */
/*                              图片代理安全策略                               */
/* -------------------------------------------------------------------------- */

describe('validateProxyImageUrl', () => {
  test('白名单域名与子域全部通过', () => {
    const allowed = [
      'https://lain.bgm.tv/pic/cover/l/abc.jpg',
      'https://bgm.tv/x.jpg',
      'https://is1-ssl.mzstatic.com/image/thumb/Music/600x600bb.jpg',
      'https://cdn-images.dzcdn.net/images/cover/abc/500x500.jpg',
      'https://e-cdns-images.dzcdn.net/images/artist/abc.jpg',
      'https://m.media-amazon.com/images/M/abc._V1_UX600_.jpg',
      'https://static.tvmaze.com/uploads/images/medium_portrait/1.jpg',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1/header.jpg',
      'https://steamcdn-a.akamaihd.net/steam/apps/1/header.jpg',
      'https://covers.openlibrary.org/b/id/12345-L.jpg',
      'https://image.tmdb.org/t/p/w500/abc.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/a/ab/x.jpg',
    ];

    for (const raw of allowed) {
      const result = validateProxyImageUrl(raw);
      expect(result.ok, raw).toBe(true);
    }
  });

  test('允许末尾带点的 FQDN 写法（归一化后仍在白名单）', () => {
    const result = validateProxyImageUrl('https://lain.bgm.tv./pic/cover/l/abc.jpg');
    expect(result.ok).toBe(true);
  });

  test('拒绝非 HTTPS 协议', () => {
    for (const raw of [
      'http://lain.bgm.tv/x.jpg',
      'file:///etc/passwd',
      'data:image/png;base64,AAAA',
      'javascript:alert(1)',
      'ftp://lain.bgm.tv/x.jpg',
      '//lain.bgm.tv/x.jpg',
    ]) {
      expect(validateProxyImageUrl(raw).ok, raw).toBe(false);
    }
  });

  test('拒绝 localhost、回环、云元数据与内网主机（SSRF）', () => {
    for (const raw of [
      'https://localhost/x.jpg',
      'https://localhost:443/x.jpg',
      'https://127.0.0.1/x.jpg',
      'https://127.1/x.jpg',
      'https://169.254.169.254/latest/meta-data/iam/security-credentials/',
      'https://10.0.0.8/x.jpg',
      'https://192.168.1.1/x.jpg',
      'https://[::1]/x.jpg',
      'https://[fd00::1]/x.jpg',
      'https://metadata/x.jpg',
      'https://metadata.internal/x.jpg',
      'https://printer.local/x.jpg',
      'https://service.lan/x.jpg',
      'https://example.test/x.jpg',
    ]) {
      const result = validateProxyImageUrl(raw);
      expect(result.ok, raw).toBe(false);
    }
  });

  test('拒绝带用户名/密码的 URL', () => {
    const result = validateProxyImageUrl('https://user:pass@lain.bgm.tv/x.jpg');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain('凭据');
  });

  test('拒绝前缀欺骗域名', () => {
    for (const raw of [
      'https://evil-mzstatic.com/x.jpg',
      'https://mzstatic.com.evil.com/x.jpg',
      'https://notmedia-amazon.com/x.jpg',
      'https://lain.bgm.tv.evil.com/x.jpg',
      'https://evil-mzstatic.com./x.jpg',
    ]) {
      expect(validateProxyImageUrl(raw).ok, raw).toBe(false);
    }
  });

  test('拒绝非 443 端口', () => {
    expect(validateProxyImageUrl('https://lain.bgm.tv:8443/x.jpg').ok).toBe(false);
    expect(validateProxyImageUrl('https://lain.bgm.tv:443/x.jpg').ok).toBe(true);
  });

  test('拒绝空值与畸形地址', () => {
    for (const raw of ['', '   ', 'not a url', 'https://']) {
      expect(validateProxyImageUrl(raw).ok, raw).toBe(false);
    }
  });

  test('isAllowedImageHost 只做精确/子域匹配', () => {
    expect(ALLOWED_IMAGE_HOSTS).toContain('mzstatic.com');
    expect(isAllowedImageHost('is1-ssl.mzstatic.com')).toBe(true);
    expect(isAllowedImageHost('mzstatic.com')).toBe(true);
    expect(isAllowedImageHost('evil-mzstatic.com')).toBe(false);
  });

  test('toProxyImageUrl 生成同源代理地址，非法地址返回 undefined', () => {
    const raw = 'https://lain.bgm.tv/pic/cover/l/abc.jpg';
    const proxied = toProxyImageUrl(raw);
    expect(proxied).toBe(`/api/image-proxy?url=${encodeURIComponent(raw)}`);
    expect(toProxyImageUrl('http://lain.bgm.tv/x.jpg')).toBeUndefined();
    expect(toProxyImageUrl('https://evil-mzstatic.com/x.jpg')).toBeUndefined();
    expect(toProxyImageUrl()).toBeUndefined();
    expect(toProxyImageUrl('   ')).toBeUndefined();
  });

  test('extractDirectImageUrl 仅还原合法白名单图片地址', () => {
    const raw = 'https://lain.bgm.tv/pic/cover/l/abc.jpg';
    expect(extractDirectImageUrl(`/api/image-proxy?url=${encodeURIComponent(raw)}`)).toBe(raw);
    expect(
      extractDirectImageUrl(`/api/image-proxy?url=${encodeURIComponent('http://127.0.0.1/x.jpg')}`),
    ).toBeUndefined();
    expect(extractDirectImageUrl('https://lain.bgm.tv/pic/cover/l/abc.jpg')).toBeUndefined();
    expect(extractDirectImageUrl(undefined)).toBeUndefined();
  });
});

/* -------------------------------------------------------------------------- */
/*                                  聚合搜索                                   */
/* -------------------------------------------------------------------------- */

describe('searchCatalog', () => {
  test('七种实体类型均可解析，并统一走图片代理', async () => {
    const expectations: Array<{
      type: CatalogEntityType;
      providers: CatalogProvider[];
      min: number;
    }> = [
      { type: 'song', providers: ['itunes', 'deezer'], min: 2 },
      { type: 'artist', providers: ['deezer', 'itunes'], min: 1 },
      { type: 'anime', providers: ['bangumi'], min: 1 },
      { type: 'movie_tv', providers: ['bangumi', 'imdb', 'tvmaze'], min: 3 },
      { type: 'book', providers: ['bangumi', 'openlibrary'], min: 2 },
      { type: 'game', providers: ['bangumi', 'steam'], min: 1 },
      { type: 'podcast', providers: ['itunes'], min: 1 },
    ];

    for (const expectation of expectations) {
      const response = await searchCatalog(expectation.type, '测试');
      expect(response.cached, expectation.type).toBe(false);
      expect(response.providersTried, expectation.type).toEqual(expectation.providers);
      expect(response.items.length, expectation.type).toBeGreaterThanOrEqual(expectation.min);

      for (const item of response.items) {
        expect(item.id.length).toBeGreaterThan(0);
        expect(item.title.length).toBeGreaterThan(0);
        if (item.imageUrl) {
          expect(item.imageUrl.startsWith('/api/image-proxy?url='), item.imageUrl).toBe(true);
        }
      }
    }
  });

  test('song：iTunes 与 Deezer 同标题去重，封面升级为 600x600bb', async () => {
    const response = await searchCatalog('song', '晴天');
    expect(response.items).toHaveLength(2);

    const sunny = response.items.find((item) => item.title === '晴天');
    expect(sunny).toBeDefined();
    expect(sunny?.provider).toBe('itunes');
    expect(decodeURIComponent(sunny?.imageUrl ?? '')).toContain('600x600bb');

    const qilixiang = response.items.find((item) => item.title === '七里香');
    expect(qilixiang?.provider).toBe('deezer');
    expect(qilixiang?.subtitle).toContain('周杰伦');
  });

  test('artist：Deezer 头像优先，iTunes 同歌手专辑被合并', async () => {
    const response = await searchCatalog('artist', '周杰伦');
    expect(response.items).toHaveLength(1);
    expect(response.items[0]?.provider).toBe('deezer');
    expect(response.items[0]?.subtitle).toBe('30 张专辑');
    expect(decodeURIComponent(response.items[0]?.imageUrl ?? '')).toContain('dzcdn.net');
  });

  test('movie_tv：IMDb 图片压缩到 UX600，非影视类型被过滤', async () => {
    const response = await searchCatalog('movie_tv', 'Dune');
    const imdb = response.items.find((item) => item.provider === 'imdb');
    expect(imdb?.title).toBe('The Shawshank Redemption');
    expect(imdb?.year).toBe('1994');
    expect(decodeURIComponent(imdb?.imageUrl ?? '')).toContain('UX600');
    expect(response.items.some((item) => item.title === 'Some Actor')).toBe(false);
    expect(response.items.some((item) => item.provider === 'tvmaze')).toBe(true);
  });

  test('podcast：cn 无结果时自动回退 us', async () => {
    const response = await searchCatalog('podcast', 'The Daily');
    expect(response.items[0]?.title).toBe('The Daily');

    const countries = fetchCalls
      .filter((call) => new URL(call.url).hostname === 'itunes.apple.com')
      .map((call) => new URL(call.url).searchParams.get('country'));
    expect(countries).toEqual(['cn', 'us']);
  });

  test('book：Open Library 超时被记录 warning，Bangumi 结果不受影响', async () => {
    installMock((url, init) => {
      if (url.hostname === 'openlibrary.org') throw timeoutError();
      return defaultFixtures(url, init);
    });

    const response = await searchCatalog('book', '三体');
    expect(response.items).toHaveLength(1);
    expect(response.items[0]?.provider).toBe('bangumi');
    expect(response.warning).toContain('Open Library');
    expect(response.warning).toContain('请求超时');
  });

  test('book：Open Library 返回 422（短词限制）时静默跳过不报故障 warning', async () => {
    installMock((url, init) => {
      if (url.hostname === 'openlibrary.org') {
        return new Response('{"detail":"Query too short"}', { status: 422 });
      }
      return defaultFixtures(url, init);
    });

    const response = await searchCatalog('book', '三体');
    expect(response.items).toHaveLength(1);
    expect(response.items[0]?.provider).toBe('bangumi');
    expect(response.warning).toBeUndefined();
  });

  test('单源 500 时优雅降级，不抛错', async () => {
    installMock((url, init) => {
      if (url.hostname === 'api.bgm.tv') {
        return new Response('upstream error', { status: 500 });
      }
      return defaultFixtures(url, init);
    });

    const response = await searchCatalog('game', '黑神话');
    expect(response.items).toHaveLength(1);
    expect(response.items[0]?.provider).toBe('steam');
    expect(response.warning).toContain('Bangumi');
  });

  test('全部数据源失败时返回空结果与 warning，而不是抛错', async () => {
    installMock((url) => {
      if (url.hostname === 'itunes.apple.com') {
        return new Response('bad gateway', { status: 502 });
      }
      return defaultFixtures(url, {});
    });

    const response = await searchCatalog('podcast', '任何播客');
    expect(response.items).toEqual([]);
    expect(response.warning).toContain('iTunes');
  });

  test('10 分钟缓存命中，返回 cached: true 且不重复请求', async () => {
    const first = await searchCatalog('anime', '葬送的芙莉莲');
    const callCount = fetchCalls.length;

    const second = await searchCatalog('anime', '葬送的芙莉莲');
    expect(second.cached).toBe(true);
    expect(second.items).toEqual(first.items);
    expect(second.providersTried).toEqual(first.providersTried);
    expect(fetchCalls.length).toBe(callCount);
  });

  test('clearCatalogCache 后重新请求数据源', async () => {
    await searchCatalog('anime', '芙莉莲');
    const callCount = fetchCalls.length;

    clearCatalogCache();
    const response = await searchCatalog('anime', '芙莉莲');
    expect(response.cached).toBe(false);
    expect(fetchCalls.length).toBeGreaterThan(callCount);
  });

  test('空关键词直接返回提示，不发请求', async () => {
    const response = await searchCatalog('song', '   ');
    expect(response.items).toEqual([]);
    expect(response.warning).toContain('关键词');
    expect(fetchCalls).toHaveLength(0);
  });
});

/* -------------------------------------------------------------------------- */
/*                                  路由处理                                   */
/* -------------------------------------------------------------------------- */

describe('GET /api/catalog/search', () => {
  test('合法参数返回 200 与 5 分钟缓存头', async () => {
    const response = await searchRoute(
      new Request('http://localhost/api/catalog/search?type=song&q=%E6%99%B4%E5%A4%A9'),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=300');

    const body = (await response.json()) as { items: unknown[]; cached: boolean };
    expect(body.items.length).toBeGreaterThan(0);
    expect(body.cached).toBe(false);
  });

  test('非法 type / 空 q / 超长 q 返回 400', async () => {
    const cases = [
      'type=unknown&q=test',
      'type=song&q=',
      `type=song&q=${'a'.repeat(81)}`,
    ];

    for (const query of cases) {
      const response = await searchRoute(
        new Request(`http://localhost/api/catalog/search?${query}`),
      );
      expect(response.status, query).toBe(400);
      expect(response.headers.get('Cache-Control')).toBe('no-store');
      const body = (await response.json()) as { error: string };
      expect(body.error.length).toBeGreaterThan(0);
    }
  });
});

describe('GET /api/image-proxy', () => {
  test('拒绝不在白名单的地址', async () => {
    const response = await imageProxyRoute(
      new Request('http://localhost/api/image-proxy?url=http%3A%2F%2F127.0.0.1%2Fx.jpg'),
    );
    expect(response.status).toBe(400);
    expect(fetchCalls).toHaveLength(0);
  });

  test('缺少 url 参数返回 400', async () => {
    const response = await imageProxyRoute(
      new Request('http://localhost/api/image-proxy'),
    );
    expect(response.status).toBe(400);
  });

  test('成功转发图片并附带安全与缓存响应头', async () => {
    const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
    installMock((url) => {
      if (url.hostname === 'lain.bgm.tv') {
        return new Response(bytes, {
          status: 200,
          headers: {
            'Content-Type': 'image/png',
            'Content-Length': String(bytes.byteLength),
          },
        });
      }
      return new Response('unexpected', { status: 500 });
    });

    const target = encodeURIComponent('https://lain.bgm.tv/pic/cover/l/abc.png');
    const response = await imageProxyRoute(
      new Request(`http://localhost/api/image-proxy?url=${target}`),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('image/png');
    expect(response.headers.get('Cache-Control')).toContain('public, max-age=86400');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
    // 必须使用 manual 而非 error，避免旧 compatibility_date 的 Cloudflare Workers 抛 TypeError 全线 502
    expect(fetchCalls[0]?.init.redirect).toBe('manual');
  });

  test('允许白名单内的 302 重定向（如 Open Library -> archive.org）', async () => {
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    installMock((url) => {
      if (url.hostname === 'covers.openlibrary.org') {
        return new Response(null, {
          status: 302,
          headers: {
            Location: 'https://ia800100.us.archive.org/covers/12345-L.png',
          },
        });
      }
      if (url.hostname === 'ia800100.us.archive.org') {
        return new Response(pngBytes, {
          status: 200,
          headers: {
            'Content-Type': 'application/octet-stream',
          },
        });
      }
      return new Response('unexpected', { status: 500 });
    });

    const target = encodeURIComponent('https://covers.openlibrary.org/b/id/12345-L.jpg');
    const response = await imageProxyRoute(
      new Request(`http://localhost/api/image-proxy?url=${target}`),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('image/png');
    expect(fetchCalls).toHaveLength(2);
  });

  test('拒绝跳转到非白名单地址的 302 重定向（防 SSRF 绕过）', async () => {
    installMock((url) => {
      if (url.hostname === 'lain.bgm.tv') {
        return new Response(null, {
          status: 302,
          headers: {
            Location: 'http://127.0.0.1/secret',
          },
        });
      }
      return new Response('should never be fetched', { status: 200 });
    });

    const target = encodeURIComponent('https://lain.bgm.tv/pic/cover/l/abc.jpg');
    const response = await imageProxyRoute(
      new Request(`http://localhost/api/image-proxy?url=${target}`),
    );

    expect(response.status).toBe(502);
    expect(fetchCalls).toHaveLength(1);
  });

  test('上游非图片内容返回 415', async () => {
    installMock(
      () =>
        new Response('<html>not an image</html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html' },
        }),
    );

    const target = encodeURIComponent('https://lain.bgm.tv/x.jpg');
    const response = await imageProxyRoute(
      new Request(`http://localhost/api/image-proxy?url=${target}`),
    );
    expect(response.status).toBe(415);
  });

  test('超过 8MB 返回 413', async () => {
    installMock(
      () =>
        new Response(new Uint8Array([1]), {
          status: 200,
          headers: {
            'Content-Type': 'image/jpeg',
            'Content-Length': String(8 * 1024 * 1024 + 1),
          },
        }),
    );

    const target = encodeURIComponent('https://lain.bgm.tv/x.jpg');
    const response = await imageProxyRoute(
      new Request(`http://localhost/api/image-proxy?url=${target}`),
    );
    expect(response.status).toBe(413);
  });

  test('上游重定向/网络错误返回 502', async () => {
    installMock(() => {
      throw new TypeError('unexpected redirect');
    });

    const target = encodeURIComponent('https://lain.bgm.tv/x.jpg');
    const response = await imageProxyRoute(
      new Request(`http://localhost/api/image-proxy?url=${target}`),
    );
    expect(response.status).toBe(502);
  });
});
