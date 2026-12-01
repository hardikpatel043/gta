import { useEffect, useRef } from 'react';
import { BY_ID, PLACE_BY_ID } from '../data';
import { SECTIONS } from '../data/meta';
import { cancelPending, confirmPending, dismissUnlocked, useUi } from '../lib/actions';
import { href } from '../lib/router';

const sectionLabel = (cat: string) => SECTIONS.find((s) => s.categories.includes(cat as never))?.label ?? '';
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Asks before ticking or unticking things out of order. */
export function ConfirmSheet() {
  const { pending } = useUi();
  const primary = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (pending) primary.current?.focus();
  }, [pending]);
  if (!pending) return null;

  const target = BY_ID[pending.id];
  const names = pending.others.map((id) => BY_ID[id]?.name).filter(Boolean) as string[];
  const shown = names.slice(0, 6);
  const more = names.length - shown.length;

  let title = '';
  let body = '';
  let action = '';
  if (pending.kind === 'tick') {
    title = 'Do the earlier steps first?';
    body = `${target?.name} comes after ${plural(names.length, 'step', 'steps')} you haven't ticked yet.`;
    action = `Mark all ${names.length + 1} as done`;
  } else if (pending.kind === 'untick') {
    title = 'Untick what came after it?';
    body = `You've ticked ${plural(names.length, 'thing', 'things')} that depend on ${target?.name}.`;
    action = `Untick all ${names.length + 1}`;
  } else if (pending.kind === 'chapter') {
    title = `Mark Chapter ${pending.id} complete?`;
    body = 'Choose what you have finished. Anything still open from earlier in the story is marked too, so your progress stays in order.';
    action = `Story missions (${names.length})`;
  } else {
    title = `Jump to Chapter ${pending.id}?`;
    body = names.length
      ? `This marks ${plural(names.length, 'story mission', 'story missions')} from the earlier chapters as done. Side content stays as it is.`
      : 'Your earlier story missions are already done.';
    action = `Jump to Chapter ${pending.id}`;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 md:items-center" role="presentation" onClick={cancelPending}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="gutter w-full max-w-[32rem]"
        style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom, 0px))' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 shadow-2xl">
          <h2 id="confirm-title" className="font-display text-lg font-bold">
            {title}
          </h2>
          <p className="text-sm text-muted">{body}</p>
          {pending.kind !== 'jump' && pending.kind !== 'chapter' && shown.length > 0 && (
            <ul className="flex flex-col gap-1 rounded-xl bg-surface-2 px-3 py-2 text-sm">
              {shown.map((n) => (
                <li key={n}>{n}</li>
              ))}
              {more > 0 && <li className="text-muted">and {more} more</li>}
            </ul>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            {(pending.kind !== 'chapter' || names.length > 0) && (
              <button
                ref={primary}
                type="button"
                onClick={() => confirmPending()}
                className="rounded-full bg-accent px-4 py-2 text-sm font-bold text-accent-fg"
              >
                {action}
              </button>
            )}
            {pending.kind === 'chapter' && (pending.all?.length ?? 0) > 0 && (
              <button
                type="button"
                onClick={() => confirmPending('all')}
                className="rounded-full border border-accent px-4 py-2 text-sm font-bold text-accent"
              >
                Everything in Chapter {pending.id} ({pending.all?.length})
              </button>
            )}
            <button type="button" onClick={cancelPending} className="rounded-full border border-line px-4 py-2 text-sm">
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Shows what a tick just opened up, with links to each item and its map pin. */
export function UnlockedSheet() {
  const { unlocked } = useUi();
  if (!unlocked.length) return null;
  const list = unlocked.map((id) => BY_ID[id]).filter(Boolean);
  const shown = list.slice(0, 5);
  const more = list.length - shown.length;

  return (
    <div
      className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom,0px))] z-40 md:bottom-4"
      role="status"
      aria-live="polite"
    >
      <div className="gutter">
        <div className="mx-auto flex max-h-[50dvh] max-w-[44rem] flex-col overflow-hidden rounded-2xl border border-done/60 bg-surface shadow-2xl">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <p className="font-display text-base font-bold">
              <span className="text-done">Unlocked</span> · {plural(list.length, 'new thing', 'new things')}
            </p>
            <button
              type="button"
              onClick={dismissUnlocked}
              aria-label="Close"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-muted"
            >
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <ul className="flex flex-col divide-y divide-line overflow-y-auto px-4">
            {shown.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-2.5">
                <a href={href.item(e.id)} onClick={dismissUnlocked} className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{e.name}</span>
                  <span className="text-xs text-muted">
                    {sectionLabel(e.category)}
                    {e.missable ? ' · Missable' : ''}
                  </span>
                </a>
                {e.spot && PLACE_BY_ID[e.spot] && (
                  <a
                    href={href.map(e.spot)}
                    onClick={dismissUnlocked}
                    className="shrink-0 rounded-full border border-line px-3 py-1 text-xs font-bold text-accent"
                  >
                    Map
                  </a>
                )}
              </li>
            ))}
          </ul>
          {more > 0 && (
            <a href={href.checklist} onClick={dismissUnlocked} className="border-t border-line px-4 py-2.5 text-sm font-bold text-accent">
              {more} more in the checklist
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
