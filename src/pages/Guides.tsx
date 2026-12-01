import { useState } from 'react';
import { BY_ID, CHOICES } from '../data';
import type { Choice } from '../data/types';
import { useProgress, type View } from '../lib/progress';
import { href } from '../lib/router';
import { isVisible, unlockHint } from '../lib/visibility';
import { Tag } from '../components/ui';

/** Library of guides. Each one is its own page at #guide-<id>. */
export const GUIDES: { id: string; title: string; blurb: string }[] = [
  { id: 'choices', title: 'Choices & endings', blurb: 'Every big decision, what each option leads to, and what decides the ending.' },
];

export default function Guides() {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-bold">Guides</h1>
        <p className="text-sm text-muted">Short, spoiler-aware guides in plain words. More are on the way.</p>
      </header>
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
