# Design notes from the Shotgun King PSP port (insight only)

Source: https://github.com/Monk1mmmmm/shotgunking-psp (a personal runtime that runs the user's own copy of
*Shotgun King: The Final Checkmate*). That repo contains no game code or assets, and it has no license file.
We take design observations only, written in our own words. No code, art, or data is copied into this project.

## What the original game does (from the port's docs and comments)
- Board: an 8x8 chess-style board. The hero (the King) fights with a shotgun whose ammo is split into
  loaded barrels versus reserve shells, plus a separate grenade group and a few other item counts.
- Reload is shown as "loaded/max". When the HUD is short of room, groups collapse into one icon with a count
  (for example "17/23" or "3/4").
- Level-ups offer cards with a reroll. Card effects name the piece types they target, and each card's rules
  are parsed once per stack build.
- A "blade" stat auto-kills an adjacent enemy when its life is at or below the blade value. The port shows
  this as a cue on the board.
- Every screen must fit the display entirely: no panning, and integer 2x scaling with nearest-neighbour
  filtering.
- Saves are kept in banks, with an autosave hook.

## What we can use in the sequel
1. **Ammo display:** keep the loaded/reserve split, and collapse the labels when space is tight (the HUD
   currently shows "mag / reserve" separately).
2. **Melee as a finisher:** the blade rule suggests melee could instantly finish adjacent enemies whose HP is
   at or below the melee damage. That rewards a close-range King without a new slot.
3. **Data-driven skill cards (Forest Trail):** cards that name the targets they affect ("fires only at
   knights", "+1 pierce for rooks") fit our parts data. Reroll is a cheap option for the reward screen.
4. **Integer scaling:** the port keeps pixels crisp by using exact integer scale only. In Godot this means
   setting the window stretch to viewport mode with integer scale. We currently have stretch disabled, so this
   is a small follow-up change. Not made yet.
5. **Fit-on-screen rule:** it matches our no-scroll board, and it argues for keeping the HUD in a fixed side
   column rather than floating over the board.
6. **Save banks:** we already keep one save per mode. Autosave on cabin pickups or shop visits would reduce lost
   progress if a run is closed mid-game.

## Not adopted
- The original's turn-based, 8x8 play. The sequel is real-time, with 12 columns and a King whose pace the
  player chooses.
- Mirroring the original's card names or art. Those belong to the original game.
