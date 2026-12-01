// ViceTrack's own illustrated map of Leonida. Drawn from scratch for this
// project; shapes and distances are approximate. Coordinates use a
// 1000 x 1200 viewBox, the same space as places.json.

import type { Region } from '../data/types';

export const MAP_W = 1000;
export const MAP_H = 1200;

type Pt = [number, number];

/** Closed smooth path through points (Catmull-Rom converted to cubic Béziers). */
function smooth(pts: Pt[]): string {
  const n = pts.length;
  const p = (i: number) => pts[(i + n) % n];
  let d = `M${p(0)[0]},${p(0)[1]}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`;
  }
  return d + 'Z';
}

const MAINLAND = smooth([
  [70, 250], [110, 170], [200, 130], [320, 105], [450, 85], [580, 80], [690, 95], [760, 140],
  [790, 230], [805, 340], [825, 450], [850, 560], [872, 660], [888, 760], [892, 850], [875, 905],
  [830, 935], [770, 950], [700, 965], [630, 975], [560, 968], [500, 950], [450, 925],
  [405, 878], [350, 820], [300, 770], [262, 720], [240, 660],
  [225, 600], [190, 575], [150, 580], [120, 555], [140, 500], [185, 470], [215, 430], [190, 390],
  [130, 380], [90, 340],
]);

const BARRIER = smooth([
  [904, 600], [914, 596], [926, 640], [930, 740], [924, 830], [914, 834], [908, 760], [904, 680],
]);

const LAKE = smooth([
  [395, 470], [420, 425], [480, 410], [545, 430], [560, 480], [530, 525], [460, 535], [410, 515],
]);

const WETLANDS = smooth([
  [300, 740], [380, 700], [520, 690], [660, 720], [720, 800], [700, 920], [600, 960], [470, 940], [380, 880],
]);

function grid(x1: number, y1: number, x2: number, y2: number, step: number): string {
  let d = '';
  for (let x = x1; x <= x2; x += step) d += `M${x},${y1}V${y2}`;
  for (let y = y1; y <= y2; y += step) d += `M${x1},${y}H${x2}`;
  return d;
}

function rings(cx: number, cy: number, n: number): string {
  return Array.from({ length: n }, (_, i) => {
    const r = 22 + i * 20;
    return `<ellipse cx="${cx + i * 3}" cy="${cy + i * 2}" rx="${r * 1.5}" ry="${r}" />`;
  }).join('');
}

const label = (x: number, y: number, text: string, size = 22) =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle">${text}</text>`;

const small = (x: number, y: number, text: string, anchor = 'start') =>
  `<text x="${x}" y="${y}" font-size="12" text-anchor="${anchor}" class="town">${text}</text>`;

/** Inner SVG markup (no outer <svg>), so it can be reused by the big map and mini maps. */
export const BASEMAP = `
<defs>
  <clipPath id="vt-land"><path d="${MAINLAND}"/></clipPath>
  <pattern id="vt-reeds" width="14" height="10" patternUnits="userSpaceOnUse">
    <path d="M2,8 l3,-5 M7,8 l1,-6 M11,8 l-2,-5" stroke="var(--map-swamp)" stroke-width="1.2" fill="none" stroke-linecap="round"/>
  </pattern>
</defs>
<rect width="${MAP_W}" height="${MAP_H}" fill="var(--map-sea)"/>
<g fill="none" stroke="var(--map-coast)" stroke-opacity="0.18" stroke-width="10">
  <path d="${MAINLAND}"/><path d="${BARRIER}"/>
</g>
<path d="${MAINLAND}" fill="var(--map-land)" stroke="var(--map-coast)" stroke-width="2.5"/>
<path d="${BARRIER}" fill="var(--map-land)" stroke="var(--map-coast)" stroke-width="2"/>
<g clip-path="url(#vt-land)">
  <path d="${WETLANDS}" fill="url(#vt-reeds)"/>
  <g fill="none" stroke="var(--map-contour)" stroke-width="1.2">${rings(430, 200, 5)}</g>
  <path d="${grid(730, 610, 870, 860, 18)}" stroke="var(--map-street)" stroke-width="1" fill="none"/>
  <path d="${grid(170, 290, 250, 360, 14)}" stroke="var(--map-street)" stroke-width="1" fill="none"/>
  <path d="${grid(560, 520, 620, 570, 12)}" stroke="var(--map-street)" stroke-width="1" fill="none"/>
</g>
<path d="${LAKE}" fill="var(--map-lake)" stroke="var(--map-coast)" stroke-opacity="0.5" stroke-width="1.5"/>
<g fill="none" stroke-linecap="round">
  <path d="M745,1062 L800,1020 L850,985 L895,955" stroke="var(--map-land)" stroke-width="34"/>
  <path d="M745,1062 L800,1020 L850,985 L895,955" stroke="var(--map-coast)" stroke-width="36" stroke-opacity="0.35" style="mix-blend-mode:normal" />
  <path d="M745,1062 L800,1020 L850,985 L895,955" stroke="var(--map-land)" stroke-width="32"/>
  <path d="M735,1070 C690,1092 650,1104 600,1110 S520,1124 470,1134" stroke="var(--map-land)" stroke-width="12" stroke-dasharray="38 16"/>
  <path d="M735,1070 C690,1092 650,1104 600,1110 S520,1124 470,1134" stroke="var(--map-road)" stroke-width="1.5"/>
</g>
<g fill="none" stroke="var(--map-road)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M700,110 C770,260 800,480 815,640 S790,860 740,915 L760,1050"/>
  <path d="M210,560 C330,600 520,640 760,660"/>
  <path d="M210,340 C300,250 380,200 430,200 S600,300 760,300"/>
  <path d="M480,530 L500,640"/>
  <path d="M870,700 L910,700"/>
</g>
<g fill="var(--map-label)" font-family="var(--font-display)" font-weight="700" letter-spacing="3">
  ${label(440, 150, 'MOUNT KALAGA')}
  ${label(190, 245, 'PORT GELLHORN', 20)}
  ${label(640, 400, 'AMBROSIA')}
  ${label(790, 595, 'VICE CITY')}
  ${label(520, 760, 'GRASSRIVERS')}
  ${label(600, 1165, 'LEONIDA KEYS')}
  ${label(470, 478, 'Lake Leonida', 12)}
</g>
<g fill="var(--map-town)" font-family="var(--font-body)" font-weight="700">
  ${small(700, 910, 'Hamlet', 'end')}
  ${small(890, 1010, 'Key Lento')}
  ${small(596, 1132, 'Maroon Key', 'middle')}
  ${small(312, 742, 'Bobcat Bay', 'end')}
  ${small(140, 600, 'Capri', 'start')}
  ${small(940, 640, 'Vice Beach', 'start')}
</g>
<text x="980" y="40" text-anchor="end" font-size="12" fill="var(--map-town)" font-family="var(--font-body)">ATLANTIC OCEAN</text>
`;

/** Rough box around each region, used by "Jump to region". [x1, y1, x2, y2] */
export const REGION_BOXES: Record<Region, [number, number, number, number]> = {
  'mount-kalaga': [280, 90, 620, 300],
  'port-gellhorn': [70, 220, 320, 620],
  ambrosia: [380, 280, 820, 600],
  'vice-city': [700, 580, 980, 900],
  grassrivers: [280, 680, 740, 980],
  'leonida-keys': [560, 880, 940, 1160],
};
