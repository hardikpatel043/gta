import type { Entry } from '../data/types';
import { ENTRIES, STORY } from '../data';
import type { State } from './progress';

/** Spoiler rule: show entries up to the player's current chapter. */
export const isVisible = (e: Entry, chapter: number) => e.chapter <= chapter;

/** Where an entry sits in the story, for sorting missables by urgency. */
function deadline(e: Entry): number {
  const target = e.lostAfter ? STORY.find((s) => s.id === e.lostAfter) : undefined;
  return target?.missionNo ?? 999;
}

export function openMissables(s: State): Entry[] {
  return ENTRIES.filter((e) => e.missable && !s.done[e.id] && isVisible(e, s.chapter)).sort(
    (a, b) => deadline(a) - deadline(b),
  );
}

export function nextStory(s: State): Entry | undefined {
  return STORY.find((e) => !s.done[e.id] && isVisible(e, s.chapter));
}

export function countDone(list: Entry[], s: State) {
  return list.filter((e) => s.done[e.id]).length;
}
