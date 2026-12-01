import type { Entry } from '../data/types';
import { BY_ID, ENTRIES, STORY } from '../data';
import { PREREQS, isUnlocked } from './deps';
import type { View } from './progress';

/**
 * What the player is allowed to see. An entry shows once its chapter is open
 * AND everything it depends on is done. Anything already ticked always shows.
 */
export function isVisible(e: Entry, s: View): boolean {
  if (s.done[e.id]) return true;
  if (e.chapter > s.chapter) return false;
  return isUnlocked(e, s.done);
}

/** A missable entry whose deadline has passed without it being done. */
export const isLost = (e: Entry, s: View) => !!(e.lostAfter && s.done[e.lostAfter] && !s.done[e.id]);

/** Unfinished prerequisites the player can already see (safe to name). */
export function waitingOn(e: Entry, s: View): Entry[] {
  return PREREQS[e.id].map((id) => BY_ID[id]).filter((p) => p && !s.done[p.id] && isVisible(p, s));
}

/** Spoiler-safe line saying what unlocks a locked entry. */
export function unlockHint(e: Entry, s: View): string {
  if (e.chapter > s.chapter) return `Unlocks in Chapter ${e.chapter}`;
  const waiting = waitingOn(e, s);
  return waiting.length ? `Unlocks after ${waiting.map((w) => w.name).join(', ')}` : 'Unlocks later in the story';
}

/** Where an entry sits in the story, for sorting missables by urgency. */
function deadline(e: Entry): number {
  const target = e.lostAfter ? STORY.find((x) => x.id === e.lostAfter) : undefined;
  return target?.missionNo ?? 999;
}

export function openMissables(s: View): Entry[] {
  return ENTRIES.filter((e) => e.missable && !s.done[e.id] && !isLost(e, s) && isVisible(e, s)).sort(
    (a, b) => deadline(a) - deadline(b),
  );
}

/** Side content the player's progress has unlocked and that's still to do. */
export function readyToPlay(s: View): Entry[] {
  return ENTRIES.filter(
    (e) =>
      e.category !== 'story' &&
      e.category !== 'trophy' &&
      PREREQS[e.id].length > 0 &&
      !s.done[e.id] &&
      !isLost(e, s) &&
      isVisible(e, s),
  ).reverse();
}

export function nextStory(s: View): Entry | undefined {
  return STORY.find((e) => !s.done[e.id] && isVisible(e, s));
}

export function countDone(list: Entry[], s: View) {
  return list.filter((e) => s.done[e.id]).length;
}
