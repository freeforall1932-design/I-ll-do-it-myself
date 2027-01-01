# Changelog — Black King: Sequel (Godot) and Shotgun King port

Newest first. Commit hashes are on branch `arena/b1a05b53-i-ll-do-it-myself`.
Update before the PR merges.

## Unreleased (since main 84b5bfba)

### Shotgun King port (`shotgun-king/`)
- **7b9995d** `shotgun-runtime` Windows shim: `shotgun-king/ci/win_compat.h` maps the two-argument `mkdir` to `_mkdir` on MinGW. Windows job green.
- **c71ccdf**, **8e5bcb6**, **230f128**, **8cd4dd5** `shotgun-runtime` workflow: Windows desktop job (MSYS2 UCRT64, SDL3). Fixes: lowercase pacman name, ninja installed, Lua `LUA_USE_POSIX` off on Windows (MinGW has no `mkstemp`).
- **4529c98** Separate Shotgun King port into `shotgun-king/`; game files and nested engine clone ignored by git.
- **088db7e** Workflow runs on push to this branch (GitHub only lists workflows on the default branch for manual runs).
- **1043ede** `shotgun-runtime` workflow: builds the Sugar headless runtime from `Monk1mmmmm/shotgunking-psp` (pinned `86f74b7`) on an Ubuntu runner. Green on the first run.

### Black King: Sequel (Godot)
- **e955c03** `serve_web_zip.sh`: `PORT` variable (default 8080).
- **c90ecfd** `serve_web_zip.sh`: unpacks a web zip into `builds/web` and serves it for preview.
- **c6d9b20** Godot `.uid` for `smoke_draw.gd`.
- **0be326c** Export presets (Web, Windows Desktop, Linux), `tools/export_builds.sh`, `docs/export-plan.md`; `export_presets.cfg` tracked on purpose (no secrets).
- **b1ce5b9** Forest Trail boss checkpoints every `BOSS_EVERY` rows; clearing one pays `BOSS_BONUS`. Classic has none. Test added.
- **0c456c3** Tests: separate save round-trip per mode; Forest Trail events fit the 12 columns.
- **f00e3a5** HUD: skill cards shown; HP and reload bars moved clear of the SHOP touch button; layout and draw smoke tests.
- **f0da8b5** Worklist, changelog and handoff added.
- **6a9140d**, **ce4aa62**, **7346f43**, **ebf9d55** Export workflow and test gating (earlier in this branch).
- **0ced712** Board invariant tests: King and horde stay in bounds, no tile overlaps, all 12 columns used on random long runs.
- **5f03d6f** Imported the Shotgun King `sk-rework` Build 9 mod source into `shotgun-king-anew-mod/` (Lua, for the original game; not wired to the Godot demo).
- **00fbed9** Mode config (`scripts/modes.gd`) with separate save keys. Skill cards (`scripts/cards.gd`): 5 boons, 3 drawbacks, offered as pairs in the Forest Trail cabin.
- **c476611** Rules spec v0.2 (`docs/rules-spec.md`).
- **c0bd183** Chess + card-skill design analysis (`docs/chess-card-design.md`).
- **9306e5e** `.gitignore`: local data folders kept out of git.
- **d0e3029** Design notes from the Shotgun King PSP port (insight only; no code or assets copied).
- **21eec4d** Headless Godot build script and README note.
- **9f08cfa** Verified headless: import, main scene load, rule tests, smoke sim.
- **a4240b3** Godot `.uid` files from the 4.8 import.
- **fca3a24** First Godot 4 demo.
