# Black King: Sequel — Godot 4 demo

Godot **4.8** project (GL Compatibility renderer). Open the folder in Godot and press F5.

- Main scene: `res://scenes/main.tscn` (logic in `scripts/`).
- Rules: `scripts/run.gd` (BKRun, no drawing). Tuning: `scripts/data.gd`.
- Presentation and input: `scripts/main.gd`.
- Tests (no addon needed): `godot --headless --path . -s res://tests/test_rules.gd`, and a random-play smoke run `godot --headless --path . -s res://tests/smoke_sim.gd`.
- Sprites: `tools/export_sprites.py` exports `assets/pieces/` from `black-king-native/bk/sprite_data.py`.

Controls: WASD/arrows walk, Space/click fire (hold for auto), R reload, F or right-click melee, E shop, Esc pause, H help. Touch: left pad to walk, buttons on the right.

Rows: the board keeps 6 rows behind the furthest row reached and 7 ahead. Nothing scrolls the board forward; walking back into the rear row loses it for good.

## Verification status

Built Godot 4.8 editor from source (headless Linux build: no X11/audio/GL) and verified: project imports, the main scene loads without script errors, all 24 rule tests pass, and the smoke simulation runs in both modes. Windowed play and visuals are not yet checked on a real display.

## Rebuilding the headless Godot editor (sandbox only)

`tools/build_godot_headless.sh` rebuilds the Godot 4.8 editor from source with no display. It takes about 1.5 hours and needs swap space on a 4 GB machine. Then run:
`$WORK/godot-4.8-stable/bin/godot.linuxbsd.editor.x86_64 --headless --path . --import` and the test commands above.
