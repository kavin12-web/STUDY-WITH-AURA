import type { FullStudyDatabaseExport } from '../types/study';

export const DB_NAME = 'study_buddy_os_db';
export const DB_VERSION = 2;

export const STORE_NAMES = [
  'profile',
  'subjects',
  'chapters',
  'notebooks',
  'notes',
  'tasks',
  'subtasks',
  'examinations',
  'questions',
  'mockTests',
  'flashcardDecks',
  'flashcards',
  'revisionHistory',
  'revisionPlans',
  'timetable',
  'focusSessions',
  'habits',
  'achievements',
  'xpHistory',
  'brainGameScores',
  'seasons',
  'rankHistory',
  'friends',
  'friendRequests',
  'readingBooks',
  'mindMaps',
  'reflections',
  'formulas',
  'expenses',
  'projects',
  'homeworkItems',
  'marksRecords',
  'bellPeriods',
  'ideaBoard',
  'workspaceLayouts',
  'settings',
  'uploadedDocuments',
  'doubtPrompts',
  'quickItems',
  'notifications',
] as const;

export type StoreName = (typeof STORE_NAMES)[number];

let dbPromise: Promise<IDBDatabase> | null = null;

export function openStudyDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser environment.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      // Non-destructive additive migration: only creates missing object stores
      for (const storeName of STORE_NAMES) {
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName, { keyPath: 'id' });
        }
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open STUDY WITH AURA database.'));
    };
  });

  return dbPromise;
}

export async function getAllFromStore<T>(storeName: StoreName): Promise<T[]> {
  const db = await openStudyDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error ?? new Error(`Failed reading ${storeName}`));
  });
}

export async function putRecord<T extends { id: string }>(
  storeName: StoreName,
  record: T
): Promise<T> {
  const db = await openStudyDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.put(record);
    req.onsuccess = () => resolve(record);
    req.onerror = () => reject(req.error ?? new Error(`Failed saving to ${storeName}`));
  });
}

export async function deleteRecord(storeName: StoreName, id: string): Promise<void> {
  const db = await openStudyDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error(`Failed deleting from ${storeName}`));
  });
}

export async function clearStore(storeName: StoreName): Promise<void> {
  const db = await openStudyDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error(`Failed clearing ${storeName}`));
  });
}

export async function exportDatabaseSnapshot(): Promise<FullStudyDatabaseExport> {
  const entries = await Promise.all(
    STORE_NAMES.map(async (name) => [name, await getAllFromStore(name)] as const)
  );
  const stores = Object.fromEntries(entries) as unknown as FullStudyDatabaseExport['stores'];
  return {
    version: DB_VERSION,
    exportedAt: new Date().toISOString(),
    stores,
  };
}

export async function restoreDatabaseSnapshot(
  backup: FullStudyDatabaseExport
): Promise<void> {
  const db = await openStudyDatabase();
  for (const storeName of STORE_NAMES) {
    const rows = (backup.stores[storeName] as Array<{ id: string }> | undefined) ?? [];
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.clear();
      const seen = new Set<string>();
      for (const row of rows) {
        if (row && typeof row === 'object' && 'id' in row && typeof row.id === 'string') {
          if (!seen.has(row.id)) {
            seen.add(row.id);
            store.put(row);
          }
        }
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error(`Restore failed on ${storeName}`));
    });
  }
}

export async function wipeEntireDatabase(): Promise<void> {
  for (const storeName of STORE_NAMES) {
    await clearStore(storeName);
  }
}

const PREFS_KEY = 'study_buddy_lightweight_prefs_v1';

export interface LightweightPrefs {
  activeRoute?: string;
  theme?: string;
  sidebarCompact?: boolean;
  browserAccessPromptDismissed?: boolean;
}

export function loadLightweightPrefs(): LightweightPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as LightweightPrefs;
  } catch {
    return {};
  }
}

export function saveLightweightPrefs(next: Partial<LightweightPrefs>): void {
  try {
    const existing = loadLightweightPrefs();
    localStorage.setItem(PREFS_KEY, JSON.stringify({ ...existing, ...next }));
  } catch {
    // Ignore localStorage quota issues safely
  }
}
