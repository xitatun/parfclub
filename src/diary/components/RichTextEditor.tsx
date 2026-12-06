import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Heading1,
  Heading2,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Table,
  Underline,
  Undo2,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import { DiaryRibbonPortal } from './DiaryRibbonPortal';

interface RichTextEditorProps {
  html: string;
  onChange: (html: string, text: string) => void;
  placeholder?: string;
  seamless?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
}

const TABLE_HTML = `<table style="border-collapse:collapse;width:100%;margin:10px 0;">
  <tbody>
    <tr>
      <th style="border:1px solid #D2D0CE;padding:6px 8px;background:#F3F2F1;text-align:left;">Колонка 1</th>
      <th style="border:1px solid #D2D0CE;padding:6px 8px;background:#F3F2F1;text-align:left;">Колонка 2</th>
      <th style="border:1px solid #D2D0CE;padding:6px 8px;background:#F3F2F1;text-align:left;">Колонка 3</th>
    </tr>
    <tr>
      <td style="border:1px solid #D2D0CE;padding:6px 8px;"><br></td>
      <td style="border:1px solid #D2D0CE;padding:6px 8px;"><br></td>
      <td style="border:1px solid #D2D0CE;padding:6px 8px;"><br></td>
    </tr>
    <tr>
      <td style="border:1px solid #D2D0CE;padding:6px 8px;"><br></td>
      <td style="border:1px solid #D2D0CE;padding:6px 8px;"><br></td>
      <td style="border:1px solid #D2D0CE;padding:6px 8px;"><br></td>
    </tr>
  </tbody>
</table><p><br></p>`;

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function compressImage(file: File, maxWidth = 900, quality = 0.8): Promise<string> {
  const dataUrl = await fileToDataUrl(file);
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

export function RichTextEditor({
  html,
  onChange,
  placeholder,
  seamless = false,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const lastEmittedRef = useRef(html);

  useEffect(() => {
    const el = editorRef.current;
    if (el && el.innerHTML !== html) {
      el.innerHTML = html;
      lastEmittedRef.current = html;
    }
    // Инициализация при монтировании/смене страницы (родитель задаёт key).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = editorRef.current;
    if (el && html !== lastEmittedRef.current && el.innerHTML !== html) {
      el.innerHTML = html;
      lastEmittedRef.current = html;
    }
  }, [html]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const nextHtml = el.innerHTML;
    lastEmittedRef.current = nextHtml;
    onChange(nextHtml, el.innerText);
  };

  const exec = (command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    emitChange();
  };

  const handleInsertImage = async (file: File) => {
    const dataUrl = await compressImage(file);
    exec(
      'insertHTML',
      `<img src="${dataUrl}" style="max-width:100%;border-radius:6px;display:block;margin:8px 0;" alt="" />`
    );
  };

  const toolBtn =
    'inline-flex h-7 w-7 items-center justify-center rounded text-[#323130] transition-colors hover:bg-[#EDEBE9] active:bg-[#E1DFDD] disabled:opacity-40 disabled:hover:bg-transparent';

  return (
    <div
      className={
        seamless ? 'bg-transparent' : 'rounded-lg border border-[#E1DFDD] bg-white'
      }
    >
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

      <DiaryRibbonPortal>
        <div className="flex items-center gap-0.5">
        <button
          type="button"
          className={toolBtn}
          title="Отменить (Ctrl+Z)"
          disabled={canUndo === false}
          onClick={() => (onUndo ? onUndo() : exec('undo'))}
        >
          <Undo2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          className={toolBtn}
          title="Повторить (Ctrl+Y)"
          disabled={canRedo === false}
          onClick={() => (onRedo ? onRedo() : exec('redo'))}
        >
          <Redo2 className="h-3.5 w-3.5" />
        </button>
        <span className="mx-0.5 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />
        <button type="button" className={toolBtn} title="Жирный" onClick={() => exec('bold')}>
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button type="button" className={toolBtn} title="Курсив" onClick={() => exec('italic')}>
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button type="button" className={toolBtn} title="Подчёркнутый" onClick={() => exec('underline')}>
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
        <span className="mx-0.5 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />
        <button type="button" className={toolBtn} title="Заголовок 1" onClick={() => exec('formatBlock', 'H1')}>
          <Heading1 className="h-3.5 w-3.5" />
        </button>
        <button type="button" className={toolBtn} title="Заголовок 2" onClick={() => exec('formatBlock', 'H2')}>
          <Heading2 className="h-3.5 w-3.5" />
        </button>
        <button type="button" className={toolBtn} title="Обычный текст" onClick={() => exec('formatBlock', 'P')}>
          <RemoveFormatting className="h-3.5 w-3.5" />
        </button>
        <span className="mx-0.5 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />
        <button type="button" className={toolBtn} title="Маркированный список" onClick={() => exec('insertUnorderedList')}>
          <List className="h-3.5 w-3.5" />
        </button>
        <button type="button" className={toolBtn} title="Нумерованный список" onClick={() => exec('insertOrderedList')}>
          <ListOrdered className="h-3.5 w-3.5" />
        </button>
        <span className="mx-0.5 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />
        <button type="button" className={toolBtn} title="По левому краю" onClick={() => exec('justifyLeft')}>
          <AlignLeft className="h-3.5 w-3.5" />
        </button>
        <button type="button" className={toolBtn} title="По центру" onClick={() => exec('justifyCenter')}>
          <AlignCenter className="h-3.5 w-3.5" />
        </button>
        <button type="button" className={toolBtn} title="По правому краю" onClick={() => exec('justifyRight')}>
          <AlignRight className="h-3.5 w-3.5" />
        </button>
        <span className="mx-0.5 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />
        <button type="button" className={toolBtn} title="Вставить таблицу" onClick={() => exec('insertHTML', TABLE_HTML)}>
          <Table className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          className={toolBtn}
          title="Вставить картинку"
          onClick={() => imageInputRef.current?.click()}
        >
          <ImagePlus className="h-3.5 w-3.5" />
        </button>
        </div>
      </DiaryRibbonPortal>

      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        spellCheck
        data-placeholder={placeholder || 'Пишите здесь...'}
        onInput={emitChange}
        onBlur={emitChange}
        className={`diary-rich-editor min-h-[260px] text-[14px] leading-[30px] text-[#252423] focus:outline-none empty:before:text-[#8B8D87] empty:before:content-[attr(data-placeholder)] [&_h1]:mb-2 [&_h1]:mt-3 [&_h1]:text-xl [&_h1]:font-semibold [&_h2]:mb-1.5 [&_h2]:mt-3 [&_h2]:text-lg [&_h2]:font-semibold [&_img]:max-w-full [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-1 [&_table]:my-2 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6 ${
          seamless ? 'px-0 py-1' : 'px-4 py-3'
        }`}
      />
    </div>
  );
}
