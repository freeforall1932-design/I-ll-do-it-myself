// Black King: Sequel — real-time demo engine (v0.1)
(function () {
  'use strict';

  const TILE = 40, COLS = 12, ROWS = 14;
  const W = COLS * TILE, H = ROWS * TILE;
  const canvas = document.getElementById('board');
  const ctx = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;
  const $ = (id) => document.getElementById(id);
  const ov = $('overlay');

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const cheb = (ax, az, bx, bz) => Math.max(Math.abs(ax - bx), Math.abs(az - bz));
  const SAVE = { classic: 'bk-classic-best', trail: 'bk-trail-best' };
  const MODE_NAME = { classic: 'Classic Horde', trail: 'Forest Trail' };
  const MOVE = { arrowup: 'w', w: 'w', arrowdown: 's', s: 's', arrowleft: 'a', a: 'a', arrowright: 'd', d: 'd' };

  let S = null;              // current run (null while on the menu)
  let pickChassis = 'ak47';
  let curActions = [];       // numbered choices for the open panel
  const keys = {};           // held movement keys (keyboard + touch)

  function getBest(m) {
    try { return parseInt(localStorage.getItem(SAVE[m]) || '0', 10) || 0; } catch (e) { return 0; }
  }
  function setBest(m, v) {
    try { if (v > getBest(m)) localStorage.setItem(SAVE[m], String(v)); } catch (e) { /* storage blocked */ }
  }

  // ---------- Gun stats (chassis + fitted parts + genre penalty) ----------
  function relPenalty(chGenre, genres) {
    if (genres.includes('*') || genres.includes(chGenre)) return 0;
    const fam = GENRE_FAMILY[chGenre];
    return genres.some((g) => GENRE_FAMILY[g] === fam) ? 0.10 : 0.30;
  }
  function penText(p) {
    const pen = relPenalty(S.gun.chassis.genre, p.genres);
    return pen === 0 ? 'no penalty' : `-${Math.round(pen * 100)}% on this gun`;
  }
  function gunStats(gun) {
    const c = gun.chassis;
    const s = { name: c.name, genre: c.genre, dmg: c.dmg, rate: c.rate, range: c.range, mag: c.mag,
      reload: c.reload, spread: c.spread, pierce: c.pierce, crit: c.crit, lanes: c.lanes, penal: [] };
    for (const slot of Object.keys(gun.slots)) {
      const p = gun.slots[slot];
      const pen = relPenalty(c.genre, p.genres);
      if (pen > 0) s.penal.push({ name: p.name, pen });
      const k = 1 - pen;
      for (const key of Object.keys(p.mods)) s[key] += p.mods[key] * k;
    }
    s.mag = Math.max(1, Math.round(s.mag));
    s.pierce = Math.max(0, Math.round(s.pierce));
    s.rate = Math.max(0.3, s.rate);
    s.reload = Math.max(0.4, s.reload);
    s.spread = Math.max(0, s.spread);
    s.range = Math.max(1, s.range);
    s.dmg = Math.max(1, s.dmg);
    s.crit = clamp(s.crit, 0, 0.6);
    return s;
  }

  // ---------- Runs ----------
  function newRun(m, cid) {
    const ch = CHASSIS.find((c) => c.id === cid) || CHASSIS[0];
    S = {
      mode: m, state: 'play', t: 0, cam: 0, stage: 1,
      px: 6, pz: 5.5, facing: Math.PI / 2, firing: false,
      mouseX: 0, mouseZ: 0, mouseT: 0,
      hp: 10, maxHp: 10, invul: 0, hitFlash: 0,
      gun: { chassis: ch, slots: {} }, mag: ch.mag, reserve: 60, reloadT: 0, reloadMax: 1, cool: 0,
      melee: MELEE[0], meleeCd: 0, swing: null, tracers: [],
      enemies: [], spawnT: 1.2, nextId: 1,
      kills: 0, scrap: 0, points: 0, streak: 0, combo: 1, comboT: 0,
      events: [], nextEvent: 9, nearShop: null,
      msg: 'Keep walking. Don\'t stop.', msgT: 3, dead: false
    };
    closeOverlay();
  }
  function startRun(m, cid) {
    newRun(m, cid);
  }
  function scoreNow() { return Math.floor(S.points + S.cam * 5); }

  // ---------- Enemies ----------
  function occupied(x, z, except) {
    return S.enemies.some((e) => e !== except && e.x === x && e.z === z);
  }
  function pickEnemyType(stage) {
    if (Math.random() < 0.4) return 'pawn';
    const pool = Object.keys(ENEMY).filter((k) => ENEMY[k].minStage <= stage);
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function makeEnemy(type, x, z) {
    const d = ENEMY[type];
    const hp = d.hp + Math.floor((S.stage - 1) / 3);
    return {
      type, x, z, hp, maxHp: hp, flash: 0, dead: false, id: S.nextId++,
      interval: d.interval * Math.max(0.6, 1 - 0.03 * (S.stage - 1)),
      timer: d.interval * (0.6 + Math.random() * 0.8), atk: 0
    };
  }
  function spawnEnemy() {
    const row = Math.floor(S.cam) + ROWS - 1;
    const free = [];
    for (let x = 0; x < COLS; x++) if (!occupied(x, row)) free.push(x);
    if (!free.length) return;
    const x = free[Math.floor(Math.random() * free.length)];
    S.enemies.push(makeEnemy(pickEnemyType(S.stage), x, row));
  }
  function removeEnemy(e) { S.enemies = S.enemies.filter((x) => x !== e); }
  function moveEnemy(e) {
    const d = ENEMY[e.type];
    const kx = Math.floor(S.px), kz = Math.floor(S.pz);
    const lo = Math.floor(S.cam), hi = lo + ROWS - 1;
    const score = (x, z) => cheb(x, z, kx, kz) * 10 + Math.hypot(x - kx, z - kz);
    let best = null, bestScore = score(e.x, e.z);
    for (const [dx, dz] of d.moves) {
      for (let st = 1; st <= d.slide; st++) {
        const nx = e.x + dx * st, nz = e.z + dz * st;
        if (nx < 0 || nx >= COLS || nz < lo || nz > hi) break;
        if (occupied(nx, nz, e)) break;
        if (nx === kx && nz === kz) break;       // never step onto the King
        const sc = score(nx, nz);
        if (sc < bestScore) { bestScore = sc; best = [nx, nz]; }
      }
    }
    if (best) { e.x = best[0]; e.z = best[1]; }
  }
  function damageEnemy(e, dmg) {
    if (e.dead) return;
    e.hp -= dmg;
    e.flash = 0.12;
    if (e.hp <= 0) { e.dead = true; killEnemy(e); }
  }
  function killEnemy(e) {
    removeEnemy(e);
    const v = ENEMY[e.type].value;
    S.kills++;
    S.streak++;
    S.comboT = 3;
    S.combo = Math.min(5, 1 + Math.floor(S.streak / 3));
    S.points += v * 10 * S.stage * S.combo;
    S.scrap += v;
  }

  // ---------- Combat ----------
  function aimAngle() {
    if (S.mouseT > 0) return Math.atan2(S.mouseZ - S.pz, S.mouseX - S.px);
    return S.facing;
  }
  function fireRay(ang, s) {
    const dx = Math.cos(ang), dz = Math.sin(ang);
    const hits = [];
    for (const e of S.enemies) {
      const vx = e.x + 0.5 - S.px, vz = e.z + 0.5 - S.pz;
      const t = vx * dx + vz * dz;
      if (t < 0.3 || t > s.range) continue;
      if (Math.abs(vx * dz - vz * dx) > 0.5) continue;   // lateral miss
      hits.push({ e, t });
    }
    hits.sort((a, b) => a.t - b.t);
    let end = s.range;
    const n = Math.min(1 + s.pierce, hits.length);
    for (let i = 0; i < n; i++) {
      const h = hits[i];
      let dmg = Math.max(1, Math.round(s.dmg * (1 - 0.4 * (h.t / s.range))));
      if (Math.random() < s.crit) dmg *= 2;
      end = h.t;
      damageEnemy(h.e, dmg);
    }
    S.tracers.push({ x1: S.px, z1: S.pz, x2: S.px + dx * end, z2: S.pz + dz * end, life: 0.12 });
  }
  function fire() {
    if (!S || S.reloadT > 0 || S.cool > 0) return;
    const s = gunStats(S.gun);
    if (S.mag <= 0) { reload(); return; }
    S.mag--;
    S.cool = 1 / s.rate;
    const a0 = aimAngle();
    for (let i = 0; i < s.lanes; i++) {
      let a = a0 + (i - (s.lanes - 1) / 2) * s.spread;
      if (s.lanes === 1) a += (Math.random() - 0.5) * s.spread;
      fireRay(a, s);
    }
    if (S.mag === 0) reload();
  }
  function reload() {
    if (!S) return;
    const s = gunStats(S.gun);
    if (S.reloadT > 0 || S.mag >= s.mag || S.reserve <= 0) return;
    S.reloadT = s.reload;
    S.reloadMax = s.reload;
  }
  function finishReload() {
    const s = gunStats(S.gun);
    const take = Math.min(Math.max(0, s.mag - S.mag), S.reserve);
    S.mag = Math.min(s.mag, S.mag + take);
    S.reserve -= take;
  }
  function melee() {
    if (!S || S.state !== 'play' || S.meleeCd > 0) return;
    const m = S.melee;
    S.meleeCd = m.cd;
    const a = aimAngle();
    S.swing = { t: 0.18, ang: a };
    for (const e of S.enemies.slice()) {
      const vx = e.x + 0.5 - S.px, vz = e.z + 0.5 - S.pz;
      if (Math.hypot(vx, vz) > m.reach + 0.4) continue;
      let diff = Math.atan2(vz, vx) - a;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      if (Math.abs(diff) > 0.9) continue;
      damageEnemy(e, m.dmg);
    }
  }
  function hurt(n) {
    if (!S || S.state !== 'play' || S.invul > 0) return;
    S.hp -= n;
    S.invul = 0.6;
    S.hitFlash = 0.2;
    if (S.hp <= 0) { S.hp = 0; gameOver(); }
  }

  // ---------- Events (Forest Trail only) ----------
  function updateEvents() {
    if (S.mode !== 'trail') return;
    while (S.cam + ROWS - 1 >= S.nextEvent) {
      const x = Math.floor(Math.random() * (COLS - 1));
      const z = S.nextEvent;
      S.events.push(Math.random() < 0.6
        ? { kind: 'cabin', x, z, w: 2, h: 2, used: false }
        : { kind: 'shop', x, z, w: 2, h: 1 });
      S.nextEvent += 16 + Math.floor(Math.random() * 6);
    }
    S.events = S.events.filter((ev) => ev.z + ev.h > S.cam - 1);
  }
  function checkEvents() {
    S.nearShop = null;
    for (const ev of S.events) {
      if (ev.kind === 'cabin' && !ev.used &&
          S.px >= ev.x && S.px <= ev.x + ev.w && S.pz >= ev.z && S.pz <= ev.z + ev.h) {
        openPick(ev);
        return;
      }
      if (ev.kind === 'shop' && Math.hypot(S.px - (ev.x + 1), S.pz - (ev.z + 0.5)) < 1.6) {
        S.nearShop = ev;
      }
    }
  }
  function randomPart() { return PARTS[Math.floor(Math.random() * PARTS.length)]; }
  function installPart(p) {
    S.gun.slots[p.slot] = p;
    S.mag = Math.min(S.mag, gunStats(S.gun).mag);
    flash(`${p.name} fitted (${penText(p)})`);
  }
  function flash(text) { S.msg = text; S.msgT = 2.5; }
  function done(text) { flash(text); S.state = 'play'; closeOverlay(); }

  function openPick(ev) {
    S.state = 'pick';
    ev.used = true;
    const p = randomPart();
    panel('Abandoned Cabin', '<p class="hint">Pick one reward. Time is paused.</p>', [
      { label: 'Ammo cache', detail: '+30 reserve rounds', fn: () => { S.reserve += 30; done('Ammo +30'); } },
      { label: 'Scrap cache', detail: '+25 scrap', fn: () => { S.scrap += 25; done('Scrap +25'); } },
      { label: `Part: ${p.name}`, detail: `${p.slot} · ${penText(p)}`, fn: () => { installPart(p); S.state = 'play'; closeOverlay(); } }
    ]);
  }
  function openShop(ev) {
    S.state = 'shop';
    S.shopEv = ev;
    const items = [];
    const parts = PARTS.slice().sort(() => Math.random() - 0.5).slice(0, 2);
    for (const p of parts) {
      const price = 8 + p.tier * 6;
      items.push({ label: `${p.name} — ${price} scrap`, detail: `${p.slot} · ${penText(p)}`,
        fn: () => buy(price, () => installPart(p), `${p.name} bought`) });
    }
    const m = MELEE[Math.floor(Math.random() * MELEE.length)];
    items.push({ label: `${m.name} — 10 scrap`, detail: `melee · ${m.dmg} dmg · reach ${m.reach}`,
      fn: () => buy(10, () => { S.melee = m; }, `${m.name} equipped`) });
    items.push({ label: 'Ammo +30 — 12 scrap', detail: 'reserve rounds',
      fn: () => buy(12, () => { S.reserve += 30; }, 'Ammo +30') });
    panel('Pawnbroker', `<p class="hint">Scrap: ${S.scrap}. Your gun keeps the penalty shown on each part.</p>`, items);
  }
  function buy(price, apply, text) {
    if (S.scrap < price) { flash('Not enough scrap'); return; }
    S.scrap -= price;
    apply();
    done(text);
  }
  function closeShop() { S.state = 'play'; closeOverlay(); }

  // ---------- Pause / game over ----------
  function pause() {
    if (!S || S.state !== 'play') return;
    S.state = 'pause';
    panel('Paused', '<p class="hint">Time is stopped.</p>', [
      { label: 'Resume', fn: resume },
      { label: 'Help', fn: helpPanel },
      { label: 'Menu', fn: showMenu }
    ]);
  }
  function resume() { if (!S) return; S.state = 'play'; closeOverlay(); }
  function helpPanel() {
    panel('Controls', `<div class="help">
      <p>Move: WASD / Arrows (you can back up a little, the camera keeps pushing forward)</p>
      <p>Aim: mouse (or the direction you last walked)</p>
      <p>Fire: Space / Enter / left click (hold for auto) · Reload: R · Melee: F / right click</p>
      <p>Interact: E (Pawnbroker) · Pause: Esc / P · Help: H</p>
      <p>Cabin: walk into it to pick a reward (time pauses).</p></div>`,
      [{ label: 'Back', fn: () => (S && S.state === 'pause' ? pauseAgain() : showMenu()) }]);
  }
  function pauseAgain() { panel('Paused', '<p class="hint">Time is stopped.</p>', [
    { label: 'Resume', fn: resume }, { label: 'Help', fn: helpPanel }, { label: 'Menu', fn: showMenu }]); }
  function gameOver() {
    S.state = 'over';
    S.dead = true;
    const score = scoreNow();
    setBest(S.mode, score);
    const m = S.mode, cid = S.gun.chassis.id;
    panel('Overrun', `<p>Score <b>${score}</b> · Stage ${S.stage} · Distance ${Math.floor(S.cam)} · Kills ${S.kills}</p>
      <p class="hint">Best ${MODE_NAME[m]}: ${getBest(m)}</p>`, [
      { label: 'Play again', fn: () => startRun(m, cid) },
      { label: 'Menu', fn: showMenu }
    ]);
  }

  // ---------- Panels & menu ----------
  function panel(title, body, actions) {
    curActions = actions;
    const btns = actions.map((a, i) =>
      `<button class="ov-btn" data-i="${i}"><span class="num">${i + 1}</span>${a.label}${a.detail ? `<small>${a.detail}</small>` : ''}</button>`).join('');
    ov.innerHTML = `<div class="card"><h2>${title}</h2>${body}<div class="stack">${btns}</div></div>`;
    ov.hidden = false;
    ov.querySelectorAll('button[data-i]').forEach((b) => b.addEventListener('click', () => actions[+b.dataset.i].fn()));
  }
  function closeOverlay() { curActions = []; ov.hidden = true; ov.innerHTML = ''; }

  function showMenu() {
    S = null;
    curActions = [];
    const chips = CHASSIS.map((c) =>
      `<button class="chip ${c.id === pickChassis ? 'on' : ''}" data-c="${c.id}">${c.name}<small>${c.genre} · ${c.dmg} dmg · ${c.rate}/s</small></button>`).join('');
    ov.innerHTML = `<div class="card">
      <div class="kicker">BLACK KING · SEQUEL DEMO</div>
      <h2>Choose your gun</h2><div class="chips">${chips}</div>
      <h2 class="sub">Choose a mode</h2>
      <div class="stack">
        <button class="ov-btn" data-m="classic">CLASSIC HORDE<small>Endless push · best ${getBest('classic')}</small></button>
        <button class="ov-btn" data-m="trail">FOREST TRAIL<small>Cabins, Pawnbroker, bosses later · best ${getBest('trail')}</small></button>
      </div>
      <p class="hint">Melee (Rusty Pipe) is always in your pocket. Parts from cabins and the Pawnbroker change your gun.</p></div>`;
    ov.hidden = false;
    ov.querySelectorAll('[data-c]').forEach((b) => b.addEventListener('click', () => { pickChassis = b.dataset.c; showMenu(); }));
    ov.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => startRun(b.dataset.m, pickChassis)));
  }

  // ---------- Update ----------
  function update(dt) {
    if (!S || S.state !== 'play') return;
    S.t += dt;
    S.cool = Math.max(0, S.cool - dt);
    S.meleeCd = Math.max(0, S.meleeCd - dt);
    S.invul = Math.max(0, S.invul - dt);
    S.hitFlash = Math.max(0, S.hitFlash - dt);
    S.msgT = Math.max(0, S.msgT - dt);
    S.mouseT = Math.max(0, S.mouseT - dt);
    if (S.swing) { S.swing.t -= dt; if (S.swing.t <= 0) S.swing = null; }
    for (const t of S.tracers) t.life -= dt;
    S.tracers = S.tracers.filter((t) => t.life > 0);
    S.comboT -= dt;
    if (S.comboT <= 0) { S.streak = 0; S.combo = 1; S.comboT = 0; }

    // Movement: back up a little, forward is free
    let mx = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
    let mz = (keys.w ? 1 : 0) - (keys.s ? 1 : 0);
    if (mx || mz) {
      const len = Math.hypot(mx, mz); mx /= len; mz /= len;
      S.px += mx * 3.6 * dt;
      S.pz += mz * 2.6 * dt;
      S.facing = Math.atan2(mz, mx);
    }

    // The camera always pushes forward; the King cannot fall behind a rear limit
    S.stage = 1 + Math.floor(S.cam / 20);
    S.cam += (0.5 + 0.04 * (S.stage - 1)) * dt;
    S.px = clamp(S.px, 0.5, COLS - 0.5);
    S.pz = clamp(S.pz, S.cam + 3, S.cam + ROWS - 1);

    if (S.firing) fire();
    if (S.reloadT > 0) {
      S.reloadT -= dt;
      if (S.reloadT <= 0) { S.reloadT = 0; finishReload(); }
    }

    // Spawns keep coming, faster as stages climb
    S.spawnT -= dt;
    if (S.spawnT <= 0) {
      if (S.enemies.length < 10 + S.stage * 2) spawnEnemy();
      S.spawnT = Math.max(0.7, 2.4 - 0.2 * S.stage) * (0.8 + Math.random() * 0.4);
    }

    // Enemies: act on their own timers; adjacent ones attack
    const floorCam = Math.floor(S.cam);
    const kx = Math.floor(S.px), kz = Math.floor(S.pz);
    for (const e of S.enemies.slice()) {
      if (e.dead) continue;
      if (e.z < floorCam) { removeEnemy(e); continue; }
      e.timer -= dt;
      e.atk -= dt;
      e.flash = Math.max(0, e.flash - dt);
      if (cheb(e.x, e.z, kx, kz) <= 1) {
        if (e.atk <= 0) { hurt(ENEMY[e.type].dmg); e.atk = 0.9; }
      } else if (e.timer <= 0) {
        moveEnemy(e);
        e.timer = e.interval;
      }
      if (S.state !== 'play') return;
    }

    updateEvents();
    checkEvents();
    if (S.state !== 'play') return;
    if (S.nearShop && S.msgT <= 0) flash('Press E — Pawnbroker');
  }

  // ---------- Render ----------
  function drawEvent(ev) {
    const x = ev.x * TILE, y = H - (ev.z + ev.h - S.cam) * TILE;
    const w = ev.w * TILE, h = ev.h * TILE;
    if (ev.kind === 'cabin') {
      ctx.fillStyle = ev.used ? '#3a2a1c' : '#6b4424';
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      ctx.fillStyle = '#2b1a0e';
      ctx.beginPath();
      ctx.moveTo(x + 2, y + h * 0.45); ctx.lineTo(x + w / 2, y + 6); ctx.lineTo(x + w - 2, y + h * 0.45);
      ctx.fill();
      ctx.fillStyle = '#f2c355'; ctx.font = '11px monospace'; ctx.textAlign = 'center';
      ctx.fillText(ev.used ? 'EMPTY' : 'CABIN', x + w / 2, y + h - 10);
    } else {
      ctx.fillStyle = '#4a2f5c';
      ctx.fillRect(x + 3, y + 10, w - 6, h - 12);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 ? '#f2ecdc' : '#ff4655';
        ctx.fillRect(x + 3 + i * (w - 6) / 4, y + 3, (w - 6) / 4, 9);
      }
      ctx.fillStyle = '#f2c355'; ctx.font = '10px monospace'; ctx.textAlign = 'center';
      ctx.fillText('PAWN', x + w / 2, y + h - 6);
    }
  }

  function render() {
    ctx.fillStyle = '#14101a';
    ctx.fillRect(0, 0, W, H);
    if (!S) return;
    const cam = S.cam, c0 = Math.floor(cam);
    for (let r = c0 - 1; r <= c0 + ROWS; r++) {
      const sy = H - (r + 1 - cam) * TILE;
      for (let x = 0; x < COLS; x++) {
        ctx.fillStyle = ((x + r) & 1) ? '#221a2c' : '#1a1423';
        ctx.fillRect(x * TILE, sy, TILE, TILE);
      }
    }
    for (const ev of S.events) drawEvent(ev);

    const kxp = Math.floor(S.px), kzp = Math.floor(S.pz);
    for (const e of S.enemies) {
      const top = H - (e.z + 1 - cam) * TILE;
      // contact warning: tiles next to the King glow red
      if (cheb(e.x, e.z, kxp, kzp) <= 1) {
        ctx.fillStyle = 'rgba(255,70,85,0.28)';
        ctx.fillRect(e.x * TILE, top, TILE, TILE);
      }
      Sprites.draw(ctx, e.type, e.flash > 0 ? 'hurt' : 'white', e.x * TILE + 4, top + 4, TILE - 8);
      const prog = clamp(1 - e.timer / e.interval, 0, 1);
      ctx.fillStyle = '#000'; ctx.fillRect(e.x * TILE + 4, top + TILE - 6, TILE - 8, 3);
      ctx.fillStyle = prog > 0.8 ? '#ff4655' : '#f2c355';
      ctx.fillRect(e.x * TILE + 4, top + TILE - 6, (TILE - 8) * prog, 3);
    }

    const kx = S.px * TILE, ky = H - (S.pz - cam) * TILE;
    if (!(S.invul > 0 && Math.floor(S.invul * 12) % 2 === 0)) {
      Sprites.draw(ctx, 'king', 'black', kx - TILE / 2 + 4, ky - TILE / 2 + 4, TILE - 8);
    }
    for (const t of S.tracers) {
      ctx.globalAlpha = Math.max(0, t.life / 0.12);
      ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 2; ctx.beginPath();
      ctx.moveTo(t.x1 * TILE, H - (t.z1 - cam) * TILE);
      ctx.lineTo(t.x2 * TILE, H - (t.z2 - cam) * TILE);
      ctx.stroke();
    }
    if (S.swing) {
      ctx.globalAlpha = S.swing.t / 0.18;
      ctx.strokeStyle = '#e8e8ff'; ctx.lineWidth = 4; ctx.beginPath();
      ctx.arc(kx, ky, S.melee.reach * TILE, -S.swing.ang - 0.9, -S.swing.ang + 0.9);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (S.mouseT > 0) {
      const mxp = S.mouseX * TILE, myp = H - (S.mouseZ - cam) * TILE;
      ctx.strokeStyle = 'rgba(255,210,74,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath();
      ctx.arc(mxp, myp, 7, 0, Math.PI * 2); ctx.moveTo(mxp - 11, myp); ctx.lineTo(mxp + 11, myp);
      ctx.moveTo(mxp, myp - 11); ctx.lineTo(mxp, myp + 11); ctx.stroke();
    }
    if (S.hitFlash > 0) {
      ctx.fillStyle = `rgba(255,70,85,${S.hitFlash * 1.5})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // ---------- HUD ----------
  function hudUpdate() {
    if (!S) return;
    const s = gunStats(S.gun);
    const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    set('hp', '♥'.repeat(S.hp) + '♡'.repeat(Math.max(0, S.maxHp - S.hp)));
    set('ammo', S.reloadT > 0 ? `RELOAD ${Math.round((1 - S.reloadT / S.reloadMax) * 100)}%` : `${S.mag} / ${S.reserve}`);
    set('scrap', S.scrap);
    set('stage', S.stage);
    set('score', scoreNow());
    set('dist', Math.floor(S.cam));
    set('combo', 'x' + S.combo);
    set('mode', MODE_NAME[S.mode]);
    set('gun', s.name);
    const parts = Object.values(S.gun.slots).map((p) => {
      const pen = relPenalty(S.gun.chassis.genre, p.genres);
      return p.name + (pen ? ` (-${Math.round(pen * 100)}%)` : '');
    });
    set('parts', parts.length ? parts.join(' · ') : 'no parts fitted');
    set('melee', S.melee.name);
    set('msg', S.msgT > 0 ? S.msg : '');
  }

  // ---------- Input ----------
  document.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k in MOVE) { keys[MOVE[k]] = true; e.preventDefault(); return; }
    if (k === ' ' || k === 'enter') {
      e.preventDefault();
      if (S && S.state === 'play') { S.firing = true; fire(); }
      return;
    }
    if (!S) return;
    if (S.state === 'pick' || S.state === 'shop') {
      if (/^[1-4]$/.test(k) && curActions[+k - 1]) curActions[+k - 1].fn();
      else if (k === 'escape' || (k === 'e' && S.state === 'shop')) closeShop();
      return;
    }
    if (S.state === 'pause') {
      if (k === 'escape' || k === 'p') resume();
      else if (k === 'h') helpPanel();
      return;
    }
    if (S.state === 'over') {
      if (k === 'r') startRun(S.mode, S.gun.chassis.id);
      return;
    }
    switch (k) {
      case 'r': reload(); break;
      case 'f': melee(); break;
      case 'e': if (S.nearShop) openShop(S.nearShop); break;
      case 'escape': case 'p': pause(); break;
      case 'h': helpPanel(); break;
    }
  });
  document.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k in MOVE) keys[MOVE[k]] = false;
    if ((k === ' ' || k === 'enter') && S) S.firing = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    if (!S) return;
    const r = canvas.getBoundingClientRect();
    const mx = (e.clientX - r.left) * (W / r.width);
    const my = (e.clientY - r.top) * (H / r.height);
    S.mouseX = mx / TILE;
    S.mouseZ = S.cam + (H - my) / TILE;
    S.mouseT = 3;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (!S || S.state !== 'play') return;
    if (e.button === 2) { melee(); return; }
    S.firing = true; fire();
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('mouseup', () => { if (S) S.firing = false; });
  canvas.addEventListener('mouseleave', () => { if (S) S.firing = false; });

  // Touch: hold D-pad buttons to walk, tap buttons to act
  document.querySelectorAll('[data-key]').forEach((b) => {
    const k = b.dataset.key;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); keys[k] = true; });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => { keys[k] = false; }));
  });
  function bindBtn(id, onDown, onUp) {
    const b = $(id);
    if (!b) return;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); onDown(); });
    if (onUp) ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, onUp));
  }
  bindBtn('btn-fire', () => { if (S && S.state === 'play') { S.firing = true; fire(); } }, () => { if (S) S.firing = false; });
  bindBtn('btn-melee', melee);
  bindBtn('btn-reload', reload);
  bindBtn('btn-interact', () => { if (S && S.state === 'play' && S.nearShop) openShop(S.nearShop); });
  bindBtn('btn-pause', () => { if (S && S.state === 'play') pause(); else if (S && S.state === 'pause') resume(); });

  // ---------- Loop ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    hudUpdate();
    requestAnimationFrame(frame);
  }

  window.BlackKingSequel = {
    start: startRun,
    update,
    fire,
    melee,
    reload,
    pick: (i) => curActions[i] && curActions[i].fn(),
    showMenu,
    get state() { return S; },
    keys,
    stats: () => gunStats(S.gun),
    fit: (id) => installPart(PARTS.find((p) => p.id === id)),
    relPenalty
  };

  showMenu();
  requestAnimationFrame(frame);
})();
