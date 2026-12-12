import type { ElevenLabsConfig, ProjectSnapshot } from '@/types/editor';

const DB_NAME = 'cutpro_studio_db';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const ELEVENLABS_STORAGE_KEY = 'cutpro_elevenlabs_config_v1';

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
          db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveProjectToIndexedDB(snapshot: ProjectSnapshot): Promise<boolean> {
  const db = await openDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      const store = tx.objectStore(STORE_PROJECTS);
      store.put({
        id: 'latest',
        updatedAt: Date.now(),
        snapshot,
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function loadProjectFromIndexedDB(): Promise<ProjectSnapshot | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PROJECTS, 'readonly');
      const store = tx.objectStore(STORE_PROJECTS);
      const req = store.get('latest');
      req.onsuccess = () => {
        const record = req.result as { snapshot?: ProjectSnapshot } | undefined;
        resolve(record?.snapshot ?? null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function loadElevenLabsConfig(): ElevenLabsConfig {
  const defaults: ElevenLabsConfig = {
    apiKey: '',
    selectedVoiceId: '21m00Tcm4TlvDq8ikWAM', // Rachel default
    modelId: 'eleven_multilingual_v2',
    remainingCredits: null,
    totalCredits: null,
    lastCheckedAt: null,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(ELEVENLABS_STORAGE_KEY);
    if (!raw) return defaults;
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return defaults;
  }
}

export function saveElevenLabsConfig(config: ElevenLabsConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ELEVENLABS_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}
