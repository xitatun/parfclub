import { useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { countProjectWords } from '../data/sampleProject';
import { Project } from '../types/scenario';
import { exportProjectToDocx, exportProjectToPdf } from '../utils/documentExporters';
import {
  exportGameEngineJSON,
  exportMarkdownManuscript,
  exportProjectBackupJSON,
  exportRenPyScript,
} from '../utils/exporters';

interface ExportModalProps {
  project: Project;
  onClose: () => void;
  onImportProject: (jsonText: string) => { ok: boolean; error?: string };
}

type ExportFormat = 'docx' | 'pdf' | 'markdown' | 'renpy' | 'engine_json' | 'backup_json';

const FORMAT_TABS: Array<{
  id: ExportFormat;
  label: string;
  ext: string;
  mime: string;
  binary?: boolean;
  hint: string;
}> = [
  {
    id: 'docx',
    label: 'Word (.docx)',
    ext: 'docx',
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    binary: true,
    hint: 'Полноценный документ Microsoft Word и ONLYOFFICE с заголовками, персонажами, диалогами, ветвлениями и встроенными картинками.',
  },
  {
    id: 'pdf',
    label: 'PDF (.pdf)',
    ext: 'pdf',
    mime: 'application/pdf',
    binary: true,
    hint: 'Готовый к печати и отправке команде документ формата A4 с нумерацией страниц, поддержкой кириллицы и иллюстрациями.',
  },
  {
    id: 'markdown',
    label: 'Markdown (.md)',
    ext: 'md',
    mime: 'text/markdown;charset=utf-8',
    hint: 'Читаемый текстовый сценарий с описаниями персонажей, сцен, реплик и ветвлений.',
  },
  {
    id: 'renpy',
    label: "Ren'Py (.rpy)",
    ext: 'rpy',
    mime: 'text/plain;charset=utf-8',
    hint: "Готовый черновик скрипта для визуальных новелл на движке Ren'Py с label, menu и переменными.",
  },
  {
    id: 'engine_json',
    label: 'Игровой JSON',
    ext: 'json',
    mime: 'application/json;charset=utf-8',
    hint: 'Структурированный граф диалогов, условий и эффектов для загрузки в Godot, Unity или Unreal.',
  },
  {
    id: 'backup_json',
    label: 'Резервная копия',
    ext: 'json',
    mime: 'application/json;charset=utf-8',
    hint: 'Полный файл проекта Сценариум (включая картинки) — сохраните на диск и откройте на другом устройстве.',
  },
];

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ExportModal({ project, onClose, onImportProject }: ExportModalProps) {
  const [format, setFormat] = useState<ExportFormat>('docx');
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeMeta = FORMAT_TABS.find((t) => t.id === format)!;

  const projectStats = useMemo(() => {
    let sceneImages = 0;
    let totalChoices = 0;
    for (const sc of project.scenes) {
      totalChoices += sc.choices.length;
      for (const b of sc.blocks) {
        if (b.type === 'image' && b.imageDataUrl) sceneImages += 1;
      }
    }
    const portraits = project.characters.filter((c) => Boolean(c.avatarDataUrl)).length;
    const refImages = (project.bible?.references ?? []).filter(
      (r) => r.kind === 'image' && Boolean(r.imageDataUrl)
    ).length;
    return {
      words: countProjectWords(project),
      scenes: project.scenes.length,
      characters: project.characters.length,
      variables: project.variables.length,
      choices: totalChoices,
      images: sceneImages + portraits + refImages,
      sceneImages,
      portraits,
    };
  }, [project]);

  const textContent = useMemo(() => {
    switch (format) {
      case 'markdown':
        return exportMarkdownManuscript(project);
      case 'renpy':
        return exportRenPyScript(project);
      case 'engine_json':
        return exportGameEngineJSON(project);
      case 'backup_json':
        return exportProjectBackupJSON(project);
      default:
        return '';
    }
  }, [format, project]);

  const handleCopy = async () => {
    if (activeMeta.binary || !textContent) return;
    try {
      await navigator.clipboard.writeText(textContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleDownload = async () => {
    const safeName =
      project.title
        .toLowerCase()
        .replace(/[^a-zа-яё0-9]+/gi, '_')
        .replace(/^_+|_+$/g, '') || 'scenario';

    setExportError(null);

    if (format === 'docx') {
      setExporting(true);
      try {
        const blob = await exportProjectToDocx(project);
        triggerBlobDownload(blob, `${safeName}.docx`);
      } catch (err) {
        setExportError(
          err instanceof Error
            ? `Ошибка создания Word-файла: ${err.message}`
            : 'Не удалось сформировать файл .docx.'
        );
      } finally {
        setExporting(false);
      }
      return;
    }

    if (format === 'pdf') {
      setExporting(true);
      try {
        const blob = await exportProjectToPdf(project);
        triggerBlobDownload(blob, `${safeName}.pdf`);
      } catch (err) {
        setExportError(
          err instanceof Error
            ? `Ошибка создания PDF: ${err.message}`
            : 'Не удалось сформировать файл .pdf.'
        );
      } finally {
        setExporting(false);
      }
      return;
    }

    const blob = new Blob([textContent], { type: activeMeta.mime });
    triggerBlobDownload(blob, `${safeName}.${activeMeta.ext}`);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = onImportProject(text);
      if (res.ok) {
        setImportStatus({ type: 'ok', text: 'Проект успешно импортирован и открыт.' });
      } else {
        setImportStatus({
          type: 'err',
          text: res.error ?? 'Ошибка импорта файла.',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Экспорт и резервное копирование сценария"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#181917]/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-xl bg-white border border-[#D2D0CE] shadow-xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E1DFDD] bg-[#FAF9F8] flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-[#181917]">
              Экспорт и перенос проекта
            </h2>
            <p className="text-xs text-[#605E5C] mt-0.5">{project.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно экспорта"
            className="p-1.5 rounded-md text-[#605E5C] hover:text-[#181917] hover:bg-[#EDEBE9] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Format Tabs */}
        <div className="px-6 pt-4 pb-3 border-b border-[#E1DFDD] bg-white space-y-3">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#F3F2F1] border border-[#E1DFDD]">
            {FORMAT_TABS.map((tab) => {
              const active = tab.id === format;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setFormat(tab.id);
                    setExportError(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-[var(--theme-accent-ink)] shadow-xs font-semibold'
                      : 'text-[#605E5C] hover:text-[#181917]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-[#605E5C]">{activeMeta.hint}</p>
        </div>

        {/* Preview Area */}
        <div className="flex-1 overflow-auto p-6 bg-[#EAE9E7]">
          {activeMeta.binary ? (
            <div className="max-w-xl mx-auto bg-white border border-[#E1DFDD] rounded-xl p-6 space-y-5">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-lg bg-[var(--theme-accent-soft)] text-[var(--theme-accent-ink)] flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-[#181917]">{project.title}</h3>
                  <p className="text-xs text-[#605E5C] mt-0.5">
                    {format === 'docx'
                      ? 'Документ Microsoft Word / ONLYOFFICE (.docx)'
                      : 'Печатный документ формата A4 (.pdf)'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="p-3 rounded-lg bg-[#FAF9F8] border border-[#E1DFDD]">
                  <div className="text-[11px] text-[#605E5C]">Сцен</div>
                  <div className="mt-0.5 text-lg font-semibold font-mono tabular-nums text-[#181917]">
                    {projectStats.scenes}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#FAF9F8] border border-[#E1DFDD]">
                  <div className="text-[11px] text-[#605E5C]">Персонажей</div>
                  <div className="mt-0.5 text-lg font-semibold font-mono tabular-nums text-[#181917]">
                    {projectStats.characters}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#FAF9F8] border border-[#E1DFDD]">
                  <div className="text-[11px] text-[#605E5C]">Картинок</div>
                  <div className="mt-0.5 text-lg font-semibold font-mono tabular-nums text-[#181917]">
                    {projectStats.images}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#FAF9F8] border border-[#E1DFDD]">
                  <div className="text-[11px] text-[#605E5C]">Слов</div>
                  <div className="mt-0.5 text-lg font-semibold font-mono tabular-nums text-[#181917]">
                    {projectStats.words}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[#E1DFDD] space-y-2 text-xs text-[#575955]">
                <div className="font-semibold text-[#181917]">
                  В документ войдут следующие разделы:
                </div>
                <ul className="space-y-1.5 list-disc pl-5 text-[#605E5C]">
                  <li>Титульная шапка и материалы раздела «О проекте» (концепция, мир, сюжет, заметки)</li>
                  <li>
                    База персонажей ({projectStats.characters}) с мотивацией, тайнами
                    {projectStats.portraits > 0
                      ? ` и загруженными портретами (${projectStats.portraits})`
                      : ''}
                  </li>
                  {projectStats.variables > 0 && (
                    <li>Переменные мира и их стартовые значения ({projectStats.variables})</li>
                  )}
                  <li>
                    Все сцены ({projectStats.scenes}), реплики, примечания, события и выборы игрока (
                    {projectStats.choices})
                  </li>
                  <li className="flex items-center gap-1.5 list-none -ml-5 pt-1 text-[#252423]">
                    <ImageIcon className="w-3.5 h-3.5 text-[var(--theme-accent-ink)] shrink-0" />
                    <span>
                      {projectStats.sceneImages > 0
                        ? `Встроенные иллюстрации в сценах (${projectStats.sceneImages}) с подписями`
                        : 'Импортированные иллюстрации сцен автоматически встраиваются при добавлении'}
                    </span>
                  </li>
                </ul>
              </div>

              {exportError && (
                <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                  {exportError}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white border border-[#E1DFDD] rounded-xl p-4">
              <pre className="text-xs font-mono leading-relaxed text-[#252423] whitespace-pre-wrap break-words">
                {textContent}
              </pre>
            </div>
          )}
        </div>

        {/* Footer Actions + Import */}
        <div className="px-6 py-4 border-t border-[#E1DFDD] flex flex-wrap items-center justify-between gap-4 bg-[#FAF9F8]">
          <div className="flex items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#252423] bg-white border border-[#D2D0CE] hover:bg-[#F3F2F1] rounded-lg transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              Импорт JSON
            </button>
            {importStatus && (
              <span
                className={`text-xs ${
                  importStatus.type === 'ok' ? 'text-[#15803D]' : 'text-[#B91C1C]'
                }`}
              >
                {importStatus.text}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {!activeMeta.binary && (
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#252423] bg-white border border-[#D2D0CE] hover:bg-[#F3F2F1] rounded-lg transition-colors whitespace-nowrap"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[#15803D]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copied ? 'Скопировано' : 'Копировать'}
              </button>
            )}
            <button
              type="button"
              disabled={exporting}
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              {exporting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              {exporting ? 'Формируем файл...' : `Скачать .${activeMeta.ext}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
