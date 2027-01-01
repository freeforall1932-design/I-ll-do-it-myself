# Session handoff — Black King: Sequel (Godot) and Shotgun King port

> Update before the PR for branch `arena/b1a05b53-i-ll-do-it-myself` merges.
> Not before. Current status of the PR (#2): open.

## Where things are
- Black King Godot project: `black-king-godot/` (main scene `res://scenes/main.tscn`, viewport 928×704).
- Rules: `scripts/data.gd` (tuning), `scripts/run.gd` (rules, no drawing), `scripts/main.gd` (drawing, input, saves), `scripts/modes.gd`, `scripts/cards.gd`.
- Spec: `docs/rules-spec.md` (v0.2). Export plan: `docs/export-plan.md`.
- Black King web/exe output goes to `builds/` (git-ignored). Current web preview: `builds/web` served by `tools/serve_web_zip.sh`.
- Shotgun King port: `shotgun-king/` (separate folder). `game-files/` and `engine/` are local and git-ignored. `engine/` is the cloned `Monk1mmmmm/shotgunking-psp` runtime, pinned at `86f74b7`.
- Shotgun workflow: `.github/workflows/shotgun-runtime.yml` (jobs `build-headless` and `build-windows` both green). Artifacts: `sugar-headless-linux`, `sugar-windows`.

## How to run the tests (Black King)
Godot 4.8 headless editor. Not in git. Rebuild with `black-king-godot/tools/build_godot_headless.sh`, or use the compressed copy in `artifacts/` (git-ignored).

```
G=/tmp/godotbuild/godot-4.8-stable/bin/godot.linuxbsd.editor.x86_64
$G --headless --path black-king-godot -s res://tests/test_rules.gd
$G --headless --path black-king-godot -s res://tests/smoke_sim.gd
```

## State at handoff
- 12-column board with the 6-behind / 7-ahead window is in place in logic and drawing.
- Horde and King respect the board bounds (invariant tests).
- Skill cards are shown in the HUD. Forest Trail boss checkpoints are implemented and tested.
- Separate saves round-trip tested.
- Nothing has been play-tested by a human. All numbers are placeholders.
- The Godot export presets exist, but no builds were produced in this sandbox (no templates).

## Shotgun King port state
- Game files unpacked from the user's `game.7z` (Steam install). Extractor run: 279 files, API census written.
- Headless and Windows desktop runtimes build on GitHub Actions (both green). Windows fixes: ninja, `LUA_USE_POSIX` off, two-argument `mkdir` shim.
- Not yet run on the user's game files.
- The port has not been run on the user's game files yet.

## Known gaps
- Touch controls not checked on a real device.
- Forest Trail events not playtested.
- Separate saves are tested by logic, not in-game.
- The Lua mod is not connected to the Godot demo.
- The browser build (`BlackKingSequel-web.zip`) runs on port 8090 in the workspace. The user has not confirmed it works on a phone.

## Open decisions
- Release asset vs Drive upload for the compressed Godot binary (kept out of git).
- Licensing: deferred until after the demo.

## Next steps (in order)
1. Run `sugar.exe` from the `sugar-windows` artifact on a PC, with the game folder made by `tools/prepare_game.py`.
2. Play-test the demo with keyboard; note feel, speed, and difficulty.
3. Check touch input on a phone with the browser build.
4. Tune numbers in `scripts/data.gd` from the play-test.
