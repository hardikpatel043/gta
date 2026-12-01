# ViceTrack — Build Plan

An unofficial, phone-first companion site for GTA 6 players. Find missions, collectibles, secrets and activities on a map, tick them off, and see how close you are to 100%.

> Unofficial fan site. Not affiliated with Rockstar Games or Take-Two Interactive. In-game names belong to their owners.

---

## 1. Decisions so far

| Topic | Decision |
|---|---|
| Name | **ViceTrack** (no "GTA" in brand or domain; "GTA 6" used descriptively in page titles) |
| Audience | Both casual players and 100% / platinum hunters — simple by default, detail on demand |
| Goal | Hobby first, layout ready for ads later |
| Scope v1 | Tools only: Dashboard, Map, Checklist, Mission Tree, Item pages, Settings. No guide articles yet |
| Content size | **Full game** at launch (~270 map points, ~260 checklist entries, all story missions) |
| Content writing | Claude drafts from public sources, cross-checked, written in our own words; owner reviews |
| Progress saving | Browser (localStorage) + export/import code. Optional Google login sync later |
| Spoilers | "I'm on Chapter __" setting hides everything after it; per-item reveal |
| Map | **Official Leonida map by Rockstar Games**: sharp tiles (`public/maps/tiles`, zoom 0–2) cut by `scripts/make-tiles.py` from Rockstar's free printable download (rockstargames.com/VI/media, `Leonida_Map_Poster_Printable.zip`), plus a low-res `public/maps/leonida.jpg` placeholder. Credited on the map. Copyrighted artwork: if Rockstar/Take-Two object, switch back to the hand-drawn map in git history (commit d17a1c8) and re-place pins. GTADB tiles remain an option if they provide a download |
| Language | English first |
| Look | Dark neon "Vice City" theme + light mode |
| Extra feature | Mission Tree |
| Repo | `hardikpatel043/gta` |

---

## 2. Reference analysis (summary)

Studied: promptowy.com GTA 6 map + 100% checklist (web + print PDFs), and GTADB.ORG.

**What works there:** 12 clear map layers, 6 regions, short one-line tips, tags (missable, Jason/Lucia only, point of no return, spoiler), counters per section, spoiler toggle, browser-saved progress with export code, no login.

**Where ViceTrack can do better:**
- **Map and checklist are one system** — ticking an item anywhere updates it everywhere.
- **Missable warnings up front** — "do these before you move on".
- **Chapter-based spoiler control** instead of a single on/off switch.
- **Clean, fast, ad-light, phone-first** — no heavy menus or clutter.
- **Mission Tree** showing what unlocks what.

**Ground rule:** we use game *facts* (names, locations, requirements). We never copy another site's text, tips, curated lists or map drawings.

---

## 3. Data model — one dataset drives everything

Each entry (mission, collectible, activity, location, trophy…) lives in one data set. Map, checklist, mission tree and dashboard all read from it.

```
id            unique slug, e.g. "mission-gone-fishing"
name          display name
category      story | side | collectible | secret | weapon | garage | safehouse |
              fence | activity | animal | shop | transit | heist | trophy
region        mount-kalaga | port-gellhorn | ambrosia | vice-city | grassrivers | leonida-keys
chapter       1–5 (used for spoiler hiding; 0 = spoiler-free)
character     jason | lucia | both
missable      true/false + "lost after" note
pointOfNoReturn  true/false
location      { x, y } map coordinates + short place description
tip           one or two lines, our own words
rewards       money, unlocks, items
trophy        linked trophy id (optional)
requires      ids that must be done first   ┐ builds the
unlocks       ids this opens up             ┘ Mission Tree
counter       optional target, e.g. 100 of 125 (for "collect N" entries)
sources       where the fact was verified (internal, not shown)
```

Content stored as plain data files in the repo (no database needed to edit).

---

## 4. Pages

1. **Home / Dashboard** — overall %, bar per category, "⚠ Missables before you move on", "Next up".
2. **Map** — pins, filter chips (layers + regions), search, "hide completed", tick-off inside each pin popup, pin clustering.
3. **Checklist** — grouped by category and chapter; search; filters (missable, Jason/Lucia, incomplete); each item links to its map pin.
4. **Mission Tree** — story order per chapter, unlock links, points of no return highlighted, completed missions lit up.
5. **Item page** — full details plus mini-map.
6. **Settings** — current chapter (spoiler level), export/import code, reset progress, light/dark theme.

Footer on every page: unofficial fan site note, map credit, "Report a mistake" link.

---

## 5. Tech

- **Vite + React + TypeScript**, a single-page app with plain `#name` page links. (Changed from Astro: one bundle that also builds into a single self-contained HTML file, so every milestone can be previewed on a phone through a private link. Search-friendly pages can be added later if we start writing guide articles.)
- **Leaflet** for the map (Milestone 2)
- **Tailwind CSS** for styling, colours defined as theme tokens (dark-first, light mode)
- **localStorage** for progress, versioned (`vicetrack:v1`), with `VT1.` export/import codes
- Content in `src/data/*.json`, checked by `npm run check-data`
- Hosting: free tier on **Vercel or Netlify** (set up together at deploy time)
- Later: PWA/offline; **Supabase** (or similar) for optional Google login + progress sync

## 6. Milestones

1. ✅ **Skeleton** — project setup, data format, all Chapter 1 content (50 entries), checklist with saving and spoiler control, dashboard, item pages, settings with export/import. *First usable version.*
2. ✅ **Map** — official Leonida map image (replaced the first hand-drawn map), pins grouped per place with clustering, layer filters, search, jump to region, hide done, tick-off from the pin panel, map ↔ checklist ↔ item page links, mini-map on item pages.
3. **Full content, in batches** (owner reviews each):
   1. Story Chapters 2–5 — ✅ Chapter 2 (35 entries) · ✅ Chapter 3 (51 entries) · ✅ Chapter 4 (40 entries) · ✅ Chapter 5 (10 entries). **Full story done: 99 missions.**
   2. Side missions / Strangers & Freaks
   3. Collectibles, secrets, activities, animals — ✅ Collections & discovery (65 entries: 11 in-game 100% requirements, 11 trading cards, 16 magazines/books/comics, 5 posters, 6 secrets, 7 animal spots, 7 trophies) · ✅ Activities (46 entries: 12 in-game 100% requirements with exact targets from PowerPyx/GTABase, 6 pool venues, 3 mini golf, 2 golf, 9 meditation spots, hunting/fishing/flights/diving, 8 trophies)
   4. Heists & income, garages, weapons, safehouses, fences, transit — ✅ Heists & income (11 in-game 100% requirements incl. money targets), 8 fences, 11 garages with prices, 4 trophies
   5. Trophies — ✅ all 55 (46 bronze, 6 silver, 2 gold, 1 platinum), cryptic ones explained, linked to their requirements
4. ✅ **Mission Tree** — Story tab: chapters as timelines, done / available now / locked ("After X") states, Up next, side missions branching off the mission that opens them, later chapters hidden.
5. **Polish & launch** — dashboard, missable alerts, export/import, offline mode, deploy.
6. **Later** — Google login sync, more languages, ads (after map license confirmed), community tips, multiple playthrough slots.

---

## 6b. Progress rules

- An entry shows once its chapter is open **and** everything it needs is done (`src/lib/deps.ts`). Locked entries are hidden and only counted.
- Besides each entry's `requires`, a chapter's first mission needs the whole previous chapter, and a point-of-no-return mission needs every earlier mission in its chapter.
- The current chapter is worked out from ticked missions; Settings offers "jump ahead" for players already further in.
- Ticking out of order offers to tick the missing earlier steps; unticking offers to untick what depends on it. Each tick shows what it unlocked.
- Missables whose deadline has passed show as Missed.

## 6c. GTA 6 hub (phase 2)

Tabs: Home · Story · Watch · Guides (added with the first guide) · Settings. Everything in our own words, checked against 2+ sources; videos only embedded/linked, never copied.

1. ✅ **Watch**: top 10 GTA 6 playthroughs by views (one per creator, any language, language filter) plus a full-story single video; plays in the page on the live site, links out in the preview. Mission pages get a "Watch this mission" YouTube search link (the top videos have no chapter markers, so no exact timestamps yet). Data in `src/data/videos.json`, views dated.
2. Walkthroughs for every mission (`src/data/walkthroughs.json`, shown as "How to do it" on mission pages; steps in our own words from the in-game objectives): ✅ all 99 story missions. ✅ Choices & endings (Guides tab: 4 choices with tap-to-reveal outcomes, endings explainer locked until Chapter 5).
3. ✅ Money guide, ✅ Platinum roadmap, ✅ Beginner tips, ✅ FAQ (`src/data/guides.json`, one shared renderer: steps / cards / tips / Q&A, items tied to a mission hidden until unlocked). ✅ Cheats: how to enter them, the trophy/saving catch, and the 17 of 61 codes that GTABase and Vandal give identically (arrow keys with spoken labels); the other 44 link out until a second source confirms them.
4. ✅ Vehicles guide (stealing, trackers, keeping or selling, the 8 garages from our own data, scanning for 100%), with a link to GTABase's full database. Their vehicle database says it can be browsed, quoted and linked but not copied or republished, so we don't copy the vehicle list. ✅ Characters: 15 profile cards in our own words (2 leads, 6 main cast, 7 contacts), each hidden until the story reaches that person, with a link to where they first appear. ✅ News & updates: dated timeline (trailers, delays, launch, sales, patches 1.002.002 and 1.003.000) with a source link each, a "Not announced yet" note (PC, online), and a Latest card on the Guides page. Last checked 1 December 2026: add new items at the top.

## 7. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Content accuracy (game is new, sources vary) | Cross-check each fact in 2+ sources; owner spot-checks in game; "Report a mistake" link on every item |
| Official map is Rockstar's copyrighted artwork | Credit on every map view; keep the hand-drawn map ready as a fallback if asked to remove it; reconsider before adding ads |
| Trademark | No "GTA" in brand/domain; clear "unofficial fan site" notice |
| Copying other guides | Facts only, always rewritten in our own words; no copied text, lists or artwork |
| Spoilers | Chapter-based hiding on by default |

---

## 8. Open items

- [x] Map decided: official Leonida map (owner-supplied)
- [ ] Check `vicetrack.app` / alternatives availability before buying a domain
- [x] Deploy config ready: vercel.json (recommended) and netlify.toml; build runs the data check first
- [ ] Owner: create the Vercel project from the GitHub repo (steps in the chat / README)
