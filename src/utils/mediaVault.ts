// Локальное хранилище медиафайлов «Сценариума».
// Метаданные карточек лежат в проекте, а сами файлы (Blob) — в IndexedDB.

const DB_NAME = 'atelier_scenarium_media_v1';
const STORE_NAME = 'media';
const DB_VERSION = 1;

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB недоступен'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function runTransaction<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T | null> {
  return openMediaDb()
    .then(
      (db) =>
        new Promise<T | null>((resolve) => {
          const tx = db.transaction(STORE_NAME, mode);
          const store = tx.objectStore(STORE_NAME);
          const request = action(store);
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => resolve(null);
          tx.oncomplete = () => db.close();
          tx.onerror = () => db.close();
        })
    )
    .catch(() => null);
}

export function saveMediaBlob(id: string, blob: Blob): Promise<unknown> {
  return runTransaction('readwrite', (store) => store.put(blob, id));
}

export function loadMediaBlob(id: string): Promise<Blob | null> {
  return runTransaction<Blob>('readonly', (store) => store.get(id));
}

export function deleteMediaBlob(id: string): Promise<unknown> {
  return runTransaction('readwrite', (store) => store.delete(id));
}

export async function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function createMediaId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `media_${crypto.randomUUID()}`;
    }
  } catch {
    // ignore
  }
  return `media_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}
