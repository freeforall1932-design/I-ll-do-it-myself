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
