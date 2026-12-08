import { useEffect } from 'react';
import { useProgress } from './lib/progress';
import { href, useRoute, type Route } from './lib/router';
import { chapterLabel } from './data/meta';
import Item from './pages/Item';
import Main from './pages/Main';
import Prefs from './pages/Prefs';
import Tree from './pages/Tree';
import Watch from './pages/Watch';
import Guides, { Guide } from './pages/Guides';
import { ConfirmSheet, UnlockedSheet } from './components/Sheets';

const TABS: { page: Route['page']; label: string; href: string; icon: string }[] = [
  { page: 'map', label: 'Home', href: href.home, icon: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14' },
  { page: 'tree', label: 'Story', href: href.tree, icon: 'M6 3v18M6 7h8a3 3 0 010 6H6M6 13h10a3 3 0 010 6H6' },
  { page: 'watch', label: 'Watch', href: href.watch, icon: 'M4 6.5A2.5 2.5 0 016.5 4h11A2.5 2.5 0 0120 6.5v11a2.5 2.5 0 01-2.5 2.5h-11A2.5 2.5 0 014 17.5zM10 9v6l5-3z' },
  { page: 'guides', label: 'Guides', href: href.guides, icon: 'M5 4h9a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h9' },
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

  const active = route.page === 'item' ? 'map' : route.page === 'guide' ? 'guides' : route.page;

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
          {route.page === 'item' && <Item id={route.id} />}
          {route.page === 'map' && <Main spot={route.spot} anchor={route.anchor} />}
          {route.page === 'prefs' && <Prefs />}
          {route.page === 'tree' && <Tree />}
          {route.page === 'watch' && <Watch />}
          {route.page === 'guides' && <Guides />}
          {route.page === 'guide' && <Guide id={route.id} />}
          <footer className="mt-12 border-t border-line pt-4 text-xs text-muted">
            ViceTrack is an unofficial fan site, not affiliated with Rockstar Games or Take-Two Interactive. Game names
            belong to their owners. Progress is saved on this device only.
            {import.meta.env.MODE !== 'single' && (
              <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                <a href="/gta-6/missions/" className="underline">All missions</a>
                <a href="/gta-6/guides/" className="underline">Guides</a>
                <a href="/gta-6/trophies/" className="underline">Trophies</a>
                <a href="/gta-6/100-percent-checklist/" className="underline">100% checklist</a>
                <a href="/privacy/" className="underline">Privacy</a>
              </span>
            )}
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
