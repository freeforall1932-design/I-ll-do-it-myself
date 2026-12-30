# Black King: Last Checkmate

A Shotgun King-inspired turn-based chess survival roguelite, built as a standalone browser game (HTML + CSS + vanilla JS, no build step or dependencies).

Your Black King faces a defected White chess army on an 8×8 board. Move to dodge threats and reload, fire a spread shotgun blast that hits multiple pieces, defeat the White King, and pick a **Black buff + White buff** upgrade pair before ascending to a harder level.

## Run

```bash
cd shotgun-king-sequel
python3 -m http.server 8080 --bind 0.0.0.0
```

Then open `http://localhost:8080` (or simply open `index.html` directly in a browser).

## Features

- **Score & progression**: kill points × combo (up to x5) × level scaling, level-clear bonuses, and a persistent best score (`localStorage`).
- **Escalating levels**: larger White armies, tougher pieces, and permanent White buffs chosen alongside your own upgrades.
- **Chess-inspired enemies**: pawn, knight, bishop, rook, queen and king with health, damage, and visible action timers. Red tiles mark strikes next turn; orange tiles mark strikes in two.
- **Weapons & builds**: 4 weapons (Scattergun, Blunderbuss, Long Rifle, Hand Cannon) plus 14 Black upgrade cards and 10 White difficulty cards.
- **Soul Step**: capturing a piece lets you move once using that piece's chess movement pattern.
- **Keyboard + touch controls**: full on-screen D-pad, MOVE/FIRE mode buttons, RELOAD and FIRE buttons, plus direct board tapping.
- **Pixel-art sprites** and synthesized sound effects (mutable with `M`).

## Controls

| Action | Keyboard | Touch / Mouse |
| --- | --- | --- |
| Move / aim direction | `WASD` / `Arrows` (cardinals), `Q E Z C` (diagonals) | D-pad, or tap an adjacent square |
| Switch MOVE / FIRE mode | `Tab` | MOVE / FIRE buttons |
| Fire | `Space` / `Enter` (last facing) or direction key in FIRE mode | FIRE button, or tap a square in FIRE mode |
| Reload | `R` | RELOAD button |
| Soul Step | `S`, then a direction | ✦ center D-pad button, then a direction |
| Pick upgrade | `1` / `2` / `3` | Tap a card |
| Help / Pause / Sound | `H` / `Esc` / `M` | `?` / `II` / `♪` buttons |

## Files

- `index.html` — layout, HUD, controls, overlays
- `style.css` — dark gothic responsive UI
- `js/sprites.js` — pixel-art chess piece renderer
- `js/audio.js` — Web Audio sound synthesizer
- `js/game.js` — rules, AI, upgrades, scoring, rendering, input
