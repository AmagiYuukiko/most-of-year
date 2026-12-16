export type MoodCategory =
  | 'beloved'      // 挚爱与高光（最喜欢、最治愈、最上头、最骄傲）
  | 'discovery'    // 惊喜与发现（最惊喜、最相见恨晚、最改变认知）
  | 'spicy'        // 锐评与吐槽（最讨厌、最过誉、最踩雷、最浪费时间）
  | 'bittersweet'  // 情绪与切片（最难忘、最遗憾、最emo、最社死）
  | 'lifestyle';   // 烟火与生活（最常去、最值消费、最智商税、年度词）

export type CatalogEntityType =
  | 'song'
  | 'artist'
  | 'anime'
  | 'movie_tv'
  | 'book'
  | 'game'
  | 'podcast';

export type HybridEntityType = 'place' | 'food' | 'product';

export type SubjectiveEntityType = 'person' | 'moment' | 'quote' | 'custom';

export type EntityType = CatalogEntityType | HybridEntityType | SubjectiveEntityType;

export type DataSourceMode = 'catalog' | 'hybrid' | 'subjective';

export type ThemeId =
  | 'editorial-paper'    // 默认：暖纸杂志风（温润米白 + 暖陶红/焦糖）
  | 'midnight-cinema'    // 暗夜影院风
  | 'polaroid-scrapbook' // 拍立得手账风
  | 'bold-tabloid';      // 毒舌红黑报

/** 季节性氛围主题：圣诞飘雪等节日皮肤。 */
export type SeasonalThemeId = 'christmas-snow' | 'none';

/** 精选榜单分类：综合入门 / 垂类颁奖专榜 / 速填与合集。 */
export type DeckCategory = 'general' | 'awards' | 'express';

export type CardSize = 'sm' | 'md' | 'wide';

export type PrivacyFilter = 'none' | 'blur' | 'pixelate' | 'silhouette';

export type CatalogProvider =
  | 'itunes'
  | 'bangumi'
  | 'openlibrary'
  | 'steam'
  | 'deezer'
  | 'tvmaze'
  | 'imdb'
  | 'tmdb';

export interface CatalogSearchItem {
  id: string;
  title: string;
  subtitle?: string;
  year?: string;
  imageUrl?: string;
  provider: CatalogProvider;
  externalUrl?: string;
  badge?: string;
}

export interface CatalogSearchResponse {
  items: CatalogSearchItem[];
  providersTried: CatalogProvider[];
  cached: boolean;
  warning?: string;
}

export interface CardImage {
  source: 'catalog' | 'upload';
  url?: string;
  localBlobId?: string;
  privacyFilter?: PrivacyFilter;
  objectPosition?: string;
}

export interface SuperlativeCard {
  id: string;
  order: number;
  size: CardSize;

  // 规则三元组
  modifier: string;           // 如 "喜欢"、"过誉"、"讨厌"、"治愈"
  mood: MoodCategory;
  entityType: EntityType;
  customEntityLabel?: string; // 当 entityType === 'custom' 或想自定义后缀时使用
  customPromptTitle?: string; // 可选完全覆盖自动拼接的 "最{modifier}的{entity}"
  stampText?: string;         // 卡片右上角小印章，如 "TOP PICK" / "OVERRATED"

  // 用户填写内容
  title: string;
  subtitle?: string;
  comment?: string;
  rating?: number;            // 1-5 星 / 指数（可选）
  tags?: string[];

  // 视觉媒体
  image?: CardImage;

  // 联网来源元数据
  catalogMeta?: {
    provider: CatalogProvider;
    externalId: string;
    externalUrl?: string;
  };
}

export interface AnnualBoard {
  id: string;
  year: number;
  /** 该看板由哪套精选榜单创建；老备份无此字段，保持向后兼容。 */
  deckId?: string;
  boardTitle: string;
  authorName?: string;
  bio?: string;
  theme: ThemeId;
  cards: SuperlativeCard[];
  updatedAt: number;
}

export interface BoardExportPayload {
  version: 1;
  exportedAt: number;
  board: AnnualBoard;
  /** 本地上传图片的 base64 DataURL 映射，key 为 localBlobId */
  embeddedImages: Record<string, string>;
}

export interface EntitySchema {
  type: EntityType;
  label: string;
  pluralLabel: string;
  dataSourceMode: DataSourceMode;
  aspectRatio: '1:1' | '2:3' | '4:3' | '16:9' | 'text';
  iconName: string;
  placeholderTitle: string;
  placeholderSubtitle: string;
  placeholderComment: string;
  supportsPrivacyFilter: boolean;
  searchPlaceholder?: string;
}

export interface ModifierPreset {
  id: string;
  label: string;          // 不含“最”，如 "喜欢"、"过誉"、"讨厌"
  displayLabel: string;   // 如 "最喜欢"、"最过誉"
  mood: MoodCategory;
  stampText: string;      // 英文/短印章
  cnStampText: string;    // 中文印章（用于毒舌红黑报等）
  suggestedEntities: EntityType[];
}

export interface PresetDeck {
  id: string;
  /** 严格从 1 开始递增的展示先后顺序。 */
  order: number;
  /** 'general' 综合入门 | 'awards' 垂类专榜 | 'express' 速填与合集 */
  category: DeckCategory;
  name: string;
  tagline: string;
  badge: string;
  /** 合法 lucide-react 图标名，需与 EntityIcon 支持列表保持一致。 */
  iconName: string;
  cards: Omit<SuperlativeCard, 'id' | 'order' | 'title'>[];
}
