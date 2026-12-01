import { useSyncExternalStore } from 'react';

// Progress lives in this browser only (no account). It can be moved to
// another device with an export code.

export type ThemeChoice = 'auto' | 'dark' | 'light';

export interface State {
  v: 1;
  /** Completed entry ids -> time ticked. */
  done: Record<string, number>;
  /** Furthest story chapter the player has reached. Later chapters stay hidden. */
  chapter: number;
  theme: ThemeChoice;
}

const KEY = 'vicetrack:v1';
const EMPTY: State = { v: 1, done: {}, chapter: 1, theme: 'auto' };

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw);
    return sanitize(parsed) ?? EMPTY;
  } catch {
    return EMPTY;
  }
}

function sanitize(x: unknown): State | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Partial<State>;
  const done: Record<string, number> = {};
  if (o.done && typeof o.done === 'object') {
    for (const [k, t] of Object.entries(o.done)) {
      if (/^[a-z0-9-]{1,80}$/.test(k)) done[k] = typeof t === 'number' ? t : Date.now();
    }
  }
  const chapter = Number.isInteger(o.chapter) && o.chapter! >= 1 && o.chapter! <= 5 ? o.chapter! : 1;
  const theme: ThemeChoice = o.theme === 'dark' || o.theme === 'light' ? o.theme : 'auto';
  return { v: 1, done, chapter, theme };
}

let state: State = load();
const listeners = new Set<() => void>();

function commit(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage blocked: progress still works for this visit */
  }
  listeners.forEach((l) => l());
}

export function useProgress(): State {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
}

export function toggle(id: string) {
  const done = { ...state.done };
  if (done[id]) delete done[id];
  else done[id] = Date.now();
  commit({ ...state, done });
}

export function setChapter(chapter: number) {
  commit({ ...state, chapter });
}

export function setTheme(theme: ThemeChoice) {
  commit({ ...state, theme });
}

export function resetProgress() {
  commit({ ...EMPTY, theme: state.theme });
}

// ---- Export / import -------------------------------------------------------

const PREFIX = 'VT1.';

export function exportCode(): string {
  const payload = { c: state.chapter, d: Object.keys(state.done) };
  return PREFIX + btoa(JSON.stringify(payload));
}

/** Returns the number of items imported, or throws a readable error. */
export function importCode(code: string): number {
  const trimmed = code.trim().replace(/\s+/g, '');
  if (!trimmed.startsWith(PREFIX)) {
    throw new Error('That is not a ViceTrack code. Codes start with "VT1."');
  }
  let payload: { c?: number; d?: string[] };
  try {
    payload = JSON.parse(atob(trimmed.slice(PREFIX.length)));
  } catch {
    throw new Error('The code looks cut off. Copy the whole code and try again.');
  }
  const now = Date.now();
  const done = Object.fromEntries((payload.d ?? []).map((id) => [id, now]));
  const next = sanitize({ done, chapter: payload.c, theme: state.theme });
  if (!next) throw new Error('The code could not be read.');
  commit(next);
  return Object.keys(next.done).length;
}
