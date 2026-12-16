import { validateProxyImageUrl } from '@/lib/catalog/proxy-security';

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const UPSTREAM_TIMEOUT_MS = 8000;
const MAX_URL_LENGTH = 4096;
const MAX_REDIRECT_HOPS = 3;

const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

type WorkersFetchInit = RequestInit & {
  cf?: {
    cacheTtl?: number;
    cacheEverything?: boolean;
  };
};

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

async function drainBody(response: Response): Promise<void> {
  try {
    await response.body?.cancel();
  } catch {
    // 忽略取消流时的异常。
  }
}

/** 根据文件魔数兜底识别常见位图格式，兼容部分 CDN 返回 `application/octet-stream`。 */
function sniffImageContentType(bytes: Uint8Array): string | undefined {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38
  ) {
    return 'image/gif';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return undefined;
}

/**
 * `GET /api/image-proxy?url=...`
 *
 * 只转发白名单 CDN 上的 HTTPS 图片：
 * - 二次校验由 `validateProxyImageUrl` 完成；
 * - 使用 `redirect: 'manual'`（兼容全部 Cloudflare Workers compatibility_date，
 *   避免 `redirect: 'error'` 在旧版 workerd 抛 TypeError 导致全线 502），
 *   并在最多 3 跳内对每个 `Location` 目标重新执行白名单校验，防 SSRF 绕过；
 * - 校验 `Content-Type`（含 octet-stream 魔数兜底）与 8MB 体积上限；
 * - 返回长缓存 + 边缘缓存 + `nosniff` + CSP 沙箱。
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

  const initialValidation = validateProxyImageUrl(urlParam);
  if (!initialValidation.ok) {
    return errorResponse(initialValidation.reason, 400);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    let currentUrl = initialValidation.url;
    let upstream: Response | null = null;

    for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop += 1) {
      const fetchInit: WorkersFetchInit = {
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': BROWSER_USER_AGENT,
          Accept: 'image/webp,image/png,image/jpeg,image/*;q=0.8',
        },
        cf: {
          cacheTtl: 86400,
          cacheEverything: true,
        },
      };

      let candidate: Response;
      try {
        candidate = await fetch(currentUrl.toString(), fetchInit);
      } catch (error) {
        if (isTimeoutError(error) || controller.signal.aborted) {
          console.error('[image-proxy] upstream timeout', { host: currentUrl.hostname });
          return errorResponse('上游图片请求超时', 504);
        }
        console.error('[image-proxy] upstream fetch failed', {
          host: currentUrl.hostname,
          error: error instanceof Error ? error.message : String(error),
        });
        return errorResponse('上游图片请求失败', 502);
      }

      if (REDIRECT_STATUSES.has(candidate.status)) {
        const location = candidate.headers.get('location');
        await drainBody(candidate);

        if (!location || hop >= MAX_REDIRECT_HOPS) {
          console.warn('[image-proxy] rejected redirect', {
            host: currentUrl.hostname,
            status: candidate.status,
            hop,
            hasLocation: Boolean(location),
          });
          return errorResponse('上游图片发生了不被允许的重定向', 502);
        }

        let resolvedTarget: string;
        try {
          resolvedTarget = new URL(location, currentUrl).toString();
        } catch {
          return errorResponse('上游重定向地址不合法', 502);
        }

        const nextValidation = validateProxyImageUrl(resolvedTarget);
        if (!nextValidation.ok) {
          console.warn('[image-proxy] blocked non-allowlisted redirect', {
            from: currentUrl.hostname,
            reason: nextValidation.reason,
          });
          return errorResponse('上游图片重定向目标不在白名单内', 502);
        }

        currentUrl = nextValidation.url;
        continue;
      }

      upstream = candidate;
      break;
    }

    if (!upstream) {
      return errorResponse('上游图片重定向次数过多', 502);
    }

    if (!upstream.ok) {
      const upstreamStatus = upstream.status;
      await drainBody(upstream);
      console.warn('[image-proxy] upstream non-2xx', {
        host: currentUrl.hostname,
        status: upstreamStatus,
      });
      return errorResponse(`上游图片返回 ${upstreamStatus}`, 502);
    }

    const rawContentType = (upstream.headers.get('content-type') ?? '')
      .split(';')[0]!
      .trim()
      .toLowerCase();

    const isGenericBinary =
      rawContentType === '' ||
      rawContentType === 'application/octet-stream' ||
      rawContentType === 'binary/octet-stream';

    if (!rawContentType.startsWith('image/') && !isGenericBinary) {
      await drainBody(upstream);
      return errorResponse('上游返回的不是图片', 415);
    }

    const declaredLength = Number(upstream.headers.get('content-length') ?? '');
    if (Number.isFinite(declaredLength) && declaredLength > MAX_IMAGE_BYTES) {
      await drainBody(upstream);
      return errorResponse('图片体积超过 8MB 限制', 413);
    }

    let bytes: ArrayBuffer;
    try {
      bytes = await upstream.arrayBuffer();
    } catch (error) {
      if (isTimeoutError(error) || controller.signal.aborted) {
        return errorResponse('读取上游图片超时', 504);
      }
      console.error('[image-proxy] failed reading body', {
        host: currentUrl.hostname,
        error: error instanceof Error ? error.message : String(error),
      });
      return errorResponse('读取上游图片失败', 502);
    }

    if (bytes.byteLength === 0) {
      return errorResponse('上游返回了空图片', 502);
    }
    if (bytes.byteLength > MAX_IMAGE_BYTES) {
      return errorResponse('图片体积超过 8MB 限制', 413);
    }

    let finalContentType = rawContentType;
    if (!finalContentType.startsWith('image/')) {
      const sniffed = sniffImageContentType(new Uint8Array(bytes));
      if (!sniffed) {
        return errorResponse('上游返回的不是有效图片', 415);
      }
      finalContentType = sniffed;
    }

    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': finalContentType,
        'Content-Length': String(bytes.byteLength),
        'Cache-Control': 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
        'Content-Disposition': 'inline',
        'Cross-Origin-Resource-Policy': 'cross-origin',
      },
    });
  } finally {
    clearTimeout(timeoutId);
  }
}
