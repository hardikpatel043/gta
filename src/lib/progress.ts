import { useSyncExternalStore } from 'react';
import { progressChapter } from './deps';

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
  /** Map shows locked pins too (dimmed, unnamed). Off by default. */
  showAllPins: boolean;
}

const KEY = 'vicetrack:v1';
const EMPTY: State = { v: 1, done: {}, chapter: 1, theme: 'auto', showAllPins: false };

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
  return { v: 1, done, chapter, theme, showAllPins: o.showAllPins === true };
}

/** State as the app sees it: `chapter` is worked out from progress, not stored. */
export type View = State;
const derive = (s: State): View => ({ ...s, chapter: progressChapter(s.done) });

let state: State = load();
let view: View = derive(state);
const listeners = new Set<() => void>();

function commit(next: State) {
  state = next;
  view = derive(next);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage blocked: progress still works for this visit */
  }
  listeners.forEach((l) => l());
}

export function useProgress(): View {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => view,
  );
}

export const getView = () => view;

/** Tick and untick several entries in one go. */
export function setDoneMany(add: string[], remove: string[]) {
  const done = { ...state.done };
  const now = Date.now();
  for (const id of add) done[id] ??= now;
  for (const id of remove) delete done[id];
  commit({ ...state, done });
}

export function toggle(id: string) {
  const done = { ...state.done };
  if (done[id]) delete done[id];
  else done[id] = Date.now();
  commit({ ...state, done });
}

export function setShowAllPins(showAllPins: boolean) {
  commit({ ...state, showAllPins });
}

export function setTheme(theme: ThemeChoice) {
  commit({ ...state, theme });
}

export function resetProgress() {
  commit({ ...EMPTY, theme: state.theme, showAllPins: state.showAllPins });
}

// ---- Export / import -------------------------------------------------------

const PREFIX = 'VT1.';

export function exportCode(): string {
  const payload = { c: view.chapter, d: Object.keys(state.done) };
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
