import { FileText, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { DiaryStore } from '../hooks/useDiaryStore';

interface DiarySearchViewProps {
  store: DiaryStore;
  onOpenEntry: (entryId: string) => void;
}

function buildSnippet(text: string, query: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!query) return clean.slice(0, 140);
  const index = clean.toLowerCase().indexOf(query.toLowerCase());
  if (index < 0) return clean.slice(0, 140);
  const start = Math.max(0, index - 50);
  const end = Math.min(clean.length, index + query.length + 80);
  return `${start > 0 ? '…' : ''}${clean.slice(start, end)}${end < clean.length ? '…' : ''}`;
}

export function DiarySearchView({ store, onOpenEntry }: DiarySearchViewProps) {
  const [query, setQuery] = useState('');
  const [tagFilter, setTagFilter] = useState<string | null>(null);

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    for (const entry of store.workspace.entries) {
      for (const tag of entry.tags) tags.add(tag);
    }
    return Array.from(tags).sort((a, b) => a.localeCompare(b));
  }, [store.workspace.entries]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return store.workspace.entries
      .filter((entry) => {
        if (tagFilter && !entry.tags.includes(tagFilter)) return false;
        if (!q) return true;
        return (
          entry.title.toLowerCase().includes(q) ||
          entry.content.toLowerCase().includes(q) ||
          entry.tags.some((tag) => tag.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [store.workspace.entries, query, tagFilter]);

  return (
    <div className="h-full overflow-y-auto p-5 sm:p-7">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-xl font-semibold text-[#181917]">Поиск по дневнику</h1>
        <p className="mt-0.5 text-xs text-[#605E5C]">
          Ищем по заголовкам, содержимому и тегам всех записей.
        </p>

        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#787A74]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Введите запрос..."
            className="h-10 w-full rounded-lg border border-[#D2D0CE] bg-white pl-9 pr-3 text-sm focus:border-[var(--theme-accent)] focus:outline-none"
          />
        </div>

        {allTags.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-[#787A74]">Теги:</span>
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setTagFilter((prev) => (prev === tag ? null : tag))}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                  tagFilter === tag
                    ? 'border-[var(--theme-accent)] bg-[var(--theme-accent)] text-white'
                    : 'border-[#D2D0CE] bg-white text-[#605E5C] hover:border-[var(--theme-accent)]'
                }`}
              >
                #{tag}
              </button>
            ))}
            {tagFilter && (
              <button
                type="button"
                onClick={() => setTagFilter(null)}
                className="text-[11px] text-[#787A74] underline-offset-2 hover:underline"
              >
                сбросить
              </button>
            )}
          </div>
        )}

        <div className="mt-4 text-[11px] text-[#787A74] tabular-nums">
          Найдено: {results.length}
        </div>

        <div className="mt-2 space-y-1.5">
          {results.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => onOpenEntry(entry.id)}
              className="flex w-full items-start gap-2.5 rounded-lg border border-[#E1DFDD] bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[var(--theme-accent)] hover:bg-[#FAF9F8]"
            >
              <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[var(--theme-accent)]" />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="truncate text-sm font-semibold text-[#181917]">
                    {entry.title || 'Без названия'}
                  </span>
                  {entry.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-[var(--theme-accent-soft)] px-1.5 py-0.5 text-[9px] font-medium text-[var(--theme-accent-ink)]"
                    >
                      #{tag}
                    </span>
                  ))}
                </span>
                <span className="mt-0.5 block truncate text-[11px] text-[#6B6D68]">
                  {buildSnippet(entry.content, query.trim()) || 'Пустая запись'}
                </span>
              </span>
              <span className="shrink-0 text-[10px] tabular-nums text-[#9A9C96]">
                {new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(
                  new Date(entry.updatedAt)
                )}
              </span>
            </button>
          ))}
          {results.length === 0 && (
            <div className="rounded-lg border border-dashed border-[#D2D0CE] px-4 py-10 text-center text-xs text-[#6B6D68]">
              Ничего не найдено.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
