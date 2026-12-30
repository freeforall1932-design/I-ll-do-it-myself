# What fits a chess + card-skill version (from the two reference notes)

Sources: `Shotgun_King_Style_Game_Sections_1-7_and_9.txt` and `Inscryption_Condensed_Gameplay_Reference.txt`
(both from the user's Google Drive). They are design summaries, not the games' code or assets.

## 1. Shotgun King parts we can use
| Shotgun King element | Our version | Status |
|---|---|---|
| One King against a chess army | Core of the sequel | In the Godot demo |
| Shoot vs move trade-off, ammo as a limit | Timed reload, mag/reserve | In the demo; add "moving speeds reload" as an option |
| Enemies have HP and visible action timing | Enemies move on timers | Show each piece's next-move timer (a skill card: Threat Scanner) |
| Floor clear → choose a Black card and a White card | Cabin and Pawnbroker rewards | **Best fit for skill cards**: each pick gives the King a boon and the horde a matching drawback |
| Weapon build: damage, ammo, range, mobility, special | Chassis plus parts | In the demo |
| Soul ability: use a captured piece's movement | Not yet | Skill card: after a kill, gain that piece's movement for N seconds |
| Boss checkpoints | Forest Trail boss checkpoints | Planned |

## 2. Inscryption mechanics worth adapting
Ranked by fit with our real-time chess horde:

1. **Battlefield transformation** (Prospector): a boss turns squares into obstacles. Good for Forest Trail checkpoints.
2. **Enemy spawns from player actions** (Angler's bait buckets): breaking a crate or a cabin spawns a pawn. Makes a reward cost something.
3. **Adaptive enemies** (Leshy's Deathcards, P03's copies): the boss copies the King's strongest part or the first piece the King kills.
4. **Ability manipulation** (Magnificus): a boss temporarily changes how a piece moves.
5. **Rewind** (Photographer): the boss snapshots the board and restores positions, but not damage already dealt.
6. **Configurable rules** (Painter): the player picks a trigger and effect pair that the next boss uses.
7. **Piece fusion** (Mycologists): two adjacent enemies merge into one stronger piece.
8. **Branching map** (Act I): choose between a cabin, a shop, or a regular fight. We already have the cabin and shop events.
9. **Challenge modifiers** (Kaycee's Mod): skull-style modifiers for replay runs. Later, after the demo.

## 3. Skill card rules we propose
- Each card is data, like parts: it names the piece kinds it affects, for example "pawns only" or "rooks and bishops".
- Paired reward: a boon card for the King and a drawback card for the horde, shown together so the trade-off is visible.
- Keep card effects on the same penalty rule as parts: same genre 0%, same family 10%, cross-family 30%.
- Reroll on the reward screen (one per run) is a cheap way to add choice.

## 4. Not adopted
- Inscryption's card-battle board, sigils, and resource systems. They conflict with the real-time walk-at-your-own-pace design.
- Multi-act structure. Forest Trail stays one run with checkpoints.
