'use client';

import type { ThemeVisualSpec } from '@/lib/themes';

/**
 * 精致手绘绘本风圣诞插画组件库：
 * 专为暖纸杂志 / 手账 / 暗夜影院 / 红黑报调校低饱和复古北欧圣诞色板（松针绿、蔓越莓红、暖金、初雪白），
 * 全矢量 SVG 渲染：2× 高清海报导出零锯齿、零跨域污染、秒开无闪烁。
 */

function getChristmasPalette(theme: ThemeVisualSpec) {
  if (theme.isDark) {
    return {
      pineDeep: '#2A4E3C',
      pineMid: '#3C6E54',
      pineLight: '#568C6F',
      berry: '#DC5349',
      berryDeep: '#B3352D',
      gold: '#EAC378',
      goldGlow: 'rgba(234, 195, 120, 0.55)',
      snowTop: '#F8FBFF',
      snowShade: '#C8D8E8',
      snowEdge: 'rgba(218, 232, 245, 0.45)',
      reindeer: '#B98760',
      reindeerDark: '#8F6342',
      antler: '#D6B08C',
      sleighRed: '#C84338',
      sleighGold: '#E8BE70',
      giftTerracotta: '#D46648',
      giftMustard: '#DCA848',
      giftPine: '#467B5E',
      ribbonCream: '#F7EFE0',
    };
  }
  return {
    pineDeep: '#2D523E',
    pineMid: '#3D6951',
    pineLight: '#548269',
    berry: '#C13D33',
    berryDeep: '#992A22',
    gold: '#D49A3A',
    goldGlow: 'rgba(212, 154, 58, 0.45)',
    snowTop: '#FFFFFF',
    snowShade: '#DCE5EE',
    snowEdge: 'rgba(130, 149, 166, 0.32)',
    reindeer: '#8F5E3B',
    reindeerDark: '#6A4227',
    antler: '#5C3A21',
    sleighRed: '#B93A30',
    sleighGold: '#D49A3A',
    giftTerracotta: '#C65336',
    giftMustard: '#D49A3A',
    giftPine: '#3B664E',
    ribbonCream: '#FFF9F0',
  };
}

/**
 * 卡片顶部自然积雪帽（3 种有机起伏轮廓按卡片 ID 自动分配，避免千篇一律）：
 * 落在卡片顶部边缘，带极柔冬日冰蓝底影与晶莹垂雪滴。
 */
export function CardSnowCap({
  seed,
  theme,
}: {
  seed: string;
  theme: ThemeVisualSpec;
}) {
  const p = getChristmasPalette(theme);
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  const variant = Math.abs(hash) % 3;

  const paths = [
    // 形态 0：左侧饱满蓬松雪丘 + 右侧轻柔垂雪
    {
      shade:
        'M0,0 L240,0 L240,12 C226,18 214,8 198,13 C182,18 168,10 150,15 C132,20 116,9 94,16 C72,22 52,11 32,17 C18,21 8,15 0,13 Z',
      snow:
        'M0,0 L240,0 L240,10 C226,15 214,6 198,11 C182,16 168,8 150,13 C132,17 116,7 94,13 C72,19 52,9 32,14 C18,18 8,13 0,10 Z',
      drops: [
        { cx: 36, cy: 20, r: 2.1 },
        { cx: 148, cy: 19, r: 1.7 },
        { cx: 204, cy: 17, r: 1.5 },
      ],
    },
    // 形态 1：双峰柔雪 + 中央微凹轻盈感
    {
      shade:
        'M0,0 L240,0 L240,15 C224,20 206,12 188,16 C168,21 154,10 132,12 C110,14 96,21 76,16 C56,11 38,20 18,15 C10,13 4,14 0,12 Z',
      snow:
        'M0,0 L240,0 L240,12 C224,17 206,9 188,13 C168,18 154,8 132,10 C110,12 96,18 76,13 C56,9 38,17 18,13 C10,11 4,11 0,10 Z',
      drops: [
        { cx: 82, cy: 21, r: 1.9 },
        { cx: 172, cy: 21, r: 2.0 },
      ],
    },
    // 形态 2：右侧厚雪堆 + 左侧薄雪轻覆
    {
      shade:
        'M0,0 L240,0 L240,16 C228,22 210,14 192,19 C174,23 158,13 138,17 C118,21 102,10 80,14 C58,18 42,9 22,14 C12,16 5,13 0,11 Z',
      snow:
        'M0,0 L240,0 L240,13 C228,19 210,11 192,16 C174,20 158,11 138,14 C118,18 102,8 80,12 C58,15 42,7 22,12 C12,14 5,11 0,9 Z',
      drops: [
        { cx: 24, cy: 18, r: 1.6 },
        { cx: 188, cy: 23, r: 2.2 },
        { cx: 224, cy: 22, r: 1.5 },
      ],
    },
  ];

  const shape = paths[variant]!;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-10 overflow-hidden"
      style={{
        borderTopLeftRadius: theme.cardRadius,
        borderTopRightRadius: theme.cardRadius,
      }}
    >
      <svg
        viewBox="0 0 240 26"
        preserveAspectRatio="none"
        className="block w-full h-[18px] sm:h-[21px]"
      >
        {/* 极淡冬雾阴影底边，让白雪在暖白纸卡上依然层次分明 */}
        <path d={shape.shade} fill={p.snowShade} opacity={theme.isDark ? 0.55 : 0.85} />
        <path
          d={shape.snow}
          fill={p.snowTop}
          stroke={p.snowEdge}
          strokeWidth="0.8"
        />
        {shape.drops.map((d, idx) => (
          <circle
            key={idx}
            cx={d.cx}
            cy={d.cy}
            r={d.r}
            fill={p.snowTop}
            stroke={p.snowEdge}
            strokeWidth="0.6"
          />
        ))}
      </svg>
    </div>
  );
}

/**
 * 圣诞老人驾驶驯鹿雪橇矢量插画（2 只跃起驯鹿 + 鹿角 + 金色缰绳 + 暖光提灯 + 满袋礼物 + 挥手圣诞老人 + 金色星尘尾迹）。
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
    <svg
      viewBox="0 0 360 112"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* 金色星尘尾迹 */}
      <g opacity="0.82">
        <circle cx="14" cy="76" r="2.2" fill={p.gold} opacity="0.45" />
        <circle cx="30" cy="68" r="1.6" fill={p.gold} opacity="0.6" />
        <circle cx="44" cy="82" r="2.6" fill={p.gold} opacity="0.55" />
        <circle cx="62" cy="72" r="1.8" fill={p.snowTop} opacity="0.75" />
        <path
          d="M22 58 L24 62 L28 64 L24 66 L22 70 L20 66 L16 64 L20 62 Z"
          fill={p.gold}
          opacity="0.7"
        />
        <path
          d="M52 54 L53.4 57 L56.5 58.5 L53.4 60 L52 63 L50.6 60 L47.5 58.5 L50.6 57 Z"
          fill={p.gold}
          opacity="0.65"
        />
        <path
          d="M12 86 Q44 82 76 86"
          stroke={p.gold}
          strokeWidth="1.2"
          strokeDasharray="3 5"
          strokeLinecap="round"
          opacity="0.55"
        />
      </g>

      {/* ==================== 复古雕花雪橇 + 礼物袋 + 圣诞老人 ==================== */}
      <g transform="translate(62, 16)">
        {/* 雪橇底滑撬（鎏金弧线） */}
        <path
          d="M6 74 C22 78 78 78 96 72 C108 68 116 58 110 50 C106 46 100 49 102 54"
          stroke={p.sleighGold}
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />
        <line x1="28" y1="64" x2="24" y2="75" stroke={p.sleighGold} strokeWidth="2.4" strokeLinecap="round" />
        <line x1="78" y1="64" x2="80" y2="74" stroke={p.sleighGold} strokeWidth="2.4" strokeLinecap="round" />

        {/* 满满当当的礼物袋与彩盒 */}
        <path
          d="M14 48 C10 34 18 22 30 22 C42 22 48 34 45 48 Z"
          fill={p.reindeer}
        />
        <rect x="20" y="16" width="12" height="12" rx="2" fill={p.giftPine} transform="rotate(-12 20 16)" />
        <path d="M25 15 L27 27" stroke={p.ribbonCream} strokeWidth="1.5" />
        <rect x="31" y="19" width="11" height="11" rx="2" fill={p.giftMustard} transform="rotate(10 31 19)" />
        <path d="M36 19 L35 30" stroke={p.sleighRed} strokeWidth="1.5" />

        {/* 圣诞老人 */}
        <g transform="translate(45, 10)">
          {/* 红色大衣身体 */}
          <path
            d="M8 38 C6 25 12 18 22 18 C32 18 36 27 34 38 Z"
            fill={p.sleighRed}
          />
          {/* 白色毛绒衣领与腰带 */}
          <path d="M12 20 Q22 25 32 20" stroke={p.snowTop} strokeWidth="3.2" strokeLinecap="round" />
          <rect x="11" y="29" width="20" height="3.2" rx="1.5" fill="#2A2018" />
          <rect x="19" y="28.4" width="4.5" height="4.4" rx="1" fill={p.gold} />
          {/* 脸庞与大白胡子 */}
          <circle cx="22" cy="13" r="6.5" fill="#F7D5B8" />
          <path
            d="M15 14 C14 22 20 25 23 25 C28 25 30 20 29 14 C26 16 18 16 15 14 Z"
            fill={p.snowTop}
          />
          <circle cx="25" cy="12" r="0.9" fill="#2A2018" />
          {/* 圣诞红帽与飘扬白绒球 */}
          <path
            d="M15 10 C17 2 27 2 30 8 C24 8 18 9 15 10 Z"
            fill={p.sleighRed}
          />
          <path d="M15 8 C10 6 7 10 5 12" stroke={p.sleighRed} strokeWidth="4" strokeLinecap="round" />
          <circle cx="4" cy="13" r="2.8" fill={p.snowTop} />
          <path d="M14.5 10.5 Q22.5 8 30.5 10.5" stroke={p.snowTop} strokeWidth="2.8" strokeLinecap="round" />
          {/* 举起握缰绳的手臂 */}
          <path
            d="M28 24 L40 21"
            stroke={p.sleighRed}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <circle cx="41" cy="21" r="2.4" fill="#2A2018" />
        </g>

        {/* 雪橇木质雕花红车身 */}
        <path
          d="M10 42 C18 44 26 48 40 48 L72 48 C82 48 88 38 96 36 C100 35 104 39 102 44 C98 56 88 66 72 66 L24 66 C14 66 8 56 10 42 Z"
          fill={p.sleighRed}
          stroke={p.sleighGold}
          strokeWidth="2"
        />
        {/* 雪橇车头暖光提灯 */}
        <circle cx="101" cy="40" r="6" fill={p.goldGlow} />
        <circle cx="101" cy="40" r="2.6" fill={p.gold} />
      </g>

      {/* 金色缰绳（连接圣诞老人与两只驯鹿） */}
      <path
        d="M148 47 Q178 58 210 50 Q248 56 286 45"
        stroke={p.sleighGold}
        strokeWidth="1.35"
        fill="none"
        opacity="0.88"
      />
      <path
        d="M148 49 Q184 63 216 55 Q256 61 292 49"
        stroke={p.sleighGold}
        strokeWidth="1"
        fill="none"
        opacity="0.6"
      />

      {/* ==================== 后排驯鹿 ==================== */}
      <g transform="translate(186, 30)">
        {/* 跃起身体 */}
        <ellipse cx="28" cy="30" rx="16" ry="8.5" fill={p.reindeerDark} transform="rotate(-10 28 30)" />
        {/* 脖颈与头部 */}
        <path d="M38 25 L46 13 L56 15 C57 18 53 21 48 21 L42 29 Z" fill={p.reindeerDark} />
        {/* 优雅鹿角 */}
        <path
          d="M46 13 L43 3 M44 8 L39 6 M49 12 L52 3 M50 7 L55 5"
          stroke={p.antler}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        {/* 奔跑四蹄 */}
        <path
          d="M16 35 L6 45 M22 36 L15 48 M36 33 L46 43 M40 31 L52 38"
          stroke={p.reindeerDark}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* 圣诞红项圈 + 金铃铛 */}
        <path d="M38 22 L44 26" stroke={p.berry} strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="44.5" cy="27" r="2" fill={p.gold} />
        {/* 小短尾 */}
        <ellipse cx="12" cy="27" rx="3" ry="2" fill={p.snowTop} />
      </g>

      {/* ==================== 领头驯鹿鲁道夫（红鼻子微光） ==================== */}
      <g transform="translate(262, 18)">
        <ellipse cx="30" cy="32" rx="17.5" ry="9" fill={p.reindeer} transform="rotate(-12 30 32)" />
        <path d="M42 26 L51 12 L62 15 C63 18.5 58 22 52 22 L46 31 Z" fill={p.reindeer} />
        {/* 饱满舒展鹿角 */}
        <path
          d="M50 13 L47 2 M48 8 L42 5 M54 12 L58 2 M56 7 L62 5"
          stroke={p.antler}
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        {/* 腾空四蹄 */}
        <path
          d="M17 37 L6 48 M23 39 L16 52 M39 35 L50 45 M43 32 L57 39"
          stroke={p.reindeer}
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* 红色项圈与金铃 */}
        <path d="M41 23 L48 27" stroke={p.berry} strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="48.5" cy="28" r="2.2" fill={p.gold} />
        {/* 鲁道夫暖红微光鼻子 */}
        <circle cx="63" cy="16.5" r="5" fill="rgba(220, 68, 55, 0.32)" />
        <circle cx="63" cy="16.5" r="2.2" fill={p.berry} />
        <circle cx="53" cy="15.5" r="1" fill="#2A2018" />
        <ellipse cx="12" cy="29" rx="3.2" ry="2.2" fill={p.snowTop} />
      </g>
    </svg>
  );
}

/**
 * 底部冬日圣诞树与礼物盒温馨插画带：
 * 适用于主页面底部与导出海报底栏，含覆雪多层北欧松树、发光树顶星、彩灯与 3 个暖色丝带礼物盒。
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
    <div aria-hidden="true" className="pointer-events-none relative w-full overflow-hidden select-none">
      <svg
        viewBox="0 0 960 132"
        preserveAspectRatio="xMidYMax meet"
        className={compact ? 'block w-full h-[64px] sm:h-[82px]' : 'block w-full h-[88px] sm:h-[118px]'}
      >
        {/* 柔缓冬日雪坡地平线 */}
        <path
          d="M0,112 Q160,86 340,104 T720,98 T960,108 L960,132 L0,132 Z"
          fill={p.snowShade}
          opacity={theme.isDark ? 0.16 : 0.45}
        />
        <path
          d="M0,118 Q220,96 480,114 T960,112 L960,132 L0,132 Z"
          fill={p.snowTop}
          opacity={theme.isDark ? 0.12 : 0.78}
        />

        {/* ========== 左侧主圣诞树簇 + 礼物盒 ========== */}
        <g transform="translate(26, 12)">
          {/* 后景小树 */}
          <g transform="translate(68, 28)">
            <rect x="20" y="64" width="6" height="14" rx="1.5" fill={p.reindeerDark} />
            <polygon points="23,4 4,38 42,38" fill={p.pineLight} />
            <polygon points="23,24 0,66 46,66" fill={p.pineMid} />
            <path d="M23,4 L14,20 Q23,24 32,20 Z" fill={p.snowTop} opacity="0.92" />
            <path d="M12,38 L6,49 Q23,54 40,49 L34,38 Q23,43 12,38 Z" fill={p.snowTop} opacity="0.72" />
          </g>

          {/* 前景主圣诞树（三层松针 + 树顶金星 + 暖灯挂饰） */}
          <g transform="translate(8, 6)">
            <rect x="33" y="88" width="10" height="18" rx="2" fill={p.reindeerDark} />
            <polygon points="38,14 14,50 62,50" fill={p.pineLight} />
            <polygon points="38,34 8,72 68,72" fill={p.pineMid} />
            <polygon points="38,54 2,94 74,94" fill={p.pineDeep} />
            {/* 枝头覆雪 */}
            <path d="M38,14 L26,32 Q38,37 50,32 Z" fill={p.snowTop} opacity="0.94" />
            <path d="M24,48 L15,59 Q38,65 61,59 L52,48 Q38,53 24,48 Z" fill={p.snowTop} opacity="0.82" />
            <path d="M16,71 L7,82 Q38,89 69,82 L60,71 Q38,77 16,71 Z" fill={p.snowTop} opacity="0.75" />
            {/* 树顶星芒 */}
            <circle cx="38" cy="11" r="9" fill={p.goldGlow} />
            <path
              d="M38 3 L40.2 8.8 L46 11 L40.2 13.2 L38 19 L35.8 13.2 L30 11 L35.8 8.8 Z"
              fill={p.gold}
            />
            {/* 温暖挂球彩灯 */}
            <circle cx="30" cy="43" r="2.6" fill={p.berry} />
            <circle cx="47" cy="46" r="2.4" fill={p.gold} />
            <circle cx="24" cy="65" r="2.6" fill={p.gold} />
            <circle cx="41" cy="67" r="2.8" fill={p.berry} />
            <circle cx="54" cy="64" r="2.3" fill={p.ribbonCream} />
            <circle cx="20" cy="86" r="2.6" fill={p.berry} />
            <circle cx="36" cy="87" r="2.5" fill={p.gold} />
            <circle cx="53" cy="85" r="2.8" fill={p.berry} />
          </g>

          {/* 树下 3 个暖色调丝带礼物盒 */}
          <g transform="translate(88, 82)">
            {/* 礼物 1：陶红大礼盒 */}
            <rect x="0" y="6" width="28" height="22" rx="3" fill={p.giftTerracotta} />
            <rect x="-2" y="3" width="32" height="6" rx="2" fill={p.berry} />
            <rect x="11.5" y="3" width="5" height="25" fill={p.ribbonCream} />
            <path d="M14 3 C9 -4 3 0 11 3 M14 3 C19 -4 25 0 17 3" stroke={p.ribbonCream} strokeWidth="2.2" fill="none" strokeLinecap="round" />

            {/* 礼物 2：松针绿高礼盒 */}
            <rect x="33" y="0" width="22" height="28" rx="3" fill={p.giftPine} />
            <rect x="31" y="-2" width="26" height="5.5" rx="2" fill={p.pineLight} />
            <rect x="42" y="-2" width="4.2" height="30" fill={p.gold} />
            <path d="M44 -2 C40 -8 35 -5 42 -2 M44 -2 C48 -8 53 -5 46 -2" stroke={p.gold} strokeWidth="2" fill="none" strokeLinecap="round" />

            {/* 礼物 3：暖金小方盒 */}
            <rect x="60" y="10" width="20" height="18" rx="2.5" fill={p.giftMustard} />
            <rect x="68" y="10" width="4" height="18" fill={p.berry} />
            <rect x="60" y="17" width="20" height="3.5" fill={p.berry} />
            <path d="M70 10 C66 5 62 8 68 10 M70 10 C74 5 78 8 72 10" stroke={p.berry} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </g>
        </g>

        {/* ========== 中央点缀小雪星与暖冬寄语感微粒 ========== */}
        <g opacity="0.65">
          <path d="M412 86 L414 91 L419 93 L414 95 L412 100 L410 95 L405 93 L410 91 Z" fill={p.gold} />
          <path d="M548 80 L549.6 84 L553.5 85.6 L549.6 87.2 L548 91 L546.4 87.2 L542.5 85.6 L546.4 84 Z" fill={p.gold} />
          <circle cx="478" cy="96" r="2" fill={p.berry} opacity="0.7" />
        </g>

        {/* ========== 右侧对称呼应圣诞树 + 礼物盒 ========== */}
        <g transform="translate(762, 16)">
          {/* 礼物盒（左偏，平衡画面） */}
          <g transform="translate(0, 78)">
            <rect x="0" y="8" width="24" height="20" rx="3" fill={p.giftMustard} />
            <rect x="10" y="8" width="4" height="20" fill={p.berry} />
            <rect x="0" y="16" width="24" height="3.6" fill={p.berry} />
            <path d="M12 8 C8 2 4 5 10 8 M12 8 C16 2 20 5 14 8" stroke={p.berry} strokeWidth="2" fill="none" strokeLinecap="round" />

            <rect x="29" y="3" width="25" height="25" rx="3" fill={p.giftTerracotta} />
            <rect x="27" y="1" width="29" height="5.5" rx="2" fill={p.berry} />
            <rect x="39.5" y="1" width="4.4" height="27" fill={p.ribbonCream} />
            <path d="M41.7 1 C37 -5 32 -2 39 1 M41.7 1 C46 -5 51 -2 44 1" stroke={p.ribbonCream} strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>

          {/* 右侧主松树 */}
          <g transform="translate(62, 8)">
            <rect x="30" y="82" width="9" height="16" rx="2" fill={p.reindeerDark} />
            <polygon points="34.5,12 13,46 56,46" fill={p.pineLight} />
            <polygon points="34.5,31 7,67 62,67" fill={p.pineMid} />
            <polygon points="34.5,50 2,86 67,86" fill={p.pineDeep} />
            <path d="M34.5,12 L24,28 Q34.5,33 45,28 Z" fill={p.snowTop} opacity="0.94" />
            <path d="M22,44 L14,55 Q34.5,61 55,55 L47,44 Q34.5,49 22,44 Z" fill={p.snowTop} opacity="0.8" />
            <circle cx="34.5" cy="9.5" r="8" fill={p.goldGlow} />
            <path
              d="M34.5 2 L36.5 7.5 L42 9.5 L36.5 11.5 L34.5 17 L32.5 11.5 L27 9.5 L32.5 7.5 Z"
              fill={p.gold}
            />
            <circle cx="26" cy="40" r="2.4" fill={p.gold} />
            <circle cx="43" cy="42" r="2.5" fill={p.berry} />
            <circle cx="22" cy="61" r="2.5" fill={p.berry} />
            <circle cx="45" cy="62" r="2.4" fill={p.gold} />
            <circle cx="32" cy="78" r="2.6" fill={p.gold} />
            <circle cx="50" cy="77" r="2.4" fill={p.berry} />
          </g>

          {/* 最右小松树 */}
          <g transform="translate(132, 34)">
            <rect x="17" y="56" width="6" height="12" rx="1.5" fill={p.reindeerDark} />
            <polygon points="20,4 4,34 36,34" fill={p.pineLight} />
            <polygon points="20,22 0,58 40,58" fill={p.pineMid} />
            <path d="M20,4 L12,18 Q20,22 28,18 Z" fill={p.snowTop} opacity="0.9" />
          </g>
        </g>
      </svg>
    </div>
  );
}

/**
 * 静态海报专用雪花与星芒矢量底纹（专供 PNG 截图捕获，确保导出的圣诞海报自带精致飘雪感）。
 */
export function PosterWinterSnowOverlay({
  theme,
}: {
  theme: ThemeVisualSpec;
}) {
  const p = getChristmasPalette(theme);
  const flakes = [
    { x: 6, y: 4, r: 3.5, kind: 'crystal' },
    { x: 18, y: 11, r: 2.2, kind: 'dot' },
    { x: 34, y: 5, r: 2.8, kind: 'star' },
    { x: 52, y: 8, r: 3.2, kind: 'crystal' },
    { x: 74, y: 4, r: 2.5, kind: 'dot' },
    { x: 91, y: 9, r: 3.8, kind: 'crystal' },
    { x: 11, y: 27, r: 2.4, kind: 'dot' },
    { x: 88, y: 24, r: 2.6, kind: 'star' },
    { x: 4, y: 48, r: 3.2, kind: 'crystal' },
    { x: 95, y: 44, r: 2.5, kind: 'dot' },
    { x: 15, y: 69, r: 2.4, kind: 'star' },
    { x: 92, y: 67, r: 3.4, kind: 'crystal' },
    { x: 8, y: 86, r: 2.8, kind: 'dot' },
    { x: 48, y: 92, r: 2.4, kind: 'star' },
    { x: 84, y: 88, r: 3.2, kind: 'crystal' },
  ];

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
      {/* 顶部柔和冬日初雪晕染 */}
      <div
        style={{
          background: theme.isDark
            ? 'linear-gradient(180deg, rgba(234, 195, 120, 0.1) 0%, rgba(162, 188, 212, 0.05) 18%, transparent 42%)'
            : 'linear-gradient(180deg, rgba(186, 206, 222, 0.34) 0%, rgba(212, 154, 58, 0.06) 20%, transparent 42%)',
        }}
        className="absolute inset-x-0 top-0 h-56"
      />
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        {flakes.map((f, idx) =>
          f.kind === 'star' ? (
            <circle
              key={idx}
              cx={f.x}
              cy={f.y}
              r={f.r * 0.22}
              fill={p.gold}
              opacity={theme.isDark ? 0.65 : 0.45}
            />
          ) : (
            <circle
              key={idx}
              cx={f.x}
              cy={f.y}
              r={f.r * 0.2}
              fill={theme.isDark ? p.snowTop : '#B2C4D4'}
              opacity={theme.isDark ? 0.55 : 0.42}
            />
          ),
        )}
      </svg>
    </div>
  );
}
