# Black King: Sequel — Demo (v0.1)

Real-time, always-moving demo. The camera keeps pushing forward; pieces keep coming from the top.

## Run
Open `index.html` in a browser, or serve the folder:

    python3 -m http.server 8081 --bind 0.0.0.0

## Modes (separate saves)
- **Classic Horde** — endless push, stages every 20 tiles, escalating spawns.
- **Forest Trail** — same combat plus events: 2×2 **Abandoned Cabin** (reward pick) and the **Pawnbroker** stall (buy parts, melee, ammo with scrap).

Best scores: `bk-classic-best`, `bk-trail-best` (localStorage).

## Controls
WASD/Arrows move · mouse aim · Space/Enter/click fire (hold) · R reload · F/right-click melee · E interact · Esc/P pause · H help · 1–4 choose in cabin/shop. Touch: D-pad + FIRE/MELEE/RELOAD/E/II.

## Files
- `js/data.js` — chassis, parts, genre families, melee, enemies (tuning tables)
- `js/game.js` — engine, rendering, input, events, HUD
- `js/sprites.js` — pixel-piece renderer (copied from the prototype)
- `tests/smoke.js` — headless checks (needs `npm i jsdom`; run `node tests/smoke.js`)

## Not in this demo yet
Sound, boss phases, skill cards, Forest Trail map/branching, weapon-part art, save/unlock system, and mute. Licensing for any third-party art is deferred (see `../shotgun-king-sequel/DESIGN.md`).
