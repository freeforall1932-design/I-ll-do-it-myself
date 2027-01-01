# Black King Sequel — Vision & Plan

Status: **planning.** The turn-based prototype in this folder is a proof of concept. The sequel is a separate, real-time game. Priority: a playable demo ASAP so the owner can test it.

## 1. Vision

A real-time, always-moving survival shooter with a chess theme. The King keeps walking forward, and zombified chess pieces keep coming, like Left 4 Dead. There are no turns and no waiting between waves. The longer you walk, the more pieces appear.

The feel is a forward push: you advance, clear what's in front of you, and grab what you need on the way. You can step back a little to dodge or reposition, but you cannot retreat far.

## 2. Board and camera

- **Width: 12 columns.** Wide enough for a 2×2 event (abandoned cabin) and a merchant stall to sit beside the lanes.
- **Camera scrolls forward** at a steady speed that rises slowly over the run.
- **Movement:** free left/right and forward/back inside a small band (the King can back up only a few tiles). This keeps the "forward only" feel with some room to dodge.
- Pieces spawn from the top edge and march toward the King using their chess movement, on real-time timers with visible warning tiles.

## 3. Game modes (two modes, separate saves)

### Mode A — Classic (Horde)
- Zombie-style endless push. Pieces keep spawning; the spawn rate and piece strength climb with time and distance.
- Stages ("villages") mark difficulty steps: more pieces, tougher pieces, and new piece types at set points.
- Ends on death. Score from kills, combo, and distance.

### Mode B — Forest Trail
- Same combat and board as Classic, plus a path with events along the way:
  - **Abandoned cabin** (2×2 tiles): step in to pick 1 of 3 rewards (ammo, a weapon part, or a skill card).
  - **Pawnbroker** (merchant): trade scrap for parts or ammo. See §6.
  - **Resource cache:** ammo, repair, scrap.
  - **Skill cards:** picked between stages.
  - **Boss checkpoints:** a boss piece with phases every few stages.
- Semi-endless: after a boss, the trail continues at a higher difficulty tier.

Each mode has its own save (best score, unlocks, parts found).

## 4. Weapons

Any gun is possible. Each weapon is a **chassis + parts**.

### Chassis
A chassis sets the base stats: genre, fire pattern (single lane, spread, pierce), damage, range, magazine, reload time, and fire rate. Genres include Assault Rifle, Shotgun, Sniper, SMG, Pistol, Machine Gun, and Launcher.

### Parts (each has its own stats)
- **Barrel:** damage, range, accuracy
- **Stock:** recoil (spread), handling
- **Magazine:** capacity, reload time
- **Sight:** range, crit chance, threat preview
- **Grip:** fire rate
- **Special:** one-off effect (pierce, bounce, bleed, blast)

### Compatibility (the catch)
- Each part lists its compatible genres.
- **Same genre** (AK-47 with an assault-rifle barrel): no penalty, or a very small one.
- **Same family** (assault rifle ↔ SMG ↔ machine gun): small penalty, about 10%.
- **Different family** (sniper scope on a shotgun): larger penalty, about 30%.
- The penalty shows in the inspect panel before you equip.

### Melee
Melee weapons are a separate slot. They hit an adjacent or short-range arc with a cooldown, and they have their own parts-free stats (damage, reach, knockback, speed). Melee is for when you run out of ammo or a piece gets too close.

### Starter list (draft, for tuning)
| Chassis | Genre | Pattern | Dmg | Range | Mag |
| --- | --- | --- | --- | --- | --- |
| AK-47 | Assault Rifle | 1 lane, pierce 1 | 4 | 6 | 30 |
| M4 | Assault Rifle | 1 lane | 3 | 6 | 30 |
| Vz. 61 | SMG | 1 lane, fast | 2 | 4 | 25 |
| Double-barrel | Shotgun | 3-lane spread | 3 | 4 | 2 |
| Pump Shotgun | Shotgun | 5-lane spread | 2 | 3 | 6 |
| Bolt Sniper | Sniper | 1 lane, pierce 2 | 7 | 9 | 5 |
| Hand Cannon | Pistol | 3-lane | 4 | 3 | 8 |
| Melee: Fire Axe / Rusty Pipe / Bayonet | Melee | adjacent arc | varies | 1–2 | — |

These numbers are placeholders.

## 5. Controls (planned)

- **Keyboard:** WASD / arrows to move, mouse or last direction to aim, Space or left click to fire, R reload, F melee, E interact (cabin, merchant), Esc pause, M mute.
- **Touch:** left virtual stick to move, right side for aim and fire, buttons for reload, melee, and interact.

## 6. Naming: the merchant

The merchant is **not a chess piece**. It is an NPC stall.

- **Working name: the Pawnbroker.**
- **Base design:** a hooded figure behind a small wooden stall, drawn in the same pixel style, placed at the edge of the lanes. It is an event object, not an enemy.
- It's an original design. The Inscryption trader is the mechanical reference only; the look and name are ours.

## 7. Priorities

1. **Demo first:** one real-time loop with the Classic horde, the 12-column board, one or two chassis with parts and compatibility penalties, one melee weapon, the 2×2 cabin event, and the Pawnbroker stall.
2. Forest Trail map and events.
3. Boss phases and skill cards.
4. Polish: art, audio, balance.

## 8. Open items

- Board depth: how many tiles the King can back up (a few tiles, to be tuned).
- Whether to add mouse aim on desktop as the default.

## 9. Later (after demo)

- **Licensing and credits:** deferred until the demo is tested. We will check the asset packs and the Shotgun King and Inscryption references then. Do not use the reference sheets in `assets/reference/` in any public build until this is done.
