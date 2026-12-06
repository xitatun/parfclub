// Локальное хранилище дневника (JSON в localStorage, медиафайлы — в IndexedDB).

import type { DiaryEntry, DiarySection, DiaryWorkspace } from '../types';

const STORAGE_KEY = 'atelier_diary_workspace_v1';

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

  const entries = (data.entries as DiaryEntry[])
    .filter((e): e is DiaryEntry => Boolean(e && typeof e.id === 'string'))
    .map((e) => {
      const content = typeof e.content === 'string' ? e.content : '';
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
        tasks: Array.isArray(e.tasks) ? e.tasks : [],
        attachments: Array.isArray(e.attachments) ? e.attachments : [],
        drawings: Array.isArray(e.drawings) ? e.drawings : [],
        createdAt: typeof e.createdAt === 'number' ? e.createdAt : Date.now(),
        updatedAt: typeof e.updatedAt === 'number' ? e.updatedAt : Date.now(),
      };
    });

  return {
    version: 1,
    notebooks,
    sections,
    entries,
    quickTasks: Array.isArray(data.quickTasks) ? data.quickTasks : [],
    quickNote: typeof data.quickNote === 'string' ? data.quickNote : '',
    boardCards: Array.isArray(data.boardCards) ? data.boardCards : [],
    activeSectionId:
      typeof data.activeSectionId === 'string' && sectionIds.has(data.activeSectionId)
        ? data.activeSectionId
        : sections[0].id,
    activeEntryId:
      typeof data.activeEntryId === 'string' &&
      entries.some((e) => e.id === data.activeEntryId)
        ? data.activeEntryId
        : entries[0]?.id ?? null,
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
