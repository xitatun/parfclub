export const STUDIO_IDB_NAME = 'atelier_essences_studio_data_v1';
export const STUDIO_IDB_STORE = 'studio_kv';
const STUDIO_IDB_VERSION = 1;

export type StorageErrorKind = 'quota' | 'blocked' | 'unknown';

export interface StorageWriteError {
  key: string;
  kind: StorageErrorKind;
  message: string;
  backend: 'indexeddb' | 'localstorage';
  timestamp: number;
}

export interface BrowserStorageStats {
  backend: 'indexeddb' | 'localstorage';
  studioDataBytes: number;
  studioRecordCount: number;
  localStorageBytes: number;
  localStorageItemCount: number;
  browserUsageBytes: number | null;
  browserQuotaBytes: number | null;
  effectiveUsedBytes: number;
  effectiveQuotaBytes: number;
  percentUsed: number;
  isHigh: boolean;
  isCritical: boolean;
  persisted: boolean | null;
  persistSupported: boolean;
}

type StorageErrorListener = (error: StorageWriteError | null) => void;

const errorListeners = new Set<StorageErrorListener>();
let lastStorageError: StorageWriteError | null = null;
let sharedDbPromise: Promise<IDBDatabase> | null = null;

export function subscribeStorageErrors(listener: StorageErrorListener): () => void {
  errorListeners.add(listener);
  if (lastStorageError) {
    listener(lastStorageError);
  }
  return () => {
    errorListeners.delete(listener);
  };
}

export function reportStorageError(error: StorageWriteError): void {
  lastStorageError = error;
  errorListeners.forEach((listener) => {
    try {
      listener(error);
    } catch {
      // ignore listener errors
    }
  });
}

export function clearStorageError(): void {
  if (!lastStorageError) return;
  lastStorageError = null;
  errorListeners.forEach((listener) => {
    try {
      listener(null);
    } catch {
      // ignore listener errors
    }
  });
}

export function classifyStorageError(err: unknown): { kind: StorageErrorKind; message: string } {
  const e = err as { name?: string; message?: string; code?: number } | null;
  const name = e?.name || '';
  const message = e?.message || String(err || 'Storage write failed');
  const code = e?.code;

  if (
    name === 'QuotaExceededError' ||
    name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    code === 22 ||
    code === 1014 ||
    /quota/i.test(message)
  ) {
    return { kind: 'quota', message };
  }

  if (
    name === 'SecurityError' ||
    name === 'InvalidStateError' ||
    name === 'UnknownError' ||
    /denied|blocked|private|unavailable/i.test(message)
  ) {
    return { kind: 'blocked', message };
  }

  return { kind: 'unknown', message };
}

export function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openStudioDb(): Promise<IDBDatabase> {
  if (!isIndexedDbAvailable()) {
    return Promise.reject(new Error('indexeddb_unavailable'));
  }
  if (sharedDbPromise) return sharedDbPromise;

  sharedDbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    try {
      const req = indexedDB.open(STUDIO_IDB_NAME, STUDIO_IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STUDIO_IDB_STORE)) {
          db.createObjectStore(STUDIO_IDB_STORE);
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => {
          db.close();
          sharedDbPromise = null;
        };
        db.onclose = () => {
          sharedDbPromise = null;
        };
        resolve(db);
      };
      req.onerror = () => {
        sharedDbPromise = null;
        reject(req.error || new Error('idb_open_failed'));
      };
      req.onblocked = () => {
        sharedDbPromise = null;
        reject(new Error('idb_open_blocked'));
      };
    } catch (err) {
      sharedDbPromise = null;
      reject(err);
    }
  });

  return sharedDbPromise;
}

export async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await openStudioDb();
  return new Promise<T | undefined>((resolve, reject) => {
    try {
      const tx = db.transaction(STUDIO_IDB_STORE, 'readonly');
      const req = tx.objectStore(STUDIO_IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => reject(req.error || new Error('idb_get_failed'));
      tx.onabort = () => reject(tx.error || new Error('idb_get_aborted'));
    } catch (err) {
      sharedDbPromise = null;
      reject(err);
    }
  });
}

export async function idbGetMany(keys: string[]): Promise<Record<string, unknown>> {
  const db = await openStudioDb();
  return new Promise<Record<string, unknown>>((resolve, reject) => {
    try {
      const result: Record<string, unknown> = {};
      const tx = db.transaction(STUDIO_IDB_STORE, 'readonly');
      const store = tx.objectStore(STUDIO_IDB_STORE);

      for (const key of keys) {
        const req = store.get(key);
        req.onsuccess = () => {
          if (req.result !== undefined) {
            result[key] = req.result;
          }
        };
      }

      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(tx.error || new Error('idb_get_many_failed'));
      tx.onabort = () => reject(tx.error || new Error('idb_get_many_aborted'));
    } catch (err) {
      sharedDbPromise = null;
      reject(err);
    }
  });
}

export async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await openStudioDb();
  return new Promise<void>((resolve, reject) => {
    try {
      const tx = db.transaction(STUDIO_IDB_STORE, 'readwrite');
      tx.objectStore(STUDIO_IDB_STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('idb_set_failed'));
      tx.onabort = () => reject(tx.error || new Error('idb_set_aborted'));
    } catch (err) {
      sharedDbPromise = null;
      reject(err);
    }
  });
}

export async function idbSetMany(entries: Record<string, unknown>): Promise<void> {
  const db = await openStudioDb();
  return new Promise<void>((resolve, reject) => {
    try {
      const tx = db.transaction(STUDIO_IDB_STORE, 'readwrite');
      const store = tx.objectStore(STUDIO_IDB_STORE);
      for (const [key, value] of Object.entries(entries)) {
        store.put(value, key);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('idb_set_many_failed'));
      tx.onabort = () => reject(tx.error || new Error('idb_set_many_aborted'));
    } catch (err) {
      sharedDbPromise = null;
      reject(err);
    }
  });
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage?.persist) {
      return false;
    }
    if (navigator.storage.persisted) {
      const already = await navigator.storage.persisted();
      if (already) return true;
    }
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

function measureLocalStorage(): { bytes: number; itemCount: number } {
  let bytes = 0;
  let itemCount = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      const val = localStorage.getItem(key) || '';
      bytes += (key.length + val.length) * 2;
      itemCount++;
    }
  } catch {
    // ignore storage read errors
  }
  return { bytes, itemCount };
}

function estimateJsonByteSize(value: unknown): number {
  try {
    const json = JSON.stringify(value);
    if (!json) return 0;
    return typeof TextEncoder !== 'undefined'
      ? new TextEncoder().encode(json).length
      : json.length * 2;
  } catch {
    return 0;
  }
}

export async function getBrowserStorageStats(studioKeys: string[]): Promise<BrowserStorageStats> {
  const ls = measureLocalStorage();
  let backend: 'indexeddb' | 'localstorage' = 'localstorage';
  let studioDataBytes = 0;
  let studioRecordCount = 0;

  if (isIndexedDbAvailable()) {
    try {
      const records = await idbGetMany(studioKeys);
      backend = 'indexeddb';
      const values = Object.values(records);
      studioRecordCount = values.length;
      for (const val of values) {
        studioDataBytes += estimateJsonByteSize(val);
      }
    } catch {
      backend = 'localstorage';
    }
  }

  if (backend === 'localstorage' || studioRecordCount === 0) {
    let lsStudioBytes = 0;
    let lsStudioCount = 0;
    try {
      for (const key of studioKeys) {
        const val = localStorage.getItem(key);
        if (val !== null) {
          lsStudioBytes += (key.length + val.length) * 2;
          lsStudioCount++;
        }
      }
    } catch {
      // ignore
    }
    if (studioRecordCount === 0 && lsStudioCount > 0) {
      studioDataBytes = lsStudioBytes;
      studioRecordCount = lsStudioCount;
    }
  }

  let browserUsageBytes: number | null = null;
  let browserQuotaBytes: number | null = null;
  let persisted: boolean | null = null;
  const persistSupported =
    typeof navigator !== 'undefined' && typeof navigator.storage?.persist === 'function';

  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      if (typeof est.usage === 'number' && Number.isFinite(est.usage)) {
        browserUsageBytes = est.usage;
      }
      if (typeof est.quota === 'number' && Number.isFinite(est.quota) && est.quota > 0) {
        browserQuotaBytes = est.quota;
      }
    }
    if (typeof navigator !== 'undefined' && navigator.storage?.persisted) {
      persisted = await navigator.storage.persisted();
    }
  } catch {
    // ignore storage manager errors
  }

  const fallbackQuotaBytes = backend === 'indexeddb' ? 250 * 1024 * 1024 : 5 * 1024 * 1024;
  const effectiveQuotaBytes = browserQuotaBytes ?? fallbackQuotaBytes;
  const effectiveUsedBytes =
    backend === 'indexeddb'
      ? Math.max(studioDataBytes, browserUsageBytes ?? 0)
      : ls.bytes;
  const rawPercent =
    effectiveQuotaBytes > 0 ? (effectiveUsedBytes / effectiveQuotaBytes) * 100 : 0;
  const percentUsed = Math.min(100, Math.round(rawPercent * 100) / 100);

  return {
    backend,
    studioDataBytes,
    studioRecordCount,
    localStorageBytes: ls.bytes,
    localStorageItemCount: ls.itemCount,
    browserUsageBytes,
    browserQuotaBytes,
    effectiveUsedBytes,
    effectiveQuotaBytes,
    percentUsed,
    isHigh: percentUsed >= 75,
    isCritical: percentUsed >= 90,
    persisted,
    persistSupported,
  };
}
