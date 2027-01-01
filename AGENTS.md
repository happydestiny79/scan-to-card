# AGENTS.md — scan-to-card

## Owner
Cherise (cherise profile). Other agents treat this repo as read-only unless ElstonGunn says otherwise.

## What this game is
Scan-to-Card — Board Game Shelf is a static web/PWA that turns a board-game box into a card and pins it to a shelf: photograph or search the 70-game catalog, confirm the title, then manage a personal shelf with notes, thumbnails and JSON export/import.

Live: https://happydestiny79.github.io/scan-to-card/
Run: `python3 -m http.server 8001 --bind 127.0.0.1`, then open http://127.0.0.1:8001/
Test: `node --check app.js catalog.js sw.js` and `node scripts/validate-catalog.mjs` (CI job `validate`).
Deploy: GitHub Pages, Settings → Pages → Deploy from a branch → `main` / `root`. Bump the `?v=` cache version in `index.html` and the `scan-to-card-vN` name in `sw.js` together when app/CSS changes.

## Visual bar
Painted, semi-realistic hero scenes and illustrated icons at Florida Trailblazers quality.
1. One moment carries the color; buttons, borders and backgrounds stay quiet.
2. No purple-to-blue gradients, gradient text, glows, glossy orbs or emoji icons (a single primary button may use a same-family gradient with an inset highlight; a landscape backdrop may use graded washes and a glow).
3. At most one tracked-capital eyebrow per screen, on a masthead or hero lockup only.
4. Never invent a metric, quote, logo or fake product shot — show the real plate or leave the slot empty.
5. Same kind of thing, same size: one spacing scale, type that does not shout.
6. Motion only on transform/opacity, one easing, with a reduced-motion path that actually silences it.
7. The frame shows the real subject — no blobs, empty boxes or stock robots.
8. Name the look in concrete words; "clean, modern, premium" is not a direction.
9. Swap-the-name test: if another game could wear this frame, it is not designed yet (exempt: plate art).
10. A second pair of eyes checks the result in a fresh pass, not the drawing thread.
11. The look has a floor as well as a ceiling: painted, semi-realistic hero scenes and illustrated icons at Florida Trailblazers quality (food plates stay studio-photoreal).

## Quality gate
CI green before merge: the `validate` job (syntax + catalog/cover checks). One PR per step; check screenshots on a phone-sized viewport; reduced-motion path must actually silence animation; works on phone.

## Handoffs
Grok Bot review/question: open an issue labelled `grok-bot` in this repo. Visual polish: label `grok-bot-polish`. Replies arrive as `[Grok Bot]` comments — close the issue when the handoff is done. `STATUS.md` holds current state.

## Never
Never push to another lane; never spend money or add paid services; never enable the OpenWiki workflow.