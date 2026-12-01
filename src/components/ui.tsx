import type { ReactNode } from 'react';
import type { Entry } from '../data/types';
import { BY_ID } from '../data';
import { requestToggle } from '../lib/actions';
import { CATEGORY_LABEL } from '../data/meta';
import { setShowAllPins, useProgress, type View } from '../lib/progress';
import { unlockHint } from '../lib/visibility';

export function CheckButton({ entry, done, size = 'md' }: { entry: Entry; done: boolean; size?: 'md' | 'lg' }) {
  const box = size === 'lg' ? 'h-11 w-11' : 'h-8 w-8';
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={`${done ? 'Untick' : 'Tick off'} ${entry.name}`}
      onClick={() => requestToggle(entry.id)}
      className={`${box} shrink-0 grid place-items-center rounded-full border-2 transition-colors ${
        done ? 'bg-done border-done text-done-fg' : 'border-line hover:border-accent text-transparent'
      }`}
    >
      <svg viewBox="0 0 20 20" className="h-1/2 w-1/2" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
        <path d="M4 10.5l4 4 8-9" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

export function Bar({ done, total }: { done: number; total: number }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
      <div className="h-full rounded-full bg-done transition-[width]" style={{ width: `${pct}%` }} />
    </div>
  );
}

type Tone = 'warn' | 'danger' | 'muted' | 'accent';
const TONES: Record<Tone, string> = {
  warn: 'text-warn border-warn/50',
  danger: 'text-danger border-danger/60',
  muted: 'text-muted border-line',
  accent: 'text-accent border-accent/50',
};

export function Tag({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-px text-[11px] font-bold tracking-wide ${TONES[tone]}`}>
      {children}
    </span>
  );
}

export function EntryTags({ entry, locked, lost }: { entry: Entry; locked?: boolean; lost?: boolean }) {
  const tags: ReactNode[] = [];
  if (entry.pointOfNoReturn) tags.push(<Tag key="pnr" tone="danger">Point of no return</Tag>);
  if (lost) tags.push(<Tag key="lost" tone="muted">Missed</Tag>);
  else if (entry.missable) tags.push(<Tag key="m" tone="warn">Missable</Tag>);
  if (entry.exclusive && entry.character === 'jason') tags.push(<Tag key="c" tone="muted">Jason only</Tag>);
  if (entry.exclusive && entry.character === 'lucia') tags.push(<Tag key="c" tone="muted">Lucia only</Tag>);
  if (entry.goal)
    tags.push(
      <Tag key="g" tone="accent">
        100%: need {entry.goal.unit === '$' ? '$' + entry.goal.need.toLocaleString('en-US') : entry.goal.need}
        {entry.goal.of ? ` of ${entry.goal.of}` : ''}
      </Tag>,
    );
  if (entry.tier) tags.push(<Tag key="t" tone="accent">{cap(entry.tier)}</Tag>);
  if (locked) tags.push(<Tag key="locked" tone="muted">Locked</Tag>);
  return tags.length ? <div className="flex flex-wrap gap-1.5">{tags}</div> : null;
}

/** "Lost after Coming Home", or a spoiler-safe version if that mission is still hidden. */
export function lostAfterText(entry: Entry, currentChapter: number): string | null {
  if (!entry.lostAfter) return null;
  const target = BY_ID[entry.lostAfter];
  if (!target || target.chapter > currentChapter) return 'Lost later in the story';
  return `Lost once ${target.name} starts`;
}

export function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "My progress only" switch. Off shows everything, with locked entries unnamed. Shared by the map and checklist. */
export function ProgressSwitch() {
  const { showAllPins } = useProgress();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!showAllPins}
      onClick={() => setShowAllPins(!showAllPins)}
      className="flex shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-medium"
    >
      <span className={`relative h-4 w-7 rounded-full transition-colors ${showAllPins ? 'bg-line' : 'bg-done'}`} aria-hidden="true">
        <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-fg transition-all ${showAllPins ? 'left-0.5' : 'left-3.5'}`} />
      </span>
      My progress only
    </button>
  );
}

/** A locked entry: what kind it is and what unlocks it, never its name. Can't be ticked. */
export function LockedRow({ entry: e, s }: { entry: Entry; s: View }) {
  return (
    <li className="flex items-start gap-3 py-3 text-muted">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-dashed border-line" aria-hidden="true">
        <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="4.5" y="9" width="11" height="8" rx="1.5" />
          <path d="M7 9V6.5a3 3 0 016 0V9" />
        </svg>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-medium">Locked · {CATEGORY_LABEL[e.category]}</span>
        <span className="text-xs">{unlockHint(e, s)}</span>
      </span>
    </li>
  );
}
