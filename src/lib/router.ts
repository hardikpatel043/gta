import { useSyncExternalStore } from 'react';

// Plain `#name` hashes only (e.g. #checklist, #item-gone-fishing) so links
// work everywhere, including inside the preview viewer.
//
// Home holds the map, highlights and checklist on one page. #checklist and
// #progress open Home scrolled to that part. Going back restores the
// previous scroll position, so returning from an item lands on the same row.

export type Anchor = 'checklist' | 'highlights';

export type Route =
  | { page: 'map'; spot?: string; anchor?: Anchor }
  | { page: 'prefs' }
  | { page: 'tree' }
  | { page: 'watch' }
  | { page: 'guides' }
  | { page: 'guide'; id: string }
  | { page: 'item'; id: string };

function parse(hash: string): Route {
  const h = hash.replace(/^#/, '');
  if (h === 'checklist') return { page: 'map', anchor: 'checklist' };
  if (h === 'progress') return { page: 'map', anchor: 'highlights' };
  if (h.startsWith('map-')) return { page: 'map', spot: h.slice(4) };
  if (h === 'prefs') return { page: 'prefs' };
  if (h === 'tree') return { page: 'tree' };
  if (h === 'watch') return { page: 'watch' };
  if (h === 'guides') return { page: 'guides' };
  if (h.startsWith('guide-')) return { page: 'guide', id: h.slice(6) };
  if (h.startsWith('item-')) return { page: 'item', id: h.slice(5) };
  return { page: 'map' };
}

let current = parse(location.hash);
const listeners = new Set<() => void>();

// Scroll memory: the hashes visited in this tab, with where the page was scrolled.
const trail: { hash: string; y: number }[] = [{ hash: location.hash, y: 0 }];

export function scrollToAnchor(anchor: Anchor) {
  // Highlights only render when there's something to show; fall back to the checklist.
  const el = document.getElementById(anchor) ?? document.getElementById('checklist');
  el?.scrollIntoView({ block: 'start' });
}

window.addEventListener('hashchange', () => {
  trail[trail.length - 1].y = window.scrollY;
  const back = trail.length > 1 && trail[trail.length - 2].hash === location.hash;
  if (back) trail.pop();
  else trail.push({ hash: location.hash, y: 0 });
  const restoreY = back ? trail[trail.length - 1].y : null;

  current = parse(location.hash);
  listeners.forEach((l) => l());

  // Wait for the new page to render before scrolling.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (current.page === 'map' && current.spot) window.scrollTo(0, 0);
      else if (restoreY !== null) window.scrollTo(0, restoreY);
      else if (current.page === 'map' && current.anchor) scrollToAnchor(current.anchor);
      else window.scrollTo(0, 0);
    }),
  );
});

export function useRoute(): Route {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
  );
}

export const href = {
  home: '#',
  checklist: '#checklist',
  map: (spot?: string) => (spot ? `#map-${spot}` : '#map'),
  prefs: '#prefs',
  progress: '#progress',
  tree: '#tree',
  watch: '#watch',
  guides: '#guides',
  guide: (id: string) => `#guide-${id}`,
  item: (id: string) => `#item-${id}`,
};

/** "Back" that returns to where you were (same scroll position), or to the checklist. */
export function goBack(e: { preventDefault: () => void }) {
  if (trail.length > 1) {
    e.preventDefault();
    history.back();
  }
}
