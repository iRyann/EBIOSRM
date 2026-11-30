import type { Study, StudySummary } from './study';
import { summarize } from './study';

/**
 * Stockage local du navigateur : IndexedDB, avec repli sur localStorage
 * (certains navigateurs restreignent IndexedDB en file://). Rien ne sort du poste.
 */

const DB_NAME = 'risk-studio';
const STORE = 'studies';
const LS_PREFIX = 'risk-studio:study:';

export interface StudyStorage {
  list(): Promise<StudySummary[]>;
  load(id: string): Promise<unknown | undefined>;
  save(study: Study): Promise<void>;
  remove(id: string): Promise<void>;
  readonly kind: string;
}

function req<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

class IdbStorage implements StudyStorage {
  readonly kind = 'IndexedDB';
  constructor(private db: IDBDatabase) {}
  private store(mode: IDBTransactionMode) {
    return this.db.transaction(STORE, mode).objectStore(STORE);
  }
  async list() {
    const all = (await req(this.store('readonly').getAll())) as Study[];
    return all.map(summarize);
  }
  async load(id: string) {
    return req(this.store('readonly').get(id));
  }
  async save(study: Study) {
    await req(this.store('readwrite').put(JSON.parse(JSON.stringify(study))));
  }
  async remove(id: string) {
    await req(this.store('readwrite').delete(id));
  }
}

class LocalStorageStorage implements StudyStorage {
  readonly kind = 'localStorage';
  async list() {
    const out: StudySummary[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k?.startsWith(LS_PREFIX)) continue;
      try {
        out.push(summarize(JSON.parse(localStorage.getItem(k) ?? '') as Study));
      } catch {
        /* entrée corrompue ignorée */
      }
    }
    return out;
  }
  async load(id: string) {
    const v = localStorage.getItem(LS_PREFIX + id);
    return v ? JSON.parse(v) : undefined;
  }
  async save(study: Study) {
    localStorage.setItem(LS_PREFIX + study.id, JSON.stringify(study));
  }
  async remove(id: string) {
    localStorage.removeItem(LS_PREFIX + id);
  }
}

class MemoryStorage implements StudyStorage {
  readonly kind = 'mémoire (non persistant)';
  private m = new Map<string, Study>();
  async list() {
    return [...this.m.values()].map(summarize);
  }
  async load(id: string) {
    return this.m.get(id);
  }
  async save(study: Study) {
    this.m.set(study.id, JSON.parse(JSON.stringify(study)));
  }
  async remove(id: string) {
    this.m.delete(id);
  }
}

export async function openStorage(): Promise<StudyStorage> {
  try {
    if (typeof indexedDB !== 'undefined') return new IdbStorage(await openDb());
  } catch {
    /* repli */
  }
  try {
    const k = LS_PREFIX + '__test';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return new LocalStorageStorage();
  } catch {
    return new MemoryStorage();
  }
}
