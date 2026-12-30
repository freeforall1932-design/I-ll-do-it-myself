# Shotgun King port (separate from Black King)

Everything here is the Shotgun King port work. It is kept apart from `black-king-godot/` and the Black King web/exe output in `builds/`.

- `game-files/`: unpacked Steam install from `game.7z` (not in git: copyrighted game data).
- `engine/`: clone of `Monk1mmmmm/shotgunking-psp`, the Sugar runtime in C (nested repo, not in git).
- Build workflow: `.github/workflows/shotgun-runtime.yml` builds the headless runtime on a GitHub runner.

To run locally, see the steps in the workflow discussion: `tools/prepare_game.py` on your own game copy, then build `engine/runtime`.
