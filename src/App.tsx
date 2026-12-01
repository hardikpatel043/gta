import { useEffect } from 'react';
import { useProgress } from './lib/progress';
import { href, useRoute, type Route } from './lib/router';
import { chapterLabel } from './data/meta';
import Home from './pages/Home';
import Checklist from './pages/Checklist';
import Item from './pages/Item';
import MapPage from './pages/MapPage';
import Prefs from './pages/Prefs';
import Tree from './pages/Tree';
import { ConfirmSheet, UnlockedSheet } from './components/Sheets';

const TABS: { page: Route['page']; label: string; href: string; icon: string }[] = [
  { page: 'map', label: 'Map', href: href.home, icon: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14' },
  { page: 'checklist', label: 'Checklist', href: href.checklist, icon: 'M4 6h2M4 12h2M4 18h2M9 6h11M9 12h11M9 18h11' },
  { page: 'tree', label: 'Story', href: href.tree, icon: 'M6 3v18M6 7h8a3 3 0 010 6H6M6 13h10a3 3 0 010 6H6' },
  { page: 'progress', label: 'Progress', href: href.progress, icon: 'M5 20v-8M12 20V5M19 20v-11M3 20h18' },
  { page: 'prefs', label: 'Settings', href: href.prefs, icon: 'M12 15a3 3 0 100-6 3 3 0 000 6zM4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4' },
];

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export default function App() {
  const route = useRoute();
  const { theme, chapter } = useProgress();

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'auto') root.removeAttribute('data-vt-theme');
    else root.setAttribute('data-vt-theme', theme);
  }, [theme]);

  const active = route.page === 'item' ? 'checklist' : route.page;

  return (
    <div className="min-h-full pb-[calc(72px+env(safe-area-inset-bottom,0px))] md:pb-10">
      <header className="sticky top-[env(safe-area-inset-top,0px)] z-20 bg-bg/95 backdrop-blur">
        <div className="gutter">
          <div className="mx-auto flex max-w-[44rem] items-center justify-between gap-3 py-3">
            <a href={href.home} className="font-display text-lg font-bold tracking-tight">
              Vice<span className="text-accent">Track</span>
            </a>
            <nav className="hidden gap-1 md:flex" aria-label="Main">
              {TABS.map((t) => (
                <a
                  key={t.page}
                  href={t.href}
                  aria-current={active === t.page ? 'page' : undefined}
                  className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                    active === t.page ? 'bg-surface-2 text-fg' : 'text-muted hover:text-fg'
                  }`}
                >
                  {t.label}
                </a>
              ))}
            </nav>
            <a href={href.prefs} className="rounded-full border border-line px-3 py-1 text-xs font-bold text-muted md:hidden">
              {chapterLabel(chapter, true).split(' · ')[0]}
            </a>
          </div>
        </div>
        <div className="horizon" />
      </header>

      <main className="gutter">
        <div className={`mx-auto py-5 ${route.page === 'map' ? 'max-w-[72rem]' : 'max-w-[44rem]'}`}>
          {route.page === 'progress' && <Home />}
          {route.page === 'checklist' && <Checklist />}
          {route.page === 'item' && <Item id={route.id} />}
          {route.page === 'map' && <MapPage spot={route.spot} />}
          {route.page === 'prefs' && <Prefs />}
          {route.page === 'tree' && <Tree />}
          <footer className="mt-12 border-t border-line pt-4 text-xs text-muted">
            ViceTrack is an unofficial fan site, not affiliated with Rockstar Games or Take-Two Interactive. Game names
            belong to their owners. Progress is saved on this device only.
          </footer>
        </div>
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface md:hidden"
        style={{
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          paddingLeft: 'env(safe-area-inset-left, 0px)',
          paddingRight: 'env(safe-area-inset-right, 0px)',
        }}
      >
        <div className="grid grid-cols-5">
          {TABS.map((t) => (
            <a
              key={t.page}
              href={t.href}
              aria-current={active === t.page ? 'page' : undefined}
              className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-bold ${
                active === t.page ? 'text-accent' : 'text-muted'
              }`}
            >
              <Icon d={t.icon} />
              {t.label}
            </a>
          ))}
        </div>
      </nav>
      <UnlockedSheet />
      <ConfirmSheet />
    </div>
  );
}
