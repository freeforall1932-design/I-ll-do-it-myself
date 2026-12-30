extends SceneTree
## Headless smoke run: random play in both modes. Run:
## godot --headless --path . -s res://tests/smoke_sim.gd

func _initialize() -> void:
	seed(7)
	var fails := 0
	for mode in ["classic", "trail"]:
		for run_i in 3:
			var r := BKRun.new(mode, "ak47")
			r.rear = -6
			for f in 6000:
				if r.state == "play":
					r.move = Vector2(randf_range(-1, 1), randf_range(-0.2, 1)).limit_length(1.0)
					r.firing = randf() < 0.6
					if randf() < 0.01:
						r.do_melee()
					if randf() < 0.02:
						r.interact()
					r.update(1.0 / 60.0)
				else:
					r.choose(0)  # auto-accept panels so play continues
				if r.state == "over":
					break
			# invariants
			if r.hp < 0 or r.front < 0 or r.top_row() != r.front + 7:
				fails += 1
				print("invariant broke: ", mode)
			for e in r.enemies:
				if int(e["z"]) < r.back_edge() or int(e["x"]) < 0 or int(e["x"]) >= BKData.COLS:
					fails += 1
					print("enemy out of bounds: ", e)
					break
			print("%s run %d: rows %d kills %d score %d state %s" % [mode, run_i, r.front, r.kills, r.score(), r.state])
	print("smoke failures: ", fails)
	quit(1 if fails > 0 else 0)
