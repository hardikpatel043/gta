import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Category, Entry, Region } from '../data/types';
import { ENTRIES, PLACE_BY_ID, STORY } from '../data';
import { REGIONS } from '../data/meta';
import { MAP_CREDIT, MAP_H, MAP_URL, MAP_W, REGION_BOXES, TILE_URL } from '../map/basemap';
import { setShowAllPins, useProgress, type View } from '../lib/progress';
import { requestChapterComplete } from '../lib/actions';
import { href } from '../lib/router';
import { countDone, isVisible, nextStory, readyToPlay, unlockHint } from '../lib/visibility';
import { CheckButton, EntryTags, lostAfterText } from '../components/ui';

/** Map layers, in legend order. Pin colour follows the first unfinished layer at a spot. */
const LAYERS: { id: Category; label: string; color: string }[] = [
  { id: 'story', label: 'Story', color: 'var(--pin-story)' },
  { id: 'side', label: 'Side missions', color: 'var(--pin-side)' },
  { id: 'activity', label: 'Activities', color: 'var(--pin-activity)' },
  { id: 'collectible', label: 'Collectibles', color: 'var(--pin-collectible)' },
  { id: 'secret', label: 'Secrets', color: 'var(--pin-secret)' },
  { id: 'weapon', label: 'Weapons', color: 'var(--pin-weapon)' },
  { id: 'safehouse', label: 'Safehouses', color: 'var(--pin-safehouse)' },
  { id: 'garage', label: 'Garages', color: 'var(--pin-garage)' },
  { id: 'fence', label: 'Fences', color: 'var(--pin-fence)' },
  { id: 'animal', label: 'Animals', color: 'var(--pin-animal)' },
];
const layerOf = (c: Category) => LAYERS.find((l) => l.id === c);

// Map pixel (x, y), origin top-left -> Leaflet. Negative lat keeps tile indices positive.
const toLatLng = (x: number, y: number) => L.latLng(-y, x);
const boxBounds = ([x1, y1, x2, y2]: [number, number, number, number]) =>
  L.latLngBounds(toLatLng(x1, y2), toLatLng(x2, y1));

/** Map centre that puts `ll` in the upper third, clear of the details panel. */
function above(m: L.Map, ll: L.LatLng, zoom: number): L.LatLng {
  const h = m.getSize().y;
  return m.unproject(m.project(ll, zoom).add([0, h * 0.22]), zoom);
}

const LOCK_SVG =
  '<svg viewBox="0 0 20 20" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4.5" y="9" width="11" height="8" rx="1.5"/><path d="M7 9V6.5a3 3 0 016 0V9"/></svg>';

interface Spot {
  id: string;
  name: string;
  region: Region;
  x: number;
  y: number;
  approx?: boolean;
  entries: Entry[];
}

export default function MapPage({
  spot: routeSpot,
  query,
  onQuery,
}: {
  spot?: string;
  query: string;
  onQuery: (q: string) => void;
}) {
  const s = useProgress();
  const [layers, setLayers] = useState<Set<Category>>(() => new Set(LAYERS.map((l) => l.id)));
  const [hideDone, setHideDone] = useState(false);
  const [selected, setSelected] = useState<string | undefined>(routeSpot);
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const pins = useRef<L.LayerGroup | null>(null);
  const [zoom, setZoom] = useState(-1);

  // "My progress only": unlocked entries. Switch off: everything, locked ones dimmed and unnamed.
  const showAll = s.showAllPins;
  const locked = (e: Entry) => !isVisible(e, s);
  const allSpots = useMemo(() => {
    const bySpot = new Map<string, Spot>();
    for (const e of ENTRIES) {
      if (!e.spot || (!showAll && !isVisible(e, s))) continue;
      const p = PLACE_BY_ID[e.spot];
      if (!p) continue;
      if (!bySpot.has(p.id)) bySpot.set(p.id, { ...p, entries: [] });
      bySpot.get(p.id)!.entries.push(e);
    }
    return [...bySpot.values()];
  }, [s, showAll]);

  const counts = useMemo(() => {
    const c = new Map<Category, number>();
    allSpots.forEach((sp) => sp.entries.forEach((e) => c.set(e.category, (c.get(e.category) ?? 0) + 1)));
    return c;
  }, [allSpots]);

  const shownSpots = useMemo(
    () =>
      allSpots
        .map((sp) => ({ ...sp, entries: sp.entries.filter((e) => layers.has(e.category)) }))
        .filter((sp) => sp.entries.length > 0)
        .filter((sp) => !hideDone || sp.entries.some((e) => !s.done[e.id])),
    [allSpots, layers, hideDone, s],
  );

  const q = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!q) return [];
    return allSpots
      .flatMap((sp) => sp.entries.filter((e) => !locked(e)).map((e) => ({ e, sp })))
      .filter(({ e, sp }) => `${e.name} ${(e.aka ?? []).join(' ')} ${sp.name}`.toLowerCase().includes(q))
      .slice(0, 8);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, allSpots]);

  // Create the map once.
  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, {
      crs: L.CRS.Simple,
      minZoom: -2.5,
      maxZoom: 2.5,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      attributionControl: false,
      scrollWheelZoom: false,
      maxBounds: L.latLngBounds(toLatLng(-200, MAP_H + 200), toLatLng(MAP_W + 200, -200)),
      maxBoundsViscosity: 0.8,
    });
    const mapBounds = L.latLngBounds(toLatLng(0, MAP_H), toLatLng(MAP_W, 0));
    // Low-res image underneath so the map never looks empty while sharp tiles load.
    m.createPane('placeholder').style.zIndex = '150';
    L.imageOverlay(MAP_URL, mapBounds, { pane: 'placeholder', alt: '' }).addTo(m);
    L.tileLayer(TILE_URL, {
      tileSize: 512,
      minNativeZoom: 0,
      maxNativeZoom: 2,
      bounds: mapBounds,
      noWrap: true,
      keepBuffer: 1,
    }).addTo(m);
    m.fitBounds(boxBounds([60, 60, MAP_W - 60, MAP_H - 60]));
    pins.current = L.layerGroup().addTo(m);
    m.on('click', () => m.scrollWheelZoom.enable());
    m.on('mouseout', () => m.scrollWheelZoom.disable());
    map.current = m;
    setZoom(m.getZoom());
    m.on('zoomend', () => setZoom(m.getZoom()));
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
    };
  }, []);

  // Draw pins whenever filters, progress, zoom or selection change.
  // Spots closer than ~34px on screen merge into one numbered cluster.
  useEffect(() => {
    const group = pins.current;
    const m = map.current;
    if (!group || !m) return;
    group.clearLayers();
    const clusters: { pt: L.Point; spots: Spot[] }[] = [];
    for (const sp of shownSpots) {
      const pt = m.project(toLatLng(sp.x, sp.y), zoom);
      const near = clusters.find((c) => c.pt.distanceTo(pt) < 34);
      if (near) near.spots.push(sp);
      else clusters.push({ pt, spots: [sp] });
    }
    for (const c of clusters) {
      const entries = c.spots.flatMap((sp) => sp.entries);
      const lockedOnly = entries.every(locked);
      const open = entries.filter((e) => !s.done[e.id] && !locked(e));
      const lead = (open.length ? open : entries.filter((e) => !locked(e)))
        .map((e) => layerOf(e.category))
        .filter(Boolean)
        .sort((a, b) => LAYERS.indexOf(a!) - LAYERS.indexOf(b!))[0];
      const single = c.spots.length === 1 ? c.spots[0] : undefined;
      const isSel = !!single && selected === single.id;
      const cls = ['vt-pin', lockedOnly ? 'is-locked' : open.length ? '' : 'is-done', isSel ? 'is-selected' : '', single ? '' : 'is-cluster'].join(' ');
      const label = lockedOnly ? (single ? LOCK_SVG : String(entries.length)) : !open.length ? '✓' : open.length > 1 || !single ? String(open.length) : '';
      const size = single ? 28 : 36;
      const at = single
        ? toLatLng(single.x, single.y)
        : m.unproject(c.spots.reduce((acc, sp) => acc.add(m.project(toLatLng(sp.x, sp.y), zoom)), L.point(0, 0)).divideBy(c.spots.length), zoom);
      const name = single ? (lockedOnly ? 'Locked place' : single.name) : `${c.spots.length} places`;
      L.marker(at, {
        icon: L.divIcon({
          className: '',
          html: `<span class="${cls}" style="--c:${lead?.color ?? 'var(--pin-other)'}">${label}</span>`,
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
        }),
        title: name,
        alt: lockedOnly ? `${name}` : `${name}: ${open.length} to do`,
        keyboard: true,
        zIndexOffset: isSel ? 1000 : 0,
      })
        .on('click', () => {
          if (single) {
            setSelected(single.id);
            m.panTo(above(m, at, m.getZoom()), { animate: true });
          } else {
            const b = L.latLngBounds(c.spots.map((sp) => toLatLng(sp.x, sp.y)));
            m.flyToBounds(b, { padding: [60, 60], maxZoom: 2, duration: 0.5 });
          }
        })
        .addTo(group);
    }
  }, [shownSpots, s, selected, zoom]);

  // Follow #map-<spot> links from the checklist and item pages.
  useEffect(() => {
    if (!routeSpot) return;
    setSelected(routeSpot);
    const p = PLACE_BY_ID[routeSpot];
    if (p && map.current) map.current.setView(above(map.current, toLatLng(p.x, p.y), 1), 1);
  }, [routeSpot]);

  function focus(spotId: string) {
    setSelected(spotId);
    onQuery('');
    const p = PLACE_BY_ID[spotId];
    const m = map.current;
    if (p && m) {
      const z = Math.max(m.getZoom(), 1);
      m.flyTo(above(m, toLatLng(p.x, p.y), z), z, { duration: 0.6 });
    }
  }

  function jump(region: string) {
    if (!region) return;
    map.current?.flyToBounds(boxBounds(REGION_BOXES[region as Region]), { duration: 0.6 });
  }

  function toggleLayer(id: Category) {
    setLayers((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const sel = selected ? allSpots.find((sp) => sp.id === selected) : undefined;
  const hiddenHere = sel && !showAll ? ENTRIES.filter((e) => e.spot === sel.id && !isVisible(e, s)).length : 0;
  const selLocked = !!sel && sel.entries.every(locked);

  return (
    <div className="flex flex-col gap-3">
      <MapSummary s={s} onNext={(e) => (e.spot ? focus(e.spot) : (location.hash = href.item(e.id)))} />

      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="map-search" className="sr-only">
            Search the map
          </label>
          <input
            id="map-search"
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder="Search missions, places, tips"
            className="w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-base text-fg placeholder:text-muted focus:border-accent focus:outline-none"
          />
          {q && (
            <ul className="absolute inset-x-0 top-full z-[1100] mt-1 overflow-hidden rounded-xl border border-line bg-surface shadow-xl">
              {results.length === 0 && <li className="px-4 py-3 text-sm text-muted">No pins match "{query.trim()}".</li>}
              {results.map(({ e, sp }) => (
                <li key={e.id}>
                  <button type="button" onClick={() => focus(sp.id)} className="flex w-full flex-col px-4 py-2.5 text-left hover:bg-surface-2">
                    <span className="text-sm font-medium">{e.name}</span>
                    <span className="text-xs text-muted">{sp.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <label htmlFor="map-region" className="sr-only">
          Jump to region
        </label>
        <select
          id="map-region"
          defaultValue=""
          onChange={(e) => {
            jump(e.target.value);
            e.target.value = '';
          }}
          className="w-32 shrink-0 rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-fg md:w-48"
        >
          <option value="">Region…</option>
          {Object.entries(REGIONS).map(([id, r]) => (
            <option key={id} value={id}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

      <div className="chips -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Map layers">
        <button
          type="button"
          role="switch"
          aria-checked={!showAll}
          onClick={() => setShowAllPins(!showAll)}
          className="flex shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-medium"
        >
          <span className={`relative h-4 w-7 rounded-full transition-colors ${showAll ? 'bg-line' : 'bg-done'}`} aria-hidden="true">
            <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-fg transition-all ${showAll ? 'left-0.5' : 'left-3.5'}`} />
          </span>
          My progress only
        </button>
        {LAYERS.filter((l) => counts.get(l.id)).map((l) => {
          const on = layers.has(l.id);
          return (
            <button
              key={l.id}
              type="button"
              aria-pressed={on}
              onClick={() => toggleLayer(l.id)}
              className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${
                on ? 'border-line bg-surface-2 text-fg' : 'border-line text-muted line-through'
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: on ? l.color : 'var(--line)' }} aria-hidden="true" />
              {l.label}
              <span className="num text-xs text-muted">{counts.get(l.id)}</span>
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={hideDone}
          onClick={() => setHideDone((v) => !v)}
          className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium ${
            hideDone ? 'border-done bg-done text-done-fg' : 'border-line text-muted'
          }`}
        >
          Hide done
        </button>
      </div>

      <div
        ref={el}
        className="vt-map w-full overflow-hidden rounded-2xl border border-line"
        style={{ height: 'clamp(260px, 56dvh, 560px)' }}
        role="region"
        aria-label="Map of Leonida"
      />
      <div className="flex items-start justify-between gap-3">
      <p className="text-xs text-muted">
        {showAll && 'Showing everything: locked places are dimmed and stay unnamed until you unlock them. '}
        {MAP_CREDIT} Pinch to zoom (on a computer, click the map first), tap a pin to see what's there.
      </p>
        <a href={href.checklist} className="shrink-0 rounded-full border border-line px-3 py-1 text-xs font-bold text-accent">
          Checklist ↓
        </a>
      </div>

      {sel && (
        <div
          className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom,0px))] z-30 md:bottom-4"
          role="dialog"
          aria-label={sel.name}
        >
          <div className="gutter">
            <div className="mx-auto flex max-h-[38dvh] max-w-[44rem] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
              <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
                <div className="min-w-0">
                  <p className="font-display text-base font-bold leading-tight">{selLocked ? 'Locked place' : sel.name}</p>
                  <p className="text-xs text-muted">
                    {REGIONS[sel.region].label}
                    {sel.approx && <span className="text-warn"> · Approximate spot</span>}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(undefined)}
                  aria-label="Close"
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-muted"
                >
                  <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
              <ul className="flex flex-col divide-y divide-line overflow-y-auto px-4">
                {sel.entries.map((e) =>
                  locked(e) ? (
                    <LockedRow key={e.id} entry={e} s={s} />
                  ) : (
                  <li key={e.id} className="flex items-start gap-3 py-3">
                    <CheckButton entry={e} done={!!s.done[e.id]} />
                    <a href={href.item(e.id)} className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className={`font-medium leading-snug ${s.done[e.id] ? 'text-muted line-through' : ''}`}>{e.name}</span>
                      <span className="flex items-center gap-1.5 text-xs text-muted">
                        <span className="h-2 w-2 rounded-full" style={{ background: layerOf(e.category)?.color }} aria-hidden="true" />
                        {layerOf(e.category)?.label}
                        {e.missionNo ? ` · Mission ${e.missionNo}` : ''}
                      </span>
                      {e.missable && !s.done[e.id] && <span className="text-xs text-warn">{lostAfterText(e, s.chapter) ?? 'Missable'}</span>}
                      <EntryTags entry={{ ...e, missable: false }} />
                    </a>
                  </li>
                  ),
                )}
                {hiddenHere > 0 && (
                  <li className="py-3 text-xs text-muted">
                    {hiddenHere} more here {hiddenHere === 1 ? 'unlocks' : 'unlock'} as you progress.
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Top strip on the map: progress, the next mission (tap to find it), what's ready, and the chapter. */
function MapSummary({ s, onNext }: { s: View; onNext: (e: Entry) => void }) {
  const total = ENTRIES.length;
  const pct = total ? Math.round((countDone(ENTRIES, s) / total) * 100) : 0;
  const next = nextStory(s);
  const ready = readyToPlay(s).length;
  const chapterStory = STORY.filter((e) => e.chapter === s.chapter);
  const chapterDone = countDone(chapterStory, s);
  return (
    <div className="flex flex-col rounded-2xl border border-line bg-surface">
      <div className="flex items-center gap-3 px-3 py-2">
        <a href={href.checklist} className="flex shrink-0 flex-col items-center leading-none" aria-label={`${pct}% done. Open the checklist`}>
          <span className="num font-display text-xl font-bold">
            {pct}
            <span className="text-sm text-accent">%</span>
          </span>
          <span className="pt-0.5 text-[10px] text-muted">done</span>
        </a>
        <span className="h-8 w-px shrink-0 bg-line" aria-hidden="true" />
        {next ? (
          <button type="button" onClick={() => onNext(next)} className="flex min-w-0 flex-1 flex-col text-left">
            <span className="eyebrow">{next.spot ? 'Next mission · tap to find it' : 'Next mission'}</span>
            <span className="truncate font-medium">{next.name}</span>
          </button>
        ) : (
          <a href={href.progress} className="flex min-w-0 flex-1 flex-col">
            <span className="eyebrow">Story</span>
            <span className="truncate font-medium">Complete</span>
          </a>
        )}
        {ready > 0 && (
          <a
            href={href.progress}
            className="shrink-0 rounded-full border border-done/60 px-2.5 py-1 text-xs font-bold text-done"
          >
            {ready} ready
          </a>
        )}
      </div>
      {chapterDone < chapterStory.length && (
        <div className="flex items-center justify-between gap-3 border-t border-line px-3 py-1.5">
          <span className="num min-w-0 truncate text-xs text-muted">
            Chapter {s.chapter} · {chapterDone} of {chapterStory.length} story missions
          </span>
          <button
            type="button"
            onClick={() => requestChapterComplete(s.chapter)}
            className="shrink-0 rounded-full border border-line px-2.5 py-0.5 text-xs font-bold text-accent"
          >
            Mark chapter complete
          </button>
        </div>
      )}
    </div>
  );
}

/** A locked entry in the pin panel: what kind it is and what unlocks it, never its name. */
function LockedRow({ entry: e, s }: { entry: Entry; s: View }) {
  const kind = layerOf(e.category)?.label ?? 'Place';
  return (
    <li className="flex items-start gap-3 py-3 text-muted">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-dashed border-line" aria-hidden="true">
        <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="4.5" y="9" width="11" height="8" rx="1.5" />
          <path d="M7 9V6.5a3 3 0 016 0V9" />
        </svg>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-medium">Locked · {kind}</span>
        <span className="text-xs">
          {unlockHint(e, s)}
        </span>
      </span>
    </li>
  );
}
