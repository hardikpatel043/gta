import { ENTRIES, STORY } from '../data';
import { REGIONS, SECTIONS, chapterLabel } from '../data/meta';
import { useProgress } from '../lib/progress';
import { href } from '../lib/router';
import { countDone, isVisible, nextStory, openMissables, readyToPlay } from '../lib/visibility';
import { PLACE_BY_ID } from '../data';
import { Bar, CheckButton, lostAfterText } from '../components/ui';

export default function Home() {
  const s = useProgress();
  const total = ENTRIES.length;
  const done = countDone(ENTRIES, s);
  const pct = total ? Math.round((done / total) * 100) : 0;
  const next = nextStory(s);
  const hasLater = STORY.some((e) => e.chapter > s.chapter);
  const storyDone = !next && !hasLater && STORY.every((e) => s.done[e.id]);
  const missables = openMissables(s);
  const ready = readyToPlay(s);

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <p className="eyebrow">Your Leonida run</p>
        <div className="flex items-end gap-4">
          <span className="num font-display text-6xl font-bold leading-none">
            {pct}
            <span className="text-3xl text-accent">%</span>
          </span>
          <span className="num pb-1 text-sm text-muted">
            {done} of {total} done
          </span>
        </div>
        <Bar done={done} total={total} />
        <a href={href.prefs} className="text-sm text-muted underline decoration-line underline-offset-4">
          You're on {chapterLabel(s.chapter, true)}. Further along? Jump ahead
        </a>
      </section>

      {storyDone && (
        <section className="flex flex-col gap-2 rounded-2xl border border-done/60 bg-surface p-4">
          <p className="font-display text-base font-bold">Story complete</p>
          <p className="text-sm text-muted">
            The in-game 100% checklist is now open under Progress. Everything left here counts towards it.
          </p>
        </section>
      )}

      {next && (
        <section className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="eyebrow">Next story mission</h2>
            <a href={href.tree} className="text-sm font-bold text-accent">
              Mission Tree
            </a>
          </div>
          <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface p-4">
            <CheckButton entry={next} done={false} />
            <a href={href.item(next.id)} className="min-w-0 flex-1">
              <span className="block font-display text-base font-bold">{next.name}</span>
              <span className="num block text-sm text-muted">
                Mission {next.missionNo}
                {next.place ? ` · ${next.place}` : ''}
              </span>
              {next.tip && <span className="mt-1 block text-sm">{next.tip}</span>}
            </a>
          </div>
        </section>
      )}

      {missables.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="eyebrow text-warn">Don't miss these</h2>
          <p className="text-sm text-muted">These are gone for good once the story moves on. Most urgent first.</p>
          <ul className="flex flex-col divide-y divide-line rounded-2xl border border-warn/40 bg-surface">
            {missables.slice(0, 6).map((e) => (
              <li key={e.id} className="flex items-center gap-3 px-4 py-3">
                <CheckButton entry={e} done={false} />
                <a href={href.item(e.id)} className="min-w-0 flex-1">
                  <span className="block font-medium">{e.name}</span>
                  <span className="block text-xs text-warn">{lostAfterText(e, s.chapter) ?? 'Missable'}</span>
                </a>
              </li>
            ))}
          </ul>
          {missables.length > 6 && (
            <a href={href.checklist} className="text-sm text-accent">
              {missables.length - 6} more in the checklist
            </a>
          )}
        </section>
      )}

      {ready.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="eyebrow text-done">Ready to play</h2>
          <p className="text-sm text-muted">Unlocked by your progress and not done yet.</p>
          <ul className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-surface">
            {ready.slice(0, 6).map((e) => (
              <li key={e.id} className="flex items-center gap-3 px-4 py-3">
                <CheckButton entry={e} done={false} />
                <a href={href.item(e.id)} className="min-w-0 flex-1">
                  <span className="block font-medium">{e.name}</span>
                  {e.place && <span className="block text-xs text-muted">{e.place}</span>}
                </a>
                {e.spot && PLACE_BY_ID[e.spot] && (
                  <a href={href.map(e.spot)} className="shrink-0 rounded-full border border-line px-3 py-1 text-xs font-bold text-accent">
                    Map
                  </a>
                )}
              </li>
            ))}
          </ul>
          {ready.length > 6 && (
            <a href={href.checklist} className="text-sm text-accent">
              {ready.length - 6} more in the checklist
            </a>
          )}
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="eyebrow">By category</h2>
        <ul className="flex flex-col gap-3">
          {SECTIONS.map((sec) => {
            const list = ENTRIES.filter((e) => sec.categories.includes(e.category));
            if (!list.length) return null;
            const d = countDone(list, s);
            return (
              <li key={sec.id}>
                <a href={href.checklist} className="flex flex-col gap-1.5">
                  <span className="flex justify-between text-sm">
                    <span className="font-medium">{sec.label}</span>
                    <span className="num text-muted">
                      {d}/{list.length}
                    </span>
                  </span>
                  <Bar done={d} total={list.length} />
                </a>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="eyebrow">By region</h2>
        <ul className="grid grid-cols-2 gap-2">
          {Object.entries(REGIONS).map(([id, r]) => {
            const list = ENTRIES.filter((e) => e.region === id && isVisible(e, s));
            const d = countDone(list, s);
            return (
              <li key={id} className="rounded-xl border border-line p-3">
                <span className="block text-sm font-bold">{r.label}</span>
                <span className="num block text-xs text-muted">{list.length ? `${d} of ${list.length}` : 'Coming soon'}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <p className="text-xs text-muted">
        This early version covers Chapter 1. The rest of the game, the map and the mission tree are on the way.
      </p>
    </div>
  );
}
