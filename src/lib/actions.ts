import { useSyncExternalStore } from 'react';
import { ENTRIES, STORY } from '../data';
import { doneAfter, missingBefore, storyBefore } from './deps';
import { getView, setDoneMany } from './progress';
import { isVisible } from './visibility';

// Ticking in the right order, plus the "Just unlocked" list after each tick.

export interface Pending {
  kind: 'tick' | 'untick' | 'jump' | 'chapter';
  /** The entry the player tapped (or the chapter number for a jump). */
  id: string;
  /** Other entries that would change along with it. */
  others: string[];
  /** Chapter only: everything in the chapter (plus earlier missing steps). */
  all?: string[];
}

interface Ui {
  pending: Pending | null;
  unlocked: string[];
}

let ui: Ui = { pending: null, unlocked: [] };
const listeners = new Set<() => void>();
const set = (next: Partial<Ui>) => {
  // A new question replaces any "Unlocked" panel still on screen.
  ui = { ...ui, ...(next.pending ? { unlocked: [] } : {}), ...next };
  listeners.forEach((l) => l());
};

// Moving to another page closes the "Unlocked" panel.
window.addEventListener('hashchange', () => {
  if (ui.unlocked.length) set({ unlocked: [] });
});

export function useUi(): Ui {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => ui,
  );
}

function apply(add: string[], remove: string[]) {
  const before = getView();
  setDoneMany(add, remove);
  const after = getView();
  const fresh = add.length
    ? ENTRIES.filter((e) => !after.done[e.id] && !isVisible(e, before) && isVisible(e, after)).map((e) => e.id)
    : [];
  set({ pending: null, unlocked: fresh });
}

/** Called by every tick box. Asks first when earlier or later steps would be left out of order. */
export function requestToggle(id: string) {
  const s = getView();
  if (s.done[id]) {
    const later = doneAfter(id, s.done);
    if (later.length) return set({ pending: { kind: 'untick', id, others: later } });
    return apply([], [id]);
  }
  const earlier = missingBefore(id, s.done);
  if (earlier.length) return set({ pending: { kind: 'tick', id, others: earlier } });
  apply([id], []);
}

/** "I'm already on Chapter n": marks every earlier story mission as done. */
export function requestJump(chapter: number) {
  const s = getView();
  const others = storyBefore(chapter).filter((id) => !s.done[id]);
  set({ pending: { kind: 'jump', id: String(chapter), others } });
}

/** Ids not yet done, plus anything still missing before them, in play order. */
function withEarlier(ids: string[]): string[] {
  const done = getView().done;
  const out = new Set<string>();
  for (const id of ids) {
    if (done[id]) continue;
    for (const p of missingBefore(id, done)) out.add(p);
    out.add(id);
  }
  return [...out];
}

/** "Mark Chapter n complete": asks whether that means the story only or everything in it. */
export function requestChapterComplete(chapter: number) {
  const story = withEarlier(STORY.filter((e) => e.chapter === chapter).map((e) => e.id));
  const all = withEarlier(ENTRIES.filter((e) => e.chapter === chapter).map((e) => e.id));
  set({ pending: { kind: 'chapter', id: String(chapter), others: story, all } });
}

export function confirmPending(option?: 'all') {
  const p = ui.pending;
  if (!p) return;
  if (p.kind === 'chapter') return apply(option === 'all' ? (p.all ?? []) : p.others, []);
  if (p.kind === 'tick') apply([...p.others, p.id], []);
  else if (p.kind === 'untick') apply([], [p.id, ...p.others]);
  else apply(p.others, []);
}

export const cancelPending = () => set({ pending: null });
export const dismissUnlocked = () => set({ unlocked: [] });
