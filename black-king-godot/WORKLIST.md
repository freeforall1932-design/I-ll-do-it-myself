# Black King: Sequel — worklist

> Update this file (and CHANGELOG.md and HANDOFF.md) before the PR for branch
> `arena/b1a05b53-i-ll-do-it-myself` is merged. Not before.

Status key: [x] done · [~] partly done · [ ] not started

## Demo path (priority)
- [x] Godot 4.8 project, 928×704 viewport, main scene, nearest filter
- [x] 12-column board, window of 6 rows behind the furthest row and 7 ahead
- [x] Rear edge rule: stepping into the 6th row loses it for good
- [x] Chassis-and-parts King (7 chassis, 15 parts, compatibility penalty by genre/family)
- [x] Melee slot (3 weapons, own cooldown and reach)
- [x] Chess horde: pawn, knight, bishop, rook, queen, king (data in `scripts/data.gd`)
- [x] Run rules: score, combo, stages, kills (`scripts/run.gd`)
- [x] Mode config with separate save keys (`scripts/modes.gd`)
- [x] Skill cards: 5 boons + 3 drawbacks, offered as pairs (`scripts/cards.gd`)
- [x] Board invariant tests on random long runs (`tests/test_rules.gd`)
- [x] HUD: skill cards shown; HP and reload bars moved clear of the SHOP touch button (layout test + draw smoke)
- [x] Separate save round-trip per mode tested (`tests/test_rules.gd`)
- [~] Presentation and input (`scripts/main.gd`): keyboard works; touch layout checked by geometry only, not on a real device
- [ ] Play-test feel: movement speed, spawn pace, difficulty curve
- [ ] Score and harder levels tuned by playtest (numbers are placeholders)
- [ ] Touch controls on a real touch device or emulated touch

## Modes
- [x] Classic Horde: rules in place (no checkpoint bosses by design)
- [~] Forest Trail: cards in place; events (abandoned cabin, Pawnbroker) fit the 12 columns (test); not playtested
- [x] Forest Trail boss checkpoints: every `BOSS_EVERY` rows, clearing one pays `BOSS_BONUS` (`scripts/run.gd`, test)

## Export and hosting
- [x] `export_presets.cfg`: Web (threads off), Windows Desktop (pck embedded), Linux
- [x] `tools/export_builds.sh` (web, windows, linux, all, serve) and `docs/export-plan.md`
- [x] `tools/serve_web_zip.sh`: unpacks a web zip into `builds/web` and serves it (`PORT`, default 8080)
- [ ] Godot 4.8 export templates: cannot be downloaded in this sandbox; exports must run on the user's PC or a CI runner
- [ ] Browser build played on a phone (not verified from here)

## Assets
- [x] 18 piece sprites exported (`assets/pieces/`)
- [x] Two archetype images generated (`assets/events/cabin.png`, `pawnbroker.png`)
- [ ] Proper horde and King art beyond the existing sprites (optional; user may supply assets later)

## Reference material (local only, not in git)
- [x] Original game unpacked to `extracted/` (git-ignored)
- [x] Rules spec v0.2 (`docs/rules-spec.md`) written from the unpacked Lua
- [ ] Re-check spec against source for any rule not yet covered (events in detail)

## Mod (Shotgun King, Lua)
- [x] Imported `sk-rework` Build 9 source into `shotgun-king-anew-mod/`
- [ ] Mod is a Lua mod for the original game; it is not connected to the Godot demo
- [ ] Mod live run pending (per the mod's own README)

## Shotgun King port (separate folder: `shotgun-king/`)
- [x] Game files extracted from the user's Drive `game.7z` into `shotgun-king/game-files/` (git-ignored)
- [x] Engine cloned into `shotgun-king/engine/` (git-ignored nested repo, `Monk1mmmmm/shotgunking-psp`, pinned `86f74b7`)
- [x] `prepare_game.py` ran: 279 files unpacked, API census written
- [x] Headless runtime builds on GitHub Actions (`shotgun-runtime.yml`, job `build-headless`, green)
- [x] Windows desktop runtime (`build-windows` job, MSYS2 UCRT64 + SDL3): builds green; artifact `sugar-windows` (`sugar.exe`, `sugar_headless.exe`, DLLs)
- [ ] Windows `sugar.exe` run on a real PC with the user's game files (not tested here)
- [ ] Running the port on a real game copy (needs the user's files on a PC or a private repo for CI)
- [ ] Ghidra function mapping (not started)

## Tooling
- [x] Headless Godot build script (`tools/build_godot_headless.sh`); not run end to end here
- [x] Godot binary kept out of git (`artifacts/`, excluded)
- [ ] Decide release asset vs Drive upload for the binary

## Licensing
- [ ] Deferred until after the demo. Keep out of the demo path.
