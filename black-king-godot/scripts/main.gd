extends Node2D
## Presentation, input and saves. All rules live in run.gd (BKRun).

const TW := 60.0          # tile width
const TH := 44.0          # tile height
const BOARD_W := 720.0    # 12 * 60
const HUD_X := 732.0
const SAVE_PATH := "user://save_%s.json"

var run: BKRun = null
var menu_mode: String = "classic"
var menu_chassis: int = 0
var menu_sel: int = 0
var panel_sel: int = 0
var best: Dictionary = {}
var tex_cache: Dictionary = {}
var touch_move: Dictionary = {}     # index -> true when joystick touch
var touch_ids: Dictionary = {}      # index -> button name
var joy_origin: Vector2 = Vector2.ZERO
var joy_vec: Vector2 = Vector2.ZERO
var kb_move_on: bool = false
var touch_seen: bool = false

const BTN_FIRE := Rect2(760, 470, 150, 70)
const BTN_MELEE := Rect2(760, 548, 70, 56)
const BTN_RELOAD := Rect2(840, 548, 70, 56)
const BTN_INTERACT := Rect2(760, 612, 150, 60)
const JOY_RECT := Rect2(0, 470, 320, 234)
const HP_BAR := Rect2(HUD_X, 6, 180, 8)
const RELOAD_BAR := Rect2(400, 640, 200, 10)
const CARDS_Y := 430.0


func _ready() -> void:
	randomize()
	for mode in ["classic", "trail"]:
		best[mode] = _load_save(mode)
	_go_menu()


# ---------- saves (separate per mode) ----------
func _load_save(mode: String) -> Dictionary:
	var path := SAVE_PATH % mode
	if FileAccess.file_exists(path):
		var parsed = JSON.parse_string(FileAccess.get_file_as_string(path))
		if typeof(parsed) == TYPE_DICTIONARY:
			return parsed
	return {"best_score": 0, "best_rows": 0, "runs": 0}


func _save_best(mode: String) -> void:
	var data: Dictionary = best[mode]
	data["runs"] = int(data.get("runs", 0)) + 1
	var f := FileAccess.open(SAVE_PATH % mode, FileAccess.WRITE)
	if f:
		f.store_string(JSON.stringify(data))


func _record_run() -> void:
	if run == null or run.score_saved:
		return
	run.score_saved = true
	var data: Dictionary = best[run.mode]
	data["best_score"] = maxi(int(data.get("best_score", 0)), run.score())
	data["best_rows"] = maxi(int(data.get("best_rows", 0)), run.front)
	_save_best(run.mode)


# ---------- flow ----------
func _go_menu() -> void:
	run = null
	touch_ids.clear()
	touch_move.clear()
	joy_vec = Vector2.ZERO
	queue_redraw()


func _start() -> void:
	var ids := []
	for c in BKData.CHASSIS:
		ids.append(c["id"])
	run = BKRun.new(menu_mode, ids[menu_chassis])
	panel_sel = 0
	queue_redraw()


func _process(dt: float) -> void:
	if run == null:
		return
	# Keyboard and joystick move the King at their own pace
	var m := Vector2.ZERO
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
		m.x -= 1
	if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
		m.x += 1
	if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
		m.y += 1
	if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
		m.y -= 1
	if m.length() == 0.0:
		m = joy_vec
	run.move = m
	run.firing = Input.is_key_pressed(KEY_SPACE) or Input.is_key_pressed(KEY_ENTER) \
		or Input.is_key_pressed(KEY_KP_ENTER) or Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT) \
		or touch_ids.values().has("fire")
	run.update(dt)
	if run.state == "over":
		_record_run()
	queue_redraw()


func _unhandled_input(event) -> void:
	if run == null:
		_menu_input(event)
		return
	if event is InputEventKey and event.pressed and not event.echo:
		_key(event.keycode)
	elif event is InputEventMouseMotion:
		_aim(event.position)
	elif event is InputEventMouseButton and event.pressed:
		_aim(event.position)
		if run.state != "play":
			_panel_click(event.position)
		elif event.button_index == MOUSE_BUTTON_RIGHT:
			run.do_melee()
	elif event is InputEventScreenTouch:
		_touch(event)
	elif event is InputEventScreenDrag:
		_drag(event)


func _menu_input(event) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		match event.keycode:
			KEY_UP, KEY_W:
				menu_sel = posmod(menu_sel - 1, 3)
			KEY_DOWN, KEY_S:
				menu_sel = posmod(menu_sel + 1, 3)
			KEY_LEFT, KEY_A, KEY_RIGHT, KEY_D:
				_menu_adjust(1 if event.keycode in [KEY_RIGHT, KEY_D] else -1)
			KEY_ENTER, KEY_KP_ENTER, KEY_SPACE:
				_menu_activate()
		queue_redraw()
	elif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		var idx := _menu_hit(event.position)
		if idx >= 0:
			menu_sel = idx
			_menu_activate()
	elif event is InputEventScreenTouch and event.pressed:
		var idx2 := _menu_hit(event.position)
		if idx2 >= 0:
			menu_sel = idx2
			_menu_activate()
		queue_redraw()


func _menu_hit(p: Vector2) -> int:
	for i in 3:
		if Rect2(120, 170 + i * 80, 560, 56).has_point(p):
			return i
	return -1


func _menu_adjust(dir: int) -> void:
	if menu_sel == 0:
		menu_mode = "trail" if menu_mode == "classic" else "classic"
	elif menu_sel == 1:
		menu_chassis = posmod(menu_chassis + dir, BKData.CHASSIS.size())


func _menu_activate() -> void:
	if menu_sel == 0:
		_menu_adjust(1)
	elif menu_sel == 1:
		_menu_adjust(1)
	else:
		_start()


func _key(k: int) -> void:
	if run.state == "over":
		if k == KEY_ENTER or k == KEY_SPACE:
			_choose(0)
		elif k == KEY_ESCAPE:
			_go_menu()
		return
	if run.state == "play":
		match k:
			KEY_R:
				run.reload()
			KEY_F:
				run.do_melee()
			KEY_E:
				run.interact()
			KEY_ESCAPE, KEY_P:
				run.pause()
				panel_sel = 0
			KEY_H:
				run.open_help()
				panel_sel = 0
		queue_redraw()
		return
	# Panel keys
	match k:
		KEY_UP, KEY_W:
			panel_sel = posmod(panel_sel - 1, run.choices.size())
		KEY_DOWN, KEY_S:
			panel_sel = posmod(panel_sel + 1, run.choices.size())
		KEY_ENTER, KEY_KP_ENTER, KEY_SPACE:
			_choose(panel_sel)
		KEY_ESCAPE:
			if run.state == "pick":
				pass
			elif run.state == "pause" or run.state == "help":
				run.close_panel()
			elif run.state == "shop":
				run.close_panel()
		_:
			var n := k - KEY_1
			if n >= 0 and n < run.choices.size():
				_choose(n)
	queue_redraw()


func _choose(i: int) -> void:
	var r := run.choose(i)
	panel_sel = 0
	if r == "menu":
		_go_menu()
	elif r == "restart":
		_start()
	if run != null and run.state == "over":
		_record_run()
	queue_redraw()


func _panel_click(p: Vector2) -> void:
	var rects := _choice_rects()
	for i in rects.size():
		if rects[i].has_point(p):
			_choose(i)
			return


func _choice_rects() -> Array:
	var out := []
	var n := run.choices.size()
	var top := 260.0 + 0.0
	for i in n:
		out.append(Rect2(230, top + i * 60, 468, 50))
	return out


# ---------- aim & touch ----------
func _screen_to_world(p: Vector2) -> Vector2:
	return Vector2(p.x / TW, float(run.top_row() + 1) - p.y / TH)


func _aim(p: Vector2) -> void:
	if run == null or p.x > BOARD_W:
		return
	run.mouse = _screen_to_world(p)
	run.mouse_t = 3.0


func _touch(ev: InputEventScreenTouch) -> void:
	touch_seen = true
	if run == null:
		return
	if ev.pressed:
		if run.state != "play":
			if run.state != "menu":
				_panel_click(ev.position)
			return
		if BTN_FIRE.has_point(ev.position):
			touch_ids[ev.index] = "fire"
		elif BTN_MELEE.has_point(ev.position):
			run.do_melee()
		elif BTN_RELOAD.has_point(ev.position):
			run.reload()
		elif BTN_INTERACT.has_point(ev.position):
			run.interact()
		elif JOY_RECT.has_point(ev.position):
			touch_ids[ev.index] = "joy"
			joy_origin = ev.position
		else:
			_aim(ev.position)
	else:
		touch_ids.erase(ev.index)
		if touch_ids.values().find("joy") == -1:
			joy_vec = Vector2.ZERO
	queue_redraw()


func _drag(ev: InputEventScreenDrag) -> void:
	if run == null:
		return
	if touch_ids.get(ev.index, "") == "joy":
		var d := ev.position - joy_origin
		joy_vec = Vector2.ZERO if d.length() < 12.0 else Vector2(d.x, -d.y).limit_length(1.0)
	else:
		_aim(ev.position)


# ---------- drawing ----------
func _tex(name: String) -> Texture2D:
	if not tex_cache.has(name):
		tex_cache[name] = load(name)
	return tex_cache[name]


func _wy(w: float) -> float:
	## World z -> screen y. Row z spans world z..z+1 and is drawn between _wy(z+1) and _wy(z).
	return float(run.top_row() + 1) * TH - w * TH


func _draw() -> void:
	draw_rect(Rect2(0, 0, 928, 704), Color(0.09, 0.07, 0.07))
	if run == null:
		_draw_menu()
		return
	_draw_board()
	_draw_events()
	for e in run.enemies:
		_draw_piece(e["kind"], "white", float(e["x"]), float(e["z"]), e["flash"] > 0.0)
	_draw_player()
	_draw_fx()
	_draw_hud()
	if run.state != "play":
		_draw_panel()
	if touch_seen:
		_draw_touch()


func _draw_board() -> void:
	var font := ThemeDB.fallback_font
	for r in range(run.back_edge(), run.top_row() + 1):
		var y := _wy(float(r + 1))
		for c in BKData.COLS:
			var dark := (c + r) % 2 == 0
			var col := Color(0.20, 0.17, 0.15) if dark else Color(0.27, 0.23, 0.20)
			draw_rect(Rect2(c * TW, y, TW, TH), col)
		var lab_col := Color(0.6, 0.55, 0.5, 0.6)
		draw_string(font, Vector2(BOARD_W - 46, y + TH - 14), "R%d" % r, HORIZONTAL_ALIGNMENT_LEFT, -1, 12, lab_col)
	# Rear edge line: the row that is lost if the King steps into it again
	var edge_y := _wy(float(run.back_edge()))
	draw_line(Vector2(0, edge_y), Vector2(BOARD_W, edge_y), Color(0.9, 0.3, 0.2, 0.7), 2.0)
	# Front marker
	var fy := _wy(float(run.front + 1))
	draw_line(Vector2(0, fy), Vector2(BOARD_W, fy), Color(0.9, 0.8, 0.3, 0.35), 1.0)


func _draw_piece(kind: String, pal: String, x: float, z: float, hurt: bool) -> void:
	var name := kind + ("_hurt" if hurt else "_" + pal)
	var tex := _tex("res://assets/pieces/%s.png" % name)
	var r := Rect2(x * TW + 4, _wy(z + 1.0) + 2.0, TW - 8, TH - 4)
	if tex:
		draw_texture_rect(tex, r, false)


func _draw_events() -> void:
	for ev in run.events:
		if ev["used"] and ev["kind"] == "cabin":
			continue
		var w := float(ev["w"]) * TW
		var h := float(ev["h"]) * TH
		var r := Rect2(float(ev["x"]) * TW, _wy(float(ev["z"]) + float(ev["h"])), w, h)
		var tex := _tex("res://assets/events/%s.png" % ev["kind"] if ev["kind"] == "cabin" else "res://assets/events/pawnbroker.png")
		if tex:
			draw_texture_rect(tex, r, false)
		if ev["kind"] == "shop" and run.near_shop == ev:
			draw_rect(r, Color(1, 0.9, 0.4, 0.8), false, 2.0)


func _draw_player() -> void:
	var r := Rect2(run.px * TW - (TW - 6) * 0.5, _wy(run.pz) - (TH - 4) * 0.5, TW - 6, TH - 4)
	var hurt := run.hit_flash > 0.0
	var tex := _tex("res://assets/pieces/king_%s.png" % ("hurt" if hurt else "black"))
	if run.invul > 0.0 and int(run.t * 12.0) % 2 == 0:
		return
	if tex:
		draw_texture_rect(tex, r, false)


func _draw_fx() -> void:
	for tr in run.tracers:
		var a := Vector2(float(tr["x1"]) * TW, _wy(float(tr["z1"])))
		var b := Vector2(float(tr["x2"]) * TW, _wy(float(tr["z2"])))
		draw_line(a, b, Color(1, 0.85, 0.4, float(tr["life"]) * 6.0), 3.0)
	if run.swing_t > 0.0:
		var c := Vector2(run.px * TW, _wy(run.pz))
		var rad: float = float(run.melee["reach"]) * TW
		draw_arc(c, rad, run.swing_ang - 0.9, run.swing_ang + 0.9, 16, Color(0.9, 0.9, 0.95, 0.8), 4.0)
	if run.mouse_t > 0.0 and run.state == "play":
		var mp := Vector2(run.mouse.x * TW, _wy(run.mouse.y))
		draw_circle(mp, 4, Color(1, 1, 1, 0.5))


func _draw_hud() -> void:
	var font := ThemeDB.fallback_font
	var s := run.stats()
	var col := Color(0.95, 0.92, 0.86)
	draw_rect(Rect2(HUD_X - 6, 0, 200, 704), Color(0.13, 0.11, 0.10))
	var lines := [
		"%s" % ("FOREST TRAIL" if run.mode == "trail" else "CLASSIC HORDE"),
		"Score  %d" % run.score(),
		"Rows   %d" % run.front,
		"Stage  %d" % run.stage(),
		"Kills  %d" % run.kills,
		"Scrap  %d" % run.scrap,
		"",
		"HP  %d / %d" % [run.hp, run.max_hp],
		"Ammo %d / %d" % [run.mag, run.reserve],
		String(s["name"]),
		"Melee: %s" % run.melee["name"],
		"Combo x%d" % run.combo if run.combo > 1 else "",
	]
	var y := 26.0
	for i in lines.size():
		draw_string(font, Vector2(HUD_X, y), lines[i], HORIZONTAL_ALIGNMENT_LEFT, 190, 15 if i > 0 else 16, col)
		y += 22.0
	# Penalties
	y += 6
	draw_string(font, Vector2(HUD_X, y), "Parts:", HORIZONTAL_ALIGNMENT_LEFT, 190, 13, Color(0.7, 0.7, 0.7))
	y += 18
	for slot in run.slots.keys():
		var p: Dictionary = run.slots[slot]
		var pen := BKRun.relative_penalty(run.chassis["genre"], p["genres"])
		var t := "%s%s" % [p["name"], "" if pen == 0.0 else " (-%d%%)" % roundi(pen * 100.0)]
		draw_string(font, Vector2(HUD_X, y), t, HORIZONTAL_ALIGNMENT_LEFT, 190, 12, Color(0.8, 0.8, 0.75))
		y += 16
	# Message
	if run.msg_t > 0.0:
		draw_string(font, Vector2(20, 26), run.msg, HORIZONTAL_ALIGNMENT_LEFT, 680, 18, Color(1, 0.95, 0.7))
	if run.reload_t > 0.0:
		draw_rect(RELOAD_BAR, Color(0.2, 0.2, 0.2))
		draw_rect(Rect2(RELOAD_BAR.position, Vector2(RELOAD_BAR.size.x * (1.0 - run.reload_t / run.reload_max), RELOAD_BAR.size.y)), Color(0.8, 0.7, 0.3))
	# HP bar sits at the top of the HUD, clear of the touch buttons
	draw_rect(HP_BAR, Color(0.25, 0.1, 0.1))
	draw_rect(Rect2(HP_BAR.position, Vector2(HP_BAR.size.x * float(run.hp) / float(run.max_hp), HP_BAR.size.y)), Color(0.8, 0.2, 0.2))
	# Skill cards taken this run (Forest Trail): count and the latest card, one line
	if not run.cards.is_empty():
		var last: String = String(run.cards[run.cards.size() - 1]["name"])
		draw_string(font, Vector2(HUD_X, CARDS_Y), "Cards %d: %s" % [run.cards.size(), last], HORIZONTAL_ALIGNMENT_LEFT, 190, 12, Color(0.8, 0.8, 0.75))


func _draw_touch() -> void:
	var fnt := ThemeDB.fallback_font
	var c := Color(1, 1, 1, 0.12)
	draw_rect(JOY_RECT, c, false, 2.0)
	draw_rect(BTN_FIRE, c)
	draw_rect(BTN_MELEE, c)
	draw_rect(BTN_RELOAD, c)
	draw_rect(BTN_INTERACT, c)
	draw_string(fnt, BTN_FIRE.position + Vector2(40, 42), "FIRE", HORIZONTAL_ALIGNMENT_LEFT, -1, 18, Color(1, 1, 1, 0.5))
	draw_string(fnt, BTN_MELEE.position + Vector2(10, 34), "MELEE", HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color(1, 1, 1, 0.5))
	draw_string(fnt, BTN_RELOAD.position + Vector2(10, 34), "RELOAD", HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color(1, 1, 1, 0.5))
	draw_string(fnt, BTN_INTERACT.position + Vector2(30, 38), "SHOP (E)", HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Color(1, 1, 1, 0.5))
	draw_string(fnt, Vector2(20, 500), "MOVE", HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Color(1, 1, 1, 0.3))


func _draw_panel() -> void:
	var fnt := ThemeDB.fallback_font
	draw_rect(Rect2(0, 0, 928, 704), Color(0, 0, 0, 0.6))
	draw_rect(Rect2(200, 120, 528, 460), Color(0.16, 0.13, 0.12))
	draw_rect(Rect2(200, 120, 528, 460), Color(0.6, 0.5, 0.4), false, 2.0)
	draw_string(fnt, Vector2(230, 160), run.panel_title, HORIZONTAL_ALIGNMENT_LEFT, 460, 26, Color(1, 0.95, 0.85))
	var body_y := 190.0
	for line in run.panel_body.split("\n"):
		draw_string(fnt, Vector2(230, body_y), line, HORIZONTAL_ALIGNMENT_LEFT, 470, 14, Color(0.85, 0.82, 0.78))
		body_y += 20.0
	var rects := _choice_rects()
	for i in rects.size():
		var r: Rect2 = rects[i]
		var hl := i == panel_sel
		draw_rect(r, Color(0.3, 0.25, 0.2) if hl else Color(0.22, 0.19, 0.17))
		draw_rect(r, Color(0.8, 0.7, 0.5), false, 1.0)
		var ch: Dictionary = run.choices[i]
		draw_string(fnt, r.position + Vector2(12, 22), "%d. %s" % [i + 1, ch["label"]], HORIZONTAL_ALIGNMENT_LEFT, 440, 15, Color(1, 0.95, 0.85))
		if ch["detail"] != "":
			draw_string(fnt, r.position + Vector2(12, 40), ch["detail"], HORIZONTAL_ALIGNMENT_LEFT, 440, 12, Color(0.7, 0.7, 0.65))


func _draw_menu() -> void:
	var fnt := ThemeDB.fallback_font
	draw_string(fnt, Vector2(120, 110), "BLACK KING: SEQUEL", HORIZONTAL_ALIGNMENT_LEFT, -1, 36, Color(1, 0.95, 0.85))
	draw_string(fnt, Vector2(120, 140), "Real-time chess horde. Walk at your own pace.", HORIZONTAL_ALIGNMENT_LEFT, -1, 16, Color(0.7, 0.7, 0.65))
	var labels := [
		"Mode: %s" % ("Forest Trail" if menu_mode == "trail" else "Classic Horde"),
		"Gun: %s" % BKData.CHASSIS[menu_chassis]["name"],
		"START",
	]
	for i in 3:
		var r := Rect2(120, 170 + i * 80, 560, 56)
		draw_rect(r, Color(0.3, 0.25, 0.2) if i == menu_sel else Color(0.2, 0.17, 0.15))
		draw_rect(r, Color(0.8, 0.7, 0.5), false, 1.0)
		draw_string(fnt, r.position + Vector2(18, 36), labels[i], HORIZONTAL_ALIGNMENT_LEFT, 520, 20, Color(1, 0.95, 0.85))
	var y := 430.0
	for mode in ["classic", "trail"]:
		var d: Dictionary = best[mode]
		var t := "%s best: score %d, rows %d" % ["Classic" if mode == "classic" else "Forest Trail", int(d.get("best_score", 0)), int(d.get("best_rows", 0))]
		draw_string(fnt, Vector2(120, y), t, HORIZONTAL_ALIGNMENT_LEFT, -1, 15, Color(0.8, 0.8, 0.75))
		y += 26
	draw_string(fnt, Vector2(120, 540), "WASD/arrows move · Space/click fire · R reload · F/right-click melee · E shop · Esc pause · H help", HORIZONTAL_ALIGNMENT_LEFT, 700, 13, Color(0.6, 0.6, 0.55))
	draw_string(fnt, Vector2(120, 562), "Touch: left pad to walk, buttons on the right. Gun choice and mode are separate saves.", HORIZONTAL_ALIGNMENT_LEFT, 700, 13, Color(0.6, 0.6, 0.55))
