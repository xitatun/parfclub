import {
  BookOpen,
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  FilePlus2,
  Layers,
  Notebook,
  Paperclip,
  PenLine,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { DiaryStore } from '../hooks/useDiaryStore';
import type { DiaryEntry } from '../types';
import { DIARY_SECTION_COLORS } from '../utils/diaryStorage';
import type { DiaryViewSettings } from './DiaryApp';
import { DiaryEntryEditor } from './DiaryEntryEditor';

interface DiaryNotebookProps {
  store: DiaryStore;
  viewSettings: DiaryViewSettings;
  onUpdateViewSettings: (patch: Partial<DiaryViewSettings>) => void;
}

function formatShortDate(timestamp: number): string {
  const date = new Date(timestamp);
  const today = new Date();
  const isToday =
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear();
  const locale = 'ru-RU';
  if (isToday) {
    return new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(date);
  }
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(date);
}

function getDateBucket(timestamp: number): { key: string; label: string } {
  const date = new Date(timestamp);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfEntry = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfEntry) / 86400000);

  if (diffDays <= 0) return { key: 'today', label: 'Сегодня' };
  if (diffDays === 1) return { key: 'yesterday', label: 'Вчера' };
  if (diffDays <= 7) return { key: 'week', label: 'За последние 7 дней' };
  const monthLabel = new Intl.DateTimeFormat('ru-RU', {
    month: 'long',
    year: 'numeric',
  }).format(date);
  const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  return {
    key,
    label: monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1),
  };
}

export function DiaryNotebook({
  store,
  viewSettings,
  onUpdateViewSettings,
}: DiaryNotebookProps) {
  const [search, setSearch] = useState('');
  const [showAllSections, setShowAllSections] = useState(false);
  const [renamingSectionId, setRenamingSectionId] = useState<string | null>(null);
  const [sectionDraft, setSectionDraft] = useState('');
  const [renamingNotebookId, setRenamingNotebookId] = useState<string | null>(null);
  const [notebookDraft, setNotebookDraft] = useState('');
  const [confirmSectionId, setConfirmSectionId] = useState<string | null>(null);
  const [confirmNotebookId, setConfirmNotebookId] = useState<string | null>(null);
  const [confirmEntryId, setConfirmEntryId] = useState<string | null>(null);
  const [addingSection, setAddingSection] = useState(false);
  const [newSectionName, setNewSectionName] = useState('');
  const [newSectionColor, setNewSectionColor] = useState(DIARY_SECTION_COLORS[0]);
  const [collapsedPageGroups, setCollapsedPageGroups] = useState<Record<string, boolean>>({});
  const newSectionInputRef = useRef<HTMLInputElement>(null);

  const sectionById = useMemo(() => {
    const map = new Map<string, (typeof store.workspace.sections)[number]>();
    for (const sec of store.workspace.sections) map.set(sec.id, sec);
    return map;
  }, [store.workspace.sections]);

  const sectionCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of store.workspace.entries) {
      counts.set(entry.sectionId, (counts.get(entry.sectionId) || 0) + 1);
    }
    return counts;
  }, [store.workspace.entries]);

  const scopedEntries = useMemo(() => {
    if (showAllSections || !store.activeSection) return store.workspace.entries;
    return store.workspace.entries.filter((e) => e.sectionId === store.activeSection?.id);
  }, [showAllSections, store.activeSection, store.workspace.entries]);

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = !query
      ? scopedEntries
      : scopedEntries.filter(
          (entry) =>
            entry.title.toLowerCase().includes(query) ||
            entry.content.toLowerCase().includes(query) ||
            entry.tags.some((tag) => tag.toLowerCase().includes(query))
        );

    return [...filtered].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return viewSettings.sortOrder === 'desc'
        ? b.updatedAt - a.updatedAt
        : a.updatedAt - b.updatedAt;
    });
  }, [scopedEntries, search, viewSettings.sortOrder]);

  const groupedPages = useMemo(() => {
    if (viewSettings.pagesGroupBy === 'none') return [];

    if (viewSettings.pagesGroupBy === 'tag') {
      const groups = new Map<string, { key: string; label: string; entries: DiaryEntry[] }>();
      const untagged: DiaryEntry[] = [];
      for (const entry of filteredEntries) {
        const cleanTags = entry.tags.filter(Boolean);
        if (cleanTags.length === 0) {
          untagged.push(entry);
          continue;
        }
        for (const tag of cleanTags) {
          const key = `tag:${tag}`;
          const existing = groups.get(key);
          if (existing) existing.entries.push(entry);
          else groups.set(key, { key, label: `#${tag}`, entries: [entry] });
        }
      }
      const list = Array.from(groups.values()).sort((a, b) => a.label.localeCompare(b.label, 'ru'));
      if (untagged.length > 0) {
        list.push({ key: 'tag:__none__', label: 'Без тегов', entries: untagged });
      }
      return list;
    }

    const groups = new Map<string, { key: string; label: string; entries: DiaryEntry[] }>();
    for (const entry of filteredEntries) {
      const bucket = getDateBucket(entry.updatedAt);
      const existing = groups.get(bucket.key);
      if (existing) existing.entries.push(entry);
      else groups.set(bucket.key, { key: bucket.key, label: bucket.label, entries: [entry] });
    }
    return Array.from(groups.values());
  }, [filteredEntries, viewSettings.pagesGroupBy]);

  const areAllGroupsCollapsed =
    groupedPages.length > 0 && groupedPages.every((g) => Boolean(collapsedPageGroups[g.key]));

  const togglePageGroup = (key: string) => {
    setCollapsedPageGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleToggleAllPageGroups = () => {
    if (groupedPages.length === 0) return;
    const nextState = !areAllGroupsCollapsed;
    const nextMap: Record<string, boolean> = {};
    for (const group of groupedPages) nextMap[group.key] = nextState;
    setCollapsedPageGroups(nextMap);
  };

  const handleCreateCustomSection = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSectionName.trim();
    if (!trimmed) return;
    const targetNotebookId =
      store.activeSection?.notebookId ?? store.workspace.notebooks[0]?.id;
    store.addSection(targetNotebookId, { name: trimmed, color: newSectionColor });
    setNewSectionName('');
    setAddingSection(false);
    setShowAllSections(false);
  };

  const renderSectionRow = (section: (typeof store.workspace.sections)[number]) => {
    const isActive = !showAllSections && section.id === store.activeSection?.id;
    const count = sectionCounts.get(section.id) || 0;
    const isConfirmingDel = confirmSectionId === section.id;

    return (
      <div
        key={section.id}
        className={`group flex items-center justify-between gap-1 rounded transition-colors shrink-0 md:w-full ${
          isActive
            ? 'bg-[#EDEBE9] text-[#181917] font-semibold'
            : 'text-[#4B4D48] hover:bg-[#F3F2F1] hover:text-[#181917]'
        }`}
      >
        {renamingSectionId === section.id ? (
          <div className="flex flex-1 items-center gap-1.5 px-2 py-1.5 min-w-0">
            <Bookmark
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: section.color, fill: isActive ? section.color : 'none' }}
            />
            <input
              data-native-undo="true"
              autoFocus
              value={sectionDraft}
              onChange={(e) => setSectionDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  store.updateSection(section.id, { name: sectionDraft.trim() || section.name });
                  setRenamingSectionId(null);
                }
                if (e.key === 'Escape') setRenamingSectionId(null);
              }}
              onBlur={() => {
                store.updateSection(section.id, { name: sectionDraft.trim() || section.name });
                setRenamingSectionId(null);
              }}
              className="min-w-0 flex-1 rounded border border-[#D2D0CE] bg-white px-1.5 py-0.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setShowAllSections(false);
              store.selectSection(section.id);
              setConfirmSectionId(null);
            }}
            onDoubleClick={() => {
              setRenamingSectionId(section.id);
              setSectionDraft(section.name);
            }}
            title="Клик — открыть раздел, двойной клик — переименовать"
            className="flex flex-1 items-center gap-2 px-2.5 py-1.5 text-left text-xs min-w-0 whitespace-nowrap"
          >
            <Bookmark
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: section.color, fill: isActive ? section.color : 'none' }}
            />
            <span className="truncate">{section.name}</span>
          </button>
        )}

        <div className="flex items-center gap-1 pr-2 shrink-0">
          {store.workspace.sections.length > 1 && isConfirmingDel ? (
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => {
                  store.deleteSection(section.id);
                  setConfirmSectionId(null);
                }}
                className="rounded px-1 py-0.5 text-[10px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
                title="Подтвердить удаление раздела"
              >
                <Check className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setConfirmSectionId(null)}
                className="rounded p-0.5 text-[#787A74] hover:text-[#181917]"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <>
              <span className="font-mono text-[11px] text-[#787A74] tabular-nums">{count}</span>
              {store.workspace.sections.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setConfirmSectionId(section.id);
                  }}
                  aria-label={`Удалить раздел ${section.name}`}
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 rounded p-0.5 text-[#787A74] hover:text-[#B91C1C] transition-opacity"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  const renderEntryRow = (entry: DiaryEntry, keySuffix = '') => {
    const isSelected = store.activeEntry?.id === entry.id;
    const parts = formatShortDate(entry.updatedAt);
    const previewLine = entry.content.replace(/\s+/g, ' ').trim();
    const entrySec = sectionById.get(entry.sectionId);
    const doneTasks = entry.tasks.filter((t) => t.done).length;
    const entryTags = entry.tags.filter(Boolean);
    const isConfirmingDel = confirmEntryId === entry.id;

    return (
      <div
        key={`${entry.id}${keySuffix}`}
        className={`group flex items-start gap-1 transition-colors ${
          isSelected ? 'bg-[var(--theme-accent-soft)]' : 'hover:bg-[#F3F2F1]'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            store.selectEntry(entry.id);
            setConfirmEntryId(null);
          }}
          className="min-w-0 flex-1 px-3.5 py-2.5 text-left"
        >
          <div className="flex items-start justify-between gap-2">
            <span
              className={`text-xs leading-snug truncate ${
                isSelected
                  ? 'font-semibold text-[var(--theme-accent)]'
                  : 'font-medium text-[#181917]'
              }`}
            >
              {entry.title.trim() || 'Без названия'}
            </span>
            <div className="flex items-center gap-1 shrink-0 pt-0.5">
              {entry.pinned && <Pin className="h-3 w-3 text-[var(--theme-accent)]" />}
              {entry.annotations.length > 0 && <PenLine className="h-3 w-3 text-[#6B6D68]" />}
              {(entry.attachments.length > 0 || entry.drawings.length > 0) && (
                <Paperclip className="h-3 w-3 text-[#6B6D68]" />
              )}
            </div>
          </div>

          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#6B6D68] tabular-nums truncate">
            <span>{parts}</span>
            {showAllSections && entrySec && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{entrySec.name}</span>
              </>
            )}
            {entry.tasks.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono">
                  {doneTasks}/{entry.tasks.length} ☐
                </span>
              </>
            )}
          </div>

          {entryTags.length > 0 && (
            <div className="mt-1 flex flex-wrap items-center gap-1">
              {entryTags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded bg-[#EDEBE9] px-1.5 py-0.2 text-[10px] font-medium text-[#4B4D48]"
                >
                  #{tag}
                </span>
              ))}
              {entryTags.length > 3 && (
                <span className="text-[10px] text-[#787A74]">+{entryTags.length - 3}</span>
              )}
            </div>
          )}

          {previewLine && (
            <p className="mt-1 text-[11px] text-[#787A74] line-clamp-1">{previewLine}</p>
          )}
        </button>

        <div className="pt-2 pr-1.5 shrink-0">
          {isConfirmingDel ? (
            <div className="flex flex-col gap-0.5">
              <button
                type="button"
                onClick={() => {
                  store.deleteEntry(entry.id);
                  setConfirmEntryId(null);
                }}
                className="rounded bg-[#B91C1C] p-1 text-white"
                title="Подтвердить удаление"
              >
                <Check className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setConfirmEntryId(null)}
                className="rounded border border-[#D2D0CE] bg-white p-1 text-[#575955]"
                title="Отмена"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmEntryId(entry.id)}
              title="Удалить страницу"
              className="rounded p-1 text-[#B0B2AC] opacity-0 transition-opacity hover:text-[#B91C1C] group-hover:opacity-100"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-col md:flex-row bg-white">
      {/* PANE 1: ONENOTE NOTEBOOKS & SECTIONS RAIL */}
      {viewSettings.showSectionsPane ? (
        <aside
          aria-label="Записные книжки и разделы"
          className="w-full md:w-[214px] min-h-0 shrink-0 bg-[#FAF9F8] border-b md:border-b-0 md:border-r border-[#EDEBE9] flex flex-col"
        >
          {/* Notebook Rail Header */}
          <div className="px-3 py-2.5 border-b border-[#EDEBE9] flex items-center justify-between gap-1.5">
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-[#6B6D68] truncate">
                Записная книжка
              </div>
              <div className="text-xs font-semibold text-[#181917] truncate">
                Книг: {store.workspace.notebooks.length}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <span className="font-mono text-[11px] text-[#787A74] tabular-nums">
                {store.workspace.entries.length}
              </span>
              <button
                type="button"
                onClick={() => onUpdateViewSettings({ showSectionsPane: false })}
                title="Свернуть панель разделов"
                aria-label="Свернуть панель разделов"
                className="inline-flex h-6 w-6 items-center justify-center rounded text-[#6B6D68] hover:bg-[#EDEBE9] hover:text-[#181917] transition-colors"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* All Pages + Notebooks/Sections */}
          <nav className="flex-1 overflow-x-auto md:overflow-x-hidden md:overflow-y-auto p-1.5 flex md:flex-col gap-1 no-scrollbar">
            <button
              type="button"
              onClick={() => {
                setShowAllSections(true);
                setConfirmSectionId(null);
              }}
              className={`flex items-center justify-between gap-2 rounded px-2.5 py-2 text-xs transition-colors whitespace-nowrap shrink-0 md:w-full ${
                showAllSections
                  ? 'bg-[#EDEBE9] text-[#181917] font-semibold'
                  : 'text-[#4B4D48] hover:bg-[#F3F2F1] hover:text-[#181917]'
              }`}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Layers className="h-3.5 w-3.5 text-[#605E5C] shrink-0" />
                <span className="truncate">Все страницы</span>
              </span>
              <span className="font-mono text-[11px] text-[#787A74] tabular-nums">
                {store.workspace.entries.length}
              </span>
            </button>

            <div className="hidden md:block my-0.5 h-px bg-[#EDEBE9] mx-1.5" aria-hidden="true" />

            {store.workspace.notebooks.map((notebook) => {
              const sections = store.workspace.sections.filter(
                (section) => section.notebookId === notebook.id
              );
              return (
                <div key={notebook.id} className="space-y-0.5 shrink-0 md:w-full">
                  <div className="group flex items-center gap-1 px-2 py-1">
                    <Notebook className="h-3 w-3 shrink-0 text-[#787A74]" />
                    {renamingNotebookId === notebook.id ? (
                      <input
                        data-native-undo="true"
                        autoFocus
                        value={notebookDraft}
                        onChange={(e) => setNotebookDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            store.updateNotebook(
                              notebook.id,
                              notebookDraft.trim() || notebook.name
                            );
                            setRenamingNotebookId(null);
                          }
                          if (e.key === 'Escape') setRenamingNotebookId(null);
                        }}
                        onBlur={() => {
                          store.updateNotebook(notebook.id, notebookDraft.trim() || notebook.name);
                          setRenamingNotebookId(null);
                        }}
                        className="min-w-0 flex-1 rounded border border-[#D2D0CE] bg-white px-1.5 py-0.5 text-[11px] text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                      />
                    ) : (
                      <button
                        type="button"
                        onDoubleClick={() => {
                          setRenamingNotebookId(notebook.id);
                          setNotebookDraft(notebook.name);
                        }}
                        className="min-w-0 flex-1 truncate text-left text-[11px] font-semibold uppercase tracking-wide text-[#6B6D68]"
                        title="Двойной клик — переименовать книжку"
                      >
                        {notebook.name}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setShowAllSections(false);
                        store.addSection(notebook.id);
                      }}
                      title="Добавить раздел в книжку"
                      className="rounded p-0.5 text-[#B0B2AC] opacity-0 hover:text-[var(--theme-accent)] group-hover:opacity-100"
                    >
                      <Plus className="h-3 w-3" />
                    </button>

                    {store.workspace.notebooks.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (confirmNotebookId !== notebook.id) {
                            setConfirmNotebookId(notebook.id);
                            return;
                          }
                          store.deleteNotebook(notebook.id);
                          setConfirmNotebookId(null);
                        }}
                        onBlur={() => setConfirmNotebookId(null)}
                        title={
                          confirmNotebookId === notebook.id
                            ? 'Нажмите ещё раз для удаления'
                            : 'Удалить записную книжку'
                        }
                        className={`rounded p-0.5 ${
                          confirmNotebookId === notebook.id
                            ? 'bg-[#B91C1C] text-white'
                            : 'text-[#B0B2AC] opacity-0 hover:text-[#B91C1C] group-hover:opacity-100'
                        }`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  {sections.length === 0 ? (
                    <p className="ml-4 px-2 py-1 text-[10px] text-[#9A9C96]">Нет разделов</p>
                  ) : (
                    <div className="flex md:flex-col gap-0.5">{sections.map(renderSectionRow)}</div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Inline Add Section Form / Footer Actions */}
          <div className="border-t border-[#EDEBE9] p-2 space-y-1">
            {addingSection ? (
              <form onSubmit={handleCreateCustomSection} className="space-y-2">
                <input
                  data-native-undo="true"
                  ref={newSectionInputRef}
                  autoFocus
                  type="text"
                  value={newSectionName}
                  onChange={(e) => setNewSectionName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setAddingSection(false);
                      setNewSectionName('');
                    }
                  }}
                  placeholder="Название раздела..."
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                />
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1">
                    {DIARY_SECTION_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setNewSectionColor(hex)}
                        aria-label={hex}
                        className={`h-3.5 w-3.5 rounded-sm transition-transform ${
                          newSectionColor === hex
                            ? 'scale-110 ring-1 ring-offset-1 ring-[#181917]'
                            : 'opacity-70 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAddingSection(false);
                        setNewSectionName('');
                      }}
                      className="rounded p-1 text-[#787A74] hover:text-[#181917]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="submit"
                      disabled={!newSectionName.trim()}
                      className="rounded bg-[var(--theme-accent)] p-1 text-white disabled:opacity-40"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setNewSectionColor(
                      DIARY_SECTION_COLORS[
                        store.workspace.sections.length % DIARY_SECTION_COLORS.length
                      ]
                    );
                    setAddingSection(true);
                  }}
                  className="flex w-full items-center gap-1.5 rounded px-2 py-1.5 text-xs font-medium text-[#575955] hover:bg-[#EDEBE9] hover:text-[#181917] transition-colors whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Добавить раздел</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAllSections(false);
                    store.addNotebook();
                  }}
                  className="flex w-full items-center gap-1.5 rounded px-2 py-1.5 text-xs font-medium text-[#575955] hover:bg-[#EDEBE9] hover:text-[#181917] transition-colors whitespace-nowrap"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Новая книжка</span>
                </button>
              </>
            )}
          </div>
        </aside>
      ) : (
        <aside
          aria-label="Панель разделов (свёрнута)"
          className="w-full md:w-10 shrink-0 bg-[#FAF9F8] border-b md:border-b-0 md:border-r border-[#EDEBE9] flex md:flex-col items-center justify-between md:justify-start px-2.5 py-1.5 md:px-0 md:py-2.5 gap-1.5"
        >
          <div className="flex md:flex-col items-center gap-2 md:gap-1.5">
            <button
              type="button"
              onClick={() => onUpdateViewSettings({ showSectionsPane: true })}
              title="Развернуть панель разделов"
              aria-label="Развернуть панель разделов"
              className="inline-flex h-7 w-7 items-center justify-center rounded text-[#575955] hover:bg-[#EDEBE9] hover:text-[#181917] transition-colors shrink-0"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
            <span className="md:hidden text-xs font-medium text-[#575955] truncate">
              Записная книжка
            </span>
          </div>

          <div className="hidden md:flex flex-col items-center gap-1 pt-1.5 border-t border-[#EDEBE9] w-full px-1">
            <button
              type="button"
              onClick={() => setShowAllSections(true)}
              title={`Все страницы (${store.workspace.entries.length})`}
              className={`inline-flex h-7 w-7 items-center justify-center rounded transition-colors ${
                showAllSections
                  ? 'bg-[#EDEBE9] text-[#181917]'
                  : 'text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#181917]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
            </button>
            {store.workspace.sections.map((section) => {
              const isActive = !showAllSections && section.id === store.activeSection?.id;
              const count = sectionCounts.get(section.id) || 0;
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => {
                    setShowAllSections(false);
                    store.selectSection(section.id);
                  }}
                  title={`${section.name} (${count})`}
                  className={`inline-flex h-7 w-7 items-center justify-center rounded transition-colors ${
                    isActive ? 'bg-[#EDEBE9]' : 'hover:bg-[#F3F2F1]'
                  }`}
                >
                  <Bookmark
                    className="h-3.5 w-3.5"
                    style={{ color: section.color, fill: isActive ? section.color : 'none' }}
                  />
                </button>
              );
            })}
          </div>

          <span className="md:hidden font-mono text-[11px] text-[#787A74] tabular-nums">
            {store.workspace.entries.length}
          </span>
        </aside>
      )}

      {/* PANE 2: ONENOTE PAGES COLUMN */}
      {viewSettings.showPagesPane ? (
        <aside
          aria-label="Список страниц"
          className="w-full md:w-[252px] min-h-0 shrink-0 bg-[#FAF9F8] md:bg-[#FDFCFB] dark:md:bg-[#222220] border-b md:border-b-0 md:border-r border-[#EDEBE9] flex flex-col"
        >
          {/* Pages Column Header */}
          <div className="px-3 py-2.5 border-b border-[#EDEBE9] flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              {!showAllSections && store.activeSection && (
                <Bookmark
                  className="h-3.5 w-3.5 shrink-0"
                  style={{
                    color: store.activeSection.color,
                    fill: store.activeSection.color,
                  }}
                />
              )}
              <span className="text-xs font-semibold text-[#181917] truncate">
                {showAllSections
                  ? 'Все страницы'
                  : store.activeSection?.name ?? 'Страницы'}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <span className="font-mono text-[11px] text-[#787A74] tabular-nums">
                {filteredEntries.length}
              </span>
              <button
                type="button"
                onClick={() => onUpdateViewSettings({ showPagesPane: false })}
                title="Свернуть список страниц"
                aria-label="Свернуть список страниц"
                className="inline-flex h-6 w-6 items-center justify-center rounded text-[#6B6D68] hover:bg-[#EDEBE9] hover:text-[#181917] transition-colors"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Search & Grouping Controls */}
          <div className="px-2.5 py-2 border-b border-[#EDEBE9] bg-[#FAF9F8] space-y-1.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787A74]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Поиск страниц..."
                className="h-7 w-full rounded border border-[#D2D0CE] bg-white pl-7 pr-6 text-[11px] text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Очистить поиск"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#787A74] hover:text-[#181917]"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {filteredEntries.length > 0 && (
              <div className="flex items-center justify-between gap-1.5">
                <div className="inline-flex items-center rounded border border-[#E1DFDD] bg-white p-0.5 text-[10.5px] font-medium">
                  {(
                    [
                      { id: 'date', label: 'Даты' },
                      { id: 'tag', label: 'Теги' },
                      { id: 'none', label: 'Список' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateViewSettings({ pagesGroupBy: opt.id })}
                      className={`rounded px-1.5 py-0.5 transition-colors whitespace-nowrap ${
                        viewSettings.pagesGroupBy === opt.id
                          ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                          : 'text-[#6B6D68] hover:text-[#181917]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {viewSettings.pagesGroupBy !== 'none' && groupedPages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleToggleAllPageGroups}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] font-medium text-[#6B6D68] hover:bg-[#EDEBE9] hover:text-[#181917] transition-colors whitespace-nowrap"
                    title={
                      areAllGroupsCollapsed ? 'Развернуть все группы' : 'Свернуть все группы'
                    }
                  >
                    {areAllGroupsCollapsed ? (
                      <ChevronsUpDown className="h-3 w-3" />
                    ) : (
                      <ChevronsDownUp className="h-3 w-3" />
                    )}
                    <span>{areAllGroupsCollapsed ? 'Разверн.' : 'Сверн.'}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Pages List */}
          <div className="min-h-0 flex-1 overflow-y-auto divide-y divide-[#EDEBE9]">
            {filteredEntries.length === 0 ? (
              <div className="px-4 py-10 text-center space-y-2">
                <p className="text-xs text-[#6B6D68]">
                  {scopedEntries.length === 0
                    ? 'В этом разделе пока нет страниц'
                    : 'Нет страниц по текущему запросу'}
                </p>
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="text-xs font-medium text-[var(--theme-accent)] hover:underline"
                  >
                    Сбросить поиск
                  </button>
                )}
              </div>
            ) : viewSettings.pagesGroupBy === 'none' ? (
              filteredEntries.map((entry) => renderEntryRow(entry))
            ) : (
              groupedPages.map((group) => {
                const isCollapsed = Boolean(collapsedPageGroups[group.key]);
                const hasSelectedInside = group.entries.some(
                  (e) => e.id === store.activeEntry?.id
                );
                return (
                  <div key={group.key} className="divide-y divide-[#EDEBE9]">
                    <button
                      type="button"
                      onClick={() => togglePageGroup(group.key)}
                      aria-expanded={!isCollapsed}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 text-left text-[11px] font-semibold transition-colors select-none ${
                        isCollapsed && hasSelectedInside
                          ? 'bg-[var(--theme-accent-soft)]/60 text-[var(--theme-accent)]'
                          : 'bg-[#F5F4F2] text-[#4B4D48] hover:bg-[#EDEBE9] hover:text-[#181917]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                        {isCollapsed ? (
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#6B6D68]" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B6D68]" />
                        )}
                        <span className="truncate">{group.label}</span>
                      </span>
                      <span className="font-mono text-[10.5px] text-[#787A74] tabular-nums shrink-0">
                        {group.entries.length}
                      </span>
                    </button>
                    {!isCollapsed &&
                      group.entries.map((entry) => renderEntryRow(entry, `-${group.key}`))}
                  </div>
                );
              })
            )}
          </div>

          {/* Classic OneNote "+ Add Page" Footer */}
          <div className="border-t border-[#EDEBE9] p-2">
            <button
              type="button"
              onClick={() => store.addEntry()}
              className="flex w-full items-center gap-1.5 rounded px-2 py-1.5 text-xs font-medium text-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)] transition-colors whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Добавить страницу</span>
            </button>
          </div>
        </aside>
      ) : (
        <aside
          aria-label="Список страниц (свёрнут)"
          className="w-full md:w-9 shrink-0 bg-[#FAF9F8] md:bg-[#FDFCFB] dark:md:bg-[#222220] border-b md:border-b-0 md:border-r border-[#EDEBE9] flex md:flex-col items-center justify-between md:justify-start px-2.5 py-1.5 md:px-0 md:py-2.5 gap-2"
        >
          <div className="flex md:flex-col items-center gap-2 md:gap-1.5">
            <button
              type="button"
              onClick={() => onUpdateViewSettings({ showPagesPane: true })}
              title="Развернуть список страниц"
              aria-label="Развернуть список страниц"
              className="inline-flex h-7 w-7 items-center justify-center rounded text-[#575955] hover:bg-[#EDEBE9] hover:text-[#181917] transition-colors shrink-0"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
            <span className="md:hidden text-xs font-medium text-[#575955] truncate">
              {showAllSections ? 'Все страницы' : store.activeSection?.name ?? 'Страницы'}
            </span>
          </div>

          <div className="hidden md:flex flex-col items-center gap-1.5 pt-1.5 border-t border-[#EDEBE9] w-full px-1">
            <button
              type="button"
              onClick={() => onUpdateViewSettings({ showPagesPane: true })}
              title={`${showAllSections ? 'Все страницы' : store.activeSection?.name ?? 'Страницы'} (${filteredEntries.length})`}
              className="inline-flex flex-col items-center justify-center gap-0.5 rounded px-1 py-1.5 text-[#6B6D68] hover:bg-[#EDEBE9] hover:text-[#181917] transition-colors"
            >
              <span className="font-mono text-[10px] tabular-nums">{filteredEntries.length}</span>
            </button>
            <button
              type="button"
              onClick={() => store.addEntry()}
              title="Добавить страницу"
              aria-label="Добавить страницу"
              className="inline-flex h-7 w-7 items-center justify-center rounded text-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)] transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </aside>
      )}

      {/* PANE 3: OPEN ONENOTE PAGE SHEET */}
      <div className="min-w-0 flex-1 min-h-0 flex flex-col">
        {store.activeEntry ? (
          <DiaryEntryEditor
            entry={store.activeEntry}
            sections={store.workspace.sections}
            viewSettings={viewSettings}
            onUpdateViewSettings={onUpdateViewSettings}
            onSelectSection={(secId) => {
              setShowAllSections(false);
              store.selectSection(secId);
            }}
            onCreateEntry={() => store.addEntry()}
            onCreateSection={() =>
              store.addSection(
                store.activeSection?.notebookId ?? store.workspace.notebooks[0]?.id
              )
            }
            onDuplicateEntry={store.duplicateEntry}
            onDeleteEntry={store.deleteEntry}
            onUpdateEntry={store.updateEntry}
            onAddTask={store.addTask}
            onToggleTask={store.toggleTask}
            onDeleteTask={store.deleteTask}
            onAddAttachment={store.addAttachment}
            onDeleteAttachment={store.deleteAttachment}
            onAddDrawing={store.addDrawing}
            onDeleteDrawing={store.deleteDrawing}
            onUndo={store.undo}
            onRedo={store.redo}
            canUndo={store.canUndo}
            canRedo={store.canRedo}
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center bg-white px-6 py-16 text-center">
            <div className="max-w-sm space-y-3">
              <h3 className="text-lg font-semibold text-[#181917]">
                Чистый лист записной книжки
              </h3>
              <p className="text-xs leading-relaxed text-[#6B6D68]">
                Создайте страницу для заметок, идей, задач, рисунков, аудиозаписей и набросков
                от руки.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => store.addEntry()}
                  className="inline-flex items-center gap-1.5 rounded bg-[var(--theme-accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] transition-colors"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  <span>Создать первую страницу</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
