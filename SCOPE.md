# Scan-to-Card — Board Game Shelf

Scope-lock v1 — 2026-12-29

## Concept
A card-first shelf of board games. Photograph or select a box, confirm the title, get a game card, and pin it to your shelf. The shelf is the collection; the card is the object.

## Surface
- Static web/PWA on GitHub Pages; mobile camera; no App Store/Play submission.
- Vanilla HTML/CSS/JS, no build step. Local storage for the shelf.
- Build folder: `projects/scan-to-card/` (`index.html`, `styles.css`, `app.js`, `catalog.seed.json`).

## Catalog
- 70-game catalog (50 original + 20 added 2026-12-30). Every entry has a verified BGG ID and a locally downloaded cover image in `covers/<bggId>.<ext>`.
- Metadata: a 2026-12-30 BGG page pass added `bggMetadata` (title, year, players, time, publisher) to all 70 entries; `year`, player counts, and play time use BGG values. `publisher` remains the catalog’s edition-specific publisher/distributor; `bggMetadata.publisher` is BGG’s primary. `editionNote` records the 18 entries where the catalog edition differs, and `bggTitle` records BGG’s title when it differs (Connect Four, Take 5).
- All 70 entries have 2–4 categories; the four single-category entries were completed during the 70-game pass.
- Cover art is copyrighted; include the BGG credit/link and do not imply BGG endorsement. No live API in the static app.
- Later: BGG application token or licensed dataset for an API-backed sync.

## Card fields
- `id`, `title`, `publisher`, `year`, `minPlayers`, `maxPlayers`, `playTimeMin`, `playTimeMax`, `categories` (2–4), optional `playersNote`.
- `bggId`, `coverUrl` (relative local path), `bggUrl`, optional `dataNote`.
- Cover: local BGG image where available; initials fallback if no cover.

## Loop (slice one)
1. Open “Scan a game” → camera/file picker.
2. Photo preview; search by title; confirm the game.
3. Card generated from the catalog; add to shelf. If a photo was attached, store a 480px thumbnail in IndexedDB.
4. Shelf grid; tap card → details + note; add/change/remove photo; remove from shelf.
5. Reload persists; export/import JSON (game data only; photos stay local).

## Success criteria
- Add 5 games; reload persists; search finds 3; card fields correct; mobile camera opens; export/import round-trips.

## Non-goals
- No automatic image recognition in slice one (photo is a cue; manual confirm).
- No accounts, payments, app stores, multiplayer, marketplace, live BGG API, user-created games, CardEx clone/subscription.

## Build order
1. Catalog + card/shell UI.
2. Camera/file + search/confirm.
3. Shelf + localStorage + export/import.
4. Mobile pass + smoke test.

## Build status — 2026-12-30
Cover-art, metadata, catalog-expansion, PWA, and offline pass is built and tested:
- 70/70 catalog entries have a BGG ID and a real local cover file; all 70 cover URLs return 200, and the 20 added titles include 7 Wonders Duel, Patchwork, Kingdomino, Sushi Go!, Spyfall, The Castles of Burgundy, Roll/Race for the Galaxy, Stone Age, Camel Up, Telestrations, Time's Up!, Dixit, Caverna, Kingdom Builder, Le Havre, Lords of Waterdeep, Mage Knight, Descent, and Welcome to the Dungeon.
- 70/70 `bggMetadata` records from BGG pages; year/player/time use BGG values, with 18 edition notes and BGG titles for Connect Four/Take 5. All entries have 2–4 categories; the four former single-category entries were completed. Blade Runner has no BGG playtime.
- PWA polish: install prompt, update banner with Refresh (tested v5→v6), offline indicator, 180/192/512 PNG icons plus SVG, and manifest metadata. Offline reload keeps a 1-card shelf with a 246px cover and the 70-game catalog; online restore hides the offline badge.
- Service worker v9 / asset `20261231c`: app shell precached and covers runtime-cached; updates wait and offer Refresh instead of skipping the page.
- Blade Runner corrected to its actual BGG record: 2012, Warp Spawn Games; playtime marked as an estimate.
- Scan flow stores a 480px JPEG thumbnail in IndexedDB when a photo is attached; changing/removing a photo works; removing a game or clearing the shelf deletes its photo key(s).
- EXIF-aware thumbnails: `createImageBitmap(file, { imageOrientation: 'from-image' })` with a fallback; an EXIF-rotated 600×200 test stored 160×480, and a normal 800×600 test stored 480×360.
- Shelf cards and dialogs show covers/thumbnails; export/import still round-trips game data only.
- Mobile 390×844: no horizontal overflow, images load, dialog is capped at `100vh - 24px` and scrolls when needed.
- Desktop 1440×1000: no JS errors; dialog fits.

## Build status — 2026-12-29
Slice one was built and smoke-tested with the original 50-game seed catalog.

Known limits: manual title confirm only; metadata is BGG-page verified for year, player counts, and play time, while publisher is edition-specific and 18 entries carry edition notes; the service worker is app-shell/offline-cache only and needs a first online load, with no background sync or notifications; install prompts depend on browser support and iPhone uses Share → Add to Home Screen; a new version shows a Refresh banner while the new worker waits; photos are local-only and excluded from export/import.

## Playtest readiness — 2026-12-31
- Slice 1 — catalog labels normalized (89 values; 74 → 61) and CI gate added (`ci` + `scripts/validate-catalog.mjs`). Cache bumped to `20261231a` / `scan-to-card-v7`. Pictionary's `2281.png` is BGG's official 246×85 banner, not a placeholder; Jenga's `2452.jpg` is the narrow 132×300 box image.
- Slice 2 — search is a keyboard-accessible combobox (ArrowUp/Down, Enter, Escape) with ARIA combobox/listbox/option roles and active-option highlighting; mobile 390×844 stays 390px wide with results open; Catan/Wingspan/Pictionary smoke.
- Slice 3 — import now merges new games and updates notes for existing games, counts skipped/unknown entries, and rejects wrong-app or malformed files; empty re-imports report “Already on shelf. No changes.”
- Slice 4 — the details dialog is labeled by its heading, and removing a game asks for confirmation with a warning that its saved photo will be deleted.
- Slice 5 — search also indexes player counts, play time, and BGG ID, with the placeholder and docs updated; verified “2 players”, “45 min”, “BGG 13”, and a Catan regression.
- Slice 6 — added a “Browse all 70” catalog view with a searchable grid, 1/2/3–4/5+ player filters, “On shelf” state, and add-without-photo; verified 70 cards, filters, add/duplicate, back navigation, and 390×844 layout.
- Slice 8 — added a Clear filters button that appears only when the search or player filter is active; it restores all 70 cards and is mobile-safe at 390×844. Verified no-results/empty, 5+ filter, Catan add after clear, and no horizontal overflow.
