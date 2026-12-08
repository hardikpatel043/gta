// Runs after `vite build`. Writes crawlable static pages (one per story mission and guide, plus
// mission, trophy and 100% hubs), sitemap.xml and robots.txt into dist/, and gives the app's
// index.html real text and links for search engines (React replaces it once the app loads).
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const DATA = new URL('../src/data/', import.meta.url);
const OUT = new URL('../dist/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, DATA), 'utf8'));

const SITE = (
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  process.env.URL || // Netlify
  'https://vicetrack.vercel.app'
).replace(/\/$/, '');
if (!process.env.SITE_URL && !process.env.VERCEL_PROJECT_PRODUCTION_URL && !process.env.URL) {
  console.warn(`seo: SITE_URL not set, using ${SITE}. Set SITE_URL to your real domain.`);
}
const TODAY = new Date().toISOString().slice(0, 10);

const CHAPTER_NAMES = {};
for (const m of readFileSync(new URL('meta.ts', DATA), 'utf8').matchAll(/\{ no: (\d), name: '((?:[^'\\]|\\.)*)'/g)) {
  CHAPTER_NAMES[m[1]] = m[2].replace(/\\'/g, "'");
}

const SKIP = new Set(['places.json', 'videos.json', 'walkthroughs.json', 'choices.json', 'guides.json']);
const entries = readdirSync(DATA).filter((f) => f.endsWith('.json') && !SKIP.has(f)).flatMap(read);
const BY_ID = Object.fromEntries(entries.map((e) => [e.id, e]));
const story = entries.filter((e) => e.category === 'story').sort((a, b) => a.missionNo - b.missionNo);
const walk = read('walkthroughs.json');
const choices = read('choices.json');
const guides = read('guides.json');

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clip = (s, n = 155) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…`);
const who = { jason: 'Jason', lucia: 'Lucia', both: 'Jason and Lucia' };
const missionPath = (id) => `/gta-6/missions/${id}/`;
const guidePath = (id) => `/gta-6/guides/${id}/`;
const linkFor = (l) => {
  if (!l) return null;
  if (l.startsWith('https://')) return { href: l, ext: true };
  if (l.startsWith('#')) return { href: `/${l}` };
  if (BY_ID[l]?.category === 'story') return { href: missionPath(l), text: BY_ID[l].name };
  return { href: `/#item-${l}`, text: BY_ID[l]?.name };
};

const CSS = `
:root{--bg:#f8f5fd;--surface:#fff;--fg:#1d1533;--muted:#655a80;--line:#e3dcef;--accent:#c2185b}
@media (prefers-color-scheme:dark){:root{--bg:#140c27;--surface:#1f1638;--fg:#f3effa;--muted:#b3a8cc;--line:#352a52;--accent:#ff4fa0}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:17px/1.6 "DM Sans",system-ui,sans-serif}
.wrap{max-width:760px;margin:0 auto;padding:20px 16px 48px}header.top{display:flex;justify-content:space-between;align-items:center;gap:12px;padding-bottom:12px;border-bottom:1px solid var(--line)}
.logo{font:700 22px Unbounded,system-ui,sans-serif;color:var(--fg);text-decoration:none}.logo b{color:var(--accent)}
h1,h2,h3{font-family:Unbounded,system-ui,sans-serif;line-height:1.2}h1{font-size:28px;margin:24px 0 8px}h2{font-size:19px;margin:32px 0 10px}h3{font-size:16px;margin:0 0 4px}
a{color:var(--accent)}.muted{color:var(--muted)}.crumbs{font-size:14px;margin-top:16px}.crumbs a{color:var(--muted)}
.cta{display:inline-block;background:var(--accent);color:#fff;font-weight:700;text-decoration:none;padding:10px 16px;border-radius:12px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:14px 16px;margin:10px 0}
.tag{display:inline-block;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--accent)}
.keys{font-size:22px;letter-spacing:6px;color:var(--accent)}ol.steps li,ul li{margin:6px 0}
.nav{display:flex;justify-content:space-between;gap:12px;margin-top:32px;font-weight:700}
footer{margin-top:48px;border-top:1px solid var(--line);padding-top:12px;font-size:13px;color:var(--muted)}`;

function page({ path, title, description, body, crumbs = [], ld = [] }) {
  const url = SITE + path;
  const trail = [{ name: 'ViceTrack', path: '/' }, ...crumbs];
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: SITE + c.path })),
  };
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<link rel="canonical" href="${url}" />
<meta name="robots" content="index, follow, max-image-preview:large" />
<meta name="theme-color" content="#140c27" />
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<meta property="og:type" content="article" />
<meta property="og:site_name" content="ViceTrack" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:url" content="${url}" />
<meta name="twitter:card" content="summary" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Unbounded:wght@700&family=DM+Sans:wght@400;700&display=swap" />
<style>${CSS}</style>
${[breadcrumb, ...ld].map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body>
<div class="wrap">
<header class="top"><a class="logo" href="/">Vice<b>Track</b></a><a class="cta" href="/">Open the tracker</a></header>
<nav class="crumbs" aria-label="Breadcrumb">${trail.map((c, i) => (i < trail.length - 1 ? `<a href="${c.path}">${esc(c.name)}</a> › ` : esc(c.name))).join('')}</nav>
<main>
${body}
</main>
<footer>
<p><a href="/gta-6/missions/">All GTA 6 missions</a> · <a href="/gta-6/guides/">Guides</a> · <a href="/gta-6/trophies/">Trophies</a> · <a href="/gta-6/100-percent-checklist/">100% checklist</a> · <a href="/privacy/">Privacy</a></p>
<p>ViceTrack is an unofficial fan site, not affiliated with Rockstar Games or Take-Two Interactive. Game names belong to their owners.</p>
</footer>
</div>
</body>
</html>
`;
  const dir = new URL(`.${path}`, OUT);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL('index.html', dir), html);
  urls.push(path);
}

const urls = [];
const article = (headline, description, path) => ({
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline,
  description,
  url: SITE + path,
  dateModified: TODAY,
  inLanguage: 'en',
  about: { '@type': 'VideoGame', name: 'Grand Theft Auto VI' },
  publisher: { '@type': 'Organization', name: 'ViceTrack', url: `${SITE}/` },
});

// ---- Story missions
const MISSIONS = { name: 'GTA 6 missions', path: '/gta-6/missions/' };
story.forEach((m, i) => {
  const path = missionPath(m.id);
  const ch = `Chapter ${m.chapter}`;
  const steps = walk[m.id] ?? [];
  const choice = choices.choices.find((c) => c.mission === m.id);
  const prev = story[i - 1];
  const next = story[i + 1];
  const req = (m.requires ?? []).map((r) => BY_ID[r]).filter(Boolean);
  const unlocks = entries.filter((e) => e.requires?.includes(m.id));
  const desc = clip(
    `How to complete ${m.name}, mission ${m.missionNo} of GTA 6 (${ch}${m.character ? `, played as ${who[m.character]}` : ''}). ${m.tip || steps[0] || ''} Step-by-step walkthrough.`,
  );
  const body = `
<h1>${esc(m.name)}: GTA 6 mission walkthrough</h1>
<p class="muted">Mission ${m.missionNo} of 99 · ${ch}: ${esc(CHAPTER_NAMES[m.chapter] ?? '')}${m.character ? ` · Played as ${who[m.character]}` : ''}${m.place ? ` · ${esc(m.place)}` : ''}</p>
<p class="muted"><small>Contains story spoilers.</small></p>
${m.tip ? `<p>${esc(m.tip)}</p>` : ''}
${m.pointOfNoReturn ? '<div class="card"><span class="tag">Point of no return</span><p>Make a manual save and finish any missable side content before you start this mission.</p></div>' : ''}
${steps.length ? `<h2>How to complete ${esc(m.name)}</h2><ol class="steps">${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
${choice ? `<h2>The choice: ${esc(choice.title)}</h2>${choice.options.map((o) => `<div class="card"><h3>${esc(o.label)}</h3><p>${esc(o.result)}</p></div>`).join('')}<p><a href="${guidePath('choices')}">All choices and endings</a></p>` : ''}
${req.length ? `<h2>How to unlock it</h2><p>Finish ${req.map((r) => (r.category === 'story' ? `<a href="${missionPath(r.id)}">${esc(r.name)}</a>` : esc(r.name))).join(', ')} first.</p>` : ''}
${unlocks.length ? `<h2>What it unlocks</h2><ul>${unlocks.map((u) => `<li>${u.category === 'story' ? `<a href="${missionPath(u.id)}">${esc(u.name)}</a>` : esc(u.name)}</li>`).join('')}</ul>` : ''}
<p><a class="cta" href="/#item-${m.id}">Track ${esc(m.name)} in ViceTrack</a></p>
<p class="nav"><span>${prev ? `<a href="${missionPath(prev.id)}">← ${esc(prev.name)}</a>` : ''}</span><span>${next ? `<a href="${missionPath(next.id)}">${esc(next.name)} →</a>` : ''}</span></p>`;
  page({
    path,
    title: `${m.name} – GTA 6 Mission ${m.missionNo} Walkthrough | ViceTrack`,
    description: desc,
    body,
    crumbs: [MISSIONS, { name: m.name, path }],
    ld: [article(`${m.name}: GTA 6 mission walkthrough`, desc, path)],
  });
});

{
  const desc = 'All 99 GTA 6 story missions in order, chapter by chapter, with step-by-step walkthroughs, choices and points of no return.';
  const body = `
<h1>All GTA 6 missions in order</h1>
<p>${esc(desc)}</p>
${[1, 2, 3, 4, 5].map((c) => `<h2>Chapter ${c}: ${esc(CHAPTER_NAMES[c])}</h2><ol start="${story.find((m) => m.chapter === c).missionNo}">${story.filter((m) => m.chapter === c).map((m) => `<li><a href="${missionPath(m.id)}">${esc(m.name)}</a>${m.pointOfNoReturn ? ' <span class="tag">Point of no return</span>' : ''}</li>`).join('')}</ol>`).join('')}`;
  page({ path: MISSIONS.path, title: 'All 99 GTA 6 Missions in Order: Full Walkthrough List | ViceTrack', description: desc, body, crumbs: [MISSIONS] });
}

// ---- Guides
const GUIDES = { name: 'GTA 6 guides', path: '/gta-6/guides/' };
const listed = [];
function renderItem(it, kind) {
  const l = linkFor(it.link);
  const a = l ? ` <a href="${l.href}"${l.ext ? ' rel="noopener"' : ''}>${esc(l.ext ? `Source: ${new URL(l.href).hostname.replace('www.', '')}` : l.text ?? 'Open in the tracker')}</a>` : '';
  switch (kind) {
    case 'list': return `<li>${esc(it.text)}${a}</li>`;
    case 'steps': return `<li><strong>${esc(it.title)}.</strong> ${esc(it.text)}${a}</li>`;
    case 'qa': return `<div class="card"><h3>${esc(it.q)}</h3><p>${esc(it.a)}</p></div>`;
    case 'codes': return `<div class="card"><h3>${esc(it.title)}</h3><p>${esc(it.text)}</p><p class="keys" aria-label="${esc(it.code.split('').map((k) => ({ U: 'up', D: 'down', L: 'left', R: 'right' })[k]).join(', '))}">${it.code.split('').map((k) => ({ U: '↑', D: '↓', L: '←', R: '→' })[k]).join(' ')}</p><p class="muted">Unlock: ${esc(it.need)}</p></div>`;
    case 'timeline': return `<div class="card"><span class="tag">${esc(it.date)}</span><h3>${esc(it.title)}</h3><p>${esc(it.text)}${a}</p></div>`;
    default: return `<div class="card">${it.tag ? `<span class="tag">${esc(it.tag)}</span>` : ''}<h3>${esc(it.title)}</h3><p>${esc(it.text)}${a}</p></div>`;
  }
}
const SEO_TITLE = {
  roadmap: 'GTA 6 Trophy Guide & Platinum Roadmap',
  tips: 'GTA 6 Beginner Tips: What to Do First',
  money: 'GTA 6 Money Guide: Best Ways to Make Money',
  vehicles: 'GTA 6 Car Stealing, Trackers & Garages Guide',
  characters: 'GTA 6 Characters: Who\'s Who in Leonida',
  faq: 'GTA 6 FAQ: Quick Answers',
  cheats: 'GTA 6 Cheats: Confirmed Codes for PS5 & Xbox',
  news: 'GTA 6 News, Patch Notes & Updates',
};
const SEO_DESC = {
  roadmap: 'GTA 6 platinum roadmap: all 55 trophies in a sensible order in one playthrough, with what to collect as you go and what to leave for after the story.',
  tips: 'GTA 6 beginner tips: habits to start from hour one, what to grab before you leave Chapter 1, and what you can and can\'t miss.',
  money: 'How to make money fast in GTA 6: bank vaults, Randy\'s Wish List, bank jobs, jewellery stores, gang operations and selling cars, plus where to sell.',
  vehicles: 'How to steal cars in GTA 6: WAiNK scans, locks, alarms, keyless cars, standard and advanced trackers, registering and selling cars, and all 8 garages with prices.',
  characters: 'GTA 6 characters explained: Jason Duval, Lucia Caminos, Cal, Brian Heder, Dre\'Quan, Boobie Ike, Raul, Real Dimez and the side contacts you meet.',
  faq: 'GTA 6 FAQ: mission replay, save slots, missable content, New Game+, cheats and trophies, how many endings there are, and more quick answers.',
  cheats: 'GTA 6 cheat codes for PS5 and Xbox: how to enter cheats on the phone, how to unlock them, and 17 codes confirmed by several sources.',
  news: 'GTA 6 news and patch notes: every update since launch, sales records, trailers and release dates, newest first.',
};
for (const g of guides) {
  const path = guidePath(g.id);
  const desc = clip(SEO_DESC[g.id] ?? g.blurb);
  const qa = g.sections.filter((s) => s.kind === 'qa').flatMap((s) => s.items);
  const body = `<h1>${esc(SEO_TITLE[g.id] ?? g.title)}</h1><p>${esc(g.blurb)}</p>
${g.sections.map((s) => {
  const wrap = s.kind === 'list' ? ['<ul>', '</ul>'] : s.kind === 'steps' ? ['<ol class="steps">', '</ol>'] : ['', ''];
  return `<h2>${esc(s.heading)}</h2>${wrap[0]}${s.items.map((it) => renderItem(it, s.kind)).join('')}${wrap[1]}`;
}).join('\n')}
<p><a class="cta" href="/#guide-${g.id}">Open in ViceTrack</a></p>`;
  const ld = [article(SEO_TITLE[g.id] ?? g.title, desc, path)];
  if (qa.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qa.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) });
  page({ path, title: `${SEO_TITLE[g.id] ?? `GTA 6 ${g.title}`} | ViceTrack`, description: desc, body, crumbs: [GUIDES, { name: g.title, path }], ld });
  listed.push({ id: g.id, title: SEO_TITLE[g.id] ?? g.title, blurb: g.blurb });
}
{
  const path = guidePath('choices');
  const desc = 'Every big choice in GTA 6, what each option leads to, and what decides which of the 8 endings you get.';
  const body = `<h1>GTA 6 Choices &amp; Endings Guide</h1><p class="muted"><small>Contains story spoilers.</small></p><p>${esc(desc)}</p>
${choices.choices.map((c) => `<h2>${esc(c.title)}</h2><p class="muted">In <a href="${missionPath(c.mission)}">${esc(BY_ID[c.mission]?.name ?? c.mission)}</a></p>${c.options.map((o) => `<div class="card"><h3>${esc(o.label)}</h3><p>${esc(o.result)}</p></div>`).join('')}`).join('')}
<h2>How the ending is decided</h2><ul>${choices.endings.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
<p><a class="cta" href="/#guide-choices">Open in ViceTrack</a></p>`;
  page({ path, title: 'GTA 6 Choices & Endings: All 8 Endings Explained | ViceTrack', description: desc, body, crumbs: [GUIDES, { name: 'Choices & endings', path }], ld: [article('GTA 6 Choices & Endings', desc, path)] });
  listed.unshift({ id: 'choices', title: 'GTA 6 Choices & Endings', blurb: desc });
}
page({
  path: GUIDES.path,
  title: 'GTA 6 Guides: Tips, Money, Cheats, Trophies & More | ViceTrack',
  description: 'Short, plain-English GTA 6 guides: platinum roadmap, choices and endings, beginner tips, money, cars, characters, cheats, FAQ and news.',
  body: `<h1>GTA 6 guides</h1>${listed.map((g) => `<div class="card"><h3><a href="${guidePath(g.id)}">${esc(g.title)}</a></h3><p>${esc(g.blurb)}</p></div>`).join('')}`,
  crumbs: [GUIDES],
});

// ---- Trophies and 100%
{
  const tr = entries.filter((e) => e.category === 'trophy');
  const order = { platinum: 0, gold: 1, silver: 2, bronze: 3 };
  tr.sort((a, b) => order[a.tier] - order[b.tier] || a.name.localeCompare(b.name));
  const count = (t) => tr.filter((x) => x.tier === t).length;
  const desc = `All ${tr.length} GTA 6 trophies and achievements (${count('bronze')} bronze, ${count('silver')} silver, ${count('gold')} gold, 1 platinum) with how to unlock each one.`;
  page({
    path: '/gta-6/trophies/',
    title: `All ${tr.length} GTA 6 Trophies & Achievements: How to Unlock | ViceTrack`,
    description: desc,
    body: `<h1>All GTA 6 trophies and achievements</h1><p>${esc(desc)} See the <a href="${guidePath('roadmap')}">platinum roadmap</a> for the best order.</p>${tr.map((t) => `<div class="card"><span class="tag">${t.tier}</span><h3>${esc(t.name)}</h3><p>${esc(t.tip ?? '')}</p></div>`).join('')}`,
    crumbs: [{ name: 'GTA 6 trophies', path: '/gta-6/trophies/' }],
  });
}
{
  const goals = entries.filter((e) => e.goal);
  const fmt = (g) => (g.goal.unit === '$' ? `$${g.goal.need.toLocaleString('en-US')}` : g.goal.of ? `${g.goal.need} of ${g.goal.of}` : `${g.goal.need}`);
  const desc = `Everything GTA 6 needs for 100% completion: all ${goals.length} requirements, how many of each you need, and tips to finish them faster.`;
  page({
    path: '/gta-6/100-percent-checklist/',
    title: 'GTA 6 100% Completion Checklist: Every Requirement | ViceTrack',
    description: desc,
    body: `<h1>GTA 6 100% completion checklist</h1><p>${esc(desc)} Finish the story first: the in-game checklist appears after the credits.</p>${goals.map((g) => `<div class="card"><span class="tag">${esc(fmt(g))}</span><h3>${esc(g.name)}</h3><p>${esc(g.tip ?? '')}</p></div>`).join('')}<p><a class="cta" href="/#checklist">Track it in ViceTrack</a></p>`,
    crumbs: [{ name: '100% checklist', path: '/gta-6/100-percent-checklist/' }],
  });
}

// ---- Home page: crawlable text and links inside #root, plus metadata
{
  const p = new URL('index.html', OUT);
  let h = readFileSync(p, 'utf8');
  const desc = 'Free GTA 6 companion: interactive Leonida map, all 99 missions in order with walkthroughs, missables, 100% checklist, trophies, cheats and guides. Track your progress.';
  h = h
    .replace(/<title>[^<]*<\/title>/, '<title>ViceTrack – GTA 6 Map, Mission Tracker &amp; 100% Checklist</title>')
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(desc)}" />`)
    .replace(/<meta property="og:title"[^>]*>/, '<meta property="og:title" content="ViceTrack – GTA 6 Map, Mission Tracker &amp; 100% Checklist" />')
    .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(desc)}" />`)
    .replace('</head>', `<link rel="canonical" href="${SITE}/" />
<meta property="og:url" content="${SITE}/" />
<meta property="og:site_name" content="ViceTrack" />
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'ViceTrack', url: `${SITE}/`, description: desc })}</script>
</head>`)
    .replace(
      '<div id="root"></div>',
      `<div id="root"><div style="max-width:760px;margin:0 auto;padding:20px 16px;font-family:system-ui,sans-serif">
<h1>ViceTrack: GTA 6 map, mission tracker and 100% checklist</h1>
<p>${esc(desc)}</p>
<ul>
<li><a href="/gta-6/missions/">All 99 GTA 6 missions in order</a></li>
<li><a href="/gta-6/100-percent-checklist/">GTA 6 100% completion checklist</a></li>
<li><a href="/gta-6/trophies/">All GTA 6 trophies</a></li>
<li><a href="/gta-6/guides/">GTA 6 guides</a>: ${listed.map((g) => `<a href="${guidePath(g.id)}">${esc(g.title)}</a>`).join(', ')}</li>
</ul></div></div>`,
    );
  writeFileSync(p, h);
}

// ---- Privacy policy
{
  const updated = '8 December 2026';
  const body = `<h1>Privacy policy</h1>
<p class="muted">Last updated ${updated}</p>
<p>ViceTrack is a free, unofficial GTA 6 companion site. We don't have accounts, we don't ask for your name or email, and we don't sell or share personal data. This page explains the little that does happen when you use the site.</p>
<h2>Your progress stays on your device</h2>
<p>The missions and items you tick, your theme and your map settings are saved in your browser's local storage on your own device. They are never sent to us or to anyone else. Clearing your browser data, or using Settings › Reset in the tracker, deletes them. The "Copy my code" feature only creates text for you to copy yourself; we don't receive it.</p>
<h2>No cookies, analytics or ads</h2>
<p>ViceTrack itself sets no cookies, runs no analytics or tracking scripts, and shows no ads.</p>
<h2>Services the site loads</h2>
<p>A few things are loaded from other companies' servers. When your browser fetches them, those companies receive the technical details every web request includes, such as your IP address and browser type, under their own privacy policies:</p>
<ul>
<li><strong>Hosting (Vercel).</strong> The site is served by Vercel, which keeps short-term server logs to run and protect its service. <a href="https://vercel.com/legal/privacy-policy" rel="noopener">Vercel privacy policy</a></li>
<li><strong>Fonts (Google Fonts).</strong> The site's fonts load from Google. <a href="https://policies.google.com/privacy" rel="noopener">Google privacy policy</a></li>
<li><strong>Videos (YouTube).</strong> The Watch tab shows video thumbnails from YouTube. A video only plays when you press play, using YouTube's privacy-enhanced mode (youtube-nocookie.com). Links that open YouTube take you to YouTube's own site. <a href="https://policies.google.com/privacy" rel="noopener">Google privacy policy</a></li>
<li><strong>Links to other sites.</strong> Guides link to sources such as GTABase or news sites. Those sites have their own privacy policies.</li>
</ul>
<h2>Children</h2>
<p>GTA 6 is rated for adults (PEGI 18 / ESRB M). ViceTrack is not aimed at children and collects no personal data from anyone.</p>
<h2>Changes</h2>
<p>If this policy changes, we'll update this page and the date at the top.</p>
<h2>Not affiliated with Rockstar Games</h2>
<p>ViceTrack is a fan project, not affiliated with Rockstar Games or Take-Two Interactive.</p>`;
  page({
    path: '/privacy/',
    title: 'Privacy Policy | ViceTrack',
    description: 'ViceTrack privacy policy: no accounts, no cookies, no analytics. Your GTA 6 progress is saved only on your own device.',
    body,
    crumbs: [{ name: 'Privacy policy', path: '/privacy/' }],
  });
}

// ---- sitemap + robots
urls.unshift('/');
writeFileSync(
  new URL('sitemap.xml', OUT),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${TODAY}</lastmod></url>`).join('\n')}\n</urlset>\n`,
);
writeFileSync(new URL('robots.txt', OUT), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`seo: ${urls.length} pages in sitemap for ${SITE}`);
