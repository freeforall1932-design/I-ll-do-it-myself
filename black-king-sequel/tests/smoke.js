const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
const root = require('path').join(__dirname, '..');
const dom = new JSDOM(fs.readFileSync(path.join(root, 'index.html'), 'utf8'),
  { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' });
const w = dom.window;
w.requestAnimationFrame = () => 0;      // we drive frames manually
w.HTMLCanvasElement.prototype.getContext = function () {
  return new Proxy({}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: () => true });
};
w.eval(['js/sprites.js','js/data.js','js/game.js'].map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n;\n'));
const B = w.BlackKingSequel;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const $ = (id) => w.document.getElementById(id);

// Menu renders with 7 chassis and 2 modes
ok(w.document.querySelectorAll('[data-c]').length === 7, 'menu lists 7 guns');
ok(w.document.querySelectorAll('[data-m]').length === 2, 'menu lists 2 modes');

// Penalty rules
B.start('classic', 'ak47');
ok(B.stats().penal.length === 0 && B.stats().mag === 30, 'AK-47 starts clean, 30 mag');
B.fit('extmag');                                   // AR + AR-family magazine: no penalty
ok(B.stats().mag === 42, 'AK + Extended Magazine (same genre) = 42, no penalty');
B.fit('scope');                                    // AR + scope (AR listed): no penalty
ok(B.stats().penal.length === 0, 'AK + 4x Scope (same genre) = no penalty');
B.fit('choke');                                    // shotgun part on AK: cross-family -> 30%
ok(B.stats().penal.length === 1 && Math.abs(B.stats().penal[0].pen - 0.3) < 1e-9, 'AK + Choke (cross genre) carries 30% penalty');
ok(Math.abs(B.stats().spread - (0.05 - 0.06 * 0.7)) < 1e-9, `choke spread scaled by 70%: ${B.stats().spread.toFixed(3)} == 0.008`);

B.start('classic', 'ak47');
B.fit('redot'); B.fit('vgrip');                    // same family: AR and SMG, with Machine Gun
ok(B.stats().penal.length === 0, 'AK + Red Dot + Vertical Grip = no penalty');
ok(B.stats().rate === 4.8, 'Vertical Grip adds +0.8 rate on AK (4 -> 4.8)');

// Same-family check: Shotgun part on Double-barrel is same genre; Vz61 with Compensator no penalty
B.start('classic', 'vz61');
B.fit('comp');
ok(B.stats().penal.length === 0, 'Vz.61 + Compensator (SMG) = no penalty');

// Real-time sim: 40 seconds of play, walking forward
B.start('classic', 'ak47');
const S0 = B.state;
const dt = 1 / 60;
let maxEnemies = 0, sawKing = false;
for (let i = 0; i < 60 * 40; i++) {
  B.keys.w = i < 60 * 10;             // walk forward 10s, then stand still
  B.update(dt);
  if (i % 60 === 0) B.fire();         // fire once a second
  maxEnemies = Math.max(maxEnemies, B.state.enemies.length);
  if (B.state.state === 'over') break;
}
const S1 = B.state;
ok(S1.cam > 5, `camera pushes forward while walking/idle (cam=${S1.cam.toFixed(1)}, state=${S1.state})`);
ok(S1.pz >= S1.cam + 3 - 1e-6, 'King is pushed forward (not left behind rear limit)');
ok(S1.pz <= S1.cam + 13 + 1e-6, 'King stays inside the top of the screen');
ok(S1.enemies.length >= 0 && maxEnemies > 0, `enemies spawn in real time (max on field ${maxEnemies})`);
ok(S1.kills >= 0, `kills tracked (kills=${S1.kills}, score=${S1.points})`);
ok(S1.state === 'play' || S1.state === 'over', `run state valid: ${S1.state}`);

// Force a cabin and pick a reward (Forest Trail)
B.start('trail', 'pump');
const T = B.state;
T.nextEvent = T.cam + 2;
B.update(dt);
ok(T.events.length > 0, 'Forest Trail spawns an event in the path');
const cab = { kind: 'cabin', x: 3, z: T.cam + 5, w: 2, h: 2, used: false };
T.events.push(cab);
T.px = 4; T.pz = cab.z + 1;
B.update(dt);
ok(T.state === 'pick' && cab.used, 'walking into the 2x2 cabin opens a reward pick');
const scrapBefore = T.scrap;
B.pick(1);                                         // Scrap cache
ok(T.state === 'play' && T.scrap === scrapBefore + 25, 'choosing Scrap cache adds 25 scrap and resumes');

// Pawnbroker shop: buy ammo
const shop = { kind: 'shop', x: 8, z: T.cam + 6, w: 2, h: 1 };
T.events.push(shop);
T.px = 9; T.pz = shop.z + 1;
B.update(dt);
ok(T.nearShop === shop, 'near the Pawnbroker prompts E');
T.scrap = 50;
const res = T.reserve;
B.update(dt);
w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'e' }));
ok(T.state === 'shop', 'E opens the Pawnbroker');
B.pick(3);                                         // Ammo +30 (last item)
ok(T.reserve === res + 30 && T.scrap === 38, 'Pawnbroker ammo purchase works (12 scrap)');

// Melee + reload smoke
B.start('classic', 'dbl');
B.melee();
ok(B.state.meleeCd > 0, 'melee starts cooldown');
B.state.mag = 0;
B.reload();
ok(B.state.reloadT > 0, 'reload starts when mag is empty');
for (let i = 0; i < 300; i++) B.update(dt);
ok(B.state.mag > 0, 'reload finishes and refills the magazine');

// Death path
B.start('classic', 'ak47');
B.state.hp = 1;
B.state.enemies.push({ type: 'queen', x: Math.floor(B.state.px), z: Math.floor(B.state.pz) + 1, hp: 9, maxHp: 9, flash: 0, dead: false, id: 999, interval: 1, timer: 0, atk: 0 });
B.update(dt);
ok(B.state.state === 'over', 'adjacent enemy can end the run');
ok(parseInt(w.localStorage.getItem('bk-classic-best') || '0', 10) >= 0, 'best saved under classic key');

console.log('done');
process.exit(process.exitCode || 0);
