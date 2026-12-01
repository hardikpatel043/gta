import type { Category, Region } from './types';

/** Checklist sections, in display order. Each maps to one or more categories. */
export const SECTIONS: { id: string; label: string; categories: Category[] }[] = [
  { id: 'story', label: 'Story', categories: ['story'] },
  { id: 'side', label: 'Side missions', categories: ['side'] },
  { id: 'heists', label: 'Heists & income', categories: ['heist'] },
  { id: 'activities', label: 'Activities', categories: ['activity'] },
  { id: 'collections', label: 'Collections & secrets', categories: ['collectible', 'secret', 'animal'] },
  { id: 'places', label: 'Places', categories: ['garage', 'safehouse', 'fence', 'shop', 'transit'] },
  { id: 'weapons', label: 'Weapons', categories: ['weapon'] },
  { id: 'trophies', label: 'Trophies', categories: ['trophy'] },
];

export const REGIONS: Record<Region, { label: string; motto: string }> = {
  'mount-kalaga': { label: 'Mount Kalaga', motto: 'Wild, Wild Country' },
  'port-gellhorn': { label: 'Port Gellhorn', motto: 'Live Hard' },
  ambrosia: { label: 'Ambrosia', motto: '' },
  'vice-city': { label: 'Vice City', motto: 'Everything in Excess' },
  grassrivers: { label: 'Grassrivers', motto: 'Welcome to the Wetlands' },
  'leonida-keys': { label: 'Leonida Keys', motto: 'Gateway to Paradise' },
};

export const CHAPTERS: { no: number; name: string; spoilerName: boolean }[] = [
  { no: 1, name: 'Just Like Paradise', spoilerName: false },
  { no: 2, name: 'Paradise Lost', spoilerName: true },
  { no: 3, name: 'Tits Ass Drug Money', spoilerName: true },
  { no: 4, name: 'Vice City, Baby', spoilerName: true },
  { no: 5, name: 'Top of the World, Ma', spoilerName: true },
];

export function chapterLabel(no: number, revealed: boolean): string {
  const c = CHAPTERS.find((ch) => ch.no === no);
  if (!c) return '';
  const plain = `Chapter ${no}`;
  if (c.name === plain || (c.spoilerName && !revealed)) return plain;
  return `${plain} · ${c.name}`;
}

/** Short advice shown at the top of each chapter. */
export const CHAPTER_NOTES: Record<number, string> = {
  1: 'Missions 3 to 6 can be played in any order. Tourist Trap is the point of no return: make a manual save and clear your Chapter 1 missables before it.',
  2: 'Many Chapter 2 missions open at the same time, so your order may differ. Checking Out is the point of no return.',
  3: 'Several storylines run side by side in Vice City, so your order may differ. Race Against Yago is time-limited: do it as soon as it appears.',
  4: 'Raul, Kordell, Dre\'Quan and Andrea storylines run side by side. Sunset is the point of no return. Pilot Pete\'s jobs open after Pool Day.',
  5: 'Make a manual save before the last missions: your choices there decide the ending. After the credits the in-game 100% checklist appears.',
};

/** What to call a single entry of each kind, e.g. on locked rows. */
export const CATEGORY_LABEL: Record<Category, string> = {
  story: 'Story mission',
  side: 'Side mission',
  activity: 'Activity',
  collectible: 'Collectible',
  secret: 'Secret',
  weapon: 'Weapon',
  garage: 'Garage',
  safehouse: 'Safehouse',
  fence: 'Fence',
  animal: 'Animal spot',
  shop: 'Shop',
  transit: 'Transit',
  heist: '100% requirement',
  trophy: 'Trophy',
};
