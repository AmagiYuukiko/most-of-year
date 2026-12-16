'use client';

import type { PrivacyFilter } from '@/types/superlative';

/**
 * 压缩用户上传的本地图片为 WebP/JPEG DataURL，防止手机原图（10MB+）撑爆内存与 IndexedDB。
 */
export async function compressUploadedImage(
  file: File,
  maxDimension = 1200,
  quality = 0.84,
): Promise<string> {
  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadHtmlImage(dataUrl);

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;

  ctx.drawImage(img, 0, 0, width, height);

  // 优先 JPEG（在所有移动端 Safari / Chrome / 导出 Canvas 上兼容性最稳）
  return canvas.toDataURL('image/jpeg', quality);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('图片读取失败'));
    reader.readAsDataURL(file);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('图片解码失败'));
    img.src = src;
  });
}

/**
 * 在浏览器端离线把图片处理为像素马赛克 DataURL，确保在界面展示与 PNG 导出时完全一致。
 */
export async function renderPixelatedDataUrl(
  src: string,
  pixelBlocks = 16,
): Promise<string> {
  try {
    const img = await loadHtmlImage(src);
    const w = img.naturalWidth || 400;
    const h = img.naturalHeight || 400;

    const smallW = Math.max(8, Math.min(pixelBlocks, w));
    const smallH = Math.max(8, Math.round((h / w) * smallW));

    const tiny = document.createElement('canvas');
    tiny.width = smallW;
    tiny.height = smallH;
    const tCtx = tiny.getContext('2d');
    if (!tCtx) return src;
    tCtx.drawImage(img, 0, 0, smallW, smallH);

    const outW = Math.min(w, 600);
    const outH = Math.round((h / w) * outW);
    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const oCtx = out.getContext('2d');
    if (!oCtx) return src;
    oCtx.imageSmoothingEnabled = false;
    oCtx.drawImage(tiny, 0, 0, smallW, smallH, 0, 0, outW, outH);

    return out.toDataURL('image/jpeg', 0.9);
  } catch {
    return src;
  }
}

export const PRIVACY_FILTER_OPTIONS: Array<{
  id: PrivacyFilter;
  label: string;
  desc: string;
}> = [
  { id: 'none', label: '原图', desc: '清晰展示照片' },
  { id: 'blur', label: '柔和模糊', desc: '保留氛围感，保护肖像' },
  { id: 'pixelate', label: '像素马赛克', desc: '自带吐槽/匿名笑点' },
  { id: 'silhouette', label: '匿名剪影', desc: '完全隐藏原图，只留轮廓' },
];
