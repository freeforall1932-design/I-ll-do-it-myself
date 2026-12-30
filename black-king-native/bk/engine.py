"""Black King: Sequel — game logic (no graphics; testable on its own).

Coordinates: x runs 0..12 across the board (tile columns), z runs upward
(forward). The camera's bottom edge is at z = cam; the screen shows
rows floor(cam) .. floor(cam)+13.
"""
import math
import random

from . import data as D

COLS = 12
ROWS = 14
MOVE_SPEED = 3.6      # tiles/s sideways-forward
BACK_SPEED = 2.6      # tiles/s when stepping back (z)
SHOTGUN_LANE_HALF = 0.5


def clamp(v, a, b):
    return max(a, min(b, v))


def cheb(ax, az, bx, bz):
    return max(abs(ax - bx), abs(az - bz))


def relative_penalty(chassis_genre, genres):
    """0 = same genre or wildcard, 0.10 = same family, 0.30 = different family."""
    if "*" in genres or chassis_genre in genres:
        return 0.0
    fam = D.GENRE_FAMILY.get(chassis_genre)
    if any(D.GENRE_FAMILY.get(g) == fam for g in genres):
        return 0.10
    return 0.30


class Enemy:
    _next_id = 1

    def __init__(self, kind, x, z, stage):
        d = D.ENEMY[kind]
        self.kind = kind
        self.x = x
        self.z = z
        self.hp = d["hp"] + (stage - 1) // 3
        self.flash = 0.0
        self.dead = False
        self.interval = d["interval"] * max(0.6, 1 - 0.03 * (stage - 1))
        self.timer = d["interval"] * random.uniform(0.6, 1.4)
        self.atk = 0.0
        self.id = Enemy._next_id
        Enemy._next_id += 1


class Event:
    def __init__(self, kind, x, z, w, h):
        self.kind = kind          # "cabin" or "shop"
        self.x, self.z, self.w, self.h = x, z, w, h
        self.used = False


class Choice:
    def __init__(self, label, detail, action, arg=None):
        self.label = label
        self.detail = detail
        self.action = action
        self.arg = arg


class Run:
    """One run in one mode with one starting gun."""

    def __init__(self, mode, chassis_id):
        ch = D.CHASSIS_BY_ID[chassis_id]
        self.mode = mode                      # "classic" or "trail"
        self.chassis = ch
        self.slots = {}                       # slot name -> part dict
        self.state = "play"                   # play | pick | shop | pause | help | over
        self.t = 0.0
        self.cam = 0.0
        self.stage = 1
        self.px, self.pz = 6.0, 5.5
        self.facing = math.pi / 2
        self.move = (0.0, 0.0)                # set by the app each frame
        self.firing = False
        self.mouse = None                     # (x, z) world point, or None
        self.mouse_t = 0.0
        self.hp, self.max_hp = 10, 10
        self.invul = 0.0
        self.hit_flash = 0.0
        self.mag = self.stats()["mag"]
        self.reserve = 60
        self.reload_t = 0.0
        self.reload_max = 1.0
        self.cool = 0.0
        self.melee = D.MELEE[0]
        self.melee_cd = 0.0
        self.swing = None                     # (time_left, angle)
        self.tracers = []                     # dicts: x1,z1,x2,z2,life
        self.enemies = []
        self.spawn_t = 1.2
        self.kills = 0
        self.scrap = 0
        self.points = 0.0
        self.streak = 0
        self.combo = 1
        self.combo_t = 0.0
        self.events = []
        self.next_event = 9.0
        self.near_shop = None
        self.shop_ev = None
        self.msg = "Keep walking. Don't stop."
        self.msg_t = 3.0
        self.choices = []
        self.panel_title = ""
        self.panel_body = ""
        self.score_saved = False

    # ----- gun stats -------------------------------------------------------
    def stats(self):
        c = self.chassis
        s = dict(name=c["name"], genre=c["genre"], dmg=c["dmg"], rate=c["rate"], range=c["range"],
                 mag=c["mag"], reload=c["reload"], spread=c["spread"], pierce=c["pierce"],
                 crit=c["crit"], lanes=c["lanes"], penal=[])
        for slot, p in self.slots.items():
            pen = relative_penalty(c["genre"], p["genres"])
            if pen > 0:
                s["penal"].append((p["name"], pen))
            k = 1 - pen
            for key, val in p["mods"].items():
                s[key] += val * k
        s["mag"] = max(1, round(s["mag"]))
        s["pierce"] = max(0, round(s["pierce"]))
        s["rate"] = max(0.3, s["rate"])
        s["reload"] = max(0.4, s["reload"])
        s["spread"] = max(0.0, s["spread"])
        s["range"] = max(1.0, s["range"])
        s["dmg"] = max(1.0, s["dmg"])
        s["crit"] = clamp(s["crit"], 0.0, 0.6)
        return s

    def penalty_text(self, part):
        pen = relative_penalty(self.chassis["genre"], part["genres"])
        return "no penalty" if pen == 0 else f"-{round(pen * 100)}% on this gun"

    def fit(self, part):
        self.slots[part["slot"]] = part
        self.mag = min(self.mag, self.stats()["mag"])
        self.flash(f"{part['name']} fitted ({self.penalty_text(part)})")

    # ----- messages & panels ----------------------------------------------
    def flash(self, text, secs=2.5):
        self.msg = text
        self.msg_t = secs

    def score(self):
        return int(self.points + self.cam * 5)

    def _panel(self, state, title, body, choices):
        self.state = state
        self.panel_title = title
        self.panel_body = body
        self.choices = choices

    def _close(self, text=None):
        self.state = "play"
        self.choices = []
        if text:
            self.flash(text)

    def open_pick(self, ev):
        ev.used = True
        p = random.choice(D.PARTS)
        self._panel("pick", "Abandoned Cabin", "Pick one reward. Time is paused.", [
            Choice("Ammo cache", "+30 reserve rounds", "ammo"),
            Choice("Scrap cache", "+25 scrap", "scrap"),
            Choice(f"Part: {p['name']}", f"{p['slot']} · {self.penalty_text(p)}", "part", p),
        ])

    def open_shop(self, ev):
        self.shop_ev = ev
        items = []
        for p in random.sample(D.PARTS, 2):
            price = 8 + p["tier"] * 6
            items.append(Choice(f"{p['name']} — {price} scrap", f"{p['slot']} · {self.penalty_text(p)}",
                                "buy_part", (price, p)))
        m = random.choice(D.MELEE)
        items.append(Choice(f"{m['name']} — 10 scrap", f"melee · {m['dmg']} dmg · reach {m['reach']}", "buy_melee", (10, m)))
        items.append(Choice("Ammo +30 — 12 scrap", "reserve rounds", "buy_ammo", 12))
        self._panel("shop", "Pawnbroker", f"Scrap: {self.scrap}. Penalties are shown before you buy.", items)

    def choose(self, index):
        """Run choice number `index` (0-based). Returns 'menu', 'restart' or None."""
        if index < 0 or index >= len(self.choices):
            return None
        c = self.choices[index]
        a = c.action
        if a == "ammo":
            self.reserve += 30
            self._close("Ammo +30")
        elif a == "scrap":
            self.scrap += 25
            self._close("Scrap +25")
        elif a == "part":
            self.fit(c.arg)
            self._close()
        elif a == "buy_part":
            price, p = c.arg
            if self._spend(price):
                self.fit(p)
                self._close()
        elif a == "buy_melee":
            price, m = c.arg
            if self._spend(price):
                self.melee = m
                self._close(f"{m['name']} equipped")
        elif a == "buy_ammo":
            if self._spend(c.arg):
                self.reserve += 30
                self._close("Ammo +30")
        elif a == "resume":
            self._close()
        elif a == "pause":
            self.pause()
        elif a == "help":
            self.open_help()
        elif a == "menu":
            return "menu"
        elif a == "restart":
            return "restart"
        elif a == "close_shop":
            self._close()
        return None

    def _spend(self, price):
        if self.scrap < price:
            self.flash("Not enough scrap")
            return False
        self.scrap -= price
        return True

    def close_panel(self):
        """Close a shop, pause or help panel. A cabin pick cannot be skipped."""
        if self.state in ("shop", "pause", "help"):
            self._close()

    def pause(self):
        if self.state != "play":
            return
        self._panel("pause", "Paused", "Time is stopped.", [
            Choice("Resume", "", "resume"),
            Choice("Help", "", "help"),
            Choice("Menu", "", "menu"),
        ])

    def open_help(self):
        self._panel("help", "Controls",
                    "Move: WASD / Arrows. You can back up a little; the camera keeps pushing forward.\n"
                    "Aim: mouse (or the way you last walked).\n"
                    "Fire: Space / Enter / left click (hold for auto). Reload: R.\n"
                    "Melee: F / right click. Interact: E. Pause: Esc / P. Help: H.\n"
                    "Cabin: walk into it to pick a reward (time pauses).",
                    [Choice("Back", "", "resume")])

    def game_over(self):
        self.state = "over"
        self.choices = [Choice("Play again", "", "restart"), Choice("Menu", "", "menu")]
        self.panel_title = "Overrun"
        self.panel_body = (f"Score {self.score()} · Stage {self.stage} · "
                           f"Distance {int(self.cam)} · Kills {self.kills}")

    # ----- combat ---------------------------------------------------------
    def aim_angle(self):
        if self.mouse is not None and self.mouse_t > 0:
            return math.atan2(self.mouse[1] - self.pz, self.mouse[0] - self.px)
        return self.facing

    def _occupied(self, x, z, except_enemy=None):
        return any(e is not except_enemy and e.x == x and e.z == z for e in self.enemies)

    def _spawn(self):
        row = int(math.floor(self.cam)) + ROWS - 1
        free = [x for x in range(COLS) if not self._occupied(x, row)]
        if not free:
            return
        x = random.choice(free)
        if random.random() < 0.4:
            kind = "pawn"
        else:
            pool = [k for k, d in D.ENEMY.items() if d["min_stage"] <= self.stage]
            kind = random.choice(pool)
        self.enemies.append(Enemy(kind, x, row, self.stage))

    def _move_enemy(self, e):
        d = D.ENEMY[e.kind]
        kx, kz = int(math.floor(self.px)), int(math.floor(self.pz))
        lo = int(math.floor(self.cam))
        hi = lo + ROWS - 1

        def score(x, z):
            return cheb(x, z, kx, kz) * 10 + math.hypot(x - kx, z - kz)

        best, best_score = None, score(e.x, e.z)
        for dx, dz in d["moves"]:
            for st in range(1, d["slide"] + 1):
                nx, nz = e.x + dx * st, e.z + dz * st
                if nx < 0 or nx >= COLS or nz < lo or nz > hi:
                    break
                if self._occupied(nx, nz, e):
                    break
                if nx == kx and nz == kz:
                    break
                sc = score(nx, nz)
                if sc < best_score:
                    best_score, best = sc, (nx, nz)
        if best:
            e.x, e.z = best

    def _damage_enemy(self, e, dmg):
        if e.dead:
            return
        e.hp -= dmg
        e.flash = 0.12
        if e.hp <= 0:
            e.dead = True
            self._kill(e)

    def _kill(self, e):
        if e in self.enemies:
            self.enemies.remove(e)
        v = D.ENEMY[e.kind]["value"]
        self.kills += 1
        self.streak += 1
        self.combo_t = 3.0
        self.combo = min(5, 1 + self.streak // 3)
        self.points += v * 10 * self.stage * self.combo
        self.scrap += v

    def _fire_ray(self, ang, s):
        dx, dz = math.cos(ang), math.sin(ang)
        hits = []
        for e in self.enemies:
            vx, vz = e.x + 0.5 - self.px, e.z + 0.5 - self.pz
            t = vx * dx + vz * dz
            if t < 0.3 or t > s["range"]:
                continue
            if abs(vx * dz - vz * dx) > 0.5:
                continue
            hits.append((t, e))
        hits.sort(key=lambda h: h[0])
        end = s["range"]
        for t, e in hits[: 1 + s["pierce"]]:
            dmg = max(1, round(s["dmg"] * (1 - 0.4 * (t / s["range"]))))
            if random.random() < s["crit"]:
                dmg *= 2
            end = t
            self._damage_enemy(e, dmg)
        self.tracers.append(dict(x1=self.px, z1=self.pz, x2=self.px + dx * end,
                                 z2=self.pz + dz * end, life=0.12))

    def fire(self):
        if self.state != "play" or self.reload_t > 0 or self.cool > 0:
            return
        s = self.stats()
        if self.mag <= 0:
            self.reload()
            return
        self.mag -= 1
        self.cool = 1.0 / s["rate"]
        a0 = self.aim_angle()
        for i in range(s["lanes"]):
            a = a0 + (i - (s["lanes"] - 1) / 2) * s["spread"]
            if s["lanes"] == 1:
                a += random.uniform(-0.5, 0.5) * s["spread"]
            self._fire_ray(a, s)
        if self.mag == 0:
            self.reload()

    def reload(self):
        if self.state != "play":
            return
        s = self.stats()
        if self.reload_t > 0 or self.mag >= s["mag"] or self.reserve <= 0:
            return
        self.reload_t = s["reload"]
        self.reload_max = s["reload"]

    def _finish_reload(self):
        s = self.stats()
        take = min(max(0, s["mag"] - self.mag), self.reserve)
        self.mag = min(s["mag"], self.mag + take)
        self.reserve -= take

    def do_melee(self):
        if self.state != "play" or self.melee_cd > 0:
            return
        m = self.melee
        self.melee_cd = m["cd"]
        a = self.aim_angle()
        self.swing = (0.18, a)
        for e in list(self.enemies):
            vx, vz = e.x + 0.5 - self.px, e.z + 0.5 - self.pz
            if math.hypot(vx, vz) > m["reach"] + 0.4:
                continue
            diff = math.atan2(vz, vx) - a
            diff = math.atan2(math.sin(diff), math.cos(diff))
            if abs(diff) > 0.9:
                continue
            self._damage_enemy(e, m["dmg"])

    def _hurt(self, n):
        if self.state != "play" or self.invul > 0:
            return
        self.hp -= n
        self.invul = 0.6
        self.hit_flash = 0.2
        if self.hp <= 0:
            self.hp = 0
            self.game_over()

    # ----- events (Forest Trail) -------------------------------------------
    def _update_events(self):
        if self.mode != "trail":
            return
        while self.cam + ROWS - 1 >= self.next_event:
            x = random.randrange(COLS - 1)
            z = self.next_event
            if random.random() < 0.6:
                self.events.append(Event("cabin", x, z, 2, 2))
            else:
                self.events.append(Event("shop", x, z, 2, 1))
            self.next_event += 16 + random.randrange(6)
        self.events = [ev for ev in self.events if ev.z + ev.h > self.cam - 1]

    def _check_events(self):
        self.near_shop = None
        for ev in self.events:
            if ev.kind == "cabin" and not ev.used and \
               ev.x <= self.px <= ev.x + ev.w and ev.z <= self.pz <= ev.z + ev.h:
                self.open_pick(ev)
                return
            if ev.kind == "shop" and math.hypot(self.px - (ev.x + 1), self.pz - (ev.z + 0.5)) < 1.6:
                self.near_shop = ev

    def interact(self):
        if self.state == "play" and self.near_shop is not None:
            self.open_shop(self.near_shop)

    # ----- frame update -----------------------------------------------------
    def update(self, dt):
        if self.state != "play":
            return
        self.t += dt
        self.cool = max(0.0, self.cool - dt)
        self.melee_cd = max(0.0, self.melee_cd - dt)
        self.invul = max(0.0, self.invul - dt)
        self.hit_flash = max(0.0, self.hit_flash - dt)
        self.msg_t = max(0.0, self.msg_t - dt)
        self.mouse_t = max(0.0, self.mouse_t - dt)
        if self.swing:
            t_left, a = self.swing
            t_left -= dt
            self.swing = (t_left, a) if t_left > 0 else None
        for t in self.tracers:
            t["life"] -= dt
        self.tracers = [t for t in self.tracers if t["life"] > 0]
        self.combo_t -= dt
        if self.combo_t <= 0:
            self.streak, self.combo, self.combo_t = 0, 1, 0.0

        # Movement: forward is free, backing up is limited by the rear clamp below
        mx, mz = self.move
        if mx or mz:
            L = math.hypot(mx, mz)
            mx, mz = mx / L, mz / L
            self.px += mx * MOVE_SPEED * dt
            self.pz += mz * BACK_SPEED * dt
            self.facing = math.atan2(mz, mx)

        # The camera always pushes forward; the King cannot fall behind the rear limit
        self.stage = 1 + int(math.floor(self.cam / 20))
        self.cam += (0.5 + 0.04 * (self.stage - 1)) * dt
        self.px = clamp(self.px, 0.5, COLS - 0.5)
        self.pz = clamp(self.pz, self.cam + 3, self.cam + ROWS - 1)

        if self.firing:
            self.fire()
        if self.reload_t > 0:
            self.reload_t -= dt
            if self.reload_t <= 0:
                self.reload_t = 0.0
                self._finish_reload()

        # Spawns keep coming, faster as stages climb
        self.spawn_t -= dt
        if self.spawn_t <= 0:
            if len(self.enemies) < 10 + self.stage * 2:
                self._spawn()
            self.spawn_t = max(0.7, 2.4 - 0.2 * self.stage) * random.uniform(0.8, 1.2)

        floor_cam = int(math.floor(self.cam))
        kx, kz = int(math.floor(self.px)), int(math.floor(self.pz))
        for e in list(self.enemies):
            if e.dead:
                continue
            if e.z < floor_cam:
                self.enemies.remove(e)
                continue
            e.timer -= dt
            e.atk -= dt
            e.flash = max(0.0, e.flash - dt)
            if cheb(e.x, e.z, kx, kz) <= 1:
                if e.atk <= 0:
                    self._hurt(D.ENEMY[e.kind]["dmg"])
                    e.atk = 0.9
            elif e.timer <= 0:
                self._move_enemy(e)
                e.timer = e.interval
            if self.state != "play":
                return

        self._update_events()
        self._check_events()
        if self.state != "play":
            return
        if self.near_shop is not None and self.msg_t <= 0:
            self.flash("Press E — Pawnbroker", 0.1)
