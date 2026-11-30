import { enablePatches, produceWithPatches, applyPatches, type Patch } from 'immer';
import { useEffect, useState } from 'preact/hooks';
import type { Study, StudySummary } from './study';
import { nowIso } from './ids';
import { parseStudy } from './envelope';
import { getMethod } from './registry';
import { openStorage, type StudyStorage } from './persistence';

enablePatches();

export type SaveStatus = 'idle' | 'pending' | 'saved' | 'error';

export interface AppState {
  ready: boolean;
  storageKind: string;
  studies: StudySummary[];
  current: Study | null;
  saveStatus: SaveStatus;
  canUndo: boolean;
  canRedo: boolean;
}

let state: AppState = {
  ready: false,
  storageKind: '',
  studies: [],
  current: null,
  saveStatus: 'idle',
  canUndo: false,
  canRedo: false,
};

const listeners = new Set<() => void>();
let storage: StudyStorage | null = null;

interface HistoryEntry {
  patches: Patch[];
  inverse: Patch[];
  at: number;
  key?: string;
}
const undoStack: HistoryEntry[] = [];
const redoStack: HistoryEntry[] = [];
const HISTORY_MAX = 200;
/** Fenêtre de regroupement des frappes successives sur un même champ. */
const COALESCE_MS = 1200;

function setState(patch: Partial<AppState>) {
  state = { ...state, ...patch, canUndo: undoStack.length > 0, canRedo: redoStack.length > 0 };
  listeners.forEach((l) => l());
}

export function getState(): AppState {
  return state;
}

export function useAppState<T>(selector: (s: AppState) => T): T {
  const [value, setValue] = useState(() => selector(state));
  useEffect(() => {
    const l = () => setValue(() => selector(state));
    listeners.add(l);
    l();
    return () => void listeners.delete(l);
  }, []);
  return value;
}

/* ---------- Persistance ---------- */

let saveTimer: ReturnType<typeof setTimeout> | undefined;

function scheduleSave() {
  setState({ saveStatus: 'pending' });
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 400);
}

export async function flushSave(): Promise<void> {
  clearTimeout(saveTimer);
  const s = state.current;
  if (!s || !storage) return;
  try {
    await storage.save(s);
    setState({ saveStatus: 'saved', studies: await storage.list() });
  } catch (e) {
    console.error(e);
    setState({ saveStatus: 'error' });
  }
}

export async function initStore(): Promise<void> {
  storage = await openStorage();
  setState({ ready: true, storageKind: storage.kind, studies: await storage.list() });
  window.addEventListener('beforeunload', (e) => {
    if (state.saveStatus === 'pending') {
      void flushSave();
      e.preventDefault();
    }
  });
}

/* ---------- Études ---------- */

function resetHistory() {
  undoStack.length = 0;
  redoStack.length = 0;
}

export async function openStudy(id: string): Promise<void> {
  if (!storage) return;
  const raw = await storage.load(id);
  if (!raw) throw new Error('Étude introuvable dans le stockage local.');
  resetHistory();
  setState({ current: parseStudy(raw), saveStatus: 'saved' });
}

export async function addStudy(study: Study): Promise<void> {
  resetHistory();
  setState({ current: study });
  await flushSave();
}

export async function closeStudy(): Promise<void> {
  await flushSave();
  resetHistory();
  setState({ current: null, saveStatus: 'idle' });
}

export async function deleteStudy(id: string): Promise<void> {
  if (!storage) return;
  await storage.remove(id);
  if (state.current?.id === id) {
    resetHistory();
    setState({ current: null });
  }
  setState({ studies: await storage.list() });
}

/**
 * Modifie l'étude courante. `key` permet de regrouper dans l'historique
 * les modifications successives d'un même champ (saisie au clavier).
 */
export function updateStudy(recipe: (draft: Study) => void, key?: string): void {
  const cur = state.current;
  if (!cur) return;
  const normalize = getMethod(cur.methodId)?.normalize;
  const [next, patches, inverse] = produceWithPatches(cur, (d: Study) => {
    recipe(d);
    normalize?.(d.data);
  });
  if (!patches.length) return;
  const withDate = { ...next, updatedAt: nowIso() };
  const now = Date.now();
  const last = undoStack[undoStack.length - 1];
  if (key && last && last.key === key && now - last.at < COALESCE_MS) {
    last.patches = [...last.patches, ...patches];
    last.inverse = [...inverse, ...last.inverse];
    last.at = now;
  } else {
    undoStack.push({ patches, inverse, at: now, key });
    if (undoStack.length > HISTORY_MAX) undoStack.shift();
  }
  redoStack.length = 0;
  setState({ current: withDate });
  scheduleSave();
}

export function updateData<D>(recipe: (draft: D) => void, key?: string): void {
  updateStudy((s) => recipe(s.data as D), key);
}

export function undo(): void {
  const e = undoStack.pop();
  if (!e || !state.current) return;
  redoStack.push(e);
  setState({ current: applyPatches(state.current, e.inverse) });
  scheduleSave();
}

export function redo(): void {
  const e = redoStack.pop();
  if (!e || !state.current) return;
  undoStack.push({ ...e, key: undefined });
  setState({ current: applyPatches(state.current, e.patches) });
  scheduleSave();
}
