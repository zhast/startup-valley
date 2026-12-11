class_name RestyleAtmosphere
extends Node2D
## Adds layered depth (woven rugs, foreground Y-sort occluders, lush plants/trees,
## cozy studio/town props, animated 8-dir ambient neighbors, and 4-frame ambient
## animations) to Startup Valley's studio and courtyard without altering collision,
## navigation, or saved layouts.

const RUG_TEAL: Texture2D = preload("res://assets/runtime/office/restyle-props/rug-teal-woven.png")
const RUG_RUNNER: Texture2D = preload("res://assets/runtime/office/restyle-props/rug-warm-runner.png")
const DIVIDER: Texture2D = preload("res://assets/runtime/office/restyle-props/wooden-room-divider.png")
const FIDDLE_FIG: Texture2D = preload("res://assets/runtime/office/restyle-props/tall-fiddle-fig.png")
const MONSTERA: Texture2D = preload("res://assets/runtime/office/restyle-props/potted-monstera-terracotta.png")
const BAMBOO: Texture2D = preload("res://assets/runtime/office/restyle-props/potted-bamboo-planter.png")
const PINE_TRUNK: Texture2D = preload("res://assets/runtime/office/restyle-props/courtyard-pine-tree-trunk.png")
const PINE_CANOPY: Texture2D = preload("res://assets/runtime/office/restyle-props/courtyard-pine-tree-canopy.png")
const MAPLE_TRUNK: Texture2D = preload("res://assets/runtime/office/restyle-props/town-autumn-tree-trunk.png")
const MAPLE_CANOPY: Texture2D = preload("res://assets/runtime/office/restyle-props/town-autumn-tree-canopy.png")

const CAT_BED: Texture2D = preload("res://assets/runtime/office/restyle-props/office-cat-bed.png")
const BEANBAG: Texture2D = preload("res://assets/runtime/office/restyle-props/beanbag-teal.png")
const COAT_RACK: Texture2D = preload("res://assets/runtime/office/restyle-props/coat-rack.png")
const SHIPPING_BOXES: Texture2D = preload("res://assets/runtime/office/restyle-props/shipping-boxes.png")
const SERVER_RACK: Texture2D = preload("res://assets/runtime/office/restyle-props/server-mini-rack.png")
const TIMBER_PILLAR: Texture2D = preload("res://assets/runtime/office/restyle-props/timber-pillar.png")
const WALL_WHITEBOARD: Texture2D = preload("res://assets/runtime/office/restyle-props/wall-whiteboard-sticky.png")
const WALL_POSTER: Texture2D = preload("res://assets/runtime/office/restyle-props/wall-whop-poster.png")
const WALL_SHELF: Texture2D = preload("res://assets/runtime/office/restyle-props/wall-herb-shelf.png")
const CAFE_COUNTER: Texture2D = preload("res://assets/runtime/office/restyle-props/cafe-bar-counter.png")

const TOWN_BENCH: Texture2D = preload("res://assets/runtime/office/restyle-props/town-wooden-bench.png")
const TOWN_NOTICEBOARD: Texture2D = preload("res://assets/runtime/office/restyle-props/town-noticeboard.png")
const TOWN_LANTERN: Texture2D = preload("res://assets/runtime/office/restyle-props/town-stone-lantern.png")
const TOWN_MAILBOX: Texture2D = preload("res://assets/runtime/office/restyle-props/town-mailbox.png")
const TOWN_CRATES: Texture2D = preload("res://assets/runtime/office/restyle-props/town-crate-stack.png")
const TOWN_FLOWERS: Texture2D = preload("res://assets/runtime/office/restyle-props/town-flowerbed-warm.png")
const TOWN_BIRDBATH: Texture2D = preload("res://assets/runtime/office/restyle-props/town-birdbath.png")

const NPC_MARCO: Texture2D = preload("res://assets/runtime/characters/npcs/marco-8dir.png")
const NPC_ELENA: Texture2D = preload("res://assets/runtime/characters/npcs/elena-8dir.png")
const NPC_KENJI: Texture2D = preload("res://assets/runtime/characters/npcs/kenji-8dir.png")
const NPC_PRIYA: Texture2D = preload("res://assets/runtime/characters/npcs/priya-8dir.png")
const NPC_SORA: Texture2D = preload("res://assets/runtime/characters/npcs/sora-8dir.png")
const NPC_DEVON: Texture2D = preload("res://assets/runtime/characters/npcs/devon-8dir.png")
const SHADOW_TEX: Texture2D = preload("res://assets/runtime/effects/character-shadows.png")

const ANIM_STEAM: Texture2D = preload("res://assets/runtime/effects/ambient/coffee-steam-anim.png")
const ANIM_PLANT: Texture2D = preload("res://assets/runtime/effects/ambient/plant-sway-anim.png")
const ANIM_LANTERN: Texture2D = preload("res://assets/runtime/effects/ambient/lantern-glow-anim.png")
const ANIM_MOTES: Texture2D = preload("res://assets/runtime/effects/ambient/sun-motes-anim.png")

var _animated: Array[Dictionary] = []
var _npcs: Array[Dictionary] = []
var _elapsed: float = 0.0

func _ready() -> void:
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST

func clear_decor() -> void:
	_animated.clear()
	_npcs.clear()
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
	for npc: Dictionary in _npcs:
		var holder := npc["holder"] as Node2D
		var sprite := npc["sprite"] as Sprite2D
		if holder == null or sprite == null: continue
		var waypoints: Array = npc["waypoints"]
		var phase: float = float(npc["phase"])
		var row: int = int(npc["facing_row"])
		var moving := false
		if waypoints.size() >= 2:
			var speed: float = float(npc["speed"])
			var target: Vector2 = waypoints[int(npc["wp_idx"])]
			var diff: Vector2 = target - holder.position
			if diff.length() <= maxf(2.0, speed * delta):
				holder.position = target
				npc["pause"] = float(npc["pause"]) + delta
				if float(npc["pause"]) >= 2.2:
					npc["pause"] = 0.0
					npc["wp_idx"] = (int(npc["wp_idx"]) + 1) % waypoints.size()
			else:
				var step := diff.normalized() * speed * delta
				holder.position += step
				moving = true
				row = _dir8_row(diff)
				npc["facing_row"] = row
		holder.z_index = int(holder.position.y)
		var col: int = (int(floor((_elapsed + phase) * 7.0)) % 4) + 2 if moving else IdleBlink.frame(_elapsed + phase)
		sprite.region_rect = Rect2(col * 48, row * 80, 48, 80)

static func _dir8_row(v: Vector2) -> int:
	# 0=S, 1=SE, 2=E, 3=NE, 4=N, 5=NW, 6=W, 7=SW
	var ang := atan2(v.y, v.x) # 0=E, PI/2=S, PI=W, -PI/2=N
	var oct := int(round(ang / (PI / 4.0)))
	match posmod(oct, 8):
		2: return 0 # S
		1: return 1 # SE
		0: return 2 # E
		7: return 3 # NE
		6: return 4 # N
		5: return 5 # NW
		4: return 6 # W
		3: return 7 # SW
	return 0

func _add_rug(tex: Texture2D, pos: Vector2, rug_scale: Vector2 = Vector2.ONE) -> void:
	var s := Sprite2D.new()
	s.texture = tex
	s.position = pos
	s.scale = rug_scale
	s.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	s.z_as_relative = false
	s.z_index = 2
	add_child(s)

func _add_wall_decor(tex: Texture2D, pos: Vector2) -> void:
	var s := Sprite2D.new()
	s.texture = tex
	s.position = pos
	s.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	s.z_as_relative = false
	s.z_index = 4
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

func _add_npc(tex: Texture2D, start_pos: Vector2, facing_row: int = 0, waypoints: Array = [], phase: float = 0.0) -> void:
	var holder := Node2D.new()
	holder.position = start_pos
	holder.z_as_relative = false
	holder.z_index = int(start_pos.y)
	add_child(holder)

	var shadow := Sprite2D.new()
	shadow.texture = SHADOW_TEX
	shadow.region_enabled = true
	shadow.region_rect = Rect2(0, 0, 32, 16)
	shadow.position = Vector2(0, -2)
	shadow.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	holder.add_child(shadow)

	var sprite := Sprite2D.new()
	sprite.texture = tex
	sprite.region_enabled = true
	sprite.region_rect = Rect2(0, facing_row * 80, 48, 80)
	sprite.position = Vector2(0, -32)
	sprite.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	holder.add_child(sprite)

	_npcs.append({
		"holder": holder, "sprite": sprite, "facing_row": facing_row,
		"waypoints": waypoints, "wp_idx": 1 if waypoints.size() >= 2 else 0,
		"speed": 42.0, "pause": 0.0, "phase": phase,
	})

func _build_starter_studio() -> void:
	# Woven teal rug grounding workspaces + warm terracotta entrance runner
	_add_rug(RUG_TEAL, Vector2(520, 392), Vector2(1.75, 1.0))
	_add_rug(RUG_RUNNER, Vector2(512, 624), Vector2(1.0, 0.75))

	# North wall studio decor (cream plaster band y=162)
	_add_wall_decor(WALL_POSTER, Vector2(216, 162))
	_add_wall_decor(WALL_WHITEBOARD, Vector2(512, 162))
	_add_wall_decor(WALL_SHELF, Vector2(822, 162))

	# Cozy lived-in studio props
	_add_occluder(CAT_BED, Vector2(524, 266), Vector2(0, -16), 0)
	_add_occluder(COAT_RACK, Vector2(442, 608), Vector2(0, -36), 4)
	_add_occluder(SHIPPING_BOXES, Vector2(856, 404), Vector2(0, -24), 2)
	_add_occluder(BAMBOO, Vector2(860, 320), Vector2(0, -44), 6)

	# Lush indoor plants & foreground carved wooden railing (walk-behind!)
	_add_occluder(FIDDLE_FIG, Vector2(856, 262), Vector2(0, -44), 4)
	_add_anim(ANIM_PLANT, Vector2(204, 594 - 36), 64, 80, 4, 1.6, 598, 0.0)
	_add_anim(ANIM_PLANT, Vector2(860, 596 - 36), 64, 80, 4, 1.5, 600, 1.1)
	_add_occluder(DIVIDER, Vector2(316, 610), Vector2(0, -20), 6)

	# Ambient animations: rising espresso steam + sunlit dust motes under north windows
	_add_anim(ANIM_STEAM, Vector2(226, 480), 32, 32, 4, 3.0, 560, 0.0)
	_add_anim(ANIM_MOTES, Vector2(340, 270), 96, 96, 4, 1.2, 1200, 0.0)
	_add_anim(ANIM_MOTES, Vector2(692, 270), 96, 96, 4, 1.2, 1200, 1.4)

	# Exterior neighborhood yard: trees, mailbox, flowerbed, warm post lantern
	_add_tree(PINE_TRUNK, PINE_CANOPY, Vector2(74, 240), 72.0)
	_add_tree(MAPLE_TRUNK, MAPLE_CANOPY, Vector2(1038, 250), 80.0)
	_add_tree(PINE_TRUNK, PINE_CANOPY, Vector2(1018, 560), 72.0)
	_add_tree(MAPLE_TRUNK, MAPLE_CANOPY, Vector2(84, 590), 80.0)
	_add_occluder(TOWN_MAILBOX, Vector2(628, 686), Vector2(0, -28), 6)
	_add_occluder(TOWN_FLOWERS, Vector2(290, 684), Vector2(0, -24), 4)
	_add_occluder(TOWN_FLOWERS, Vector2(760, 686), Vector2(0, -24), 4)
	_add_occluder(TOWN_LANTERN, Vector2(362, 684), Vector2(0, -40), 8)
	_add_anim(ANIM_LANTERN, Vector2(362, 620), 48, 48, 4, 1.8, 700, 0.4)

func _build_full_office() -> void:
	# Large woven teal rugs grounding workstation row & collaboration zone + entrance runner
	_add_rug(RUG_TEAL, Vector2(512, 286), Vector2(2.15, 1.05))
	_add_rug(RUG_TEAL, Vector2(400, 504), Vector2(1.25, 1.0))
	_add_rug(RUG_RUNNER, Vector2(576, 646), Vector2(1.15, 0.75))

	# North wall studio decor (cleanly clear of HUD clock and windows!)
	_add_wall_decor(WALL_POSTER, Vector2(76, 56))
	_add_wall_decor(WALL_SHELF, Vector2(330, 54))
	_add_wall_decor(WALL_POSTER, Vector2(803, 56))
	_add_wall_decor(WALL_WHITEBOARD, Vector2(1050, 54))

	# Cozy studio clutter & structural timber depth
	_add_occluder(CAT_BED, Vector2(486, 154), Vector2(0, -16), 0)
	_add_occluder(BEANBAG, Vector2(820, 410), Vector2(0, -20), 2)
	_add_occluder(SERVER_RACK, Vector2(1058, 444), Vector2(0, -32), 4)
	_add_occluder(SHIPPING_BOXES, Vector2(1042, 560), Vector2(0, -24), 2)
	_add_occluder(COAT_RACK, Vector2(492, 648), Vector2(0, -36), 6)
	_add_occluder(CAFE_COUNTER, Vector2(246, 166), Vector2(0, -28), 2)
	_add_occluder(BAMBOO, Vector2(82, 466), Vector2(0, -44), 6)
	_add_occluder(TIMBER_PILLAR, Vector2(158, 654), Vector2(0, -44), 10)
	_add_occluder(TIMBER_PILLAR, Vector2(972, 654), Vector2(0, -44), 10)

	# Lush corner indoor plants & swaying monsteras with Y-sort depth
	_add_occluder(FIDDLE_FIG, Vector2(76, 300), Vector2(0, -44), 4)
	_add_occluder(FIDDLE_FIG, Vector2(1070, 240), Vector2(0, -44), 4)
	_add_anim(ANIM_PLANT, Vector2(78, 628 - 36), 64, 80, 4, 1.6, 632, 0.2)
	_add_anim(ANIM_PLANT, Vector2(1066, 628 - 36), 64, 80, 4, 1.5, 632, 1.3)
	_add_occluder(MONSTERA, Vector2(726, 642), Vector2(0, -36), 6)

	# Carved wooden foreground room-divider railings along south foreground (walk-behind!)
	_add_occluder(DIVIDER, Vector2(256, 654), Vector2(0, -20), 8)
	_add_occluder(DIVIDER, Vector2(416, 654), Vector2(0, -20), 8)
	_add_occluder(DIVIDER, Vector2(876, 654), Vector2(0, -20), 8)

	# Ambient visiting specialists (Kenji by the mini server rack, Priya near the archive, Sora by whiteboard)
	_add_npc(NPC_KENJI, Vector2(1010, 466), 7, [], 0.3)
	_add_npc(NPC_PRIYA, Vector2(198, 392), 1, [], 1.7)
	_add_npc(NPC_SORA, Vector2(762, 166), 0, [], 2.9)

	# Ambient animations: rising espresso steam + sunlit dust motes + warm brass lamp halos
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

	# Rich neighborhood town props (zero overlap, clean path framing!)
	_add_occluder(TOWN_BENCH, Vector2(344, 246), Vector2(0, -24), 2)
	_add_occluder(TOWN_NOTICEBOARD, Vector2(666, 234), Vector2(0, -40), 4)
	_add_occluder(TOWN_BIRDBATH, Vector2(316, 444), Vector2(0, -24), 4)
	_add_occluder(TOWN_CRATES, Vector2(780, 344), Vector2(0, -28), 2)
	_add_occluder(TOWN_MAILBOX, Vector2(616, 594), Vector2(0, -28), 6)
	_add_occluder(TOWN_FLOWERS, Vector2(316, 566), Vector2(0, -22), 2)
	_add_occluder(TOWN_FLOWERS, Vector2(656, 524), Vector2(0, -22), 2)
	_add_occluder(TOWN_FLOWERS, Vector2(486, 212), Vector2(0, -22), 2)
	_add_occluder(TOWN_LANTERN, Vector2(442, 608), Vector2(0, -40), 10)
	_add_occluder(TOWN_LANTERN, Vector2(574, 608), Vector2(0, -40), 10)
	_add_occluder(TOWN_LANTERN, Vector2(414, 392), Vector2(0, -40), 6)

	# Cozy potted fiddle-leaf fig & bamboo framing courtyard edges
	_add_occluder(FIDDLE_FIG, Vector2(384, 620), Vector2(0, -44), 10)
	_add_occluder(BAMBOO, Vector2(742, 444), Vector2(0, -44), 6)

	# Live animated 8-direction neighborhood NPCs strolling & chatting clearly in the courtyard!
	_add_npc(NPC_MARCO, Vector2(386, 294), 0, [Vector2(386, 294), Vector2(436, 294)], 0.0)
	_add_npc(NPC_ELENA, Vector2(376, 492), 2, [Vector2(376, 492), Vector2(444, 492)], 1.2)
	_add_npc(NPC_DEVON, Vector2(708, 360), 7, [Vector2(708, 360), Vector2(708, 434)], 2.4)

	# Ambient animations: rising coffee steam + warm breathing lantern halos + swaying plant
	_add_anim(ANIM_STEAM, Vector2(560, 286), 32, 32, 4, 2.8, 360, 0.3)
	_add_anim(ANIM_PLANT, Vector2(298, 340), 64, 80, 4, 1.5, 380, 0.0)
	_add_anim(ANIM_LANTERN, Vector2(442, 546), 48, 48, 4, 1.8, 640, 0.0)
	_add_anim(ANIM_LANTERN, Vector2(574, 546), 48, 48, 4, 1.8, 640, 1.1)
	_add_anim(ANIM_LANTERN, Vector2(414, 330), 48, 48, 4, 1.8, 400, 0.6)
