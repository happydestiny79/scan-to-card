# Scan-to-Card — Board Game Shelf

Scope-lock v1 — 2026-12-29

## Concept
A card-first shelf of board games. Photograph or select a box, confirm the title, get a game card, and pin it to your shelf. The shelf is the collection; the card is the object.

## Surface
- Static web/PWA on GitHub Pages; mobile camera; no App Store/Play submission.
- Vanilla HTML/CSS/JS, no build step. Local storage for the shelf.
- Build folder: `projects/scan-to-card/` (`index.html`, `styles.css`, `app.js`, `catalog.seed.json`).

## Catalog
- 50-game seed list, manually curated. Seed data is a starter, not authoritative.
- BGG XML API now requires an application token; slice one does not call it. Later: apply for a BGG token or use a licensed dataset; include “Powered by BGG” if BGG data is used.
- No live API in the static app.

## Card fields
- `id`, `title`, `publisher`, `year`, `minPlayers`, `maxPlayers`, `playTimeMin`, `playTimeMax`, `categories` (2–4), optional `playersNote`.
- Cover: initials/placeholder now; cover art later (BGG image or licensed art), with attribution/link.

## Loop (slice one)
1. Open “Scan a game” → camera/file picker.
2. Photo preview; “Identify” → search by title; confirm the game.
3. Card generated from the catalog; add to shelf.
4. Shelf grid; tap card → details + note; remove from shelf.
5. Reload persists; export/import JSON.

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

## Build status — 2026-12-29
Slice one is built, smoke-tested, and live:
- Live: <https://happydestiny79.github.io/scan-to-card/>
- Repo: <https://github.com/happydestiny79/scan-to-card>
- Static app loads with 50 catalog entries; search/select/add works.
- Shelf persists in localStorage; reload keeps cards; dialog note saves; remove and clear work.
- Export produces a valid JSON blob; import round-trips a two-game file.
- Mobile 390×844: no horizontal overflow, dialog fits, facts stack one column; desktop 1440×1000: dialog fits and no JS errors.

Known limits: manual title confirm only; photos are not persisted; catalog seed data is not BGG-verified; no service worker/offline pass in slice one.