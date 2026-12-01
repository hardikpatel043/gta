import { useState } from 'react';
import type { Entry } from '../data/types';
import { PLACE_BY_ID, STORY } from '../data';
import { useProgress } from '../lib/progress';
import { href } from '../lib/router';
import { nextStory, openMissables, readyToPlay } from '../lib/visibility';
import { CheckButton, lostAfterText } from './ui';

const FEW = 3;

/** The bits of "progress" worth seeing between the map and the checklist. */
export default function Highlights() {
  const s = useProgress();
  const missables = openMissables(s);
  const ready = readyToPlay(s);
  const storyDone = !nextStory(s) && STORY.every((e) => s.done[e.id]);

  if (!storyDone && !missables.length && !ready.length) return null;

  return (
    <div id="highlights" className="flex scroll-mt-20 flex-col gap-6">
      {storyDone && (
        <section className="flex flex-col gap-2 rounded-2xl border border-done/60 bg-surface p-4">
          <p className="font-display text-base font-bold">Story complete</p>
          <p className="text-sm text-muted">
            The in-game 100% checklist is now open under Progress. Everything left below counts towards it.
          </p>
        </section>
      )}

      {missables.length > 0 && (
        <ShortList
          title="Don't miss these"
          tone="warn"
          note="Gone for good once the story moves on. Most urgent first."
          list={missables}
          sub={(e) => lostAfterText(e, s.chapter) ?? 'Missable'}
        />
      )}

      {ready.length > 0 && (
        <ShortList
          title="Ready to play"
          tone="done"
          note="Unlocked by your progress and not done yet."
          list={ready}
          sub={(e) => e.place ?? ''}
        />
      )}
    </div>
  );
}

function ShortList({
  title,
  tone,
  note,
  list,
  sub,
}: {
  title: string;
  tone: 'warn' | 'done';
  note: string;
  list: Entry[];
  sub: (e: Entry) => string;
}) {
  const [all, setAll] = useState(false);
  const shown = all ? list : list.slice(0, FEW);
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className={`eyebrow ${tone === 'warn' ? 'text-warn' : 'text-done'}`}>
          {title} <span className="num text-muted">· {list.length}</span>
        </h2>
      </div>
      <p className="text-sm text-muted">{note}</p>
      <ul className={`flex flex-col divide-y divide-line rounded-2xl border bg-surface ${tone === 'warn' ? 'border-warn/40' : 'border-line'}`}>
        {shown.map((e) => (
          <li key={e.id} className="flex items-center gap-3 px-4 py-3">
            <CheckButton entry={e} done={false} />
            <a href={href.item(e.id)} className="min-w-0 flex-1">
              <span className="block font-medium">{e.name}</span>
              {sub(e) && <span className={`block text-xs ${tone === 'warn' ? 'text-warn' : 'text-muted'}`}>{sub(e)}</span>}
            </a>
            {e.spot && PLACE_BY_ID[e.spot] && (
              <a href={href.map(e.spot)} className="shrink-0 rounded-full border border-line px-3 py-1 text-xs font-bold text-accent">
                Map
              </a>
            )}
          </li>
        ))}
      </ul>
      {list.length > FEW && (
        <button type="button" onClick={() => setAll((v) => !v)} className="self-start text-sm font-bold text-accent">
          {all ? 'Show fewer' : `Show all ${list.length}`}
        </button>
      )}
    </section>
  );
}
