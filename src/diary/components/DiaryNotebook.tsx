import { BookOpen, CheckSquare, FileText, Notebook, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { DiaryStore } from '../hooks/useDiaryStore';
import { DiaryEntryEditor } from './DiaryEntryEditor';

interface DiaryNotebookProps {
  store: DiaryStore;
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

export function DiaryNotebook({ store }: DiaryNotebookProps) {
  const [search, setSearch] = useState('');
  const [renamingSectionId, setRenamingSectionId] = useState<string | null>(null);
  const [sectionDraft, setSectionDraft] = useState('');
  const [renamingNotebookId, setRenamingNotebookId] = useState<string | null>(null);
  const [notebookDraft, setNotebookDraft] = useState('');
  const [confirmSectionId, setConfirmSectionId] = useState<string | null>(null);
  const [confirmNotebookId, setConfirmNotebookId] = useState<string | null>(null);
  const [confirmEntryId, setConfirmEntryId] = useState<string | null>(null);

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = [...store.entriesOfActiveSection].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!query) return list;
    return list.filter(
      (entry) =>
        entry.title.toLowerCase().includes(query) ||
        entry.content.toLowerCase().includes(query) ||
        entry.tags.some((tag) => tag.toLowerCase().includes(query))
    );
  }, [store.entriesOfActiveSection, search]);

  const renderSectionRow = (section: (typeof store.workspace.sections)[number]) => {
    const isActive = section.id === store.activeSection?.id;
    const count = store.workspace.entries.filter((e) => e.sectionId === section.id).length;
    return (
      <div
        key={section.id}
        className={`group mb-0.5 ml-3 flex items-center gap-1 rounded-md px-2 py-1.5 ${
          isActive ? 'bg-[var(--theme-accent-soft)]' : 'hover:bg-[#F3F2F1]'
        }`}
      >
        <span
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: section.color }}
        />
        {renamingSectionId === section.id ? (
          <input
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
            className="min-w-0 flex-1 rounded border border-[#D2D0CE] px-1 py-0.5 text-[11px] focus:border-[var(--theme-accent)] focus:outline-none"
          />
        ) : (
          <button
            type="button"
            onClick={() => store.selectSection(section.id)}
            onDoubleClick={() => {
              setRenamingSectionId(section.id);
              setSectionDraft(section.name);
            }}
            className={`min-w-0 flex-1 truncate text-left text-xs ${
              isActive ? 'font-semibold text-[var(--theme-accent-ink)]' : 'text-[#252423]'
            }`}
          >
            {section.name}
            <span className="ml-1 font-mono text-[10px] text-[#787A74] tabular-nums">{count}</span>
          </button>
        )}
        {store.workspace.sections.length > 1 && (
          <button
            type="button"
            onClick={() => {
              if (confirmSectionId !== section.id) {
                setConfirmSectionId(section.id);
                return;
              }
              store.deleteSection(section.id);
              setConfirmSectionId(null);
            }}
            onBlur={() => setConfirmSectionId(null)}
            title={confirmSectionId === section.id ? 'Нажмите ещё раз' : 'Удалить раздел'}
            className={`rounded p-0.5 ${
              confirmSectionId === section.id
                ? 'bg-[#B91C1C] text-white'
                : 'text-[#B0B2AC] opacity-0 hover:text-[#B91C1C] group-hover:opacity-100'
            }`}
          >
            <Trash2 className="h-3 w-3" />
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="flex h-full min-h-0">
      {/* Notebooks + sections rail */}
      <aside className="flex w-[210px] shrink-0 flex-col border-r border-[#E1DFDD] bg-[#FAF9F8]">
        <div className="border-b border-[#EDEBE9] px-3 py-2.5">
          <div className="text-[11px] font-medium text-[#6B6D68]">Дневник</div>
          <div className="text-xs font-semibold text-[#181917]">
            Записных книжек · {store.workspace.notebooks.length}
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-1.5">
          {store.workspace.notebooks.map((notebook) => {
            const sections = store.workspace.sections.filter(
              (section) => section.notebookId === notebook.id
            );
            return (
              <div key={notebook.id} className="mb-2">
                <div className="group flex items-center gap-1 px-1.5 py-1">
                  <Notebook className="h-3 w-3 shrink-0 text-[#787A74]" />
                  {renamingNotebookId === notebook.id ? (
                    <input
                      autoFocus
                      value={notebookDraft}
                      onChange={(e) => setNotebookDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          store.updateNotebook(notebook.id, notebookDraft.trim() || notebook.name);
                          setRenamingNotebookId(null);
                        }
                        if (e.key === 'Escape') setRenamingNotebookId(null);
                      }}
                      onBlur={() => {
                        store.updateNotebook(notebook.id, notebookDraft.trim() || notebook.name);
                        setRenamingNotebookId(null);
                      }}
                      className="min-w-0 flex-1 rounded border border-[#D2D0CE] px-1 py-0.5 text-[11px] focus:border-[var(--theme-accent)] focus:outline-none"
                    />
                  ) : (
                    <button
                      type="button"
                      onDoubleClick={() => {
                        setRenamingNotebookId(notebook.id);
                        setNotebookDraft(notebook.name);
                      }}
                      className="min-w-0 flex-1 truncate text-left text-[11px] font-semibold uppercase tracking-wide text-[#6B6D68]"
                      title="Двойной клик — переименовать"
                    >
                      {notebook.name}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => store.addSection(notebook.id)}
                    title="Добавить раздел"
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
                          ? 'Нажмите ещё раз'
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
                  sections.map(renderSectionRow)
                )}
              </div>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-[#EDEBE9] p-2">
          <button
            type="button"
            onClick={() => store.addSection()}
            className="inline-flex w-full items-center justify-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 py-1.5 text-[11px] font-medium text-[#323130] hover:border-[var(--theme-accent)] hover:bg-[#F3F2F1]"
          >
            <Plus className="h-3 w-3" />
            Добавить раздел
          </button>
          <button
            type="button"
            onClick={store.addNotebook}
            className="inline-flex w-full items-center justify-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 py-1.5 text-[11px] font-medium text-[#323130] hover:border-[var(--theme-accent)] hover:bg-[#F3F2F1]"
          >
            <BookOpen className="h-3 w-3" />
            Добавить записную книжку
          </button>
        </div>
      </aside>

      {/* Pages column */}
      <div className="flex w-[260px] shrink-0 flex-col border-r border-[#E1DFDD] bg-[#FDFCFB]">
        <div className="border-b border-[#EDEBE9] px-2.5 py-2">
          <div className="flex items-center justify-between gap-2">
            <span className="min-w-0 truncate text-xs font-semibold text-[#181917]">
              {store.activeSection?.name ?? 'Страницы'}
            </span>
            <button
              type="button"
              onClick={() => store.addEntry()}
              className="inline-flex shrink-0 items-center gap-1 rounded bg-[var(--theme-accent)] px-2 py-1 text-[11px] font-medium text-white hover:bg-[var(--theme-accent-hover)]"
            >
              <Plus className="h-3 w-3" />
              Страница
            </button>
          </div>
          <div className="relative mt-2">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787A74]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по страницам"
              className="h-7 w-full rounded border border-[#D2D0CE] bg-white pl-7 pr-2 text-[11px] focus:border-[var(--theme-accent)] focus:outline-none"
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 divide-y divide-[#EDEBE9] overflow-y-auto">
          {filteredEntries.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-[#6B6D68]">
              Страниц пока нет — создайте первую.
            </div>
          ) : (
            filteredEntries.map((entry) => {
              const isActive = entry.id === store.activeEntry?.id;
              const done = entry.tasks.filter((t) => t.done).length;
              return (
                <div
                  key={entry.id}
                  className={`group flex items-start gap-1 px-2.5 py-2 ${
                    isActive ? 'bg-[var(--theme-accent-soft)]' : 'hover:bg-[#F3F2F1]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => store.selectEntry(entry.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-1">
                      <FileText className="h-3 w-3 shrink-0 text-[#787A74]" />
                      <span
                        className={`min-w-0 flex-1 truncate text-xs font-medium ${
                          isActive ? 'text-[var(--theme-accent-ink)]' : 'text-[#252423]'
                        }`}
                      >
                        {entry.title || 'Без названия'}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[10px] text-[#787A74]">
                      {formatShortDate(entry.updatedAt)} ·{' '}
                      {entry.content.slice(0, 60) || 'Пустая запись'}
                    </div>
                    {(entry.tasks.length > 0 || entry.tags.length > 0) && (
                      <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-[#6B6D68]">
                        {entry.tasks.length > 0 && (
                          <span className="inline-flex items-center gap-0.5">
                            <CheckSquare className="h-2.5 w-2.5" />
                            {done}/{entry.tasks.length}
                          </span>
                        )}
                        {entry.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-[#EDEBE9] px-1.5 py-0.5 text-[9px]"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirmEntryId !== entry.id) {
                        setConfirmEntryId(entry.id);
                        return;
                      }
                      store.deleteEntry(entry.id);
                      setConfirmEntryId(null);
                    }}
                    onBlur={() => setConfirmEntryId(null)}
                    title={confirmEntryId === entry.id ? 'Нажмите ещё раз' : 'Удалить страницу'}
                    className={`rounded p-0.5 ${
                      confirmEntryId === entry.id
                        ? 'bg-[#B91C1C] text-white'
                        : 'text-[#B0B2AC] opacity-0 hover:text-[#B91C1C] group-hover:opacity-100'
                    }`}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Entry editor */}
      <div className="min-w-0 flex-1">
        {store.activeEntry ? (
          <DiaryEntryEditor
            entry={store.activeEntry}
            onUpdateEntry={store.updateEntry}
            onAddTask={store.addTask}
            onToggleTask={store.toggleTask}
            onDeleteTask={store.deleteTask}
            onAddAttachment={store.addAttachment}
            onDeleteAttachment={store.deleteAttachment}
            onAddDrawing={store.addDrawing}
            onDeleteDrawing={store.deleteDrawing}
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-white text-sm text-[#6B6D68]">
            Выберите или создайте страницу.
          </div>
        )}
      </div>
    </div>
  );
}
