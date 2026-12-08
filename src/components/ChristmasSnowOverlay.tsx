'use client';

import { useEffect, useRef } from 'react';
import type { ThemeVisualSpec } from '@/lib/themes';
import { SantaSleighArt } from './ChristmasArtwork';

interface SnowFlake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  swayPhase: number;
  swayAmp: number;
  alpha: number;
  kind: 'soft' | 'crystal' | 'gold';
}

interface ChristmasSnowOverlayProps {
  enabled: boolean;
  theme: ThemeVisualSpec;
}

/**
 * 圣诞初雪季节氛围层：
 * - 专为暖纸杂志 / 手账 / 影院 / 红黑报 4 套主题调校雪花色调与轻柔阴影，保证浅色暖纸上也清晰柔和不刺眼；
 * - 全程 pointer-events-none 不阻挡任何交互；
 * - 自动响应 prefers-reduced-motion 与后台标签页暂停以节省电量。
 */
export function ChristmasSnowOverlay({
  enabled,
  theme,
}: ChristmasSnowOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const count = width < 640 ? 28 : 50;
    const flakes: SnowFlake[] = Array.from({ length: count }, (_, i) => {
      const rand = Math.random();
      const kind: SnowFlake['kind'] =
        i % 7 === 0 ? 'gold' : i % 4 === 0 ? 'crystal' : 'soft';
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: kind === 'crystal' ? 2.6 + rand * 2.4 : kind === 'gold' ? 1.4 + rand * 1.4 : 2 + rand * 3.2,
        // 舒缓优雅的冬日慢飘速度（并按帧间隔归一化，120Hz 高刷屏也不会变快）
        vy: 0.14 + rand * 0.24,
        vx: -0.08 + Math.random() * 0.16,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 0.12 + Math.random() * 0.22,
        alpha: 0.45 + Math.random() * 0.45,
        kind,
      };
    });

    const drawCrystal = (x: number, y: number, r: number, stroke: string) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(r, 0);
        ctx.stroke();
        ctx.rotate(Math.PI / 3);
      }
      ctx.restore();
    };

    const drawFrame = (advance: boolean, dt = 1) => {
      ctx.clearRect(0, 0, width, height);

      for (const f of flakes) {
        if (advance) {
          f.swayPhase += 0.006 * dt;
          f.y += f.vy * dt;
          f.x += (f.vx + Math.sin(f.swayPhase) * f.swayAmp) * dt;

          if (f.y > height + 12) {
            f.y = -12;
            f.x = Math.random() * width;
          }
          if (f.x > width + 12) f.x = -12;
          if (f.x < -12) f.x = width + 12;
        }

        if (f.kind === 'gold') {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = theme.isDark
            ? `rgba(229, 185, 116, ${f.alpha * 0.68})`
            : `rgba(198, 134, 58, ${f.alpha * 0.45})`;
          ctx.fill();
        } else if (f.kind === 'crystal') {
          const stroke = theme.isDark
            ? `rgba(255, 250, 240, ${f.alpha * 0.72})`
            : `rgba(138, 122, 108, ${f.alpha * 0.42})`;
          drawCrystal(f.x, f.y, f.r, stroke);
        } else {
          ctx.save();
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          if (theme.isDark) {
            ctx.fillStyle = `rgba(255, 252, 245, ${f.alpha * 0.74})`;
            ctx.shadowColor = 'rgba(255, 245, 224, 0.35)';
            ctx.shadowBlur = 5;
          } else {
            // 浅色暖纸与白卡上均柔和可见：清透冰白核心 + 极细冬雾灰蓝外晕
            ctx.fillStyle = `rgba(248, 251, 255, ${Math.min(0.95, f.alpha + 0.12)})`;
            ctx.shadowColor = 'rgba(116, 134, 150, 0.42)';
            ctx.shadowBlur = 4;
          }
          ctx.fill();
          ctx.restore();
        }
      }
    };

    if (prefersReduced) {
      drawFrame(false);
      const onStaticResize = () => {
        resize();
        drawFrame(false);
      };
      window.addEventListener('resize', onStaticResize);
      return () => window.removeEventListener('resize', onStaticResize);
    }

    let rafId = 0;
    let running = true;
    let lastTime = performance.now();

    const loop = (now: number) => {
      if (!running) return;
      const dt = Math.min(Math.max((now - lastTime) / 16.667, 0.2), 2.5);
      lastTime = now;
      if (document.visibilityState === 'visible') {
        drawFrame(true, dt);
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    window.addEventListener('resize', resize);
    return () => {
      running = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [enabled, theme.isDark]);

  if (!enabled) return null;

  return (
    <>
      {/* 顶部极柔和的冬日初雪氛围晕染，让浅色暖纸主题也能衬托出精致飘雪 */}
      <div
        aria-hidden="true"
        style={{
          background: theme.isDark
            ? 'linear-gradient(180deg, rgba(229, 185, 116, 0.08) 0%, rgba(162, 188, 212, 0.04) 24%, transparent 55%)'
            : 'linear-gradient(180deg, rgba(188, 204, 214, 0.28) 0%, rgba(212, 163, 89, 0.06) 24%, transparent 52%)',
        }}
        className="pointer-events-none fixed inset-x-0 top-0 h-64 z-10"
      />
      {/* 圣诞老人驾驯鹿雪橇全屏悠然巡航（高低起伏掠过整个页面视野，全程不挡任何点击交互） */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-20 overflow-hidden"
      >
        <div className="animate-sleigh-flight inline-block">
          <SantaSleighArt
            theme={theme}
            className="w-44 sm:w-64 h-auto drop-shadow-[0_6px_14px_rgba(45,32,20,0.18)]"
          />
        </div>
      </div>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-20"
      />
    </>
  );
}
