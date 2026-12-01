import { useSyncExternalStore } from 'react';

// Plain `#name` hashes only (e.g. #checklist, #item-gone-fishing) so links
// work everywhere, including inside the preview viewer.

export type Route =
  | { page: 'home' }
  | { page: 'checklist' }
  | { page: 'map' }
  | { page: 'prefs' }
  | { page: 'item'; id: string };

function parse(hash: string): Route {
  const h = hash.replace(/^#/, '');
  if (h === 'checklist') return { page: 'checklist' };
  if (h === 'map') return { page: 'map' };
  if (h === 'prefs') return { page: 'prefs' };
  if (h.startsWith('item-')) return { page: 'item', id: h.slice(5) };
  return { page: 'home' };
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
  map: '#map',
  prefs: '#prefs',
  item: (id: string) => `#item-${id}`,
};
