import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  DiaryAttachment,
  DiaryBoardCard,
  DiaryDrawing,
  DiaryEntry,
  DiarySection,
  DiaryTask,
  DiaryWorkspace,
} from '../types';
import {
  createDefaultDiaryWorkspace,
  createDiaryEntry,
  createDiaryId,
  DIARY_SECTION_COLORS,
  loadDiaryWorkspace,
  saveDiaryWorkspace,
} from '../utils/diaryStorage';

export type DiarySaveState = {
  status: 'saved' | 'saving' | 'error';
  at: number | null;
};

export function useDiaryStore() {
  const [workspace, setWorkspace] = useState<DiaryWorkspace>(loadDiaryWorkspace);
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

  const selectSection = useCallback((sectionId: string) => {
    setWorkspace((prev) => {
      const firstEntry = prev.entries.find((e) => e.sectionId === sectionId);
      return { ...prev, activeSectionId: sectionId, activeEntryId: firstEntry?.id ?? null };
    });
  }, []);

  const selectEntry = useCallback((entryId: string) => {
    setWorkspace((prev) => {
      const entry = prev.entries.find((e) => e.id === entryId);
      return {
        ...prev,
        activeEntryId: entryId,
        activeSectionId: entry?.sectionId ?? prev.activeSectionId,
      };
    });
  }, []);

  const addSection = useCallback((notebookId?: string) => {
    setWorkspace((prev) => {
      const targetNotebookId = notebookId ?? prev.notebooks[0]?.id;
      if (!targetNotebookId) return prev;
      const section: DiarySection = {
        id: createDiaryId('section'),
        notebookId: targetNotebookId,
        name: `Раздел ${prev.sections.length + 1}`,
        color: DIARY_SECTION_COLORS[prev.sections.length % DIARY_SECTION_COLORS.length],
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
  }, []);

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
  }, []);

  const updateNotebook = useCallback((notebookId: string, name: string) => {
    setWorkspace((prev) => ({
      ...prev,
      notebooks: prev.notebooks.map((n) => (n.id === notebookId ? { ...n, name } : n)),
    }));
  }, []);

  const deleteNotebook = useCallback((notebookId: string) => {
    setWorkspace((prev) => {
      if (prev.notebooks.length <= 1) return prev;
      const remaining = prev.notebooks.filter((n) => n.id !== notebookId);
      const fallback = remaining[0];
      const sections = prev.sections.map((s) =>
        s.notebookId === notebookId ? { ...s, notebookId: fallback.id } : s
      );
      return { ...prev, notebooks: remaining, sections };
    });
  }, []);

  const setQuickNote = useCallback((text: string) => {
    setWorkspace((prev) => ({ ...prev, quickNote: text }));
  }, []);

  const replaceWorkspace = useCallback((next: DiaryWorkspace) => {
    setWorkspace(next);
  }, []);

  const resetWorkspace = useCallback(() => {
    setWorkspace(createDefaultDiaryWorkspace());
  }, []);

  const updateSection = useCallback((sectionId: string, patch: Partial<DiarySection>) => {
    setWorkspace((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === sectionId ? { ...s, ...patch } : s)),
    }));
  }, []);

  const deleteSection = useCallback((sectionId: string) => {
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
  }, []);

  const addEntry = useCallback((sectionId?: string) => {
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
  }, []);

  const updateEntry = useCallback(
    (entryId: string, updater: (entry: DiaryEntry) => DiaryEntry) => {
      setWorkspace((prev) => ({
        ...prev,
        entries: prev.entries.map((entry) =>
          entry.id === entryId ? { ...updater(entry), updatedAt: Date.now() } : entry
        ),
      }));
    },
    []
  );

  const deleteEntry = useCallback((entryId: string) => {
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
  }, []);

  const addTask = useCallback(
    (entryId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      updateEntry(entryId, (entry) => ({
        ...entry,
        tasks: [
          ...entry.tasks,
          { id: createDiaryId('task'), text: trimmed, done: false, createdAt: Date.now() },
        ],
      }));
    },
    [updateEntry]
  );

  const toggleTask = useCallback(
    (entryId: string, taskId: string) => {
      updateEntry(entryId, (entry) => ({
        ...entry,
        tasks: entry.tasks.map((task) =>
          task.id === taskId ? { ...task, done: !task.done } : task
        ),
      }));
    },
    [updateEntry]
  );

  const deleteTask = useCallback(
    (entryId: string, taskId: string) => {
      updateEntry(entryId, (entry) => ({
        ...entry,
        tasks: entry.tasks.filter((task) => task.id !== taskId),
      }));
    },
    [updateEntry]
  );

  const addQuickTask = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setWorkspace((prev) => ({
      ...prev,
      quickTasks: [
        ...prev.quickTasks,
        { id: createDiaryId('task'), text: trimmed, done: false, createdAt: Date.now() },
      ],
    }));
  }, []);

  const toggleQuickTask = useCallback((taskId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      quickTasks: prev.quickTasks.map((task) =>
        task.id === taskId ? { ...task, done: !task.done } : task
      ),
    }));
  }, []);

  const deleteQuickTask = useCallback((taskId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      quickTasks: prev.quickTasks.filter((task) => task.id !== taskId),
    }));
  }, []);

  const addAttachment = useCallback(
    (entryId: string, attachment: DiaryAttachment) => {
      updateEntry(entryId, (entry) => ({
        ...entry,
        attachments: [...entry.attachments, attachment],
      }));
    },
    [updateEntry]
  );

  const deleteAttachment = useCallback(
    (entryId: string, attachmentId: string) => {
      updateEntry(entryId, (entry) => ({
        ...entry,
        attachments: entry.attachments.filter((a) => a.id !== attachmentId),
      }));
    },
    [updateEntry]
  );

  const addDrawing = useCallback(
    (entryId: string, drawing: DiaryDrawing) => {
      updateEntry(entryId, (entry) => ({
        ...entry,
        drawings: [...entry.drawings, drawing],
      }));
    },
    [updateEntry]
  );

  const deleteDrawing = useCallback(
    (entryId: string, drawingId: string) => {
      updateEntry(entryId, (entry) => ({
        ...entry,
        drawings: entry.drawings.filter((d) => d.id !== drawingId),
      }));
    },
    [updateEntry]
  );

  const addBoardCard = useCallback((card: DiaryBoardCard) => {
    setWorkspace((prev) => ({ ...prev, boardCards: [...prev.boardCards, card] }));
  }, []);

  const updateBoardCard = useCallback((cardId: string, patch: Partial<DiaryBoardCard>) => {
    setWorkspace((prev) => ({
      ...prev,
      boardCards: prev.boardCards.map((card) =>
        card.id === cardId ? { ...card, ...patch } : card
      ),
    }));
  }, []);

  const deleteBoardCard = useCallback((cardId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      boardCards: prev.boardCards.filter((card) => card.id !== cardId),
    }));
  }, []);

  return {
    workspace,
    saveError,
    saveState,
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
    updateEntry,
    deleteEntry,
    addTask,
    toggleTask,
    deleteTask,
    addQuickTask,
    toggleQuickTask,
    deleteQuickTask,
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
