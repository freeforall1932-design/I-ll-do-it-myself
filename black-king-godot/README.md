# Black King: Sequel — Godot 4 demo

Godot **4.8** project (GL Compatibility renderer). Open the folder in Godot and press F5.

- Main scene: `res://scenes/main.tscn` (logic in `scripts/`).
- Rules: `scripts/run.gd` (BKRun, no drawing). Tuning: `scripts/data.gd`.
- Presentation and input: `scripts/main.gd`.
- Tests (no addon needed): `godot --headless --path . -s res://tests/test_rules.gd`.
- Sprites: `tools/export_sprites.py` exports `assets/pieces/` from `black-king-native/bk/sprite_data.py`.

Controls: WASD/arrows walk, Space/click fire (hold for auto), R reload, F or right-click melee, E shop, Esc pause, H help. Touch: left pad to walk, buttons on the right.

Rows: the board keeps 6 rows behind the furthest row reached and 7 ahead. Nothing scrolls the board forward; walking back into the rear row loses it for good.
