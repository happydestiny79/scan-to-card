# Scan-to-Card — Board Game Shelf

Scope-lock v1 — 2026-12-29

## Concept
A card-first shelf of board games. Photograph or select a box, confirm the title, get a game card, and pin it to your shelf. The shelf is the collection; the card is the object.

## Surface
- Static web/PWA on GitHub Pages; mobile camera; no App Store/Play submission.
- Vanilla HTML/CSS/JS, no build step. Local storage for the shelf.
- Build folder: `projects/scan-to-card/` (`index.html`, `styles.css`, `app.js`, `catalog.seed.json`).

## Catalog
- 50-game catalog. Every entry has a verified BGG ID and a locally downloaded cover image in `covers/<bggId>.<ext>`.
- Metadata (publisher, year, player counts, times, categories) is seed data, not a full BGG metadata audit. Estimates and missing BGG data are marked in `dataNote`.
- Blade Runner corrected to its actual BGG record: 2012, Warp Spawn Games, 2–4 players, card/bluffing/deduction; 20–30 min is an estimate because BGG lists no playtime.
- Cover art is copyrighted; include the BGG credit/link and do not imply BGG endorsement. No live API in the static app.
- Later: BGG application token or licensed dataset for a full metadata pass.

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
Cover-art and photo-thumbnail pass is built and locally tested:
- 50/50 catalog entries have a BGG ID and a real local cover file; all 50 cover URLs return 200.
- Blade Runner corrected to its actual BGG record (2012, Warp Spawn Games); playtime marked as an estimate.
- Scan flow stores a 480px JPEG thumbnail in IndexedDB when a photo is attached; changing/removing a photo works; removing a game or clearing the shelf deletes its photo key(s).
- Shelf cards and dialogs show covers/thumbnails; export/import still round-trips game data only.
- Mobile 390×844: no horizontal overflow, images load, dialog is capped at `100vh - 24px` and scrolls when needed.
- Desktop 1440×1000: no JS errors; dialog fits.

## Build status — 2026-12-29
Slice one was built and smoke-tested with the original 50-game seed catalog.

Known limits: manual title confirm only; catalog metadata is seed data, not a full BGG metadata audit; no service worker/offline pass; photos are local-only and excluded from export/import.