# Scan-to-Card — Board Game Shelf

A static web/PWA that turns a board-game box into a card and pins it to a shelf.

**Live:** <https://happydestiny79.github.io/scan-to-card/>
**Repo:** <https://github.com/happydestiny79/scan-to-card>

## Run locally

```bash
cd scan-to-card
python3 -m http.server 8001 --bind 127.0.0.1
```

Open <http://127.0.0.1:8001/>.

Use **No photo? Search the catalog** or photograph a box, then confirm the title. The shelf lives in this browser's `localStorage` under `scanToCard.shelf.v1`.

## What works in slice one

- 50-game seed catalog with title, publisher, year, players, time, and categories.
- Search by title, publisher, year, or category; select a game to add it.
- Shelf grid, card details, note editing, remove, and clear shelf.
- Export/import JSON for backing up or moving a shelf.
- Responsive mobile layout; no build step.

## Catalog

`catalog.seed.json` is the source of truth. `catalog.js` is generated from it:

```bash
python3 - <<'PY'
import json
with open('catalog.seed.json', encoding='utf-8') as f:
    data = json.load(f)
with open('catalog.js', 'w', encoding='utf-8') as f:
    f.write('window.CATALOG = ')
    json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    f.write(';\n')
PY
```

The seed list is a starter, not authoritative. BoardGameGeek's XML API now requires an application token; this slice does not call it. Later: apply for a BGG token or use a licensed dataset, and add “Powered by BGG” if BGG data is used.

## Limits

- No automatic image recognition in slice one: the photo is a cue, and the user confirms the title.
- Photos are not stored; only the selected game and note are saved.
- No service worker/offline pass yet.
- No accounts, payments, app stores, multiplayer, or user-created games.

## Deploy

GitHub Pages: Settings → Pages → Deploy from a branch → `main` / `root`.