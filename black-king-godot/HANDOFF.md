# Session handoff — Black King: Sequel (Godot)

> Update before the PR for branch `arena/b1a05b53-i-ll-do-it-myself` merges.
> Not before. Current status of the PR: `pr_open`.

## Where things are
- Godot project: `black-king-godot/` (main scene `res://scenes/main.tscn`, viewport 928×704).
- Rules: `scripts/data.gd` (tuning), `scripts/run.gd` (rules, no drawing), `scripts/main.gd` (drawing, input, saves).
- New this session: `scripts/modes.gd`, `scripts/cards.gd`.
- Spec: `docs/rules-spec.md` (v0.2). Design notes: `docs/chess-card-design.md`, `docs/design-notes-shotgun-king-psp.md`.
- Mod source (Lua, original game): `shotgun-king-anew-mod/` (Build 9, from the `shotgun-king-anew` repo).
- Tests: `tests/test_rules.gd` (41 checks, all passing), `tests/smoke_sim.gd` (0 failures).

## How to run the tests
Godot 4.8 headless editor. It is not in git. It was built into `/tmp/godotbuild/` (may not survive a new session). Rebuild with `black-king-godot/tools/build_godot_headless.sh`, or use the compressed copy in `artifacts/` (git-ignored).

```
G=/tmp/godotbuild/godot-4.8-stable/bin/godot.linuxbsd.editor.x86_64
$G --headless --path black-king-godot -s res://tests/test_rules.gd
$G --headless --path black-king-godot -s res://tests/smoke_sim.gd
```
Run the first command from the repo root with `--path black-king-godot`. The `--import` step is needed once after a fresh clone.

## State at handoff
- 12-column board with the 6-behind / 7-ahead window is in place in logic and drawing.
- Horde and King respect the board bounds (verified by invariant tests, no code changes needed).
- Skill cards and mode split are in logic. The UI does not show cards yet.
- Nothing has been play-tested by a human. All numbers are placeholders.

## Known gaps
- Touch controls not checked.
- Forest Trail events not checked on the 12-column layout.
- Boss checkpoints are only a flag in `modes.gd`.
- Separate saves are keyed but not round-trip tested.
- The Lua mod is not connected to the Godot demo.

## Open decisions
- Release asset vs Drive upload for the compressed Godot binary (kept out of git).
- Licensing: deferred until after the demo.
- `.uid` files for the new scripts (`cards.gd`, `modes.gd`) are not committed yet.

## Next steps (in order)
1. Play-test the demo with keyboard; note feel, speed, and difficulty.
2. Show card state in `main.gd`.
3. Check touch input.
4. Check Forest Trail events on the 12-column board.
5. Tune numbers in `scripts/data.gd` from the play-test.
