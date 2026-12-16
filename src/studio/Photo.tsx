import { useEffect, useState } from 'react';
import { UserRound, ImageOff } from 'lucide-react';
import { coverChoices } from '@/lib/media';
import { Cover } from '@/lib/annual';
import { useStudio } from '@/lib/studio';
function canvas(w: number, h: number) {
  const el = document.createElement('canvas');
  el.width = Math.max(1, Math.round(w));
  el.height = Math.max(1, Math.round(h));
  const ctx = el.getContext('2d');
  if (!ctx) throw new Error();
  return ctx;
}
async function load(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}
export async function compressUploadedImage(file: File) {
  const src = URL.createObjectURL(file);
  try {
    const im = await load(src);
    const s = Math.min(1, 1200 / Math.max(im.width, im.height));
    const out = canvas(im.width * s, im.height * s);
    out.fillStyle = 'white';
    out.fillRect(0, 0, out.canvas.width, out.canvas.height);
    out.drawImage(im, 0, 0, out.canvas.width, out.canvas.height);
    return out.canvas.toDataURL('image/jpeg', 0.84);
  } finally {
    URL.revokeObjectURL(src);
  }
}
async function privacy(src: string, pixels: boolean) {
  const im = await load(src),
    scale = 1 / Math.max(im.width, im.height);
  const dim = pixels ? 14 : 8;
  const tiny = canvas(im.width * dim * scale, im.height * dim * scale);
  tiny.drawImage(im, 0, 0, tiny.canvas.width, tiny.canvas.height);
  const out = canvas(im.width * 640 * scale, im.height * 640 * scale);
  out.imageSmoothingEnabled = !pixels;
  out.imageSmoothingQuality = 'high';
  out.drawImage(tiny.canvas, 0, 0, out.canvas.width, out.canvas.height);
  return out.canvas.toDataURL('image/jpeg', 0.92);
}
export function Photo({
  image,
  temp,
  thumbnail,
}: {
  image: Cover;
  temp?: string;
  thumbnail?: boolean;
}) {
  const local = useStudio((s) => s.photos[image.localBlobId || '']);
  const original = temp || local || image.url;
  const [retry, next] = useState({ original: '', index: 0 });
  const index = original === retry.original ? retry.index : 0;
  const candidates = original ? coverChoices(original) : [];
  const src = candidates[index];
  const filter = image.privacyFilter;
  const [result, setResult] = useState<{ src: string; filter?: string; output?: string }>();
  const needsFilter = filter === 'pixelate' || filter === 'blur';
  useEffect(() => {
    if (!needsFilter || !src) return;
    let alive = true;
    privacy(src, filter === 'pixelate')
      .then((output) => {
        if (alive) setResult({ src, filter, output });
      })
      .catch(() => {
        if (alive && original) next({ original, index: index + 1 });
      });
    return () => {
      alive = false;
    };
  }, [filter, src, needsFilter, index, original]);
  if (filter === 'silhouette')
    return (
      <div className="silhouette">
        <UserRound fill="currentColor" />
      </div>
    );
  const current = result && result.src === src && result.filter === filter ? result : null;
  if (src && needsFilter && !current) return <div data-pending>处理中…</div>;
  const url = needsFilter ? current?.output : src;
  if (!url)
    return (
      <span className="missing" data-failed>
        <ImageOff />
        {!thumbnail && '配图无法加载'}
      </span>
    );
  return (
    <img
      alt=""
      src={url}
      loading={thumbnail ? 'lazy' : 'eager'}
      onError={() => {
        if (original) next({ original, index: index + 1 });
      }}
    />
  );
}
