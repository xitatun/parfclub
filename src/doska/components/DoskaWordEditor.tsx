import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Check,
  ChevronDown,
  Copy,
  Download,
  Eraser,
  FilePlus2,
  FileText,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  ImagePlus,
  Indent,
  Italic,
  Link2,
  List,
  ListOrdered,
  ListTodo,
  ListTree,
  Minus,
  Outdent,
  Palette,
  PanelTop,
  Printer,
  Quote,
  Redo2,
  Replace,
  Search,
  SlidersHorizontal,
  Strikethrough,
  Subscript,
  Superscript,
  Table,
  Trash2,
  Underline,
  Undo2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { DoskaStore } from '../hooks/useDoskaStore';
import type {
  DoskaFontFamily,
  DoskaLineHeight,
  DoskaPageFormat,
  DoskaPageMargins,
  DoskaPageOrientation,
  DoskaWordPageSettings,
} from '../types';
import { exportWordDocToDocx, exportWordDocToHtml } from '../utils/doskaExport';
import { DoskaRibbonPopover } from './DoskaRibbonPopover';
import { DoskaRibbonPortal } from './DoskaRibbonPortal';

interface DoskaWordEditorProps {
  store: DoskaStore;
  showDocsPane: boolean;
  onNotice?: (message: string) => void;
}

const TEXT_COLOR_PRESETS = [
  { id: 'default', label: 'Чёрный', value: '#181917' },
  { id: 'blue', label: 'Синий', value: '#185ABD' },
  { id: 'green', label: 'Зелёный', value: '#107C41' },
  { id: 'amber', label: 'Янтарный', value: '#B45309' },
  { id: 'red', label: 'Красный', value: '#B91C1C' },
  { id: 'muted', label: 'Серый', value: '#605E5C' },
];

const HIGHLIGHT_PRESETS = [
  { id: 'none', label: 'Без выделения', value: 'transparent' },
  { id: 'yellow', label: 'Жёлтый', value: '#FEF08A' },
  { id: 'green', label: 'Мятный', value: '#BBF7D0' },
  { id: 'blue', label: 'Голубой', value: '#BFDBFE' },
  { id: 'rose', label: 'Розовый', value: '#FBCFE8' },
];

const FONT_SIZES = [
  { label: '12', execVal: '2', px: '12px' },
  { label: '14', execVal: '3', px: '14px' },
  { label: '16', execVal: '4', px: '16px' },
  { label: '18', execVal: '5', px: '18px' },
  { label: '24', execVal: '6', px: '24px' },
];

const WORD_TEMPLATES: Array<{ id: string; label: string; html: string; text: string }> = [
  {
    id: 'brief',
    label: 'Технический бриф',
    html: '<h1>Технический бриф</h1><h2>1. Цель и контекст</h2><p>Опишите задачу и ожидаемый результат.</p><h2>2. Требования</h2><ul><li>Критерий 1</li><li>Критерий 2</li></ul><h2>3. Сроки и ответственные</h2><p><br></p>',
    text: 'Технический бриф\n1. Цель и контекст\nОпишите задачу и ожидаемый результат.\n2. Требования\n3. Сроки и ответственные',
  },
  {
    id: 'meeting',
    label: 'Протокол встречи',
    html: '<h1>Протокол встречи</h1><p><strong>Дата:</strong> сегодня · <strong>Участники:</strong> команда</p><h2>Повестка</h2><ol><li>Вопрос 1</li><li>Вопрос 2</li></ol><h2>Решения и шаги</h2><ul><li>Ответственный — срок</li></ul>',
    text: 'Протокол встречи\nДата: сегодня · Участники: команда\nПовестка\nРешения и шаги',
  },
  {
    id: 'report',
    label: 'Отчёт / Итоги',
    html: '<h1>Итоговый отчёт</h1><h2>Ключевые выводы</h2><blockquote>Краткое резюме результатов периода.</blockquote><h2>Показатели</h2><table style="border-collapse:collapse;width:100%;margin:12px 0;"><tbody><tr><th style="border:1px solid #D2D0CE;padding:6px 8px;background:#F3F2F1;text-align:left;">Метрика</th><th style="border:1px solid #D2D0CE;padding:6px 8px;background:#F3F2F1;text-align:left;">Факт</th><th style="border:1px solid #D2D0CE;padding:6px 8px;background:#F3F2F1;text-align:left;">План</th></tr><tr><td style="border:1px solid #D2D0CE;padding:6px 8px;">Выпуск</td><td style="border:1px solid #D2D0CE;padding:6px 8px;">30</td><td style="border:1px solid #D2D0CE;padding:6px 8px;">30</td></tr></tbody></table>',
    text: 'Итоговый отчёт\nКлючевые выводы\nПоказатели',
  },
  {
    id: 'letter',
    label: 'Деловое письмо',
    html: '<p>Здравствуйте!</p><p>Направляем актуальные материалы и расчёт по проекту.</p><ul><li>Пункт 1</li><li>Пункт 2</li></ul><p>С уважением,<br/>Команда студии</p>',
    text: 'Здравствуйте! Направляем актуальные материалы и расчёт по проекту.',
  },
];

function buildTableHtml(rows: number, cols: number): string {
  const headerCells = Array.from(
    { length: cols },
    (_, c) =>
      `<th style="border:1px solid #D2D0CE;padding:6px 8px;background:#F3F2F1;text-align:left;">Колонка ${c + 1}</th>`
  ).join('');
  const bodyRows = Array.from({ length: Math.max(1, rows - 1) }, () => {
    const tds = Array.from(
      { length: cols },
      () => '<td style="border:1px solid #D2D0CE;padding:6px 8px;"><br></td>'
    ).join('');
    return `<tr>${tds}</tr>`;
  }).join('');

  return `<table style="border-collapse:collapse;width:100%;margin:12px 0;"><tbody><tr>${headerCells}</tr>${bodyRows}</tbody></table><p><br></p>`;
}

async function compressWordImage(file: File, maxWidth = 960, quality = 0.82): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') return dataUrl;
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });
  const scale = Math.min(1, maxWidth / image.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function replaceTextInHtmlNodes(html: string, query: string, replacement: string): { html: string; count: number } {
  if (!query) return { html, count: 0 };
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return { html, count: 0 };

  const regex = new RegExp(escapeRegExp(query), 'gi');
  let count = 0;
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let curr = walker.nextNode();
  while (curr) {
    nodes.push(curr as Text);
    curr = walker.nextNode();
  }
  for (const textNode of nodes) {
    const val = textNode.nodeValue ?? '';
    if (!val) continue;
    let localCount = 0;
    const nextVal = val.replace(regex, () => {
      localCount += 1;
      return replacement;
    });
    if (localCount > 0) {
      count += localCount;
      textNode.nodeValue = nextVal;
    }
  }
  return { html: root.innerHTML, count };
}

function formatShortDate(ts: number): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts));
}

function countStats(text: string): { words: number; chars: number; readMin: number } {
  const clean = text.replace(/\s+/g, ' ').trim();
  const words = clean ? clean.split(' ').length : 0;
  const chars = text.replace(/\s+/g, '').length;
  const readMin = Math.max(1, Math.ceil(words / 180));
  return { words, chars, readMin };
}

function resolveHeaderFooterToken(text: string | undefined, docTitle: string): string {
  if (!text) return '';
  return text
    .replace(/\{название\}/gi, docTitle.trim() || 'Документ')
    .replace(/\{дата\}/gi, new Date().toLocaleDateString('ru-RU'))
    .replace(/\{стр\}/gi, '1');
}

function extractDocumentHeadings(html: string): Array<{ idx: number; level: 1 | 2 | 3; text: string }> {
  if (!html) return [];
  try {
    const body = new DOMParser().parseFromString(html, 'text/html').body;
    const nodes = Array.from(body.querySelectorAll('h1, h2, h3'));
    return nodes
      .map((el, idx) => ({
        idx,
        level: (el.tagName === 'H1' ? 1 : el.tagName === 'H2' ? 2 : 3) as 1 | 2 | 3,
        text: (el.textContent ?? '').trim(),
      }))
      .filter((h) => h.text.length > 0);
  } catch {
    return [];
  }
}

function WordSurface({
  docId,
  initialHtml,
  onChangeHtml,
  editorRef,
  fontFamily,
  lineHeight,
}: {
  docId: string;
  initialHtml: string;
  onChangeHtml: (html: string, plainText: string) => void;
  editorRef: React.RefObject<HTMLDivElement | null>;
  fontFamily: DoskaFontFamily;
  lineHeight: DoskaLineHeight;
}) {
  const lastEmittedRef = useRef(initialHtml);

  useEffect(() => {
    const el = editorRef.current;
    if (el) {
      el.innerHTML = initialHtml;
      lastEmittedRef.current = initialHtml;
    }
    // Инициализируется при смене key={docId}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docId]);

  useEffect(() => {
    const el = editorRef.current;
    if (el && initialHtml !== lastEmittedRef.current && el.innerHTML !== initialHtml) {
      el.innerHTML = initialHtml;
      lastEmittedRef.current = initialHtml;
    }
  }, [initialHtml, editorRef]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const nextHtml = el.innerHTML;
    lastEmittedRef.current = nextHtml;
    onChangeHtml(nextHtml, el.innerText);
  };

  const fontCls =
    fontFamily === 'serif'
      ? 'font-serif'
      : fontFamily === 'mono'
        ? 'font-mono text-[14px]'
        : 'font-sans';

  const leadingCls =
    lineHeight === 'compact'
      ? 'leading-[1.4]'
      : lineHeight === 'relaxed'
        ? 'leading-[2.0]'
        : 'leading-[1.7]';

  return (
    <div
      ref={editorRef}
      contentEditable
      suppressContentEditableWarning
      spellCheck
      data-placeholder="Начните печатать текст документа..."
      onInput={emitChange}
      onBlur={emitChange}
      className={`min-h-[620px] text-[15px] text-[#181917] focus:outline-none empty:before:text-[#9A9C96] empty:before:content-[attr(data-placeholder)] [&_a]:text-[#185ABD] [&_a]:underline [&_blockquote]:my-3 [&_blockquote]:rounded [&_blockquote]:border [&_blockquote]:border-[#E1DFDD] [&_blockquote]:bg-[#FAF9F8] [&_blockquote]:px-4 [&_blockquote]:py-2.5 [&_blockquote]:italic [&_blockquote]:text-[#4B4D48] [&_h1]:mb-3 [&_h1]:mt-4 [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:mb-2 [&_h2]:mt-3 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:mb-1.5 [&_h3]:mt-2.5 [&_h3]:text-base [&_h3]:font-semibold [&_hr]:my-4 [&_hr]:border-t [&_hr]:border-[#D2D0CE] [&_img]:my-2 [&_img]:max-w-full [&_img]:rounded [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-1.5 [&_table]:my-3 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6 ${fontCls} ${leadingCls}`}
    />
  );
}

export function DoskaWordEditor({ store, showDocsPane, onNotice }: DoskaWordEditorProps) {
  const activeDoc = store.activeWordDoc;
  const editorRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const savedRangeRef = useRef<Range | null>(null);

  const [search, setSearch] = useState('');
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const [textColorOpen, setTextColorOpen] = useState(false);
  const [highlightOpen, setHighlightOpen] = useState(false);
  const [tableGridOpen, setTableGridOpen] = useState(false);
  const [tableHover, setTableHover] = useState<{ rows: number; cols: number }>({ rows: 3, cols: 3 });
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkLabel, setLinkLabel] = useState('');
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [headerFooterOpen, setHeaderFooterOpen] = useState(false);
  const [pageSetupOpen, setPageSetupOpen] = useState(false);
  const [outlineOpen, setOutlineOpen] = useState(false);

  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [zoomPct, setZoomPct] = useState<90 | 100 | 115 | 130>(100);

  const textColorRef = useRef<HTMLDivElement>(null);
  const highlightRef = useRef<HTMLDivElement>(null);
  const tableGridRef = useRef<HTMLDivElement>(null);
  const linkRef = useRef<HTMLDivElement>(null);
  const templatesRef = useRef<HTMLDivElement>(null);
  const headerFooterRef = useRef<HTMLDivElement>(null);
  const pageSetupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'f' || e.code === 'KeyF')) {
        e.preventDefault();
        setFindOpen(true);
      } else if (e.key === 'Escape' && findOpen) {
        setFindOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [findOpen]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...store.workspace.wordDocs].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!q) return sorted;
    return sorted.filter(
      (d) => d.title.toLowerCase().includes(q) || d.plainText.toLowerCase().includes(q)
    );
  }, [store.workspace.wordDocs, search]);

  const stats = useMemo(() => countStats(activeDoc?.plainText ?? ''), [activeDoc?.plainText]);
  const headings = useMemo(
    () => extractDocumentHeadings(activeDoc?.contentHtml ?? ''),
    [activeDoc?.contentHtml]
  );

  const updatePageSettings = (patch: Partial<DoskaWordPageSettings>) => {
    if (!activeDoc) return;
    const nextSettings: DoskaWordPageSettings = { ...(activeDoc.pageSettings ?? {}), ...patch };
    const nextPageSize: 'a4' | 'wide' =
      nextSettings.format === 'wide'
        ? 'wide'
        : nextSettings.format === 'a4' || nextSettings.format === 'letter'
          ? 'a4'
          : activeDoc.pageSize;
    store.updateWordDoc(activeDoc.id, {
      pageSize: nextPageSize,
      pageSettings: nextSettings,
    });
  };

  const scrollToHeadingIndex = (idx: number) => {
    const el = editorRef.current;
    if (!el) return;
    const nodes = el.querySelectorAll('h1, h2, h3');
    const target = nodes[idx];
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const findMatchCount = useMemo(() => {
    const q = findQuery.trim();
    if (!q || !activeDoc?.plainText) return 0;
    const matches = activeDoc.plainText.match(new RegExp(escapeRegExp(q), 'gi'));
    return matches ? matches.length : 0;
  }, [findQuery, activeDoc?.plainText]);

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    const sel = window.getSelection();
    if (sel && savedRangeRef.current) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  };

  const syncFromDom = () => {
    if (!activeDoc || !editorRef.current) return;
    store.updateWordDoc(activeDoc.id, {
      contentHtml: editorRef.current.innerHTML,
      plainText: editorRef.current.innerText,
    });
  };

  const exec = (command: string, value?: string) => {
    if (!activeDoc) return;
    editorRef.current?.focus();
    restoreSelection();
    document.execCommand(command, false, value);
    syncFromDom();
  };

  const handleInsertLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDoc) return;
    const rawUrl = linkUrl.trim();
    if (!rawUrl || rawUrl === 'https://') return;
    const safeHref = /^https?:\/\//i.test(rawUrl) || rawUrl.startsWith('mailto:') ? rawUrl : `https://${rawUrl}`;
    const label = linkLabel.trim() || safeHref;
    const escapedHref = safeHref.replace(/"/g, '&quot;');
    const escapedLabel = label.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    exec(
      'insertHTML',
      `<a href="${escapedHref}" target="_blank" rel="noopener noreferrer">${escapedLabel}</a>&nbsp;`
    );
    setLinkOpen(false);
    setLinkUrl('https://');
    setLinkLabel('');
  };

  const handleInsertImage = async (file: File) => {
    if (!activeDoc) return;
    try {
      const dataUrl = await compressWordImage(file);
      exec('insertHTML', `<img src="${dataUrl}" alt="${file.name.replace(/"/g, '')}" /><p><br></p>`);
      onNotice?.('Изображение добавлено в документ');
    } catch {
      onNotice?.('Не удалось обработать изображение');
    }
  };

  const handleApplyTemplate = (tpl: (typeof WORD_TEMPLATES)[number]) => {
    if (!activeDoc) return;
    setTemplatesOpen(false);
    const hasContent = activeDoc.plainText.trim().length > 0;
    const nextHtml = hasContent ? `${activeDoc.contentHtml}${tpl.html}` : tpl.html;
    const nextText = hasContent ? `${activeDoc.plainText}\n\n${tpl.text}` : tpl.text;
    store.updateWordDoc(activeDoc.id, {
      contentHtml: nextHtml,
      plainText: nextText,
    });
    onNotice?.(`Шаблон «${tpl.label}» добавлен`);
  };

  const handleReplaceAll = () => {
    if (!activeDoc || !findQuery.trim()) return;
    const res = replaceTextInHtmlNodes(activeDoc.contentHtml, findQuery.trim(), replaceQuery);
    if (res.count === 0) {
      onNotice?.('Совпадений не найдено');
      return;
    }
    const tmp = document.createElement('div');
    tmp.innerHTML = res.html;
    store.updateWordDoc(activeDoc.id, {
      contentHtml: res.html,
      plainText: tmp.innerText || activeDoc.plainText,
    });
    onNotice?.(`Заменено совпадений: ${res.count}`);
  };

  const handleCopyPlainText = async () => {
    if (!activeDoc) return;
    try {
      await navigator.clipboard.writeText(`${activeDoc.title}\n\n${activeDoc.plainText}`.trim());
      onNotice?.('Текст документа скопирован');
    } catch {
      onNotice?.('Буфер обмена недоступен');
    }
  };

  const handleExportDocx = async () => {
    if (!activeDoc || exporting) return;
    setExporting(true);
    try {
      const saved = await exportWordDocToDocx(activeDoc);
      onNotice?.(saved ? `Документ «${activeDoc.title}» сохранён в .docx` : 'Экспорт отменён');
    } catch {
      onNotice?.('Не удалось сформировать файл .docx');
    } finally {
      setExporting(false);
    }
  };

  const handleExportHtml = async () => {
    if (!activeDoc) return;
    const saved = await exportWordDocToHtml(activeDoc);
    onNotice?.(saved ? `Документ «${activeDoc.title}» сохранён в .html` : 'Экспорт отменён');
  };

  const commitRename = () => {
    if (editingDocId && renameDraft.trim()) {
      store.updateWordDoc(editingDocId, { title: renameDraft.trim() });
    }
    setEditingDocId(null);
  };

  const toolBtn =
    'inline-flex h-7 w-7 items-center justify-center rounded text-[#323130] transition-colors hover:bg-[#EDEBE9] active:bg-[#E1DFDD] shrink-0';

  const ribbonPillBtn =
    'inline-flex h-7 items-center gap-1 rounded px-2 text-xs font-medium text-[#323130] transition-colors hover:bg-[#EDEBE9] whitespace-nowrap shrink-0';

  return (
    <div className="flex h-full min-h-0 overflow-hidden bg-[#EAE9E7]">
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleInsertImage(file);
          e.target.value = '';
        }}
      />

      {activeDoc && (
        <DoskaRibbonPortal>
          <div className="flex flex-nowrap items-center gap-0.5">
            <button
              type="button"
              className={`${toolBtn} disabled:opacity-40 disabled:hover:bg-transparent`}
              disabled={!store.canUndo}
              title={`Отменить (Ctrl+Z)${store.undoCount > 0 ? ` · ${store.undoCount}` : ''}`}
              onClick={store.undo}
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className={`${toolBtn} disabled:opacity-40 disabled:hover:bg-transparent`}
              disabled={!store.canRedo}
              title={`Повторить (Ctrl+Y)${store.redoCount > 0 ? ` · ${store.redoCount}` : ''}`}
              onClick={store.redo}
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>

            <span className="mx-1 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />

            {/* Font Size */}
            <select
              aria-label="Размер шрифта"
              defaultValue="3"
              onMouseDown={saveSelection}
              onChange={(e) => exec('fontSize', e.target.value)}
              className="h-7 rounded border border-[#D2D0CE] bg-white px-1.5 text-xs font-medium text-[#323130] focus:border-[var(--theme-accent)] focus:outline-none shrink-0"
              title="Размер шрифта выделенного текста"
            >
              {FONT_SIZES.map((sz) => (
                <option key={sz.execVal} value={sz.execVal}>
                  {sz.label} пт
                </option>
              ))}
            </select>

            <button type="button" className={toolBtn} title="Жирный (Ctrl+B)" onClick={() => exec('bold')}>
              <Bold className="h-3.5 w-3.5" />
            </button>
            <button type="button" className={toolBtn} title="Курсив (Ctrl+I)" onClick={() => exec('italic')}>
              <Italic className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className={toolBtn}
              title="Подчёркнутый (Ctrl+U)"
              onClick={() => exec('underline')}
            >
              <Underline className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className={toolBtn}
              title="Зачёркнутый"
              onClick={() => exec('strikeThrough')}
            >
              <Strikethrough className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className={toolBtn}
              title="Нижний индекс"
              onClick={() => exec('subscript')}
            >
              <Subscript className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className={toolBtn}
              title="Верхний индекс"
              onClick={() => exec('superscript')}
            >
              <Superscript className="h-3.5 w-3.5" />
            </button>

            {/* Text Color */}
            <div className="relative" ref={textColorRef}>
              <button
                type="button"
                onMouseDown={saveSelection}
                onClick={() => setTextColorOpen((v) => !v)}
                className={toolBtn}
                title="Цвет текста"
              >
                <Palette className="h-3.5 w-3.5" />
              </button>
              <DoskaRibbonPopover
                open={textColorOpen}
                anchorRef={textColorRef}
                onClose={() => setTextColorOpen(false)}
                className="w-36 p-1"
              >
                {TEXT_COLOR_PRESETS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      exec('foreColor', c.value);
                      setTextColorOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-xs text-[#323130] hover:bg-[#F3F2F1]"
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-xs border border-[#D2D0CE]"
                      style={{ backgroundColor: c.value }}
                    />
                    <span>{c.label}</span>
                  </button>
                ))}
              </DoskaRibbonPopover>
            </div>

            {/* Text Highlight */}
            <div className="relative" ref={highlightRef}>
              <button
                type="button"
                onMouseDown={saveSelection}
                onClick={() => setHighlightOpen((v) => !v)}
                className={toolBtn}
                title="Маркер выделения"
              >
                <Highlighter className="h-3.5 w-3.5" />
              </button>
              <DoskaRibbonPopover
                open={highlightOpen}
                anchorRef={highlightRef}
                onClose={() => setHighlightOpen(false)}
                className="w-40 p-1"
              >
                {HIGHLIGHT_PRESETS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      exec('hiliteColor', c.value);
                      setHighlightOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-xs text-[#323130] hover:bg-[#F3F2F1]"
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-xs border border-[#D2D0CE]"
                      style={{ backgroundColor: c.value === 'transparent' ? '#FFFFFF' : c.value }}
                    />
                    <span>{c.label}</span>
                  </button>
                ))}
              </DoskaRibbonPopover>
            </div>

            <button
              type="button"
              className={toolBtn}
              title="Очистить форматирование"
              onClick={() => exec('removeFormat')}
            >
              <Eraser className="h-3.5 w-3.5" />
            </button>

            <span className="mx-1 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />

            {/* Headings & Blocks */}
            <button
              type="button"
              className={toolBtn}
              title="Заголовок 1"
              onClick={() => exec('formatBlock', 'H1')}
            >
              <Heading1 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className={toolBtn}
              title="Заголовок 2"
              onClick={() => exec('formatBlock', 'H2')}
            >
              <Heading2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className={toolBtn}
              title="Заголовок 3"
              onClick={() => exec('formatBlock', 'H3')}
            >
              <Heading3 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className={toolBtn}
              title="Обычный абзац"
              onClick={() => exec('formatBlock', 'P')}
            >
              <FileText className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className={toolBtn}
              title="Цитата / Врезка"
              onClick={() => exec('formatBlock', 'BLOCKQUOTE')}
            >
              <Quote className="h-3.5 w-3.5" />
            </button>

            <span className="mx-1 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />

            {/* Lists & Indent */}
            <button
              type="button"
              className={toolBtn}
              title="Маркированный список"
              onClick={() => exec('insertUnorderedList')}
            >
              <List className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className={toolBtn}
              title="Нумерованный список"
              onClick={() => exec('insertOrderedList')}
            >
              <ListOrdered className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className={toolBtn}
              title="Уменьшить отступ"
              onClick={() => exec('outdent')}
            >
              <Outdent className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className={toolBtn}
              title="Увеличить отступ"
              onClick={() => exec('indent')}
            >
              <Indent className="h-3.5 w-3.5" />
            </button>

            <span className="mx-1 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />

            {/* Alignment */}
            <button
              type="button"
              className={toolBtn}
              title="По левому краю"
              onClick={() => exec('justifyLeft')}
            >
              <AlignLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className={toolBtn}
              title="По центру"
              onClick={() => exec('justifyCenter')}
            >
              <AlignCenter className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className={toolBtn}
              title="По правому краю"
              onClick={() => exec('justifyRight')}
            >
              <AlignRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className={toolBtn}
              title="По ширине"
              onClick={() => exec('justifyFull')}
            >
              <AlignJustify className="h-3.5 w-3.5" />
            </button>

            <span className="mx-1 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />

            {/* Insertions: Table Grid Picker, Link, Image, Divider, Templates */}
            <div className="relative" ref={tableGridRef}>
              <button
                type="button"
                onMouseDown={saveSelection}
                onClick={() => setTableGridOpen((v) => !v)}
                className={toolBtn}
                title="Вставить таблицу (выбор размера)"
              >
                <Table className="h-3.5 w-3.5" />
              </button>
              <DoskaRibbonPopover
                open={tableGridOpen}
                anchorRef={tableGridRef}
                onClose={() => setTableGridOpen(false)}
                className="p-2.5"
              >
                <div className="mb-1.5 text-[11px] font-medium text-[#323130] tabular-nums">
                  Таблица {tableHover.rows} × {tableHover.cols}
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {Array.from({ length: 6 }, (_, r) =>
                    Array.from({ length: 6 }, (_, c) => {
                      const active = r + 1 <= tableHover.rows && c + 1 <= tableHover.cols;
                      return (
                        <button
                          key={`${r}-${c}`}
                          type="button"
                          onMouseEnter={() => setTableHover({ rows: r + 1, cols: c + 1 })}
                          onClick={() => {
                            exec('insertHTML', buildTableHtml(r + 1, c + 1));
                            setTableGridOpen(false);
                          }}
                          aria-label={`Таблица ${r + 1} на ${c + 1}`}
                          className={`h-4 w-4 rounded-xs border transition-colors ${
                            active
                              ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)]'
                              : 'border-[#D2D0CE] bg-[#FAF9F8]'
                          }`}
                        />
                      );
                    })
                  )}
                </div>
              </DoskaRibbonPopover>
            </div>

            <div className="relative" ref={linkRef}>
              <button
                type="button"
                onMouseDown={saveSelection}
                onClick={() => {
                  const selText = window.getSelection()?.toString() || '';
                  if (selText) setLinkLabel(selText);
                  setLinkOpen((v) => !v);
                }}
                className={toolBtn}
                title="Вставить ссылку"
              >
                <Link2 className="h-3.5 w-3.5" />
              </button>
              <DoskaRibbonPopover
                open={linkOpen}
                anchorRef={linkRef}
                onClose={() => setLinkOpen(false)}
                className="w-64 p-2.5"
              >
                <form onSubmit={handleInsertLink} className="space-y-2">
                  <div className="text-[11px] font-semibold text-[#181917]">Вставка ссылки</div>
                  <input
                    data-native-undo="true"
                    value={linkLabel}
                    onChange={(e) => setLinkLabel(e.target.value)}
                    placeholder="Текст ссылки (необязательно)"
                    className="h-7 w-full rounded border border-[#D2D0CE] bg-white px-2 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                  />
                  <input
                    data-native-undo="true"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="h-7 w-full rounded border border-[#D2D0CE] bg-white px-2 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                  />
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setLinkOpen(false)}
                      className="rounded border border-[#D2D0CE] px-2 py-1 text-[11px] text-[#4B4D48] hover:bg-[#F3F2F1]"
                    >
                      Отмена
                    </button>
                    <button
                      type="submit"
                      className="rounded bg-[var(--theme-accent)] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[var(--theme-accent-hover)]"
                    >
                      Вставить
                    </button>
                  </div>
                </form>
              </DoskaRibbonPopover>
            </div>

            <button
              type="button"
              onMouseDown={saveSelection}
              onClick={() => imageInputRef.current?.click()}
              className={toolBtn}
              title="Вставить изображение"
            >
              <ImagePlus className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() =>
                exec(
                  'insertHTML',
                  '<ul><li>☐ Задача 1</li><li>☐ Задача 2</li></ul><p><br></p>'
                )
              }
              className={toolBtn}
              title="Вставить чек-лист"
            >
              <ListTodo className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => exec('insertHorizontalRule')}
              className={toolBtn}
              title="Горизонтальный разделитель"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>

            <div className="relative" ref={templatesRef}>
              <button
                type="button"
                onClick={() => setTemplatesOpen((v) => !v)}
                className={ribbonPillBtn}
                title="Вставить готовый шаблон"
              >
                <span>Шаблон</span>
                <ChevronDown className="h-3 w-3 opacity-70" />
              </button>
              <DoskaRibbonPopover
                open={templatesOpen}
                anchorRef={templatesRef}
                onClose={() => setTemplatesOpen(false)}
                className="w-48 py-1"
              >
                {WORD_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleApplyTemplate(tpl)}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-[#252423] hover:bg-[#F3F2F1]"
                  >
                    <FileText className="h-3.5 w-3.5 text-[#605E5C] shrink-0" />
                    <span className="truncate">{tpl.label}</span>
                  </button>
                ))}
              </DoskaRibbonPopover>
            </div>

            <span className="mx-1 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />

            {/* Колонтитулы и Настройки листа */}
            <div className="relative" ref={headerFooterRef}>
              <button
                type="button"
                onClick={() => setHeaderFooterOpen((v) => !v)}
                title="Настроить верхний и нижний колонтитулы и нумерацию страниц"
                className={`${ribbonPillBtn} ${
                  activeDoc.pageSettings?.headerLeft ||
                  activeDoc.pageSettings?.headerRight ||
                  activeDoc.pageSettings?.footerLeft ||
                  activeDoc.pageSettings?.footerRight ||
                  activeDoc.pageSettings?.showPageNumbers
                    ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                    : ''
                }`}
              >
                <PanelTop className="h-3.5 w-3.5" />
                <span>Колонтитулы</span>
              </button>
              <DoskaRibbonPopover
                open={headerFooterOpen}
                anchorRef={headerFooterRef}
                onClose={() => setHeaderFooterOpen(false)}
                className="w-80 p-3 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-[#EDEBE9] pb-1.5">
                  <span className="text-xs font-semibold text-[#181917]">Колонтитулы документа</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        updatePageSettings({
                          headerLeft: activeDoc.pageSettings?.headerLeft || '{название}',
                        })
                      }
                      className="rounded border border-[#D2D0CE] px-1.5 py-0.5 text-[10px] text-[#4B4D48] hover:bg-[#F3F2F1]"
                      title="Вставить название в верхний колонтитул"
                    >
                      + Название
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updatePageSettings({
                          headerRight: activeDoc.pageSettings?.headerRight || '{дата}',
                        })
                      }
                      className="rounded border border-[#D2D0CE] px-1.5 py-0.5 text-[10px] text-[#4B4D48] hover:bg-[#F3F2F1]"
                      title="Вставить текущую дату"
                    >
                      + Дата
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-[#605E5C]">Верхний колонтитул</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      data-native-undo="true"
                      value={activeDoc.pageSettings?.headerLeft ?? ''}
                      onChange={(e) => updatePageSettings({ headerLeft: e.target.value })}
                      placeholder="Слева ({название})"
                      className="h-7 rounded border border-[#D2D0CE] bg-white px-2 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                    />
                    <input
                      data-native-undo="true"
                      value={activeDoc.pageSettings?.headerRight ?? ''}
                      onChange={(e) => updatePageSettings({ headerRight: e.target.value })}
                      placeholder="Справа ({дата})"
                      className="h-7 rounded border border-[#D2D0CE] bg-white px-2 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-[#605E5C]">Нижний колонтитул</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      data-native-undo="true"
                      value={activeDoc.pageSettings?.footerLeft ?? ''}
                      onChange={(e) => updatePageSettings({ footerLeft: e.target.value })}
                      placeholder="Слева (подпись / отдел)"
                      className="h-7 rounded border border-[#D2D0CE] bg-white px-2 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                    />
                    <input
                      data-native-undo="true"
                      value={activeDoc.pageSettings?.footerRight ?? ''}
                      onChange={(e) => updatePageSettings({ footerRight: e.target.value })}
                      placeholder="Справа (версия)"
                      className="h-7 rounded border border-[#D2D0CE] bg-white px-2 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 border-t border-[#EDEBE9] pt-2 text-xs text-[#323130]">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span>Нумерация страниц</span>
                    <input
                      type="checkbox"
                      checked={Boolean(activeDoc.pageSettings?.showPageNumbers)}
                      onChange={(e) => updatePageSettings({ showPageNumbers: e.target.checked })}
                      className="accent-[var(--theme-accent)]"
                    />
                  </label>
                  <label className="flex items-center justify-between cursor-pointer">
                    <span>Линия под колонтитулом</span>
                    <input
                      type="checkbox"
                      checked={activeDoc.pageSettings?.showHeaderDivider !== false}
                      onChange={(e) => updatePageSettings({ showHeaderDivider: e.target.checked })}
                      className="accent-[var(--theme-accent)]"
                    />
                  </label>
                  <label className="flex items-center justify-between cursor-pointer">
                    <span>Особый первый лист (.docx)</span>
                    <input
                      type="checkbox"
                      checked={Boolean(activeDoc.pageSettings?.differentFirstPage)}
                      onChange={(e) => updatePageSettings({ differentFirstPage: e.target.checked })}
                      className="accent-[var(--theme-accent)]"
                    />
                  </label>
                </div>

                <div className="flex justify-between pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      updatePageSettings({
                        headerLeft: '',
                        headerRight: '',
                        footerLeft: '',
                        footerRight: '',
                        showPageNumbers: false,
                        differentFirstPage: false,
                      })
                    }
                    className="text-[11px] text-[#B91C1C] hover:underline"
                  >
                    Очистить
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeaderFooterOpen(false)}
                    className="rounded bg-[var(--theme-accent)] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[var(--theme-accent-hover)]"
                  >
                    Готово
                  </button>
                </div>
              </DoskaRibbonPopover>
            </div>

            <div className="relative" ref={pageSetupRef}>
              <button
                type="button"
                onClick={() => setPageSetupOpen((v) => !v)}
                title="Параметры страницы: формат, ориентация, поля, шрифт"
                className={ribbonPillBtn}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#605E5C]" />
                <span>
                  Лист ·{' '}
                  {(activeDoc.pageSettings?.format ?? activeDoc.pageSize) === 'wide'
                    ? 'Широкий'
                    : (activeDoc.pageSettings?.format ?? activeDoc.pageSize) === 'letter'
                      ? 'Letter'
                      : 'A4'}
                </span>
              </button>
              <DoskaRibbonPopover
                open={pageSetupOpen}
                anchorRef={pageSetupRef}
                onClose={() => setPageSetupOpen(false)}
                className="w-72 p-3 space-y-3"
              >
                <div className="text-xs font-semibold text-[#181917] border-b border-[#EDEBE9] pb-1.5">
                  Настройки листа
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] font-medium text-[#605E5C]">Формат бумаги</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        ['a4', 'A4'],
                        ['letter', 'Letter'],
                        ['wide', 'Широкий'],
                      ] as Array<[DoskaPageFormat, string]>
                    ).map(([id, label]) => {
                      const active = (activeDoc.pageSettings?.format ?? activeDoc.pageSize) === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => updatePageSettings({ format: id })}
                          className={`rounded border px-2 py-1 text-xs font-medium ${
                            active
                              ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                              : 'border-[#D2D0CE] bg-white text-[#323130] hover:bg-[#F3F2F1]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] font-medium text-[#605E5C]">Ориентация</div>
                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        ['portrait', 'Книжная'],
                        ['landscape', 'Альбомная'],
                      ] as Array<[DoskaPageOrientation, string]>
                    ).map(([id, label]) => {
                      const active = (activeDoc.pageSettings?.orientation ?? 'portrait') === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => updatePageSettings({ orientation: id })}
                          className={`rounded border px-2 py-1 text-xs font-medium ${
                            active
                              ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                              : 'border-[#D2D0CE] bg-white text-[#323130] hover:bg-[#F3F2F1]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] font-medium text-[#605E5C]">Поля страницы</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        ['narrow', 'Узкие'],
                        ['normal', 'Обычные'],
                        ['wide', 'Широкие'],
                      ] as Array<[DoskaPageMargins, string]>
                    ).map(([id, label]) => {
                      const active = (activeDoc.pageSettings?.margins ?? 'normal') === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => updatePageSettings({ margins: id })}
                          className={`rounded border px-2 py-1 text-xs font-medium ${
                            active
                              ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                              : 'border-[#D2D0CE] bg-white text-[#323130] hover:bg-[#F3F2F1]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] font-medium text-[#605E5C]">Шрифт документа</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        ['sans', 'Гротеск'],
                        ['serif', 'Антиква'],
                        ['mono', 'Моно'],
                      ] as Array<[DoskaFontFamily, string]>
                    ).map(([id, label]) => {
                      const active = (activeDoc.pageSettings?.fontFamily ?? 'sans') === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => updatePageSettings({ fontFamily: id })}
                          className={`rounded border px-2 py-1 text-xs font-medium ${
                            active
                              ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                              : 'border-[#D2D0CE] bg-white text-[#323130] hover:bg-[#F3F2F1]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] font-medium text-[#605E5C]">Межстрочный интервал</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        ['compact', '1.4'],
                        ['normal', '1.7'],
                        ['relaxed', '2.0'],
                      ] as Array<[DoskaLineHeight, string]>
                    ).map(([id, label]) => {
                      const active = (activeDoc.pageSettings?.lineHeight ?? 'normal') === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => updatePageSettings({ lineHeight: id })}
                          className={`rounded border px-2 py-1 text-xs font-medium tabular-nums ${
                            active
                              ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                              : 'border-[#D2D0CE] bg-white text-[#323130] hover:bg-[#F3F2F1]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </DoskaRibbonPopover>
            </div>

            <button
              type="button"
              onClick={() => setOutlineOpen((v) => !v)}
              title="Оглавление документа по заголовкам"
              className={`${ribbonPillBtn} ${
                outlineOpen ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold' : ''
              }`}
            >
              <ListTree className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Структура</span>
            </button>

            <span className="mx-1 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />

            {/* Find/Replace, Zoom, Copy, Export */}
            <button
              type="button"
              onClick={() => setFindOpen((v) => !v)}
              title="Поиск и замена в документе (Ctrl+F)"
              className={`${ribbonPillBtn} ${
                findOpen ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold' : ''
              }`}
            >
              <Replace className="h-3.5 w-3.5" />
              <span>Найти</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const order: Array<90 | 100 | 115 | 130> = [90, 100, 115, 130];
                const idx = order.indexOf(zoomPct);
                setZoomPct(order[(idx + 1) % order.length]);
              }}
              title="Масштаб листа"
              className={`${ribbonPillBtn} tabular-nums`}
            >
              <span>{zoomPct}%</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyPlainText()}
              title="Копировать текст документа"
              className={toolBtn}
            >
              <Copy className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => void handleExportDocx()}
              disabled={exporting}
              title="Экспорт в Microsoft Word (.docx)"
              className="inline-flex h-7 items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2.5 text-xs font-medium text-[#181917] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
              <span>{exporting ? 'Экспорт…' : 'Word (.docx)'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleExportHtml()}
              title="Экспорт в HTML"
              className={ribbonPillBtn}
            >
              <span>HTML</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              title="Печать документа"
              className={ribbonPillBtn}
            >
              <Printer className="h-3.5 w-3.5 text-[#605E5C]" />
              <span className="hidden xl:inline">Печать</span>
            </button>
          </div>
        </DoskaRibbonPortal>
      )}

      {/* Left Docs Rail */}
      {showDocsPane && (
        <aside className="print:hidden flex w-[250px] shrink-0 flex-col border-r border-[#D2D0CE] bg-[#FAF9F8]">
          <div className="shrink-0 space-y-2 border-b border-[#E1DFDD] p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#181917]">Документы Word</span>
              <button
                type="button"
                onClick={() => store.addWordDoc()}
                className="inline-flex items-center gap-1 rounded bg-[var(--theme-accent)] px-2 py-1 text-[11px] font-medium text-white hover:bg-[var(--theme-accent-hover)] whitespace-nowrap shrink-0"
              >
                <FilePlus2 className="h-3 w-3" />
                <span>Новый</span>
              </button>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787A74]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Поиск документов..."
                className="h-8 w-full rounded border border-[#D2D0CE] bg-white pl-7 pr-2 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-1.5">
            {filteredDocs.map((doc) => {
              const active = doc.id === activeDoc?.id;
              const isEditing = editingDocId === doc.id;
              const isConfirmDelete = confirmDeleteId === doc.id;
              return (
                <div
                  key={doc.id}
                  onClick={() => {
                    store.selectWordDoc(doc.id);
                    setConfirmDeleteId(null);
                  }}
                  onDoubleClick={() => {
                    setEditingDocId(doc.id);
                    setRenameDraft(doc.title);
                  }}
                  className={`group flex items-start justify-between gap-2 rounded-md border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--theme-accent)] bg-white shadow-xs'
                      : 'border-transparent hover:border-[#E1DFDD] hover:bg-white/80'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <input
                        autoFocus
                        data-native-undo="true"
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        onBlur={commitRename}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename();
                          if (e.key === 'Escape') setEditingDocId(null);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full rounded border border-[var(--theme-accent)] bg-white px-1.5 py-0.5 text-xs font-medium text-[#181917] focus:outline-none"
                      />
                    ) : (
                      <div className="flex items-center gap-1.5 min-w-0">
                        <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--theme-accent)]" />
                        <span className="truncate text-xs font-semibold text-[#181917]">
                          {doc.title || 'Без названия'}
                        </span>
                      </div>
                    )}
                    <div className="mt-1 flex items-center gap-1.5 text-[10.5px] text-[#787A74] tabular-nums">
                      <span>{formatShortDate(doc.updatedAt)}</span>
                      <span>·</span>
                      <span>{countStats(doc.plainText).words} сл.</span>
                    </div>
                  </div>

                  {store.workspace.wordDocs.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isConfirmDelete) {
                          store.deleteWordDoc(doc.id);
                          setConfirmDeleteId(null);
                        } else {
                          setConfirmDeleteId(doc.id);
                        }
                      }}
                      onBlur={() => setConfirmDeleteId(null)}
                      title={isConfirmDelete ? 'Подтвердить удаление' : 'Удалить документ'}
                      className={`shrink-0 rounded p-1 text-[10px] transition-colors ${
                        isConfirmDelete
                          ? 'bg-[#B91C1C] text-white'
                          : 'text-[#9A9C96] opacity-0 group-hover:opacity-100 hover:bg-[#FEE2E2] hover:text-[#B91C1C]'
                      }`}
                    >
                      {isConfirmDelete ? <Check className="h-3 w-3" /> : <Trash2 className="h-3 w-3" />}
                    </button>
                  )}
                </div>
              );
            })}

            {filteredDocs.length === 0 && (
              <div className="px-3 py-8 text-center text-xs text-[#787A74]">Документы не найдены</div>
            )}
          </div>
        </aside>
      )}

      {/* Paper Canvas + Inline Find & Replace Bar */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {findOpen && activeDoc && (
          <div className="print:hidden flex flex-wrap items-center gap-2 border-b border-[#D2D0CE] bg-[#FAF9F8] px-4 py-2 text-xs">
            <div className="flex items-center gap-1.5">
              <Search className="h-3.5 w-3.5 text-[#605E5C]" />
              <input
                autoFocus
                data-native-undo="true"
                value={findQuery}
                onChange={(e) => setFindQuery(e.target.value)}
                placeholder="Найти в тексте..."
                className="h-7 w-44 rounded border border-[#D2D0CE] bg-white px-2 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <Replace className="h-3.5 w-3.5 text-[#605E5C]" />
              <input
                data-native-undo="true"
                value={replaceQuery}
                onChange={(e) => setReplaceQuery(e.target.value)}
                placeholder="Заменить на..."
                className="h-7 w-44 rounded border border-[#D2D0CE] bg-white px-2 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
              />
            </div>
            <span className="font-mono text-[11px] text-[#605E5C] tabular-nums">
              Найдено: {findMatchCount}
            </span>
            <button
              type="button"
              disabled={!findQuery.trim() || findMatchCount === 0}
              onClick={handleReplaceAll}
              className="rounded bg-[var(--theme-accent)] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[var(--theme-accent-hover)] disabled:opacity-40 whitespace-nowrap"
            >
              Заменить всё
            </button>
            <button
              type="button"
              onClick={() => setFindOpen(false)}
              className="ml-auto rounded p-1 text-[#605E5C] hover:bg-[#EDEBE9] hover:text-[#181917]"
              aria-label="Закрыть поиск"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="flex min-w-0 flex-1 overflow-hidden">
          <div className="min-w-0 flex-1 overflow-y-auto px-4 py-6 sm:px-8 print:p-0">
            {activeDoc ? (
              (() => {
                const ps = activeDoc.pageSettings;
                const format = ps?.format ?? activeDoc.pageSize;
                const isLandscape = ps?.orientation === 'landscape';
                const maxWClass =
                  isLandscape || format === 'wide'
                    ? 'max-w-[1060px]'
                    : format === 'letter'
                      ? 'max-w-[816px]'
                      : 'max-w-[794px]';
                const marginPadClass =
                  ps?.margins === 'narrow'
                    ? 'px-6 py-6 sm:px-8 sm:py-7'
                    : ps?.margins === 'wide'
                      ? 'px-10 py-10 sm:px-20 sm:py-16'
                      : 'px-8 py-9 sm:px-14 sm:py-12';

                const headerLeft = resolveHeaderFooterToken(ps?.headerLeft, activeDoc.title);
                const headerRight = resolveHeaderFooterToken(ps?.headerRight, activeDoc.title);
                const footerLeft = resolveHeaderFooterToken(ps?.footerLeft, activeDoc.title);
                const footerRight = resolveHeaderFooterToken(ps?.footerRight, activeDoc.title);
                const hasHeader = Boolean(headerLeft || headerRight);
                const hasFooter = Boolean(footerLeft || footerRight || ps?.showPageNumbers);
                const showDivider = ps?.showHeaderDivider !== false;

                return (
                  <div
                    style={
                      zoomPct !== 100
                        ? { transform: `scale(${zoomPct / 100})`, transformOrigin: 'top center' }
                        : undefined
                    }
                    className={`mx-auto flex flex-col rounded-sm border border-[#D2D0CE] bg-white shadow-sm print:border-none print:shadow-none ${maxWClass} ${marginPadClass} transition-transform`}
                  >
                    {/* Верхний колонтитул */}
                    <button
                      type="button"
                      onClick={() => setHeaderFooterOpen(true)}
                      title="Редактировать колонтитулы"
                      className={`group mb-4 flex w-full items-center justify-between gap-4 text-left text-[11.5px] transition-colors ${
                        hasHeader
                          ? `pb-2 text-[#605E5C] ${showDivider ? 'border-b border-[#E1DFDD]' : ''}`
                          : 'print:hidden pb-1 text-transparent hover:border-b hover:border-dashed hover:border-[#D2D0CE] hover:text-[#9A9C96]'
                      }`}
                    >
                      <span className="truncate">
                        {hasHeader ? headerLeft : 'Добавить верхний колонтитул'}
                      </span>
                      <span className="shrink-0 truncate">
                        {hasHeader ? headerRight : ''}
                      </span>
                    </button>

                    <div className="mb-5 border-b border-[#EDEBE9] pb-3">
                      <input
                        value={activeDoc.title}
                        onChange={(e) => store.updateWordDoc(activeDoc.id, { title: e.target.value })}
                        placeholder="Название документа..."
                        className="w-full bg-transparent text-2xl font-bold tracking-tight text-[#181917] placeholder:text-[#9A9C96] focus:outline-none"
                      />
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[11px] text-[#787A74] tabular-nums">
                        <span>
                          {format === 'wide' ? 'Широкий лист' : format === 'letter' ? 'Letter' : 'A4'}
                          {isLandscape ? ' · Альбомная' : ''}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Слов: {stats.words}</span>
                        <span aria-hidden="true">·</span>
                        <span>Символов: {stats.chars}</span>
                        <span aria-hidden="true">·</span>
                        <span>~{stats.readMin} мин чтения</span>
                        <span aria-hidden="true">·</span>
                        <span>Обновлено: {formatShortDate(activeDoc.updatedAt)}</span>
                      </div>
                    </div>

                    <WordSurface
                      key={activeDoc.id}
                      docId={activeDoc.id}
                      initialHtml={activeDoc.contentHtml}
                      editorRef={editorRef}
                      fontFamily={ps?.fontFamily ?? 'sans'}
                      lineHeight={ps?.lineHeight ?? 'normal'}
                      onChangeHtml={(contentHtml, plainText) =>
                        store.updateWordDoc(activeDoc.id, { contentHtml, plainText })
                      }
                    />

                    {/* Нижний колонтитул */}
                    <button
                      type="button"
                      onClick={() => setHeaderFooterOpen(true)}
                      title="Редактировать нижний колонтитул"
                      className={`group mt-8 flex w-full items-center justify-between gap-4 text-left text-[11.5px] transition-colors ${
                        hasFooter
                          ? `pt-2.5 text-[#605E5C] tabular-nums ${showDivider ? 'border-t border-[#E1DFDD]' : ''}`
                          : 'print:hidden pt-2 text-transparent hover:border-t hover:border-dashed hover:border-[#D2D0CE] hover:text-[#9A9C96]'
                      }`}
                    >
                      <span className="truncate">
                        {hasFooter ? footerLeft : 'Добавить нижний колонтитул'}
                      </span>
                      <span className="shrink-0 truncate">
                        {[
                          footerRight,
                          ps?.showPageNumbers ? 'Стр. 1' : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </button>
                  </div>
                );
              })()
            ) : (
              <div className="mx-auto mt-16 max-w-md rounded-xl border border-[#E1DFDD] bg-white p-8 text-center">
                <FileText className="mx-auto h-8 w-8 text-[var(--theme-accent)]" />
                <h2 className="mt-3 text-base font-semibold text-[#181917]">Нет открытого документа</h2>
                <p className="mt-1 text-xs text-[#605E5C]">Создайте первый текстовый документ Word.</p>
                <button
                  type="button"
                  onClick={() => store.addWordDoc()}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--theme-accent-hover)]"
                >
                  <FilePlus2 className="h-4 w-4" />
                  <span>Создать документ</span>
                </button>
              </div>
            )}
          </div>

          {/* Document Outline Sidebar */}
          {outlineOpen && activeDoc && (
            <aside className="print:hidden flex w-[224px] shrink-0 flex-col border-l border-[#D2D0CE] bg-[#FAF9F8]">
              <div className="flex items-center justify-between border-b border-[#E1DFDD] px-3 py-2">
                <span className="text-xs font-semibold text-[#181917]">Структура</span>
                <button
                  type="button"
                  onClick={() => setOutlineOpen(false)}
                  className="rounded p-0.5 text-[#605E5C] hover:bg-[#EDEBE9]"
                  aria-label="Закрыть структуру"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-2">
                {headings.length === 0 ? (
                  <div className="px-2 py-4 text-[11px] leading-relaxed text-[#787A74]">
                    Добавьте заголовки H1, H2 или H3, чтобы сформировать оглавление.
                  </div>
                ) : (
                  headings.map((h) => (
                    <button
                      key={`${h.idx}-${h.text}`}
                      type="button"
                      onClick={() => scrollToHeadingIndex(h.idx)}
                      className={`block w-full truncate rounded px-2 py-1 text-left text-xs text-[#323130] hover:bg-white hover:text-[var(--theme-accent)] ${
                        h.level === 1
                          ? 'font-semibold'
                          : h.level === 2
                            ? 'pl-4'
                            : 'pl-6 text-[11px] text-[#605E5C]'
                      }`}
                      title={h.text}
                    >
                      {h.text}
                    </button>
                  ))
                )}
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
