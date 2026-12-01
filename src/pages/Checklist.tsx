import { useMemo, useState } from 'react';
import type { Entry } from '../data/types';
import { ENTRIES, STORY } from '../data';
import { requestChapterComplete } from '../lib/actions';
import { CHAPTER_NOTES, REGIONS, SECTIONS, chapterLabel } from '../data/meta';
import { useProgress, type State } from '../lib/progress';
import { href } from '../lib/router';
import { countDone, isLost, isVisible } from '../lib/visibility';
import { Bar, CheckButton, EntryTags, LockedRow, ProgressSwitch } from '../components/ui';

type Filter = 'all' | 'todo' | 'done' | 'missable';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'todo', label: 'To do' },
  { id: 'done', label: 'Done' },
  { id: 'missable', label: 'Missable' },
];

function matches(e: Entry, q: string, f: Filter, s: State) {
  if (f === 'todo' && s.done[e.id]) return false;
  if (f === 'done' && !s.done[e.id]) return false;
  if (f === 'missable' && !e.missable) return false;
  if (!q) return true;
  const hay = `${e.name} ${(e.aka ?? []).join(' ')} ${e.place ?? ''} ${e.region ? REGIONS[e.region].label : ''} ${e.tip ?? ''}`.toLowerCase();
  return hay.includes(q);
}

/** Sections folded at first so the page stays short; searching opens them. */
const START_CLOSED = { heists: true, activities: true, collections: true, places: true, weapons: true, trophies: true };

export default function Checklist({ query, onClearQuery }: { query: string; onClearQuery: () => void }) {
  const s = useProgress();
  const [filter, setFilter] = useState<Filter>('all');
  const [closed, setClosed] = useState<Record<string, boolean>>(START_CLOSED);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const q = query.trim().toLowerCase();
  const showAll = s.showAllPins;

  const sections = useMemo(
    () =>
      SECTIONS.map((sec) => {
        const all = ENTRIES.filter((e) => sec.categories.includes(e.category)).sort(
          (a, b) => a.chapter - b.chapter || (a.missionNo ?? 0) - (b.missionNo ?? 0),
        );
        return { ...sec, all };
      }).filter((sec) => sec.all.length > 0),
    [],
  );

  let shownTotal = 0;

  return (
    <div id="checklist" className="flex scroll-mt-20 flex-col gap-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-xl font-bold">Checklist</h2>
        <a href={href.home} className="text-sm font-bold text-accent">
          Map ↑
        </a>
      </div>
      <div className="-mt-2">
        <ProgressSwitch />
      </div>

      <div className="flex flex-col gap-3">
        {q && (
          <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
            Showing matches for "{query.trim()}"
            <button type="button" onClick={onClearQuery} className="font-bold text-accent">
              Clear search
            </button>
          </p>
        )}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${
                filter === f.id ? 'border-accent bg-accent text-accent-fg' : 'border-line text-muted'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {sections.map((sec) => {
        // What the player can do now; the rest unlocks later.
        const available = sec.all.filter((e) => isVisible(e, s));
        const later = sec.all.length - available.length;
        // Named rows: what's available (or everything if the player chose to see spoilers here).
        const named = revealed[sec.id] ? sec.all : available;
        // "My progress only" off: also list locked entries, unnamed. Not in searches or filters.
        const placeholders = showAll && !revealed[sec.id] && !q && filter === 'all' ? sec.all.filter((e) => !isVisible(e, s)) : [];
        const shownNamed = named.filter((e) => matches(e, q, filter, s));
        const shown = [...shownNamed, ...placeholders];
        const unnamed = new Set(placeholders.map((e) => e.id));
        shownTotal += shown.length;
        if (!shown.length && (q || filter !== 'all')) return null;
        const total = showAll ? sec.all.length : available.length;
        const d = countDone(sec.all, s);
        const hiddenCount = showAll ? 0 : named.length === sec.all.length ? 0 : later;
        const open = !closed[sec.id] || !!q;

        // In-game 100% requirements first, then by chapter.
        const chapters: (number | 'goal')[] = [
          ...(shown.some((e) => e.goal) ? (['goal'] as const) : []),
          ...[...new Set(shown.filter((e) => !e.goal).map((e) => e.chapter))].sort((a, b) => a - b),
        ];

        return (
          <section key={sec.id} className="flex flex-col gap-2">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setClosed((c) => ({ ...c, [sec.id]: !c[sec.id] }))}
              className="flex flex-col gap-1.5 rounded-xl bg-surface-2 px-4 py-3 text-left"
            >
              <span className="flex items-center justify-between gap-3">
                <span className="font-display text-base font-bold">{sec.label}</span>
                <span className="num flex items-center gap-2 text-sm text-muted">
                  {d} of {total}
                  {!showAll && later > 0 && <span className="text-xs">· {later} more later</span>}
                  <svg viewBox="0 0 20 20" className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </span>
              <Bar done={d} total={total} />
            </button>

            {open && (
              <div className="flex flex-col gap-3">
                {chapters.map((ch) => (
                  <div key={ch} className="flex flex-col gap-1">
                    {sec.id === 'story' || chapters.length > 1 ? (
                      <div className="flex items-center justify-between gap-3 px-1 pt-2">
                        <h3 className="eyebrow">
                          {ch === 'goal' ? 'Needed for 100%' : ch === 0 ? 'Any time' : chapterLabel(ch, ch <= s.chapter)}
                        </h3>
                        {sec.id === 'story' && typeof ch === 'number' && ch > 0 && ch <= s.chapter &&
                          STORY.some((x) => x.chapter === ch && !s.done[x.id]) && (
                            <button
                              type="button"
                              onClick={() => requestChapterComplete(ch)}
                              className="shrink-0 rounded-full border border-line px-3 py-1 text-xs font-bold text-accent"
                            >
                              Mark chapter complete
                            </button>
                          )}
                      </div>
                    ) : null}
                    {sec.id === 'story' && ch !== 'goal' && ch <= s.chapter && CHAPTER_NOTES[ch] && !q && (
                      <p className="px-1 pb-1 text-sm text-muted">{CHAPTER_NOTES[ch]}</p>
                    )}
                    <ul className="flex flex-col divide-y divide-line">
                      {shown
                        .filter((e) => (ch === 'goal' ? !!e.goal : !e.goal && e.chapter === ch))
                        .map((e) => (
                          unnamed.has(e.id) ? (
                            <LockedRow key={e.id} entry={e} s={s} />
                          ) : (
                            <Row key={e.id} entry={e} done={!!s.done[e.id]} locked={!isVisible(e, s)} lost={isLost(e, s)} />
                          )
                        ))}
                    </ul>
                  </div>
                ))}
                {placeholders.length > 0 && (
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-xs text-muted">
                    Locked items stay unnamed until you unlock them.
                    <button type="button" onClick={() => setRevealed((r) => ({ ...r, [sec.id]: true }))} className="font-bold text-accent">
                      Show names (spoilers)
                    </button>
                  </p>
                )}
                {hiddenCount > 0 && (
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-dashed border-line px-4 py-3 text-sm text-muted">
                    {hiddenCount} more {hiddenCount === 1 ? 'unlocks' : 'unlock'} as you progress. Hidden so nothing is spoiled.
                    <button
                      type="button"
                      onClick={() => setRevealed((r) => ({ ...r, [sec.id]: true }))}
                      className="font-bold text-accent"
                    >
                      Show anyway
                    </button>
                  </p>
                )}
              </div>
            )}
          </section>
        );
      })}

      {shownTotal === 0 && (
        <p className="rounded-xl border border-line p-4 text-sm text-muted">
          Nothing matches{q ? ` "${query.trim()}"` : ''}. Try another word or switch the filter to All.
        </p>
      )}
    </div>
  );
}

function Row({ entry: e, done, locked, lost }: { entry: Entry; done: boolean; locked: boolean; lost: boolean }) {
  const meta = [
    e.missionNo ? `Mission ${e.missionNo}` : null,
    e.place ?? (e.region ? REGIONS[e.region].label : null),
    e.price,
    e.reward,
  ].filter(Boolean);
  return (
    <li className="flex items-start gap-3 py-3">
      <CheckButton entry={e} done={done} />
      <a href={href.item(e.id)} className="flex min-w-0 flex-1 flex-col gap-1">
        <span className={`font-medium leading-snug ${done ? 'text-muted line-through decoration-done/70' : ''}`}>{e.name}</span>
        {meta.length > 0 && <span className="num text-xs text-muted">{meta.join(' · ')}</span>}
        {e.tip && !done && <span className="text-sm leading-snug">{e.tip}</span>}
        <EntryTags entry={e} locked={locked} lost={lost} />
      </a>
      {e.spot && (
        <a
          href={href.map(e.spot)}
          aria-label={`Show ${e.name} on the map`}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted hover:text-accent"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M12 21s-6-5.3-6-10a6 6 0 1112 0c0 4.7-6 10-6 10z" strokeLinejoin="round" />
            <circle cx="12" cy="11" r="2.2" />
          </svg>
        </a>
      )}
    </li>
  );
}
