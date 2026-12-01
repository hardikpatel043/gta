import { useEffect, useMemo, useState } from 'react';
import type { Video } from '../data/types';
import { VIDEOS, VIDEOS_AS_OF } from '../data';
import { useProgress } from '../lib/progress';
import { nextStory } from '../lib/visibility';
import { missionSearchUrl, watchUrl } from '../lib/youtube';

// The phone preview can't load YouTube (images or player), so it links out.
// The live site shows thumbnails and plays videos in the page.
const PREVIEW = import.meta.env.MODE === 'single';

const KIND: Record<Video['kind'], string> = {
  stream: 'Live stream',
  series: 'Part 1 of a series',
  video: 'Video',
  full: 'Whole story in one video',
};

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const asOf = new Date(VIDEOS_AS_OF + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function length(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
}

export default function Watch() {
  const s = useProgress();
  const [lang, setLang] = useState('All');
  const [playing, setPlaying] = useState<Video | null>(null);
  const next = nextStory(s);

  const langs = useMemo(() => ['All', ...new Set(VIDEOS.map((v) => v.lang))], []);
  const top = VIDEOS.filter((v) => v.rank && (lang === 'All' || v.lang === lang)).sort((a, b) => a.rank! - b.rank!);
  const full = VIDEOS.filter((v) => v.kind === 'full' && (lang === 'All' || v.lang === lang));

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-bold">Watch</h1>
        <p className="text-sm text-muted">
          The most-watched GTA 6 playthroughs from creators around the world. Videos play from YouTube, so the creators keep
          the views.
        </p>
      </header>

      {next && (
        <section className="flex flex-col gap-2" aria-labelledby="next-video">
          <h2 id="next-video" className="eyebrow">
            Stuck on your next mission?
          </h2>
          <a
            href={missionSearchUrl(next.name)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4"
          >
            <PlayIcon />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{next.name}</span>
              <span className="block text-xs text-muted">Find walkthrough videos for this mission on YouTube</span>
            </span>
            <span className="shrink-0 text-sm font-bold text-accent">Open ↗</span>
          </a>
        </section>
      )}

      <div className="chips -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Language">
        {langs.map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={lang === l}
            onClick={() => setLang(l)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium ${
              lang === l ? 'border-accent bg-accent text-accent-fg' : 'border-line text-muted'
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      <section className="flex flex-col gap-3" aria-labelledby="top10">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="top10" className="font-display text-lg font-bold">
            Top 10 playthroughs
          </h2>
          <span className="text-xs text-muted">Views as of {asOf}</span>
        </div>
        {top.length === 0 && <p className="text-sm text-muted">No top-10 videos in {lang} yet.</p>}
        <ol className="grid gap-3 sm:grid-cols-2">
          {top.map((v) => (
            <VideoCard key={v.id} v={v} onPlay={setPlaying} />
          ))}
        </ol>
      </section>

      {full.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="fullgame">
          <h2 id="fullgame" className="font-display text-lg font-bold">
            The whole story in one video
          </h2>
          <ol className="grid gap-3 sm:grid-cols-2">
            {full.map((v) => (
              <VideoCard key={v.id} v={v} onPlay={setPlaying} />
            ))}
          </ol>
        </section>
      )}

      <p className="text-xs text-muted">
        Ranked by views on each creator's most-watched GTA 6 gameplay video of an hour or more. Videos belong to their
        creators; ViceTrack only links to them.
      </p>

      {playing && <Player v={playing} onClose={() => setPlaying(null)} />}
    </div>
  );
}

function VideoCard({ v, onPlay }: { v: Video; onPlay: (v: Video) => void }) {
  const body = (
    <>
      <div className="relative aspect-video w-full max-w-full overflow-hidden rounded-xl bg-surface-2">
        {PREVIEW ? (
          <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-accent/30 via-surface-2 to-warn/20">
            <span className="font-display text-3xl font-bold text-fg/80">{v.creator.slice(0, 1)}</span>
          </div>
        ) : (
          <img
            src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        {v.rank && (
          <span className="num absolute left-2 top-2 rounded-full bg-bg/85 px-2 py-0.5 font-display text-sm font-bold">#{v.rank}</span>
        )}
        <span className="num absolute bottom-2 right-2 rounded bg-bg/85 px-1.5 py-0.5 text-xs font-bold">{length(v.seconds)}</span>
        <span className="absolute inset-0 grid place-items-center">
          <PlayIcon big />
        </span>
      </div>
      <div className="flex flex-col gap-0.5 px-1">
        <span className="font-display text-base font-bold leading-tight">{v.creator}</span>
        <span className="line-clamp-2 text-sm leading-snug">{v.title}</span>
        <span className="num text-xs text-muted">
          {compact.format(v.views)} views · {v.lang} · {KIND[v.kind]}
        </span>
      </div>
    </>
  );

  return (
    <li>
      {PREVIEW ? (
        <a href={watchUrl(v.id)} target="_blank" rel="noopener noreferrer" className="flex flex-col gap-2">
          {body}
          <span className="px-1 text-xs font-bold text-accent">Opens on YouTube ↗</span>
        </a>
      ) : (
        <button type="button" onClick={() => onPlay(v)} className="flex w-full flex-col gap-2 text-left" aria-label={`Play ${v.creator}: ${v.title}`}>
          {body}
        </button>
      )}
    </li>
  );
}

/** Plays a video with YouTube's privacy-enhanced player (live site only). */
function Player({ v, onClose }: { v: Video; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80" role="dialog" aria-modal="true" aria-label={v.title} onClick={onClose}>
      <div className="gutter w-full max-w-[60rem]" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-col gap-3">
          <div className="aspect-video w-full max-w-full overflow-hidden rounded-xl bg-black">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`}
              title={v.title}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>
          <div className="flex items-start justify-between gap-3 text-white">
            <div className="min-w-0">
              <p className="font-display font-bold">{v.creator}</p>
              <p className="text-sm text-white/80">{v.title}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <a href={watchUrl(v.id)} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/40 px-3 py-1.5 text-sm font-bold">
                YouTube ↗
              </a>
              <button type="button" onClick={onClose} className="rounded-full bg-white px-3 py-1.5 text-sm font-bold text-black">
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PlayIcon({ big }: { big?: boolean }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-full bg-accent text-accent-fg ${big ? 'h-12 w-12 shadow-lg' : 'h-10 w-10'}`} aria-hidden="true">
      <svg viewBox="0 0 20 20" className={big ? 'h-5 w-5' : 'h-4 w-4'} fill="currentColor">
        <path d="M6 4.5v11l9-5.5z" />
      </svg>
    </span>
  );
}

