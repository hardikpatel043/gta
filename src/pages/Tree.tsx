import type { Entry } from '../data/types';
import { BY_ID, STORY, unlockedBy } from '../data';
import { CHAPTERS, CHAPTER_NOTES, chapterLabel } from '../data/meta';
import { setChapter, useProgress, type State } from '../lib/progress';
import { href } from '../lib/router';
import { countDone, isVisible, nextStory } from '../lib/visibility';
import { Bar, CheckButton, Tag } from '../components/ui';

const PLAY_AS = { jason: 'Jason', lucia: 'Lucia', both: 'Jason & Lucia' } as const;

type Status = 'done' | 'open' | 'locked';

function statusOf(e: Entry, s: State): Status {
  if (s.done[e.id]) return 'done';
  const waiting = (e.requires ?? []).filter((r) => BY_ID[r] && !s.done[r]);
  return waiting.length ? 'locked' : 'open';
}

export default function Tree() {
  const s = useProgress();
  const next = nextStory(s);
  const visible = CHAPTERS.filter((c) => c.no <= s.chapter);
  const hidden = CHAPTERS.filter((c) => c.no > s.chapter);

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-bold">Mission Tree</h1>
        <p className="text-sm text-muted">
          The story in play order. Side missions branch off the mission that opens them up. Many missions in a chapter
          open at once, so you don't have to follow the order exactly.
        </p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Legend">
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-done" aria-hidden="true" /> Done
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-accent" aria-hidden="true" /> Available now
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-line" aria-hidden="true" /> Not unlocked yet
          </li>
        </ul>
      </header>

      {visible.map((ch) => {
        const list = STORY.filter((e) => e.chapter === ch.no);
        if (!list.length) return null;
        const d = countDone(list, s);
        return (
          <section key={ch.no} className="flex flex-col gap-3" aria-labelledby={`ch-${ch.no}`}>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <h2 id={`ch-${ch.no}`} className="font-display text-lg font-bold">
                  {chapterLabel(ch.no, true)}
                </h2>
                <span className="num shrink-0 text-sm text-muted">
                  {d}/{list.length}
                </span>
              </div>
              <Bar done={d} total={list.length} />
              {CHAPTER_NOTES[ch.no] && <p className="pt-1 text-sm text-muted">{CHAPTER_NOTES[ch.no]}</p>}
            </div>
            <ol className="relative flex flex-col">
              {list.map((e, i) => (
                <Node key={e.id} entry={e} s={s} isNext={next?.id === e.id} last={i === list.length - 1} />
              ))}
            </ol>
          </section>
        );
      })}

      {hidden.length > 0 && (
        <section className="flex flex-col gap-3 rounded-2xl border border-dashed border-line p-4">
          <p className="font-display text-base font-bold">
            {hidden.length === 1 ? `Chapter ${hidden[0].no} is hidden` : `Chapters ${hidden[0].no}–${hidden[hidden.length - 1].no} are hidden`}
          </p>
          <p className="text-sm text-muted">
            They stay hidden so the tree doesn't spoil the story. Unlock the next chapter when you get there.
          </p>
          <button
            type="button"
            onClick={() => setChapter(hidden[0].no)}
            className="self-start rounded-full border border-accent px-4 py-2 text-sm font-bold text-accent"
          >
            I'm on Chapter {hidden[0].no}
          </button>
        </section>
      )}
    </div>
  );
}

function Node({ entry: e, s, isNext, last }: { entry: Entry; s: State; isNext: boolean; last: boolean }) {
  const status = statusOf(e, s);
  const waiting = (e.requires ?? []).map((r) => BY_ID[r]).filter((r) => r && !s.done[r.id]);
  const branches = unlockedBy(e.id).filter((x) => x.category !== 'story' && isVisible(x, s.chapter));
  const trophy = e.trophy ? BY_ID[e.trophy] : undefined;

  return (
    <li className="relative flex gap-3 pb-5">
      {!last && (
        <span
          className={`absolute left-[15px] top-9 bottom-0 w-0.5 ${status === 'done' ? 'bg-done' : 'bg-line'}`}
          aria-hidden="true"
        />
      )}
      <div className={`relative rounded-full ${status === 'open' ? 'ring-2 ring-accent ring-offset-2 ring-offset-bg' : ''}`}>
        <CheckButton entry={e} done={status === 'done'} />
      </div>
      <div className={`flex min-w-0 flex-1 flex-col gap-1 ${status === 'locked' ? 'opacity-60' : ''}`}>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <a
            href={href.item(e.id)}
            className={`font-medium leading-snug ${status === 'done' ? 'text-muted line-through decoration-done/70' : ''}`}
          >
            {e.name}
          </a>
          {isNext && <Tag tone="accent">Up next</Tag>}
          {e.pointOfNoReturn && <Tag tone="danger">Point of no return</Tag>}
        </div>
        <span className="num text-xs text-muted">
          Mission {e.missionNo}
          {e.character ? ` · ${PLAY_AS[e.character]}` : ''}
          {trophy ? ` · Trophy: ${trophy.name}` : ''}
        </span>
        {status === 'locked' && waiting.length > 0 && (
          <span className="text-xs text-muted">After {waiting.map((w) => w!.name).join(', ')}</span>
        )}
        {branches.length > 0 && (
          <div className="mt-1 flex flex-col gap-1.5 border-l-2 border-line pl-3">
            <span className="eyebrow">Opens up</span>
            <ul className="flex flex-wrap gap-1.5">
              {branches.map((b) => (
                <li key={b.id}>
                  <a
                    href={href.item(b.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${
                      b.missable && !s.done[b.id] ? 'border-warn/60' : 'border-line'
                    } ${s.done[b.id] ? 'text-muted line-through' : 'text-fg'}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${s.done[b.id] ? 'bg-done' : b.missable ? 'bg-warn' : 'bg-line'}`} aria-hidden="true" />
                    {b.name}
                    {b.missable && !s.done[b.id] && <span className="sr-only">(missable)</span>}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </li>
  );
}
