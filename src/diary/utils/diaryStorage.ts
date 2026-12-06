// Локальное хранилище дневника (JSON в localStorage, медиафайлы — в IndexedDB).

import type {
  DiaryEntry,
  DiaryEntryVersion,
  DiarySection,
  DiaryTask,
  DiaryTaskList,
  DiaryWorkspace,
} from '../types';

const STORAGE_KEY = 'atelier_diary_workspace_v1';
export const MAX_DIARY_ENTRY_VERSIONS = 25;

export const DIARY_SECTION_COLORS = [
  '#185ABD',
  '#107C41',
  '#6B21A8',
  '#B45309',
  '#B91C1C',
  '#0F766E',
];

export function createDiaryId(prefix: string): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}_${crypto.randomUUID()}`;
    }
  } catch {
    // ignore
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getNextDiaryVersionCode(versions: DiaryEntryVersion[] = []): string {
  if (versions.length === 0) return 'v1.0';
  let maxMajor = 1;
  let maxMinor = -1;
  for (const v of versions) {
    const match = /^v?(\d+)\.(\d+)$/i.exec(v.versionCode.trim());
    if (!match) continue;
    const maj = Number(match[1]);
    const min = Number(match[2]);
    if (maj > maxMajor || (maj === maxMajor && min > maxMinor)) {
      maxMajor = maj;
      maxMinor = min;
    }
  }
  return maxMinor >= 0 ? `v${maxMajor}.${maxMinor + 1}` : `v1.${versions.length}`;
}

export function capDiaryEntryVersions(versions: DiaryEntryVersion[]): DiaryEntryVersion[] {
  if (versions.length <= MAX_DIARY_ENTRY_VERSIONS) return versions;
  const result = [...versions];
  while (result.length > MAX_DIARY_ENTRY_VERSIONS) {
    let idxToDrop = -1;
    for (let i = result.length - 1; i >= 0; i--) {
      if (result[i].kind === 'auto') {
        idxToDrop = i;
        break;
      }
    }
    if (idxToDrop === -1) idxToDrop = result.length - 1;
    result.splice(idxToDrop, 1);
  }
  return result;
}

export function buildDiaryEntrySnapshot(entry: DiaryEntry): DiaryEntryVersion['snapshot'] {
  return {
    sectionId: entry.sectionId,
    title: entry.title,
    content: entry.content,
    contentHtml: entry.contentHtml,
    tags: [...entry.tags],
    tasks: structuredClone(entry.tasks),
  };
}

export function summarizeDiaryEntry(entry: Pick<DiaryEntry, 'content' | 'tasks' | 'tags'>): string {
  const clean = entry.content.replace(/\s+/g, ' ').trim();
  const words = clean ? clean.split(' ').length : 0;
  const parts = [`${words} сл.`];
  if (entry.tasks.length > 0) parts.push(`задач: ${entry.tasks.length}`);
  if (entry.tags.length > 0) parts.push(`тегов: ${entry.tags.length}`);
  return parts.join(' · ');
}

export function entryMatchesVersion(entry: DiaryEntry, version: DiaryEntryVersion): boolean {
  const s = version.snapshot;
  if (
    entry.title !== s.title ||
    entry.contentHtml !== s.contentHtml ||
    entry.sectionId !== s.sectionId
  ) {
    return false;
  }
  if (JSON.stringify(entry.tags) !== JSON.stringify(s.tags)) return false;
  if (JSON.stringify(entry.tasks) !== JSON.stringify(s.tasks)) return false;
  return true;
}

export function createDiaryEntry(sectionId: string, title = 'Новая страница'): DiaryEntry {
  const now = Date.now();
  return {
    id: createDiaryId('entry'),
    sectionId,
    title,
    content: '',
    contentHtml: '',
    tags: [],
    annotations: [],
    createdAt: now,
    updatedAt: now,
    tasks: [],
    attachments: [],
    drawings: [],
    versions: [],
  };
}

export function createDefaultDiaryWorkspace(): DiaryWorkspace {
  const notebook = { id: createDiaryId('notebook'), name: 'Дневник' };
  const section: DiarySection = {
    id: createDiaryId('section'),
    notebookId: notebook.id,
    name: 'Записи',
    color: DIARY_SECTION_COLORS[0],
  };
  const welcome = createDiaryEntry(section.id, 'Добро пожаловать в дневник');
  welcome.content =
    'Здесь можно вести записи, рисовать, прикреплять музыку и файлы, ставить задачи и вести доску.\n\n' +
    'Слева — записные книжки и разделы, в центре — страницы, справа — сама запись.';
  welcome.contentHtml = welcome.content
    .split('\n\n')
    .map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`)
    .join('');
  return {
    version: 1,
    notebooks: [notebook],
    sections: [section],
    entries: [welcome],
    quickTasks: [],
    taskLists: [],
    quickNote: '',
    boardCards: [],
    activeSectionId: section.id,
    activeEntryId: welcome.id,
  };
}

function plainTextToHtml(text: string): string {
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return escaped
    .split(/\n{2,}/)
    .map((paragraph) => `<p>${paragraph.replace(/\n/g, '<br>')}</p>`)
    .join('');
}

export function parseDiaryWorkspace(raw: unknown): DiaryWorkspace | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Partial<DiaryWorkspace>;
  if (!Array.isArray(data.sections) || !Array.isArray(data.entries)) return null;

  const notebooks = (Array.isArray(data.notebooks) ? data.notebooks : [])
    .filter(
      (n): n is { id: string; name: string } =>
        Boolean(n && typeof n.id === 'string' && typeof n.name === 'string')
    );
  if (notebooks.length === 0) {
    notebooks.push({ id: 'notebook_default', name: 'Дневник' });
  }
  const notebookIds = new Set(notebooks.map((n) => n.id));

  const sections = (data.sections as DiarySection[])
    .filter((s): s is DiarySection => Boolean(s && typeof s.id === 'string' && typeof s.name === 'string'))
    .map((s) => ({
      ...s,
      notebookId: notebookIds.has(s.notebookId) ? s.notebookId : notebooks[0].id,
      color: typeof s.color === 'string' ? s.color : DIARY_SECTION_COLORS[0],
    }));
  if (sections.length === 0) return null;
  const sectionIds = new Set(sections.map((s) => s.id));

  const taskLists: DiaryTaskList[] = (Array.isArray(data.taskLists) ? data.taskLists : [])
    .filter((l): l is DiaryTaskList => Boolean(l && typeof l.id === 'string' && typeof l.name === 'string'))
    .map((l) => ({
      id: l.id,
      name: l.name,
      color: typeof l.color === 'string' ? l.color : undefined,
    }));
  const taskListIds = new Set(taskLists.map((l) => l.id));

  const sanitizeTask = (t: DiaryTask): DiaryTask => ({
    id: t.id,
    text: typeof t.text === 'string' ? t.text : '',
    done: Boolean(t.done),
    createdAt: typeof t.createdAt === 'number' ? t.createdAt : Date.now(),
    important: Boolean(t.important) || undefined,
    myDayDate: typeof t.myDayDate === 'string' ? t.myDayDate : undefined,
    dueDate: typeof t.dueDate === 'string' ? t.dueDate : undefined,
    note: typeof t.note === 'string' && t.note ? t.note : undefined,
    listId: typeof t.listId === 'string' && taskListIds.has(t.listId) ? t.listId : undefined,
    steps: Array.isArray(t.steps)
      ? t.steps.filter((s) => Boolean(s && typeof s.id === 'string' && typeof s.text === 'string'))
      : undefined,
  });

  const entries = (data.entries as DiaryEntry[])
    .filter((e): e is DiaryEntry => Boolean(e && typeof e.id === 'string'))
    .map((e) => {
      const content = typeof e.content === 'string' ? e.content : '';
      const versions: DiaryEntryVersion[] = (Array.isArray(e.versions) ? e.versions : [])
        .map((v) => {
          if (!v || typeof v.id !== 'string' || !v.snapshot || typeof v.snapshot !== 'object') {
            return null;
          }
          const snapContent = typeof v.snapshot.content === 'string' ? v.snapshot.content : '';
          return {
            id: v.id,
            versionCode:
              typeof v.versionCode === 'string' && v.versionCode ? v.versionCode : 'v1.0',
            createdAt: typeof v.createdAt === 'number' ? v.createdAt : Date.now(),
            label: typeof v.label === 'string' && v.label ? v.label : 'Снимок страницы',
            ...(typeof v.note === 'string' && v.note ? { note: v.note } : {}),
            kind: v.kind === 'auto' ? 'auto' : 'manual',
            summary: typeof v.summary === 'string' ? v.summary : '',
            snapshot: {
              sectionId:
                typeof v.snapshot.sectionId === 'string' && sectionIds.has(v.snapshot.sectionId)
                  ? v.snapshot.sectionId
                  : sectionIds.has(e.sectionId)
                    ? e.sectionId
                    : sections[0].id,
              title: typeof v.snapshot.title === 'string' ? v.snapshot.title : '',
              content: snapContent,
              contentHtml:
                typeof v.snapshot.contentHtml === 'string' && v.snapshot.contentHtml.trim()
                  ? v.snapshot.contentHtml
                  : plainTextToHtml(snapContent),
              tags: Array.isArray(v.snapshot.tags)
                ? v.snapshot.tags.filter((tag): tag is string => typeof tag === 'string')
                : [],
              tasks: Array.isArray(v.snapshot.tasks)
                ? v.snapshot.tasks
                    .filter((t): t is DiaryTask => Boolean(t && typeof t.id === 'string'))
                    .map(sanitizeTask)
                : [],
            },
          };
        })
        .filter((v): v is DiaryEntryVersion => Boolean(v));

      return {
        ...e,
        sectionId: sectionIds.has(e.sectionId) ? e.sectionId : sections[0].id,
        title: typeof e.title === 'string' ? e.title : '',
        content,
        contentHtml:
          typeof e.contentHtml === 'string' && e.contentHtml.trim()
            ? e.contentHtml
            : plainTextToHtml(content),
        tags: Array.isArray(e.tags) ? e.tags.filter((tag): tag is string => typeof tag === 'string') : [],
        annotations: Array.isArray(e.annotations) ? e.annotations : [],
        tasks: Array.isArray(e.tasks)
          ? e.tasks.filter((t) => Boolean(t && typeof t.id === 'string')).map(sanitizeTask)
          : [],
        attachments: Array.isArray(e.attachments) ? e.attachments : [],
        drawings: Array.isArray(e.drawings) ? e.drawings : [],
        pinned: Boolean(e.pinned),
        createdAt: typeof e.createdAt === 'number' ? e.createdAt : Date.now(),
        updatedAt: typeof e.updatedAt === 'number' ? e.updatedAt : Date.now(),
        versions: capDiaryEntryVersions(versions),
      };
    });

  const normalizedEntries = entries;

  return {
    version: 1,
    notebooks,
    sections,
    entries: normalizedEntries,
    quickTasks: (Array.isArray(data.quickTasks) ? data.quickTasks : [])
      .filter((t): t is DiaryTask => Boolean(t && typeof t.id === 'string'))
      .map(sanitizeTask),
    taskLists,
    quickNote: typeof data.quickNote === 'string' ? data.quickNote : '',
    boardCards: Array.isArray(data.boardCards) ? data.boardCards : [],
    activeSectionId:
      typeof data.activeSectionId === 'string' && sectionIds.has(data.activeSectionId)
        ? data.activeSectionId
        : sections[0].id,
    activeEntryId:
      typeof data.activeEntryId === 'string' &&
      normalizedEntries.some((e) => e.id === data.activeEntryId)
        ? data.activeEntryId
        : normalizedEntries[0]?.id ?? null,
  };
}

export function loadDiaryWorkspace(): DiaryWorkspace {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = parseDiaryWorkspace(JSON.parse(raw));
      if (parsed) return parsed;
    }
  } catch {
    // повреждённые данные игнорируем и стартуем с чистого дневника
  }
  return createDefaultDiaryWorkspace();
}

export function saveDiaryWorkspace(workspace: DiaryWorkspace): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof DOMException && err.name === 'QuotaExceededError'
        ? 'Недостаточно места в локальном хранилище дневника.'
        : 'Не удалось сохранить дневник.';
    return { ok: false, error: message };
  }
}
