import { ENTRIES } from '../data';
import { REGIONS } from '../data/meta';
import { useProgress } from '../lib/progress';
import { countDone, isVisible } from '../lib/visibility';
import { Bar } from '../components/ui';

export default function MapSoon() {
  const s = useProgress();
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-2xl font-bold">Map</h1>
      <p className="text-muted">
        The interactive map is the next update. Every checklist item will be a pin you can tap and tick off, with filters
        for missions, collectibles, secrets and more.
      </p>
      <h2 className="eyebrow">Leonida's six regions</h2>
      <ul className="flex flex-col gap-3">
        {Object.entries(REGIONS).map(([id, r]) => {
          const list = ENTRIES.filter((e) => e.region === id && isVisible(e, s.chapter));
          const d = countDone(list, s);
          return (
            <li key={id} className="flex flex-col gap-1.5 rounded-xl border border-line p-4">
              <span className="flex items-baseline justify-between gap-3">
                <span className="font-display font-bold">{r.label}</span>
                <span className="num text-sm text-muted">{list.length ? `${d}/${list.length}` : 'Coming soon'}</span>
              </span>
              {r.motto && <span className="text-xs text-muted">{r.motto}</span>}
              {list.length > 0 && <Bar done={d} total={list.length} />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
