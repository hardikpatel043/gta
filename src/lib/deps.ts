import type { Entry } from '../data/types';
import { BY_ID, ENTRIES, STORY } from '../data';

// What each entry needs before it unlocks, and what depends on it.
//
// Besides each entry's own `requires`, two story rules apply:
//  - The first mission of a chapter needs every story mission of the chapter before.
//  - A point-of-no-return mission needs every earlier story mission in its chapter.

export type Done = Record<string, number>;

const CHAPTERS = [...new Set(STORY.map((e) => e.chapter))].sort((a, b) => a - b);
const OPENER = new Map<number, Entry>(CHAPTERS.map((c) => [c, STORY.find((e) => e.chapter === c)!]));

function implicitRequires(e: Entry): string[] {
  if (e.category !== 'story') return [];
  const out: string[] = [];
  if (e.chapter > 1 && OPENER.get(e.chapter)?.id === e.id) {
    out.push(...STORY.filter((x) => x.chapter === e.chapter - 1).map((x) => x.id));
  }
  if (e.pointOfNoReturn) {
    out.push(...STORY.filter((x) => x.chapter === e.chapter && (x.missionNo ?? 0) < (e.missionNo ?? 0)).map((x) => x.id));
  }
  return out;
}

export const PREREQS: Record<string, string[]> = Object.fromEntries(
  ENTRIES.map((e) => [e.id, [...new Set([...(e.requires ?? []), ...implicitRequires(e)])].filter((id) => BY_ID[id] && id !== e.id)]),
);

const DEPENDENTS: Record<string, string[]> = {};
for (const e of ENTRIES) for (const p of PREREQS[e.id]) (DEPENDENTS[p] ??= []).push(e.id);

/** Position in play order, for listing things the way a player meets them. */
const ORDER = new Map(ENTRIES.map((e, i) => [e.id, (e.chapter || 0) * 100000 + (e.missionNo ?? 999) * 100 + (i % 100)]));
const byOrder = (a: string, b: string) => (ORDER.get(a) ?? 0) - (ORDER.get(b) ?? 0);

export const isUnlocked = (e: Entry, done: Done) => PREREQS[e.id].every((id) => done[id]);

/** Everything not yet done that has to come before `id`, earliest first. */
export function missingBefore(id: string, done: Done): string[] {
  const seen = new Set<string>();
  const walk = (x: string) => {
    for (const p of PREREQS[x] ?? []) {
      if (done[p] || seen.has(p)) continue;
      seen.add(p);
      walk(p);
    }
  };
  walk(id);
  return [...seen].sort(byOrder);
}

/** Everything ticked that depends on `id`, directly or further down the line. */
export function doneAfter(id: string, done: Done): string[] {
  const seen = new Set<string>();
  const walk = (x: string) => {
    for (const d of DEPENDENTS[x] ?? []) {
      if (!done[d] || seen.has(d)) continue;
      seen.add(d);
      walk(d);
    }
  };
  walk(id);
  return [...seen].sort(byOrder);
}

/** The furthest chapter the player has opened: its first mission is unlocked. */
export function progressChapter(done: Done): number {
  let ch = 1;
  for (const c of CHAPTERS) if (c > 1 && isUnlocked(OPENER.get(c)!, done)) ch = c;
  return ch;
}

/** Every story mission before chapter `n`. */
export const storyBefore = (n: number) => STORY.filter((e) => e.chapter < n).map((e) => e.id);
