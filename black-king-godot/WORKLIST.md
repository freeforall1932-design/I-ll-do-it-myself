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
- [~] Presentation and input (`scripts/main.gd`): keyboard works; touch controls not yet checked
- [~] Cards in the UI: applied in logic; `main.gd` does not show card state yet
- [ ] Play-test feel: movement speed, spawn pace, difficulty curve
- [ ] Score and harder levels tuned by playtest (numbers are placeholders)
- [ ] Touch controls on a real touch device or emulated touch

## Modes
- [~] Classic Horde: rules in place; no playtest yet
- [~] Forest Trail: cards in place; events (abandoned cabin, Pawnbroker) exist in logic, not checked on the 12-column layout
- [ ] Boss checkpoints (planned, not built; `modes.gd` has a flag only)
- [ ] Separate save files verified in-game (keys exist, round-trip not tested)

## Assets
- [x] 18 piece sprites exported (`assets/pieces/`)
- [x] Two archetype images generated (`assets/events/cabin.png`, `pawnbroker.png`)
- [ ] Proper horde and King art beyond the existing sprites (optional; user may supply assets later)

## Reference material (local only, not in git)
- [x] Original game unpacked to `extracted/` (git-ignored)
- [x] Rules spec v0.2 (`docs/rules-spec.md`) written from the unpacked Lua
- [ ] Re-check spec against source for any rule not yet covered (boss checkpoints, events)

## Mod (Shotgun King, Lua)
- [x] Imported `sk-rework` Build 9 source into `shotgun-king-anew-mod/`
- [ ] Mod is a Lua mod for the original game; it is not connected to the Godot demo
- [ ] Mod live run pending (per the mod's own README)

## Tooling
- [x] Headless Godot build script (`tools/build_godot_headless.sh`); not run end to end here
- [x] Godot binary kept out of git (`artifacts/`, excluded)
- [ ] Decide release asset vs Drive upload for the binary

## Licensing
- [ ] Deferred until after the demo. Keep out of the demo path.
