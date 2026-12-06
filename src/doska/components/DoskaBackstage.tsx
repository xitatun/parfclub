import {
  ArrowLeft,
  ArrowLeftRight,
  BookOpen,
  Check,
  Clock,
  Download,
  Feather,
  FileJson,
  FilePlus2,
  FileText,
  FlaskConical,
  FolderOpen,
  HardDrive,
  Home,
  Info,
  LayoutGrid,
  Moon,
  Palette,
  Presentation,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Table2,
  Trash2,
  Upload,
} from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { THEME_COLOR_OPTIONS } from '../../data/i18n';
import type { ColorMode, ThemeColorKey } from '../../types/perfume';
import { saveBlobFile } from '../../utils/fileExport';
import type { DoskaStore } from '../hooks/useDoskaStore';
import type { DoskaAppKind } from '../types';
import { exportSheetDocToXlsx, exportSlidesDocToMarkdown, exportWordDocToDocx } from '../utils/doskaExport';
import { parseDoskaWorkspace } from '../utils/doskaStorage';

export type DoskaBackstageTab = 'home' | 'create' | 'open' | 'backup' | 'settings' | 'about';

interface DoskaBackstageProps {
  initialTab?: DoskaBackstageTab;
  onClose: () => void;
  store: DoskaStore;
  studioName?: string;
  themeColor: ThemeColorKey;
  colorMode: ColorMode;
  onChangeThemeColor: (color: ThemeColorKey) => void;
  onChangeColorMode: (mode: ColorMode) => void;
  onReturnToStudio: () => void;
  onOpenScenars?: () => void;
  onOpenDiary?: () => void;
  onSelectOfficeApp: (kind: DoskaAppKind) => void;
}

const TAB_ITEMS: Array<{ tab: DoskaBackstageTab; label: string; icon: typeof Home }> = [
  { tab: 'home', label: 'Главная', icon: Home },
  { tab: 'create', label: 'Создать', icon: FilePlus2 },
  { tab: 'open', label: 'Открыть', icon: FolderOpen },
  { tab: 'backup', label: 'Экспорт и бэкап', icon: ShieldCheck },
  { tab: 'settings', label: 'Параметры', icon: Settings },
  { tab: 'about', label: 'О программе', icon: Info },
];

const TAB_GROUPS: Array<{ label: string; tabs: DoskaBackstageTab[] }> = [
  { label: 'Доска', tabs: ['home', 'create', 'open'] },
  { label: 'Данные', tabs: ['backup'] },
  { label: 'Приложение', tabs: ['settings', 'about'] },
];

function formatDate(timestamp: number): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

function SectionCard({
  icon,
  title,
  subtitle,
  children,
}: {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-[#E1DFDD] bg-white p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 shrink-0 text-[var(--theme-accent)]">{icon}</span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-[#181917]">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-[#605E5C]">{subtitle}</p>}
        </div>
      </div>
      {children && <div className="mt-4">{children}</div>}
    </section>
  );
}

export function DoskaBackstage({
  initialTab = 'home',
  onClose,
  store,
  studioName,
  themeColor,
  colorMode,
  onChangeThemeColor,
  onChangeColorMode,
  onReturnToStudio,
  onOpenScenars,
  onOpenDiary,
  onSelectOfficeApp,
}: DoskaBackstageProps) {
  const [activeTab, setActiveTab] = useState<DoskaBackstageTab>(initialTab);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | DoskaAppKind>('all');
  const [confirmReset, setConfirmReset] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 4000);
  };

  useEffect(
    () => () => {
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    },
    []
  );

  const { workspace } = store;

  const allItems = useMemo(() => {
    const list: Array<{
      kind: DoskaAppKind;
      id: string;
      title: string;
      meta: string;
      updatedAt: number;
    }> = [
      ...workspace.wordDocs.map((d) => ({
        kind: 'word' as const,
        id: d.id,
        title: d.title || 'Без названия',
        meta: `Word · ${d.pageSize === 'a4' ? 'A4' : 'Широкий'}`,
        updatedAt: d.updatedAt,
      })),
      ...workspace.sheetDocs.map((d) => ({
        kind: 'excel' as const,
        id: d.id,
        title: d.title || 'Без названия',
        meta: `Excel · листов: ${d.sheets.length}`,
        updatedAt: d.updatedAt,
      })),
      ...workspace.slidesDocs.map((d) => ({
        kind: 'powerpoint' as const,
        id: d.id,
        title: d.title || 'Без названия',
        meta: `PowerPoint · слайдов: ${d.slides.length}`,
        updatedAt: d.updatedAt,
      })),
    ];
    return list.sort((a, b) => b.updatedAt - a.updatedAt);
  }, [workspace.wordDocs, workspace.sheetDocs, workspace.slidesDocs]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allItems.filter((item) => {
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      if (!q) return true;
      return item.title.toLowerCase().includes(q) || item.meta.toLowerCase().includes(q);
    });
  }, [allItems, search, kindFilter]);

  const totalSlides = useMemo(
    () => workspace.slidesDocs.reduce((sum, d) => sum + d.slides.length, 0),
    [workspace.slidesDocs]
  );

  const openItem = (kind: DoskaAppKind, id: string) => {
    if (kind === 'word') store.selectWordDoc(id);
    else if (kind === 'excel') store.selectSheetDoc(id);
    else store.selectSlidesDoc(id);
    onSelectOfficeApp(kind);
    onClose();
  };

  const exportBackupJson = async () => {
    const blob = new Blob([JSON.stringify(workspace, null, 2)], { type: 'application/json' });
    const saved = await saveBlobFile(
      blob,
      `atelier-doska-${new Date().toISOString().slice(0, 10)}.json`
    );
    showNotice(saved ? 'Резервная копия «Доски» сохранена.' : 'Сохранение отменено.');
  };

  const importBackupFile = async (file: File) => {
    try {
      const raw = JSON.parse(await file.text());
      const parsed = parseDoskaWorkspace(raw);
      if (!parsed) {
        showNotice('Файл не похож на резервную копию модуля «Доска».');
        return;
      }
      store.replaceWorkspace(parsed);
      showNotice(
        `Данные восстановлены: документов ${parsed.wordDocs.length}, таблиц ${parsed.sheetDocs.length}, презентаций ${parsed.slidesDocs.length}.`
      );
    } catch {
      showNotice('Не удалось прочитать JSON-файл.');
    }
  };

  const navButtonClass = (tab: DoskaBackstageTab) =>
    `flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap text-left ${
      activeTab === tab
        ? 'bg-white/22 text-white font-semibold'
        : 'text-white/85 hover:bg-white/10 hover:text-white'
    }`;

  const renderKindIcon = (kind: DoskaAppKind) => {
    if (kind === 'word') return <FileText className="h-4 w-4 text-[#185ABD]" />;
    if (kind === 'excel') return <Table2 className="h-4 w-4 text-[#107C41]" />;
    return <Presentation className="h-4 w-4 text-[#D24726]" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#FAF9F8] text-[#252423] md:flex-row"
      role="dialog"
      aria-modal="true"
    >
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void importBackupFile(file);
          e.target.value = '';
        }}
      />

      {/* Left Accent Rail */}
      <aside className="flex max-h-[42vh] w-full shrink-0 flex-col overflow-hidden bg-[var(--theme-accent)] text-white md:h-full md:max-h-none md:w-64">
        <div className="shrink-0 space-y-2 border-b border-white/15 px-3.5 pb-2.5 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs font-medium text-white/95 transition-colors hover:bg-white/15"
          >
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/50">
              <ArrowLeft className="h-3.5 w-3.5" />
            </span>
            <span className="truncate">Вернуться в Доску</span>
          </button>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => void exportBackupJson()}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/25"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span>Экспорт</span>
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/25"
            >
              <Upload className="h-3.5 w-3.5 shrink-0" />
              <span>Импорт</span>
            </button>
          </div>
        </div>

        <nav className="flex flex-1 gap-1 overflow-x-auto overflow-y-auto p-2 md:flex-col md:overflow-x-hidden">
          {TAB_GROUPS.map((group) => (
            <div key={group.label} className="contents md:block">
              <div className="hidden px-2 py-1.5 text-[11px] font-semibold text-white/60 md:block">
                {group.label}
              </div>
              {group.tabs.map((tabKey) => {
                const item = TAB_ITEMS.find((entry) => entry.tab === tabKey);
                if (!item) return null;
                const Icon = item.icon;
                return (
                  <button
                    key={item.tab}
                    type="button"
                    onClick={() => setActiveTab(item.tab)}
                    className={navButtonClass(item.tab)}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Icon className="h-3.5 w-3.5 shrink-0 opacity-90" />
                      <span className="truncate">{item.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          ))}

          <div className="flex shrink-0 items-center gap-1.5 md:hidden">
            <button
              type="button"
              onClick={onReturnToStudio}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-white/25 bg-white/12 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/22"
            >
              <FlaskConical className="h-3.5 w-3.5 shrink-0 opacity-90" />
              <span>{studioName?.trim() || 'Мастерская'}</span>
              <ArrowLeftRight className="h-3 w-3 shrink-0 opacity-80" />
            </button>
            {onOpenScenars && (
              <button
                type="button"
                onClick={onOpenScenars}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-white/25 bg-white/12 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/22"
              >
                <Feather className="h-3.5 w-3.5 shrink-0 opacity-90" />
                <span>Сценариум</span>
                <ArrowLeftRight className="h-3 w-3 shrink-0 opacity-80" />
              </button>
            )}
            {onOpenDiary && (
              <button
                type="button"
                onClick={onOpenDiary}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-white/25 bg-white/12 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/22"
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0 opacity-90" />
                <span>Дневник</span>
                <ArrowLeftRight className="h-3 w-3 shrink-0 opacity-80" />
              </button>
            )}
          </div>
        </nav>

        {/* Pinned Workspace Switcher */}
        <div className="hidden shrink-0 flex-col border-t border-white/15 md:flex">
          <div className="space-y-1 px-2.5 pb-1.5 pt-2">
            <button
              type="button"
              onClick={onReturnToStudio}
              className="flex w-full items-center justify-between gap-2 rounded-md bg-white/12 px-2.5 py-2 text-xs font-medium text-white transition-colors hover:bg-white/22"
            >
              <span className="flex min-w-0 items-center gap-2">
                <FlaskConical className="h-3.5 w-3.5 shrink-0 opacity-90" />
                <span className="truncate">{studioName?.trim() || 'Мастерская'}</span>
              </span>
              <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 opacity-80" />
            </button>
            {onOpenScenars && (
              <button
                type="button"
                onClick={onOpenScenars}
                className="flex w-full items-center justify-between gap-2 rounded-md bg-white/12 px-2.5 py-2 text-xs font-medium text-white transition-colors hover:bg-white/22"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Feather className="h-3.5 w-3.5 shrink-0 opacity-90" />
                  <span className="truncate">Сценариум</span>
                </span>
                <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 opacity-80" />
              </button>
            )}
            {onOpenDiary && (
              <button
                type="button"
                onClick={onOpenDiary}
                className="flex w-full items-center justify-between gap-2 rounded-md bg-white/12 px-2.5 py-2 text-xs font-medium text-white transition-colors hover:bg-white/22"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <BookOpen className="h-3.5 w-3.5 shrink-0 opacity-90" />
                  <span className="truncate">Дневник</span>
                </span>
                <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 opacity-80" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-white/10 px-4 py-2 text-[11px] text-white/75">
            <span className="inline-flex items-center gap-1.5 truncate font-medium text-white/95">
              <LayoutGrid className="h-3 w-3 shrink-0 opacity-90" />
              Доска
            </span>
            <span className="shrink-0 font-mono tabular-nums">
              {workspace.wordDocs.length} · {workspace.sheetDocs.length} ·{' '}
              {workspace.slidesDocs.length}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-5xl space-y-4 px-5 py-6 sm:px-8 sm:py-8">
          {notice && (
            <div className="rounded-lg border border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] px-3.5 py-2 text-xs font-medium text-[#181917]">
              {notice}
            </div>
          )}

          {activeTab === 'home' && (
            <>
              <div className="border-b border-[#E1DFDD] pb-4">
                <h1 className="text-2xl font-bold text-[#181917] sm:text-3xl">
                  {studioName?.trim() ? `${studioName.trim()} · Доска` : 'Доска — Офисный пакет'}
                </h1>
                <p className="mt-1 text-sm text-[#605E5C]">
                  Минималистичный офисный пакет: документы Word, таблицы Excel с формулами и
                  презентации PowerPoint.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="rounded-xl border border-[#E1DFDD] bg-white px-4 py-3">
                  <div className="text-[11px] font-medium uppercase tracking-wide text-[#787A74]">
                    Документы Word
                  </div>
                  <div className="mt-0.5 text-2xl font-semibold tabular-nums text-[#181917]">
                    {workspace.wordDocs.length}
                  </div>
                </div>
                <div className="rounded-xl border border-[#E1DFDD] bg-white px-4 py-3">
                  <div className="text-[11px] font-medium uppercase tracking-wide text-[#787A74]">
                    Таблицы Excel
                  </div>
                  <div className="mt-0.5 text-2xl font-semibold tabular-nums text-[#181917]">
                    {workspace.sheetDocs.length}
                  </div>
                </div>
                <div className="rounded-xl border border-[#E1DFDD] bg-white px-4 py-3">
                  <div className="text-[11px] font-medium uppercase tracking-wide text-[#787A74]">
                    Презентации
                  </div>
                  <div className="mt-0.5 text-2xl font-semibold tabular-nums text-[#181917]">
                    {workspace.slidesDocs.length}
                  </div>
                </div>
                <div className="rounded-xl border border-[#E1DFDD] bg-white px-4 py-3">
                  <div className="text-[11px] font-medium uppercase tracking-wide text-[#787A74]">
                    Всего слайдов
                  </div>
                  <div className="mt-0.5 text-2xl font-semibold tabular-nums text-[#181917]">
                    {totalSlides}
                  </div>
                </div>
              </div>

              <SectionCard
                icon={<Sparkles className="h-5 w-5" />}
                title="Приложения пакета"
                subtitle="Создать новый файл или перейти в нужный редактор."
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => {
                      store.addWordDoc();
                      onSelectOfficeApp('word');
                      onClose();
                    }}
                    className="flex flex-col items-start gap-2 rounded-xl border border-[#E1DFDD] bg-[#FAF9F8] p-4 text-left transition-colors hover:border-[#185ABD] hover:bg-white"
                  >
                    <FileText className="h-5 w-5 text-[#185ABD]" />
                    <span className="text-sm font-semibold text-[#181917]">Документ Word</span>
                    <span className="text-[11px] text-[#605E5C]">
                      Текстовый лист A4 и экспорт в .docx
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      store.addSheetDoc();
                      onSelectOfficeApp('excel');
                      onClose();
                    }}
                    className="flex flex-col items-start gap-2 rounded-xl border border-[#E1DFDD] bg-[#FAF9F8] p-4 text-left transition-colors hover:border-[#107C41] hover:bg-white"
                  >
                    <Table2 className="h-5 w-5 text-[#107C41]" />
                    <span className="text-sm font-semibold text-[#181917]">Таблица Excel</span>
                    <span className="text-[11px] text-[#605E5C]">
                      Ячейки, формулы SUM/AVERAGE и .xlsx
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      store.addSlidesDoc();
                      onSelectOfficeApp('powerpoint');
                      onClose();
                    }}
                    className="flex flex-col items-start gap-2 rounded-xl border border-[#E1DFDD] bg-[#FAF9F8] p-4 text-left transition-colors hover:border-[#D24726] hover:bg-white"
                  >
                    <Presentation className="h-5 w-5 text-[#D24726]" />
                    <span className="text-sm font-semibold text-[#181917]">
                      Презентация PowerPoint
                    </span>
                    <span className="text-[11px] text-[#605E5C]">
                      Слайды 16:9, темы и режим показа
                    </span>
                  </button>
                </div>
              </SectionCard>

              <SectionCard
                icon={<Clock className="h-5 w-5" />}
                title="Недавние файлы"
                subtitle="Последние изменённые документы пакета «Доска»."
              >
                <div className="space-y-1.5">
                  {allItems.slice(0, 8).map((item) => (
                    <button
                      key={`${item.kind}:${item.id}`}
                      type="button"
                      onClick={() => openItem(item.kind, item.id)}
                      className="flex w-full items-center gap-3 rounded-lg border border-[#E1DFDD] bg-white px-3 py-2 text-left transition-colors hover:border-[var(--theme-accent)] hover:bg-[#FAF9F8]"
                    >
                      {renderKindIcon(item.kind)}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold text-[#181917]">
                          {item.title}
                        </span>
                        <span className="block text-[11px] text-[#605E5C]">{item.meta}</span>
                      </span>
                      <span className="shrink-0 text-[11px] tabular-nums text-[#787A74]">
                        {formatDate(item.updatedAt)}
                      </span>
                    </button>
                  ))}
                </div>
              </SectionCard>
            </>
          )}

          {activeTab === 'create' && (
            <>
              <div className="border-b border-[#E1DFDD] pb-4">
                <h1 className="text-2xl font-bold text-[#181917] sm:text-3xl">Создать</h1>
                <p className="mt-1 text-sm text-[#605E5C]">
                  Выберите формат нового файла в пакете «Доска».
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => {
                    store.addWordDoc();
                    onSelectOfficeApp('word');
                    onClose();
                  }}
                  className="flex flex-col items-start gap-2 rounded-xl border border-[#E1DFDD] bg-white p-5 text-left transition-colors hover:border-[#185ABD] hover:bg-[#FAF9F8]"
                >
                  <FileText className="h-6 w-6 text-[#185ABD]" />
                  <span className="text-sm font-semibold text-[#181917]">Новый документ Word</span>
                  <span className="text-xs text-[#605E5C]">
                    Заголовки, списки, таблицы и выгрузка в .docx.
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    store.addSheetDoc();
                    onSelectOfficeApp('excel');
                    onClose();
                  }}
                  className="flex flex-col items-start gap-2 rounded-xl border border-[#E1DFDD] bg-white p-5 text-left transition-colors hover:border-[#107C41] hover:bg-[#FAF9F8]"
                >
                  <Table2 className="h-6 w-6 text-[#107C41]" />
                  <span className="text-sm font-semibold text-[#181917]">Новая таблица Excel</span>
                  <span className="text-xs text-[#605E5C]">
                    Несколько листов, формулы, автосумма и экспорт .xlsx.
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    store.addSlidesDoc();
                    onSelectOfficeApp('powerpoint');
                    onClose();
                  }}
                  className="flex flex-col items-start gap-2 rounded-xl border border-[#E1DFDD] bg-white p-5 text-left transition-colors hover:border-[#D24726] hover:bg-[#FAF9F8]"
                >
                  <Presentation className="h-6 w-6 text-[#D24726]" />
                  <span className="text-sm font-semibold text-[#181917]">
                    Новая презентация PowerPoint
                  </span>
                  <span className="text-xs text-[#605E5C]">
                    Макеты слайдов, заметки и полноэкранный показ.
                  </span>
                </button>
              </div>
            </>
          )}

          {activeTab === 'open' && (
            <>
              <div className="border-b border-[#E1DFDD] pb-4">
                <h1 className="text-2xl font-bold text-[#181917] sm:text-3xl">Открыть файл</h1>
                <p className="mt-1 text-sm text-[#605E5C]">
                  Все документы, таблицы и презентации модуля «Доска».
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      { id: 'all', label: 'Все' },
                      { id: 'word', label: 'Word' },
                      { id: 'excel', label: 'Excel' },
                      { id: 'powerpoint', label: 'PowerPoint' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setKindFilter(f.id)}
                      className={`rounded-md border px-3 py-1 text-xs font-medium transition-colors ${
                        kindFilter === f.id
                          ? 'border-[var(--theme-accent)] bg-[var(--theme-accent)] text-white'
                          : 'border-[#D2D0CE] bg-white text-[#323130] hover:border-[var(--theme-accent)]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787A74]" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Поиск по названию..."
                    className="h-8 w-60 rounded-md border border-[#D2D0CE] bg-white pl-8 pr-2.5 text-xs focus:border-[var(--theme-accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                {filteredItems.map((item) => (
                  <button
                    key={`${item.kind}:${item.id}`}
                    type="button"
                    onClick={() => openItem(item.kind, item.id)}
                    className="flex w-full items-center gap-3 rounded-lg border border-[#E1DFDD] bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[var(--theme-accent)] hover:bg-[#FAF9F8]"
                  >
                    {renderKindIcon(item.kind)}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-[#181917]">
                        {item.title}
                      </span>
                      <span className="block text-[11px] text-[#605E5C]">{item.meta}</span>
                    </span>
                    <span className="shrink-0 text-[11px] tabular-nums text-[#787A74]">
                      {formatDate(item.updatedAt)}
                    </span>
                  </button>
                ))}
                {filteredItems.length === 0 && (
                  <div className="rounded-lg border border-dashed border-[#D2D0CE] bg-white px-4 py-8 text-center text-xs text-[#605E5C]">
                    Ничего не найдено.
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'backup' && (
            <>
              <div className="border-b border-[#E1DFDD] pb-4">
                <h1 className="text-2xl font-bold text-[#181917] sm:text-3xl">
                  Экспорт и резервная копия
                </h1>
                <p className="mt-1 text-sm text-[#605E5C]">
                  Выгрузить отдельные офисные файлы или сохранить весь пакет целиком.
                </p>
              </div>

              <SectionCard
                icon={<Download className="h-5 w-5" />}
                title="Быстрый экспорт активных файлов"
                subtitle="Выгрузка открытых прямо сейчас документов в стандартные форматы."
              >
                <div className="flex flex-wrap gap-2">
                  {store.activeWordDoc && (
                    <button
                      type="button"
                      onClick={() => void exportWordDocToDocx(store.activeWordDoc!)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2D0CE] bg-white px-3 py-2 text-xs font-medium text-[#181917] hover:border-[#185ABD]"
                    >
                      <FileText className="h-3.5 w-3.5 text-[#185ABD]" />
                      <span>Word (.docx)</span>
                    </button>
                  )}
                  {store.activeSheetDoc && (
                    <button
                      type="button"
                      onClick={() => void exportSheetDocToXlsx(store.activeSheetDoc!)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2D0CE] bg-white px-3 py-2 text-xs font-medium text-[#181917] hover:border-[#107C41]"
                    >
                      <Table2 className="h-3.5 w-3.5 text-[#107C41]" />
                      <span>Excel (.xlsx)</span>
                    </button>
                  )}
                  {store.activeSlidesDoc && (
                    <button
                      type="button"
                      onClick={() => void exportSlidesDocToMarkdown(store.activeSlidesDoc!)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2D0CE] bg-white px-3 py-2 text-xs font-medium text-[#181917] hover:border-[#D24726]"
                    >
                      <Presentation className="h-3.5 w-3.5 text-[#D24726]" />
                      <span>Презентация (.md)</span>
                    </button>
                  )}
                </div>
              </SectionCard>

              <SectionCard
                icon={<FileJson className="h-5 w-5" />}
                title="Резервная копия JSON"
                subtitle="Сохранить или восстановить все документы, таблицы и слайды модуля «Доска»."
              >
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void exportBackupJson()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--theme-accent-hover)]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Скачать бэкап (.json)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2D0CE] bg-white px-3.5 py-2 text-xs font-medium text-[#323130] hover:border-[var(--theme-accent)]"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Восстановить из JSON</span>
                  </button>
                </div>
              </SectionCard>

              <SectionCard
                icon={<RotateCcw className="h-5 w-5" />}
                title="Сбросить «Доску»"
                subtitle="Вернуть стартовые примеры документа, таблицы и презентации."
              >
                <button
                  type="button"
                  onClick={() => {
                    if (!confirmReset) {
                      setConfirmReset(true);
                      return;
                    }
                    store.resetWorkspace();
                    setConfirmReset(false);
                    showNotice('Содержимое модуля «Доска» сброшено к стартовым шаблонам.');
                  }}
                  onBlur={() => setConfirmReset(false)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                    confirmReset
                      ? 'border-[#B91C1C] bg-[#B91C1C] text-white'
                      : 'border-[#E1DFDD] bg-white text-[#B91C1C] hover:border-[#B91C1C] hover:bg-[#FEF2F2]'
                  }`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{confirmReset ? 'Нажмите ещё раз для подтверждения' : 'Сбросить данные'}</span>
                </button>
              </SectionCard>
            </>
          )}

          {activeTab === 'settings' && (
            <>
              <div className="border-b border-[#E1DFDD] pb-4">
                <h1 className="text-2xl font-bold text-[#181917] sm:text-3xl">Параметры</h1>
                <p className="mt-1 text-sm text-[#605E5C]">
                  Оформление интерфейса общее для всех модулей программы.
                </p>
              </div>

              <SectionCard
                icon={<Sun className="h-5 w-5" />}
                title="Тема оформления"
                subtitle="Светлый или тёмный режим."
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(
                    [
                      { mode: 'light' as const, title: 'Светлая', icon: <Sun className="h-4 w-4" /> },
                      { mode: 'dark' as const, title: 'Тёмная', icon: <Moon className="h-4 w-4" /> },
                    ] as const
                  ).map((opt) => {
                    const active = colorMode === opt.mode;
                    return (
                      <button
                        key={opt.mode}
                        type="button"
                        onClick={() => onChangeColorMode(opt.mode)}
                        className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                          active
                            ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)]'
                            : 'border-[#E1DFDD] bg-[#FAF9F8] hover:bg-white'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 text-sm font-semibold text-[#181917]">
                          {opt.icon}
                          <span>{opt.title}</span>
                        </span>
                        {active && <Check className="h-4 w-4 text-[var(--theme-accent)]" />}
                      </button>
                    );
                  })}
                </div>
              </SectionCard>

              <SectionCard
                icon={<Palette className="h-5 w-5" />}
                title="Акцентный цвет"
                subtitle="Цвет верхней панели и выделения элементов."
              >
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {THEME_COLOR_OPTIONS.map((opt) => {
                    const active = themeColor === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => onChangeThemeColor(opt.key)}
                        className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                          active
                            ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] font-semibold text-[#181917]'
                            : 'border-[#E1DFDD] bg-white text-[#323130] hover:bg-[#FAF9F8]'
                        }`}
                      >
                        <span
                          className="h-4 w-4 shrink-0 rounded-sm border border-black/10"
                          style={{ backgroundColor: opt.hex }}
                        />
                        <span className="min-w-0 flex-1 truncate">{opt.labelRu}</span>
                        {active && <Check className="h-3.5 w-3.5 shrink-0 text-[var(--theme-accent)]" />}
                      </button>
                    );
                  })}
                </div>
              </SectionCard>
            </>
          )}

          {activeTab === 'about' && (
            <>
              <div className="border-b border-[#E1DFDD] pb-4">
                <h1 className="text-2xl font-bold text-[#181917] sm:text-3xl">О модуле «Доска»</h1>
                <p className="mt-1 text-sm text-[#605E5C]">
                  Минималистичный встроенный офисный пакет внутри Ателье Эссенций.
                </p>
              </div>
              <section className="overflow-hidden rounded-xl border border-[#E1DFDD] bg-white">
                <div className="bg-[var(--theme-accent)] px-6 py-7 text-white">
                  <div className="text-xl font-semibold">Доска · Офисный пакет</div>
                  <div className="mt-1 text-xs text-white/85">
                    Word (.docx) · Excel (.xlsx и формулы) · PowerPoint (слайды 16:9)
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-4 px-6 py-4 text-xs text-[#605E5C]">
                  <span className="inline-flex items-center gap-1.5">
                    <HardDrive className="h-4 w-4 text-[var(--theme-accent)]" />
                    Все данные сохраняются локально на вашем устройстве
                  </span>
                </div>
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
