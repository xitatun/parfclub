// Учёт последних открытых проектов для стартового экрана.

export type RecentProjectKind = 'perfume' | 'scenario';

const STORAGE_KEY = 'atelier_recent_opened_v1';

export type RecentOpenedMap = Record<string, string>;

export function recentProjectKey(kind: RecentProjectKind, id: string): string {
  return `${kind}:${id}`;
}

export function readRecentOpenedMap(): RecentOpenedMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: RecentOpenedMap = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === 'string') result[key] = value;
    }
    return result;
  } catch {
    return {};
  }
}

export function recordProjectOpened(kind: RecentProjectKind, id: string): void {
  const trimmed = (id || '').trim();
  if (!trimmed) return;
  try {
    const map = readRecentOpenedMap();
    map[recentProjectKey(kind, trimmed)] = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}
