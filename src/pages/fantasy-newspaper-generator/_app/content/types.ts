export type PaperSize = 'a4' | 'letter';
  export type ColumnCount = 2 | 3;

export type PaperConfig = {
  size: PaperSize;
  columns: ColumnCount;
  title: string;
};

export const PAPER_SIZE_OPTIONS: { value: PaperSize; label: string }[] = [
  { value: 'a4', label: 'A4' },
  { value: 'letter', label: 'US Letter' },
];

export const PAGE_RATIOS: Record<PaperSize, number> = {
  a4: 210 / 297,
  letter: 8.5 / 11,
};

export const COLUMN_COUNT_OPTIONS: { value: ColumnCount; label: string }[] = [
  { value: 2, label: '2' },
  { value: 3, label: '3' },
];

export type ContentType = 'article' | 'ad';

export const CONTENT_LABELS: Record<ContentType, string> = {
  article: 'Article',
  ad: 'Advert',
};

export type ArticleType = {
  kicker: string;
  title: string;
  text: string;
};

export type AdvertType = {
  title: string;
  text: string;
  footer: string;
};

export type ItemData =
  | { type: 'article'; content: ArticleType }
  | { type: 'ad'; content: AdvertType };

export type Item = ItemData & { id: string };
