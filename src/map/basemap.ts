// Basemap: the official map of Leonida released by Rockstar Games, supplied
// by the site owner. Map artwork © Rockstar Games. Pin coordinates in
// places.json are pixels on this image (origin top-left).
// The earlier hand-drawn SVG map is kept in git history as a fallback.

import type { Region } from '../data/types';

export const MAP_URL = 'maps/leonida.jpg';
export const MAP_W = 1467;
export const MAP_H = 2048;
export const MAP_CREDIT = 'Map artwork © Rockstar Games (official Leonida map). Pin positions are approximate.';

/** Rough box around each region, used by "Jump to region". [x1, y1, x2, y2] in map pixels. */
export const REGION_BOXES: Record<Region, [number, number, number, number]> = {
  'mount-kalaga': [480, 200, 1000, 560],
  'port-gellhorn': [250, 520, 560, 1100],
  ambrosia: [700, 520, 1150, 900],
  'vice-city': [880, 780, 1400, 1330],
  grassrivers: [380, 1130, 820, 1600],
  'leonida-keys': [600, 1360, 1000, 1880],
};
