import type { CatalogEntityType } from '@/types/superlative';
import { searchCatalog } from '@/lib/catalog/adapters';

/** 允许的实体类型（与 `CatalogEntityType` 保持同步）。 */
const CATALOG_TYPES: readonly CatalogEntityType[] = [
  'song',
  'artist',
  'anime',
  'movie_tv',
  'book',
  'game',
  'podcast',
];

const TYPE_SET = new Set<string>(CATALOG_TYPES);

const MAX_QUERY_LENGTH = 80;

function jsonResponse(
  body: unknown,
  status: number,
  cacheControl: string,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl,
    },
  });
}

function badRequest(message: string): Response {
  return jsonResponse({ error: message }, 400, 'no-store');
}

/**
 * `GET /api/catalog/search?type=song&q=关键词`
 *
 * 统一聚合搜索入口：严格校验参数后交给适配器，结果可被浏览器/CDN 缓存 5 分钟。
 */
export async function GET(request: Request): Promise<Response> {
  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return badRequest('请求地址不合法');
  }

  const type = url.searchParams.get('type')?.trim() ?? '';
  if (!TYPE_SET.has(type)) {
    return badRequest(`type 参数必须为：${CATALOG_TYPES.join(' / ')}`);
  }

  const query = url.searchParams.get('q')?.trim() ?? '';
  if (query.length < 1 || query.length > MAX_QUERY_LENGTH) {
    return badRequest(`q 参数长度必须为 1~${MAX_QUERY_LENGTH} 个字符`);
  }

  try {
    const result = await searchCatalog(type as CatalogEntityType, query);
    return jsonResponse(result, 200, 'public, max-age=300');
  } catch (error) {
    console.warn('[catalog/search] 聚合搜索失败', error);
    return jsonResponse(
      { error: '搜索服务暂时不可用，请稍后重试' },
      500,
      'no-store',
    );
  }
}
