# Status — Scan-to-Card (Board Game Shelf)

_Updated: 2026-12-31_

## Live
- Game: https://happydestiny79.github.io/scan-to-card/
- Repo: `happydestiny79/scan-to-card` (public, GitHub Pages from `main`)

## What's playable
- Camera/file → preview → search/manual confirm → persistent card with a note → shelf; tap for details/note; remove/clear.
- 70-game catalog with BGG IDs, local cover art, metadata, and edition notes; photo thumbnails in IndexedDB; export/import includes game data only (photos stay local).
- PWA: install prompt, update banner/Refresh, offline badge, 180/192/512 icons, and offline app-shell/covers after the first load.

## Build/test status
- 70/70 catalog entries have a BGG ID, cover file, and `bggMetadata`; all 70 cover URLs return 200. 18 edition notes; every entry has 2–4 categories.
- Service worker `scan-to-card-v6` / assets `20261230c`; update flow tested v5→v6, offline card/cover/70-game catalog verified.
- Local/live smoke: add, reload persistence, duplicate, note, remove, clear, export/import, photo add/replace/remove, and offline reload.
- CI: `node --check` on JS and JSON validation for the catalog/manifest; GitHub Pages builds the app.

## Known limits
- No live BGG API/token; metadata is BGG-page verified, publisher is edition-specific, and `2281.png` is a small/placeholder UNO cover.
- Photos are browser-local and excluded from export/import; the SW needs a first online load and has no background sync/notifications.
- Install prompts depend on browser support; iPhone uses Share → Add to Home Screen.

## Next
- API-backed BGG sync; further catalog expansion; PWA store/install polish.

## Overnight close — 2026-12-31
- 07:17 EST — overnight merge loop completed with 0 merges / 0 held; no open PRs. App unchanged at `639fdf9`; live and offline behavior remain verified.
