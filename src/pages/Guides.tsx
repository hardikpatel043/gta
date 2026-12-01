import { useState } from 'react';
import { BY_ID, CHOICES, GUIDE_DATA } from '../data';
import type { Choice, GuideData, GuideItem } from '../data/types';
import { useProgress, type View } from '../lib/progress';
import { href } from '../lib/router';
import { isVisible, unlockHint } from '../lib/visibility';
import { Tag } from '../components/ui';

/** Library of guides. Each one is its own page at #guide-<id>. */
export const GUIDES: { id: string; title: string; blurb: string }[] = [
  { id: 'roadmap', title: '', blurb: '' },
  { id: 'choices', title: 'Choices & endings', blurb: 'Every big decision, what each option leads to, and what decides the ending.' },
  ...GUIDE_DATA.filter((g) => g.id !== 'roadmap').map(({ id, title, blurb }) => ({ id, title, blurb })),
].map((g) => (g.title ? g : { ...g, ...GUIDE_DATA.find((x) => x.id === g.id)! }));

const LATEST = GUIDE_DATA.find((g) => g.id === 'news')?.sections.find((x) => x.kind === 'timeline')?.items[0];

export default function Guides() {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-bold">Guides</h1>
        <p className="text-sm text-muted">Short, spoiler-aware guides in plain words.</p>
      </header>
      {LATEST && (
        <a href={href.guide('news')} className="flex items-center gap-3 rounded-2xl border border-accent/40 bg-surface p-4">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-xs font-bold uppercase tracking-wide text-muted">Latest · {formatDate(LATEST.date!)}</span>
            <span className="truncate font-medium">{LATEST.title}</span>
          </span>
          <span className="shrink-0 text-sm font-bold text-accent">News →</span>
        </a>
      )}
      <ul className="grid gap-3 sm:grid-cols-2">
        {GUIDES.map((g) => (
          <li key={g.id}>
            <a href={href.guide(g.id)} className="flex h-full flex-col gap-1 rounded-2xl border border-line bg-surface p-4">
              <span className="font-display text-base font-bold">{g.title}</span>
              <span className="text-sm text-muted">{g.blurb}</span>
              <span className="pt-1 text-sm font-bold text-accent">Open →</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Guide({ id }: { id: string }) {
  if (id === 'choices') return <ChoicesGuide />;
  const g = GUIDE_DATA.find((x) => x.id === id);
  if (g) return <GenericGuide g={g} />;
  return (
    <div className="flex flex-col gap-3">
      <a href={href.guides} className="text-sm text-muted">
        ← Guides
      </a>
      <p className="text-muted">That guide doesn't exist yet.</p>
    </div>
  );
}

function ChoicesGuide() {
  const s = useProgress();
  const show = (missionId: string) => s.showAllPins || isVisible(BY_ID[missionId], s);
  const open = CHOICES.choices.filter((c) => show(c.mission));
  const hidden = CHOICES.choices.length - open.length;
  const endingsOpen = show(CHOICES.endings.mission) || s.chapter >= 5;

  return (
    <article className="flex flex-col gap-6">
      <a href={href.guides} className="text-sm text-muted">
        ← Guides
      </a>
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-bold">Choices & endings</h1>
        <p className="text-sm text-muted">
          Tap an option to see what it leads to. Choices show up once you reach their mission, so nothing is spoiled early.
        </p>
      </header>

      <section className="flex flex-col gap-4" aria-labelledby="choices-h">
        <h2 id="choices-h" className="eyebrow">
          Big decisions
        </h2>
        {open.map((c) => (
          <ChoiceCard key={c.id} c={c} s={s} />
        ))}
        {hidden > 0 && (
          <p className="rounded-xl border border-dashed border-line px-4 py-3 text-sm text-muted">
            {hidden} more {hidden === 1 ? 'choice unlocks' : 'choices unlock'} as you progress.
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="endings-h">
        <h2 id="endings-h" className="eyebrow">
          The endings
        </h2>
        {endingsOpen ? (
          <Reveal label="Show how the endings work (big spoilers)">
            <ul className="flex flex-col gap-2 text-sm leading-relaxed">
              {CHOICES.endings.points.map((p) => (
                <li key={p} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        ) : (
          <p className="rounded-xl border border-dashed border-line px-4 py-3 text-sm text-muted">
            The ending guide unlocks in Chapter 5.
          </p>
        )}
      </section>

      <p className="text-xs text-muted">Based on Dexerto and GTABase, written in our own words.</p>
    </article>
  );
}

function ChoiceCard({ c, s }: { c: Choice; s: View }) {
  const mission = BY_ID[c.mission];
  const locked = !isVisible(mission, s);
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
      <div className="flex flex-col gap-1">
        <p className="font-display text-base font-bold">{c.title}</p>
        <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <a href={href.item(mission.id)} className="font-bold text-accent">
            {mission.name}
          </a>
          {mission.chapter > 0 && <span>· Chapter {mission.chapter}</span>}
          {locked && <Tag tone="muted">Locked · {unlockHint(mission, s)}</Tag>}
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {c.options.map((o) => (
          <Reveal key={o.label} label={o.label} compact>
            <p className="text-sm leading-relaxed">{o.result}</p>
          </Reveal>
        ))}
      </div>
    </div>
  );
}

/** Content stays blurred until tapped. */
function Reveal({ label, compact, children }: { label: string; compact?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`flex flex-col gap-2 rounded-xl border border-line ${compact ? 'p-3' : 'p-4'} ${open ? 'bg-surface' : 'bg-surface-2'}`}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex items-center justify-between gap-3 text-left">
        <span className="font-medium">{label}</span>
        <span className="shrink-0 text-xs font-bold text-accent">{open ? 'Hide' : 'Reveal'}</span>
      </button>
      {open ? children : <div className="h-8 rounded-md bg-line/60 blur-[2px]" aria-hidden="true" />}
    </div>
  );
}

/** Guides made of lists, steps, cards or Q&A. Items tied to a mission stay hidden until it's unlocked. */
function GenericGuide({ g }: { g: GuideData }) {
  const s = useProgress();
  const shown = (it: GuideItem) => !it.unlock || s.showAllPins || !!s.done[it.unlock] || isVisible(BY_ID[it.unlock], s);
  return (
    <article className="flex flex-col gap-6">
      <a href={href.guides} className="text-sm text-muted">
        ← Guides
      </a>
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-bold">{g.title}</h1>
        <p className="text-sm text-muted">{g.blurb}</p>
      </header>
      {g.sections.map((sec) => {
        const items = sec.items.filter(shown);
        const hidden = sec.items.length - items.length;
        return (
          <section key={sec.heading} className="flex flex-col gap-3">
            <h2 className="eyebrow">{sec.heading}</h2>
            {sec.kind === 'list' && (
              <ul className="flex flex-col gap-2.5">
                {items.map((it, i) => (
                  <li key={i} className="flex gap-3 text-sm leading-relaxed">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                    <span className="flex min-w-0 flex-col gap-1">
                      <span>{it.text}</span>
                      <ItemLink link={it.link} />
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {sec.kind === 'steps' && (
              <ol className="flex flex-col">
                {items.map((it, i) => (
                  <li key={i} className="relative flex gap-3 pb-5">
                    {i < items.length - 1 && <span className="absolute left-[13px] top-8 bottom-0 w-0.5 bg-line" aria-hidden="true" />}
                    <span className="num grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-accent-fg">{i + 1}</span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1 pt-0.5">
                      <span className="font-medium">{it.title}</span>
                      <span className="text-sm leading-relaxed text-muted">{it.text}</span>
                      <ItemLink link={it.link} />
                    </span>
                  </li>
                ))}
              </ol>
            )}
            {sec.kind === 'cards' && (
              <ul className="grid gap-3 sm:grid-cols-2">
                {items.map((it, i) => (
                  <li key={i} className="flex flex-col gap-1.5 rounded-2xl border border-line bg-surface p-4">
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display text-base font-bold">{it.title}</span>
                      {it.tag && <Tag tone="accent">{it.tag}</Tag>}
                    </span>
                    <span className="text-sm leading-relaxed">{it.text}</span>
                    <ItemLink link={it.link} />
                  </li>
                ))}
              </ul>
            )}
            {sec.kind === 'qa' && (
              <ul className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-surface">
                {items.map((it, i) => (
                  <li key={i}>
                    <details className="group px-4 py-3">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-medium">
                        {it.q}
                        <span className="shrink-0 text-accent transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                      </summary>
                      <p className="pt-2 text-sm leading-relaxed text-muted">{it.a}</p>
                    </details>
                  </li>
                ))}
              </ul>
            )}
            {sec.kind === 'people' && (
              <ul className="grid gap-3 sm:grid-cols-2">
                {items.map((it) => (
                  <li key={it.title} className="flex gap-3 rounded-2xl border border-line bg-surface p-4">
                    <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent font-display text-sm font-bold text-accent-fg">
                      {initials(it.title!)}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="font-display text-base font-bold leading-tight">{it.title}</span>
                      <span className="text-xs font-bold uppercase tracking-wide text-accent">{it.tag}</span>
                      <span className="pt-1 text-sm leading-relaxed">{it.text}</span>
                      {it.link && BY_ID[it.link] && (
                        <a href={href.item(it.link)} className="pt-1 text-sm font-bold text-accent">
                          {BY_ID[it.link].category === 'story' ? `First seen in ${BY_ID[it.link].name}` : BY_ID[it.link].name} →
                        </a>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {sec.kind === 'timeline' && (
              <ol className="flex flex-col">
                {items.map((it, i) => (
                  <li key={it.date ?? i} className="relative flex gap-3 pb-6">
                    {i < items.length - 1 && <span className="absolute left-[5px] top-4 bottom-0 w-0.5 bg-line" aria-hidden="true" />}
                    <span className={`mt-1.5 h-3 w-3 shrink-0 rounded-full ${i === 0 ? 'bg-accent' : 'border-2 border-accent bg-bg'}`} aria-hidden="true" />
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <time dateTime={it.date} className="num text-xs font-bold uppercase tracking-wide text-muted">
                        {formatDate(it.date!)}
                      </time>
                      <span className="font-display text-base font-bold leading-tight">{it.title}</span>
                      <span className="text-sm leading-relaxed">{it.text}</span>
                      <ItemLink link={it.link} />
                    </span>
                  </li>
                ))}
              </ol>
            )}
            {sec.kind === 'codes' && (
              <ul className="flex flex-col gap-3">
                {items.map((it) => (
                  <li key={it.code} className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-4">
                    <span className="font-display text-base font-bold">{it.title}</span>
                    <span className="text-sm leading-relaxed">{it.text}</span>
                    <Code code={it.code!} />
                    <span className="text-sm text-muted">
                      <span className="font-medium text-fg">Unlock: </span>
                      {it.need}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {hidden > 0 && (
              <p className="text-xs text-muted">
                {hidden} more {hidden === 1 ? 'unlocks' : 'unlock'} as you progress.
              </p>
            )}
          </section>
        );
      })}
      <p className="text-xs text-muted">{credit(g.sources)}</p>
    </article>
  );
}

const SOURCE_NAME: Record<string, string> = { powerpyx: 'PowerPyx', gtabase: 'GTABase', vandal: 'Vandal', gtaboss: 'GTA Boss', rockstar: 'Rockstar', take2: 'Take-Two', press: 'the news reports linked above', pmt: 'our checklist research' };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** 2026-11-30 → 30 Nov 2026, without time-zone surprises. */
function formatDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

function initials(name: string) {
  const words = name.split(' ').filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : name[0]).toUpperCase();
}

function credit(sources: string[]) {
  const names = sources.map((x) => SOURCE_NAME[x] ?? x);
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
  return `Based on ${list}, written in our own words.`;
}

const ARROW: Record<string, { sym: string; word: string }> = {
  U: { sym: '↑', word: 'up' },
  D: { sym: '↓', word: 'down' },
  L: { sym: '←', word: 'left' },
  R: { sym: '→', word: 'right' },
};

/** A D-pad sequence as large arrow keys, read out as words for screen readers. */
function Code({ code }: { code: string }) {
  const keys = code.split('');
  return (
    <span role="img" aria-label={`Code: ${keys.map((k) => ARROW[k].word).join(', ')}`} className="flex flex-wrap gap-1 sm:gap-1.5">
      {keys.map((k, i) => (
        <span key={i} aria-hidden="true" className="grid h-8 w-[26px] place-items-center rounded-md border border-line bg-bg text-base font-bold text-accent sm:h-9 sm:w-9 sm:rounded-lg sm:text-lg">
          {ARROW[k].sym}
        </span>
      ))}
    </span>
  );
}

function ItemLink({ link }: { link?: string }) {
  if (!link) return null;
  if (link.startsWith('http')) {
    return (
      <a href={link} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-accent">
        Open {new URL(link).hostname.replace('www.', '')} ↗
      </a>
    );
  }
  const to = link.startsWith('#') ? link : href.item(link);
  const label = link === '#checklist' ? 'Open the checklist' : link === '#progress' ? 'See what not to miss' : 'Open in the checklist';
  return (
    <a href={to} className="text-sm font-bold text-accent">
      {label} →
    </a>
  );
}
