import { CheckSquare, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { DiaryStore } from '../hooks/useDiaryStore';

interface DiaryTasksViewProps {
  store: DiaryStore;
  onOpenEntry: (entryId: string) => void;
}

export function DiaryTasksView({ store, onOpenEntry }: DiaryTasksViewProps) {
  const [quickDraft, setQuickDraft] = useState('');

  const entriesWithTasks = store.workspace.entries.filter((entry) => entry.tasks.length > 0);
  const totalTasks =
    entriesWithTasks.reduce((sum, entry) => sum + entry.tasks.length, 0) +
    store.workspace.quickTasks.length;
  const doneTasks =
    entriesWithTasks.reduce(
      (sum, entry) => sum + entry.tasks.filter((task) => task.done).length,
      0
    ) + store.workspace.quickTasks.filter((task) => task.done).length;

  const handleAddQuick = () => {
    if (!quickDraft.trim()) return;
    store.addQuickTask(quickDraft);
    setQuickDraft('');
  };

  return (
    <div className="h-full overflow-y-auto p-5 sm:p-7">
      <div className="mx-auto max-w-3xl space-y-5">
        <header>
          <h1 className="text-xl font-semibold text-[#181917]">Задачи</h1>
          <p className="mt-0.5 text-xs text-[#605E5C] tabular-nums">
            Всего: {totalTasks} · Выполнено: {doneTasks}
          </p>
        </header>

        <section className="rounded-xl border border-[#E1DFDD] bg-white p-5">
          <h2 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6B6D68]">
            <CheckSquare className="h-3.5 w-3.5" />
            Быстрые задачи
          </h2>
          <div className="mt-2 flex items-center gap-1.5">
            <input
              value={quickDraft}
              onChange={(e) => setQuickDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddQuick();
                }
              }}
              placeholder="Новая задача..."
              className="h-8 min-w-0 flex-1 rounded border border-[#D2D0CE] px-2 text-xs focus:border-[var(--theme-accent)] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddQuick}
              className="inline-flex h-8 items-center gap-1 rounded bg-[var(--theme-accent)] px-2.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
            >
              <Plus className="h-3 w-3" />
              Добавить
            </button>
          </div>

          <div className="mt-2 space-y-0.5">
            {store.workspace.quickTasks.length === 0 ? (
              <p className="text-[11px] text-[#8B8D87]">Пока нет быстрых задач.</p>
            ) : (
              store.workspace.quickTasks.map((task) => (
                <div
                  key={task.id}
                  className="group flex items-center gap-2 rounded px-1.5 py-1 hover:bg-[#FAF9F8]"
                >
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() => store.toggleQuickTask(task.id)}
                    className="h-3.5 w-3.5 accent-[var(--theme-accent)]"
                  />
                  <span
                    className={`min-w-0 flex-1 truncate text-sm ${
                      task.done ? 'text-[#9A9C96] line-through' : 'text-[#252423]'
                    }`}
                  >
                    {task.text}
                  </span>
                  <button
                    type="button"
                    onClick={() => store.deleteQuickTask(task.id)}
                    className="rounded p-0.5 text-[#B0B2AC] opacity-0 hover:text-[#B91C1C] group-hover:opacity-100"
                    aria-label="Удалить задачу"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6B6D68]">
            Задачи из записей
          </h2>
          {entriesWithTasks.length === 0 ? (
            <div className="rounded-xl border border-[#E1DFDD] bg-white px-4 py-8 text-center text-xs text-[#6B6D68]">
              В записях пока нет задач.
            </div>
          ) : (
            entriesWithTasks.map((entry) => (
              <div key={entry.id} className="rounded-xl border border-[#E1DFDD] bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenEntry(entry.id)}
                    className="inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold text-[#181917] hover:text-[var(--theme-accent)]"
                  >
                    <span className="truncate">{entry.title || 'Без названия'}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </button>
                  <span className="shrink-0 text-[10px] text-[#787A74] tabular-nums">
                    {entry.tasks.filter((t) => t.done).length}/{entry.tasks.length}
                  </span>
                </div>
                <div className="mt-1.5 space-y-0.5">
                  {entry.tasks.map((task) => (
                    <div
                      key={task.id}
                      className="group flex items-center gap-2 rounded px-1.5 py-1 hover:bg-[#FAF9F8]"
                    >
                      <input
                        type="checkbox"
                        checked={task.done}
                        onChange={() => store.toggleTask(entry.id, task.id)}
                        className="h-3.5 w-3.5 accent-[var(--theme-accent)]"
                      />
                      <span
                        className={`min-w-0 flex-1 truncate text-sm ${
                          task.done ? 'text-[#9A9C96] line-through' : 'text-[#252423]'
                        }`}
                      >
                        {task.text}
                      </span>
                      <button
                        type="button"
                        onClick={() => store.deleteTask(entry.id, task.id)}
                        className="rounded p-0.5 text-[#B0B2AC] opacity-0 hover:text-[#B91C1C] group-hover:opacity-100"
                        aria-label="Удалить задачу"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
