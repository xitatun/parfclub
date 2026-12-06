import { useCallback, useEffect, useMemo, useState } from 'react';
import { useUndoRedo } from '../../hooks/useUndoRedo';
import type {
  DiaryAttachment,
  DiaryBoardCard,
  DiaryDrawing,
  DiaryEntry,
  DiaryEntryVersion,
  DiarySection,
  DiaryTask,
  DiaryTaskList,
  DiaryWorkspace,
} from '../types';
import {
  buildDiaryEntrySnapshot,
  capDiaryEntryVersions,
  createDefaultDiaryWorkspace,
  createDiaryEntry,
  createDiaryId,
  DIARY_SECTION_COLORS,
  entryMatchesVersion,
  getNextDiaryVersionCode,
  loadDiaryWorkspace,
  saveDiaryWorkspace,
  summarizeDiaryEntry,
} from '../utils/diaryStorage';

export type DiarySaveState = {
  status: 'saved' | 'saving' | 'error';
  at: number | null;
};

const AUTO_ENTRY_VERSION_INTERVAL_MS = 3 * 60 * 1000;

function maybeAppendAutoEntryVersion(entry: DiaryEntry, now: number): DiaryEntryVersion[] {
  const existing = entry.versions ?? [];
  const latest = existing[0];
  if (latest) {
    if (now - latest.createdAt < AUTO_ENTRY_VERSION_INTERVAL_MS) return existing;
    if (entryMatchesVersion(entry, latest)) return existing;
  } else {
    const hasContent = Boolean(entry.content.trim() || entry.title.trim());
    if (!hasContent) return existing;
  }
  const nextVer: DiaryEntryVersion = {
    id: createDiaryId('ver'),
    versionCode: getNextDiaryVersionCode(existing),
    createdAt: now,
    label: latest ? 'Автосохранение' : 'Исходная версия',
    kind: 'auto',
    summary: summarizeDiaryEntry(entry),
    snapshot: buildDiaryEntrySnapshot(entry),
  };
  return capDiaryEntryVersions([nextVer, ...existing]);
}

export function useDiaryStore() {
  const {
    state: workspace,
    setState: setWorkspace,
    setSilent: setWorkspaceSilent,
    undo,
    redo,
    jumpToPast,
    jumpToFuture,
    resetHistory,
    canUndo,
    canRedo,
    undoCount,
    redoCount,
    pastStates,
    futureStates,
  } = useUndoRedo<DiaryWorkspace>(loadDiaryWorkspace(), 50);

  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<DiarySaveState>({
    status: 'saved',
    at: null,
  });

  useEffect(() => {
    setSaveState((prev) => (prev.status === 'saving' ? prev : { ...prev, status: 'saving' }));
    const timer = window.setTimeout(() => {
      const result = saveDiaryWorkspace(workspace);
      setSaveError(result.ok ? null : result.error ?? 'Ошибка сохранения');
      setSaveState({
        status: result.ok ? 'saved' : 'error',
        at: Date.now(),
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [workspace]);

  const activeSection = useMemo(
    () =>
      workspace.sections.find((s) => s.id === workspace.activeSectionId) ??
      workspace.sections[0] ??
      null,
    [workspace.sections, workspace.activeSectionId]
  );

  const activeEntry = useMemo(
    () => workspace.entries.find((e) => e.id === workspace.activeEntryId) ?? null,
    [workspace.entries, workspace.activeEntryId]
  );

  const entriesOfActiveSection = useMemo(
    () => workspace.entries.filter((e) => e.sectionId === activeSection?.id),
    [workspace.entries, activeSection]
  );

  const selectSection = useCallback(
    (sectionId: string) => {
      setWorkspaceSilent((prev) => {
        const firstEntry = prev.entries.find((e) => e.sectionId === sectionId);
        return { ...prev, activeSectionId: sectionId, activeEntryId: firstEntry?.id ?? null };
      });
    },
    [setWorkspaceSilent]
  );

  const selectEntry = useCallback(
    (entryId: string) => {
      setWorkspaceSilent((prev) => {
        const entry = prev.entries.find((e) => e.id === entryId);
        return {
          ...prev,
          activeEntryId: entryId,
          activeSectionId: entry?.sectionId ?? prev.activeSectionId,
        };
      });
    },
    [setWorkspaceSilent]
  );

  const addSection = useCallback(
    (notebookId?: string, options?: { name?: string; color?: string }) => {
      setWorkspace((prev) => {
        const targetNotebookId = notebookId ?? prev.notebooks[0]?.id;
        if (!targetNotebookId) return prev;
        const section: DiarySection = {
          id: createDiaryId('section'),
          notebookId: targetNotebookId,
          name: options?.name?.trim() || `Раздел ${prev.sections.length + 1}`,
          color:
            options?.color ||
            DIARY_SECTION_COLORS[prev.sections.length % DIARY_SECTION_COLORS.length],
        };
        const entry = createDiaryEntry(section.id);
        return {
          ...prev,
          sections: [...prev.sections, section],
          entries: [entry, ...prev.entries],
          activeSectionId: section.id,
          activeEntryId: entry.id,
        };
      });
    },
    [setWorkspace]
  );

  const addNotebook = useCallback(() => {
    setWorkspace((prev) => {
      const notebook = {
        id: createDiaryId('notebook'),
        name: `Записная книжка ${prev.notebooks.length + 1}`,
      };
      const section: DiarySection = {
        id: createDiaryId('section'),
        notebookId: notebook.id,
        name: 'Раздел 1',
        color: DIARY_SECTION_COLORS[prev.sections.length % DIARY_SECTION_COLORS.length],
      };
      const entry = createDiaryEntry(section.id);
      return {
        ...prev,
        notebooks: [...prev.notebooks, notebook],
        sections: [...prev.sections, section],
        entries: [entry, ...prev.entries],
        activeSectionId: section.id,
        activeEntryId: entry.id,
      };
    });
  }, [setWorkspace]);

  const updateNotebook = useCallback(
    (notebookId: string, name: string) => {
      setWorkspace((prev) => ({
        ...prev,
        notebooks: prev.notebooks.map((n) => (n.id === notebookId ? { ...n, name } : n)),
      }));
    },
    [setWorkspace]
  );

  const deleteNotebook = useCallback(
    (notebookId: string) => {
      setWorkspace((prev) => {
        if (prev.notebooks.length <= 1) return prev;
        const remaining = prev.notebooks.filter((n) => n.id !== notebookId);
        const fallback = remaining[0];
        const sections = prev.sections.map((s) =>
          s.notebookId === notebookId ? { ...s, notebookId: fallback.id } : s
        );
        return { ...prev, notebooks: remaining, sections };
      });
    },
    [setWorkspace]
  );

  const setQuickNote = useCallback(
    (text: string) => {
      setWorkspace((prev) => ({ ...prev, quickNote: text }), 'diary-quick-note');
    },
    [setWorkspace]
  );

  const replaceWorkspace = useCallback(
    (next: DiaryWorkspace) => {
      resetHistory(next);
    },
    [resetHistory]
  );

  const resetWorkspace = useCallback(() => {
    resetHistory(createDefaultDiaryWorkspace());
  }, [resetHistory]);

  const updateSection = useCallback(
    (sectionId: string, patch: Partial<DiarySection>) => {
      setWorkspace((prev) => ({
        ...prev,
        sections: prev.sections.map((s) => (s.id === sectionId ? { ...s, ...patch } : s)),
      }));
    },
    [setWorkspace]
  );

  const deleteSection = useCallback(
    (sectionId: string) => {
      setWorkspace((prev) => {
        if (prev.sections.length <= 1) return prev;
        const remaining = prev.sections.filter((s) => s.id !== sectionId);
        const fallback = remaining[0];
        const entries = prev.entries.map((e) =>
          e.sectionId === sectionId ? { ...e, sectionId: fallback.id } : e
        );
        return {
          ...prev,
          sections: remaining,
          entries,
          activeSectionId: prev.activeSectionId === sectionId ? fallback.id : prev.activeSectionId,
        };
      });
    },
    [setWorkspace]
  );

  const addEntry = useCallback(
    (sectionId?: string) => {
      setWorkspace((prev) => {
        const targetSectionId = sectionId ?? prev.activeSectionId ?? prev.sections[0]?.id;
        if (!targetSectionId) return prev;
        const entry = createDiaryEntry(targetSectionId);
        return {
          ...prev,
          entries: [entry, ...prev.entries],
          activeSectionId: targetSectionId,
          activeEntryId: entry.id,
        };
      });
    },
    [setWorkspace]
  );

  const updateEntry = useCallback(
    (
      entryId: string,
      updater: (entry: DiaryEntry) => DiaryEntry,
      options?: { coalesce?: boolean }
    ) => {
      const shouldCoalesce = options?.coalesce !== false;
      setWorkspace(
        (prev) => ({
          ...prev,
          entries: prev.entries.map((entry) => {
            if (entry.id !== entryId) return entry;
            const now = Date.now();
            const versions = maybeAppendAutoEntryVersion(entry, now);
            return { ...updater(entry), versions, updatedAt: now };
          }),
        }),
        shouldCoalesce ? `diary-entry-${entryId}` : undefined
      );
    },
    [setWorkspace]
  );

  const duplicateEntry = useCallback(
    (entryId: string) => {
      setWorkspace((prev) => {
        const source = prev.entries.find((e) => e.id === entryId);
        if (!source) return prev;
        const now = Date.now();
        const copy: DiaryEntry = {
          ...source,
          id: createDiaryId('entry'),
          title: source.title ? `${source.title} (копия)` : 'Копия страницы',
          pinned: false,
          createdAt: now,
          updatedAt: now,
          tasks: source.tasks.map((t) => ({ ...t, id: createDiaryId('task') })),
          annotations: source.annotations.map((a) => ({ ...a, id: createDiaryId('stroke') })),
          attachments: [],
          drawings: source.drawings.map((d) => ({ ...d, id: createDiaryId('drawing') })),
          versions: [],
        };
        return {
          ...prev,
          entries: [copy, ...prev.entries],
          activeSectionId: copy.sectionId,
          activeEntryId: copy.id,
        };
      });
    },
    [setWorkspace]
  );

  const deleteEntry = useCallback(
    (entryId: string) => {
      setWorkspace((prev) => {
        const remaining = prev.entries.filter((e) => e.id !== entryId);
        const nextForSection = remaining.find((e) => e.sectionId === prev.activeSectionId);
        return {
          ...prev,
          entries: remaining,
          activeEntryId:
            prev.activeEntryId === entryId ? nextForSection?.id ?? null : prev.activeEntryId,
        };
      });
    },
    [setWorkspace]
  );

  const saveEntryVersion = useCallback(
    (entryId: string, label?: string, note?: string): string | null => {
      let createdCode: string | null = null;
      setWorkspace((prev) => ({
        ...prev,
        entries: prev.entries.map((entry) => {
          if (entry.id !== entryId) return entry;
          const existing = entry.versions ?? [];
          const versionCode = getNextDiaryVersionCode(existing);
          createdCode = versionCode;
          const ver: DiaryEntryVersion = {
            id: createDiaryId('ver'),
            versionCode,
            createdAt: Date.now(),
            label:
              label?.trim() ||
              (existing.length === 0 ? 'Исходная версия' : `Версия ${versionCode}`),
            ...(note?.trim() ? { note: note.trim() } : {}),
            kind: 'manual',
            summary: summarizeDiaryEntry(entry),
            snapshot: buildDiaryEntrySnapshot(entry),
          };
          return {
            ...entry,
            versions: capDiaryEntryVersions([ver, ...existing]),
          };
        }),
      }));
      return createdCode;
    },
    [setWorkspace]
  );

  const restoreEntryVersion = useCallback(
    (entryId: string, versionId: string, saveCurrentFirst = true) => {
      setWorkspace((prev) => {
        let nextActiveSectionId = prev.activeSectionId;
        const nextEntries = prev.entries.map((entry) => {
          if (entry.id !== entryId) return entry;
          const existing = entry.versions ?? [];
          const target = existing.find((v) => v.id === versionId);
          if (!target) return entry;
          let nextVersions = [...existing];
          const latest = nextVersions[0];
          const differsFromLatest = !latest || !entryMatchesVersion(entry, latest);
          if (saveCurrentFirst && differsFromLatest && !entryMatchesVersion(entry, target)) {
            const autoCode = getNextDiaryVersionCode(nextVersions);
            nextVersions = capDiaryEntryVersions([
              {
                id: createDiaryId('ver'),
                versionCode: autoCode,
                createdAt: Date.now(),
                label: `Автосохранение перед откатом к ${target.versionCode}`,
                kind: 'auto',
                summary: summarizeDiaryEntry(entry),
                snapshot: buildDiaryEntrySnapshot(entry),
              },
              ...nextVersions,
            ]);
          }
          const validSectionId = prev.sections.some((s) => s.id === target.snapshot.sectionId)
            ? target.snapshot.sectionId
            : entry.sectionId;
          if (prev.activeEntryId === entryId) {
            nextActiveSectionId = validSectionId;
          }
          return {
            ...entry,
            sectionId: validSectionId,
            title: target.snapshot.title,
            content: target.snapshot.content,
            contentHtml: target.snapshot.contentHtml,
            tags: [...target.snapshot.tags],
            tasks: structuredClone(target.snapshot.tasks),
            updatedAt: Date.now(),
            versions: nextVersions,
          };
        });
        return {
          ...prev,
          entries: nextEntries,
          activeSectionId: nextActiveSectionId,
        };
      });
    },
    [setWorkspace]
  );

  const deleteEntryVersion = useCallback(
    (entryId: string, versionId: string) => {
      setWorkspace((prev) => ({
        ...prev,
        entries: prev.entries.map((entry) =>
          entry.id === entryId
            ? { ...entry, versions: (entry.versions ?? []).filter((v) => v.id !== versionId) }
            : entry
        ),
      }));
    },
    [setWorkspace]
  );

  const addTask = useCallback(
    (entryId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      updateEntry(
        entryId,
        (entry) => ({
          ...entry,
          tasks: [
            ...entry.tasks,
            { id: createDiaryId('task'), text: trimmed, done: false, createdAt: Date.now() },
          ],
        }),
        { coalesce: false }
      );
    },
    [updateEntry]
  );

  const toggleTask = useCallback(
    (entryId: string, taskId: string) => {
      updateEntry(
        entryId,
        (entry) => ({
          ...entry,
          tasks: entry.tasks.map((task) =>
            task.id === taskId ? { ...task, done: !task.done } : task
          ),
        }),
        { coalesce: false }
      );
    },
    [updateEntry]
  );

  const updateTask = useCallback(
    (entryId: string, taskId: string, patch: Partial<DiaryTask>) => {
      updateEntry(
        entryId,
        (entry) => ({
          ...entry,
          tasks: entry.tasks.map((task) => (task.id === taskId ? { ...task, ...patch } : task)),
        }),
        { coalesce: false }
      );
    },
    [updateEntry]
  );

  const deleteTask = useCallback(
    (entryId: string, taskId: string) => {
      updateEntry(
        entryId,
        (entry) => ({
          ...entry,
          tasks: entry.tasks.filter((task) => task.id !== taskId),
        }),
        { coalesce: false }
      );
    },
    [updateEntry]
  );

  const addQuickTask = useCallback(
    (
      text: string,
      options?: Partial<Pick<DiaryTask, 'important' | 'myDayDate' | 'dueDate' | 'listId'>>
    ) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      setWorkspace((prev) => ({
        ...prev,
        quickTasks: [
          {
            id: createDiaryId('task'),
            text: trimmed,
            done: false,
            createdAt: Date.now(),
            ...(options?.important ? { important: true } : {}),
            ...(options?.myDayDate ? { myDayDate: options.myDayDate } : {}),
            ...(options?.dueDate ? { dueDate: options.dueDate } : {}),
            ...(options?.listId ? { listId: options.listId } : {}),
          },
          ...prev.quickTasks,
        ],
      }));
    },
    [setWorkspace]
  );

  const toggleQuickTask = useCallback(
    (taskId: string) => {
      setWorkspace((prev) => ({
        ...prev,
        quickTasks: prev.quickTasks.map((task) =>
          task.id === taskId ? { ...task, done: !task.done } : task
        ),
      }));
    },
    [setWorkspace]
  );

  const updateQuickTask = useCallback(
    (taskId: string, patch: Partial<DiaryTask>) => {
      setWorkspace((prev) => ({
        ...prev,
        quickTasks: prev.quickTasks.map((task) =>
          task.id === taskId ? { ...task, ...patch } : task
        ),
      }));
    },
    [setWorkspace]
  );

  const deleteQuickTask = useCallback(
    (taskId: string) => {
      setWorkspace((prev) => ({
        ...prev,
        quickTasks: prev.quickTasks.filter((task) => task.id !== taskId),
      }));
    },
    [setWorkspace]
  );

  const addTaskList = useCallback(
    (name: string, color?: string): DiaryTaskList | null => {
      const trimmed = name.trim();
      if (!trimmed) return null;
      const nextList: DiaryTaskList = {
        id: createDiaryId('list'),
        name: trimmed,
        color:
          color || DIARY_SECTION_COLORS[Math.floor(Math.random() * DIARY_SECTION_COLORS.length)],
      };
      setWorkspace((prev) => ({
        ...prev,
        taskLists: [...(prev.taskLists ?? []), nextList],
      }));
      return nextList;
    },
    [setWorkspace]
  );

  const renameTaskList = useCallback(
    (listId: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      setWorkspace((prev) => ({
        ...prev,
        taskLists: (prev.taskLists ?? []).map((list) =>
          list.id === listId ? { ...list, name: trimmed } : list
        ),
      }));
    },
    [setWorkspace]
  );

  const deleteTaskList = useCallback(
    (listId: string) => {
      setWorkspace((prev) => ({
        ...prev,
        taskLists: (prev.taskLists ?? []).filter((list) => list.id !== listId),
        quickTasks: prev.quickTasks.map((task) =>
          task.listId === listId ? { ...task, listId: undefined } : task
        ),
      }));
    },
    [setWorkspace]
  );

  const addAttachment = useCallback(
    (entryId: string, attachment: DiaryAttachment) => {
      updateEntry(
        entryId,
        (entry) => ({
          ...entry,
          attachments: [...entry.attachments, attachment],
        }),
        { coalesce: false }
      );
    },
    [updateEntry]
  );

  const deleteAttachment = useCallback(
    (entryId: string, attachmentId: string) => {
      updateEntry(
        entryId,
        (entry) => ({
          ...entry,
          attachments: entry.attachments.filter((a) => a.id !== attachmentId),
        }),
        { coalesce: false }
      );
    },
    [updateEntry]
  );

  const addDrawing = useCallback(
    (entryId: string, drawing: DiaryDrawing) => {
      updateEntry(
        entryId,
        (entry) => ({
          ...entry,
          drawings: [...entry.drawings, drawing],
        }),
        { coalesce: false }
      );
    },
    [updateEntry]
  );

  const deleteDrawing = useCallback(
    (entryId: string, drawingId: string) => {
      updateEntry(
        entryId,
        (entry) => ({
          ...entry,
          drawings: entry.drawings.filter((d) => d.id !== drawingId),
        }),
        { coalesce: false }
      );
    },
    [updateEntry]
  );

  const addBoardCard = useCallback(
    (card: DiaryBoardCard) => {
      setWorkspace((prev) => ({ ...prev, boardCards: [...prev.boardCards, card] }));
    },
    [setWorkspace]
  );

  const updateBoardCard = useCallback(
    (cardId: string, patch: Partial<DiaryBoardCard>) => {
      setWorkspace((prev) => ({
        ...prev,
        boardCards: prev.boardCards.map((card) =>
          card.id === cardId ? { ...card, ...patch } : card
        ),
      }));
    },
    [setWorkspace]
  );

  const deleteBoardCard = useCallback(
    (cardId: string) => {
      setWorkspace((prev) => ({
        ...prev,
        boardCards: prev.boardCards.filter((card) => card.id !== cardId),
      }));
    },
    [setWorkspace]
  );

  return {
    workspace,
    saveError,
    saveState,
    undo,
    redo,
    jumpToPast,
    jumpToFuture,
    canUndo,
    canRedo,
    undoCount,
    redoCount,
    pastStates,
    futureStates,
    activeSection,
    activeEntry,
    entriesOfActiveSection,
    selectSection,
    selectEntry,
    addSection,
    addNotebook,
    updateNotebook,
    deleteNotebook,
    setQuickNote,
    replaceWorkspace,
    resetWorkspace,
    updateSection,
    deleteSection,
    addEntry,
    duplicateEntry,
    updateEntry,
    deleteEntry,
    saveEntryVersion,
    restoreEntryVersion,
    deleteEntryVersion,
    addTask,
    toggleTask,
    updateTask,
    deleteTask,
    addQuickTask,
    toggleQuickTask,
    updateQuickTask,
    deleteQuickTask,
    addTaskList,
    renameTaskList,
    deleteTaskList,
    addAttachment,
    deleteAttachment,
    addDrawing,
    deleteDrawing,
    addBoardCard,
    updateBoardCard,
    deleteBoardCard,
  };
}

export type DiaryStore = ReturnType<typeof useDiaryStore>;
