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
