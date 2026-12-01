# ViceTrack

Unofficial, phone-first GTA 6 companion: track missions, missables, activities and trophies. See [PLAN.md](PLAN.md) for the roadmap.

## Run it

```bash
npm install
npm run dev            # local dev server
npm run check-data     # validate src/data/*.json
npm run build          # site for hosting -> dist/
npm run build:single   # one self-contained HTML file -> dist-single/index.html
```

## Where things live

- `src/data/*.json`: the content. One entry per mission, collectible, activity or trophy (fields in `src/data/types.ts`).
- `src/lib/progress.ts`: saved progress (browser storage) and export/import codes.
- `src/data/places.json`: map spots (x/y on the 1000 x 1200 map). Entries point to a spot with `"spot"`.
- `src/map/basemap.ts`: ViceTrack's own illustrated Leonida map (SVG).
- `src/pages/`: Home, Checklist, Item, Map, Settings.

Unofficial fan project, not affiliated with Rockstar Games or Take-Two Interactive.
