class_name BKRun
extends RefCounted
## One run: game rules with no drawing. Pace is the player's; nothing pushes the King forward.
##
## Rows: the board is 12 columns wide. `front` is the furthest row the King has reached.
## Playable rows are front - 6 .. front + 7 (14 rows). Stepping back past the rear row
## is blocked, and rows that fall behind that edge are gone for good.

var mode: String = "classic"
var cfg: Dictionary = {}
var cards: Array = []
var enemy_mods: Dictionary = {"hp_add": 0, "interval_mult": 1.0, "spawn_mult": 1.0}
var chassis: Dictionary
var slots: Dictionary = {}
var state: String = "play"          # play | pick | shop | pause | help | over
var t: float = 0.0
var front: int = 0
var rear: int = -BKData.BACK_ROWS  # lowest playable row; only ever moves up
var last_row: int = 5
var px: float = 6.0
var pz: float = 5.0
var facing: float = PI / 2.0
var move: Vector2 = Vector2.ZERO    # set by the game each frame
var firing: bool = false
var mouse: Vector2 = Vector2(-1, -1)  # world point, or (-1, -1) for none
var mouse_t: float = 0.0
var hp: int = 10
var max_hp: int = 10
var invul: float = 0.0
var hit_flash: float = 0.0
var mag: int = 0
var reserve: int = 60
var reload_t: float = 0.0
var reload_max: float = 1.0
var cool: float = 0.0
var melee: Dictionary
var melee_cd: float = 0.0
var swing_t: float = 0.0
var swing_ang: float = 0.0
var tracers: Array = []
var enemies: Array = []
var spawn_t: float = 1.2
var next_id: int = 1
var kills: int = 0
var scrap: int = 0
var points: float = 0.0
var streak: int = 0
var combo: int = 1
var combo_t: float = 0.0
var events: Array = []
var next_event: int = 9
const BOSS_EVERY := 12          # rows between Forest Trail checkpoints
const BOSS_BONUS := 400         # points per boss, times stage
var next_boss: int = BOSS_EVERY
var bosses_cleared: int = 0
var near_shop: Dictionary = {}
var msg: String = "Keep walking. Don't stop."
var msg_t: float = 3.0
var choices: Array = []             # Array of {label, detail, action, arg}
var panel_title: String = ""
var panel_body: String = ""
var score_saved: bool = false


func _init(p_mode: String, chassis_id: String) -> void:
	mode = p_mode
	cfg = BKModes.config(p_mode)
	chassis = BKData.chassis_by_id(chassis_id)
	melee = BKData.MELEE[0]
	mag = int(stats()["mag"])


# ---------- rows ----------
func back_edge() -> int:
	return rear


func top_row() -> int:
	return front + BKData.AHEAD_ROWS


func stage() -> int:
	return 1 + maxi(0, int(floor(float(front) / 20.0)))


func score() -> int:
	return int(points + float(front) * 5.0)


# ---------- penalties & stats ----------
static func relative_penalty(chassis_genre: String, genres: Array) -> float:
	if genres.has("*") or genres.has(chassis_genre):
		return 0.0
	var fam: String = BKData.GENRE_FAMILY.get(chassis_genre, "")
	for g in genres:
		if BKData.GENRE_FAMILY.get(g, "") == fam:
			return 0.10
	return 0.30


func stats() -> Dictionary:
	var c: Dictionary = chassis
	var s: Dictionary = {
		"name": c["name"], "genre": c["genre"],
		"dmg": float(c["dmg"]), "rate": float(c["rate"]), "range": float(c["range"]),
		"mag": float(c["mag"]), "reload": float(c["reload"]), "spread": float(c["spread"]),
		"pierce": float(c["pierce"]), "crit": float(c["crit"]), "lanes": int(c["lanes"]),
		"speed": 0.0, "penal": [],
	}
	for card in cards:
		for key in card.get("stats", {}).keys():
			s[key] = float(s.get(key, 0.0)) + float(card["stats"][key])
	for slot in slots.keys():
		var p: Dictionary = slots[slot]
		var pen: float = relative_penalty(c["genre"], p["genres"])
		if pen > 0.0:
			s["penal"].append([p["name"], pen])
		var k: float = 1.0 - pen
		var mods: Dictionary = p["mods"]
		for key in mods.keys():
			s[key] = float(s[key]) + float(mods[key]) * k
	s["mag"] = maxi(1, roundi(s["mag"]))
	s["pierce"] = maxi(0, roundi(s["pierce"]))
	s["rate"] = maxf(0.3, s["rate"])
	s["reload"] = maxf(0.4, s["reload"])
	s["spread"] = maxf(0.0, s["spread"])
	s["range"] = maxf(1.0, s["range"])
	s["dmg"] = maxf(1.0, s["dmg"])
	s["crit"] = clampf(s["crit"], 0.0, 0.6)
	return s


func penalty_text(part: Dictionary) -> String:
	var pen: float = relative_penalty(chassis["genre"], part["genres"])
	if pen == 0.0:
		return "no penalty"
	return "-%d%% on this gun" % roundi(pen * 100.0)


func fit(part: Dictionary) -> void:
	slots[part["slot"]] = part
	mag = mini(mag, int(stats()["mag"]))
	flash("%s fitted (%s)" % [part["name"], penalty_text(part)])


# ---------- messages & panels ----------
func flash(text: String, secs: float = 2.5) -> void:
	msg = text
	msg_t = secs


func _panel(new_state: String, title: String, body: String, new_choices: Array) -> void:
	state = new_state
	panel_title = title
	panel_body = body
	choices = new_choices


func _choice(label: String, detail: String, action: String, arg: Variant = null) -> Dictionary:
	return {"label": label, "detail": detail, "action": action, "arg": arg}


func close_panel() -> void:
	## Closes a shop, pause or help panel. A cabin pick cannot be skipped.
	if state == "shop" or state == "pause" or state == "help":
		_close()


func _close(text: String = "") -> void:
	state = "play"
	choices = []
	if text != "":
		flash(text)


func open_pick(ev: Dictionary) -> void:
	ev["used"] = true
	var opts: Array = [
		_choice("Ammo cache", "+30 reserve rounds", "ammo"),
		_choice("Scrap cache", "+25 scrap", "scrap"),
	]
	if cfg.get("skill_cards", false):
		var pair: Dictionary = BKCards.random_pair()
		opts.append(_choice("Pair: %s + %s" % [pair["boon"]["name"], pair["drawback"]["name"]], "You: %s. Horde: %s." % [BKCards.describe(pair["boon"]), BKCards.describe(pair["drawback"])], "pair", pair))
	else:
		var p: Dictionary = BKData.PARTS[randi() % BKData.PARTS.size()]
		opts.append(_choice("Part: %s" % p["name"], "%s · %s" % [p["slot"], penalty_text(p)], "part", p))
	_panel("pick", "Abandoned Cabin", "Pick one reward. Time is paused.", opts)


func open_shop(ev: Dictionary) -> void:
	var parts: Array = BKData.PARTS.duplicate()
	parts.shuffle()
	var items: Array = []
	for i in 2:
		var p: Dictionary = parts[i]
		var price: int = 8 + int(p["tier"]) * 6
		items.append(_choice("%s — %d scrap" % [p["name"], price], "%s · %s" % [p["slot"], penalty_text(p)], "buy_part", [price, p]))
	var m: Dictionary = BKData.MELEE[randi() % BKData.MELEE.size()]
	items.append(_choice("%s — 10 scrap" % m["name"], "melee · %d dmg · reach %s" % [m["dmg"], m["reach"]], "buy_melee", [10, m]))
	items.append(_choice("Ammo +30 — 12 scrap", "reserve rounds", "buy_ammo", 12))
	_panel("shop", "Pawnbroker", "Scrap: %d. Penalties are shown before you buy." % scrap, items)


func pause() -> void:
	if state != "play":
		return
	_panel("pause", "Paused", "Time is stopped.", [
		_choice("Resume", "", "resume"),
		_choice("Help", "", "help"),
		_choice("Menu", "", "menu"),
	])


func open_help() -> void:
	_panel("help", "Controls",
		"Move: WASD / Arrows. Walk at your own pace.\n" +
		"Behind you: six rows stay. Step further back and the row is gone for good.\n" +
		"Aim: mouse (or the way you last walked).\n" +
		"Fire: Space / Enter / left click (hold for auto). Reload: R.\n" +
		"Melee: F / right click. Interact: E. Pause: Esc / P. Help: H.\n" +
		"Cabin: walk into it to pick a reward (time pauses).",
		[_choice("Back", "", "resume")])


func game_over() -> void:
	state = "over"
	_panel("over", "Overrun", "Score %d · Stage %d · Rows reached %d · Kills %d" % [score(), stage(), front, kills], [
		_choice("Play again", "", "restart"),
		_choice("Menu", "", "menu"),
	])


## Runs choice `index`. Returns "menu", "restart", or "".
func choose(index: int) -> String:
	if index < 0 or index >= choices.size():
		return ""
	var c: Dictionary = choices[index]
	var a: String = c["action"]
	match a:
		"ammo":
			reserve += 30
			_close("Ammo +30")
		"scrap":
			scrap += 25
			_close("Scrap +25")
		"part":
			fit(c["arg"])
			_close()
		"pair":
			BKCards.apply_pair(self, c["arg"])
			_close("Pair taken")
		"buy_part":
			var pair: Array = c["arg"]
			if _spend(pair[0]):
				fit(pair[1])
				_close()
		"buy_melee":
			var mp: Array = c["arg"]
			if _spend(mp[0]):
				melee = mp[1]
				_close("%s equipped" % melee["name"])
		"buy_ammo":
			if _spend(c["arg"]):
				reserve += 30
				_close("Ammo +30")
		"resume":
			_close()
		"pause":
			pause()
		"help":
			open_help()
		"menu":
			return "menu"
		"restart":
			return "restart"
	return ""


func _spend(price: int) -> bool:
	if scrap < price:
		flash("Not enough scrap")
		return false
	scrap -= price
	return true


# ---------- combat ----------
func aim_angle() -> float:
	if mouse.x >= 0.0 and mouse_t > 0.0:
		return atan2(mouse.y - pz, mouse.x - px)
	return facing


func _occupied(x: int, z: int, except: Dictionary = {}) -> bool:
	for e in enemies:
		if e != except and e["x"] == x and e["z"] == z:
			return true
	return false


func _make_enemy(kind: String, x: int, z: int) -> Dictionary:
	var d: Dictionary = BKData.ENEMY[kind]
	return {
		"kind": kind, "x": x, "z": z,
		"hp": int(d["hp"]) + (stage() - 1) / 3 + int(enemy_mods["hp_add"]),
		"interval": float(d["interval"]) * maxf(0.6, 1.0 - 0.03 * float(stage() - 1)) * float(enemy_mods["interval_mult"]),
		"timer": float(d["interval"]) * randf_range(0.6, 1.4),
		"atk": 0.0, "flash": 0.0, "dead": false, "id": next_id,
	}


func _spawn() -> void:
	var row: int = top_row()
	var free: Array = []
	for x in BKData.COLS:
		if not _occupied(x, row):
			free.append(x)
	if free.is_empty():
		return
	var x: int = free[randi() % free.size()]
	var kind: String = "pawn"
	if randf() >= 0.4:
		var pool: Array = []
		for k in BKData.ENEMY.keys():
			if int(BKData.ENEMY[k]["min_stage"]) <= stage():
				pool.append(k)
		kind = pool[randi() % pool.size()]
	next_id += 1
	enemies.append(_make_enemy(kind, x, row))


func _move_enemy(e: Dictionary) -> void:
	var d: Dictionary = BKData.ENEMY[e["kind"]]
	var kx: int = int(floor(px))
	var kz: int = int(floor(pz))
	var lo: int = back_edge()
	var hi: int = top_row()
	var best_x: int = e["x"]
	var best_z: int = e["z"]
	var best_score: float = _score_tile(e["x"], e["z"], kx, kz)
	var found: bool = false
	for mv in d["moves"]:
		for st in range(1, int(d["slide"]) + 1):
			var nx: int = e["x"] + mv[0] * st
			var nz: int = e["z"] + mv[1] * st
			if nx < 0 or nx >= BKData.COLS or nz < lo or nz > hi:
				break
			if _occupied(nx, nz, e):
				break
			if nx == kx and nz == kz:
				break
			var sc: float = _score_tile(nx, nz, kx, kz)
			if sc < best_score:
				best_score = sc
				best_x = nx
				best_z = nz
				found = true
	if found:
		e["x"] = best_x
		e["z"] = best_z


func _score_tile(x: int, z: int, kx: int, kz: int) -> float:
	return float(maxi(absi(x - kx), absi(z - kz))) * 10.0 + Vector2(x - kx, z - kz).length()


func _damage_enemy(e: Dictionary, dmg: int) -> void:
	if e["dead"]:
		return
	e["hp"] = int(e["hp"]) - dmg
	e["flash"] = 0.12
	if int(e["hp"]) <= 0:
		e["dead"] = true
		_kill(e)


func _spawn_boss() -> void:
	var row: int = top_row()
	var free: Array = []
	for x in BKData.COLS:
		if not _occupied(x, row):
			free.append(x)
	if free.is_empty():
		return
	next_id += 1
	var b := _make_enemy("queen", free[randi() % free.size()], row)
	b["hp"] = 20 + 4 * stage()
	b["boss"] = true
	b["interval"] = float(b["interval"]) * 1.5
	b["timer"] = float(b["interval"])
	enemies.append(b)
	flash("Checkpoint: a queen approaches", 2.0)


func _kill(e: Dictionary) -> void:
	enemies.erase(e)
	if e.get("boss", false):
		bosses_cleared += 1
		points += float(BOSS_BONUS * stage())
		scrap += 10
		flash("Checkpoint cleared +%d" % (BOSS_BONUS * stage()), 2.0)
	var v: int = int(BKData.ENEMY[e["kind"]]["value"])
	kills += 1
	streak += 1
	combo_t = 3.0
	combo = mini(5, 1 + streak / 3)
	points += float(v * 10 * stage() * combo)
	scrap += v


func _fire_ray(ang: float, s: Dictionary) -> void:
	var dir := Vector2(cos(ang), sin(ang))
	var hits: Array = []
	for e in enemies:
		var v := Vector2(float(e["x"]) + 0.5 - px, float(e["z"]) + 0.5 - pz)
		var tt: float = v.dot(dir)
		if tt < 0.3 or tt > float(s["range"]):
			continue
		if absf(v.x * dir.y - v.y * dir.x) > 0.5:
			continue
		hits.append([tt, e])
	hits.sort_custom(func(a, b): return a[0] < b[0])
	var end: float = float(s["range"])
	var n: int = mini(1 + int(s["pierce"]), hits.size())
	for i in n:
		var hit_t: float = hits[i][0]
		var dmg: int = maxi(1, roundi(float(s["dmg"]) * (1.0 - 0.4 * (hit_t / float(s["range"])))))
		if randf() < float(s["crit"]):
			dmg *= 2
		end = hit_t
		_damage_enemy(hits[i][1], dmg)
	tracers.append({"x1": px, "z1": pz, "x2": px + dir.x * end, "z2": pz + dir.y * end, "life": 0.12})


func fire() -> void:
	if state != "play" or reload_t > 0.0 or cool > 0.0:
		return
	var s: Dictionary = stats()
	if mag <= 0:
		reload()
		return
	mag -= 1
	cool = 1.0 / float(s["rate"])
	var a0: float = aim_angle()
	var lanes: int = int(s["lanes"])
	for i in lanes:
		var a: float = a0 + (float(i) - float(lanes - 1) / 2.0) * float(s["spread"])
		if lanes == 1:
			a += randf_range(-0.5, 0.5) * float(s["spread"])
		_fire_ray(a, s)
	if mag == 0:
		reload()


func reload() -> void:
	if state != "play":
		return
	var s: Dictionary = stats()
	if reload_t > 0.0 or mag >= int(s["mag"]) or reserve <= 0:
		return
	reload_t = float(s["reload"])
	reload_max = float(s["reload"])


func _finish_reload() -> void:
	var s: Dictionary = stats()
	var take: int = mini(maxi(0, int(s["mag"]) - mag), reserve)
	mag = mini(int(s["mag"]), mag + take)
	reserve -= take


func do_melee() -> void:
	if state != "play" or melee_cd > 0.0:
		return
	melee_cd = float(melee["cd"])
	var a: float = aim_angle()
	swing_t = 0.18
	swing_ang = a
	for e in enemies.duplicate():
		var v := Vector2(float(e["x"]) + 0.5 - px, float(e["z"]) + 0.5 - pz)
		if v.length() > float(melee["reach"]) + 0.4:
			continue
		var diff: float = wrapf(v.angle() - a, -PI, PI)
		if absf(diff) > 0.9:
			continue
		_damage_enemy(e, int(melee["dmg"]))


func _hurt(n: int) -> void:
	if state != "play" or invul > 0.0:
		return
	hp -= n
	invul = 0.6
	hit_flash = 0.2
	if hp <= 0:
		hp = 0
		game_over()


# ---------- events (Forest Trail) ----------
func _update_events() -> void:
	if not cfg.get("events", false):
		return
	while top_row() >= next_event:
		var x: int = randi() % (BKData.COLS - 1)
		if randf() < 0.6:
			events.append({"kind": "cabin", "x": x, "z": next_event, "w": 2, "h": 2, "used": false})
		else:
			events.append({"kind": "shop", "x": x, "z": next_event, "w": 2, "h": 1, "used": false})
		next_event += 16 + randi() % 6
	events = events.filter(func(ev): return int(ev["z"]) + int(ev["h"]) > back_edge() - 1)


func _check_events() -> void:
	near_shop = {}
	for ev in events:
		var x0: float = float(ev["x"])
		var z0: float = float(ev["z"])
		if ev["kind"] == "cabin" and not ev["used"] and \
				px >= x0 and px <= x0 + float(ev["w"]) and pz >= z0 and pz <= z0 + float(ev["h"]):
			open_pick(ev)
			return
		if ev["kind"] == "shop" and Vector2(px - (x0 + 1.0), pz - (z0 + 0.5)).length() < 1.6:
			near_shop = ev


func interact() -> void:
	if state == "play" and not near_shop.is_empty():
		open_shop(near_shop)


# ---------- frame update ----------
func update(dt: float) -> void:
	if state != "play":
		return
	t += dt
	cool = maxf(0.0, cool - dt)
	melee_cd = maxf(0.0, melee_cd - dt)
	invul = maxf(0.0, invul - dt)
	hit_flash = maxf(0.0, hit_flash - dt)
	msg_t = maxf(0.0, msg_t - dt)
	mouse_t = maxf(0.0, mouse_t - dt)
	swing_t = maxf(0.0, swing_t - dt)
	for tr in tracers:
		tr["life"] = float(tr["life"]) - dt
	tracers = tracers.filter(func(tr): return float(tr["life"]) > 0.0)
	combo_t -= dt
	if combo_t <= 0.0:
		streak = 0
		combo = 1
		combo_t = 0.0

	# Movement at the player's pace. Nothing scrolls the board forward.
	if move.length() > 0.0:
		var v: Vector2 = move.normalized()
		var sp: float = 1.0 + float(stats()["speed"])
		px += v.x * 3.6 * sp * dt
		pz += v.y * 3.0 * sp * dt
		facing = atan2(v.y, v.x)
	px = clampf(px, 0.5, float(BKData.COLS) - 0.5)

	# The furthest row reached moves the window forward; the rear edge follows it.
	# Walking back into the rear row loses that row for good (the edge moves up).
	var row: int = int(floor(pz))
	if row > front:
		front = row
	rear = maxi(rear, front - BKData.BACK_ROWS)
	if row < last_row and row == rear:
		rear += 1
		flash("Row lost behind you", 2.0)
	pz = clampf(pz, float(rear), float(top_row()) + 0.99)
	last_row = int(floor(pz))

	if firing:
		fire()
	if reload_t > 0.0:
		reload_t -= dt
		if reload_t <= 0.0:
			reload_t = 0.0
			_finish_reload()

	# Forest Trail checkpoints: a boss piece appears on the far row every BOSS_EVERY rows.
	if cfg.get("boss_checkpoints", false) and front >= next_boss:
		_spawn_boss()
		next_boss += BOSS_EVERY

	# Pieces keep coming, faster as stages climb
	spawn_t -= dt
	if spawn_t <= 0.0:
		if enemies.size() < 10 + stage() * 2:
			_spawn()
		spawn_t = maxf(0.7, 2.4 - 0.2 * float(stage())) * randf_range(0.8, 1.2) * float(enemy_mods["spawn_mult"])

	var kx: int = int(floor(px))
	var kz: int = int(floor(pz))
	for e in enemies.duplicate():
		if e["dead"]:
			continue
		if int(e["z"]) < back_edge():
			enemies.erase(e)     # fell behind the rear edge: gone
			continue
		e["timer"] = float(e["timer"]) - dt
		e["atk"] = float(e["atk"]) - dt
		e["flash"] = maxf(0.0, float(e["flash"]) - dt)
		if maxi(absi(int(e["x"]) - kx), absi(int(e["z"]) - kz)) <= 1:
			if float(e["atk"]) <= 0.0:
				_hurt(int(BKData.ENEMY[e["kind"]]["dmg"]))
				e["atk"] = 0.9
		elif float(e["timer"]) <= 0.0:
			_move_enemy(e)
			e["timer"] = float(e["interval"])
		if state != "play":
			return

	_update_events()
	_check_events()
	if state != "play":
		return
	if not near_shop.is_empty() and msg_t <= 0.0:
		flash("Press E — Pawnbroker", 0.1)
