// Validates the content files: unique ids, valid links, required fields.
import { readFileSync, readdirSync } from 'node:fs';

const CATS = new Set(['story','side','activity','collectible','secret','weapon','garage','safehouse','fence','animal','shop','transit','heist','trophy']);
const REGIONS = new Set(['mount-kalaga','port-gellhorn','ambrosia','vice-city','grassrivers','leonida-keys']);
const dir = new URL('../src/data/', import.meta.url);
const entries = readdirSync(dir).filter((f) => f.endsWith('.json') && !['places.json', 'videos.json', 'walkthroughs.json', 'choices.json', 'guides.json'].includes(f))
  .flatMap((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')).map((e) => ({ ...e, _file: f })));

const errors = [];
const ids = new Map();
for (const e of entries) {
  const at = `${e._file}:${e.id}`;
  if (!/^[a-z0-9-]+$/.test(e.id ?? '')) errors.push(`${at} bad id`);
  if (ids.has(e.id)) errors.push(`${at} duplicate id`);
  ids.set(e.id, e);
  if (!e.name) errors.push(`${at} missing name`);
  if (!CATS.has(e.category)) errors.push(`${at} unknown category ${e.category}`);
  if (e.region && !REGIONS.has(e.region)) errors.push(`${at} unknown region ${e.region}`);
  if (!Number.isInteger(e.chapter) || e.chapter < 0 || e.chapter > 5) errors.push(`${at} chapter must be 0-5`);
  if (!Array.isArray(e.sources) || !e.sources.length) errors.push(`${at} needs at least one source`);
  if (e.category === 'story' && !e.missionNo) errors.push(`${at} story entry needs missionNo`);
}
for (const e of entries) {
  for (const ref of [...(e.requires ?? []), e.lostAfter, e.trophy].filter(Boolean)) {
    if (!ids.has(ref)) errors.push(`${e._file}:${e.id} links to unknown id "${ref}"`);
  }
}
const places = JSON.parse(readFileSync(new URL('places.json', dir), 'utf8'));
const placeIds = new Set();
for (const p of places) {
  if (placeIds.has(p.id)) errors.push(`places.json:${p.id} duplicate id`);
  placeIds.add(p.id);
  if (!REGIONS.has(p.region)) errors.push(`places.json:${p.id} unknown region`);
  // 1467 x 2048 = official map image size
  if (!(p.x >= 0 && p.x <= 1467 && p.y >= 0 && p.y <= 2048)) errors.push(`places.json:${p.id} outside the map`);
}
for (const e of entries) if (e.spot && !placeIds.has(e.spot)) errors.push(`${e._file}:${e.id} unknown spot "${e.spot}"`);
const videos = JSON.parse(readFileSync(new URL('videos.json', dir), 'utf8'));
const vids = new Set();
for (const v of videos) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(v.id ?? '')) errors.push(`videos.json:${v.id} bad YouTube id`);
  if (vids.has(v.id)) errors.push(`videos.json:${v.id} duplicate`);
  vids.add(v.id);
  if (!v.creator || !v.title || !v.lang) errors.push(`videos.json:${v.id} missing creator/title/lang`);
  if (!['stream', 'series', 'video', 'full'].includes(v.kind)) errors.push(`videos.json:${v.id} bad kind`);
}
const walk = JSON.parse(readFileSync(new URL('walkthroughs.json', dir), 'utf8'));
for (const [id, steps] of Object.entries(walk)) {
  if (!ids.has(id)) errors.push(`walkthroughs.json:${id} is not an entry`);
  if (!Array.isArray(steps) || steps.length < 1 || steps.some((x) => typeof x !== 'string' || !x.trim())) errors.push(`walkthroughs.json:${id} needs a list of steps`);
}
const ch = JSON.parse(readFileSync(new URL('choices.json', dir), 'utf8'));
for (const c of ch.choices) {
  if (!ids.has(c.mission)) errors.push(`choices.json:${c.id} mission "${c.mission}" is not an entry`);
  if (!Array.isArray(c.options) || c.options.length < 2) errors.push(`choices.json:${c.id} needs 2+ options`);
}
if (!ids.has(ch.endings.mission)) errors.push('choices.json: endings mission is not an entry');
const guides = JSON.parse(readFileSync(new URL('guides.json', dir), 'utf8'));
for (const g of guides) for (const sec of g.sections) for (const it of sec.items) {
  if (!['list', 'steps', 'cards', 'qa', 'codes', 'people', 'timeline'].includes(sec.kind)) errors.push(`guides.json:${g.id} bad kind "${sec.kind}"`);
  if (sec.kind === 'people' && (!it.title || !it.tag || !it.text || !ids.has(it.link))) errors.push(`guides.json:${g.id} person "${it.title}" needs title, tag, text and an entry link`);
  if (sec.kind === 'timeline' && (!/^\d{4}-\d{2}-\d{2}$/.test(it.date ?? '') || !it.title || !it.text || !it.link?.startsWith('https://'))) errors.push(`guides.json:${g.id} news "${it.title}" needs a YYYY-MM-DD date, title, text and a source link`);
  if (sec.kind === 'codes' && (!/^[UDLR]{4,12}$/.test(it.code ?? '') || !it.title || !it.need)) errors.push(`guides.json:${g.id} code "${it.title}" needs title, need and a U/D/L/R code`);
  if (it.unlock && !ids.has(it.unlock)) errors.push(`guides.json:${g.id} unlock "${it.unlock}" is not an entry`);
  if (it.link && !it.link.startsWith('#') && !it.link.startsWith('https://') && !ids.has(it.link)) errors.push(`guides.json:${g.id} link "${it.link}" is not an entry`);
}
for (const g of guides) for (const sec of g.sections) if (sec.kind === 'timeline') {
  const dates = sec.items.map((it) => it.date);
  if (dates.join() !== [...dates].sort().reverse().join()) errors.push(`guides.json:${g.id} timeline must be newest first`);
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`OK: ${entries.length} entries, ${places.length} places, ${videos.length} videos, ${Object.keys(walk).length} walkthroughs, ${ch.choices.length} choices, ${guides.length + 1} guides`);
