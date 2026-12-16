import { approved } from '@/lib/media';
const max = 8 * 1024 * 1024;
function sniff(b: Uint8Array) {
  const head = String.fromCharCode(...b.slice(0, 16));
  if (head.startsWith('\xff\xd8\xff')) return 'image/jpeg';
  if (head.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png';
  if (/^GIF8[79]a/.test(head)) return 'image/gif';
  if (head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP') return 'image/webp';
  if (head.slice(4, 12) === 'ftypavif') return 'image/avif';
}
export async function GET(req: Request) {
  let url = new URL(req.url).searchParams.get('url') || '';
  const fail = (status: number) => new Response(null, { status });
  try {
    const signal = AbortSignal.timeout(12000);
    for (let redirects = 0; redirects <= 3; redirects++) {
      if (!approved(url)) return fail(400);
      const response = await fetch(url, {
        signal,
        redirect: 'manual',
        cache: 'no-store',
        headers: {
          Accept: 'image/jpeg,image/png,image/webp,image/*',
          'User-Agent': 'MostAnnual/1.0 (https://most-of-year.cc)',
        },
      });
      const target = response.headers.get('location');
      if (response.status >= 300 && response.status < 400 && target) {
        await response.body?.cancel();
        url = new URL(target, url).href;
        continue;
      }
      if (!response.ok || !response.body) return fail(502);
      if (Number(response.headers.get('content-length')) > max) {
        await response.body.cancel();
        return fail(413);
      }
      const content = response.headers.get('content-type')?.split(';')[0].toLowerCase();
      if (content && !content.startsWith('image/') && content !== 'application/octet-stream')
        return fail(415);
      const reader = response.body.getReader(),
        chunks: Uint8Array[] = [];
      let size = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > max) {
          await reader.cancel();
          return fail(413);
        }
        chunks.push(value);
      }
      const full = new Uint8Array(size);
      let offset = 0;
      for (const chunk of chunks) {
        full.set(chunk, offset);
        offset += chunk.length;
      }
      const type = sniff(full);
      if (!type) return fail(415);
      return new Response(full, {
        headers: {
          'Content-Type': type,
          'X-Content-Type-Options': 'nosniff',
          'Cross-Origin-Resource-Policy': 'cross-origin',
          'Cache-Control': 'public, max-age=86400',
        },
      });
    }
  } catch {
    return fail(502);
  }
  return fail(502);
}
