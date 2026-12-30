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

- 50-game catalog with title, publisher, year, players, time, and categories.
- Every entry has a verified BGG ID and a locally downloaded cover image.
- Search by title, publisher, year, or category; select a game to add it.
- Shelf grid, card details, note editing, remove, and clear shelf.
- Optional photo thumbnails, stored per browser in IndexedDB at up to 480px.
- Export/import JSON for backing up or moving a shelf (game data only; photos stay local).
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
    json.dump(data, f, indent=2, ensure_ascii=False)
    f.write(';\n')
PY
```

All 50 entries have a BGG ID and a cover downloaded from the live BGG page into `covers/<bggId>.<ext>`. Cover art is copyrighted; it is included for collection display with a BoardGameGeek credit/link, not as an endorsement by BGG.

The catalog metadata (publisher, year, player counts, times, categories) is seed data, not a full BGG metadata audit. The Blade Runner entry was corrected to its actual BGG record (2012, Warp Spawn Games), and its playtime is marked as an estimate in `dataNote` because BGG does not list one. BGG’s XML API requires an application token; this slice does not call it. Later: apply for a BGG token or use a licensed dataset for a full metadata pass.

## Limits

- No automatic image recognition: the photo is a cue, and the user confirms the title.
- Photos are stored only in this browser’s IndexedDB; export/import includes game data, not photos.
- No service worker/offline pass yet.
- No accounts, payments, app stores, multiplayer, or user-created games.

## Deploy

GitHub Pages: Settings → Pages → Deploy from a branch → `main` / `root`.