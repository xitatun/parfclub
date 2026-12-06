import {
  Check,
  Clock,
  FileText,
  History,
  Plus,
  Presentation,
  Redo2,
  RotateCcw,
  Search,
  Table2,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { DoskaStore } from '../hooks/useDoskaStore';
import type {
  DoskaAppKind,
  DoskaVersionMeta,
  DoskaWorkspace,
} from '../types';
import {
  getNextDoskaVersionCode,
  sheetMatchesVersion,
  slidesMatchesVersion,
  wordMatchesVersion,
} from '../utils/doskaStorage';

interface DoskaVersionHistoryPaneProps {
  open: boolean;
  onClose: () => void;
  store: DoskaStore;
  officeApp: DoskaAppKind;
  onNotice?: (msg: string) => void;
  activeTab?: 'versions' | 'session';
  onChangeTab?: (tab: 'versions' | 'session') => void;
}

function formatDateTime(ts: number): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts));
}

export function describeDoskaSessionStep(prevSnap: DoskaWorkspace, nextSnap: DoskaWorkspace): string {
  const wordDiff = nextSnap.wordDocs.find((d) => {
    const oldD = prevSnap.wordDocs.find((o) => o.id === d.id);
    return (
      !oldD ||
      oldD.title !== d.title ||
      oldD.contentHtml !== d.contentHtml ||
      oldD.pageSize !== d.pageSize ||
      (oldD.versions?.length ?? 0) !== (d.versions?.length ?? 0)
    );
  });
  if (wordDiff || nextSnap.wordDocs.length !== prevSnap.wordDocs.length) {
    return wordDiff ? `Word: «${wordDiff.title || 'Документ'}»` : 'Удаление документа Word';
  }

  const sheetDiff = nextSnap.sheetDocs.find((d) => {
    const oldD = prevSnap.sheetDocs.find((o) => o.id === d.id);
    return (
      !oldD ||
      oldD.title !== d.title ||
      JSON.stringify(oldD.sheets) !== JSON.stringify(d.sheets) ||
      (oldD.versions?.length ?? 0) !== (d.versions?.length ?? 0)
    );
  });
  if (sheetDiff || nextSnap.sheetDocs.length !== prevSnap.sheetDocs.length) {
    return sheetDiff ? `Excel: «${sheetDiff.title || 'Таблица'}»` : 'Удаление таблицы Excel';
  }

  const slidesDiff = nextSnap.slidesDocs.find((d) => {
    const oldD = prevSnap.slidesDocs.find((o) => o.id === d.id);
    return (
      !oldD ||
      oldD.title !== d.title ||
      oldD.theme !== d.theme ||
      JSON.stringify(oldD.slides) !== JSON.stringify(d.slides) ||
      (oldD.versions?.length ?? 0) !== (d.versions?.length ?? 0)
    );
  });
  if (slidesDiff || nextSnap.slidesDocs.length !== prevSnap.slidesDocs.length) {
    return slidesDiff
      ? `PowerPoint: «${slidesDiff.title || 'Презентация'}»`
      : 'Удаление презентации';
  }

  return 'Изменение документа';
}

export function DoskaVersionHistoryPane({
  open,
  onClose,
  store,
  officeApp,
  onNotice,
  activeTab,
  onChangeTab,
}: DoskaVersionHistoryPaneProps) {
  const [internalTab, setInternalTab] = useState<'versions' | 'session'>('versions');
  const currentTab = activeTab ?? internalTab;
  const setTab = (tab: 'versions' | 'session') => {
    setInternalTab(tab);
    onChangeTab?.(tab);
  };

  const [labelDraft, setLabelDraft] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [search, setSearch] = useState('');
  const [restoreConfirmId, setRestoreConfirmId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const activeDoc =
    officeApp === 'word'
      ? store.activeWordDoc
      : officeApp === 'excel'
        ? store.activeSheetDoc
        : store.activeSlidesDoc;

  const versions: DoskaVersionMeta[] = useMemo(() => {
    if (!activeDoc) return [];
    return activeDoc.versions ?? [];
  }, [activeDoc]);

  const latestVersion = versions[0] ?? null;
  const nextVersionCode = useMemo(() => getNextDoskaVersionCode(versions), [versions]);

  const hasUnsavedChanges = useMemo(() => {
    if (!activeDoc) return false;
    if (!latestVersion) return true;
    if (officeApp === 'word' && store.activeWordDoc) {
      const latestWordVer = store.activeWordDoc.versions?.[0];
      return latestWordVer ? !wordMatchesVersion(store.activeWordDoc, latestWordVer) : true;
    }
    if (officeApp === 'excel' && store.activeSheetDoc) {
      const latestSheetVer = store.activeSheetDoc.versions?.[0];
      return latestSheetVer ? !sheetMatchesVersion(store.activeSheetDoc, latestSheetVer) : true;
    }
    if (officeApp === 'powerpoint' && store.activeSlidesDoc) {
      const latestSlidesVer = store.activeSlidesDoc.versions?.[0];
      return latestSlidesVer ? !slidesMatchesVersion(store.activeSlidesDoc, latestSlidesVer) : true;
    }
    return false;
  }, [activeDoc, latestVersion, officeApp, store.activeWordDoc, store.activeSheetDoc, store.activeSlidesDoc]);

  const filteredVersions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return versions;
    return versions.filter(
      (v) =>
        v.versionCode.toLowerCase().includes(q) ||
        v.label.toLowerCase().includes(q) ||
        (v.note && v.note.toLowerCase().includes(q)) ||
        v.summary.toLowerCase().includes(q)
    );
  }, [versions, search]);

  if (!open) return null;

  const AppIcon =
    officeApp === 'word' ? FileText : officeApp === 'excel' ? Table2 : Presentation;

  const handleSaveSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDoc) return;
    let code: string | null = null;
    if (officeApp === 'word') {
      code = store.saveWordVersion(activeDoc.id, labelDraft, noteDraft);
    } else if (officeApp === 'excel') {
      code = store.saveSheetVersion(activeDoc.id, labelDraft, noteDraft);
    } else {
      code = store.saveSlidesVersion(activeDoc.id, labelDraft, noteDraft);
    }
    setLabelDraft('');
    setNoteDraft('');
    if (code) onNotice?.(`Версия ${code} сохранена локально`);
  };

  const applyRestore = (version: DoskaVersionMeta, saveCurrentFirst: boolean) => {
    if (!activeDoc) return;
    if (officeApp === 'word') {
      store.restoreWordVersion(activeDoc.id, version.id, saveCurrentFirst);
    } else if (officeApp === 'excel') {
      store.restoreSheetVersion(activeDoc.id, version.id, saveCurrentFirst);
    } else {
      store.restoreSlidesVersion(activeDoc.id, version.id, saveCurrentFirst);
    }
    setRestoreConfirmId(null);
    onNotice?.(`Документ откачен к версии ${version.versionCode}`);
  };

  const handleDeleteVersion = (versionId: string) => {
    if (!activeDoc) return;
    if (officeApp === 'word') store.deleteWordVersion(activeDoc.id, versionId);
    else if (officeApp === 'excel') store.deleteSheetVersion(activeDoc.id, versionId);
    else store.deleteSlidesVersion(activeDoc.id, versionId);
    setDeleteConfirmId(null);
  };

  return (
    <aside
      aria-label="История версий документа"
      className="print:hidden flex h-full w-full sm:w-[348px] shrink-0 flex-col border-l border-[#D2D0CE] bg-white text-[#252423]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#EDEBE9] px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <History className="h-4 w-4 shrink-0 text-[var(--theme-accent)]" />
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-[#181917]">История версий</h2>
            <div className="flex items-center gap-1.5 truncate text-[11px] text-[#605E5C] tabular-nums">
              <AppIcon className="h-3 w-3 shrink-0 text-[var(--theme-accent)]" />
              <span className="truncate">{activeDoc?.title || 'Нет документа'}</span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0">{versions.length} верс.</span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Закрыть панель истории"
          aria-label="Закрыть историю версий"
          className="rounded p-1 text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#181917] shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Mode Switcher: Saved Versions vs Live Undo/Redo Session */}
      <div className="grid grid-cols-2 gap-1 border-b border-[#EDEBE9] bg-[#F3F2F1] p-1.5">
        <button
          type="button"
          onClick={() => setTab('versions')}
          className={`inline-flex items-center justify-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
            currentTab === 'versions'
              ? 'bg-white text-[var(--theme-accent)] shadow-2xs font-semibold'
              : 'text-[#605E5C] hover:bg-white/60 hover:text-[#181917]'
          }`}
        >
          <History className="h-3.5 w-3.5 shrink-0" />
          <span>Версии файла</span>
          <span className="font-mono text-[10px] tabular-nums opacity-75">({versions.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('session')}
          className={`inline-flex items-center justify-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
            currentTab === 'session'
              ? 'bg-white text-[var(--theme-accent)] shadow-2xs font-semibold'
              : 'text-[#605E5C] hover:bg-white/60 hover:text-[#181917]'
          }`}
        >
          <Undo2 className="h-3.5 w-3.5 shrink-0" />
          <span>Сессия</span>
          <span className="font-mono text-[10px] tabular-nums opacity-75">
            ({store.undoCount}/{store.redoCount})
          </span>
        </button>
      </div>

      {currentTab === 'versions' ? (
        <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-3.5 py-3">
          {!activeDoc ? (
            <div className="rounded-lg border border-dashed border-[#D2D0CE] bg-[#FAF9F8] p-4 text-center text-xs text-[#605E5C]">
              Выберите или создайте документ, чтобы просматривать историю его версий.
            </div>
          ) : (
            <>
              {/* Current State Status */}
              <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-3 py-2 text-xs">
                {latestVersion ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#323130]">
                      {hasUnsavedChanges
                        ? `Есть изменения после ${latestVersion.versionCode}`
                        : `Совпадает с ${latestVersion.versionCode}`}
                    </span>
                    <span className="font-mono text-[10.5px] font-semibold text-[var(--theme-accent)] tabular-nums shrink-0">
                      {latestVersion.versionCode}
                    </span>
                  </div>
                ) : (
                  <p className="text-[11px] leading-relaxed text-[#605E5C]">
                    Снимков пока нет. Автосохранение создаёт контрольные точки каждые 3 минуты правки или можно сохранить вручную.
                  </p>
                )}
              </div>

              {/* Manual Snapshot Form */}
              <form
                onSubmit={handleSaveSnapshot}
                className="space-y-2 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#181917]">
                    Зафиксировать версию
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-[var(--theme-accent)] tabular-nums">
                    {nextVersionCode}
                  </span>
                </div>
                <input
                  type="text"
                  value={labelDraft}
                  onChange={(e) => setLabelDraft(e.target.value)}
                  placeholder={`Название (напр. ${nextVersionCode} — черновик сметы)`}
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#181917] placeholder:text-[#787A74] focus:border-[var(--theme-accent)] focus:outline-none"
                />
                <textarea
                  rows={2}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Комментарий к версии (необязательно)..."
                  className="w-full resize-y rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#181917] placeholder:text-[#787A74] focus:border-[var(--theme-accent)] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded bg-[var(--theme-accent)] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--theme-accent-hover)] whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Сохранить версию {nextVersionCode}</span>
                </button>
              </form>

              {/* Search Versions */}
              {versions.length > 2 && (
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787A74]" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Поиск по версиям и заметкам..."
                    className="h-8 w-full rounded border border-[#D2D0CE] bg-white pl-8 pr-2.5 text-xs text-[#181917] placeholder:text-[#787A74] focus:border-[var(--theme-accent)] focus:outline-none"
                  />
                </div>
              )}

              {/* Versions Timeline */}
              {filteredVersions.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#D2D0CE] bg-[#FAF9F8] p-4 text-center text-xs text-[#605E5C]">
                  {versions.length === 0
                    ? 'Сохранённых версий этого файла пока нет.'
                    : 'Ничего не найдено по запросу.'}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredVersions.map((ver) => {
                    const isRestoreConfirm = restoreConfirmId === ver.id;
                    const isDeleteConfirm = deleteConfirmId === ver.id;
                    const isMatchesCurrent =
                      officeApp === 'word' && store.activeWordDoc
                        ? wordMatchesVersion(
                            store.activeWordDoc,
                            ver as NonNullable<typeof store.activeWordDoc.versions>[number]
                          )
                        : officeApp === 'excel' && store.activeSheetDoc
                          ? sheetMatchesVersion(
                              store.activeSheetDoc,
                              ver as NonNullable<typeof store.activeSheetDoc.versions>[number]
                            )
                          : officeApp === 'powerpoint' && store.activeSlidesDoc
                            ? slidesMatchesVersion(
                                store.activeSlidesDoc,
                                ver as NonNullable<typeof store.activeSlidesDoc.versions>[number]
                              )
                            : false;

                    return (
                      <article
                        key={ver.id}
                        className="space-y-2 rounded-lg border border-[#E1DFDD] bg-white p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#605E5C] tabular-nums">
                              <span className="font-mono font-semibold text-[var(--theme-accent)]">
                                {ver.versionCode}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {formatDateTime(ver.createdAt)}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{ver.kind === 'auto' ? 'Авто' : 'Вручную'}</span>
                            </div>
                            <h3 className="mt-0.5 truncate text-xs font-semibold text-[#181917]">
                              {ver.label}
                            </h3>
                            <div className="mt-0.5 text-[11px] text-[#605E5C] tabular-nums">
                              {ver.summary}
                              {isMatchesCurrent ? ' · Текущее' : ''}
                            </div>
                          </div>

                          {isDeleteConfirm ? (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleDeleteVersion(ver.id)}
                                className="rounded bg-[#B91C1C] px-2 py-1 text-[10.5px] font-medium text-white hover:bg-[#991B1B]"
                              >
                                Удалить
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteConfirmId(null)}
                                className="rounded border border-[#D2D0CE] px-1.5 py-1 text-[10.5px] text-[#605E5C] hover:bg-[#F3F2F1]"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmId(ver.id)}
                              title="Удалить снимок версии"
                              className="rounded p-1 text-[#787A74] hover:bg-[#FEF2F2] hover:text-[#B91C1C] shrink-0"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        {ver.note && (
                          <p className="rounded bg-[#FAF9F8] px-2.5 py-1.5 text-[11px] leading-relaxed text-[#4B4D48]">
                            {ver.note}
                          </p>
                        )}

                        {isRestoreConfirm ? (
                          <div className="space-y-1.5 rounded border border-[#E1DFDD] bg-[#FAF9F8] p-2">
                            <p className="text-[11px] text-[#323130]">
                              Есть несохранённые правки. Зафиксировать текущее состояние перед откатом?
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => applyRestore(ver, true)}
                                className="inline-flex items-center gap-1 rounded bg-[var(--theme-accent)] px-2 py-1 text-[11px] font-medium text-white hover:bg-[var(--theme-accent-hover)] whitespace-nowrap"
                              >
                                <Check className="h-3 w-3" />
                                <span>Сохранить и откатить</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => applyRestore(ver, false)}
                                className="rounded border border-[#D2D0CE] bg-white px-2 py-1 text-[11px] font-medium text-[#323130] hover:bg-[#F3F2F1] whitespace-nowrap"
                              >
                                Только откатить
                              </button>
                              <button
                                type="button"
                                onClick={() => setRestoreConfirmId(null)}
                                className="px-1.5 py-1 text-[11px] text-[#605E5C] hover:text-[#181917]"
                              >
                                Отмена
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end">
                            <button
                              type="button"
                              disabled={isMatchesCurrent}
                              onClick={() => {
                                if (hasUnsavedChanges) setRestoreConfirmId(ver.id);
                                else applyRestore(ver, false);
                              }}
                              className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-[11px] font-medium text-[var(--theme-accent)] transition-colors hover:border-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)] disabled:cursor-default disabled:opacity-45 whitespace-nowrap"
                            >
                              <RotateCcw className="h-3 w-3" />
                              <span>{isMatchesCurrent ? 'Активная версия' : 'Откатиться'}</span>
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        /* Session Undo / Redo Timeline */
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3.5 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#605E5C] tabular-nums">
              Отмена: {store.undoCount} · Возврат: {store.redoCount}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                disabled={!store.canUndo}
                onClick={store.undo}
                className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 py-1 text-[11px] font-medium text-[#323130] hover:bg-[#F3F2F1] disabled:opacity-40 whitespace-nowrap"
              >
                <Undo2 className="h-3 w-3" />
                <span>Отменить</span>
              </button>
              <button
                type="button"
                disabled={!store.canRedo}
                onClick={store.redo}
                className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 py-1 text-[11px] font-medium text-[#323130] hover:bg-[#F3F2F1] disabled:opacity-40 whitespace-nowrap"
              >
                <Redo2 className="h-3 w-3" />
                <span>Повторить</span>
              </button>
            </div>
          </div>

          {store.pastStates.length === 0 && store.futureStates.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#D2D0CE] bg-[#FAF9F8] p-4 text-center text-xs leading-relaxed text-[#605E5C]">
              В текущей сессии правок ещё не было. Любые изменения текста, ячеек таблиц и слайдов появятся здесь для быстрого отката по шагам.
            </div>
          ) : (
            <div className="space-y-1.5">
              {store.futureStates.map((snap, fIdx) => {
                const prevSnap = fIdx === 0 ? store.workspace : store.futureStates[fIdx - 1];
                const label = describeDoskaSessionStep(prevSnap, snap);
                return (
                  <button
                    key={`future-${fIdx}`}
                    type="button"
                    onClick={() => store.jumpToFuture(fIdx)}
                    className="flex w-full items-center justify-between gap-2 rounded border border-[#E1DFDD] bg-[#FAF9F8] px-2.5 py-1.5 text-left text-[11px] text-[#605E5C] transition-colors hover:border-[var(--theme-accent)] hover:bg-white hover:text-[#181917]"
                  >
                    <span className="truncate">↪ {label}</span>
                    <span className="shrink-0 font-mono text-[10px] text-[var(--theme-accent)]">
                      Вернуть
                    </span>
                  </button>
                );
              })}

              <div className="flex items-center justify-between rounded bg-[var(--theme-accent-soft)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--theme-accent)]">
                <span>● Текущее состояние</span>
                <span className="font-mono text-[10px]">Активно</span>
              </div>

              {[...store.pastStates].reverse().map((snap, revIdx) => {
                const actualPastIdx = store.pastStates.length - 1 - revIdx;
                const nextSnap =
                  actualPastIdx === store.pastStates.length - 1
                    ? store.workspace
                    : store.pastStates[actualPastIdx + 1];
                const label = describeDoskaSessionStep(snap, nextSnap);
                return (
                  <button
                    key={`past-${actualPastIdx}`}
                    type="button"
                    onClick={() => store.jumpToPast(actualPastIdx)}
                    className="flex w-full items-center justify-between gap-2 rounded border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-left text-[11px] text-[#323130] transition-colors hover:border-[var(--theme-accent)] hover:bg-[#FAF9F8]"
                  >
                    <span className="truncate tabular-nums">
                      #{actualPastIdx + 1} · {label}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-[var(--theme-accent)]">
                      Откатить
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
