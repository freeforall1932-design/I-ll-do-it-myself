class_name BKCards
extends RefCounted
## Skill cards. Each card is data: a side, optional stat changes for the King,
## optional changes to the horde (`enemy`), and optional bonus max hit points.
## Cards are offered in pairs: one boon and one drawback, applied together.

const BOONS := [
	{"id": "steady_hand", "name": "Steady Hand", "side": "boon", "stats": {"crit": 0.10}},
	{"id": "quick_hands", "name": "Quick Hands", "side": "boon", "stats": {"reload": -0.4}},
	{"id": "light_feet", "name": "Light Feet", "side": "boon", "stats": {"speed": 0.15}},
	{"id": "long_reach", "name": "Long Reach", "side": "boon", "stats": {"range": 1.0}},
	{"id": "tough_coat", "name": "Tough Coat", "side": "boon", "max_hp": 2},
]

const DRAWBACKS := [
	{"id": "swarm_call", "name": "Swarm Call", "side": "drawback", "enemy": {"spawn_mult": 0.85}},
	{"id": "hardened_ranks", "name": "Hardened Ranks", "side": "drawback", "enemy": {"hp_add": 1}},
	{"id": "quick_march", "name": "Quick March", "side": "drawback", "enemy": {"interval_mult": 0.88}},
]


static func describe(card: Dictionary) -> String:
	var parts: Array = []
	for k in card.get("stats", {}).keys():
		parts.append("%s %+.2f" % [k, float(card["stats"][k])])
	if card.has("max_hp"):
		parts.append("max HP %+d" % int(card["max_hp"]))
	for k in card.get("enemy", {}).keys():
		parts.append("horde %s %s" % [k, str(card["enemy"][k])])
	return ", ".join(parts)


static func random_pair() -> Dictionary:
	var boon: Dictionary = BOONS[randi() % BOONS.size()]
	var drawback: Dictionary = DRAWBACKS[randi() % DRAWBACKS.size()]
	return {"boon": boon, "drawback": drawback}


## Applies one card to the run. `run` is a BKRun.
static func apply(run, card: Dictionary) -> void:
	run.cards.append(card)
	if card.has("max_hp"):
		var add := int(card["max_hp"])
		run.max_hp += add
		run.hp += add
	var em: Dictionary = run.enemy_mods
	for k in card.get("enemy", {}).keys():
		var v = card["enemy"][k]
		match k:
			"hp_add":
				em["hp_add"] = int(em["hp_add"]) + int(v)
			"interval_mult", "spawn_mult":
				em[k] = float(em[k]) * float(v)


static func apply_pair(run, pair: Dictionary) -> void:
	apply(run, pair["boon"])
	apply(run, pair["drawback"])
