extends SceneTree
## Renders real frames of the main scene with a Forest Trail run that has skill cards.
## Catches script errors in drawing code that the rules tests do not reach.

func _initialize() -> void:
	var scene: Node = load("res://scenes/main.tscn").instantiate()
	root.add_child(scene)
	await process_frame
	scene.menu_mode = "trail"
	scene._start()
	var r = scene.run
	BKCards.apply_pair(r, {"boon": BKCards.BOONS[0], "drawback": BKCards.DRAWBACKS[0]})
	r.reload_t = 0.5
	r.reload_max = 1.0
	for i in 120:
		r.move = Vector2(sin(i * 0.1), cos(i * 0.1))
		r.firing = i % 3 == 0
		await process_frame
	var ok: bool = r.cards.size() == 2 and r.state != ""
	print("draw smoke: frames 120, cards %d, state %s" % [r.cards.size(), r.state])
	quit(0 if ok else 1)
