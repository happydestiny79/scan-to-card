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

- 70-game catalog (20 added 2026-12-30) with title, publisher, year, players, time, and categories.
- Every entry has a verified BGG ID and a locally downloaded cover image.
- Search by title, publisher, year, category, player count, play time, or BGG ID; select a game to add it.
- Browse all 70: a searchable, filterable catalog grid; click a game to add it, with player-count filters, an “On shelf” state, and a Clear filters button.
- Shelf grid, card details, note editing, remove, and clear shelf.
- Optional photo thumbnails, stored per browser in IndexedDB at up to 480px.
- Thumbnails use `createImageBitmap` with EXIF `from-image` orientation (fallback), so rotated phone photos stay upright.
- BGG metadata pass: year, player counts, and play time from each game’s BGG page, with edition notes where the catalog edition differs.
- The details dialog shows the edition note when the catalog edition differs from the BGG entry.
- Removing a game from its details dialog asks for confirmation and warns that its saved photo will be deleted.
- Export/import JSON for backing up or moving a shelf (game data only; photos stay local). Import adds new games, updates notes for existing games, counts skipped/unknown entries, and rejects wrong-app or malformed files.
- Responsive mobile layout; no build step.
- PWA: install prompt on supported browsers, update banner with Refresh, offline indicator, 180/192/512 PNG icons plus the SVG, and manifest metadata; app shell and covers are cached for offline use after the first load. On iPhone, use Share → Add to Home Screen.
- Cache versions: `index.html` uses `?v=20261231c` on app assets and `sw.js` uses `scan-to-card-v9`; bump both together when deploying app/CSS changes.
- CI: `ci` runs `node --check` on the app/service worker and `scripts/validate-catalog.mjs` on every PR/push; the validator enforces 70 entries, unique IDs, 2–4 canonical categories, BGG URLs, and local cover files.
- Catalog category labels are normalized to 61 canonical terms (no lowercase or hyphen duplicates); all 70 entries still have 2–4 categories.
- Search is a keyboard-accessible combobox: ArrowUp/Down move through results, Enter selects, and Escape closes the list; results expose combobox/listbox/option roles.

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

All 70 entries have a BGG ID and a cover downloaded from the live BGG page into `covers/<bggId>.<ext>`. Cover art is copyrighted; it is included for collection display with a BoardGameGeek credit/link, not as an endorsement by BGG.

The 20 titles added on 2026-12-30 are 7 Wonders Duel, Patchwork, Kingdomino, Sushi Go!, Spyfall, The Castles of Burgundy, Roll for the Galaxy, Race for the Galaxy, Stone Age, Camel Up, Telestrations, Time's Up!, Dixit, Caverna, Kingdom Builder, Le Havre, Lords of Waterdeep, Mage Knight, Descent: Journeys in the Dark, and Welcome to the Dungeon.

A BGG metadata pass was completed on 2026-12-30: all 70 entries have a `bggMetadata` record from their BGG pages (title, year, players, time, publisher). `year`, `minPlayers`/`maxPlayers`, and `playTimeMin`/`playTimeMax` use BGG values. `publisher` remains the catalog’s edition-specific publisher/distributor; `bggMetadata.publisher` is BGG’s primary publisher. `editionNote` records when the catalog edition differs from the BGG entry (18 entries), and `bggTitle` records BGG’s title when it differs (Connect Four, Take 5). Blade Runner has no BGG playtime; its 20–30 min remains an estimate in `dataNote`.

The catalog metadata is BGG-page verified for year, player counts, and play time; publisher is edition-specific. BoardGameGeek’s XML API requires an application token; this slice does not call it. Later: apply for a BGG token or use a licensed dataset for a full API-backed sync.

## Limits

- No automatic image recognition: the photo is a cue, and the user confirms the title.
- Photos are stored only in this browser’s IndexedDB; export/import includes game data, not photos.
- Service worker is app-shell/offline-cache only: no background sync, notifications, or push; the first load must be online. Install prompts depend on browser support; iPhone uses Share → Add to Home Screen. A new version shows a Refresh banner while the new worker waits.
- No accounts, payments, app stores, multiplayer, or user-created games.

## Deploy

GitHub Pages: Settings → Pages → Deploy from a branch → `main` / `root`.