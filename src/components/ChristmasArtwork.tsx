'use client';

import type { ThemeVisualSpec } from '@/lib/themes';

/**
 * 复古北欧绘本风圣诞视觉组件库：
 * - 圣诞老人驯鹿雪橇、覆雪圣诞树、红/绿丝带礼盒、冬青铃铛、针织袜、提灯雪人全部使用同源透明素材（public/christmas/），
 *   确保本地零跨域污染、2× 高清海报 PNG 导出稳定清晰；
 * - 卡片积雪帽采用加厚立体蓬松造型，自然隆起并超出卡片顶端边框，并随机点缀精致圣诞小装饰；
 * - 海报底纹雪花全部采用严格 1:1 比例六角冰晶矢量雪花，彻底告别拉伸变形。
 */

function getChristmasPalette(theme: ThemeVisualSpec) {
  if (theme.isDark) {
    return {
      snowTop: '#F8FBFF',
      snowMid: '#E3EEF8',
      snowShade: '#9FB7CE',
      snowOutline: 'rgba(182, 206, 228, 0.72)',
      snowShadow: 'rgba(4, 8, 16, 0.45)',
      gold: '#EAC378',
      flakeStroke: '#F2F7FD',
      flakeCore: '#FFFFFF',
      hillBack: 'rgba(182, 204, 224, 0.16)',
      hillFront: 'rgba(244, 249, 255, 0.14)',
    };
  }
  return {
    snowTop: '#FFFFFF',
    snowMid: '#F3F8FD',
    snowShade: '#C4D5E5',
    snowOutline: 'rgba(130, 152, 174, 0.52)',
    snowShadow: 'rgba(66, 86, 108, 0.18)',
    gold: '#C99335',
    flakeStroke: '#8EA8C1',
    flakeCore: '#FFFFFF',
    hillBack: 'rgba(196, 213, 229, 0.48)',
    hillFront: 'rgba(255, 255, 255, 0.86)',
  };
}

function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

interface TopOrnamentSpec {
  src: string;
  alt: string;
  side: 'left' | 'right';
  offsetClass: string;
  sizeClass: string;
  compactSizeClass: string;
  rotateClass: string;
}

const CARD_TOP_ORNAMENTS: TopOrnamentSpec[] = [
  {
    src: '/christmas/ornament-gift-red.png',
    alt: '圣诞红礼盒',
    side: 'right',
    offsetClass: 'right-4 sm:right-5 -top-[21px] sm:-top-[25px]',
    sizeClass: 'h-8 sm:h-9 w-auto',
    compactSizeClass: 'h-6 w-auto',
    rotateClass: 'rotate-[5deg]',
  },
  {
    src: '/christmas/ornament-holly-bell.png',
    alt: '冬青与金铃铛',
    side: 'left',
    offsetClass: 'left-4 sm:left-5 -top-[18px] sm:-top-[22px]',
    sizeClass: 'h-8 sm:h-9 w-auto',
    compactSizeClass: 'h-6 w-auto',
    rotateClass: '-rotate-[6deg]',
  },
  {
    src: '/christmas/ornament-gift-green.png',
    alt: '松针绿礼盒',
    side: 'right',
    offsetClass: 'right-5 sm:right-6 -top-[22px] sm:-top-[26px]',
    sizeClass: 'h-8 sm:h-9 w-auto',
    compactSizeClass: 'h-6 w-auto',
    rotateClass: '-rotate-[4deg]',
  },
  {
    src: '/christmas/snowman.svg',
    alt: '提灯小雪人',
    side: 'left',
    offsetClass: 'left-4 sm:left-5 -top-[24px] sm:-top-[28px]',
    sizeClass: 'h-9 sm:h-10 w-auto',
    compactSizeClass: 'h-7 w-auto',
    rotateClass: '-rotate-[3deg]',
  },
  {
    src: '/christmas/ornament-stocking.png',
    alt: '北欧针织圣诞袜',
    side: 'right',
    offsetClass: 'right-4 sm:right-5 -top-[23px] sm:-top-[27px]',
    sizeClass: 'h-8 sm:h-10 w-auto',
    compactSizeClass: 'h-6 w-auto',
    rotateClass: 'rotate-[7deg]',
  },
];

/**
 * 卡片顶部厚实蓬松积雪帽 + 顶部圣诞小装饰：
 * - 积雪厚度饱满且自然隆起超出卡片上边框约 12-15px，左右微微包裹卡角；
 * - 按卡片顺序与 ID 错落搭配红/绿礼盒、冬青铃铛、提灯小雪人与针织袜，避免相邻重复且自然陷入积雪中。
 */
export function CardSnowCap({
  seed,
  orderIndex,
  theme,
  compact = false,
  hideOrnament = false,
}: {
  seed: string;
  orderIndex?: number;
  theme: ThemeVisualSpec;
  compact?: boolean;
  hideOrnament?: boolean;
}) {
  const p = getChristmasPalette(theme);
  const h = hashSeed(seed);
  const variant = typeof orderIndex === 'number' ? orderIndex % 3 : h % 3;
  // 绝大多数卡片搭配小装饰，偶留 1 张纯粹厚雪呼吸感，且相邻卡片不重复同款装饰
  const showOrnament =
    !hideOrnament && (typeof orderIndex === 'number' ? orderIndex % 6 !== 5 : h % 5 !== 4);
  const ornamentIdx =
    typeof orderIndex === 'number'
      ? orderIndex % CARD_TOP_ORNAMENTS.length
      : (h >> 2) % CARD_TOP_ORNAMENTS.length;
  const ornament = CARD_TOP_ORNAMENTS[ornamentIdx]!;

  // viewBox="0 0 260 44": y=16 对应卡片顶边框，y=2..16 是隆起超出卡片顶端的厚雪丘，y=16..38 是垂坠覆盖卡顶的雪檐
  const snowShapes = [
    // 形态 0：左峰厚雪 + 右侧圆润雪丘
    {
      shadow:
        'M3,23 C12,11 32,4 58,7 C82,10 100,13 128,9 C158,5 186,4 214,9 C236,13 250,15 257,23 C259,28 255,34 246,33 C232,31 224,39 208,36 C192,33 184,26 168,31 C150,37 136,27 116,33 C96,39 80,28 60,34 C40,40 24,30 12,33 C4,35 1,29 3,23 Z',
      body:
        'M3,20 C12,8 32,2 58,5 C82,8 100,11 128,7 C158,3 186,2 214,7 C236,11 250,13 257,20 C259,25 255,30 246,29 C232,27 224,35 208,32 C192,29 184,22 168,27 C150,33 136,23 116,29 C96,35 80,24 60,30 C40,36 24,26 12,29 C4,31 1,26 3,20 Z',
      crest:
        'M18,12 C34,6 54,6 76,10 M138,9 C166,5 196,6 226,11',
      drops: [
        { cx: 52, cy: 38, rx: 3.2, ry: 2.6 },
        { cx: 164, cy: 36, rx: 2.6, ry: 2.2 },
        { cx: 214, cy: 39, rx: 2.8, ry: 2.3 },
      ],
    },
    // 形态 1：中央宽厚雪枕 + 两侧轻盈垂雪
    {
      shadow:
        'M3,24 C16,13 38,9 64,11 C94,13 116,3 148,4 C180,5 204,12 228,11 C244,10 253,16 257,23 C259,29 254,34 244,32 C228,29 214,38 196,34 C178,30 166,38 144,35 C122,32 108,26 88,32 C68,38 48,29 30,35 C16,39 3,32 3,24 Z',
      body:
        'M3,21 C16,10 38,6 64,8 C94,10 116,1 148,2 C180,3 204,9 228,8 C244,7 253,13 257,20 C259,25 254,30 244,28 C228,25 214,34 196,30 C178,26 166,34 144,31 C122,28 108,22 88,28 C68,34 48,25 30,31 C16,35 3,29 3,21 Z',
      crest:
        'M114,7 C134,3 160,4 182,8 M22,14 C36,10 52,10 66,12',
      drops: [
        { cx: 34, cy: 38, rx: 2.8, ry: 2.3 },
        { cx: 146, cy: 39, rx: 3.1, ry: 2.5 },
        { cx: 202, cy: 38, rx: 2.5, ry: 2.1 },
      ],
    },
    // 形态 2：右侧饱满高雪堆 + 左侧舒缓雪坡
    {
      shadow:
        'M3,23 C14,12 36,8 66,12 C94,16 118,8 148,10 C176,12 198,2 226,6 C244,9 253,15 257,22 C259,28 254,35 242,35 C224,35 212,28 192,34 C172,40 156,28 134,34 C112,40 94,29 72,33 C50,37 32,27 16,32 C6,35 1,29 3,23 Z',
      body:
        'M3,20 C14,9 36,5 66,9 C94,13 118,5 148,7 C176,9 198,0 226,4 C244,7 253,12 257,19 C259,25 254,31 242,31 C224,31 212,24 192,30 C172,36 156,24 134,30 C112,36 94,25 72,29 C50,33 32,23 16,28 C6,31 1,26 3,20 Z',
      crest:
        'M20,12 C38,8 56,9 72,12 M194,7 C210,3 228,5 242,10',
      drops: [
        { cx: 74, cy: 37, rx: 2.6, ry: 2.2 },
        { cx: 174, cy: 39, rx: 3.2, ry: 2.6 },
        { cx: 238, cy: 38, rx: 2.7, ry: 2.2 },
      ],
    },
  ];

  const shape = snowShapes[variant]!;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -inset-x-[4px] -top-[13px] sm:-top-[15px] z-20 select-none overflow-visible"
    >
      {/* 卡片顶端小装饰（站在厚积雪上，微微错落） */}
      {showOrnament && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={ornament.src}
          alt={ornament.alt}
          loading="eager"
          decoding="sync"
          className={[
            'absolute z-20 object-contain drop-shadow-[0_3px_5px_rgba(45,32,20,0.24)]',
            ornament.offsetClass,
            compact ? ornament.compactSizeClass : ornament.sizeClass,
            ornament.rotateClass,
          ].join(' ')}
        />
      )}

      {/* 饱满立体的厚积雪帽（超出卡顶并轻覆卡檐） */}
      <svg
        viewBox="0 0 260 44"
        preserveAspectRatio="none"
        style={{
          filter: `drop-shadow(0 3px 3px ${p.snowShadow})`,
        }}
        className={
          compact
            ? 'relative z-10 block w-full h-[27px]'
            : 'relative z-10 block w-full h-[31px] sm:h-[34px]'
        }
      >
        {/* 下层冰蓝积雪厚度阴影，赋予真实的体积与厚度感 */}
        <path d={shape.shadow} fill={p.snowShade} opacity={theme.isDark ? 0.72 : 0.92} />
        {/* 主体蓬松白雪 */}
        <path
          d={shape.body}
          fill={p.snowTop}
          stroke={p.snowOutline}
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        {/* 顶部柔光雪脊高光 */}
        <path
          d={shape.crest}
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
          opacity={theme.isDark ? 0.95 : 0.9}
        />
        {/* 檐边小雪珠 */}
        {shape.drops.map((d, idx) => (
          <ellipse
            key={idx}
            cx={d.cx}
            cy={d.cy}
            rx={d.rx}
            ry={d.ry}
            fill={p.snowTop}
            stroke={p.snowOutline}
            strokeWidth="0.9"
          />
        ))}
      </svg>
    </div>
  );
}

/**
 * 绘本水粉风圣诞老人驯鹿雪橇（使用透明本地插画 + 柔和金色星尘尾迹）。
 */
export function SantaSleighArt({
  theme,
  className = 'w-56 sm:w-72 h-auto',
}: {
  theme: ThemeVisualSpec;
  className?: string;
}) {
  const p = getChristmasPalette(theme);

  return (
    <div
      aria-hidden="true"
      className={['relative inline-flex items-center select-none', className].join(' ')}
    >
      {/* 柔和金色星尘尾迹 */}
      <svg
        viewBox="0 0 64 40"
        fill="none"
        className="w-[16%] h-auto -mr-2 shrink-0 opacity-80"
      >
        <circle cx="10" cy="24" r="2.2" fill={p.gold} opacity="0.45" />
        <circle cx="24" cy="18" r="1.8" fill={p.gold} opacity="0.65" />
        <circle cx="38" cy="28" r="2.5" fill={p.gold} opacity="0.55" />
        <path
          d="M18 11 L19.6 14.5 L23 16 L19.6 17.5 L18 21 L16.4 17.5 L13 16 L16.4 14.5 Z"
          fill={p.gold}
          opacity="0.75"
        />
        <path
          d="M46 10 L47.2 12.6 L49.8 13.8 L47.2 15 L46 17.6 L44.8 15 L42.2 13.8 L44.8 12.6 Z"
          fill={p.gold}
          opacity="0.8"
        />
        <path
          d="M6 31 Q30 26 58 29"
          stroke={p.gold}
          strokeWidth="1.4"
          strokeDasharray="3 5"
          strokeLinecap="round"
          opacity="0.55"
        />
      </svg>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/christmas/santa-sleigh.png"
        alt=""
        loading="eager"
        decoding="sync"
        className="w-[86%] h-auto block object-contain drop-shadow-[0_4px_10px_rgba(45,32,20,0.16)]"
      />
    </div>
  );
}

/**
 * 底部冬日绘本风景带：覆雪圣诞树、暖色礼物盒与提灯雪人站在起伏雪坡上，
 * 兼顾主页面底部与 2× 高清导出海报底栏。
 */
export function ChristmasTreeGiftsScene({
  theme,
  compact = false,
}: {
  theme: ThemeVisualSpec;
  compact?: boolean;
}) {
  const p = getChristmasPalette(theme);

  return (
    <div
      aria-hidden="true"
      className={[
        'pointer-events-none relative w-full select-none overflow-hidden',
        compact ? 'h-[116px] sm:h-[136px]' : 'h-[138px] sm:h-[180px]',
      ].join(' ')}
    >
      {/* 底部柔缓双层雪坡地平线 */}
      <svg
        viewBox="0 0 960 90"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 block w-full h-[54px] sm:h-[68px]"
      >
        <path
          d="M0,48 Q180,14 380,42 T760,34 T960,46 L960,90 L0,90 Z"
          fill={p.hillBack}
        />
        <path
          d="M0,62 Q240,30 520,56 T960,52 L960,90 L0,90 Z"
          fill={p.hillFront}
        />
      </svg>

      {/* 左侧景致：绘本水粉大圣诞树 + 树下红绿礼物盒 */}
      <div className="absolute bottom-1 left-2 sm:left-6 flex items-end gap-0.5 sm:gap-1.5 z-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/christmas/christmas-tree.png"
          alt=""
          loading="eager"
          decoding="sync"
          className={
            compact
              ? 'h-[104px] sm:h-[124px] w-auto object-contain drop-shadow-[0_4px_8px_rgba(40,30,20,0.16)]'
              : 'h-[126px] sm:h-[168px] w-auto object-contain drop-shadow-[0_5px_12px_rgba(40,30,20,0.18)]'
          }
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/christmas/ornament-gift-red.png"
          alt=""
          loading="eager"
          decoding="sync"
          className={
            compact
              ? '-ml-4 mb-1.5 h-8 sm:h-10 w-auto object-contain drop-shadow-xs'
              : '-ml-5 mb-2 h-10 sm:h-13 w-auto object-contain drop-shadow-sm'
          }
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/christmas/ornament-gift-green.png"
          alt=""
          loading="eager"
          decoding="sync"
          className={
            compact
              ? '-ml-1.5 mb-1.5 h-7 sm:h-9 w-auto object-contain drop-shadow-xs'
              : '-ml-2 mb-2 h-9 sm:h-12 w-auto object-contain drop-shadow-sm'
          }
        />
      </div>

      {/* 中央静谧雪夜星芒与精致小雪花 */}
      <div className="hidden sm:flex absolute inset-x-0 bottom-8 justify-center items-center gap-12 opacity-65 z-10">
        <SnowflakeCrystal size={16} color={p.flakeStroke} />
        <svg viewBox="0 0 24 24" className="h-4 w-4">
          <path
            d="M12 2 L14 10 L22 12 L14 14 L12 22 L10 14 L2 12 L10 10 Z"
            fill={p.gold}
          />
        </svg>
        <SnowflakeCrystal size={14} color={p.flakeStroke} />
      </div>

      {/* 右侧景致：提灯暖帽雪人 + 礼盒 + 呼应圣诞树 */}
      <div className="absolute bottom-1 right-2 sm:right-6 flex items-end gap-0.5 sm:gap-1.5 z-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/christmas/snowman.svg"
          alt=""
          loading="eager"
          decoding="sync"
          className={
            compact
              ? 'mb-1 h-[74px] sm:h-[90px] w-auto object-contain drop-shadow-[0_4px_8px_rgba(40,30,20,0.16)]'
              : 'mb-1.5 h-[88px] sm:h-[118px] w-auto object-contain drop-shadow-[0_5px_10px_rgba(40,30,20,0.18)]'
          }
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/christmas/ornament-gift-red.png"
          alt=""
          loading="eager"
          decoding="sync"
          className={
            compact
              ? '-ml-2 mb-1.5 h-7 sm:h-8 w-auto object-contain drop-shadow-xs'
              : '-ml-2 mb-2 h-8 sm:h-11 w-auto object-contain drop-shadow-sm'
          }
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/christmas/christmas-tree.png"
          alt=""
          loading="eager"
          decoding="sync"
          className={
            compact
              ? '-ml-3 h-[92px] sm:h-[110px] w-auto object-contain drop-shadow-[0_4px_8px_rgba(40,30,20,0.16)]'
              : '-ml-4 h-[112px] sm:h-[148px] w-auto object-contain drop-shadow-[0_5px_12px_rgba(40,30,20,0.18)]'
          }
        />
      </div>
    </div>
  );
}

/**
 * 严格 1:1 等比六角冰晶雪花矢量图标（绝不会被拉伸成椭圆）。
 */
export function SnowflakeCrystal({
  size = 18,
  color = '#9BB4CA',
  coreColor = '#FFFFFF',
  detailed = true,
  className = '',
}: {
  size?: number;
  color?: string;
  coreColor?: string;
  detailed?: boolean;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {[0, 60, 120, 180, 240, 300].map((angle) => (
        <g key={angle} transform={`rotate(${angle} 16 16)`}>
          {/* 主冰晶射线 */}
          <line
            x1="16"
            y1="16"
            x2="16"
            y2="3"
            stroke={color}
            strokeWidth={detailed ? '1.45' : '1.6'}
            strokeLinecap="round"
          />
          {/* 外侧分叉人字晶枝 */}
          <path
            d="M12.6 7.4 L16 10.2 L19.4 7.4"
            stroke={color}
            strokeWidth={detailed ? '1.25' : '1.35'}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* 内侧小晶枝 */}
          {detailed && (
            <path
              d="M13.6 11.6 L16 13.6 L18.4 11.6"
              stroke={color}
              strokeWidth="1.05"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </g>
      ))}
      {/* 晶莹六角雪心 */}
      <circle
        cx="16"
        cy="16"
        r={detailed ? '2.2' : '1.8'}
        fill={coreColor}
        stroke={color}
        strokeWidth="1.1"
      />
    </svg>
  );
}

/**
 * 静态海报专用六角晶莹雪花背景层：
 * 每朵雪花均以独立 1:1 像素尺寸 SVG 精确定位，在任何长图/宽屏海报下都保持完美六角雪花形态，绝不拉伸变形。
 */
export function PosterWinterSnowOverlay({
  theme,
}: {
  theme: ThemeVisualSpec;
}) {
  const p = getChristmasPalette(theme);

  const flakes: Array<{
    left: string;
    top: string;
    size: number;
    rotate: number;
    opacity: number;
    kind: 'crystal' | 'mini' | 'star';
  }> = [
    { left: '3%', top: '2.2%', size: 24, rotate: 12, opacity: 0.62, kind: 'crystal' },
    { left: '15%', top: '6.5%', size: 15, rotate: 28, opacity: 0.48, kind: 'mini' },
    { left: '31%', top: '1.8%', size: 18, rotate: 6, opacity: 0.52, kind: 'crystal' },
    { left: '47%', top: '4.4%', size: 12, rotate: 0, opacity: 0.55, kind: 'star' },
    { left: '63%', top: '2.5%', size: 22, rotate: 20, opacity: 0.56, kind: 'crystal' },
    { left: '84%', top: '1.6%', size: 16, rotate: 35, opacity: 0.5, kind: 'mini' },
    { left: '94%', top: '5.8%', size: 24, rotate: 15, opacity: 0.6, kind: 'crystal' },

    { left: '1.8%', top: '19%', size: 20, rotate: 24, opacity: 0.52, kind: 'crystal' },
    { left: '95.5%', top: '17%', size: 15, rotate: 10, opacity: 0.48, kind: 'mini' },
    { left: '4%', top: '34%', size: 13, rotate: 0, opacity: 0.5, kind: 'star' },
    { left: '94.2%', top: '32%', size: 22, rotate: 18, opacity: 0.55, kind: 'crystal' },
    { left: '2.4%', top: '49%', size: 24, rotate: 30, opacity: 0.54, kind: 'crystal' },
    { left: '96%', top: '47%', size: 16, rotate: 8, opacity: 0.46, kind: 'mini' },
    { left: '3.2%', top: '64%', size: 16, rotate: 22, opacity: 0.48, kind: 'mini' },
    { left: '94.8%', top: '62%', size: 12, rotate: 0, opacity: 0.52, kind: 'star' },
    { left: '2%', top: '79%', size: 22, rotate: 14, opacity: 0.56, kind: 'crystal' },
    { left: '95%', top: '77%', size: 20, rotate: 26, opacity: 0.52, kind: 'crystal' },

    { left: '14%', top: '89%', size: 18, rotate: 19, opacity: 0.52, kind: 'crystal' },
    { left: '38%', top: '92%', size: 13, rotate: 0, opacity: 0.5, kind: 'star' },
    { left: '61%', top: '91%', size: 16, rotate: 32, opacity: 0.48, kind: 'mini' },
    { left: '83%', top: '88.5%', size: 22, rotate: 11, opacity: 0.55, kind: 'crystal' },
  ];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-0 select-none"
    >
      {/* 顶部柔和冬日初雪晕染 */}
      <div
        style={{
          background: theme.isDark
            ? 'linear-gradient(180deg, rgba(234, 195, 120, 0.11) 0%, rgba(162, 188, 212, 0.06) 18%, transparent 40%)'
            : 'linear-gradient(180deg, rgba(186, 206, 224, 0.36) 0%, rgba(212, 154, 58, 0.06) 20%, transparent 40%)',
        }}
        className="absolute inset-x-0 top-0 h-56"
      />

      {flakes.map((f, idx) => (
        <div
          key={idx}
          style={{
            left: f.left,
            top: f.top,
            opacity: theme.isDark ? Math.min(0.85, f.opacity + 0.15) : f.opacity,
            transform: `translate(-50%, -50%) rotate(${f.rotate}deg)`,
          }}
          className="absolute"
        >
          {f.kind === 'star' ? (
            <svg width={f.size} height={f.size} viewBox="0 0 24 24" fill="none">
              <path
                d="M12 2 L14.2 9.8 L22 12 L14.2 14.2 L12 22 L9.8 14.2 L2 12 L9.8 9.8 Z"
                fill={p.gold}
              />
            </svg>
          ) : (
            <SnowflakeCrystal
              size={f.size}
              color={p.flakeStroke}
              coreColor={p.flakeCore}
              detailed={f.kind === 'crystal'}
            />
          )}
        </div>
      ))}
    </div>
  );
}
