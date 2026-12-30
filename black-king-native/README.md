# Black King: Sequel — native desktop demo

A real desktop program (Python + pygame), not a browser game. Real-time, always moving: the camera pushes forward and pieces keep coming from the top.

## Run

    python -m venv .venv
    .venv/bin/pip install -r requirements.txt     # Windows: .venv\Scripts\pip
    .venv/bin/python main.py                      # Windows: .venv\Scripts\python main.py

Needs Python 3.9+ and pygame 2.5+. Tested on Linux with pygame 2.6.1 (headless).

## Modes (separate saves)
- **Classic Horde**: endless push; stages every 20 tiles, more and tougher pieces.
- **Forest Trail**: same combat plus events. The 2×2 **Abandoned Cabin** offers ammo, scrap, or a part. The **Pawnbroker** sells parts, melee weapons, and ammo for scrap.

Best scores are saved per mode in `~/.black-king-sequel/classic.json` and `trail.json` (set `BK_SAVE_DIR` to change the folder).

## Controls
| Action | Keys / mouse |
| --- | --- |
| Move | WASD / Arrow keys |
| Aim | Mouse (or the way you last walked) |
| Fire (hold for auto) | Space / Enter / left click |
| Reload | R |
| Melee | F / right click |
| Interact (Pawnbroker) | E |
| Pick reward / buy | 1–4 or click |
| Pause / Help | Esc or P / H |

## Gameplay
- Pick one of 7 guns. Each gun has a genre; parts each list the genres they fit.
- Same genre: no penalty. Same family (e.g. assault rifle on an SMG): −10%. Different family: −30%. The penalty is shown on the side panel and in the Pawnbroker and cabin choices.
- Melee: Rusty Pipe, Fire Axe, Bayonet (buy at the Pawnbroker).

## Files
- `main.py`: window, drawing, input, menus
- `bk/engine.py`: game logic (no graphics)
- `bk/data.py`: guns, parts, melee, enemies (tuning tables)
- `bk/sprites.py`, `bk/sprite_data.py`: pixel pieces (shapes copied from the browser prototype)
- `bk/saves.py`: per-mode best scores
- `tests/test_engine.py`: 17 unit tests

## Test

    .venv/bin/python -m unittest discover -s tests -v
    SDL_VIDEODRIVER=dummy .venv/bin/python main.py --smoke   # headless start-up check

## Not in yet
Sound and mute, bosses, skill cards, the branching trail map, unlocks, gamepad support, and packaged installers (.exe / app bundle). Art is procedural; licensing for any third-party art is deferred.
