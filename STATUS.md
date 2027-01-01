# Status — Scan-to-Card (Board Game Shelf)

_Updated: 2026-12-31_

## Live
- Game: https://happydestiny79.github.io/scan-to-card/
- Repo: `happydestiny79/scan-to-card` (public, GitHub Pages from `main`)

## What's playable
- Camera/file → preview → search/manual confirm → persistent card with a note → shelf; tap for details/note; remove/clear.
- 70-game catalog with BGG IDs, local cover art, metadata, and edition notes; photo thumbnails in IndexedDB; export/import includes game data only (photos stay local).
- Photo thumbnails use createImageBitmap with EXIF from-image orientation (fallback); an EXIF-rotated 600×200 test stored 160×480, and a normal 800×600 stored 480×360.
- Current build: service worker v9 / asset 20261231c (catalog clear filters); offline/update flow unchanged.
- PWA: install prompt, update banner/Refresh, offline badge, 180/192/512 icons, and offline app-shell/covers after the first load.

## Build/test status
- 70/70 catalog entries have a BGG ID, cover file, and `bggMetadata`; all 70 cover URLs return 200. 18 edition notes; every entry has 2–4 categories across 61 canonical labels.
- Service worker `scan-to-card-v7` / assets `20261231a`; update flow tested v5→v6, offline card/cover/70-game catalog verified.
- Local/live smoke: add, reload persistence, duplicate, note, remove, clear, export/import, photo add/replace/remove, and offline reload.
- Search: keyboard-accessible combobox with ArrowUp/Down/Enter/Escape and ARIA combobox/listbox/option roles; mobile 390×844 no horizontal overflow.
- Search: also indexes player counts, play time, and BGG ID (e.g. “2 players”, “45 min”, “BGG 13”).
- Catalog browser: “Browse all 70” opens a searchable grid with 1/2/3–4/5+ player filters, an “On shelf” state, and add-without-photo; mobile 390×844 stays 390px wide.
- Catalog clear filters: a Clear filters button appears only when the search or player filter is active; it restores all 70 cards and is mobile-safe at 390×844.
- Import: merges new games, updates notes for existing games, counts skipped/unknown entries, and rejects wrong-app or malformed files; empty re-imports report no changes.
- Dialog: removing a game asks for confirmation and warns that its saved photo will be deleted; the dialog is labeled by its heading.
- CI: `ci` workflow runs syntax checks and `scripts/validate-catalog.mjs` on every PR/push; the validator enforces 70 entries, unique IDs, 2–4 canonical categories, BGG URLs, and local cover files. GitHub Pages builds the app.

## Known limits
- No live BGG API/token; metadata is BGG-page verified and publisher is edition-specific. `2281.png` (Pictionary) is BGG's official 246×85 cover banner, not a placeholder; `2452.jpg` (Jenga) is the narrow 132×300 box image.
- Photos are browser-local and excluded from export/import; the SW needs a first online load and has no background sync/notifications.
- Install prompts depend on browser support; iPhone uses Share → Add to Home Screen.

## Next
- API-backed BGG sync; further catalog expansion; PWA store/install polish.

## Overnight close — 2026-12-31
- 07:17 EST — overnight merge loop completed with 0 merges / 0 held; no open PRs. App was at `639fdf9` before the playtest slices below.

## Playtest slices — 2026-12-31
- Slice 1 — catalog categories normalized (89 values; 74 → 61 labels) and CI gate added (`ci` + `scripts/validate-catalog.mjs`). Cache bumped to `20261231a` / `scan-to-card-v7`. Pictionary's `2281.png` is BGG's official 246×85 banner, not a placeholder; Jenga's `2452.jpg` is the narrow 132×300 box image. PR #1, merged as `17b58de706798b964c9115ed610c52c86393d47b`; CI `validate` passed (run 53090127487).

- Slice 2 — search is a keyboard-accessible combobox (ArrowUp/Down, Enter, Escape) with ARIA combobox/listbox/option roles and active-option highlighting; mobile 390×844 stays 390px wide with results open; Catan/Wingspan/Pictionary smoke. PR #2, merged as `bc7c41894068dbf5db294dbe76a3ba62e5b115ee`; CI `validate` passed (run 53090645228).
- Slice 3 — import merges new games and updates notes for existing games, counts skipped/unknown entries, and rejects wrong-app or malformed files; empty re-imports report “Already on shelf. No changes.” PR #3, merged as `9e46585616303a2c81b8a4bc554f3e622550a0fc`; CI `validate` passed (run 53090895805).
- Slice 4 — the details dialog is labeled by its heading, and removing a game asks for confirmation with a warning that its saved photo will be deleted. PR #4, merged as `b24ac74d04cfbd426674bf71d41fc9365933a1ff`; CI `validate` passed (run 53098791159).
- Slice 5 — search also indexes player counts, play time, and BGG ID, with the placeholder and docs updated; verified “2 players”, “45 min”, “BGG 13”, and a Catan regression. PR #5, merged as `f5fa5d0633104723fb6ae2fe3f4f8df816d6ef70`; CI `validate` passed (run 53099042179).
- Slice 6 — added a “Browse all 70” catalog view with a searchable grid, 1/2/3–4/5+ player filters, “On shelf” state, and add-without-photo; verified 70 cards, filters, add/duplicate, back navigation, and 390×844 layout. PR #6, merged as `a856a428b7f5a7561dd1bfa319893b7d476c1bc6`; CI `validate` passed (run 53099589214).
- Slice 7 — photo thumbnails now honor EXIF orientation via createImageBitmap (with fallback); cache bumped to v8 / 20261231b; rotated 600×200 stored 160×480 and normal 800×600 stored 480×360. PR #7, merged as `285485ce534be5134817b3d0829bd9a98eb40409`; CI `validate` passed (run 53100042644).
- Slice 8 — added a Clear filters button that appears only when the search or player filter is active; it restores all 70 cards and is mobile-safe at 390×844. Verified no-results/empty, 5+ filter, Catan add after clear, and no horizontal overflow. Cache bumped to v9 / 20261231c. PR #8, merged as `06d5bb2e001d6b238958f1faa9a4395a6b26492a`; CI `validate` passed (run 53100306297).
