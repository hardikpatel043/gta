import { useSyncExternalStore } from 'react';

// Plain `#name` hashes only (e.g. #checklist, #item-gone-fishing) so links
// work everywhere, including inside the preview viewer.

export type Route =
  | { page: 'progress' }
  | { page: 'checklist' }
  | { page: 'map'; spot?: string }
  | { page: 'prefs' }
  | { page: 'tree' }
  | { page: 'item'; id: string };

function parse(hash: string): Route {
  const h = hash.replace(/^#/, '');
  if (h === 'checklist') return { page: 'checklist' };
  if (h === 'map') return { page: 'map' };
  if (h.startsWith('map-')) return { page: 'map', spot: h.slice(4) };
  if (h === 'prefs') return { page: 'prefs' };
  if (h === 'progress') return { page: 'progress' };
  if (h === 'tree') return { page: 'tree' };
  if (h.startsWith('item-')) return { page: 'item', id: h.slice(5) };
  return { page: 'map' };
}

let current = parse(location.hash);
const listeners = new Set<() => void>();
window.addEventListener('hashchange', () => {
  current = parse(location.hash);
  window.scrollTo(0, 0);
  listeners.forEach((l) => l());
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
  item: (id: string) => `#item-${id}`,
};
