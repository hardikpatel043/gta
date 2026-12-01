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
- `src/data/places.json`: map spots (x/y in pixels on the 1467 x 2048 map image). Entries point to a spot with `"spot"`.
- `public/maps/leonida.jpg` + `src/map/basemap.ts`: the official Leonida map (artwork © Rockstar Games) and region boxes.
- `src/pages/`: Home, Checklist, Item, Map, Settings.

Unofficial fan project, not affiliated with Rockstar Games or Take-Two Interactive.
