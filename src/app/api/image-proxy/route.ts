import { validateProxyImageUrl } from '@/lib/catalog/proxy-security';

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const UPSTREAM_TIMEOUT_MS = 8000;
const MAX_URL_LENGTH = 4096;

function errorResponse(message: string, status: number): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function isTimeoutError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === 'TimeoutError' || error.name === 'AbortError')
  );
}

/**
 * `GET /api/image-proxy?url=...`
 *
 * 只转发白名单 CDN 上的 HTTPS 图片：
 * - 二次校验由 `validateProxyImageUrl` 完成；
 * - 禁止跟随重定向（`redirect: 'error'`），避免 302 绕过域名白名单；
 * - 校验 `Content-Type` 与 8MB 体积上限；
 * - 返回长缓存 + `nosniff`，并附加 CSP，杜绝 SVG 内联脚本。
 */
export async function GET(request: Request): Promise<Response> {
  let urlParam: string | null;
  try {
    urlParam = new URL(request.url).searchParams.get('url');
  } catch {
    return errorResponse('请求地址不合法', 400);
  }

  if (!urlParam || urlParam.trim().length === 0) {
    return errorResponse('缺少 url 参数', 400);
  }
  if (urlParam.length > MAX_URL_LENGTH) {
    return errorResponse('url 参数过长', 400);
  }

  const validation = validateProxyImageUrl(urlParam);
  if (!validation.ok) {
    return errorResponse(validation.reason, 400);
  }

  let upstream: Response;
  try {
    upstream = await fetch(validation.url.toString(), {
      redirect: 'error',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      headers: {
        'User-Agent': 'YearMost2026/1.0',
        Accept: 'image/avif,image/webp,image/*,*/*;q=0.8',
      },
    });
  } catch (error) {
    if (isTimeoutError(error)) {
      return errorResponse('上游图片请求超时', 504);
    }
    return errorResponse('上游图片请求失败或发生了不被允许的重定向', 502);
  }

  if (!upstream.ok) {
    return errorResponse(`上游图片返回 ${upstream.status}`, 502);
  }

  const contentType = (upstream.headers.get('content-type') ?? '')
    .split(';')[0]!
    .trim()
    .toLowerCase();
  if (!contentType.startsWith('image/')) {
    try {
      await upstream.body?.cancel();
    } catch {
      // 忽略取消流的异常。
    }
    return errorResponse('上游返回的不是图片', 415);
  }

  const declaredLength = Number(upstream.headers.get('content-length') ?? '');
  if (Number.isFinite(declaredLength) && declaredLength > MAX_IMAGE_BYTES) {
    try {
      await upstream.body?.cancel();
    } catch {
      // 忽略取消流的异常。
    }
    return errorResponse('图片体积超过 8MB 限制', 413);
  }

  let bytes: ArrayBuffer;
  try {
    bytes = await upstream.arrayBuffer();
  } catch (error) {
    if (isTimeoutError(error)) {
      return errorResponse('读取上游图片超时', 504);
    }
    return errorResponse('读取上游图片失败', 502);
  }

  if (bytes.byteLength === 0) {
    return errorResponse('上游返回了空图片', 502);
  }
  if (bytes.byteLength > MAX_IMAGE_BYTES) {
    return errorResponse('图片体积超过 8MB 限制', 413);
  }

  return new Response(bytes, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Length': String(bytes.byteLength),
      'Cache-Control': 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Content-Disposition': 'inline',
      'Cross-Origin-Resource-Policy': 'cross-origin',
    },
  });
}
