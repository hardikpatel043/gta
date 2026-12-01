import { useState } from 'react';
import { BY_ID, CHOICE_BY_MISSION, PLACE_BY_ID, WALKTHROUGHS, unlockedBy } from '../data';
import { MAP_H, MAP_URL, MAP_W } from '../map/basemap';
import { REGIONS, SECTIONS, chapterLabel } from '../data/meta';
import type { Entry } from '../data/types';
import { useProgress } from '../lib/progress';
import { goBack, href } from '../lib/router';
import { missionSearchUrl } from '../lib/youtube';
import { isVisible, unlockHint } from '../lib/visibility';
import { CheckButton, EntryTags, cap, lostAfterText } from '../components/ui';

const PLAY_AS = { jason: 'Jason', lucia: 'Lucia', both: 'Jason and Lucia' } as const;

export default function Item({ id }: { id: string }) {
  const s = useProgress();
  const [peek, setPeek] = useState(false);
  const e = BY_ID[id];

  if (!e) {
    return (
      <div className="flex flex-col gap-3">
        <h1 className="font-display text-2xl font-bold">Not found</h1>
        <p className="text-muted">That entry doesn't exist. It may have been renamed.</p>
        <a href={href.checklist} className="text-accent">
          Back to the checklist
        </a>
      </div>
    );
  }

  const section = SECTIONS.find((x) => x.categories.includes(e.category));
  const done = !!s.done[e.id];

  if (!isVisible(e, s) && !peek && !s.showAllPins) {
    return (
      <div className="flex flex-col gap-4">
        <a href={href.checklist} onClick={goBack} className="text-sm text-muted">
          ← Back
        </a>
        <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-line p-5">
          <p className="font-display text-lg font-bold">Locked for now</p>
          <p className="text-sm text-muted">
            {unlockHint(e, s)}. It stays hidden so nothing is spoiled.
          </p>
          <button type="button" onClick={() => setPeek(true)} className="self-start rounded-full border border-accent px-4 py-2 text-sm font-bold text-accent">
            Show anyway
          </button>
        </div>
      </div>
    );
  }

  const facts: [string, React.ReactNode][] = [];
  if (e.missionNo) facts.push(['Mission', <span className="num">{e.missionNo}</span>]);
  if (e.place || e.region) facts.push(['Where', [e.place, e.region && REGIONS[e.region].label].filter(Boolean).join(', ')]);
  if (e.chapter > 0) facts.push(['Chapter', chapterLabel(e.chapter, true)]);
  if (e.character) facts.push(['Play as', PLAY_AS[e.character] + (e.exclusive ? ' only' : '')]);
  if (e.price) facts.push(['Price', e.price]);
  if (e.reward) facts.push(['Reward', e.reward]);
  if (e.tier) facts.push(['Trophy tier', cap(e.tier)]);
  if (e.trophy && BY_ID[e.trophy]) {
    const t = BY_ID[e.trophy];
    facts.push(['Trophy', <a href={href.item(t.id)} className="text-accent underline underline-offset-4">{t.name}</a>]);
  }

  const needs = (e.requires ?? []).map((r) => BY_ID[r]).filter(Boolean);
  const opens = unlockedBy(e.id).filter((x) => isVisible(x, s));
  const countsFor = Object.values(BY_ID).filter((x) => x.trophy === e.id);
  const lost = lostAfterText(e, s.chapter);

  return (
    <article className="flex flex-col gap-6">
      <a href={href.checklist} onClick={goBack} className="text-sm text-muted">
        ← Back
      </a>

      <header className="flex flex-col gap-3">
        <p className="eyebrow">{section?.label}</p>
        <h1 className="font-display text-3xl font-bold leading-tight">{e.name}</h1>
        {e.aka?.length ? <p className="text-sm text-muted">Also called {e.aka.join(', ')}</p> : null}
        <EntryTags entry={e} locked={!isVisible(e, s)} />
        {!isVisible(e, s) && <p className="text-sm text-muted">{unlockHint(e, s)}.</p>}
      </header>

      <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4">
        <CheckButton entry={e} done={done} size="lg" />
        <span className="font-medium">{done ? 'Done. Nice.' : 'Mark as done'}</span>
      </div>

      {e.pointOfNoReturn && (
        <Callout tone="danger" title="Point of no return">
          Starting this locks you out of earlier content. Make a manual save and finish any missables first.
        </Callout>
      )}
      {e.missable && (
        <Callout tone="warn" title="Missable">
          {lost ? `${lost}.` : 'This can be lost for good.'} Do it as soon as you can.
        </Callout>
      )}

      {e.tip && <p className="text-base leading-relaxed">{e.tip}</p>}

      {WALKTHROUGHS[e.id] && (
        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4" aria-labelledby="how-to">
          <h2 id="how-to" className="font-display text-base font-bold">
            How to do it
          </h2>
          <ol className="flex flex-col gap-2.5">
            {WALKTHROUGHS[e.id].map((step, i) => (
              <li key={i} className="flex gap-3 text-sm leading-relaxed">
                <span className="num grid h-6 w-6 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-bold text-accent">
                  {i + 1}
                </span>
                <span className="min-w-0 pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
          <p className="text-xs text-muted">Steps follow the in-game objectives. Spoilers for this mission only.</p>
        </section>
      )}

      {CHOICE_BY_MISSION[e.id] && (
        <a href={href.guide('choices')} className="flex items-center justify-between gap-3 rounded-2xl border border-accent/50 bg-surface px-4 py-3">
          <span className="min-w-0">
            <span className="block font-medium">This mission has a choice</span>
            <span className="block text-xs text-muted">{CHOICE_BY_MISSION[e.id]} See what each option leads to.</span>
          </span>
          <span className="shrink-0 text-sm font-bold text-accent">Guide →</span>
        </a>
      )}

      {(e.category === 'story' || e.category === 'side') && (
        <a
          href={missionSearchUrl(e.name)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3"
        >
          <span className="min-w-0">
            <span className="block font-medium">Watch this mission</span>
            <span className="block text-xs text-muted">Walkthrough videos on YouTube</span>
          </span>
          <span className="shrink-0 text-sm font-bold text-accent">YouTube ↗</span>
        </a>
      )}

      {facts.length > 0 && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-sm">
          {facts.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted">{k}</dt>
              <dd className="min-w-0">{v}</dd>
            </div>
          ))}
        </dl>
      )}

      <LinkList title="Do these first" list={needs} done={s.done} />
      <LinkList title="This opens up" list={opens} done={s.done} />
      <LinkList title="Counts towards this trophy" list={countsFor} done={s.done} />

      {e.spot && PLACE_BY_ID[e.spot] && <MiniMap spot={e.spot} />}
    </article>
  );
}

function Callout({ tone, title, children }: { tone: 'warn' | 'danger'; title: string; children: React.ReactNode }) {
  const c = tone === 'warn' ? 'border-warn/50 text-warn' : 'border-danger/60 text-danger';
  return (
    <div className={`rounded-2xl border bg-surface p-4 ${c}`}>
      <p className="text-sm font-bold">{title}</p>
      <p className="text-sm text-fg">{children}</p>
    </div>
  );
}

function LinkList({ title, list, done }: { title: string; list: Entry[]; done: Record<string, number> }) {
  if (!list.length) return null;
  return (
    <section className="flex flex-col gap-2">
      <h2 className="eyebrow">{title}</h2>
      <ul className="flex flex-col gap-1">
        {list.map((x) => (
          <li key={x.id}>
            <a href={href.item(x.id)} className="flex items-center gap-2 text-sm">
              <span className={`h-2 w-2 shrink-0 rounded-full ${done[x.id] ? 'bg-done' : 'bg-line'}`} aria-hidden="true" />
              <span className={done[x.id] ? 'text-muted line-through' : 'text-fg'}>{x.name}</span>
              <span className="sr-only">{done[x.id] ? '(done)' : '(not done)'}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function MiniMap({ spot }: { spot: string }) {
  const p = PLACE_BY_ID[spot];
  const w = 400;
  const h = 250;
  return (
    <a href={href.map(spot)} className="flex flex-col overflow-hidden rounded-2xl border border-line">
      <svg
        viewBox={`${p.x - w / 2} ${p.y - h / 2} ${w} ${h}`}
        className="block aspect-[8/5] w-full max-w-full bg-[var(--map-sea)]"
        role="img"
        aria-label={`Map showing ${p.name}`}
      >
        <image href={MAP_URL} width={MAP_W} height={MAP_H} />
        <circle cx={p.x} cy={p.y} r="18" fill="var(--accent)" opacity="0.3" />
        <circle cx={p.x} cy={p.y} r="8" fill="var(--accent)" stroke="#fff" strokeWidth="3" />
      </svg>
      <span className="flex items-center justify-between gap-3 bg-surface px-4 py-3 text-sm">
        <span className="min-w-0 truncate">
          {p.name}
          {p.approx && <span className="text-warn"> · approximate</span>}
        </span>
        <span className="shrink-0 font-bold text-accent">Open map</span>
      </span>
    </a>
  );
}
