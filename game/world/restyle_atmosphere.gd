class_name RestyleAtmosphere
extends Node2D
## Adds layered depth (woven rugs, foreground Y-sort occluders, lush plants/trees,
## cozy studio/town props, exterior cottage eaves, koi pond, organic terrain details,
## lightweight obstacle collisions, animated 8-dir ambient neighbors with clickable
## cozy barks, and 4-frame ambient animations) to Startup Valley.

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
const TOWN_POND: Texture2D = preload("res://assets/runtime/office/restyle-props/town-koi-pond.png")
const TOWN_BRIDGE: Texture2D = preload("res://assets/runtime/office/restyle-props/town-wooden-bridge.png")
const TOWN_BISTRO: Texture2D = preload("res://assets/runtime/office/restyle-props/town-bistro-umbrella.png")
const TOWN_LAVENDER: Texture2D = preload("res://assets/runtime/office/restyle-props/town-lavender-planter.png")

const TERRAIN_STEPS: Texture2D = preload("res://assets/runtime/office/restyle-props/terrain-stepping-stones.png")
const TERRAIN_DIRT: Texture2D = preload("res://assets/runtime/office/restyle-props/terrain-dirt-patch.png")
const TERRAIN_BOULDER: Texture2D = preload("res://assets/runtime/office/restyle-props/terrain-moss-boulder.png")
const TERRAIN_FLOWER_ROCK: Texture2D = preload("res://assets/runtime/office/restyle-props/terrain-flower-rock.png")
const TERRAIN_LEAVES: Texture2D = preload("res://assets/runtime/office/restyle-props/terrain-autumn-leaves.png")
const TERRAIN_CLOVER: Texture2D = preload("res://assets/runtime/office/restyle-props/terrain-clover-tuft.png")

const COTTAGE_EAVE: Texture2D = preload("res://assets/runtime/office/restyle-props/cottage-shingle-eave.png")
const COTTAGE_FOUNDATION: Texture2D = preload("res://assets/runtime/office/restyle-props/cottage-stone-foundation.png")
const COTTAGE_LANTERN: Texture2D = preload("res://assets/runtime/office/restyle-props/cottage-porch-lantern.png")
const COTTAGE_SIGN: Texture2D = preload("res://assets/runtime/office/restyle-props/cottage-open-sign.png")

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
const ANIM_POND: Texture2D = preload("res://assets/runtime/effects/ambient/pond-shimmer-anim.png")

const NPC_BARKS: Dictionary = {
	"kenji": [
		"Kenji: Server rack's purring—zero flaky builds today.",
		"Kenji: Migrated the studio ledger to SQLite. So snappy.",
		"Kenji: Ship small, test twice, grab espresso."
	],
	"priya": [
		"Priya: Runway looks cozy—even with the fancy roast.",
		"Priya: Every TownSquare launch starts with a tidy checklist.",
		"Priya: Cash flow is green and the studio cat approves."
	],
	"sora": [
		"Sora: Comparing three sage greens for our release banner.",
		"Sora: Handcrafted pixels beat corporate templates every time.",
		"Sora: Morning light through these windows is chef's kiss."
	],
	"marco": [
		"Marco: Fresh pour-over waiting whenever your team ships!",
		"Marco: Koi pond's calm today—good omen for release week.",
		"Marco: Saved the sunny bistro table for your break."
	],
	"elena": [
		"Elena: My indie shop down the lane just crossed 100 fans!",
		"Elena: Love what you did with the new cottage shingles.",
		"Elena: Nothing beats a courtyard stroll after squashing a bug."
	],
	"devon": [
		"Devon: Delivered three crates of merch across TownSquare!",
		"Devon: Check the noticeboard—village market day is soon.",
		"Devon: Fastest courier this side of the wooden footbridge."
	]
}

class NpcBarkBubble extends Node2D:
	var text: String = ""
	var box_size: Vector2 = Vector2(180, 28)

	func set_bark(line: String) -> void:
		text = line
		var font := GameFonts.BODY
		var sz := font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, GameFonts.BODY_META)
		box_size = Vector2(clampf(sz.x + 22.0, 96.0, 320.0), 30.0)
		queue_redraw()

	func _draw() -> void:
		if text.is_empty(): return
		var rect := Rect2(Vector2(-box_size.x * 0.5, -box_size.y - 10.0), box_size)
		WorldCalloutSkin.draw(self, rect, Vector2(0, 6))
		var font := GameFonts.BODY
		var baseline_y := rect.position.y + floorf((rect.size.y - font.get_height(GameFonts.BODY_META)) * 0.5) + ceilf(font.get_ascent(GameFonts.BODY_META)) - 1.0
		draw_string(font, Vector2(rect.position.x + 10.0, baseline_y), text, HORIZONTAL_ALIGNMENT_LEFT, rect.size.x - 20.0, GameFonts.BODY_META, CozyUI.INK)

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

func trigger_npc_bark(npc_id: String) -> String:
	for npc: Dictionary in _npcs:
		if str(npc.get("id", "")) == npc_id:
			var lines: Array = NPC_BARKS.get(npc_id, [])
			if lines.is_empty(): return ""
			var idx: int = int(npc.get("bark_idx", 0)) % lines.size()
			var line := str(lines[idx])
			npc["bark_idx"] = (idx + 1) % lines.size()
			npc["bark_timer"] = 3.8
			npc["facing_row"] = 0
			var bubble := npc.get("bubble") as NpcBarkBubble
			if bubble != null:
				bubble.set_bark(line)
				bubble.visible = true
			return line
	return ""

func _unhandled_input(event: InputEvent) -> void:
	if not is_visible_in_tree(): return
	if event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_LEFT and mb.pressed:
			var world_pt := get_global_mouse_position()
			for npc: Dictionary in _npcs:
				var holder := npc["holder"] as Node2D
				if holder == null: continue
				var center := holder.global_position + Vector2(0, -30)
				if center.distance_to(world_pt) <= 28.0:
					trigger_npc_bark(str(npc.get("id", "")))
					get_viewport().set_input_as_handled()
					return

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
		var bark_timer := float(npc.get("bark_timer", 0.0))
		if bark_timer > 0.0:
			bark_timer = maxf(0.0, bark_timer - delta)
			npc["bark_timer"] = bark_timer
			var bubble := npc.get("bubble") as NpcBarkBubble
			if bubble != null:
				bubble.visible = bark_timer > 0.0
				bubble.modulate.a = clampf(bark_timer * 2.0, 0.0, 1.0)
		var waypoints: Array = npc["waypoints"]
		var phase: float = float(npc["phase"])
		var row: int = int(npc["facing_row"])
		var moving := false
		if waypoints.size() >= 2 and bark_timer <= 0.0:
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
	var ang := atan2(v.y, v.x)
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

func _add_obstacle_collider(foot_pos: Vector2, box_size: Vector2) -> void:
	var body := StaticBody2D.new()
	body.position = foot_pos
	body.collision_layer = 1
	body.collision_mask = 0
	var shape := RectangleShape2D.new()
	shape.size = box_size
	var col := CollisionShape2D.new()
	col.shape = shape
	body.add_child(col)
	add_child(body)

func _add_ground_decal(tex: Texture2D, pos: Vector2, decal_scale: Vector2 = Vector2.ONE, z: int = 2) -> Sprite2D:
	var s := Sprite2D.new()
	s.texture = tex
	s.position = pos
	s.scale = decal_scale
	s.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	s.z_as_relative = false
	s.z_index = z
	add_child(s)
	return s

func _add_rug(tex: Texture2D, pos: Vector2, rug_scale: Vector2 = Vector2.ONE) -> void:
	_add_ground_decal(tex, pos, rug_scale, 2)

func _add_wall_decor(tex: Texture2D, pos: Vector2, z: int = 4, decor_scale: Vector2 = Vector2.ONE) -> Sprite2D:
	var s := Sprite2D.new()
	s.texture = tex
	s.position = pos
	s.scale = decor_scale
	s.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	s.z_as_relative = false
	s.z_index = z
	add_child(s)
	return s

func _add_prop_shadow(foot_pos: Vector2, width_px: float) -> void:
	var sh := Sprite2D.new()
	sh.texture = SHADOW_TEX
	sh.region_enabled = true
	sh.region_rect = Rect2(0, 0, 32, 16)
	sh.position = foot_pos + Vector2(0, 1)
	var sx := clampf(width_px / 30.0, 0.7, 3.6)
	sh.scale = Vector2(sx, clampf(sx * 0.55, 0.65, 1.45))
	sh.modulate = Color(1.0, 1.0, 1.0, 0.55)
	sh.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	sh.z_as_relative = false
	sh.z_index = 3
	add_child(sh)

func _add_occluder(tex: Texture2D, foot_pos: Vector2, anchor_offset: Vector2, z_bias: int = 0, with_shadow: bool = true, prop_scale: Vector2 = Vector2.ONE) -> Sprite2D:
	if with_shadow and tex != null:
		_add_prop_shadow(foot_pos, float(tex.get_width()) * prop_scale.x * 0.78)
	var s := Sprite2D.new()
	s.texture = tex
	s.position = foot_pos + anchor_offset
	s.scale = prop_scale
	s.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	s.z_as_relative = false
	s.z_index = int(foot_pos.y) + z_bias
	add_child(s)
	return s

func _add_tree(trunk_tex: Texture2D, canopy_tex: Texture2D, foot_pos: Vector2, half_h: float) -> void:
	_add_prop_shadow(foot_pos + Vector2(0, 4), 84.0)
	_add_occluder(trunk_tex, foot_pos, Vector2(0, -half_h + 4.0), -2, false)
	_add_occluder(canopy_tex, foot_pos, Vector2(0, -half_h + 4.0), 44, false)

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

func _add_npc(npc_id: String, tex: Texture2D, start_pos: Vector2, facing_row: int = 0, waypoints: Array = [], phase: float = 0.0) -> void:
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

	var bubble := NpcBarkBubble.new()
	bubble.position = Vector2(0, -72)
	bubble.z_as_relative = false
	bubble.z_index = 950
	bubble.visible = false
	holder.add_child(bubble)

	_npcs.append({
		"id": npc_id, "holder": holder, "sprite": sprite, "bubble": bubble,
		"facing_row": facing_row, "waypoints": waypoints,
		"wp_idx": 1 if waypoints.size() >= 2 else 0,
		"speed": 42.0, "pause": 0.0, "phase": phase,
		"bark_idx": 0, "bark_timer": 0.0,
	})

func _build_starter_studio() -> void:
	# Overhanging scalloped slate-blue shingled cottage roof eaves edge-to-edge across north crest
	_add_wall_decor(COTTAGE_EAVE, Vector2(266, 108), 85, Vector2(1.04, 0.92))
	_add_wall_decor(COTTAGE_EAVE, Vector2(526, 108), 85, Vector2(1.04, 0.92))
	_add_wall_decor(COTTAGE_EAVE, Vector2(786, 108), 85, Vector2(1.04, 0.92))

	# Weathered mossy stone cottage foundation skirting along south wall flanking the front steps
	_add_wall_decor(COTTAGE_FOUNDATION, Vector2(272, 650), 625, Vector2(1.05, 0.95))
	_add_wall_decor(COTTAGE_FOUNDATION, Vector2(768, 650), 625, Vector2(1.05, 0.95))

	# Porch hanging amber lanterns & cozy wooden OPEN sign framing the front cottage doorway
	_add_wall_decor(COTTAGE_LANTERN, Vector2(414, 622), 680)
	_add_wall_decor(COTTAGE_LANTERN, Vector2(598, 622), 680)
	_add_anim(ANIM_LANTERN, Vector2(414, 628), 48, 48, 4, 1.8, 690, 0.2)
	_add_anim(ANIM_LANTERN, Vector2(598, 628), 48, 48, 4, 1.8, 690, 1.1)
	_add_wall_decor(COTTAGE_SIGN, Vector2(414, 656), 682)

	# Woven teal rug grounding workspaces + warm terracotta entrance runner
	_add_rug(RUG_TEAL, Vector2(520, 392), Vector2(1.75, 1.0))
	_add_rug(RUG_RUNNER, Vector2(512, 624), Vector2(1.0, 0.75))

	# North wall studio decor (cream plaster band y=162)
	_add_wall_decor(WALL_POSTER, Vector2(216, 162))
	_add_wall_decor(WALL_WHITEBOARD, Vector2(512, 162))
	_add_wall_decor(WALL_SHELF, Vector2(822, 162))

	# Cozy lived-in studio props with grounded drop shadows
	_add_occluder(CAT_BED, Vector2(524, 266), Vector2(0, -16), 0)
	_add_occluder(COAT_RACK, Vector2(442, 608), Vector2(0, -36), 4)
	_add_occluder(SHIPPING_BOXES, Vector2(856, 404), Vector2(0, -24), 2)
	_add_occluder(BAMBOO, Vector2(860, 320), Vector2(0, -44), 6)

	# Lush indoor plants & foreground carved wooden railing (walk-behind!)
	_add_occluder(FIDDLE_FIG, Vector2(856, 262), Vector2(0, -44), 4)
	_add_prop_shadow(Vector2(204, 594), 48.0)
	_add_anim(ANIM_PLANT, Vector2(204, 594 - 36), 64, 80, 4, 1.6, 598, 0.0)
	_add_prop_shadow(Vector2(860, 596), 48.0)
	_add_anim(ANIM_PLANT, Vector2(860, 596 - 36), 64, 80, 4, 1.5, 600, 1.1)
	_add_occluder(DIVIDER, Vector2(316, 610), Vector2(0, -20), 6)

	# Ambient animations: rising espresso steam + sunlit dust motes under north windows
	_add_anim(ANIM_STEAM, Vector2(226, 480), 32, 32, 4, 3.0, 560, 0.0)
	_add_anim(ANIM_MOTES, Vector2(340, 270), 96, 96, 4, 1.2, 1200, 0.0)
	_add_anim(ANIM_MOTES, Vector2(692, 270), 96, 96, 4, 1.2, 1200, 1.4)

	# Organic exterior yard ground details
	_add_ground_decal(TERRAIN_DIRT, Vector2(512, 704), Vector2(1.5, 0.9), 2)
	_add_ground_decal(TERRAIN_STEPS, Vector2(448, 698), Vector2.ONE, 3)
	_add_ground_decal(TERRAIN_DIRT, Vector2(1014, 396), Vector2(1.1, 1.1), 2)
	_add_ground_decal(TERRAIN_LEAVES, Vector2(1038, 274), Vector2.ONE, 3)
	_add_ground_decal(TERRAIN_LEAVES, Vector2(98, 616), Vector2.ONE, 3)
	_add_ground_decal(TERRAIN_CLOVER, Vector2(64, 384), Vector2.ONE, 3)
	_add_ground_decal(TERRAIN_CLOVER, Vector2(1062, 660), Vector2.ONE, 3)
	_add_ground_decal(TERRAIN_CLOVER, Vector2(220, 686), Vector2.ONE, 3)
	_add_occluder(TERRAIN_BOULDER, Vector2(1044, 412), Vector2(0, -24), 4)
	_add_occluder(TERRAIN_FLOWER_ROCK, Vector2(68, 456), Vector2(0, -24), 4)
	_add_occluder(TOWN_LAVENDER, Vector2(736, 684), Vector2(0, -24), 6)

	# Exterior neighborhood yard: trees, mailbox, flowerbed, warm post lantern
	_add_tree(PINE_TRUNK, PINE_CANOPY, Vector2(74, 240), 72.0)
	_add_tree(MAPLE_TRUNK, MAPLE_CANOPY, Vector2(1038, 250), 80.0)
	_add_tree(PINE_TRUNK, PINE_CANOPY, Vector2(1018, 560), 72.0)
	_add_tree(MAPLE_TRUNK, MAPLE_CANOPY, Vector2(84, 590), 80.0)
	_add_occluder(TOWN_MAILBOX, Vector2(644, 692), Vector2(0, -28), 6)
	_add_occluder(TOWN_FLOWERS, Vector2(276, 692), Vector2(0, -24), 4, false)
	_add_occluder(TOWN_LANTERN, Vector2(354, 692), Vector2(0, -40), 8)
	_add_anim(ANIM_LANTERN, Vector2(354, 628), 48, 48, 4, 1.8, 700, 0.4)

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

	# Cozy studio clutter & structural timber depth with grounded shadows & corner pillar colliders
	_add_occluder(CAT_BED, Vector2(486, 154), Vector2(0, -16), 0)
	_add_occluder(BEANBAG, Vector2(820, 410), Vector2(0, -20), 2)
	_add_occluder(SERVER_RACK, Vector2(1058, 444), Vector2(0, -32), 4)
	_add_occluder(SHIPPING_BOXES, Vector2(1042, 560), Vector2(0, -24), 2)
	_add_occluder(COAT_RACK, Vector2(492, 648), Vector2(0, -36), 6)
	_add_occluder(CAFE_COUNTER, Vector2(246, 166), Vector2(0, -28), 2)
	_add_occluder(BAMBOO, Vector2(82, 466), Vector2(0, -44), 6)
	_add_occluder(TIMBER_PILLAR, Vector2(158, 654), Vector2(0, -44), 10)
	_add_obstacle_collider(Vector2(158, 654), Vector2(24, 18))
	_add_occluder(TIMBER_PILLAR, Vector2(972, 654), Vector2(0, -44), 10)
	_add_obstacle_collider(Vector2(972, 654), Vector2(24, 18))

	# Lush corner indoor plants & swaying monsteras with Y-sort depth
	_add_occluder(FIDDLE_FIG, Vector2(76, 300), Vector2(0, -44), 4)
	_add_occluder(FIDDLE_FIG, Vector2(1070, 240), Vector2(0, -44), 4)
	_add_prop_shadow(Vector2(78, 628), 48.0)
	_add_anim(ANIM_PLANT, Vector2(78, 628 - 36), 64, 80, 4, 1.6, 632, 0.2)
	_add_prop_shadow(Vector2(1066, 628), 48.0)
	_add_anim(ANIM_PLANT, Vector2(1066, 628 - 36), 64, 80, 4, 1.5, 632, 1.3)
	_add_occluder(MONSTERA, Vector2(726, 642), Vector2(0, -36), 6)

	# Carved wooden foreground room-divider railings along south foreground (walk-behind!)
	_add_occluder(DIVIDER, Vector2(256, 654), Vector2(0, -20), 8)
	_add_occluder(DIVIDER, Vector2(416, 654), Vector2(0, -20), 8)
	_add_occluder(DIVIDER, Vector2(876, 654), Vector2(0, -20), 8)

	# Clickable ambient visiting specialists (Kenji, Priya, Sora)
	_add_npc("kenji", NPC_KENJI, Vector2(1010, 466), 7, [], 0.3)
	_add_npc("priya", NPC_PRIYA, Vector2(198, 392), 1, [], 1.7)
	_add_npc("sora", NPC_SORA, Vector2(762, 166), 0, [], 2.9)

	# Ambient animations: rising espresso steam + sunlit dust motes + warm brass lamp halos
	_add_anim(ANIM_STEAM, Vector2(126, 166), 32, 32, 4, 3.0, 260, 0.0)
	_add_anim(ANIM_MOTES, Vector2(214, 172), 96, 96, 4, 1.2, 1200, 0.0)
	_add_anim(ANIM_MOTES, Vector2(916, 172), 96, 96, 4, 1.2, 1200, 1.6)
	_add_anim(ANIM_LANTERN, Vector2(304, 240), 48, 48, 4, 1.8, 320, 0.0)
	_add_anim(ANIM_LANTERN, Vector2(624, 240), 48, 48, 4, 1.8, 320, 0.9)
	_add_anim(ANIM_LANTERN, Vector2(912, 232), 48, 48, 4, 1.8, 320, 1.7)

func _build_courtyard() -> void:
	# Organic ground decals: warm sandy dirt trails, mossy stepping stones, autumn leaves & clover tufts!
	_add_ground_decal(TERRAIN_DIRT, Vector2(348, 250), Vector2(1.45, 0.95), 2)
	_add_ground_decal(TERRAIN_DIRT, Vector2(680, 244), Vector2(1.3, 0.9), 2)
	_add_ground_decal(TERRAIN_DIRT, Vector2(726, 486), Vector2(1.5, 1.1), 2)
	_add_ground_decal(TERRAIN_DIRT, Vector2(396, 434), Vector2(1.2, 0.95), 2)
	_add_ground_decal(TERRAIN_STEPS, Vector2(436, 422), Vector2.ONE, 3)
	_add_ground_decal(TERRAIN_STEPS, Vector2(648, 456), Vector2.ONE, 3)
	_add_ground_decal(TERRAIN_STEPS, Vector2(422, 272), Vector2.ONE, 3)
	_add_ground_decal(TERRAIN_LEAVES, Vector2(786, 232), Vector2.ONE, 3)
	_add_ground_decal(TERRAIN_LEAVES, Vector2(786, 588), Vector2.ONE, 3)
	_add_ground_decal(TERRAIN_LEAVES, Vector2(968, 488), Vector2.ONE, 3)
	_add_ground_decal(TERRAIN_CLOVER, Vector2(138, 304), Vector2.ONE, 3)
	_add_ground_decal(TERRAIN_CLOVER, Vector2(898, 280), Vector2.ONE, 3)
	_add_ground_decal(TERRAIN_CLOVER, Vector2(916, 616), Vector2.ONE, 3)
	_add_ground_decal(TERRAIN_CLOVER, Vector2(126, 630), Vector2.ONE, 3)
	_add_ground_decal(TERRAIN_CLOVER, Vector2(560, 146), Vector2.ONE, 3)

	# Focal Koi & Lily-Pad Garden Pond (with physical collider!) + Animated Shimmer + Oak Footbridge
	_add_ground_decal(TOWN_POND, Vector2(252, 412), Vector2.ONE, 4)
	_add_obstacle_collider(Vector2(252, 412), Vector2(128, 66))
	_add_anim(ANIM_POND, Vector2(252, 412), 128, 64, 4, 2.2, 6, 0.0)
	_add_occluder(TOWN_BRIDGE, Vector2(334, 424), Vector2(0, -24), 4, true, Vector2(0.82, 0.82))
	_add_occluder(TERRAIN_BOULDER, Vector2(158, 384), Vector2(0, -24), 4)
	_add_occluder(TERRAIN_FLOWER_ROCK, Vector2(170, 474), Vector2(0, -22), 4)
	_add_occluder(TERRAIN_BOULDER, Vector2(896, 366), Vector2(0, -24), 4)

	# Striped Teal-and-Cream Bistro Umbrella Table & Wooden Lavender Planter Troughs
	_add_occluder(TOWN_BISTRO, Vector2(718, 494), Vector2(0, -48), 8)
	_add_obstacle_collider(Vector2(718, 488), Vector2(44, 28))
	_add_occluder(TOWN_LAVENDER, Vector2(548, 224), Vector2(0, -24), 4)
	_add_occluder(TOWN_LAVENDER, Vector2(342, 586), Vector2(0, -24), 8)

	# Lush coastal pine & golden autumn maple trees framing the courtyard perimeter cleanly!
	_add_tree(PINE_TRUNK, PINE_CANOPY, Vector2(188, 206), 72.0)
	_add_tree(MAPLE_TRUNK, MAPLE_CANOPY, Vector2(796, 216), 80.0)
	_add_tree(PINE_TRUNK, PINE_CANOPY, Vector2(68, 446), 72.0)
	_add_tree(MAPLE_TRUNK, MAPLE_CANOPY, Vector2(972, 470), 80.0)
	_add_tree(PINE_TRUNK, PINE_CANOPY, Vector2(198, 574), 72.0)
	_add_tree(MAPLE_TRUNK, MAPLE_CANOPY, Vector2(812, 576), 80.0)

	# Rich neighborhood town props (with lightweight obstacle colliders on major furniture!)
	_add_occluder(TOWN_BENCH, Vector2(344, 240), Vector2(0, -24), 2)
	_add_obstacle_collider(Vector2(344, 234), Vector2(74, 26))
	_add_occluder(TOWN_NOTICEBOARD, Vector2(666, 224), Vector2(0, -40), 4)
	_add_obstacle_collider(Vector2(666, 218), Vector2(54, 24))
	_add_occluder(TOWN_BIRDBATH, Vector2(268, 304), Vector2(0, -24), 4)
	_add_obstacle_collider(Vector2(268, 298), Vector2(28, 20))
	_add_occluder(TOWN_CRATES, Vector2(784, 344), Vector2(0, -28), 2)
	_add_obstacle_collider(Vector2(784, 338), Vector2(52, 28))
	_add_occluder(TOWN_MAILBOX, Vector2(618, 594), Vector2(0, -28), 6)
	_add_occluder(TOWN_FLOWERS, Vector2(280, 566), Vector2(0, -22), 2, false)
	_add_occluder(TOWN_FLOWERS, Vector2(648, 536), Vector2(0, -22), 2, false)
	_add_occluder(TOWN_FLOWERS, Vector2(486, 204), Vector2(0, -22), 2, false)
	_add_occluder(TOWN_LANTERN, Vector2(442, 608), Vector2(0, -40), 10)
	_add_occluder(TOWN_LANTERN, Vector2(574, 608), Vector2(0, -40), 10)
	_add_occluder(TOWN_LANTERN, Vector2(414, 360), Vector2(0, -40), 6)

	# Cozy potted bamboo framing east edge
	_add_occluder(BAMBOO, Vector2(790, 434), Vector2(0, -44), 6)

	# Clickable animated 8-direction neighborhood NPCs strolling & chatting in the courtyard!
	_add_npc("marco", NPC_MARCO, Vector2(384, 286), 0, [Vector2(384, 286), Vector2(438, 286)], 0.0)
	_add_npc("elena", NPC_ELENA, Vector2(388, 514), 2, [Vector2(388, 514), Vector2(452, 514)], 1.2)
	_add_npc("devon", NPC_DEVON, Vector2(708, 356), 7, [Vector2(708, 356), Vector2(708, 412)], 2.4)

	# Ambient animations: rising coffee steam + warm breathing lantern halos + swaying plant
	_add_anim(ANIM_STEAM, Vector2(560, 286), 32, 32, 4, 2.8, 360, 0.3)
	_add_prop_shadow(Vector2(174, 294), 44.0)
	_add_anim(ANIM_PLANT, Vector2(174, 294 - 36), 64, 80, 4, 1.5, 300, 0.0)
	_add_anim(ANIM_LANTERN, Vector2(442, 546), 48, 48, 4, 1.8, 640, 0.0)
	_add_anim(ANIM_LANTERN, Vector2(574, 546), 48, 48, 4, 1.8, 640, 1.1)
	_add_anim(ANIM_LANTERN, Vector2(414, 298), 48, 48, 4, 1.8, 400, 0.6)
