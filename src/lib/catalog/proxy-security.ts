/**
 * 图片代理安全策略。
 *
 * 目标：只允许把「已知媒体库 CDN」上的 HTTPS 图片通过同源 `/api/image-proxy` 转发，
 * 同时尽最大可能阻断 SSRF（内网、云元数据、IP 直连、用户信息欺骗、域名后缀欺骗）。
 *
 * 注意：域名白名单采用「精确相等 或 `.allowed` 结尾」匹配，
 * 因此 `evil-mzstatic.com` 不会命中 `mzstatic.com`，但 `is1-ssl.mzstatic.com` 会命中。
 */

/** 允许代理的图片域名（精确域名或父域，子域自动放行）。 */
export const ALLOWED_IMAGE_HOSTS: readonly string[] = [
  // Bangumi
  'lain.bgm.tv',
  'bgm.tv',
  // Apple / iTunes
  'mzstatic.com',
  // Deezer
  'dzcdn.net',
  // IMDb
  'media-amazon.com',
  // TVMaze
  'tvmaze.com',
  // Steam
  'steamstatic.com',
  'steamcdn-a.akamaihd.net',
  // Open Library（封面会 302 跳转到 archive.org）
  'openlibrary.org',
  'archive.org',
  // TMDB（预留，仍不需要 API Key 的图片 CDN）
  'image.tmdb.org',
  // Wikimedia（预留）
  'wikimedia.org',
];

/** 内网 / 保留 / 不可路由后缀，命中即拒绝。 */
const BLOCKED_HOST_SUFFIXES: readonly string[] = [
  '.localhost',
  '.local',
  '.localdomain',
  '.internal',
  '.intranet',
  '.lan',
  '.home',
  '.corp',
  '.test',
  '.invalid',
  '.example',
  '.onion',
];

const IPV4_PATTERN = /^(?:\d{1,3}\.){3}\d{1,3}$/;

export type ProxyUrlValidation =
  | { ok: true; url: URL }
  | { ok: false; reason: string };

/** 去掉末尾的点，避免 `lain.bgm.tv.` 这类 FQDN 写法绕过白名单。 */
function normalizeHostname(hostname: string): string {
  return hostname.toLowerCase().replace(/\.+$/, '');
}

/** 判断主机名是否精确命中白名单，或为其子域。 */
export function isAllowedImageHost(hostname: string): boolean {
  const host = normalizeHostname(hostname);
  if (!host) return false;

  return ALLOWED_IMAGE_HOSTS.some((allowed) => {
    const domain = allowed.toLowerCase();
    return host === domain || host.endsWith(`.${domain}`);
  });
}

/**
 * 校验一个待代理的图片 URL。
 *
 * 规则：
 * 1. 仅允许 `https:`；
 * 2. 拒绝带用户名/密码的 URL；
 * 3. 拒绝 IP 直连（IPv4 / IPv6）、localhost、单标签主机名与内网后缀；
 * 4. 仅允许 443 端口（不写端口默认即 443）；
 * 5. 主机名必须精确命中白名单或其子域。
 */
export function validateProxyImageUrl(rawUrl: string): ProxyUrlValidation {
  if (typeof rawUrl !== 'string' || rawUrl.trim().length === 0) {
    return { ok: false, reason: '缺少图片地址' };
  }

  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    return { ok: false, reason: '图片地址格式不合法' };
  }

  if (url.protocol !== 'https:') {
    return { ok: false, reason: '仅允许 HTTPS 图片地址' };
  }

  if (url.username || url.password) {
    return { ok: false, reason: '图片地址不允许包含用户凭据' };
  }

  if (url.port && url.port !== '443') {
    return { ok: false, reason: '图片地址仅允许 443 端口' };
  }

  const hostname = normalizeHostname(url.hostname);
  if (!hostname) {
    return { ok: false, reason: '图片地址缺少主机名' };
  }

  // IPv6 在 URL.hostname 中带方括号，且必然包含冒号。
  if (hostname.startsWith('[') || hostname.includes(':')) {
    return { ok: false, reason: '不允许直接访问 IP 地址' };
  }

  // IPv4 直连（URL 解析器会把 127.1 归一化为 127.0.0.1）。
  if (IPV4_PATTERN.test(hostname)) {
    return { ok: false, reason: '不允许直接访问 IP 地址' };
  }

  if (hostname === 'localhost' || hostname.endsWith('.localhost')) {
    return { ok: false, reason: '不允许访问本地主机' };
  }

  // 单个标签（如 `metadata`、`intranet`）通常是内网服务，直接拒绝。
  if (!hostname.includes('.')) {
    return { ok: false, reason: '不允许访问内网主机' };
  }

  if (BLOCKED_HOST_SUFFIXES.some((suffix) => hostname.endsWith(suffix))) {
    return { ok: false, reason: '不允许访问内网域名' };
  }

  if (!isAllowedImageHost(hostname)) {
    return { ok: false, reason: '图片域名不在白名单内' };
  }

  return { ok: true, url };
}

/**
 * 把合法的远程图片地址转换为同源代理地址；非法地址返回 `undefined`，
 * 让调用方可以安全地「无封面降级」，而不是把不可信 URL 直接交给浏览器。
 */
export function toProxyImageUrl(rawUrl?: string): string | undefined {
  if (typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;

  const result = validateProxyImageUrl(trimmed);
  if (!result.ok) return undefined;

  return `/api/image-proxy?url=${encodeURIComponent(trimmed)}`;
}

/**
 * 从 `/api/image-proxy?url=...` 中安全还原原始白名单 HTTPS 图片地址，
 * 供前端在代理异常（如上游临时拦截云端节点 IP）时做直连兜底展示。
 */
export function extractDirectImageUrl(src?: string): string | undefined {
  if (typeof src !== 'string') return undefined;
  const trimmed = src.trim();
  if (!trimmed.startsWith('/api/image-proxy?')) return undefined;

  try {
    const parsed = new URL(trimmed, 'https://local.invalid');
    const target = parsed.searchParams.get('url');
    if (!target) return undefined;
    const validation = validateProxyImageUrl(target);
    return validation.ok ? validation.url.toString() : undefined;
  } catch {
    return undefined;
  }
}
