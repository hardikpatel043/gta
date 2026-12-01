import { useState } from 'react';
import { CHAPTERS, chapterLabel } from '../data/meta';
import { requestJump } from '../lib/actions';
import {
  exportCode,
  importCode,
  resetProgress,
  setTheme,
  useProgress,
  type ThemeChoice,
} from '../lib/progress';

const THEMES: { id: ThemeChoice; label: string }[] = [
  { id: 'auto', label: 'Match device' },
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
];

function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={String(o.id)}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={`rounded-full border px-4 py-2 text-sm font-medium ${
            value === o.id ? 'border-accent bg-accent text-accent-fg' : 'border-line text-muted'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export default function Prefs() {
  const s = useProgress();
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState<'idle' | 'ok' | 'select'>('idle');
  const [paste, setPaste] = useState('');
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);


  async function copy() {
    const c = exportCode();
    setCode(c);
    try {
      await navigator.clipboard.writeText(c);
      setCopied('ok');
    } catch {
      setCopied('select');
      requestAnimationFrame(() => (document.getElementById('export-code') as HTMLTextAreaElement | null)?.select());
    }
  }

  function doImport() {
    try {
      const n = importCode(paste);
      setImportMsg({ ok: true, text: `Progress loaded: ${n} ${n === 1 ? 'item' : 'items'} ticked.` });
      setPaste('');
    } catch (err) {
      setImportMsg({ ok: false, text: (err as Error).message });
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-display text-2xl font-bold">Settings</h1>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-base font-bold">Where you are in the story</h2>
        <p className="text-sm">
          {chapterLabel(s.chapter, true)}. This follows the missions you tick: finish a chapter and the next one opens.
        </p>
        {s.chapter < CHAPTERS.length && (
          <>
            <p className="text-sm text-muted">
              Already further along in the game? Jump ahead to mark the earlier story as done.
            </p>
            <div className="flex flex-wrap gap-2">
              {CHAPTERS.filter((c) => c.no > s.chapter).map((c) => (
                <button
                  key={c.no}
                  type="button"
                  onClick={() => requestJump(c.no)}
                  className="rounded-full border border-line px-4 py-2 text-sm font-medium text-muted"
                >
                  Chapter {c.no}
                </button>
              ))}
            </div>
          </>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-base font-bold">Theme</h2>
        <Segmented label="Theme" options={THEMES} value={s.theme} onChange={setTheme} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-base font-bold">Move your progress</h2>
        <p className="text-sm text-muted">
          Progress is saved in this browser. To carry on with another phone or computer, copy your code here and paste it
          there.
        </p>
        <button type="button" onClick={copy} className="self-start rounded-full bg-accent px-4 py-2 text-sm font-bold text-accent-fg">
          Copy my code
        </button>
        {code && (
          <>
            <label htmlFor="export-code" className="sr-only">
              Your progress code
            </label>
            <textarea
              id="export-code"
              readOnly
              value={code}
              rows={3}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full break-all rounded-xl border border-line bg-surface p-3 font-mono text-xs text-fg"
            />
            <p className="text-sm text-done" role="status">
              {copied === 'ok' ? 'Copied. Paste it into ViceTrack on your other device.' : 'Select the code above and copy it.'}
            </p>
          </>
        )}

        <label htmlFor="import-code" className="mt-2 text-sm font-medium">
          Paste a code from another device
        </label>
        <textarea
          id="import-code"
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          rows={3}
          placeholder="VT1.…"
          className="w-full rounded-xl border border-line bg-surface p-3 font-mono text-xs text-fg placeholder:text-muted"
        />
        <button
          type="button"
          onClick={doImport}
          disabled={!paste.trim()}
          className="self-start rounded-full border border-accent px-4 py-2 text-sm font-bold text-accent disabled:opacity-40"
        >
          Load progress
        </button>
        {importMsg && (
          <p role="status" className={`text-sm ${importMsg.ok ? 'text-done' : 'text-danger'}`}>
            {importMsg.text}
          </p>
        )}
        <p className="text-xs text-muted">Loading a code replaces the progress on this device.</p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-base font-bold">Start over</h2>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => {
              setConfirmReset(true);
              setResetDone(false);
            }}
            className="self-start rounded-full border border-danger/60 px-4 py-2 text-sm font-bold text-danger"
          >
            Reset progress
          </button>
        ) : (
          <div className="flex flex-col gap-3 rounded-2xl border border-danger/60 p-4">
            <p className="text-sm">This clears every tick on this device. Copy your code first if you might want it back.</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  resetProgress();
                  setConfirmReset(false);
                  setResetDone(true);
                }}
                className="rounded-full bg-danger px-4 py-2 text-sm font-bold text-bg"
              >
                Yes, clear everything
              </button>
              <button type="button" onClick={() => setConfirmReset(false)} className="rounded-full border border-line px-4 py-2 text-sm">
                Cancel
              </button>
            </div>
          </div>
        )}
        {resetDone && (
          <p role="status" className="text-sm text-muted">
            Progress cleared.
          </p>
        )}
      </section>
    </div>
  );
}
