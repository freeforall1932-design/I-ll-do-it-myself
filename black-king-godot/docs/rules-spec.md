# Black King: Sequel — rules spec (v0.2)

Our own design. Written from the design notes and from studying how the reference game is structured
(stat-modifier cards, tagged units, per-unit hit points and move timing, a danger map). No text, art, or
exact values from the reference game are used here. Numbers are our own and are tuned in `scripts/data.gd`.

## 1. Board and rows
- 12 columns. The board is a scrolling-free window of rows around the furthest row the King has reached.
- Playable rows: 6 behind the furthest row reached, up to 7 ahead.
- Walking back into the rear row removes that row for good; the rear edge moves up.
- The King moves at the player's own pace. Nothing pushes the board forward.

## 2. The King
- Base stats: hit points, a magazine, a reserve, fire rate, range, spread, reload time, and move speed.
- Weapons are a chassis plus parts (see `scripts/data.gd`). Parts fit a slot and change stats.
- Penalty for mixing: same genre 0%, same family 10%, cross-family 30%.
- Melee is a separate slot with its own cooldown and reach.

## 3. Horde pieces
- Chess movement and attacks: pawn, knight, bishop, rook, queen, king.
- Each piece has hit points and a move timer. Enemies walk toward the King on their timer.
- A piece next to the King attacks on its own cooldown.
- A piece that falls behind the rear edge is removed.

## 4. Modes (separate saves)
| Mode | Events | Skill cards | Boss checkpoints |
|---|---|---|---|
| Classic Horde | none | no | no |
| Forest Trail | abandoned cabin, Pawnbroker | yes | planned (not in this build) |

Each mode has its own save file. Best score and best rows are kept per mode.

## 5. Skill cards (Forest Trail)
- A card changes one or more stats for the King, or changes the horde.
- Cards come in pairs: one boon for the King and one drawback for the horde. Taking a pair applies both.
- Cards are data. Each one has an id, a side (boon or drawback), a set of stat changes, and optional needs.
- Cards do not carry the parts penalty. The penalty applies only to parts.

## 6. Events (Forest Trail)
- Abandoned cabin (2x2): choose ammo, scrap, or a card pair.
- Pawnbroker (2x1): buy parts, melee, or ammo with scrap. Penalties are shown before buying.

## 7. Scoring
- Points: piece value x stage x combo. Combo rises with kills in a short window.
- Scrap: piece value. Spent at the Pawnbroker.
- Score for ranking: points plus rows reached x 5.

## 8. Not yet built
- Forest Trail boss checkpoints.
- Skill-card reroll.
- Sound and licensing (deferred).
