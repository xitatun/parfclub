// Чтение проектов «Сценариума» из локального хранилища и выбор активного проекта.

const WORKSPACE_KEY = 'scenarium_workspace_v1';
const BACKUP_KEY = 'scenarium_workspace_backup_v1';

export interface ScenariumProjectSummary {
  id: string;
  title: string;
  scenes: number;
  updatedAt: string;
}

interface RawScenariumWorkspace {
  projects?: Array<{
    id?: unknown;
    title?: unknown;
    scenes?: unknown;
    updatedAt?: unknown;
  }>;
  activeProjectId?: unknown;
}

function readWorkspace(): RawScenariumWorkspace | null {
  try {
    const raw = localStorage.getItem(WORKSPACE_KEY) || localStorage.getItem(BACKUP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed as RawScenariumWorkspace;
  } catch {
    return null;
  }
}

export function readScenariumProjects(): ScenariumProjectSummary[] {
  const workspace = readWorkspace();
  if (!workspace || !Array.isArray(workspace.projects)) return [];

  const result: ScenariumProjectSummary[] = [];
  for (const project of workspace.projects) {
    if (!project || typeof project !== 'object') continue;
    const id = typeof project.id === 'string' ? project.id : '';
    if (!id) continue;
    const title = typeof project.title === 'string' ? project.title.trim() : '';
    const scenes = Array.isArray(project.scenes) ? project.scenes.length : 0;
    const updatedAt =
      typeof project.updatedAt === 'number' && project.updatedAt > 0
        ? new Date(project.updatedAt).toISOString()
        : '';
    result.push({ id, title, scenes, updatedAt });
  }
  return result;
}

export function setScenariumActiveProject(projectId: string): void {
  if (!projectId) return;
  try {
    const raw = localStorage.getItem(WORKSPACE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as RawScenariumWorkspace;
    if (!Array.isArray(parsed.projects)) return;
    const exists = parsed.projects.some((project) => project?.id === projectId);
    if (!exists) return;
    parsed.activeProjectId = projectId;
    localStorage.setItem(WORKSPACE_KEY, JSON.stringify(parsed));
  } catch {
    // ignore storage errors
  }
}
