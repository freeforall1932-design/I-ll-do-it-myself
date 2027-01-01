/* Black King: Last Checkmate
 * A Shotgun King-inspired turn-based chess survival roguelite.
 */
(function (global) {
  'use strict';

  const SIZE = 8;
  const CELL = 80;
  const BOARD_PX = SIZE * CELL;
  const BEST_KEY = 'black-king-last-checkmate-best';

  const DIRS = [
    { dx: 0, dy: -1, key: 'w', name: 'N' },
    { dx: 1, dy: -1, key: 'e', name: 'NE' },
    { dx: 1, dy: 0, key: 'd', name: 'E' },
    { dx: 1, dy: 1, key: 'c', name: 'SE' },
    { dx: 0, dy: 1, key: 'x', name: 'S' },
    { dx: -1, dy: 1, key: 'z', name: 'SW' },
    { dx: -1, dy: 0, key: 'a', name: 'W' },
    { dx: -1, dy: -1, key: 'q', name: 'NW' }
  ];
  const KEY_TO_DIR = {};
  DIRS.forEach(function (d, i) { KEY_TO_DIR[d.key] = i; });

  const KNIGHT_STEPS = [
    [1, 2], [2, 1], [2, -1], [1, -2],
    [-1, -2], [-2, -1], [-2, 1], [-1, 2]
  ];

  const WEAPONS = {
    scatter: { name: 'Scattergun', spread: 1, damage: 3, range: 4, pierce: 0 },
    blunderbuss: { name: 'Blunderbuss', spread: 2, damage: 2, range: 3, pierce: 0 },
    rifle: { name: 'Long Rifle', spread: 0, damage: 5, range: 7, pierce: 1 },
    cannon: { name: 'Hand Cannon', spread: 1, damage: 4, range: 3, pierce: 0 }
  };

  const PIECE = {
    pawn:   { hp: 1, speed: 2, dmg: 1, moveRange: 1, points: 50,  label: 'Pawn' },
    knight: { hp: 2, speed: 2, dmg: 2, moveRange: 2, points: 120, label: 'Knight' },
    bishop: { hp: 2, speed: 2, dmg: 2, moveRange: 4, points: 140, label: 'Bishop' },
    rook:   { hp: 3, speed: 3, dmg: 2, moveRange: 4, points: 200, label: 'Rook' },
    queen:  { hp: 4, speed: 2, dmg: 3, moveRange: 3, points: 350, label: 'Queen' },
    king:   { hp: 4, speed: 2, dmg: 2, moveRange: 1, points: 600, label: 'White King' }
  };

  const BLACK_CARDS = [
    { id: 'ammo', name: 'Bandolier', desc: '+1 Max Shells, refill 2', apply: function (s) { s.player.maxShells += 1; s.player.shells = Math.min(s.player.maxShells, s.player.shells + 2); } },
    { id: 'damage', name: 'Buckshot', desc: '+1 Blast Damage', apply: function (s) { s.player.damageBonus += 1; } },
    { id: 'range', name: 'Long Barrel', desc: '+1 Blast Range', apply: function (s) { s.player.rangeBonus += 1; } },
    { id: 'vitality', name: 'Iron Crown', desc: '+1 Max HP & Heal 2', apply: function (s) { s.player.maxHp += 1; s.player.hp = Math.min(s.player.maxHp, s.player.hp + 2); } },
    { id: 'armor', name: 'Plate Mail', desc: '+1 Armor (reduces damage)', apply: function (s) { s.player.armor += 1; } },
    { id: 'spread', name: 'Wide Choke', desc: '+1 Blast Spread', apply: function (s) { s.player.spreadBonus += 1; } },
    { id: 'pierce', name: 'Piercing Slugs', desc: 'Blast pierces +1 extra enemy', apply: function (s) { s.player.pierceBonus += 1; } },
    { id: 'scavenger', name: 'Shell Scavenger', desc: 'Kills grant +1 Shell', apply: function (s) { s.player.killShell += 1; } },
    { id: 'swift', name: 'Quick Hands', desc: 'Reload gives +1 more shell', apply: function (s) { s.player.reloadAmount += 1; } },
    { id: 'vampire', name: 'Black Mass', desc: 'Heal 1 HP every 3rd kill', apply: function (s) { s.player.vampire = true; } },
    { id: 'blunderbuss', name: 'Blunderbuss', desc: 'Equip: 5-lane wide blast', apply: function (s) { s.weapon = 'blunderbuss'; } },
    { id: 'rifle', name: 'Long Rifle', desc: 'Equip: precise piercing rifle', apply: function (s) { s.weapon = 'rifle'; } },
    { id: 'cannon', name: 'Hand Cannon', desc: 'Equip: heavy close-range blast', apply: function (s) { s.weapon = 'cannon'; } },
    { id: 'scattergun', name: 'Scattergun', desc: 'Equip: balanced 3-lane blast', apply: function (s) { s.weapon = 'scatter'; } }
  ];

  const WHITE_CARDS = [
    { id: 'w_pawns', name: 'Conscription', desc: '+2 White Pawns', apply: function (s) { s.white.pawns += 2; } },
    { id: 'w_swarm', name: 'Pawn Storm', desc: '+3 White Pawns', apply: function (s) { s.white.pawns += 3; } },
    { id: 'w_knight', name: 'White Knights', desc: '+1 White Knight', apply: function (s) { s.white.knights += 1; } },
    { id: 'w_bishop', name: 'Holy Inquisition', desc: '+1 White Bishop', apply: function (s) { s.white.bishops += 1; } },
    { id: 'w_rook', name: 'White Towers', desc: '+1 White Rook', apply: function (s) { s.white.rooks += 1; } },
    { id: 'w_queen', name: 'A Second Queen', desc: '+1 White Queen', apply: function (s) { s.white.queens += 1; } },
    { id: 'w_hp', name: 'Blessed Armor', desc: 'All White pieces +1 HP', apply: function (s) { s.white.hpBonus += 1; } },
    { id: 'w_fast', name: 'Blitz Tactics', desc: 'White pieces act faster', apply: function (s) { s.white.speedBonus += 1; } },
    { id: 'w_kinghp', name: 'Royal Guard', desc: 'White King +2 HP', apply: function (s) { s.white.kingHpBonus += 2; } },
    { id: 'w_armor', name: 'White Plating', desc: 'White pieces take -1 damage', apply: function (s) { s.white.armor += 1; } }
  ];

  // DOM
  const canvas = document.getElementById('board');
  const ctx = canvas.getContext('2d');
  const els = {
    level: document.getElementById('hud-level'),
    score: document.getElementById('hud-score'),
    best: document.getElementById('hud-best'),
    combo: document.getElementById('hud-combo'),
    hearts: document.getElementById('hud-hearts'),
    shells: document.getElementById('hud-shells'),
    weapon: document.getElementById('hud-weapon'),
    armor: document.getElementById('hud-armor'),
    souls: document.getElementById('hud-souls'),
    inspect: document.getElementById('inspect'),
    overlay: document.getElementById('overlay'),
    overlayContent: document.getElementById('overlay-content'),
    toast: document.getElementById('toast'),
    soulReadout: document.getElementById('soul-readout'),
    modeMove: document.getElementById('mode-move'),
    modeShoot: document.getElementById('mode-shoot'),
    btnReload: document.getElementById('btn-reload'),
    btnFire: document.getElementById('btn-fire'),
    btnSoul: document.getElementById('btn-soul'),
    btnSound: document.getElementById('btn-sound'),
    btnHelp: document.getElementById('btn-help'),
    btnPause: document.getElementById('btn-pause')
  };

  let state = null;
  let nextId = 1;
  let runToken = 0;
  let toastTimer = null;

  function inBounds(c, r) { return c >= 0 && c < SIZE && r >= 0 && r < SIZE; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rand(n) { return Math.floor(Math.random() * n); }
  function pick(arr) { return arr[rand(arr.length)]; }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = rand(i + 1);
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function chebyshev(c1, r1, c2, r2) { return Math.max(Math.abs(c1 - c2), Math.abs(r1 - r2)); }

  function weapon() { return WEAPONS[state.weapon]; }

  function newState() {
    return {
      phase: 'title',
      level: 1,
      score: 0,
      best: parseInt(global.localStorage.getItem(BEST_KEY) || '0', 10) || 0,
      combo: 1,
      maxCombo: 1,
      kills: 0,
      turns: 0,
      weapon: 'scatter',
      player: {
        col: 3, row: 7, hp: 5, maxHp: 5, shells: 4, maxShells: 4,
        damageBonus: 0, rangeBonus: 0, spreadBonus: 0, pierceBonus: 0,
        armor: 0, killShell: 0, reloadAmount: 0, vampire: false,
        face: 0, souls: [], soulUsed: false
      },
      white: { pawns: 0, knights: 0, bishops: 0, rooks: 0, queens: 0, hpBonus: 0, speedBonus: 0, kingHpBonus: 0, armor: 0 },
      enemies: [],
      blackCards: [],
      whiteCards: [],
      soulMode: null,
      aimMode: 'move',
      hover: null,
      busy: false,
      particles: [],
      floats: [],
      beams: [],
      shake: 0,
      flash: 0,
      offered: null
    };
  }

  function toast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.classList.remove('show'); }, 1800);
  }

  function addFloat(col, row, text, color) {
    state.floats.push({ x: col * CELL + CELL / 2, y: row * CELL + CELL / 2, text: text, color: color || '#fff', life: 0.85, max: 0.85 });
  }

  function burst(col, row, color, count) {
    const cx = col * CELL + CELL / 2;
    const cy = row * CELL + CELL / 2;
    for (let i = 0; i < (count || 14); i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 150;
      state.particles.push({
        x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        size: 2 + Math.random() * 4, color: color, life: 0.35 + Math.random() * 0.35, max: 0.7
      });
    }
  }

  /* ---------- Level generation ---------- */

  function spawnListForLevel(level) {
    const w = state.white;
    const list = [];
    const pawns = 2 + Math.floor(level / 2) + w.pawns;
    const knights = (level >= 1 ? 1 : 0) + Math.floor(level / 3) + w.knights;
    const bishops = Math.floor((level + 1) / 3) + w.bishops;
    const rooks = Math.floor(level / 4) + w.rooks;
    const queens = (level >= 5 ? 1 : 0) + Math.floor(Math.max(0, level - 5) / 6) + w.queens;
    for (let i = 0; i < Math.min(pawns, 12); i++) list.push('pawn');
    for (let i = 0; i < Math.min(knights, 5); i++) list.push('knight');
    for (let i = 0; i < Math.min(bishops, 5); i++) list.push('bishop');
    for (let i = 0; i < Math.min(rooks, 5); i++) list.push('rook');
    for (let i = 0; i < Math.min(queens, 3); i++) list.push('queen');
    list.push('king');
    return list;
  }

  function makeEnemy(type, col, row, level) {
    const base = PIECE[type];
    const levelHp = Math.floor((level - 1) / 4);
    const hp = base.hp + levelHp + state.white.hpBonus + (type === 'king' ? state.white.kingHpBonus : 0);
    const speed = Math.max(1, base.speed - state.white.speedBonus - (level >= 7 && type === 'pawn' ? 1 : 0));
    return {
      id: nextId++,
      type: type, col: col, row: row,
      hp: hp, maxHp: hp,
      dmg: base.dmg + (level >= 9 ? 1 : 0),
      speed: speed,
      timer: clamp(speed - ((col + row) % 2), 1, speed),
      armor: state.white.armor,
      hurt: 0
    };
  }

  function startLevel(level) {
    state.level = level;
    state.enemies = [];
    state.busy = false;
    state.soulMode = null;
    state.player.soulUsed = false;
    state.player.col = 3 + rand(2);
    state.player.row = 7;
    state.player.face = 0;
    state.player.shells = state.player.maxShells;
    const occupied = {};
    occupied[state.player.col + ',' + state.player.row] = true;

    const types = spawnListForLevel(level);
    // King near top center
    const kingCol = 3 + rand(2);
    const kingRow = level === 1 ? 0 : rand(2);
    state.enemies.push(makeEnemy('king', kingCol, kingRow, level));
    occupied[kingCol + ',' + kingRow] = true;

    // Fill remaining pieces on upper rows, with row preference by piece type
    const rowsByType = {
      pawn: [3, 2, 1],
      knight: [2, 1, 3],
      bishop: [2, 1, 3],
      rook: [1, 2, 0],
      queen: [1, 0, 2]
    };
    const nonKing = types.filter(function (t) { return t !== 'king'; });
    for (let i = 0; i < nonKing.length; i++) {
      const t = nonKing[i];
      const rows = shuffle(rowsByType[t] || [1, 2, 3]);
      let placed = false;
      for (let ri = 0; ri < rows.length && !placed; ri++) {
        const cols = shuffle([0, 1, 2, 3, 4, 5, 6, 7]);
        for (let ci = 0; ci < cols.length && !placed; ci++) {
          const c = cols[ci], r = rows[ri];
          if (!occupied[c + ',' + r] && !(c === state.player.col && r === state.player.row)) {
            state.enemies.push(makeEnemy(t, c, r, level));
            occupied[c + ',' + r] = true;
            placed = true;
          }
        }
      }
    }
    state.combo = 1;
    state.phase = 'play';
    hideOverlay();
    updateHud();
    toast('LEVEL ' + level + ' — "Your army awaits, Majesty."');
  }

  /* ---------- Geometry: enemy attacks, moves, threats ---------- */

  function enemyAt(c, r) {
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (e.col === c && e.row === r) return e;
    }
    return null;
  }

  function rayDirsFor(type) {
    if (type === 'rook') return [DIRS[0], DIRS[2], DIRS[4], DIRS[6]];
    if (type === 'bishop') return [DIRS[1], DIRS[3], DIRS[5], DIRS[7]];
    return DIRS;
  }

  function attackSquares(e) {
    const out = [];
    const p = state.player;
    function add(c, r) {
      if (!inBounds(c, r)) return;
      if (c === p.col && r === p.row) { out.push({ col: c, row: r }); return; }
      if (enemyAt(c, r)) return; // pieces block rays
      out.push({ col: c, row: r });
    }
    if (e.type === 'pawn') {
      add(e.col - 1, e.row + 1);
      add(e.col + 1, e.row + 1);
    } else if (e.type === 'knight') {
      KNIGHT_STEPS.forEach(function (s) { add(e.col + s[0], e.row + s[1]); });
    } else if (e.type === 'king') {
      DIRS.forEach(function (d) { add(e.col + d.dx, e.row + d.dy); });
    } else {
      rayDirsFor(e.type).forEach(function (d) {
        for (let step = 1; step < SIZE; step++) {
          const c = e.col + d.dx * step;
          const r = e.row + d.dy * step;
          if (!inBounds(c, r)) break;
          if (enemyAt(c, r) || (c === p.col && r === p.row)) { out.push({ col: c, row: r }); break; }
          out.push({ col: c, row: r });
        }
      });
    }
    return out;
  }

  function moveSquares(e) {
    const out = [];
    const p = state.player;
    function add(c, r) {
      if (!inBounds(c, r)) return;
      if (enemyAt(c, r) || (c === p.col && r === p.row)) return;
      out.push({ col: c, row: r });
    }
    if (e.type === 'pawn') {
      if (!enemyAt(e.col, e.row + 1) && !(e.col === p.col && e.row + 1 === p.row)) add(e.col, e.row + 1);
      else {
        // sidestep toward the player's column when blocked
        if (p.col < e.col) add(e.col - 1, e.row + 1);
        if (p.col > e.col) add(e.col + 1, e.row + 1);
      }
    } else if (e.type === 'knight') {
      KNIGHT_STEPS.forEach(function (s) { add(e.col + s[0], e.row + s[1]); });
    } else if (e.type === 'king') {
      DIRS.forEach(function (d) { add(e.col + d.dx, e.row + d.dy); });
    } else {
      const range = PIECE[e.type].moveRange;
      rayDirsFor(e.type).forEach(function (d) {
        for (let step = 1; step <= range; step++) {
          const c = e.col + d.dx * step;
          const r = e.row + d.dy * step;
          if (!inBounds(c, r)) break;
          if (enemyAt(c, r) || (c === p.col && r === p.row)) break;
          out.push({ col: c, row: r });
        }
      });
    }
    return out;
  }

  function threatMap() {
    const map = {};
    function mark(c, r, level) {
      const k = c + ',' + r;
      if (!map[k] || map[k] < level) map[k] = level;
    }
    state.enemies.forEach(function (e) {
      const lvl = e.timer <= 1 ? 2 : (e.timer === 2 ? 1 : 0);
      if (!lvl) return;
      attackSquares(e).forEach(function (sq) { mark(sq.col, sq.row, lvl); });
    });
    return map;
  }

  /* ---------- Player blast calculation ---------- */

  function blastTiles(dirIndex) {
    const w = weapon();
    const p = state.player;
    const d = DIRS[dirIndex];
    const perp = { dx: -d.dy, dy: d.dx };
    const spread = w.spread + p.spreadBonus;
    const range = w.range + p.rangeBonus;
    const pierce = w.pierce + p.pierceBonus;
    const baseDamage = w.damage + p.damageBonus;
    const hits = [];
    const seen = {};

    for (let lane = -spread; lane <= spread; lane++) {
      let pierced = 0;
      for (let step = 1; step <= range; step++) {
        const c = p.col + d.dx * step + perp.dx * lane;
        const r = p.row + d.dy * step + perp.dy * lane;
        if (!inBounds(c, r)) break;
        const enemy = enemyAt(c, r);
        if (enemy) {
          const dmg = Math.max(1, baseDamage - Math.floor((step - 1) / 2));
          const key = enemy.id + ':' + dmg;
          if (!seen[key]) {
            seen[key] = true;
            hits.push({ col: c, row: r, dmg: dmg, enemy: enemy });
          }
          if (pierced >= pierce) break;
          pierced++;
        } else {
          const key = c + ',' + r;
          if (!seen[key]) { seen[key] = true; hits.push({ col: c, row: r, dmg: 0, enemy: null }); }
        }
      }
    }
    return hits;
  }

  function soulTargets() {
    const type = state.soulMode;
    if (!type) return [];
    const p = state.player;
    const out = [];
    function add(c, r) {
      if (!inBounds(c, r)) return;
      if (enemyAt(c, r)) return;
      out.push({ col: c, row: r });
    }
    if (type === 'pawn') {
      add(p.col, p.row - 1);
      add(p.col - 1, p.row - 1);
      add(p.col + 1, p.row - 1);
    } else if (type === 'knight') {
      KNIGHT_STEPS.forEach(function (s) { add(p.col + s[0], p.row + s[1]); });
    } else if (type === 'king') {
      DIRS.forEach(function (d) { add(p.col + d.dx, p.row + d.dy); });
    } else {
      const dirs = rayDirsFor(type);
      dirs.forEach(function (d) {
        for (let step = 1; step <= 3; step++) {
          const c = p.col + d.dx * step;
          const r = p.row + d.dy * step;
          if (!inBounds(c, r) || enemyAt(c, r)) break;
          out.push({ col: c, row: r });
        }
      });
    }
    return out;
  }

  /* ---------- Actions ---------- */

  function damagePlayer(amount, source) {
    const p = state.player;
    const reduced = Math.max(1, amount - p.armor);
    p.hp = Math.max(0, p.hp - reduced);
    state.combo = 1;
    state.shake = 12;
    state.flash = 0.25;
    Sfx.hurt();
    addFloat(p.col, p.row, '-' + reduced, '#ff5363');
    burst(p.col, p.row, '#ff5363', 18);
    if (source) {
      state.beams.push({ x1: source.col * CELL + CELL / 2, y1: source.row * CELL + CELL / 2, x2: p.col * CELL + CELL / 2, y2: p.row * CELL + CELL / 2, color: '#ff4655', life: 0.25, max: 0.25 });
    }
    if (p.hp <= 0) {
      endRun();
    }
  }

  function killEnemy(e) {
    const idx = state.enemies.indexOf(e);
    if (idx >= 0) state.enemies.splice(idx, 1);
    state.kills++;
    saveBest();
    state.combo = Math.min(5, state.combo + 1);
    state.maxCombo = Math.max(state.maxCombo, state.combo);
    const mult = 1 + (state.level - 1) * 0.15;
    const gained = Math.round(PIECE[e.type].points * state.combo * mult);
    state.score += gained;
    addFloat(e.col, e.row, '+' + gained, '#ffd24a');
    burst(e.col, e.row, '#f4ecdc', 18);
    burst(e.col, e.row, '#ff4655', 8);
    Sfx.kill();
    if (state.player.shells < state.player.maxShells && state.player.killShell > 0) {
      state.player.shells = Math.min(state.player.maxShells, state.player.shells + state.player.killShell);
    }
    if (state.player.vampire && state.kills % 3 === 0) {
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 1);
      addFloat(state.player.col, state.player.row, '+1 HP', '#7ef0a0');
    }
    if (e.type !== 'king' && state.player.souls.length < 4) {
      state.player.souls.push(e.type);
    }
    if (e.type === 'king') {
      clearLevel();
    }
  }

  function damageEnemy(e, amount) {
    const dmg = Math.max(1, amount - e.armor);
    e.hp -= dmg;
    e.hurt = 0.2;
    addFloat(e.col, e.row, '-' + dmg, '#ffd24a');
    burst(e.col, e.row, '#ffb84d', 6);
    if (e.hp <= 0) killEnemy(e);
    else Sfx.hit();
  }

  function saveBest() {
    if (state.score > state.best) {
      state.best = state.score;
      try { global.localStorage.setItem(BEST_KEY, String(state.best)); } catch (err) { /* ignore */ }
    }
  }

  function clearLevel() {
    const bonus = 200 * state.level + state.player.hp * 50 + state.player.shells * 20;
    state.score += bonus;
    saveBest();
    Sfx.level();
    state.busy = false;
    state.phase = 'upgrade';
    state.offered = makeOffers();
    state.soulMode = null;
    updateHud();
    showUpgradeOverlay(bonus);
  }

  function endRun() {
    state.busy = false;
    state.phase = 'gameover';
    saveBest();
    Sfx.over();
    updateHud();
    showGameOverOverlay();
  }

  function finishTurn() {
    if (state.phase !== 'play') return;
    state.turns++;
    updateHud();
    if (state.phase !== 'play') return;
    queueEnemyPhase();
  }

  function movePlayer(dirIndex, viaSoul) {
    const p = state.player;
    const d = DIRS[dirIndex];
    p.face = dirIndex;
    if (viaSoul) {
      const valid = soulTargets();
      const target = valid.find(function (t) { return t.col === p.col + d.dx && t.row === p.row + d.dy; });
      if (!target) { toast('Not a legal ' + (state.soulMode || 'soul') + ' step'); return; }
      p.col = target.col;
      p.row = target.row;
      p.shells = Math.min(p.maxShells, p.shells + 1);
      p.souls.pop();
      p.soulUsed = true;
      state.soulMode = null;
      Sfx.step();
      burst(p.col, p.row, '#b878ff', 12);
      toast('Soul Step!');
      finishTurn();
      return;
    }
    const nc = p.col + d.dx;
    const nr = p.row + d.dy;
    if (!inBounds(nc, nr) || enemyAt(nc, nr)) {
      Sfx.empty();
      toast('Blocked — pick another square');
      return;
    }
    p.col = nc;
    p.row = nr;
    if (p.shells < p.maxShells) {
      p.shells++;
      addFloat(p.col, p.row, '+1', '#9ee7ff');
    }
    Sfx.move();
    finishTurn();
  }

  function fire(dirIndex) {
    const p = state.player;
    if (p.shells <= 0) {
      Sfx.empty();
      toast('Out of shells! Move or press R to reload');
      return;
    }
    p.face = dirIndex;
    p.shells--;
    Sfx.blast();
    state.shake = 7;
    state.flash = 0.18;
    const d = DIRS[dirIndex];
    const cx = p.col * CELL + CELL / 2;
    const cy = p.row * CELL + CELL / 2;
    state.beams.push({
      x1: cx, y1: cy,
      x2: cx + d.dx * CELL * (weapon().range + p.rangeBonus),
      y2: cy + d.dy * CELL * (weapon().range + p.rangeBonus),
      color: '#ffd24a', life: 0.16, max: 0.16
    });
    const tiles = blastTiles(dirIndex);
    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i];
      if (t.enemy) {
        damageEnemy(t.enemy, t.dmg);
        if (state.phase !== 'play') break;
      }
      if (Math.random() < 0.45) burst(t.col, t.row, '#ffd24a', 2);
    }
    if (state.phase === 'play') finishTurn();
  }

  function reload() {
    const p = state.player;
    if (p.shells >= p.maxShells) {
      toast('Shells already full');
      return;
    }
    const gain = 2 + p.reloadAmount;
    p.shells = Math.min(p.maxShells, p.shells + gain);
    Sfx.reload();
    addFloat(p.col, p.row, '+' + gain + ' SHELLS', '#9ee7ff');
    finishTurn();
  }

  function toggleSoul() {
    const p = state.player;
    if (state.soulMode) { state.soulMode = null; Sfx.ui(); updateHud(); return; }
    if (p.soulUsed) { toast('Soul Step already used this level'); return; }
    if (!p.souls.length) { toast('Capture a piece to claim its soul'); return; }
    state.soulMode = p.souls[p.souls.length - 1];
    Sfx.step();
    toast('Soul Step: move as a ' + PIECE[state.soulMode].label + ' — pick a direction');
    updateHud();
  }

  function handleDirection(dirIndex) {
    if (state.phase !== 'play' || state.busy) return;
    if (state.soulMode) { movePlayer(dirIndex, true); return; }
    if (state.aimMode === 'shoot') fire(dirIndex);
    else movePlayer(dirIndex, false);
  }

  /* ---------- Enemy phase ---------- */

  function enemyAct(e) {
    const p = state.player;
    const atk = attackSquares(e);
    if (atk.some(function (sq) { return sq.col === p.col && sq.row === p.row; })) {
      damagePlayer(e.dmg, e);
      return;
    }
    const moves = moveSquares(e);
    if (!moves.length) return;
    let best = null;
    let bestScore = Infinity;
    moves.forEach(function (m) {
      const dist = Math.abs(m.col - p.col) + Math.abs(m.row - p.row);
      const aligned = (m.col === p.col || m.row === p.row || Math.abs(m.col - p.col) === Math.abs(m.row - p.row)) ? -0.6 : 0;
      const score = dist + aligned + Math.random() * 0.35;
      if (score < bestScore) { bestScore = score; best = m; }
    });
    if (best) {
      state.beams.push({ x1: e.col * CELL + CELL / 2, y1: e.row * CELL + CELL / 2, x2: best.col * CELL + CELL / 2, y2: best.row * CELL + CELL / 2, color: '#ffffff', life: 0.18, max: 0.18 });
      e.col = best.col;
      e.row = best.row;
    }
  }

  function queueEnemyPhase() {
    const token = runToken;
    const queue = state.enemies.slice();
    state.busy = true;
    let i = 0;
    function next() {
      if (token !== runToken) return;
      if (state.phase !== 'play') { state.busy = false; return; }
      if (i >= queue.length) {
        state.busy = false;
        updateHud();
        return;
      }
      const e = queue[i++];
      if (state.enemies.indexOf(e) >= 0) {
        e.timer -= 1;
        if (e.timer <= 0) {
          e.timer = e.speed;
          enemyAct(e);
          updateHud();
        }
      }
      if (state.phase === 'play') setTimeout(next, 75);
      else state.busy = false;
    }
    setTimeout(next, 120);
  }

  /* ---------- Upgrade cards ---------- */

  function makeOffers() {
    const blacks = shuffle(BLACK_CARDS).slice(0, 3);
    const whites = shuffle(WHITE_CARDS).slice(0, 3);
    return blacks.map(function (b, i) { return { black: b, white: whites[i] }; });
  }

  function chooseOffer(index) {
    if (state.phase !== 'upgrade' || !state.offered || !state.offered[index]) return;
    const offer = state.offered[index];
    offer.black.apply(state);
    offer.white.apply(state);
    state.blackCards.push(offer.black.name);
    state.whiteCards.push(offer.white.name);
    Sfx.card();
    toast(offer.black.name + ' / ' + offer.white.name);
    startLevel(state.level + 1);
  }

  /* ---------- Overlays ---------- */

  function hideOverlay() { els.overlay.hidden = true; }

  function showOverlay(html) {
    els.overlayContent.innerHTML = html;
    els.overlay.hidden = false;
  }

  function showTitleOverlay() {
    showOverlay(
      '<div class="ov-kicker">A SHOTGUN KING-LIKE ROGUELITE</div>' +
      '<h1 class="ov-title">BLACK KING<span>LAST CHECKMATE</span></h1>' +
      '<p class="ov-text">Your army has defected to White. You have one crown, one shotgun, and an entire chessboard of enemies.</p>' +
      '<div class="ov-rules">' +
      '<div><b>MOVE</b> one square to dodge &amp; reload +1 shell</div>' +
      '<div><b>FIRE</b> a spread blast that hits multiple pieces</div>' +
      '<div>Kill the <b>WHITE KING</b> to clear the level</div>' +
      '<div>Each level: pick a <b>Black buff + White buff</b> card pair</div>' +
      '</div>' +
      '<div class="ov-controls">WASD / Arrows + Q E Z C diagonals &nbsp;·&nbsp; Tab mode &nbsp;·&nbsp; Space fire &nbsp;·&nbsp; R reload &nbsp;·&nbsp; S soul step<br>On touch: use the D-pad, MOVE / FIRE buttons, or tap the board</div>' +
      '<button class="ov-btn primary" id="ov-start">BEGIN THE CHECKMATE</button>' +
      '<div class="ov-best">BEST SCORE: ' + state.best + '</div>'
    );
    document.getElementById('ov-start').addEventListener('click', startRun);
  }

  function showUpgradeOverlay(bonus) {
    const cards = state.offered.map(function (o, i) {
      return '<button class="upgrade-card" data-index="' + i + '">' +
        '<div class="uc-num">' + (i + 1) + '</div>' +
        '<div class="uc-black"><div class="uc-side">BLACK CARD · YOU</div><div class="uc-name">' + o.black.name + '</div><div class="uc-desc">' + o.black.desc + '</div></div>' +
        '<div class="uc-vs">FOR</div>' +
        '<div class="uc-white"><div class="uc-side">WHITE CARD · ENEMY</div><div class="uc-name">' + o.white.name + '</div><div class="uc-desc">' + o.white.desc + '</div></div>' +
        '</button>';
    }).join('');
    showOverlay(
      '<div class="ov-kicker">LEVEL ' + state.level + ' CLEARED · +' + bonus + ' BONUS</div>' +
      '<h2 class="ov-title small">CHOOSE YOUR FATE</h2>' +
      '<p class="ov-text">Every gift to the Black King comes with a price for the White army. Press 1, 2 or 3.</p>' +
      '<div class="upgrade-list">' + cards + '</div>' +
      '<div class="ov-best">SCORE ' + state.score + ' &nbsp;·&nbsp; BEST ' + state.best + '</div>'
    );
    Array.prototype.forEach.call(document.querySelectorAll('.upgrade-card'), function (btn) {
      btn.addEventListener('click', function () { chooseOffer(parseInt(btn.getAttribute('data-index'), 10)); });
    });
  }

  function showPauseOverlay() {
    showOverlay(
      '<div class="ov-kicker">THE BOARD WAITS</div>' +
      '<h2 class="ov-title small">PAUSED</h2>' +
      '<p class="ov-text">Level ' + state.level + ' · Score ' + state.score + ' · Kills ' + state.kills + '</p>' +
      '<div class="ov-btn-row"><button class="ov-btn primary" id="ov-resume">RESUME</button><button class="ov-btn" id="ov-restart">NEW RUN</button></div>'
    );
    document.getElementById('ov-resume').addEventListener('click', togglePause);
    document.getElementById('ov-restart').addEventListener('click', startRun);
  }

  function showHelpOverlay() {
    showOverlay(
      '<div class="ov-kicker">FIELD MANUAL</div>' +
      '<h2 class="ov-title small">HOW TO SURVIVE</h2>' +
      '<div class="ov-rules left">' +
      '<div><b>One action per turn:</b> move, fire, reload, or soul step.</div>' +
      '<div><b>Move</b> 1 square in any of 8 directions and reload +1 shell.</div>' +
      '<div><b>Fire</b> spends 1 shell and blasts 3+ lanes in a direction. Damage drops with distance.</div>' +
      '<div><b>Reload (R)</b> spends a turn to gain 2+ shells when out of ammo.</div>' +
      '<div><b>Red tiles</b> are squares where an enemy will strike next turn. <b>Orange</b> is 2 turns away.</div>' +
      '<div><b>Numbers</b> on enemies show turns until they act. Inspect them to see HP and damage.</div>' +
      '<div><b>Soul Step (S):</b> after capturing a piece, move once using that piece\'s chess movement.</div>' +
      '<div><b>Score:</b> kill points × combo (up to x5) × level, plus level clear bonuses. Taking damage resets combo.</div>' +
      '<div><b>Keys:</b> WASD/Arrows (cardinals), Q E Z C (diagonals), Tab (mode), Space/Enter (fire), R, S, 1-3, H, Esc, M.</div>' +
      '</div>' +
      '<button class="ov-btn primary" id="ov-close">BACK</button>'
    );
    document.getElementById('ov-close').addEventListener('click', toggleHelp);
  }

  function showGameOverOverlay() {
    showOverlay(
      '<div class="ov-kicker">CHECKMATE · YOUR CROWN HAS FALLEN</div>' +
      '<h2 class="ov-title small">THE WHITE KING WINS</h2>' +
      '<div class="ov-scoregrid">' +
      '<div><span>FINAL SCORE</span><b>' + state.score + '</b></div>' +
      '<div><span>LEVEL REACHED</span><b>' + state.level + '</b></div>' +
      '<div><span>PIECES SLAIN</span><b>' + state.kills + '</b></div>' +
      '<div><span>BEST COMBO</span><b>x' + state.maxCombo + '</b></div>' +
      '<div><span>BEST SCORE</span><b>' + state.best + '</b></div>' +
      '<div><span>TURNS</span><b>' + state.turns + '</b></div>' +
      '</div>' +
      '<div class="ov-loadout">Black: ' + (state.blackCards.join(', ') || 'None') + '<br>White: ' + (state.whiteCards.join(', ') || 'None') + '</div>' +
      '<button class="ov-btn primary" id="ov-again">TRY AGAIN</button>'
    );
    document.getElementById('ov-again').addEventListener('click', startRun);
  }

  /* ---------- Rendering ---------- */

  function render() {
    ctx.clearRect(0, 0, BOARD_PX, BOARD_PX);
    const shakeX = state.shake ? (Math.random() - 0.5) * state.shake : 0;
    const shakeY = state.shake ? (Math.random() - 0.5) * state.shake : 0;
    ctx.save();
    ctx.translate(shakeX, shakeY);

    const threats = threatMap();
    const aimTiles = {};
    const aimDmg = {};
    if (state.phase === 'play' && !state.busy && state.player.shells > 0) {
      const showPreview = state.aimMode === 'shoot' || (state.hover && state.hover.col !== state.player.col);
      if (showPreview) {
        const dir = state.aimMode === 'shoot' && state.hover
          ? dirToward(state.player.col, state.player.row, state.hover.col, state.hover.row)
          : state.player.face;
        blastTiles(dir).forEach(function (t) {
          aimTiles[t.col + ',' + t.row] = true;
          if (t.dmg) aimDmg[t.col + ',' + t.row] = t.dmg;
        });
      }
    }
    const soulTiles = {};
    if (state.soulMode && state.phase === 'play') {
      soulTargets().forEach(function (t) { soulTiles[t.col + ',' + t.row] = true; });
    }

    // Squares
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const x = c * CELL, y = r * CELL;
        const light = (c + r) % 2 === 0;
        ctx.fillStyle = light ? '#d7cab2' : '#4a3d52';
        ctx.fillRect(x, y, CELL, CELL);
        // Subtle pixel texture
        ctx.fillStyle = light ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(x + 4, y + 4, 8, 8);
        ctx.fillRect(x + CELL - 12, y + CELL - 12, 8, 8);

        const key = c + ',' + r;
        const threat = threats[key] || 0;
        if (threat === 2) {
          ctx.fillStyle = 'rgba(232, 54, 68, 0.42)';
          ctx.fillRect(x, y, CELL, CELL);
          ctx.strokeStyle = 'rgba(255, 80, 90, 0.75)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 2, y + 2, CELL - 4, CELL - 4);
        } else if (threat === 1) {
          ctx.fillStyle = 'rgba(240, 150, 54, 0.28)';
          ctx.fillRect(x, y, CELL, CELL);
        }
        if (aimTiles[key]) {
          ctx.fillStyle = 'rgba(255, 220, 80, 0.34)';
          ctx.fillRect(x + 3, y + 3, CELL - 6, CELL - 6);
          ctx.strokeStyle = 'rgba(255, 232, 120, 0.85)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 3, y + 3, CELL - 6, CELL - 6);
          if (aimDmg[key]) {
            ctx.fillStyle = '#fff3b0';
            ctx.font = 'bold 13px monospace';
            ctx.textAlign = 'right';
            ctx.fillText('-' + aimDmg[key], x + CELL - 7, y + 17);
          }
        }
        if (soulTiles[key]) {
          ctx.fillStyle = 'rgba(184, 120, 255, 0.38)';
          ctx.fillRect(x + 3, y + 3, CELL - 6, CELL - 6);
        }
        if (state.hover && state.hover.col === c && state.hover.row === r) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, CELL - 2, CELL - 2);
        }
      }
    }

    // Coordinates
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (let i = 0; i < SIZE; i++) {
      ctx.fillStyle = (i % 2 === 0) ? 'rgba(30,20,35,0.55)' : 'rgba(255,255,255,0.65)';
      ctx.fillText('abcdefgh'[i], i * CELL + 5, BOARD_PX - 14);
      ctx.fillText(String(8 - i), 5, i * CELL + 4);
    }

    // Beams
    state.beams.forEach(function (b) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.life / b.max);
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.color === '#ffd24a' ? 6 : 3;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.restore();
    });

    // Enemies
    state.enemies.forEach(function (e) {
      const x = e.col * CELL, y = e.row * CELL;
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(x + 14, y + CELL - 12, 52, 7);
      const pal = e.hurt > 0 ? 'hurt' : 'white';
      Sprites.draw(ctx, e.type, pal, x + 8, y + 6, CELL - 16);

      // HP pips
      const pips = Math.min(e.maxHp, 8);
      for (let i = 0; i < pips; i++) {
        ctx.fillStyle = i < e.hp ? '#ff5964' : '#2a2230';
        ctx.fillRect(x + 10 + i * 7, y + CELL - 11, 5, 4);
      }
      if (e.maxHp > 8) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(e.hp + '/' + e.maxHp, x + 10, y + CELL - 22);
      }
      // Timer badge
      ctx.fillStyle = e.timer <= 1 ? '#e83846' : (e.timer === 2 ? '#e59338' : '#2c2534');
      ctx.fillRect(x + CELL - 22, y + 3, 18, 18);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(e.timer), x + CELL - 13, y + 12);
      if (e.type === 'king') {
        ctx.fillStyle = '#ffd24a';
        ctx.font = 'bold 9px monospace';
        ctx.fillText('KING', x + CELL / 2, y + 2);
      }
    });

    // Player king
    const p = state.player;
    const px = p.col * CELL, py = p.row * CELL;
    const cx = px + CELL / 2, cy = py + CELL / 2;
    const onDanger = threats[p.col + ',' + p.row] === 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 30 + Math.sin(Date.now() / 240) * 2, 0, Math.PI * 2);
    ctx.fillStyle = onDanger ? 'rgba(255, 50, 65, 0.28)' : 'rgba(255, 70, 85, 0.14)';
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(px + 14, py + CELL - 12, 52, 7);
    Sprites.draw(ctx, 'king', 'black', px + 7, py + 4, CELL - 14);

    // Shotgun barrel in facing direction
    const d = DIRS[p.face];
    const bx = cx + d.dx * 22 - d.dy * 4;
    const by = cy + d.dy * 22 + d.dx * 4;
    ctx.save();
    ctx.strokeStyle = '#151018';
    ctx.lineWidth = 9;
    ctx.lineCap = 'square';
    ctx.beginPath();
    ctx.moveTo(cx + d.dx * 6, cy + d.dy * 6);
    ctx.lineTo(bx + d.dx * 14, by + d.dy * 14);
    ctx.stroke();
    ctx.strokeStyle = '#b5844a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx + d.dx * 12, cy + d.dy * 12);
    ctx.lineTo(bx + d.dx * 12, by + d.dy * 12);
    ctx.stroke();
    ctx.restore();

    // Particles
    state.particles.forEach(function (pt) {
      ctx.globalAlpha = clamp(pt.life / pt.max, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
    });
    ctx.globalAlpha = 1;

    // Floating numbers
    state.floats.forEach(function (f) {
      ctx.globalAlpha = clamp(f.life / f.max, 0, 1);
      ctx.fillStyle = '#151018';
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    });
    ctx.globalAlpha = 1;

    if (state.flash > 0) {
      ctx.fillStyle = 'rgba(255, 200, 90, ' + (state.flash * 0.5) + ')';
      ctx.fillRect(0, 0, BOARD_PX, BOARD_PX);
    }
    ctx.restore();
  }

  function dirToward(c1, r1, c2, r2) {
    const dx = c2 - c1, dy = r2 - r1;
    if (dx === 0 && dy === 0) return state.player.face;
    const adx = Math.abs(dx), ady = Math.abs(dy);
    let sx = Math.sign(dx), sy = Math.sign(dy);
    // Snap to one of 8 directions
    if (adx > ady * 2) sy = 0;
    else if (ady > adx * 2) sx = 0;
    for (let i = 0; i < DIRS.length; i++) {
      if (DIRS[i].dx === sx && DIRS[i].dy === sy) return i;
    }
    return state.player.face;
  }

  /* ---------- HUD ---------- */

  function updateHud() {
    const p = state.player;
    els.level.textContent = state.level;
    els.score.textContent = state.score;
    els.best.textContent = Math.max(state.best, state.score);
    els.combo.textContent = 'x' + state.combo;
    els.hearts.innerHTML = '';
    for (let i = 0; i < p.maxHp; i++) {
      const s = document.createElement('span');
      s.className = 'heart' + (i < p.hp ? '' : ' empty');
      s.textContent = '♥';
      els.hearts.appendChild(s);
    }
    els.shells.innerHTML = '';
    for (let i = 0; i < p.maxShells; i++) {
      const s = document.createElement('span');
      s.className = 'shell' + (i < p.shells ? '' : ' empty');
      els.shells.appendChild(s);
    }
    els.weapon.textContent = weapon().name + (p.damageBonus ? ' +' + p.damageBonus : '');
    els.armor.textContent = p.armor ? '+' + p.armor : '0';
    els.souls.textContent = state.soulMode
      ? 'ACTIVE: ' + PIECE[state.soulMode].label
      : (p.souls.length ? PIECE[p.souls[p.souls.length - 1]].label + (p.soulUsed ? ' (used)' : ' (S)') : 'None');
    els.soulReadout.textContent = state.soulMode
      ? 'SOUL: ' + PIECE[state.soulMode].label.toUpperCase()
      : 'SOULS: ' + p.souls.length;
    els.btnSoul.classList.toggle('ready', !!state.soulMode);
    els.modeMove.classList.toggle('active', state.aimMode === 'move');
    els.modeShoot.classList.toggle('active', state.aimMode === 'shoot');
    els.btnFire.disabled = p.shells <= 0;
    els.btnReload.disabled = p.shells >= p.maxShells;

    const threat = threatMap();
    const danger = threat[p.col + ',' + p.row] === 2;
    const king = state.enemies.find(function (e) { return e.type === 'king'; });
    let html = '';
    if (danger) html += '<div class="inspect-warn">⚠ YOU ARE IN THE LINE OF FIRE</div>';
    const hoverCell = state.hover;
    const target = hoverCell ? enemyAt(hoverCell.col, hoverCell.row) : null;
    if (target) {
      html += '<div class="inspect-head"><b>' + PIECE[target.type].label + '</b><span>' +
        '♥ ' + target.hp + '/' + target.maxHp + '</span></div>' +
        '<div class="inspect-line">Damage: <b>' + target.dmg + '</b>' + (target.armor ? ' &nbsp; Armor: ' + target.armor : '') + '</div>' +
        '<div class="inspect-line">Acts in: <b>' + target.timer + '</b> turn' + (target.timer === 1 ? '' : 's') + ' (every ' + target.speed + ')</div>' +
        '<div class="inspect-line">Points: <b>' + Math.round(PIECE[target.type].points * state.combo * (1 + (state.level - 1) * 0.15)) + '</b></div>';
    } else if (king) {
      html += '<div class="inspect-line">White King: <b>' + king.hp + ' HP</b> · acts in ' + king.timer + '</div>';
    } else {
      html += '<div class="inspect-empty">Hover or tap an enemy piece to see its health, damage and move timer.</div>';
    }
    html += '<div class="inspect-line small">' + state.enemies.length + ' enemy pieces · ' + state.blackCards.length + ' upgrades</div>';
    els.inspect.innerHTML = html;
  }

  /* ---------- Loop & lifecycle ---------- */

  function tick() {
    if (state) {
      state.particles = state.particles.filter(function (pt) {
        pt.x += pt.vx * 0.016;
        pt.y += pt.vy * 0.016;
        pt.vy += 180 * 0.016;
        pt.life -= 0.016;
        return pt.life > 0;
      });
      state.floats = state.floats.filter(function (f) {
        f.y -= 28 * 0.016;
        f.life -= 0.016;
        return f.life > 0;
      });
      state.beams = state.beams.filter(function (b) { b.life -= 0.016; return b.life > 0; });
      if (state.shake > 0) state.shake = Math.max(0, state.shake - 0.6);
      if (state.flash > 0) state.flash = Math.max(0, state.flash - 0.012);
      state.enemies.forEach(function (e) { if (e.hurt > 0) e.hurt = Math.max(0, e.hurt - 0.016); });
      render();
    }
    global.requestAnimationFrame(tick);
  }

  function startRun() {
    runToken++;
    const best = state ? Math.max(state.best, state.score) : 0;
    state = newState();
    state.best = best;
    startLevel(1);
  }

  function togglePause() {
    if (state.phase === 'play') { state.phase = 'pause'; showPauseOverlay(); }
    else if (state.phase === 'pause') { state.phase = 'play'; hideOverlay(); }
  }

  function toggleHelp() {
    if (state.phase === 'help') { state.phase = 'play'; hideOverlay(); }
    else if (state.phase === 'play') { state.phase = 'help'; showHelpOverlay(); }
  }

  /* ---------- Input ---------- */

  function boardCellFromEvent(ev) {
    const rect = canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * (BOARD_PX / rect.width);
    const y = (ev.clientY - rect.top) * (BOARD_PX / rect.height);
    const c = Math.floor(x / CELL);
    const r = Math.floor(y / CELL);
    return inBounds(c, r) ? { col: c, row: r } : null;
  }

  canvas.addEventListener('pointermove', function (ev) {
    if (!state) return;
    state.hover = boardCellFromEvent(ev);
    updateHud();
  });
  canvas.addEventListener('pointerleave', function () {
    if (!state) return;
    state.hover = null;
    updateHud();
  });
  canvas.addEventListener('pointerdown', function (ev) {
    if (!state || state.phase !== 'play' || state.busy) return;
    ev.preventDefault();
    const cell = boardCellFromEvent(ev);
    if (!cell) return;
    state.hover = cell;
    const p = state.player;
    if (state.soulMode) {
      const dirIndex = DIRS.findIndex(function (d) { return p.col + d.dx === cell.col && p.row + d.dy === cell.row; });
      if (dirIndex >= 0) movePlayer(dirIndex, true);
      else toast('Choose a highlighted square for Soul Step');
      updateHud();
      return;
    }
    if (state.aimMode === 'shoot') {
      fire(dirToward(p.col, p.row, cell.col, cell.row));
    } else if (chebyshev(p.col, p.row, cell.col, cell.row) === 1) {
      const dirIndex = DIRS.findIndex(function (d) { return p.col + d.dx === cell.col && p.row + d.dy === cell.row; });
      if (dirIndex >= 0) movePlayer(dirIndex, false);
    } else {
      p.face = dirToward(p.col, p.row, cell.col, cell.row);
      Sfx.ui();
      updateHud();
    }
  });

  document.getElementById('dpad').addEventListener('click', function (ev) {
    const btn = ev.target.closest('button[data-dir]');
    if (!btn || !state || state.phase !== 'play') return;
    const dir = btn.getAttribute('data-dir');
    if (dir === 'soul') { toggleSoul(); return; }
    handleDirection(KEY_TO_DIR[dir]);
  });

  els.modeMove.addEventListener('click', function () { if (state) { state.aimMode = 'move'; state.soulMode = null; Sfx.ui(); updateHud(); } });
  els.modeShoot.addEventListener('click', function () { if (state) { state.aimMode = 'shoot'; state.soulMode = null; Sfx.ui(); updateHud(); } });
  els.btnReload.addEventListener('click', function () { if (state && state.phase === 'play' && !state.busy) reload(); });
  els.btnFire.addEventListener('click', function () { if (state && state.phase === 'play' && !state.busy) fire(state.player.face); });
  els.btnSound.addEventListener('click', function () {
    const muted = Sfx.toggle();
    els.btnSound.textContent = muted ? '✕' : '♪';
    els.btnSound.classList.toggle('off', muted);
  });
  els.btnHelp.addEventListener('click', function () { if (state && (state.phase === 'play' || state.phase === 'help')) toggleHelp(); });
  els.btnPause.addEventListener('click', function () { if (state && (state.phase === 'play' || state.phase === 'pause')) togglePause(); });

  document.addEventListener('keydown', function (ev) {
    if (!state) return;
    const k = ev.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].indexOf(k) >= 0) ev.preventDefault();

    if (state.phase === 'title') {
      if (k === 'enter' || k === ' ') startRun();
      return;
    }
    if (state.phase === 'upgrade') {
      if (k === '1' || k === '2' || k === '3') chooseOffer(parseInt(k, 10) - 1);
      return;
    }
    if (state.phase === 'gameover') {
      if (k === 'enter' || k === ' ') startRun();
      return;
    }
    if (k === 'escape') { togglePause(); return; }
    if (k === 'h') { toggleHelp(); return; }
    if (k === 'm') { els.btnSound.click(); return; }
    if (state.phase !== 'play' || state.busy) return;

    if (k === 'tab') {
      state.aimMode = state.aimMode === 'move' ? 'shoot' : 'move';
      state.soulMode = null;
      Sfx.ui();
      updateHud();
      return;
    }
    if (k === 'r') { reload(); return; }
    if (k === 's') { toggleSoul(); return; }
    if (k === ' ' || k === 'enter') { fire(state.player.face); return; }
    const arrowMap = { arrowup: 'w', arrowright: 'd', arrowdown: 'x', arrowleft: 'a' };
    const dirKey = arrowMap[k] || k;
    if (KEY_TO_DIR[dirKey] !== undefined) handleDirection(KEY_TO_DIR[dirKey]);
  });

  /* ---------- Init ---------- */

  function setupCanvas() {
    const dpr = Math.min(global.devicePixelRatio || 1, 2);
    canvas.width = BOARD_PX * dpr;
    canvas.height = BOARD_PX * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  state = newState();
  setupCanvas();
  global.addEventListener('resize', setupCanvas);
  showTitleOverlay();
  updateHud();
  global.requestAnimationFrame(tick);

  // Expose a small hook for debugging / tests
  global.BlackKing = {
    getState: function () { return state; },
    startRun: startRun,
    fire: fire,
    movePlayer: movePlayer
  };
})(window);
