import {
  buildSingleProjectPayload,
  type StudioBackupPayload,
} from './storage';

export const LOCAL_WORKSPACE_FILE_NAME = 'atelier-studio-workspace.json';

const IDB_NAME = 'atelier_essences_fs_v1';
const IDB_STORE = 'handles';
const IDB_KEY = 'working_folder';

export interface LocalFolderFileMeta {
  name: string;
  sizeBytes: number;
  lastModified: number;
}

export interface LocalStorageUsageStats {
  usedBytes: number;
  usedKb: number;
  quotaBytes: number;
  percentUsed: number;
  isHigh: boolean;
  isCritical: boolean;
  itemCount: number;
}

// Type augmentation for File System Access API (Chrome / Edge / Opera desktop)
interface FsPermissionDescriptor {
  mode?: 'read' | 'readwrite';
}

export interface DirectoryHandleLike {
  name: string;
  kind: 'directory';
  queryPermission?: (desc?: FsPermissionDescriptor) => Promise<'granted' | 'denied' | 'prompt'>;
  requestPermission?: (desc?: FsPermissionDescriptor) => Promise<'granted' | 'denied' | 'prompt'>;
  getFileHandle: (
    name: string,
    options?: { create?: boolean }
  ) => Promise<{
    name: string;
    getFile: () => Promise<File>;
    createWritable: () => Promise<{
      write: (data: string) => Promise<void>;
      close: () => Promise<void>;
    }>;
  }>;
  getDirectoryHandle: (
    name: string,
    options?: { create?: boolean }
  ) => Promise<DirectoryHandleLike>;
  values?: () => AsyncIterable<{
    kind: 'file' | 'directory';
    name: string;
    getFile?: () => Promise<File>;
  }>;
}

export function isLocalFolderApiSupported(): boolean {
  return typeof window !== 'undefined' && typeof (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker === 'function';
}

function openHandleDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('indexeddb_unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('idb_open_failed'));
  });
}

export async function saveWorkingFolderHandle(handle: DirectoryHandleLike): Promise<void> {
  try {
    const db = await openHandleDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(handle, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore IDB persistence failures (handle still works in current session)
  }
}

export async function getSavedWorkingFolderHandle(): Promise<DirectoryHandleLike | null> {
  try {
    const db = await openHandleDb();
    const handle = await new Promise<DirectoryHandleLike | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve((req.result as DirectoryHandleLike) || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return handle;
  } catch {
    return null;
  }
}

export async function clearSavedWorkingFolderHandle(): Promise<void> {
  try {
    const db = await openHandleDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}

export async function pickWorkingFolder(): Promise<DirectoryHandleLike> {
  const picker = (
    window as unknown as {
      showDirectoryPicker?: (opts?: {
        id?: string;
        mode?: 'read' | 'readwrite';
        startIn?: string;
      }) => Promise<DirectoryHandleLike>;
    }
  ).showDirectoryPicker;
  if (!picker) {
    throw new Error('unsupported_browser');
  }
  const handle = await picker({
    id: 'atelier-essences-studio',
    mode: 'readwrite',
    startIn: 'documents',
  });
  await saveWorkingFolderHandle(handle);
  return handle;
}

export async function verifyFolderPermission(
  handle: DirectoryHandleLike,
  interactive = true
): Promise<boolean> {
  const opts: FsPermissionDescriptor = { mode: 'readwrite' };
  try {
    if (handle.queryPermission) {
      const current = await handle.queryPermission(opts);
      if (current === 'granted') return true;
    }
    if (interactive && handle.requestPermission) {
      const requested = await handle.requestPermission(opts);
      return requested === 'granted';
    }
  } catch {
    return false;
  }
  return true;
}

function sanitizeFileSegment(raw: string): string {
  return (raw || 'project')
    .replace(/[<>:"/\\|?*\u0000-\u001F]+/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 60);
}

export async function saveStudioToLocalFolder(
  handle: DirectoryHandleLike,
  payload: StudioBackupPayload,
  options: { writeProjectFiles?: boolean; fileName?: string } = {}
): Promise<{ fileName: string; projectFilesWritten: number }> {
  const fileName = options.fileName || LOCAL_WORKSPACE_FILE_NAME;
  const fileHandle = await handle.getFileHandle(fileName, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(JSON.stringify(payload, null, 2));
  await writable.close();

  let projectFilesWritten = 0;
  if (options.writeProjectFiles && payload.projects.length > 0) {
    const projectsDir = await handle.getDirectoryHandle('projects', { create: true });
    for (const proj of payload.projects) {
      const projPayload = buildSingleProjectPayload(
        proj,
        payload.estimates,
        payload.purchases,
        payload.sales || []
      );
      const projFile = `${sanitizeFileSegment(proj.code)}_${sanitizeFileSegment(proj.title)}.json`;
      const fh = await projectsDir.getFileHandle(projFile, { create: true });
      const w = await fh.createWritable();
      await w.write(JSON.stringify(projPayload, null, 2));
      await w.close();
      projectFilesWritten++;
    }
  }

  return { fileName, projectFilesWritten };
}

export async function loadStudioFromLocalFolder(
  handle: DirectoryHandleLike,
  fileName = LOCAL_WORKSPACE_FILE_NAME
): Promise<unknown> {
  const fileHandle = await handle.getFileHandle(fileName, { create: false });
  const file = await fileHandle.getFile();
  const text = await file.text();
  return JSON.parse(text) as unknown;
}

export async function listLocalFolderJsonFiles(
  handle: DirectoryHandleLike
): Promise<LocalFolderFileMeta[]> {
  const items: LocalFolderFileMeta[] = [];
  if (!handle.values) return items;
  for await (const entry of handle.values()) {
    if (entry.kind === 'file' && entry.name.toLowerCase().endsWith('.json') && entry.getFile) {
      try {
        const f = await entry.getFile();
        items.push({
          name: entry.name,
          sizeBytes: f.size,
          lastModified: f.lastModified,
        });
      } catch {
        // skip unreadable entry
      }
    }
  }
  items.sort((a, b) => b.lastModified - a.lastModified);
  return items;
}

export function getLocalStorageUsageStats(): LocalStorageUsageStats {
  const quotaBytes = 5 * 1024 * 1024; // Conservative 5 MB browser localStorage ceiling
  let usedBytes = 0;
  let itemCount = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      const val = localStorage.getItem(key) || '';
      // UTF-16 code units occupy 2 bytes in most browsers' localStorage quota accounting
      usedBytes += (key.length + val.length) * 2;
      itemCount++;
    }
  } catch {
    // Ignore storage access errors
  }
  const percentUsed = Math.min(100, Math.round((usedBytes / quotaBytes) * 100));
  return {
    usedBytes,
    usedKb: Math.round(usedBytes / 1024),
    quotaBytes,
    percentUsed,
    isHigh: percentUsed >= 65,
    isCritical: percentUsed >= 85,
    itemCount,
  };
}
