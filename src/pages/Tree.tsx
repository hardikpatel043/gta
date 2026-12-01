import type { Entry } from '../data/types';
import { BY_ID, STORY, unlockedBy } from '../data';
import { CHAPTERS, CHAPTER_NOTES, chapterLabel } from '../data/meta';
import { useProgress, type View } from '../lib/progress';
import { requestChapterComplete } from '../lib/actions';
import { href } from '../lib/router';
import { countDone, isLost, isVisible, nextStory, unlockHint } from '../lib/visibility';
import { Bar, CheckButton, Tag } from '../components/ui';

const PLAY_AS = { jason: 'Jason', lucia: 'Lucia', both: 'Jason & Lucia' } as const;

type Status = 'done' | 'open' | 'locked';

function statusOf(e: Entry, s: View): Status {
  if (s.done[e.id]) return 'done';
  return isVisible(e, s) ? 'open' : 'locked';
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
          The story in play order. Each mission shows up once the ones before it are done, and side content branches off
          the mission that opens it.
        </p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Legend">
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-done" aria-hidden="true" /> Done
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-accent" aria-hidden="true" /> Available now
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-dashed border-line" aria-hidden="true" /> Locked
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
              {d < list.length && (
                <button
                  type="button"
                  onClick={() => requestChapterComplete(ch.no)}
                  className="self-start rounded-full border border-line px-3 py-1 text-xs font-bold text-accent"
                >
                  Mark chapter complete
                </button>
              )}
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
        <section className="flex flex-col gap-2 rounded-2xl border border-dashed border-line p-4">
          <p className="font-display text-base font-bold">
            {hidden.length === 1 ? `Chapter ${hidden[0].no} is locked` : `Chapters ${hidden[0].no}–${hidden[hidden.length - 1].no} are locked`}
          </p>
          <p className="text-sm text-muted">
            Finish Chapter {s.chapter} and the next one opens here. Already further along in the game?{' '}
            <a href={href.prefs} className="font-bold text-accent">
              Jump ahead in Settings
            </a>
            .
          </p>
        </section>
      )}
    </div>
  );
}

function Node({ entry: e, s, isNext, last }: { entry: Entry; s: View; isNext: boolean; last: boolean }) {
  const status = statusOf(e, s);
  const line = !last && (
    <span className={`absolute left-[15px] top-9 bottom-0 w-0.5 ${status === 'done' ? 'bg-done' : 'bg-line'}`} aria-hidden="true" />
  );

  if (status === 'locked') {
    return (
      <li className="relative flex gap-3 pb-5">
        {line}
        <span
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-dashed border-line text-muted"
          aria-hidden="true"
        >
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="4.5" y="9" width="11" height="8" rx="1.5" />
            <path d="M7 9V6.5a3 3 0 016 0V9" />
          </svg>
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-1">
          <span className="text-sm font-medium text-muted">Mission {e.missionNo} · Locked</span>
          <span className="text-xs text-muted">
            {unlockHint(e, s)}
          </span>
        </div>
      </li>
    );
  }

  const branches = unlockedBy(e.id).filter((x) => x.category !== 'story' && isVisible(x, s));
  const trophy = e.trophy ? BY_ID[e.trophy] : undefined;

  return (
    <li className="relative flex gap-3 pb-5">
      {line}
      <div className={`relative rounded-full ${status === 'open' ? 'ring-2 ring-accent ring-offset-2 ring-offset-bg' : ''}`}>
        <CheckButton entry={e} done={status === 'done'} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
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
        {branches.length > 0 && (
          <div className="mt-1 flex flex-col gap-1.5 border-l-2 border-line pl-3">
            <span className="eyebrow">Opens up</span>
            <ul className="flex flex-wrap gap-1.5">
              {branches.map((b) => {
                const lost = isLost(b, s);
                const warn = b.missable && !s.done[b.id] && !lost;
                return (
                  <li key={b.id}>
                    <a
                      href={href.item(b.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${
                        warn ? 'border-warn/60' : 'border-line'
                      } ${s.done[b.id] || lost ? 'text-muted line-through' : 'text-fg'}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${s.done[b.id] ? 'bg-done' : warn ? 'bg-warn' : 'bg-line'}`}
                        aria-hidden="true"
                      />
                      {b.name}
                      {warn && <span className="sr-only">(missable)</span>}
                      {lost && <span className="sr-only">(missed)</span>}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </li>
  );
}
