import {
  AlignmentType,
  BorderStyle,
  convertMillimetersToTwip,
  Document,
  Footer,
  Header,
  HeadingLevel,
  Packer,
  PageNumber,
  PageOrientation,
  Paragraph,
  TextRun,
} from 'docx';
import * as XLSX from 'xlsx';
import { saveBlobFile, saveWorkbookFile } from '../../utils/fileExport';
import type {
  DoskaSheetDoc,
  DoskaSlidesDoc,
  DoskaWordDoc,
  DoskaWorksheet,
} from '../types';
import { evaluateSheetCell, formatCellDisplay, makeCellKey } from './doskaFormula';

function sanitizeFilename(name: string, fallback: string): string {
  const cleaned = name
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ');
  return cleaned || fallback;
}

function collectTextRuns(
  node: Node,
  style: { bold?: boolean; italics?: boolean; underline?: boolean; strike?: boolean; sub?: boolean; super?: boolean } = {}
): TextRun[] {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? '';
    if (!text) return [];
    return [
      new TextRun({
        text,
        bold: style.bold,
        italics: style.italics,
        underline: style.underline ? {} : undefined,
        strike: style.strike,
        subScript: style.sub,
        superScript: style.super,
      }),
    ];
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return [];
  const el = node as HTMLElement;
  const tag = el.tagName.toUpperCase();
  if (tag === 'BR') {
    return [new TextRun({ text: '', break: 1 })];
  }
  const nextStyle = {
    bold: style.bold || tag === 'B' || tag === 'STRONG',
    italics: style.italics || tag === 'I' || tag === 'EM',
    underline: style.underline || tag === 'U',
    strike: style.strike || tag === 'S' || tag === 'STRIKE' || tag === 'DEL',
    sub: style.sub || tag === 'SUB',
    super: style.super || tag === 'SUP',
  };
  const runs: TextRun[] = [];
  el.childNodes.forEach((child) => {
    runs.push(...collectTextRuns(child, nextStyle));
  });
  return runs;
}

function htmlToDocxParagraphs(html: string, title: string): Paragraph[] {
  const paragraphs: Paragraph[] = [];
  if (title.trim()) {
    paragraphs.push(
      new Paragraph({
        text: title.trim(),
        heading: HeadingLevel.TITLE,
        spacing: { after: 200 },
      })
    );
  }

  let body: HTMLElement | null = null;
  try {
    body = new DOMParser().parseFromString(html || '', 'text/html').body;
  } catch {
    body = null;
  }

  if (!body) {
    const plain = (html || '').replace(/<[^>]*>/g, ' ').trim();
    if (plain) paragraphs.push(new Paragraph({ text: plain }));
    return paragraphs.length > 0 ? paragraphs : [new Paragraph({ text: '' })];
  }

  const pushBlock = (el: Node) => {
    if (el.nodeType === Node.TEXT_NODE) {
      const txt = (el.textContent ?? '').trim();
      if (txt) {
        paragraphs.push(new Paragraph({ text: txt, spacing: { after: 120 } }));
      }
      return;
    }
    if (el.nodeType !== Node.ELEMENT_NODE) return;
    const elem = el as HTMLElement;
    const tag = elem.tagName.toUpperCase();

    if (tag === 'H1') {
      paragraphs.push(
        new Paragraph({
          children: collectTextRuns(elem),
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 180, after: 100 },
        })
      );
      return;
    }
    if (tag === 'H2') {
      paragraphs.push(
        new Paragraph({
          children: collectTextRuns(elem),
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 140, after: 80 },
        })
      );
      return;
    }
    if (tag === 'H3') {
      paragraphs.push(
        new Paragraph({
          children: collectTextRuns(elem),
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 120, after: 60 },
        })
      );
      return;
    }
    if (tag === 'BLOCKQUOTE') {
      paragraphs.push(
        new Paragraph({
          children: collectTextRuns(elem, { italics: true }),
          indent: { left: 480 },
          spacing: { before: 80, after: 100 },
        })
      );
      return;
    }
    if (tag === 'HR') {
      paragraphs.push(
        new Paragraph({
          children: [new TextRun('————————————————————')],
          spacing: { before: 80, after: 80 },
        })
      );
      return;
    }
    if (tag === 'UL' || tag === 'OL') {
      const items = Array.from(elem.children).filter((c) => c.tagName.toUpperCase() === 'LI');
      items.forEach((li, index) => {
        const prefix = tag === 'OL' ? `${index + 1}. ` : '• ';
        paragraphs.push(
          new Paragraph({
            children: [new TextRun(prefix), ...collectTextRuns(li)],
            spacing: { after: 60 },
          })
        );
      });
      return;
    }
    if (tag === 'TABLE') {
      const rows = Array.from(elem.querySelectorAll('tr'));
      rows.forEach((tr) => {
        const cells = Array.from(tr.querySelectorAll('th,td'))
          .map((td) => (td.textContent ?? '').trim())
          .join('  |  ');
        if (cells) {
          paragraphs.push(new Paragraph({ text: cells, spacing: { after: 60 } }));
        }
      });
      return;
    }

    const runs = collectTextRuns(elem);
    paragraphs.push(
      new Paragraph({
        children: runs.length > 0 ? runs : [new TextRun('')],
        spacing: { after: 100 },
      })
    );
  };

  Array.from(body.childNodes).forEach(pushBlock);
  if (paragraphs.length === 0) {
    paragraphs.push(new Paragraph({ text: '' }));
  }
  return paragraphs;
}

function resolveDocxHeaderFooterLine(left?: string, right?: string, docTitle?: string): string {
  const replaceTokens = (s: string) =>
    s
      .replace(/\{название\}/gi, docTitle || 'Документ')
      .replace(/\{дата\}/gi, new Date().toLocaleDateString('ru-RU'));
  const l = left ? replaceTokens(left.trim()) : '';
  const r = right ? replaceTokens(right.trim()) : '';
  if (l && r) return `${l}   —   ${r}`;
  return l || r;
}

export async function exportWordDocToDocx(doc: DoskaWordDoc): Promise<boolean> {
  const ps = doc.pageSettings;
  const format = ps?.format ?? doc.pageSize;
  const orientation =
    ps?.orientation === 'landscape' ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT;

  const pageWidthMm = format === 'letter' ? 215.9 : format === 'wide' ? 240 : 210;
  const pageHeightMm = format === 'letter' ? 279.4 : 297;

  const marginMm = ps?.margins === 'narrow' ? 12 : ps?.margins === 'wide' ? 35 : 22;
  const marginTwip = convertMillimetersToTwip(marginMm);

  const headerLine = resolveDocxHeaderFooterLine(ps?.headerLeft, ps?.headerRight, doc.title);
  const footerLine = resolveDocxHeaderFooterLine(ps?.footerLeft, ps?.footerRight, doc.title);

  const headerObj = headerLine
    ? new Header({
        children: [
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            border: ps?.showHeaderDivider
              ? { bottom: { color: 'D2D0CE', size: 4, style: BorderStyle.SINGLE, space: 4 } }
              : undefined,
            children: [new TextRun({ text: headerLine, size: 18, color: '605E5C' })],
          }),
        ],
      })
    : undefined;

  const footerChildren: TextRun[] = [];
  if (footerLine) {
    footerChildren.push(new TextRun({ text: footerLine, size: 18, color: '605E5C' }));
  }
  if (ps?.showPageNumbers) {
    if (footerChildren.length > 0) {
      footerChildren.push(new TextRun({ text: '   ·   Стр. ', size: 18, color: '605E5C' }));
    } else {
      footerChildren.push(new TextRun({ text: 'Стр. ', size: 18, color: '605E5C' }));
    }
    footerChildren.push(new TextRun({ children: [PageNumber.CURRENT], size: 18, color: '605E5C' }));
  }

  const footerObj =
    footerChildren.length > 0
      ? new Footer({
          children: [
            new Paragraph({
              alignment: ps?.footerLeft ? AlignmentType.LEFT : AlignmentType.RIGHT,
              children: footerChildren,
            }),
          ],
        })
      : undefined;

  const docx = new Document({
    sections: [
      {
        properties: {
          titlePage: Boolean(ps?.differentFirstPage),
          page: {
            size: {
              width: convertMillimetersToTwip(pageWidthMm),
              height: convertMillimetersToTwip(pageHeightMm),
              orientation,
            },
            margin: {
              top: marginTwip,
              right: marginTwip,
              bottom: marginTwip,
              left: marginTwip,
            },
          },
        },
        headers: headerObj ? { default: headerObj } : undefined,
        footers: footerObj ? { default: footerObj } : undefined,
        children: htmlToDocxParagraphs(doc.contentHtml, doc.title),
      },
    ],
  });
  const blob = await Packer.toBlob(docx);
  const filename = `${sanitizeFilename(doc.title, 'document')}.docx`;
  return saveBlobFile(blob, filename);
}

export async function exportWordDocToHtml(doc: DoskaWordDoc): Promise<boolean> {
  const esc = (str: string) =>
    str.replace(/[<>&"]/g, (c) =>
      c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '&' ? '&amp;' : '&quot;'
    );
  const safeTitle = esc(doc.title || 'Документ');
  const ps = doc.pageSettings;
  const maxWidth =
    ps?.orientation === 'landscape' || (ps?.format ?? doc.pageSize) === 'wide' ? '1040px' : '780px';
  const fontCss =
    ps?.fontFamily === 'serif'
      ? 'Georgia, "Times New Roman", serif'
      : ps?.fontFamily === 'mono'
        ? 'ui-monospace, SFMono-Regular, Menlo, monospace'
        : 'system-ui, -apple-system, sans-serif';
  const lineH = ps?.lineHeight === 'compact' ? '1.4' : ps?.lineHeight === 'relaxed' ? '1.9' : '1.65';
  const headerLine = resolveDocxHeaderFooterLine(ps?.headerLeft, ps?.headerRight, doc.title);
  const footerLine = resolveDocxHeaderFooterLine(ps?.footerLeft, ps?.footerRight, doc.title);

  const htmlDoc = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8" />
<title>${safeTitle}</title>
<style>
  body { font-family: ${fontCss}; max-width: ${maxWidth}; margin: 40px auto; padding: 0 24px; color: #181917; line-height: ${lineH}; }
  .hf-bar { display: flex; justify-content: space-between; font-size: 12px; color: #605E5C; border-bottom: 1px solid #E1DFDD; padding-bottom: 8px; margin-bottom: 24px; }
  .hf-foot { display: flex; justify-content: space-between; font-size: 12px; color: #605E5C; border-top: 1px solid #E1DFDD; padding-top: 8px; margin-top: 32px; }
  h1 { font-size: 26px; margin-bottom: 12px; }
  h2 { font-size: 20px; margin-top: 24px; }
  h3 { font-size: 17px; margin-top: 18px; }
  blockquote { margin: 12px 0; padding: 8px 16px; border: 1px solid #E1DFDD; color: #4B4D48; background: #FAF9F8; border-radius: 4px; }
  table { border-collapse: collapse; width: 100%; margin: 14px 0; }
  th, td { border: 1px solid #D2D0CE; padding: 6px 8px; text-align: left; }
  th { background: #F3F2F1; }
  hr { border: none; border-top: 1px solid #D2D0CE; margin: 18px 0; }
</style>
</head>
<body>
${headerLine ? `<div class="hf-bar"><span>${esc(headerLine)}</span></div>` : ''}
<h1>${safeTitle}</h1>
${doc.contentHtml}
${footerLine || ps?.showPageNumbers ? `<div class="hf-foot"><span>${esc(footerLine)}</span><span>${ps?.showPageNumbers ? 'Стр. 1' : ''}</span></div>` : ''}
</body>
</html>`;
  const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
  const filename = `${sanitizeFilename(doc.title, 'document')}.html`;
  return saveBlobFile(blob, filename);
}

export async function exportSheetDocToXlsx(doc: DoskaSheetDoc): Promise<boolean> {
  const wb = XLSX.utils.book_new();
  const usedNames = new Set<string>();

  doc.sheets.forEach((sheet, idx) => {
    const aoa: Array<Array<string | number>> = [];
    for (let r = 0; r < sheet.rows; r += 1) {
      const rowValues: Array<string | number> = [];
      for (let c = 0; c < sheet.cols; c += 1) {
        const key = makeCellKey(r, c);
        const evaluated = evaluateSheetCell(key, sheet.cells);
        rowValues.push(evaluated);
      }
      aoa.push(rowValues);
    }

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    let sheetName = sanitizeFilename(sheet.name, `Лист ${idx + 1}`).slice(0, 31);
    if (usedNames.has(sheetName)) {
      sheetName = `${sheetName.slice(0, 27)}_${idx + 1}`;
    }
    usedNames.add(sheetName);
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  });

  const filename = `${sanitizeFilename(doc.title, 'table')}.xlsx`;
  return saveWorkbookFile(wb, filename);
}

export async function exportWorksheetToCsv(
  sheet: DoskaWorksheet,
  docTitle?: string
): Promise<boolean> {
  let maxRow = 0;
  let maxCol = 0;
  for (let r = 0; r < sheet.rows; r += 1) {
    for (let c = 0; c < sheet.cols; c += 1) {
      const cell = sheet.cells[makeCellKey(r, c)];
      if (cell && cell.raw !== '') {
        maxRow = Math.max(maxRow, r);
        maxCol = Math.max(maxCol, c);
      }
    }
  }

  const lines: string[] = [];
  for (let r = 0; r <= maxRow; r += 1) {
    const rowCols: string[] = [];
    for (let c = 0; c <= maxCol; c += 1) {
      const cellKey = makeCellKey(r, c);
      const val = formatCellDisplay(
        evaluateSheetCell(cellKey, sheet.cells),
        sheet.cells[cellKey]?.numFormat
      );
      const escaped = /[;"\n\r]/.test(val) ? `"${val.replace(/"/g, '""')}"` : val;
      rowCols.push(escaped);
    }
    lines.push(rowCols.join(';'));
  }

  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const baseName = sanitizeFilename(
    docTitle ? `${docTitle}-${sheet.name}` : sheet.name,
    'sheet'
  );
  return saveBlobFile(blob, `${baseName}.csv`);
}

export async function exportSlidesDocToMarkdown(doc: DoskaSlidesDoc): Promise<boolean> {
  const metaParts: string[] = [];
  if (doc.pageSettings?.headerText?.trim()) metaParts.push(`Колонтитул: ${doc.pageSettings.headerText.trim()}`);
  if (doc.pageSettings?.footerText?.trim()) metaParts.push(`Подвал: ${doc.pageSettings.footerText.trim()}`);

  const md = [
    `# ${doc.title || 'Презентация'}`,
    ...(metaParts.length > 0 ? [metaParts.join(' · ')] : []),
    '',
    ...doc.slides.map((slide, i) => {
      const parts = [`## Слайд ${i + 1}: ${slide.title || 'Без заголовка'}${slide.hidden ? ' (скрыт)' : ''}`];
      if (slide.subtitle?.trim()) parts.push(`_${slide.subtitle.trim()}_`);
      if (slide.layout === 'quote') {
        if (slide.body.trim()) parts.push(`> ${slide.body.trim()}`);
        if (slide.quoteAuthor?.trim()) parts.push(`— ${slide.quoteAuthor.trim()}`);
      } else if (slide.layout === 'metrics' && slide.kpis?.length) {
        parts.push(
          slide.kpis
            .filter((k) => k.value.trim() || k.label.trim())
            .map((k) => `- **${k.value || '—'}** — ${k.label || ''}`)
            .join('\n')
        );
        if (slide.body.trim()) parts.push(slide.body.trim());
      } else {
        if (slide.body.trim()) parts.push(slide.body.trim());
        if (slide.layout === 'two-column' && slide.rightBody?.trim()) {
          parts.push('', '### Правая колонка', slide.rightBody.trim());
        }
      }
      if (slide.notes?.trim()) {
        parts.push('', `> Заметки: ${slide.notes.trim()}`);
      }
      return parts.join('\n\n');
    }),
  ].join('\n\n---\n\n');

  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const filename = `${sanitizeFilename(doc.title, 'presentation')}.md`;
  return saveBlobFile(blob, filename);
}
