import { useCallback, useEffect, useMemo, useState } from 'react';
import { useUndoRedo } from '../../hooks/useUndoRedo';
import type {
  DoskaCell,
  DoskaSheetDoc,
  DoskaSheetVersion,
  DoskaSlide,
  DoskaSlidesDoc,
  DoskaSlidesVersion,
  DoskaWordDoc,
  DoskaWordVersion,
  DoskaWorkspace,
} from '../types';
import {
  buildSheetSnapshot,
  buildSlidesSnapshot,
  buildWordSnapshot,
  capDoskaVersions,
  createDefaultDoskaWorkspace,
  createDoskaId,
  createSheetDoc,
  createSlide,
  createSlidesDoc,
  createWordDoc,
  createWorksheet,
  getNextDoskaVersionCode,
  loadDoskaWorkspace,
  saveDoskaWorkspace,
  sheetMatchesVersion,
  slidesMatchesVersion,
  summarizeSheetDoc,
  summarizeSlidesDoc,
  summarizeWordDoc,
  wordMatchesVersion,
} from '../utils/doskaStorage';

export type DoskaSaveState = {
  status: 'saved' | 'saving' | 'error';
  at: number | null;
};

const AUTO_VERSION_INTERVAL_MS = 3 * 60 * 1000;

function maybeAppendAutoWordVersion(doc: DoskaWordDoc, now: number): DoskaWordVersion[] {
  const existing = doc.versions ?? [];
  const latest = existing[0];
  if (latest) {
    if (now - latest.createdAt < AUTO_VERSION_INTERVAL_MS) return existing;
    if (wordMatchesVersion(doc, latest)) return existing;
  } else {
    const hasContent = Boolean(doc.plainText.trim() || doc.title.trim());
    if (!hasContent) return existing;
  }
  const nextVer: DoskaWordVersion = {
    id: createDoskaId('ver'),
    versionCode: getNextDoskaVersionCode(existing),
    createdAt: now,
    label: latest ? 'Автосохранение' : 'Исходная версия',
    kind: 'auto',
    summary: summarizeWordDoc(doc),
    snapshot: buildWordSnapshot(doc),
  };
  return capDoskaVersions([nextVer, ...existing]);
}

function maybeAppendAutoSheetVersion(doc: DoskaSheetDoc, now: number): DoskaSheetVersion[] {
  const existing = doc.versions ?? [];
  const latest = existing[0];
  if (latest) {
    if (now - latest.createdAt < AUTO_VERSION_INTERVAL_MS) return existing;
    if (sheetMatchesVersion(doc, latest)) return existing;
  } else {
    const filled = doc.sheets.reduce((sum, s) => sum + Object.keys(s.cells).length, 0);
    if (filled === 0) return existing;
  }
  const nextVer: DoskaSheetVersion = {
    id: createDoskaId('ver'),
    versionCode: getNextDoskaVersionCode(existing),
    createdAt: now,
    label: latest ? 'Автосохранение' : 'Исходная версия',
    kind: 'auto',
    summary: summarizeSheetDoc(doc),
    snapshot: buildSheetSnapshot(doc),
  };
  return capDoskaVersions([nextVer, ...existing]);
}

function maybeAppendAutoSlidesVersion(doc: DoskaSlidesDoc, now: number): DoskaSlidesVersion[] {
  const existing = doc.versions ?? [];
  const latest = existing[0];
  if (latest) {
    if (now - latest.createdAt < AUTO_VERSION_INTERVAL_MS) return existing;
    if (slidesMatchesVersion(doc, latest)) return existing;
  } else {
    const hasContent = doc.slides.some((s) => Boolean(s.title.trim() || s.body.trim()));
    if (!hasContent) return existing;
  }
  const nextVer: DoskaSlidesVersion = {
    id: createDoskaId('ver'),
    versionCode: getNextDoskaVersionCode(existing),
    createdAt: now,
    label: latest ? 'Автосохранение' : 'Исходная версия',
    kind: 'auto',
    summary: summarizeSlidesDoc(doc),
    snapshot: buildSlidesSnapshot(doc),
  };
  return capDoskaVersions([nextVer, ...existing]);
}

export function useDoskaStore() {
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
  } = useUndoRedo<DoskaWorkspace>(loadDoskaWorkspace(), 50);

  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<DoskaSaveState>({ status: 'saved', at: null });

  useEffect(() => {
    setSaveState((prev) => (prev.status === 'saving' ? prev : { ...prev, status: 'saving' }));
    const timer = window.setTimeout(() => {
      const res = saveDoskaWorkspace(workspace);
      setSaveError(res.ok ? null : res.error ?? 'Ошибка сохранения');
      setSaveState({ status: res.ok ? 'saved' : 'error', at: Date.now() });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [workspace]);

  const activeWordDoc = useMemo(
    () =>
      workspace.wordDocs.find((d) => d.id === workspace.activeWordId) ??
      workspace.wordDocs[0] ??
      null,
    [workspace.wordDocs, workspace.activeWordId]
  );

  const activeSheetDoc = useMemo(
    () =>
      workspace.sheetDocs.find((d) => d.id === workspace.activeSheetId) ??
      workspace.sheetDocs[0] ??
      null,
    [workspace.sheetDocs, workspace.activeSheetId]
  );

  const activeSlidesDoc = useMemo(
    () =>
      workspace.slidesDocs.find((d) => d.id === workspace.activeSlidesId) ??
      workspace.slidesDocs[0] ??
      null,
    [workspace.slidesDocs, workspace.activeSlidesId]
  );

  // Word actions
  const selectWordDoc = useCallback(
    (id: string) => {
      setWorkspaceSilent((prev) => ({ ...prev, activeWordId: id }));
    },
    [setWorkspaceSilent]
  );

  const addWordDoc = useCallback(
    (title?: string) => {
      const doc = createWordDoc(title || 'Новый документ');
      setWorkspace((prev) => ({
        ...prev,
        wordDocs: [doc, ...prev.wordDocs],
        activeWordId: doc.id,
      }));
      return doc;
    },
    [setWorkspace]
  );

  const updateWordDoc = useCallback(
    (id: string, patch: Partial<DoskaWordDoc>) => {
      const isTextEdit =
        patch.pageSize === undefined &&
        (patch.title !== undefined || patch.contentHtml !== undefined || patch.plainText !== undefined);
      setWorkspace(
        (prev) => ({
          ...prev,
          wordDocs: prev.wordDocs.map((d) => {
            if (d.id !== id) return d;
            const now = Date.now();
            const versions = maybeAppendAutoWordVersion(d, now);
            return { ...d, ...patch, versions, updatedAt: now };
          }),
        }),
        isTextEdit ? `word-edit-${id}` : undefined
      );
    },
    [setWorkspace]
  );

  const deleteWordDoc = useCallback(
    (id: string) => {
      setWorkspace((prev) => {
        const remaining = prev.wordDocs.filter((d) => d.id !== id);
        return {
          ...prev,
          wordDocs: remaining,
          activeWordId: prev.activeWordId === id ? remaining[0]?.id ?? null : prev.activeWordId,
        };
      });
    },
    [setWorkspace]
  );

  const saveWordVersion = useCallback(
    (docId: string, label?: string, note?: string): string | null => {
      let createdCode: string | null = null;
      setWorkspace((prev) => ({
        ...prev,
        wordDocs: prev.wordDocs.map((d) => {
          if (d.id !== docId) return d;
          const existing = d.versions ?? [];
          const versionCode = getNextDoskaVersionCode(existing);
          createdCode = versionCode;
          const ver: DoskaWordVersion = {
            id: createDoskaId('ver'),
            versionCode,
            createdAt: Date.now(),
            label: label?.trim() || (existing.length === 0 ? 'Исходная версия' : `Версия ${versionCode}`),
            ...(note?.trim() ? { note: note.trim() } : {}),
            kind: 'manual',
            summary: summarizeWordDoc(d),
            snapshot: buildWordSnapshot(d),
          };
          return {
            ...d,
            versions: capDoskaVersions([ver, ...existing]),
          };
        }),
      }));
      return createdCode;
    },
    [setWorkspace]
  );

  const restoreWordVersion = useCallback(
    (docId: string, versionId: string, saveCurrentFirst = true) => {
      setWorkspace((prev) => ({
        ...prev,
        wordDocs: prev.wordDocs.map((d) => {
          if (d.id !== docId) return d;
          const existing = d.versions ?? [];
          const target = existing.find((v) => v.id === versionId);
          if (!target) return d;
          let nextVersions = [...existing];
          const latest = nextVersions[0];
          const differsFromLatest = !latest || !wordMatchesVersion(d, latest);
          if (saveCurrentFirst && differsFromLatest && !wordMatchesVersion(d, target)) {
            const autoCode = getNextDoskaVersionCode(nextVersions);
            nextVersions = capDoskaVersions([
              {
                id: createDoskaId('ver'),
                versionCode: autoCode,
                createdAt: Date.now(),
                label: `Автосохранение перед откатом к ${target.versionCode}`,
                kind: 'auto',
                summary: summarizeWordDoc(d),
                snapshot: buildWordSnapshot(d),
              },
              ...nextVersions,
            ]);
          }
          return {
            ...d,
            title: target.snapshot.title,
            contentHtml: target.snapshot.contentHtml,
            plainText: target.snapshot.plainText,
            pageSize: target.snapshot.pageSize,
            pageSettings: target.snapshot.pageSettings
              ? structuredClone(target.snapshot.pageSettings)
              : undefined,
            updatedAt: Date.now(),
            versions: nextVersions,
          };
        }),
      }));
    },
    [setWorkspace]
  );

  const deleteWordVersion = useCallback(
    (docId: string, versionId: string) => {
      setWorkspace((prev) => ({
        ...prev,
        wordDocs: prev.wordDocs.map((d) =>
          d.id === docId
            ? { ...d, versions: (d.versions ?? []).filter((v) => v.id !== versionId) }
            : d
        ),
      }));
    },
    [setWorkspace]
  );

  // Excel actions
  const selectSheetDoc = useCallback(
    (id: string) => {
      setWorkspaceSilent((prev) => ({ ...prev, activeSheetId: id }));
    },
    [setWorkspaceSilent]
  );

  const addSheetDoc = useCallback(
    (title?: string) => {
      const doc = createSheetDoc(title || 'Новая таблица');
      setWorkspace((prev) => ({
        ...prev,
        sheetDocs: [doc, ...prev.sheetDocs],
        activeSheetId: doc.id,
      }));
      return doc;
    },
    [setWorkspace]
  );

  const updateSheetDoc = useCallback(
    (id: string, updater: (doc: DoskaSheetDoc) => DoskaSheetDoc, coalesceKey?: string) => {
      setWorkspace(
        (prev) => ({
          ...prev,
          sheetDocs: prev.sheetDocs.map((d) => {
            if (d.id !== id) return d;
            const now = Date.now();
            const versions = maybeAppendAutoSheetVersion(d, now);
            return { ...updater(d), versions, updatedAt: now };
          }),
        }),
        coalesceKey
      );
    },
    [setWorkspace]
  );

  const deleteSheetDoc = useCallback(
    (id: string) => {
      setWorkspace((prev) => {
        const remaining = prev.sheetDocs.filter((d) => d.id !== id);
        return {
          ...prev,
          sheetDocs: remaining,
          activeSheetId: prev.activeSheetId === id ? remaining[0]?.id ?? null : prev.activeSheetId,
        };
      });
    },
    [setWorkspace]
  );

  const isEmptyDoskaCell = (cell: DoskaCell): boolean =>
    !cell.raw &&
    !cell.bold &&
    !cell.italic &&
    !cell.underline &&
    !cell.wrap &&
    !cell.align &&
    !cell.bg &&
    !cell.color &&
    (!cell.numFormat || cell.numFormat === 'general') &&
    (!cell.border || cell.border === 'none');

  const updateSheetCell = useCallback(
    (docId: string, sheetId: string, cellKey: string, patch: Partial<DoskaCell>) => {
      const upper = cellKey.toUpperCase();
      updateSheetDoc(
        docId,
        (doc) => ({
          ...doc,
          sheets: doc.sheets.map((sheet) => {
            if (sheet.id !== sheetId) return sheet;
            const prevCell = sheet.cells[upper] ?? { raw: '' };
            const nextCell: DoskaCell = { ...prevCell, ...patch };
            const nextCells = { ...sheet.cells };
            if (isEmptyDoskaCell(nextCell)) {
              delete nextCells[upper];
            } else {
              nextCells[upper] = nextCell;
            }
            return { ...sheet, cells: nextCells };
          }),
        }),
        `sheet-cell-${docId}-${sheetId}-${upper}`
      );
    },
    [updateSheetDoc]
  );

  const updateSheetCellsBatch = useCallback(
    (
      docId: string,
      sheetId: string,
      updates: Array<{ key: string; patch: Partial<DoskaCell> }>
    ) => {
      if (updates.length === 0) return;
      updateSheetDoc(docId, (doc) => ({
        ...doc,
        sheets: doc.sheets.map((sheet) => {
          if (sheet.id !== sheetId) return sheet;
          const nextCells = { ...sheet.cells };
          for (const item of updates) {
            const upper = item.key.toUpperCase();
            const prevCell = nextCells[upper] ?? { raw: '' };
            const nextCell: DoskaCell = { ...prevCell, ...item.patch };
            if (isEmptyDoskaCell(nextCell)) {
              delete nextCells[upper];
            } else {
              nextCells[upper] = nextCell;
            }
          }
          return { ...sheet, cells: nextCells };
        }),
      }));
    },
    [updateSheetDoc]
  );

  const addWorksheet = useCallback(
    (docId: string) => {
      updateSheetDoc(docId, (doc) => {
        const nextSheet = createWorksheet(`Лист ${doc.sheets.length + 1}`);
        return {
          ...doc,
          sheets: [...doc.sheets, nextSheet],
          activeSheetId: nextSheet.id,
        };
      });
    },
    [updateSheetDoc]
  );

  const duplicateWorksheet = useCallback(
    (docId: string, sheetId: string) => {
      updateSheetDoc(docId, (doc) => {
        const idx = doc.sheets.findIndex((s) => s.id === sheetId);
        if (idx < 0) return doc;
        const src = doc.sheets[idx];
        const copy = {
          ...structuredClone(src),
          id: createDoskaId('sheet'),
          name: `${src.name} (копия)`,
        };
        const nextSheets = [...doc.sheets];
        nextSheets.splice(idx + 1, 0, copy);
        return {
          ...doc,
          sheets: nextSheets,
          activeSheetId: copy.id,
        };
      });
    },
    [updateSheetDoc]
  );

  const renameWorksheet = useCallback(
    (docId: string, sheetId: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      updateSheetDoc(docId, (doc) => ({
        ...doc,
        sheets: doc.sheets.map((s) => (s.id === sheetId ? { ...s, name: trimmed } : s)),
      }));
    },
    [updateSheetDoc]
  );

  const deleteWorksheet = useCallback(
    (docId: string, sheetId: string) => {
      updateSheetDoc(docId, (doc) => {
        if (doc.sheets.length <= 1) return doc;
        const remaining = doc.sheets.filter((s) => s.id !== sheetId);
        return {
          ...doc,
          sheets: remaining,
          activeSheetId: doc.activeSheetId === sheetId ? remaining[0].id : doc.activeSheetId,
        };
      });
    },
    [updateSheetDoc]
  );

  const saveSheetVersion = useCallback(
    (docId: string, label?: string, note?: string): string | null => {
      let createdCode: string | null = null;
      setWorkspace((prev) => ({
        ...prev,
        sheetDocs: prev.sheetDocs.map((d) => {
          if (d.id !== docId) return d;
          const existing = d.versions ?? [];
          const versionCode = getNextDoskaVersionCode(existing);
          createdCode = versionCode;
          const ver: DoskaSheetVersion = {
            id: createDoskaId('ver'),
            versionCode,
            createdAt: Date.now(),
            label: label?.trim() || (existing.length === 0 ? 'Исходная версия' : `Версия ${versionCode}`),
            ...(note?.trim() ? { note: note.trim() } : {}),
            kind: 'manual',
            summary: summarizeSheetDoc(d),
            snapshot: buildSheetSnapshot(d),
          };
          return {
            ...d,
            versions: capDoskaVersions([ver, ...existing]),
          };
        }),
      }));
      return createdCode;
    },
    [setWorkspace]
  );

  const restoreSheetVersion = useCallback(
    (docId: string, versionId: string, saveCurrentFirst = true) => {
      setWorkspace((prev) => ({
        ...prev,
        sheetDocs: prev.sheetDocs.map((d) => {
          if (d.id !== docId) return d;
          const existing = d.versions ?? [];
          const target = existing.find((v) => v.id === versionId);
          if (!target) return d;
          let nextVersions = [...existing];
          const latest = nextVersions[0];
          const differsFromLatest = !latest || !sheetMatchesVersion(d, latest);
          if (saveCurrentFirst && differsFromLatest && !sheetMatchesVersion(d, target)) {
            const autoCode = getNextDoskaVersionCode(nextVersions);
            nextVersions = capDoskaVersions([
              {
                id: createDoskaId('ver'),
                versionCode: autoCode,
                createdAt: Date.now(),
                label: `Автосохранение перед откатом к ${target.versionCode}`,
                kind: 'auto',
                summary: summarizeSheetDoc(d),
                snapshot: buildSheetSnapshot(d),
              },
              ...nextVersions,
            ]);
          }
          const clonedSheets = structuredClone(target.snapshot.sheets);
          const restoredActive = clonedSheets.some((s) => s.id === target.snapshot.activeSheetId)
            ? target.snapshot.activeSheetId
            : clonedSheets[0]?.id ?? '';
          return {
            ...d,
            title: target.snapshot.title,
            sheets: clonedSheets,
            activeSheetId: restoredActive,
            updatedAt: Date.now(),
            versions: nextVersions,
          };
        }),
      }));
    },
    [setWorkspace]
  );

  const deleteSheetVersion = useCallback(
    (docId: string, versionId: string) => {
      setWorkspace((prev) => ({
        ...prev,
        sheetDocs: prev.sheetDocs.map((d) =>
          d.id === docId
            ? { ...d, versions: (d.versions ?? []).filter((v) => v.id !== versionId) }
            : d
        ),
      }));
    },
    [setWorkspace]
  );

  // PowerPoint actions
  const selectSlidesDoc = useCallback(
    (id: string) => {
      setWorkspaceSilent((prev) => ({ ...prev, activeSlidesId: id }));
    },
    [setWorkspaceSilent]
  );

  const addSlidesDoc = useCallback(
    (title?: string) => {
      const doc = createSlidesDoc(title || 'Новая презентация');
      setWorkspace((prev) => ({
        ...prev,
        slidesDocs: [doc, ...prev.slidesDocs],
        activeSlidesId: doc.id,
      }));
      return doc;
    },
    [setWorkspace]
  );

  const updateSlidesDoc = useCallback(
    (id: string, updater: (doc: DoskaSlidesDoc) => DoskaSlidesDoc, coalesceKey?: string) => {
      setWorkspace(
        (prev) => ({
          ...prev,
          slidesDocs: prev.slidesDocs.map((d) => {
            if (d.id !== id) return d;
            const now = Date.now();
            const versions = maybeAppendAutoSlidesVersion(d, now);
            return { ...updater(d), versions, updatedAt: now };
          }),
        }),
        coalesceKey
      );
    },
    [setWorkspace]
  );

  const deleteSlidesDoc = useCallback(
    (id: string) => {
      setWorkspace((prev) => {
        const remaining = prev.slidesDocs.filter((d) => d.id !== id);
        return {
          ...prev,
          slidesDocs: remaining,
          activeSlidesId:
            prev.activeSlidesId === id ? remaining[0]?.id ?? null : prev.activeSlidesId,
        };
      });
    },
    [setWorkspace]
  );

  const addSlideToDoc = useCallback(
    (docId: string, layout: DoskaSlide['layout'] = 'title-body', preset?: Partial<DoskaSlide>) => {
      const slide: DoskaSlide = {
        ...createSlide(layout, preset?.title ?? 'Заголовок слайда'),
        ...preset,
        layout,
      };
      updateSlidesDoc(docId, (doc) => {
        const idx = doc.slides.findIndex((s) => s.id === doc.activeSlideId);
        const nextSlides = [...doc.slides];
        nextSlides.splice(idx >= 0 ? idx + 1 : nextSlides.length, 0, slide);
        return {
          ...doc,
          slides: nextSlides,
          activeSlideId: slide.id,
        };
      });
    },
    [updateSlidesDoc]
  );

  const duplicateSlideInDoc = useCallback(
    (docId: string, slideId: string) => {
      updateSlidesDoc(docId, (doc) => {
        const idx = doc.slides.findIndex((s) => s.id === slideId);
        if (idx < 0) return doc;
        const src = doc.slides[idx];
        const copy: DoskaSlide = {
          ...structuredClone(src),
          id: createDoskaId('slide'),
        };
        const nextSlides = [...doc.slides];
        nextSlides.splice(idx + 1, 0, copy);
        return { ...doc, slides: nextSlides, activeSlideId: copy.id };
      });
    },
    [updateSlidesDoc]
  );

  const updateSlideInDoc = useCallback(
    (docId: string, slideId: string, patch: Partial<DoskaSlide>) => {
      const isTextPatch =
        patch.layout === undefined &&
        patch.align === undefined &&
        patch.fontScale === undefined &&
        patch.accentColor === undefined &&
        patch.hidden === undefined &&
        patch.imageUrl === undefined;
      updateSlidesDoc(
        docId,
        (doc) => ({
          ...doc,
          slides: doc.slides.map((s) => (s.id === slideId ? { ...s, ...patch } : s)),
        }),
        isTextPatch ? `slide-edit-${docId}-${slideId}` : undefined
      );
    },
    [updateSlidesDoc]
  );

  const moveSlideInDoc = useCallback(
    (docId: string, slideId: string, direction: -1 | 1) => {
      updateSlidesDoc(docId, (doc) => {
        const idx = doc.slides.findIndex((s) => s.id === slideId);
        const targetIdx = idx + direction;
        if (idx < 0 || targetIdx < 0 || targetIdx >= doc.slides.length) return doc;
        const nextSlides = [...doc.slides];
        const [item] = nextSlides.splice(idx, 1);
        nextSlides.splice(targetIdx, 0, item);
        return { ...doc, slides: nextSlides };
      });
    },
    [updateSlidesDoc]
  );

  const deleteSlideInDoc = useCallback(
    (docId: string, slideId: string) => {
      updateSlidesDoc(docId, (doc) => {
        if (doc.slides.length <= 1) return doc;
        const idx = doc.slides.findIndex((s) => s.id === slideId);
        const remaining = doc.slides.filter((s) => s.id !== slideId);
        const nextActive =
          doc.activeSlideId === slideId
            ? remaining[Math.min(idx, remaining.length - 1)].id
            : doc.activeSlideId;
        return { ...doc, slides: remaining, activeSlideId: nextActive };
      });
    },
    [updateSlidesDoc]
  );

  const saveSlidesVersion = useCallback(
    (docId: string, label?: string, note?: string): string | null => {
      let createdCode: string | null = null;
      setWorkspace((prev) => ({
        ...prev,
        slidesDocs: prev.slidesDocs.map((d) => {
          if (d.id !== docId) return d;
          const existing = d.versions ?? [];
          const versionCode = getNextDoskaVersionCode(existing);
          createdCode = versionCode;
          const ver: DoskaSlidesVersion = {
            id: createDoskaId('ver'),
            versionCode,
            createdAt: Date.now(),
            label: label?.trim() || (existing.length === 0 ? 'Исходная версия' : `Версия ${versionCode}`),
            ...(note?.trim() ? { note: note.trim() } : {}),
            kind: 'manual',
            summary: summarizeSlidesDoc(d),
            snapshot: buildSlidesSnapshot(d),
          };
          return {
            ...d,
            versions: capDoskaVersions([ver, ...existing]),
          };
        }),
      }));
      return createdCode;
    },
    [setWorkspace]
  );

  const restoreSlidesVersion = useCallback(
    (docId: string, versionId: string, saveCurrentFirst = true) => {
      setWorkspace((prev) => ({
        ...prev,
        slidesDocs: prev.slidesDocs.map((d) => {
          if (d.id !== docId) return d;
          const existing = d.versions ?? [];
          const target = existing.find((v) => v.id === versionId);
          if (!target) return d;
          let nextVersions = [...existing];
          const latest = nextVersions[0];
          const differsFromLatest = !latest || !slidesMatchesVersion(d, latest);
          if (saveCurrentFirst && differsFromLatest && !slidesMatchesVersion(d, target)) {
            const autoCode = getNextDoskaVersionCode(nextVersions);
            nextVersions = capDoskaVersions([
              {
                id: createDoskaId('ver'),
                versionCode: autoCode,
                createdAt: Date.now(),
                label: `Автосохранение перед откатом к ${target.versionCode}`,
                kind: 'auto',
                summary: summarizeSlidesDoc(d),
                snapshot: buildSlidesSnapshot(d),
              },
              ...nextVersions,
            ]);
          }
          const clonedSlides = structuredClone(target.snapshot.slides);
          const restoredActive = clonedSlides.some((s) => s.id === target.snapshot.activeSlideId)
            ? target.snapshot.activeSlideId
            : clonedSlides[0]?.id ?? '';
          return {
            ...d,
            title: target.snapshot.title,
            theme: target.snapshot.theme,
            pageSettings: target.snapshot.pageSettings
              ? structuredClone(target.snapshot.pageSettings)
              : undefined,
            slides: clonedSlides,
            activeSlideId: restoredActive,
            updatedAt: Date.now(),
            versions: nextVersions,
          };
        }),
      }));
    },
    [setWorkspace]
  );

  const deleteSlidesVersion = useCallback(
    (docId: string, versionId: string) => {
      setWorkspace((prev) => ({
        ...prev,
        slidesDocs: prev.slidesDocs.map((d) =>
          d.id === docId
            ? { ...d, versions: (d.versions ?? []).filter((v) => v.id !== versionId) }
            : d
        ),
      }));
    },
    [setWorkspace]
  );

  const replaceWorkspace = useCallback(
    (next: DoskaWorkspace) => {
      resetHistory(next);
    },
    [resetHistory]
  );

  const resetWorkspace = useCallback(() => {
    resetHistory(createDefaultDoskaWorkspace());
  }, [resetHistory]);

  return {
    workspace,
    saveState,
    saveError,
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
    activeWordDoc,
    activeSheetDoc,
    activeSlidesDoc,
    selectWordDoc,
    addWordDoc,
    updateWordDoc,
    deleteWordDoc,
    saveWordVersion,
    restoreWordVersion,
    deleteWordVersion,
    selectSheetDoc,
    addSheetDoc,
    updateSheetDoc,
    deleteSheetDoc,
    updateSheetCell,
    updateSheetCellsBatch,
    addWorksheet,
    duplicateWorksheet,
    renameWorksheet,
    deleteWorksheet,
    saveSheetVersion,
    restoreSheetVersion,
    deleteSheetVersion,
    selectSlidesDoc,
    addSlidesDoc,
    updateSlidesDoc,
    deleteSlidesDoc,
    addSlideToDoc,
    duplicateSlideInDoc,
    updateSlideInDoc,
    moveSlideInDoc,
    deleteSlideInDoc,
    saveSlidesVersion,
    restoreSlidesVersion,
    deleteSlidesVersion,
    replaceWorkspace,
    resetWorkspace,
  };
}

export type DoskaStore = ReturnType<typeof useDoskaStore>;
