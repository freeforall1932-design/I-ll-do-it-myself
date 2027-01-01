extends SceneTree
## Run: godot --headless --path . -s res://tests/test_rules.gd
## No GUT needed. Exit code 0 when everything passes, 1 otherwise.

var failed := 0
var passed := 0


func _check(cond: bool, label: String) -> void:
	if cond:
		passed += 1
	else:
		failed += 1
		print("FAIL: ", label)


func _initialize() -> void:
	seed(1234)
	test_penalties()
	test_stats_and_parts()
	test_rear_edge()
	test_fire_and_kill()
	test_melee()
	test_cabin_and_shop()
	test_no_forced_scroll()
	test_modes_and_cards()
	test_board_invariants()
	test_hud_touch_layout()
	test_separate_saves()
	test_trail_events_fit_board()
	test_boss_checkpoints()
	print("passed %d, failed %d" % [passed, failed])
	quit(1 if failed > 0 else 0)


func test_penalties() -> void:
	_check(BKRun.relative_penalty("Assault Rifle", ["Assault Rifle"]) == 0.0, "same genre 0%")
	_check(BKRun.relative_penalty("Assault Rifle", ["*"]) == 0.0, "any-genre part 0%")
	_check(BKRun.relative_penalty("Assault Rifle", ["SMG"]) == 0.1, "same family 10% (auto)")
	_check(BKRun.relative_penalty("Assault Rifle", ["Shotgun"]) == 0.3, "cross family 30%")
	_check(BKRun.relative_penalty("Assault Rifle", ["Shotgun", "Sniper"]) == 0.3, "choke on AK 30%")


func test_stats_and_parts() -> void:
	var r := BKRun.new("classic", "ak47")
	var base := r.stats()
	r.fit({"id": "x", "slot": "mag", "name": "Ext", "genres": ["Assault Rifle"], "mods": {"mag": 12}, "tier": 1})
	_check(int(r.stats()["mag"]) == int(base["mag"]) + 12, "same-genre mag +12 with no penalty")
	r.fit({"id": "y", "slot": "barrel", "name": "Choke", "genres": ["Shotgun"], "mods": {"spread": -0.06}, "tier": 1})
	_check(r.stats()["penal"].size() == 1, "cross-genre part recorded as penalized")
	var s := r.stats()
	_check(absf(float(s["spread"]) - (float(base["spread"]) - 0.06 * 0.7)) < 0.0001, "cross-genre mod scaled by 0.7")


func test_rear_edge() -> void:
	var r := BKRun.new("classic", "ak47")
	r.pz = 20.0
	r.last_row = 20
	r.update(0.0)
	_check(r.front == 20, "front follows furthest row")
	_check(r.back_edge() == 14, "keeps 6 rows behind")
	r.pz = 15.0
	r.last_row = 20
	r.update(0.0)
	_check(r.back_edge() == 14, "walking back inside the window keeps the rows")
	r.pz = 14.0
	r.last_row = 15
	r.update(0.0)
	_check(r.back_edge() == 15, "stepping into the 6th row loses it for good")
	_check(r.top_row() == 27, "7 rows ahead of front")


func test_fire_and_kill() -> void:
	var r := BKRun.new("classic", "ak47")
	r.px = 6.5
	r.pz = 5.0
	r.enemies.append({"kind": "pawn", "x": 6, "z": 7, "hp": 1, "interval": 1.0, "timer": 9.0, "atk": 0.0, "flash": 0.0, "dead": false, "id": 1})
	r.facing = PI / 2.0
	r.mouse_t = 0.0
	r.fire()
	_check(r.enemies.is_empty() and r.kills == 1, "pawn one tile up dies to a hit")
	_check(r.mag == 29, "one round used")


func test_melee() -> void:
	var r := BKRun.new("classic", "ak47")
	r.px = 6.5
	r.pz = 5.0
	r.enemies.append({"kind": "pawn", "x": 7, "z": 5, "hp": 2, "interval": 1.0, "timer": 9.0, "atk": 0.0, "flash": 0.0, "dead": false, "id": 1})
	r.mouse_t = 0.0
	r.facing = 0.0
	r.do_melee()
	_check(r.enemies.is_empty(), "melee kills a pawn to the right (3 dmg vs 2 hp)")


func test_cabin_and_shop() -> void:
	var r := BKRun.new("trail", "ak47")
	r.scrap = 0
	r.open_shop({})
	_check(r.state == "shop", "shop opens")
	var ammo_before := r.reserve
	r.choose(r.choices.size() - 1)
	_check(r.reserve == ammo_before, "ammo purchase refused without scrap")
	r.scrap = 50
	r.choose(r.choices.size() - 1)
	_check(r.reserve == ammo_before + 30, "ammo purchase works with scrap")
	r.close_panel()
	_check(r.state == "play", "shop closes")
	r.open_pick({"used": false})
	_check(r.state == "pick", "cabin opens pick panel")
	r.close_panel()
	_check(r.state == "pick", "cabin pick cannot be skipped")
	r.choose(0)
	_check(r.state == "play", "choice closes cabin")


func test_no_forced_scroll() -> void:
	var r := BKRun.new("classic", "ak47")
	r.pz = 10.0
	r.last_row = 10
	r.move = Vector2.ZERO
	var before := r.pz
	for i in 60:
		r.update(0.1)
	_check(absf(r.pz - before) < 0.0001, "standing still: no forward drift")


func test_modes_and_cards() -> void:
	var c := BKModes.config("classic")
	_check(not c["events"] and not c["skill_cards"], "classic has no events or skill cards")
	var t := BKModes.config("trail")
	_check(t["events"] and t["skill_cards"], "trail has events and skill cards")
	_check(BKModes.config("nope")["name"] == "Classic Horde", "unknown mode falls back to classic")

	var r := BKRun.new("trail", "ak47")
	var hp0 := r.max_hp
	var base_reload := float(r.stats()["reload"])
	BKCards.apply(r, BKCards.BOONS[0])          # Steady Hand: crit +0.10
	_check(absf(float(r.stats()["crit"]) - 0.10) < 0.0001, "boon card changes crit")
	BKCards.apply(r, BKCards.BOONS[1])          # Quick Hands: reload -0.4
	_check(absf(float(r.stats()["reload"]) - maxf(0.4, base_reload - 0.4)) < 0.0001, "reload card shortens reload, floor 0.4")
	BKCards.apply(r, BKCards.BOONS[4])          # Tough Coat: +2 max hp
	_check(r.max_hp == hp0 + 2 and r.hp == r.max_hp, "max hp card raises max and current hp")

	var r2 := BKRun.new("trail", "ak47")
	BKCards.apply(r2, BKCards.DRAWBACKS[0])      # Swarm Call: spawn x0.85
	_check(absf(float(r2.enemy_mods["spawn_mult"]) - 0.85) < 0.0001, "drawback changes horde spawn")
	BKCards.apply(r2, BKCards.DRAWBACKS[1])      # Hardened Ranks: +1 hp
	r2.enemies.clear()
	r2._make_enemy("pawn", 0, 3)
	_check(int(r2._make_enemy("pawn", 0, 3)["hp"]) >= 3, "drawback adds horde hit points")

	var r3 := BKRun.new("trail", "ak47")
	r3.open_pick({"used": false})
	_check(r3.choices.size() == 3 and r3.choices[2]["action"] == "pair", "trail cabin offers a card pair")
	r3.choose(2)
	_check(r3.cards.size() == 2, "pair applies boon and drawback")

	var r4 := BKRun.new("classic", "ak47")
	r4.open_pick({"used": false})
	_check(r4.choices[2]["action"] == "part", "classic cabin offers a part, not cards")


func test_board_invariants() -> void:
	# Long random run on the 12-column board: King and horde must stay in bounds,
	# no two pieces may share a tile, and no piece may sit behind the rear edge.
	seed(12345)
	var bad_x := 0
	var bad_row := 0
	var overlap := 0
	var bad_king := 0
	var spawned_cols := {}
	var steps_run := 0
	for ep in 6:
		var mode: String = ["classic", "trail"][ep % 2]
		var r := BKRun.new(mode, "ak47")
		r.firing = true
		for step in 4000:
			if step % 90 == 0:
				r.move = Vector2(randf_range(-1.0, 1.0), randf_range(-1.0, 1.0))
			if r.state == "over":
				break
			if r.state == "pick":
				r.choose(0)
			elif r.state != "play":
				r.close_panel()
			r.update(0.05)
			steps_run += 1
			if r.px < 0.5 or r.px > float(BKData.COLS) - 0.5:
				bad_king += 1
			var seen := {}
			for e in r.enemies:
				if e["dead"]:
					continue
				spawned_cols[e["x"]] = true
				if int(e["x"]) < 0 or int(e["x"]) >= BKData.COLS:
					bad_x += 1
				if int(e["z"]) < r.back_edge() or int(e["z"]) > r.top_row():
					bad_row += 1
				var key := "%d,%d" % [e["x"], e["z"]]
				if seen.has(key):
					overlap += 1
				seen[key] = true
	_check(steps_run > 2000, "invariant run covered %d steps" % steps_run)
	_check(bad_king == 0, "King stays on the 12 columns (%d bad steps)" % bad_king)
	_check(bad_x == 0, "horde never leaves the 12 columns (%d bad)" % bad_x)
	_check(bad_row == 0, "horde stays inside the row window (%d bad)" % bad_row)
	_check(overlap == 0, "no two pieces share a tile (%d overlaps)" % overlap)
	_check(spawned_cols.size() == BKData.COLS, "horde spawns use all 12 columns (%d seen)" % spawned_cols.size())


func test_hud_touch_layout() -> void:
	# Touch buttons and HUD text must not overlap, and everything must stay on screen.
	var M = load("res://scripts/main.gd")
	var touch := {"fire": M.BTN_FIRE, "melee": M.BTN_MELEE, "reload": M.BTN_RELOAD, "interact": M.BTN_INTERACT, "pad": M.JOY_RECT}
	var overlaps := []
	var keys := touch.keys()
	for i in keys.size():
		for j in range(i + 1, keys.size()):
			if touch[keys[i]].intersects(touch[keys[j]]):
				overlaps.append("%s/%s" % [keys[i], keys[j]])
	_check(overlaps.is_empty(), "touch controls do not overlap each other %s" % str(overlaps))
	var on_screen := true
	for k in keys:
		var r: Rect2 = touch[k]
		if r.position.x < 0 or r.position.y < 0 or r.end.x > 928 or r.end.y > 704:
			on_screen = false
	_check(on_screen, "touch controls stay on the 928x704 screen")
	var hud_hits := []
	var hp: Rect2 = M.HP_BAR
	var cards_line := Rect2(M.HUD_X, M.CARDS_Y - 12.0, 190.0, 14.0)
	var reload: Rect2 = M.RELOAD_BAR
	for k in keys:
		if hp.intersects(touch[k]): hud_hits.append("hp/" + k)
		if cards_line.intersects(touch[k]): hud_hits.append("cards/" + k)
		if reload.intersects(touch[k]): hud_hits.append("reload/" + k)
	_check(hud_hits.is_empty(), "HUD bars and card line stay clear of touch controls %s" % str(hud_hits))
	# The parts list is the tallest HUD block before the card line.
	var slots: int = BKRun.new("classic", "ak47").slots.size()
	var parts_bottom: float = 26.0 + 22.0 * 12.0 + 6.0 + 18.0 + 16.0 * float(slots)
	_check(parts_bottom <= M.CARDS_Y, "parts list (%d slots) ends above the card line" % slots)


func test_separate_saves() -> void:
	# Each mode has its own save file; writing one must not change the other.
	var M = load("res://scripts/main.gd").new()
	var pc: String = M.SAVE_PATH % "classic"
	var pt: String = M.SAVE_PATH % "trail"
	_check(pc != pt, "classic and trail use different save files")
	for p in [pc, pt]:
		if FileAccess.file_exists(p):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(p))
	M.best["classic"] = {"best_score": 1234, "best_rows": 20, "runs": 0}
	M.best["trail"] = {"best_score": 99, "best_rows": 3, "runs": 0}
	M._save_best("classic")
	M._save_best("trail")
	var c: Dictionary = M._load_save("classic")
	var t: Dictionary = M._load_save("trail")
	_check(int(c["best_score"]) == 1234 and int(c["runs"]) == 1, "classic save round-trips")
	_check(int(t["best_score"]) == 99 and int(t["runs"]) == 1, "trail save round-trips")
	M.best["classic"] = {"best_score": 5, "best_rows": 1, "runs": 0}
	M._save_best("classic")
	t = M._load_save("trail")
	_check(int(t["best_score"]) == 99, "writing classic leaves the trail save alone")
	for p in [pc, pt]:
		if FileAccess.file_exists(p):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(p))
	M.free()


func test_trail_events_fit_board() -> void:
	# Forest Trail events (cabins and shops) must fit the 12 columns and open when the King reaches them.
	seed(777)
	var r := BKRun.new("trail", "ak47")
	var out_of_bounds := 0
	var cabin_opened := false
	var shop_seen := false
	for i in 1500:
		r.move = Vector2(0, 1)              # walk forward through the rows
		if r.state == "pick":
			r.choose(0)
		elif r.state != "play":
			r.close_panel()
		r.update(0.05)
		for ev in r.events:
			if int(ev["x"]) < 0 or int(ev["x"]) + int(ev["w"]) > BKData.COLS:
				out_of_bounds += 1
			if ev["kind"] == "shop":
				shop_seen = true
		if not cabin_opened:
			for ev in r.events:
				if ev["kind"] == "cabin" and not ev["used"] and int(ev["z"]) >= r.back_edge() and int(ev["z"]) + 1 <= r.top_row():
					r.px = float(ev["x"]) + 0.5
					r.pz = float(ev["z"]) + 0.5
					r.last_row = int(floor(r.pz))
					r._check_events()
					if r.state == "pick":
						cabin_opened = true
					break
	_check(out_of_bounds == 0, "events stay inside the 12 columns (%d bad)" % out_of_bounds)
	_check(cabin_opened, "stepping onto a cabin opens its pick panel")
	_check(shop_seen, "Pawnbroker shops are placed on the trail")


func test_boss_checkpoints() -> void:
	# Forest Trail: a boss piece every BOSS_EVERY rows; clearing it pays a bonus. Classic has none.
	seed(4242)
	var r := BKRun.new("trail", "ak47")
	var bosses_seen := 0
	for i in 2000:
		r.move = Vector2(0, 1)
		if r.state == "pick":
			r.choose(0)
		elif r.state != "play":
			r.close_panel()
		r.update(0.05)
		for e in r.enemies:
			if e.get("boss", false):
				bosses_seen += 1
				break
		if r.front >= 2 * BKRun.BOSS_EVERY:
			break
	_check(bosses_seen > 0, "trail spawns a checkpoint boss once the King passes row %d" % BKRun.BOSS_EVERY)
	_check(r.next_boss > BKRun.BOSS_EVERY, "next checkpoint is scheduled after the first")
	var boss: Dictionary = {}
	for e in r.enemies:
		if e.get("boss", false) and not e["dead"]:
			boss = e
			break
	if boss.is_empty():
		_check(false, "a live boss is available to clear")
	else:
		var before: float = r.points
		var cleared: int = r.bosses_cleared
		r._damage_enemy(boss, 999)
		_check(r.bosses_cleared == cleared + 1, "killing the boss counts as a cleared checkpoint")
		_check(r.points - before >= float(BKRun.BOSS_BONUS), "clearing a boss pays the bonus (%.0f)" % (r.points - before))
	var c := BKRun.new("classic", "ak47")
	for i in 2000:
		c.move = Vector2(0, 1)
		if c.state == "pick" or c.state == "shop" or c.state == "pause":
			c.close_panel()
		c.update(0.05)
		if c.state == "over":
			break
		if c.front >= 2 * BKRun.BOSS_EVERY:
			break
	var classic_boss := false
	for e in c.enemies:
		if e.get("boss", false):
			classic_boss = true
	_check(not classic_boss and c.bosses_cleared == 0, "classic has no checkpoint bosses")
