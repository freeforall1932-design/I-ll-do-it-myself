// Black King: Sequel — data tables (demo v0.1)
// Placeholder numbers for tuning. Original names and designs only.

// Genre families decide how big a mismatch penalty is.
// Same genre = no penalty, same family = small penalty, otherwise = larger penalty.
const GENRE_FAMILY = {
  'Assault Rifle': 'auto',
  'SMG': 'auto',
  'Machine Gun': 'auto',
  'Shotgun': 'scatter',
  'Sniper': 'precision',
  'Pistol': 'sidearm'
};

// Chassis = the gun body. lanes = pellets/rays per shot, spread in radians.
const CHASSIS = [
  { id: 'ak47',  name: 'AK-47',          genre: 'Assault Rifle', lanes: 1, pierce: 1, dmg: 4, rate: 4,   range: 6, mag: 30, reload: 2.2, spread: 0.05, crit: 0 },
  { id: 'm4',    name: 'M4 Carbine',     genre: 'Assault Rifle', lanes: 1, pierce: 0, dmg: 3, rate: 5,   range: 6, mag: 30, reload: 2.0, spread: 0.03, crit: 0 },
  { id: 'vz61',  name: 'Vz. 61 Skorpion', genre: 'SMG',          lanes: 1, pierce: 0, dmg: 2, rate: 8,   range: 4, mag: 25, reload: 1.6, spread: 0.08, crit: 0 },
  { id: 'dbl',   name: 'Double-barrel',  genre: 'Shotgun',       lanes: 3, pierce: 0, dmg: 3, rate: 1.2, range: 4, mag: 2,  reload: 1.0, spread: 0.16, crit: 0 },
  { id: 'pump',  name: 'Pump Shotgun',   genre: 'Shotgun',       lanes: 5, pierce: 0, dmg: 2, rate: 1,   range: 3, mag: 6,  reload: 0.5, spread: 0.22, crit: 0 },
  { id: 'bolt',  name: 'Bolt Sniper',    genre: 'Sniper',        lanes: 1, pierce: 2, dmg: 7, rate: 0.9, range: 9, mag: 5,  reload: 2.6, spread: 0.01, crit: 0.1 },
  { id: 'hand',  name: 'Hand Cannon',    genre: 'Pistol',        lanes: 3, pierce: 0, dmg: 4, rate: 1.5, range: 3, mag: 8,  reload: 1.2, spread: 0.10, crit: 0 }
];

// Parts: each has one slot, a list of compatible genres ('*' = any), and stat mods.
// Mods are scaled by (1 - penalty) when fitted to a gun that does not match.
const PARTS = [
  { id: 'longbarrel', slot: 'barrel',  name: 'Long Barrel',       genres: ['Assault Rifle', 'Sniper', 'Pistol'], mods: { range: 2, dmg: 0.5 }, tier: 1 },
  { id: 'choke',      slot: 'barrel',  name: 'Choke',             genres: ['Shotgun'],                          mods: { spread: -0.06, range: 1 }, tier: 1 },
  { id: 'comp',       slot: 'barrel',  name: 'Compensator',       genres: ['Assault Rifle', 'SMG', 'Machine Gun'], mods: { spread: -0.02, rate: 0.5 }, tier: 2 },
  { id: 'sawed',      slot: 'barrel',  name: 'Sawed-off Barrel',  genres: ['Shotgun', 'Pistol'],                mods: { dmg: 1, range: -1 }, tier: 2 },
  { id: 'folding',    slot: 'stock',   name: 'Folding Stock',     genres: ['Assault Rifle', 'SMG', 'Machine Gun'], mods: { spread: -0.015, reload: -0.3 }, tier: 1 },
  { id: 'cheek',      slot: 'stock',   name: 'Cheek Rest',        genres: ['Sniper'],                           mods: { spread: -0.01, dmg: 1 }, tier: 1 },
  { id: 'extmag',     slot: 'mag',     name: 'Extended Magazine', genres: ['Assault Rifle', 'SMG', 'Machine Gun', 'Pistol'], mods: { mag: 12 }, tier: 1 },
  { id: 'drum',       slot: 'mag',     name: 'Drum Magazine',     genres: ['SMG', 'Assault Rifle'],             mods: { mag: 18, reload: 0.6 }, tier: 2 },
  { id: 'shelltube',  slot: 'mag',     name: 'Shell Tube',        genres: ['Shotgun'],                          mods: { mag: 3 }, tier: 1 },
  { id: 'redot',      slot: 'sight',   name: 'Red Dot',           genres: ['Assault Rifle', 'SMG', 'Pistol', 'Machine Gun'], mods: { crit: 0.1 }, tier: 1 },
  { id: 'scope',      slot: 'sight',   name: '4x Scope',          genres: ['Sniper', 'Assault Rifle'],          mods: { range: 2, crit: 0.15 }, tier: 2 },
  { id: 'vgrip',      slot: 'grip',    name: 'Vertical Grip',     genres: ['Assault Rifle', 'SMG'],             mods: { rate: 0.8 }, tier: 1 },
  { id: 'trigger',    slot: 'grip',    name: 'Trigger Job',       genres: ['Pistol', 'Sniper', 'Shotgun'],      mods: { rate: 0.3 }, tier: 1 },
  { id: 'piercing',   slot: 'special', name: 'Piercing Rounds',   genres: ['*'],                                mods: { pierce: 1, dmg: -0.5 }, tier: 2 },
  { id: 'hollow',     slot: 'special', name: 'Hollow Point',      genres: ['*'],                                mods: { dmg: 2, pierce: -1 }, tier: 3 }
];

// Melee weapons: no parts. Fire on F or right-click.
const MELEE = [
  { id: 'pipe',  name: 'Rusty Pipe', dmg: 3, reach: 1.4, cd: 0.6 },
  { id: 'axe',   name: 'Fire Axe',   dmg: 6, reach: 1.2, cd: 1.1 },
  { id: 'bayo',  name: 'Bayonet',    dmg: 2, reach: 1.7, cd: 0.35 }
];

const ALL8 = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];

// Enemy pieces. moves are [dx, dz]; z goes up the screen, so enemies walk toward z-1.
const ENEMY = {
  pawn:   { hp: 2,  dmg: 1, interval: 1.1, value: 2,  slide: 1, minStage: 1, moves: [[0,-1],[-1,-1],[1,-1]] },
  knight: { hp: 3,  dmg: 1, interval: 1.4, value: 4,  slide: 1, minStage: 2, moves: [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]] },
  bishop: { hp: 3,  dmg: 1, interval: 1.2, value: 4,  slide: 3, minStage: 3, moves: [[1,1],[-1,1],[1,-1],[-1,-1]] },
  rook:   { hp: 5,  dmg: 2, interval: 1.5, value: 6,  slide: 3, minStage: 4, moves: [[1,0],[-1,0],[0,1],[0,-1]] },
  queen:  { hp: 6,  dmg: 2, interval: 1.0, value: 9,  slide: 3, minStage: 6, moves: ALL8 },
  king:   { hp: 10, dmg: 3, interval: 1.3, value: 15, slide: 1, minStage: 8, moves: ALL8 }
};
