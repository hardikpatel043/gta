# ViceTrack

Unofficial, phone-first GTA 6 companion: track missions, missables, activities and trophies, watch top playthroughs, and read short guides (roadmap, choices & endings, tips, money, vehicles, characters, FAQ, cheats, news). See [PLAN.md](PLAN.md) for the roadmap.

## Run it

```bash
npm install
npm run dev            # local dev server
npm run check-data     # validate src/data/*.json
npm run build          # site for hosting -> dist/
npm run build:single   # one self-contained HTML file -> dist-single/index.html
```

## Deploy

Static site, no server needed. `npm run build` checks the data, type-checks and writes `dist/`.

- **Vercel** (recommended): import the GitHub repo; `vercel.json` sets the build. Every push redeploys.
- **Netlify**: import the repo; `netlify.toml` sets the build.

### Search engines (SEO)

`npm run build` also runs `scripts/seo.mjs`, which writes a crawlable page for every story mission (`/gta-6/missions/<id>/`), every guide (`/gta-6/guides/<id>/`), a missions list, trophies and the 100% checklist, plus `sitemap.xml` and `robots.txt`. Each page has its own title, description, canonical link and structured data, and links into the app.

- Set the `SITE_URL` environment variable to the real address (for example `https://vicetrack.gg`) in Vercel or Netlify. Without it the build uses the Vercel or Netlify production address, or `https://vicetrack.vercel.app`.
- After going live: add the site in Google Search Console, verify it, and submit `<SITE_URL>/sitemap.xml`.

Progress is stored per browser and per domain, so the live site starts empty: move progress with Settings > Copy my code.

## Where things live

- `src/data/*.json`: the content. One entry per mission, collectible, activity or trophy (fields in `src/data/types.ts`).
- `src/lib/progress.ts`: saved progress (browser storage) and export/import codes.
- `src/data/places.json`: map spots (x/y in pixels on the 1467 x 2048 map image). Entries point to a spot with `"spot"`.
- `public/maps/`: the official Leonida map (artwork © Rockstar Games): sharp tiles in `tiles/` and a low-res `leonida.jpg` placeholder. Rebuild tiles with `python3 scripts/make-tiles.py <Leonida_Map_Poster_Printable.jpg>` (needs Pillow).
- `src/map/basemap.ts`: map size, tile URL, credit and region boxes.
- `src/pages/`: Main (Home: map + highlights + checklist on one page), Tree (Story tab), Item, Watch, Guides, Settings.
- `src/data/guides.json`: guide pages. Each section is one `kind` (list, steps, cards, qa, codes, people, timeline). Items with `unlock` stay hidden until that entry unlocks. News is the `news` guide: add new items at the top of its timeline (the data check enforces newest first).
- `src/data/videos.json`, `walkthroughs.json`, `choices.json`: the Watch tab, the How to do it steps on mission pages, and the Choices & endings guide.

Unofficial fan project, not affiliated with Rockstar Games or Take-Two Interactive.
