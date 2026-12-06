export type DoskaAppKind = 'word' | 'excel' | 'powerpoint';

export type DoskaVersionKind = 'auto' | 'manual';

export interface DoskaVersionMeta {
  id: string;
  versionCode: string;
  createdAt: number;
  label: string;
  note?: string;
  kind: DoskaVersionKind;
  summary: string;
}

export type DoskaPageFormat = 'a4' | 'letter' | 'wide';
export type DoskaPageOrientation = 'portrait' | 'landscape';
export type DoskaPageMargins = 'normal' | 'narrow' | 'wide';
export type DoskaFontFamily = 'sans' | 'serif' | 'mono';
export type DoskaLineHeight = 'compact' | 'normal' | 'relaxed';

export interface DoskaWordPageSettings {
  format?: DoskaPageFormat;
  orientation?: DoskaPageOrientation;
  margins?: DoskaPageMargins;
  fontFamily?: DoskaFontFamily;
  lineHeight?: DoskaLineHeight;
  headerLeft?: string;
  headerRight?: string;
  footerLeft?: string;
  footerRight?: string;
  showPageNumbers?: boolean;
  showHeaderDivider?: boolean;
  differentFirstPage?: boolean;
}

export interface DoskaWordVersion extends DoskaVersionMeta {
  snapshot: {
    title: string;
    contentHtml: string;
    plainText: string;
    pageSize: 'a4' | 'wide';
    pageSettings?: DoskaWordPageSettings;
  };
}

export interface DoskaSheetVersion extends DoskaVersionMeta {
  snapshot: {
    title: string;
    sheets: DoskaWorksheet[];
    activeSheetId: string;
  };
}

export interface DoskaSlidesVersion extends DoskaVersionMeta {
  snapshot: {
    title: string;
    theme: DoskaSlideTheme;
    slides: DoskaSlide[];
    activeSlideId: string;
    pageSettings?: DoskaSlidesPageSettings;
  };
}

export interface DoskaWordDoc {
  id: string;
  title: string;
  contentHtml: string;
  plainText: string;
  pageSize: 'a4' | 'wide';
  pageSettings?: DoskaWordPageSettings;
  createdAt: number;
  updatedAt: number;
  versions?: DoskaWordVersion[];
}

export type DoskaCellNumFormat = 'general' | 'number' | 'currency' | 'percent';
export type DoskaCellBorder = 'none' | 'all' | 'bottom';

export interface DoskaCell {
  raw: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  wrap?: boolean;
  align?: 'left' | 'center' | 'right';
  bg?: string;
  color?: string;
  numFormat?: DoskaCellNumFormat;
  border?: DoskaCellBorder;
}

export interface DoskaSheetPageSettings {
  orientation?: DoskaPageOrientation;
  paperSize?: 'a4' | 'letter';
  margins?: DoskaPageMargins;
  showGridlines?: boolean;
  showHeaders?: boolean;
  headerText?: string;
  footerText?: string;
  showPageNumbers?: boolean;
}

export interface DoskaWorksheet {
  id: string;
  name: string;
  rows: number;
  cols: number;
  frozenHeader?: boolean;
  frozenCol?: boolean;
  colWidths?: Record<number, number>;
  pageSettings?: DoskaSheetPageSettings;
  cells: Record<string, DoskaCell>;
}

export interface DoskaSheetDoc {
  id: string;
  title: string;
  sheets: DoskaWorksheet[];
  activeSheetId: string;
  createdAt: number;
  updatedAt: number;
  versions?: DoskaSheetVersion[];
}

export type DoskaSlideLayout =
  | 'title'
  | 'title-body'
  | 'two-column'
  | 'quote'
  | 'metrics'
  | 'image-text';

export type DoskaSlideTheme = 'clean' | 'accent' | 'dark' | 'sand' | 'navy' | 'forest';

export interface DoskaSlideKpi {
  value: string;
  label: string;
}

export interface DoskaSlidesPageSettings {
  aspectRatio?: '16:9' | '4:3';
  fontScale?: 'sm' | 'md' | 'lg';
  headerText?: string;
  footerText?: string;
  showSlideNumbers?: boolean;
  showDate?: boolean;
  skipTitleSlide?: boolean;
}

export interface DoskaSlide {
  id: string;
  layout: DoskaSlideLayout;
  title: string;
  subtitle?: string;
  body: string;
  rightBody?: string;
  quoteAuthor?: string;
  kpis?: DoskaSlideKpi[];
  imageUrl?: string;
  align?: 'left' | 'center' | 'right';
  fontScale?: 'sm' | 'md' | 'lg';
  accentColor?: string;
  hidden?: boolean;
  notes?: string;
}

export interface DoskaSlidesDoc {
  id: string;
  title: string;
  theme: DoskaSlideTheme;
  pageSettings?: DoskaSlidesPageSettings;
  slides: DoskaSlide[];
  activeSlideId: string;
  createdAt: number;
  updatedAt: number;
  versions?: DoskaSlidesVersion[];
}

export interface DoskaWorkspace {
  version: 1;
  wordDocs: DoskaWordDoc[];
  sheetDocs: DoskaSheetDoc[];
  slidesDocs: DoskaSlidesDoc[];
  activeWordId: string | null;
  activeSheetId: string | null;
  activeSlidesId: string | null;
}
