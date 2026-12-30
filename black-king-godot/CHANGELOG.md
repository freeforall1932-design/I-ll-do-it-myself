# Changelog — Black King: Sequel (Godot)

Newest first. Commit hashes are on branch `arena/b1a05b53-i-ll-do-it-myself`.
Update before the PR merges.

## Unreleased (since main 84b5bfba)

- **0ced712** Board invariant tests: King and horde stay in bounds, no tile overlaps, all 12 columns used on random long runs.
- **5f03d6f** Imported the Shotgun King `sk-rework` Build 9 mod source into `shotgun-king-anew-mod/` (Lua, for the original game; not wired to the Godot demo).
- **00fbed9** Mode config (`scripts/modes.gd`) with separate save keys. Skill cards (`scripts/cards.gd`): 5 boons, 3 drawbacks, offered as pairs in the Forest Trail cabin. Card stats feed the King; drawbacks change horde spawn rate, horde HP, and march interval. Speed card changes movement. Tests extended to 35 then 41.
- **c476611** Rules spec v0.2 (`docs/rules-spec.md`): 12-column board, chassis-and-parts King, chess horde, two modes, skill cards and events.
- **c0bd183** Chess + card-skill design analysis (`docs/chess-card-design.md`).
- **9306e5e** `.gitignore`: local data folders (Drive downloads, unpacked game, PSP tool output, artifacts) kept out of git.
- **d0e3029** Design notes from the Shotgun King PSP port (insight only; no code or assets copied).
- **21eec4d** Headless Godot build script and README note.
- **9f08cfa** Verified headless: import, main scene load, rule tests (24/0 at the time), smoke sim.
- **a4240b3** Godot `.uid` files from the 4.8 import.
- **fca3a24** First Godot 4 demo (not yet run at the time).
