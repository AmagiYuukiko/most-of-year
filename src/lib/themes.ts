import type { MoodCategory, ThemeId } from '@/types/superlative';

export interface ThemeVisualSpec {
  id: ThemeId;
  name: string;
  shortName: string;
  tagline: string;
  swatch: [string, string, string]; // [bg, card, accent]
  isDark: boolean;
  pageBg: string;
  pageText: string;
  mutedText: string;
  surfaceBg: string;
  surfaceAltBg: string;
  borderColor: string;
  accentColor: string;
  accentSoft: string;
  cardShadow: string;
  cardRadius: string;
  stampStyle: 'editorial' | 'neon' | 'tape' | 'rubber';
  useCnStamp: boolean;
  moodColors: Record<
    MoodCategory,
    { bg: string; text: string; border: string; dot: string }
  >;
}

export const THEMES: Record<ThemeId, ThemeVisualSpec> = {
  'editorial-paper': {
    id: 'editorial-paper',
    name: '暖纸杂志',
    shortName: '暖纸',
    tagline: '温润米白纸张与暖陶红印记，翻开一本属于你的年终特刊',
    swatch: ['#F7F1E5', '#FFFDF8', '#C65336'],
    isDark: false,
    pageBg: '#F7F1E5',
    pageText: '#2A2018',
    mutedText: '#786656',
    surfaceBg: '#FFFDF8',
    surfaceAltBg: '#F1E8D8',
    borderColor: '#E5D8C5',
    accentColor: '#C65336',
    accentSoft: '#F9E6DE',
    cardShadow: '0 6px 24px -10px rgba(74, 49, 28, 0.12)',
    cardRadius: '18px',
    stampStyle: 'editorial',
    useCnStamp: false,
    moodColors: {
      beloved: { bg: '#FDF0DE', text: '#A84A1E', border: '#F0CFA8', dot: '#D97736' },
      discovery: { bg: '#E6F2EB', text: '#266147', border: '#BEDCC9', dot: '#398360' },
      spicy: { bg: '#FCE6E2', text: '#A82A24', border: '#F2BEB6', dot: '#D13B32' },
      bittersweet: { bg: '#EBE9E4', text: '#554E47', border: '#D4CEC4', dot: '#7B7268' },
      lifestyle: { bg: '#FAF0DA', text: '#8C5B19', border: '#EBD3A2', dot: '#C9892B' },
    },
  },
  'polaroid-scrapbook': {
    id: 'polaroid-scrapbook',
    name: '拍立得手账',
    shortName: '手账',
    tagline: '暖麻布底纹与白边拍立得相框，像贴满回忆的年度手账本',
    swatch: ['#EFE5D6', '#FFFFFF', '#D97254'],
    isDark: false,
    pageBg: '#EFE5D6',
    pageText: '#332820',
    mutedText: '#7D6D5E',
    surfaceBg: '#FFFFFF',
    surfaceAltBg: '#F8F3EA',
    borderColor: '#E6DAC8',
    accentColor: '#D97254',
    accentSoft: '#FBE8E0',
    cardShadow: '0 10px 26px -8px rgba(64, 45, 24, 0.16)',
    cardRadius: '8px',
    stampStyle: 'tape',
    useCnStamp: true,
    moodColors: {
      beloved: { bg: '#FDECD8', text: '#B05324', border: '#F2CFA8', dot: '#E07A3C' },
      discovery: { bg: '#E3F3ED', text: '#246B53', border: '#B9E0D2', dot: '#3A9475' },
      spicy: { bg: '#FDE4E4', text: '#B43232', border: '#F5BCBC', dot: '#DC4747' },
      bittersweet: { bg: '#EAE7F2', text: '#544B73', border: '#D1CAE3', dot: '#7B6FA6' },
      lifestyle: { bg: '#FBF1D6', text: '#8C621B', border: '#EAD49B', dot: '#C7922E' },
    },
  },
  'midnight-cinema': {
    id: 'midnight-cinema',
    name: '暗夜影院',
    shortName: '影院',
    tagline: '深邃胶片黑与香槟金高光，让专辑与电影封面自然发光',
    swatch: ['#131116', '#1D1A22', '#E5B974'],
    isDark: true,
    pageBg: '#131116',
    pageText: '#F5EFE6',
    mutedText: '#A89D91',
    surfaceBg: '#1D1A22',
    surfaceAltBg: '#27232E',
    borderColor: '#332E3C',
    accentColor: '#E5B974',
    accentSoft: 'rgba(229, 185, 116, 0.14)',
    cardShadow: '0 14px 36px -12px rgba(0, 0, 0, 0.65)',
    cardRadius: '18px',
    stampStyle: 'neon',
    useCnStamp: false,
    moodColors: {
      beloved: { bg: 'rgba(229, 185, 116, 0.16)', text: '#F0CA8A', border: 'rgba(229, 185, 116, 0.35)', dot: '#E5B974' },
      discovery: { bg: 'rgba(94, 214, 166, 0.14)', text: '#7AE3B8', border: 'rgba(94, 214, 166, 0.32)', dot: '#5ED6A6' },
      spicy: { bg: 'rgba(242, 107, 107, 0.16)', text: '#FF9494', border: 'rgba(242, 107, 107, 0.36)', dot: '#F26B6B' },
      bittersweet: { bg: 'rgba(166, 174, 204, 0.14)', text: '#C5CCE6', border: 'rgba(166, 174, 204, 0.28)', dot: '#9AA4C7' },
      lifestyle: { bg: 'rgba(240, 158, 96, 0.16)', text: '#F7B98B', border: 'rgba(240, 158, 96, 0.34)', dot: '#F09E60' },
    },
  },
  'bold-tabloid': {
    id: 'bold-tabloid',
    name: '毒舌红黑报',
    shortName: '红黑报',
    tagline: '复古报纸撞色与硬核大字印章，把热爱与吐槽都盖上红戳',
    swatch: ['#F3EBD8', '#FAF6EC', '#D62828'],
    isDark: false,
    pageBg: '#F3EBD8',
    pageText: '#14110E',
    mutedText: '#574F45',
    surfaceBg: '#FAF6EC',
    surfaceAltBg: '#ECE2CB',
    borderColor: '#1A1613',
    accentColor: '#D62828',
    accentSoft: '#FDE2E2',
    cardShadow: '4px 4px 0px #1A1613',
    cardRadius: '6px',
    stampStyle: 'rubber',
    useCnStamp: true,
    moodColors: {
      beloved: { bg: '#FFE8B6', text: '#1A1613', border: '#1A1613', dot: '#E69F00' },
      discovery: { bg: '#CBEFD9', text: '#1A1613', border: '#1A1613', dot: '#1D8348' },
      spicy: { bg: '#D62828', text: '#FFFDF8', border: '#1A1613', dot: '#D62828' },
      bittersweet: { bg: '#DDD8CE', text: '#1A1613', border: '#1A1613', dot: '#4A4640' },
      lifestyle: { bg: '#FFD6A5', text: '#1A1613', border: '#1A1613', dot: '#D97706' },
    },
  },
};

export const THEME_LIST: ThemeVisualSpec[] = [
  THEMES['editorial-paper'],
  THEMES['polaroid-scrapbook'],
  THEMES['midnight-cinema'],
  THEMES['bold-tabloid'],
];
