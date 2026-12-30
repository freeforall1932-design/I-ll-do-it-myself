class_name BKModes
extends RefCounted
## Mode configuration. Each mode has its own save file and feature flags.
## Boss checkpoints are declared here but not built yet.

const CONFIG := {
	"classic": {"name": "Classic Horde", "events": false, "skill_cards": false, "boss_checkpoints": false, "save": "classic"},
	"trail": {"name": "Forest Trail", "events": true, "skill_cards": true, "boss_checkpoints": false, "save": "trail"},
}


static func config(id: String) -> Dictionary:
	if CONFIG.has(id):
		return CONFIG[id].duplicate()
	return CONFIG["classic"].duplicate()


static func ids() -> Array:
	return ["classic", "trail"]
