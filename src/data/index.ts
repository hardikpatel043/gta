import type { ChoicesData, Entry, GuideData, Place, Video } from './types';
import guides from './guides.json';
import choices from './choices.json';
import videos from './videos.json';
import walkthroughs from './walkthroughs.json';
import chapter1 from './chapter1.json';
import chapter2 from './chapter2.json';
import chapter3 from './chapter3.json';
import chapter4 from './chapter4.json';
import chapter5 from './chapter5.json';
import activities from './activities.json';
import heists from './heists.json';
import collections from './collections.json';
import trophies from './trophies.json';
import places from './places.json';

export const ENTRIES: Entry[] = [...(chapter1 as Entry[]), ...(chapter2 as Entry[]), ...(chapter3 as Entry[]), ...(chapter4 as Entry[]), ...(chapter5 as Entry[]),
  ...(activities as Entry[]),
  ...(heists as Entry[]),
  ...(collections as Entry[]),
  ...(trophies as Entry[]),
];

export const BY_ID: Record<string, Entry> = Object.fromEntries(ENTRIES.map((e) => [e.id, e]));

/** Entries that list `id` in their `requires`. */
export function unlockedBy(id: string): Entry[] {
  return ENTRIES.filter((e) => e.requires?.includes(id));
}

/** Story missions in play order. */
export const STORY = ENTRIES.filter((e) => e.category === 'story').sort(
  (a, b) => (a.missionNo ?? 0) - (b.missionNo ?? 0),
);

export const PLACES: Place[] = places as Place[];
export const PLACE_BY_ID: Record<string, Place> = Object.fromEntries(PLACES.map((p) => [p.id, p]));

/** Watch tab: top GTA 6 playthroughs by views, checked on this date. */
export const VIDEOS: Video[] = videos as Video[];
export const VIDEOS_AS_OF = '2026-12-01';

/** Mission walkthroughs: short steps in our own words, built from the in-game objectives. */
export const WALKTHROUGHS: Record<string, string[]> = walkthroughs;

/** Choices & endings guide. */
export const CHOICES: ChoicesData = choices as ChoicesData;
/** Missions that contain a choice (for a pointer on their page). */
export const CHOICE_BY_MISSION: Record<string, string> = Object.fromEntries(CHOICES.choices.map((c) => [c.mission, c.title]));

/** Guides written as steps, Q&A, cards or tip lists. */
export const GUIDE_DATA: GuideData[] = guides as GuideData[];
