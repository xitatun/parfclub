import type {
  DoskaCell,
  DoskaSheetDoc,
  DoskaSheetPageSettings,
  DoskaSheetVersion,
  DoskaSlide,
  DoskaSlidesDoc,
  DoskaSlidesPageSettings,
  DoskaSlidesVersion,
  DoskaVersionMeta,
  DoskaWordDoc,
  DoskaWordPageSettings,
  DoskaWordVersion,
  DoskaWorksheet,
  DoskaWorkspace,
} from '../types';

const STORAGE_KEY = 'atelier_doska_workspace_v1';
export const MAX_DOSKA_DOC_VERSIONS = 25;

export function createDoskaId(prefix: string): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}_${crypto.randomUUID()}`;
    }
  } catch {
    // ignore
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getNextDoskaVersionCode(versions: DoskaVersionMeta[] = []): string {
  if (versions.length === 0) return 'v1.0';
  let maxMajor = 1;
  let maxMinor = -1;
  for (const v of versions) {
    const match = /^v?(\d+)\.(\d+)$/i.exec(v.versionCode.trim());
    if (!match) continue;
    const maj = Number(match[1]);
    const min = Number(match[2]);
    if (maj > maxMajor || (maj === maxMajor && min > maxMinor)) {
      maxMajor = maj;
      maxMinor = min;
    }
  }
  return maxMinor >= 0 ? `v${maxMajor}.${maxMinor + 1}` : `v1.${versions.length}`;
}

export function capDoskaVersions<T extends DoskaVersionMeta>(versions: T[]): T[] {
  if (versions.length <= MAX_DOSKA_DOC_VERSIONS) return versions;
  // Keep newest first; prune oldest 'auto' checkpoints before manual ones
  const result = [...versions];
  while (result.length > MAX_DOSKA_DOC_VERSIONS) {
    let idxToDrop = -1;
    for (let i = result.length - 1; i >= 0; i--) {
      if (result[i].kind === 'auto') {
        idxToDrop = i;
        break;
      }
    }
    if (idxToDrop === -1) idxToDrop = result.length - 1;
    result.splice(idxToDrop, 1);
  }
  return result;
}

export function countWordDocWords(plainText: string): number {
  const clean = plainText.replace(/\s+/g, ' ').trim();
  return clean ? clean.split(' ').length : 0;
}

export function buildWordSnapshot(doc: DoskaWordDoc): DoskaWordVersion['snapshot'] {
  return {
    title: doc.title,
    contentHtml: doc.contentHtml,
    plainText: doc.plainText,
    pageSize: doc.pageSize,
    ...(doc.pageSettings ? { pageSettings: structuredClone(doc.pageSettings) } : {}),
  };
}

export function summarizeWordDoc(doc: Pick<DoskaWordDoc, 'plainText' | 'pageSize' | 'pageSettings'>): string {
  const words = countWordDocWords(doc.plainText);
  const chars = doc.plainText.replace(/\s+/g, '').length;
  const fmt = doc.pageSettings?.format ?? doc.pageSize;
  const label = fmt === 'wide' ? 'Широкий' : fmt === 'letter' ? 'Letter' : 'A4';
  return `${words} сл. · ${chars} симв. · ${label}`;
}

export function wordMatchesVersion(doc: DoskaWordDoc, version: DoskaWordVersion): boolean {
  const s = version.snapshot;
  return (
    doc.title === s.title &&
    doc.contentHtml === s.contentHtml &&
    doc.pageSize === s.pageSize &&
    JSON.stringify(doc.pageSettings ?? {}) === JSON.stringify(s.pageSettings ?? {})
  );
}

export function buildSheetSnapshot(doc: DoskaSheetDoc): DoskaSheetVersion['snapshot'] {
  return {
    title: doc.title,
    sheets: structuredClone(doc.sheets),
    activeSheetId: doc.activeSheetId,
  };
}

export function summarizeSheetDoc(doc: Pick<DoskaSheetDoc, 'sheets'>): string {
  const filledCells = doc.sheets.reduce((sum, s) => sum + Object.keys(s.cells).length, 0);
  return `${doc.sheets.length} лист. · ${filledCells} яч.`;
}

export function sheetMatchesVersion(doc: DoskaSheetDoc, version: DoskaSheetVersion): boolean {
  const s = version.snapshot;
  if (doc.title !== s.title || doc.sheets.length !== s.sheets.length) return false;
  return JSON.stringify(doc.sheets) === JSON.stringify(s.sheets);
}

export function buildSlidesSnapshot(doc: DoskaSlidesDoc): DoskaSlidesVersion['snapshot'] {
  return {
    title: doc.title,
    theme: doc.theme,
    slides: structuredClone(doc.slides),
    activeSlideId: doc.activeSlideId,
    ...(doc.pageSettings ? { pageSettings: structuredClone(doc.pageSettings) } : {}),
  };
}

export function summarizeSlidesDoc(doc: Pick<DoskaSlidesDoc, 'slides'>): string {
  return `${doc.slides.length} слайд.`;
}

export function slidesMatchesVersion(doc: DoskaSlidesDoc, version: DoskaSlidesVersion): boolean {
  const s = version.snapshot;
  if (
    doc.title !== s.title ||
    doc.theme !== s.theme ||
    doc.slides.length !== s.slides.length ||
    JSON.stringify(doc.pageSettings ?? {}) !== JSON.stringify(s.pageSettings ?? {})
  ) {
    return false;
  }
  return JSON.stringify(doc.slides) === JSON.stringify(s.slides);
}

export function createWordDoc(title = 'Новый документ'): DoskaWordDoc {
  const now = Date.now();
  return {
    id: createDoskaId('doc'),
    title,
    contentHtml: '<p><br></p>',
    plainText: '',
    pageSize: 'a4',
    createdAt: now,
    updatedAt: now,
    versions: [],
  };
}

export function createWorksheet(name = 'Лист 1', rows = 24, cols = 10): DoskaWorksheet {
  return {
    id: createDoskaId('sheet'),
    name,
    rows,
    cols,
    cells: {},
  };
}

export function createSheetDoc(title = 'Новая таблица'): DoskaSheetDoc {
  const now = Date.now();
  const sheet = createWorksheet('Лист 1');
  return {
    id: createDoskaId('book'),
    title,
    sheets: [sheet],
    activeSheetId: sheet.id,
    createdAt: now,
    updatedAt: now,
    versions: [],
  };
}

export function createSlide(
  layout: DoskaSlide['layout'] = 'title-body',
  title = 'Новый слайд'
): DoskaSlide {
  return {
    id: createDoskaId('slide'),
    layout,
    title,
    subtitle: layout === 'title' ? 'Подзаголовок презентации' : undefined,
    body: '',
    rightBody: layout === 'two-column' ? '' : undefined,
    quoteAuthor: layout === 'quote' ? 'Автор или источник' : undefined,
    kpis:
      layout === 'metrics'
        ? [
            { value: '120%', label: 'Рост выпуска' },
            { value: '30 шт.', label: 'Первая партия' },
            { value: '4 недели', label: 'Цикл сборки' },
          ]
        : undefined,
    notes: '',
  };
}

export function createSlidesDoc(title = 'Новая презентация'): DoskaSlidesDoc {
  const now = Date.now();
  const firstSlide = createSlide('title', title);
  return {
    id: createDoskaId('deck'),
    title,
    theme: 'clean',
    slides: [firstSlide],
    activeSlideId: firstSlide.id,
    createdAt: now,
    updatedAt: now,
    versions: [],
  };
}

export function createDefaultDoskaWorkspace(): DoskaWorkspace {
  const wordDoc = createWordDoc('Заметка о запуске коллекции');
  wordDoc.contentHtml =
    '<h1>Заметка о запуске коллекции</h1>' +
    '<p>Минималистичный редактор документов «Доски»: поддерживаются заголовки, списки, таблицы, выравнивание и экспорт в формат .docx.</p>' +
    '<ul><li>Сверка концепции и брифа</li><li>Расчёт себестоимости в «Таблицах»</li><li>Подготовка презентации для команды</li></ul>';
  wordDoc.plainText =
    'Заметка о запуске коллекции Минималистичный редактор документов «Доски»: поддерживаются заголовки, списки, таблицы, выравнивание и экспорт в формат .docx.';

  const sheetDoc = createSheetDoc('Бюджет выпуска');
  const firstSheet = sheetDoc.sheets[0];
  firstSheet.cells = {
    A1: { raw: 'Статья расходов', bold: true, bg: '#F3F2F1' },
    B1: { raw: 'Количество', bold: true, align: 'right', bg: '#F3F2F1' },
    C1: { raw: 'Цена, ₽', bold: true, align: 'right', bg: '#F3F2F1' },
    D1: { raw: 'Сумма, ₽', bold: true, align: 'right', bg: '#F3F2F1' },
    A2: { raw: 'Флаконы 50 мл' },
    B2: { raw: '30', align: 'right' },
    C2: { raw: '185', align: 'right' },
    D2: { raw: '=B2*C2', align: 'right' },
    A3: { raw: 'Спреи и крышки' },
    B3: { raw: '30', align: 'right' },
    C3: { raw: '65', align: 'right' },
    D3: { raw: '=B3*C3', align: 'right' },
    A4: { raw: 'Полиграфия и этикетки' },
    B4: { raw: '30', align: 'right' },
    C4: { raw: '45', align: 'right' },
    D4: { raw: '=B4*C4', align: 'right' },
    A5: { raw: 'Итого', bold: true, bg: '#EFF6FF' },
    D5: { raw: '=SUM(D2:D4)', bold: true, align: 'right', bg: '#EFF6FF' },
  };

  const slidesDoc = createSlidesDoc('Презентация коллекции');
  slidesDoc.slides = [
    {
      id: createDoskaId('slide'),
      layout: 'title',
      title: 'Новая линейка ароматов',
      subtitle: 'Концепция, смета и план релиза',
      body: '',
      notes: 'Вводный слайд для презентации концепции.',
    },
    {
      id: createDoskaId('slide'),
      layout: 'two-column',
      title: 'Ключевые опоры запуска',
      body: 'Ольфакторный профиль:\n• Верх: бергамот, кардамон\n• Сердце: ирис, белый чай\n• База: кедр, ветивер',
      rightBody: 'Этапы работы:\n1. Утверждение формулы\n2. Закупка тары и сырья\n3. Мацерация и розлив',
      notes: '',
    },
  ];
  slidesDoc.activeSlideId = slidesDoc.slides[0].id;

  return {
    version: 1,
    wordDocs: [wordDoc],
    sheetDocs: [sheetDoc],
    slidesDocs: [slidesDoc],
    activeWordId: wordDoc.id,
    activeSheetId: sheetDoc.id,
    activeSlidesId: slidesDoc.id,
  };
}

function sanitizeCells(rawCells: unknown): Record<string, DoskaCell> {
  if (!rawCells || typeof rawCells !== 'object') return {};
  const result: Record<string, DoskaCell> = {};
  for (const [k, v] of Object.entries(rawCells as Record<string, unknown>)) {
    if (!v || typeof v !== 'object') continue;
    const cell = v as Partial<DoskaCell>;
    if (typeof cell.raw !== 'string') continue;
    result[k.toUpperCase()] = {
      raw: cell.raw,
      ...(cell.bold ? { bold: true } : {}),
      ...(cell.italic ? { italic: true } : {}),
      ...(cell.underline ? { underline: true } : {}),
      ...(cell.wrap ? { wrap: true } : {}),
      ...(cell.align === 'left' || cell.align === 'center' || cell.align === 'right'
        ? { align: cell.align }
        : {}),
      ...(typeof cell.bg === 'string' && cell.bg ? { bg: cell.bg } : {}),
      ...(typeof cell.color === 'string' && cell.color ? { color: cell.color } : {}),
      ...(cell.numFormat === 'number' ||
      cell.numFormat === 'currency' ||
      cell.numFormat === 'percent' ||
      cell.numFormat === 'general'
        ? { numFormat: cell.numFormat }
        : {}),
      ...(cell.border === 'all' || cell.border === 'bottom' || cell.border === 'none'
        ? { border: cell.border }
        : {}),
    };
  }
  return result;
}

function sanitizeVersionMeta(v: Partial<DoskaVersionMeta>): DoskaVersionMeta | null {
  if (!v || typeof v.id !== 'string') return null;
  return {
    id: v.id,
    versionCode: typeof v.versionCode === 'string' && v.versionCode ? v.versionCode : 'v1.0',
    createdAt: typeof v.createdAt === 'number' ? v.createdAt : Date.now(),
    label: typeof v.label === 'string' && v.label ? v.label : 'Снимок версии',
    ...(typeof v.note === 'string' && v.note ? { note: v.note } : {}),
    kind: v.kind === 'auto' ? 'auto' : 'manual',
    summary: typeof v.summary === 'string' ? v.summary : '',
  };
}

function sanitizeWordPageSettings(raw: unknown): DoskaWordPageSettings | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const s = raw as Partial<DoskaWordPageSettings>;
  const out: DoskaWordPageSettings = {};
  if (s.format === 'a4' || s.format === 'letter' || s.format === 'wide') out.format = s.format;
  if (s.orientation === 'portrait' || s.orientation === 'landscape') out.orientation = s.orientation;
  if (s.margins === 'normal' || s.margins === 'narrow' || s.margins === 'wide') out.margins = s.margins;
  if (s.fontFamily === 'sans' || s.fontFamily === 'serif' || s.fontFamily === 'mono') out.fontFamily = s.fontFamily;
  if (s.lineHeight === 'compact' || s.lineHeight === 'normal' || s.lineHeight === 'relaxed') out.lineHeight = s.lineHeight;
  if (typeof s.headerLeft === 'string' && s.headerLeft) out.headerLeft = s.headerLeft;
  if (typeof s.headerRight === 'string' && s.headerRight) out.headerRight = s.headerRight;
  if (typeof s.footerLeft === 'string' && s.footerLeft) out.footerLeft = s.footerLeft;
  if (typeof s.footerRight === 'string' && s.footerRight) out.footerRight = s.footerRight;
  if (s.showPageNumbers) out.showPageNumbers = true;
  if (s.showHeaderDivider !== undefined) out.showHeaderDivider = Boolean(s.showHeaderDivider);
  if (s.differentFirstPage) out.differentFirstPage = true;
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeSheetPageSettings(raw: unknown): DoskaSheetPageSettings | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const s = raw as Partial<DoskaSheetPageSettings>;
  const out: DoskaSheetPageSettings = {};
  if (s.orientation === 'portrait' || s.orientation === 'landscape') out.orientation = s.orientation;
  if (s.paperSize === 'a4' || s.paperSize === 'letter') out.paperSize = s.paperSize;
  if (s.margins === 'normal' || s.margins === 'narrow' || s.margins === 'wide') out.margins = s.margins;
  if (s.showGridlines !== undefined) out.showGridlines = Boolean(s.showGridlines);
  if (s.showHeaders !== undefined) out.showHeaders = Boolean(s.showHeaders);
  if (typeof s.headerText === 'string' && s.headerText) out.headerText = s.headerText;
  if (typeof s.footerText === 'string' && s.footerText) out.footerText = s.footerText;
  if (s.showPageNumbers) out.showPageNumbers = true;
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeSlidesPageSettings(raw: unknown): DoskaSlidesPageSettings | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const s = raw as Partial<DoskaSlidesPageSettings>;
  const out: DoskaSlidesPageSettings = {};
  if (s.aspectRatio === '16:9' || s.aspectRatio === '4:3') out.aspectRatio = s.aspectRatio;
  if (s.fontScale === 'sm' || s.fontScale === 'md' || s.fontScale === 'lg') out.fontScale = s.fontScale;
  if (typeof s.headerText === 'string' && s.headerText) out.headerText = s.headerText;
  if (typeof s.footerText === 'string' && s.footerText) out.footerText = s.footerText;
  if (s.showSlideNumbers) out.showSlideNumbers = true;
  if (s.showDate) out.showDate = true;
  if (s.skipTitleSlide) out.skipTitleSlide = true;
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeWorksheets(rawSheets: unknown): DoskaWorksheet[] {
  const sheets: DoskaWorksheet[] = (Array.isArray(rawSheets) ? rawSheets : [])
    .filter((s): s is DoskaWorksheet => Boolean(s && typeof s.id === 'string'))
    .map((s) => {
      const colWidths: Record<number, number> = {};
      if (s.colWidths && typeof s.colWidths === 'object') {
        for (const [k, w] of Object.entries(s.colWidths)) {
          const idx = Number(k);
          if (Number.isInteger(idx) && idx >= 0 && typeof w === 'number' && w >= 60 && w <= 360) {
            colWidths[idx] = Math.round(w);
          }
        }
      }
      const pageSettings = sanitizeSheetPageSettings(s.pageSettings);
      return {
        id: s.id,
        name: typeof s.name === 'string' && s.name.trim() ? s.name : 'Лист',
        rows: typeof s.rows === 'number' && s.rows >= 10 ? Math.min(200, s.rows) : 24,
        cols: typeof s.cols === 'number' && s.cols >= 4 ? Math.min(26, s.cols) : 10,
        ...(s.frozenHeader ? { frozenHeader: true } : {}),
        ...(s.frozenCol ? { frozenCol: true } : {}),
        ...(Object.keys(colWidths).length > 0 ? { colWidths } : {}),
        ...(pageSettings ? { pageSettings } : {}),
        cells: sanitizeCells(s.cells),
      };
    });
  if (sheets.length === 0) sheets.push(createWorksheet('Лист 1'));
  return sheets;
}

const VALID_SLIDE_LAYOUTS = new Set<DoskaSlide['layout']>([
  'title',
  'title-body',
  'two-column',
  'quote',
  'metrics',
  'image-text',
]);

function sanitizeSlideTheme(theme: unknown): DoskaSlidesDoc['theme'] {
  if (
    theme === 'accent' ||
    theme === 'dark' ||
    theme === 'sand' ||
    theme === 'navy' ||
    theme === 'forest'
  ) {
    return theme;
  }
  return 'clean';
}

function sanitizeSlides(rawSlides: unknown): DoskaSlide[] {
  const slides: DoskaSlide[] = (Array.isArray(rawSlides) ? rawSlides : [])
    .filter((s): s is DoskaSlide => Boolean(s && typeof s.id === 'string'))
    .map((s) => ({
      id: s.id,
      layout: VALID_SLIDE_LAYOUTS.has(s.layout) ? s.layout : 'title-body',
      title: typeof s.title === 'string' ? s.title : '',
      subtitle: typeof s.subtitle === 'string' ? s.subtitle : undefined,
      body: typeof s.body === 'string' ? s.body : '',
      rightBody: typeof s.rightBody === 'string' ? s.rightBody : undefined,
      ...(typeof s.quoteAuthor === 'string' ? { quoteAuthor: s.quoteAuthor } : {}),
      ...(Array.isArray(s.kpis)
        ? {
            kpis: s.kpis
              .filter((k) => k && typeof k === 'object')
              .slice(0, 4)
              .map((k) => ({
                value: typeof k.value === 'string' ? k.value : '',
                label: typeof k.label === 'string' ? k.label : '',
              })),
          }
        : {}),
      ...(typeof s.imageUrl === 'string' && s.imageUrl ? { imageUrl: s.imageUrl } : {}),
      ...(s.align === 'left' || s.align === 'center' || s.align === 'right'
        ? { align: s.align }
        : {}),
      ...(s.fontScale === 'sm' || s.fontScale === 'md' || s.fontScale === 'lg'
        ? { fontScale: s.fontScale }
        : {}),
      ...(typeof s.accentColor === 'string' && s.accentColor ? { accentColor: s.accentColor } : {}),
      ...(s.hidden ? { hidden: true } : {}),
      notes: typeof s.notes === 'string' ? s.notes : undefined,
    }));
  if (slides.length === 0) slides.push(createSlide('title', 'Слайд 1'));
  return slides;
}

export function parseDoskaWorkspace(raw: unknown): DoskaWorkspace | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Partial<DoskaWorkspace>;
  if (!Array.isArray(data.wordDocs) || !Array.isArray(data.sheetDocs) || !Array.isArray(data.slidesDocs)) {
    return null;
  }

  const wordDocs: DoskaWordDoc[] = data.wordDocs
    .filter((d): d is DoskaWordDoc => Boolean(d && typeof d.id === 'string'))
    .map((d) => {
      const versions: DoskaWordVersion[] = (Array.isArray(d.versions) ? d.versions : [])
        .map((v) => {
          const meta = sanitizeVersionMeta(v);
          if (!meta || !v?.snapshot || typeof v.snapshot !== 'object') return null;
          const snapPageSettings = sanitizeWordPageSettings(v.snapshot.pageSettings);
          return {
            ...meta,
            snapshot: {
              title: typeof v.snapshot.title === 'string' ? v.snapshot.title : 'Без названия',
              contentHtml:
                typeof v.snapshot.contentHtml === 'string' ? v.snapshot.contentHtml : '<p><br></p>',
              plainText: typeof v.snapshot.plainText === 'string' ? v.snapshot.plainText : '',
              pageSize: v.snapshot.pageSize === 'wide' ? 'wide' : 'a4',
              ...(snapPageSettings ? { pageSettings: snapPageSettings } : {}),
            },
          };
        })
        .filter((v): v is DoskaWordVersion => Boolean(v));
      const docPageSettings = sanitizeWordPageSettings(d.pageSettings);
      return {
        id: d.id,
        title: typeof d.title === 'string' ? d.title : 'Без названия',
        contentHtml: typeof d.contentHtml === 'string' ? d.contentHtml : '<p><br></p>',
        plainText: typeof d.plainText === 'string' ? d.plainText : '',
        pageSize: d.pageSize === 'wide' ? 'wide' : 'a4',
        ...(docPageSettings ? { pageSettings: docPageSettings } : {}),
        createdAt: typeof d.createdAt === 'number' ? d.createdAt : Date.now(),
        updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : Date.now(),
        versions: capDoskaVersions(versions),
      };
    });

  const sheetDocs: DoskaSheetDoc[] = data.sheetDocs
    .filter((d): d is DoskaSheetDoc => Boolean(d && typeof d.id === 'string'))
    .map((d) => {
      const sheets = sanitizeWorksheets(d.sheets);
      const activeSheetId = sheets.some((s) => s.id === d.activeSheetId)
        ? d.activeSheetId
        : sheets[0].id;
      const versions: DoskaSheetVersion[] = (Array.isArray(d.versions) ? d.versions : [])
        .map((v) => {
          const meta = sanitizeVersionMeta(v);
          if (!meta || !v?.snapshot || typeof v.snapshot !== 'object') return null;
          const snapSheets = sanitizeWorksheets(v.snapshot.sheets);
          const snapActiveSheetId = snapSheets.some((s) => s.id === v.snapshot.activeSheetId)
            ? v.snapshot.activeSheetId
            : snapSheets[0].id;
          return {
            ...meta,
            snapshot: {
              title: typeof v.snapshot.title === 'string' ? v.snapshot.title : 'Без названия',
              sheets: snapSheets,
              activeSheetId: snapActiveSheetId,
            },
          };
        })
        .filter((v): v is DoskaSheetVersion => Boolean(v));
      return {
        id: d.id,
        title: typeof d.title === 'string' ? d.title : 'Без названия',
        sheets,
        activeSheetId,
        createdAt: typeof d.createdAt === 'number' ? d.createdAt : Date.now(),
        updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : Date.now(),
        versions: capDoskaVersions(versions),
      };
    });

  const slidesDocs: DoskaSlidesDoc[] = data.slidesDocs
    .filter((d): d is DoskaSlidesDoc => Boolean(d && typeof d.id === 'string'))
    .map((d) => {
      const slides = sanitizeSlides(d.slides);
      const activeSlideId = slides.some((s) => s.id === d.activeSlideId)
        ? d.activeSlideId
        : slides[0].id;
      const versions: DoskaSlidesVersion[] = (Array.isArray(d.versions) ? d.versions : [])
        .map((v) => {
          const meta = sanitizeVersionMeta(v);
          if (!meta || !v?.snapshot || typeof v.snapshot !== 'object') return null;
          const snapSlides = sanitizeSlides(v.snapshot.slides);
          const snapActiveSlideId = snapSlides.some((s) => s.id === v.snapshot.activeSlideId)
            ? v.snapshot.activeSlideId
            : snapSlides[0].id;
          const snapPageSettings = sanitizeSlidesPageSettings(v.snapshot.pageSettings);
          return {
            ...meta,
            snapshot: {
              title: typeof v.snapshot.title === 'string' ? v.snapshot.title : 'Без названия',
              theme: sanitizeSlideTheme(v.snapshot.theme),
              slides: snapSlides,
              activeSlideId: snapActiveSlideId,
              ...(snapPageSettings ? { pageSettings: snapPageSettings } : {}),
            },
          };
        })
        .filter((v): v is DoskaSlidesVersion => Boolean(v));
      const docPageSettings = sanitizeSlidesPageSettings(d.pageSettings);
      return {
        id: d.id,
        title: typeof d.title === 'string' ? d.title : 'Без названия',
        theme: sanitizeSlideTheme(d.theme),
        ...(docPageSettings ? { pageSettings: docPageSettings } : {}),
        slides,
        activeSlideId,
        createdAt: typeof d.createdAt === 'number' ? d.createdAt : Date.now(),
        updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : Date.now(),
        versions: capDoskaVersions(versions),
      };
    });

  return {
    version: 1,
    wordDocs,
    sheetDocs,
    slidesDocs,
    activeWordId:
      typeof data.activeWordId === 'string' && wordDocs.some((d) => d.id === data.activeWordId)
        ? data.activeWordId
        : wordDocs[0]?.id ?? null,
    activeSheetId:
      typeof data.activeSheetId === 'string' && sheetDocs.some((d) => d.id === data.activeSheetId)
        ? data.activeSheetId
        : sheetDocs[0]?.id ?? null,
    activeSlidesId:
      typeof data.activeSlidesId === 'string' && slidesDocs.some((d) => d.id === data.activeSlidesId)
        ? data.activeSlidesId
        : slidesDocs[0]?.id ?? null,
  };
}

export function loadDoskaWorkspace(): DoskaWorkspace {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = parseDoskaWorkspace(JSON.parse(raw));
      if (parsed) return parsed;
    }
  } catch {
    // fallback to clean workspace
  }
  return createDefaultDoskaWorkspace();
}

export function saveDoskaWorkspace(workspace: DoskaWorkspace): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof DOMException && err.name === 'QuotaExceededError'
        ? 'Недостаточно места в локальном хранилище «Доски».'
        : 'Не удалось сохранить данные «Доски».';
    return { ok: false, error: message };
  }
}
