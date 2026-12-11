class_name RestyleAtmosphere
extends Node2D
## Adds layered depth (woven rugs, foreground Y-sort occluders, lush plants/trees,
## and gentle 4-frame ambient animations) to Startup Valley's studio and courtyard
## without altering collision, navigation, or saved layouts.

const RUG_TEAL: Texture2D = preload("res://assets/runtime/office/restyle-props/rug-teal-woven.png")
const RUG_RUNNER: Texture2D = preload("res://assets/runtime/office/restyle-props/rug-warm-runner.png")
const DIVIDER: Texture2D = preload("res://assets/runtime/office/restyle-props/wooden-room-divider.png")
const FIDDLE_FIG: Texture2D = preload("res://assets/runtime/office/restyle-props/tall-fiddle-fig.png")
const MONSTERA: Texture2D = preload("res://assets/runtime/office/restyle-props/potted-monstera-terracotta.png")
const PINE_TRUNK: Texture2D = preload("res://assets/runtime/office/restyle-props/courtyard-pine-tree-trunk.png")
const PINE_CANOPY: Texture2D = preload("res://assets/runtime/office/restyle-props/courtyard-pine-tree-canopy.png")
const MAPLE_TRUNK: Texture2D = preload("res://assets/runtime/office/restyle-props/town-autumn-tree-trunk.png")
const MAPLE_CANOPY: Texture2D = preload("res://assets/runtime/office/restyle-props/town-autumn-tree-canopy.png")
const ANIM_STEAM: Texture2D = preload("res://assets/runtime/effects/ambient/coffee-steam-anim.png")
const ANIM_PLANT: Texture2D = preload("res://assets/runtime/effects/ambient/plant-sway-anim.png")
const ANIM_LANTERN: Texture2D = preload("res://assets/runtime/effects/ambient/lantern-glow-anim.png")
const ANIM_MOTES: Texture2D = preload("res://assets/runtime/effects/ambient/sun-motes-anim.png")

var _animated: Array[Dictionary] = []
var _elapsed: float = 0.0

func _ready() -> void:
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST

func clear_decor() -> void:
	_animated.clear()
	for child: Node in get_children():
		remove_child(child)
		child.queue_free()

func configure_office(layout_id: String) -> void:
	clear_decor()
	if layout_id == "starter-cottage-v1":
		_build_starter_studio()
	else:
		_build_full_office()

func configure_courtyard() -> void:
	clear_decor()
	_build_courtyard()

func _process(delta: float) -> void:
	_elapsed += delta
	for item: Dictionary in _animated:
		var sprite := item["sprite"] as Sprite2D
		if sprite == null: continue
		var fps: float = float(item["fps"])
		var frames: int = int(item["frames"])
		var fw: int = int(item["fw"])
		var fh: int = int(item["fh"])
		var phase: float = float(item["phase"])
		var idx: int = int(floor((_elapsed + phase) * fps)) % frames
		sprite.region_rect = Rect2(idx * fw, 0, fw, fh)

func _add_rug(tex: Texture2D, pos: Vector2, rug_scale: Vector2 = Vector2.ONE) -> void:
	var s := Sprite2D.new()
	s.texture = tex
	s.position = pos
	s.scale = rug_scale
	s.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	s.z_as_relative = false
	s.z_index = 2
	add_child(s)

func _add_occluder(tex: Texture2D, foot_pos: Vector2, anchor_offset: Vector2, z_bias: int = 0) -> Sprite2D:
	var s := Sprite2D.new()
	s.texture = tex
	s.position = foot_pos + anchor_offset
	s.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	s.z_as_relative = false
	s.z_index = int(foot_pos.y) + z_bias
	add_child(s)
	return s

func _add_tree(trunk_tex: Texture2D, canopy_tex: Texture2D, foot_pos: Vector2, half_h: float) -> void:
	# Trunk sorts at foot Y; canopy sorts ahead (+44) so characters walk cleanly behind foliage!
	_add_occluder(trunk_tex, foot_pos, Vector2(0, -half_h + 4.0), -2)
	_add_occluder(canopy_tex, foot_pos, Vector2(0, -half_h + 4.0), 44)

func _add_anim(tex: Texture2D, pos: Vector2, fw: int, fh: int, frames: int, fps: float, z: int, phase: float = 0.0) -> Sprite2D:
	var s := Sprite2D.new()
	s.texture = tex
	s.position = pos
	s.region_enabled = true
	s.region_rect = Rect2(0, 0, fw, fh)
	s.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	s.z_as_relative = false
	s.z_index = z
	add_child(s)
	_animated.append({"sprite": s, "fw": fw, "fh": fh, "frames": frames, "fps": fps, "phase": phase})
	return s

func _build_starter_studio() -> void:
	# Cozy woven teal rug grounding the workstation area & warm runner near the south entry
	_add_rug(RUG_TEAL, Vector2(520, 392), Vector2(1.75, 1.0))
	_add_rug(RUG_RUNNER, Vector2(512, 624), Vector2(1.0, 0.75))

	# Lush indoor plants in studio corners (true Y-sort walk-behind!)
	_add_occluder(FIDDLE_FIG, Vector2(856, 280), Vector2(0, -44), 4)
	_add_anim(ANIM_PLANT, Vector2(204, 594 - 36), 64, 80, 4, 1.6, 598, 0.0)
	_add_anim(ANIM_PLANT, Vector2(860, 596 - 36), 64, 80, 4, 1.5, 600, 1.1)

	# Carved wooden foreground room-divider railing on the south-left floor (clear of chairs, walk-behind!)
	_add_occluder(DIVIDER, Vector2(316, 610), Vector2(0, -20), 6)

	# Ambient animations: rising espresso steam + sunlit dust motes under both north windows
	_add_anim(ANIM_STEAM, Vector2(226, 480), 32, 32, 4, 3.0, 560, 0.0)
	_add_anim(ANIM_MOTES, Vector2(340, 270), 96, 96, 4, 1.2, 1200, 0.0)
	_add_anim(ANIM_MOTES, Vector2(692, 270), 96, 96, 4, 1.2, 1200, 1.4)

	# Lush outer village yard trees framing the starter cottage exterior!
	_add_tree(PINE_TRUNK, PINE_CANOPY, Vector2(74, 240), 72.0)
	_add_tree(MAPLE_TRUNK, MAPLE_CANOPY, Vector2(1038, 250), 80.0)
	_add_tree(PINE_TRUNK, PINE_CANOPY, Vector2(1018, 560), 72.0)
	_add_tree(MAPLE_TRUNK, MAPLE_CANOPY, Vector2(84, 590), 80.0)

func _build_full_office() -> void:
	# Large woven teal rugs anchoring the main workstation row and collaboration area
	_add_rug(RUG_TEAL, Vector2(512, 286), Vector2(2.15, 1.05))
	_add_rug(RUG_TEAL, Vector2(400, 504), Vector2(1.25, 1.0))
	_add_rug(RUG_RUNNER, Vector2(576, 646), Vector2(1.15, 0.75))

	# Lush corner indoor plants & swaying monsteras with Y-sort depth
	_add_occluder(FIDDLE_FIG, Vector2(76, 300), Vector2(0, -44), 4)
	_add_occluder(FIDDLE_FIG, Vector2(1070, 240), Vector2(0, -44), 4)
	_add_anim(ANIM_PLANT, Vector2(78, 628 - 36), 64, 80, 4, 1.6, 632, 0.2)
	_add_anim(ANIM_PLANT, Vector2(1066, 628 - 36), 64, 80, 4, 1.5, 632, 1.3)
	_add_occluder(MONSTERA, Vector2(726, 642), Vector2(0, -36), 6)

	# Carved wooden foreground room-divider railings along the south studio foreground (walk-behind!)
	_add_occluder(DIVIDER, Vector2(256, 654), Vector2(0, -20), 8)
	_add_occluder(DIVIDER, Vector2(416, 654), Vector2(0, -20), 8)
	_add_occluder(DIVIDER, Vector2(876, 654), Vector2(0, -20), 8)

	# Ambient animations: rising coffee steam at espresso bar + sunlit dust motes under north windows + lamp halos
	_add_anim(ANIM_STEAM, Vector2(126, 166), 32, 32, 4, 3.0, 260, 0.0)
	_add_anim(ANIM_MOTES, Vector2(214, 172), 96, 96, 4, 1.2, 1200, 0.0)
	_add_anim(ANIM_MOTES, Vector2(916, 172), 96, 96, 4, 1.2, 1200, 1.6)
	_add_anim(ANIM_LANTERN, Vector2(304, 240), 48, 48, 4, 1.8, 320, 0.0)
	_add_anim(ANIM_LANTERN, Vector2(624, 240), 48, 48, 4, 1.8, 320, 0.9)
	_add_anim(ANIM_LANTERN, Vector2(912, 232), 48, 48, 4, 1.8, 320, 1.7)

func _build_courtyard() -> void:
	# Lush coastal pine & golden autumn maple trees framing the courtyard perimeter cleanly!
	_add_tree(PINE_TRUNK, PINE_CANOPY, Vector2(210, 210), 72.0)
	_add_tree(MAPLE_TRUNK, MAPLE_CANOPY, Vector2(790, 216), 80.0)
	_add_tree(PINE_TRUNK, PINE_CANOPY, Vector2(68, 440), 72.0)
	_add_tree(MAPLE_TRUNK, MAPLE_CANOPY, Vector2(972, 470), 80.0)
	_add_tree(PINE_TRUNK, PINE_CANOPY, Vector2(236, 566), 72.0)
	_add_tree(MAPLE_TRUNK, MAPLE_CANOPY, Vector2(780, 566), 80.0)

	# Cozy potted fiddle-leaf figs flanking the courtyard entrance gate
	_add_occluder(FIDDLE_FIG, Vector2(442, 622), Vector2(0, -44), 10)
	_add_occluder(FIDDLE_FIG, Vector2(582, 622), Vector2(0, -44), 10)

	# Swaying plants & curling coffee steam above the courtyard cafe table
	_add_anim(ANIM_STEAM, Vector2(560, 286), 32, 32, 4, 2.8, 360, 0.3)
	_add_anim(ANIM_PLANT, Vector2(336, 330), 64, 80, 4, 1.5, 370, 0.0)
	_add_anim(ANIM_PLANT, Vector2(740, 396), 64, 80, 4, 1.4, 436, 1.2)
	_add_anim(ANIM_LANTERN, Vector2(442, 600), 48, 48, 4, 1.8, 640, 0.0)
	_add_anim(ANIM_LANTERN, Vector2(582, 600), 48, 48, 4, 1.8, 640, 1.1)
