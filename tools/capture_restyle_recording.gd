extends SceneTree
## Captures a 30-frame animated playtest walkthrough across Starter Studio,
## Full Office (with live Y-sort occlusion behind foreground railings & typing),
## and Courtyard (with strolling 8-direction NPCs & glowing lanterns).

const MAIN_SCENE: PackedScene = preload("res://world/main.tscn")

func _init() -> void:
	OS.set_environment("STARTUP_VALLEY_NO_WORKER", "1")
	call_deferred("_run")

func _run() -> void:
	var out_dir := OS.get_environment("SV_REC_DIR")
	if out_dir.is_empty():
		out_dir = "/tmp/sv_recording_frames"
	DirAccess.make_dir_recursive_absolute(out_dir)

	var win := get_root()
	win.size = Vector2i(1280, 720)
	win.content_scale_size = Vector2i(1280, 720)
	win.content_scale_mode = Window.CONTENT_SCALE_MODE_CANVAS_ITEMS
	win.content_scale_aspect = Window.CONTENT_SCALE_ASPECT_KEEP

	var main: GameMain = MAIN_SCENE.instantiate() as GameMain
	root.add_child(main)
	await _wait_frames(8)

	if main.company_panel != null and main.company_panel.visible:
		main.company_panel.visible = false
	if main.job_panel != null:
		main.job_panel.close_drawer(false)

	var idx := 0

	# Scene 1: Starter Studio — Founder walks horizontally past the rug and behind the railing
	main.room.load_layout("res://data/office_layout_starter.json")
	main.room.set_hire_count(1)
	var starter_emps: Array[EmployeeRecord] = []
	for rec: EmployeeRecord in main.room.placeholder_records():
		if rec.id == "mira":
			starter_emps.append(rec)
	main._spawn_employees(starter_emps)
	if main.get_employee("mira") != null:
		main.get_employee("mira").position = main.room.grid_to_world_position(Vector2i(19, 15))
		main.get_employee("mira").work_state = EmployeeAvatar.WorkState.IDLE

	for i in range(10):
		var t := float(i) / 9.0
		var x := lerpf(360.0, 560.0, t)
		main.player.position = Vector2(x, 536.0)
		main.player.face_direction(Vector2.RIGHT)
		await _wait_frames(10)
		_save_frame(out_dir, idx)
		idx += 1

	# Scene 2: Full Office — Founder walks behind the foreground carved wooden railings while Mina & Theo type
	main.room.unlocked_office_level = 2
	main.room.load_layout("res://data/office_layout.json")
	main.room.set_hire_count(4)
	main._spawn_employees(main.room.placeholder_records())
	var mira := main.get_employee("mira")
	if mira != null:
		mira.position = mira.desk_position
		mira.work_state = EmployeeAvatar.WorkState.TYPING
	var theo := main.get_employee("theo")
	if theo != null:
		theo.position = theo.desk_position
		theo.work_state = EmployeeAvatar.WorkState.TYPING
	var creative := main.get_employee("creative")
	if creative != null:
		creative.position = main.room.grid_to_world_position(Vector2i(14, 11))

	for i in range(10):
		var t := float(i) / 9.0
		var x := lerpf(310.0, 490.0, t)
		main.player.position = Vector2(x, 642.0)
		main.player.face_direction(Vector2.RIGHT)
		await _wait_frames(10)
		_save_frame(out_dir, idx)
		idx += 1

	# Scene 3: Courtyard — Founder walks up the cobblestone patio while Marco, Elena & Devon stroll in 8 directions
	if main.courtyard != null:
		main._location = "courtyard"
		main.room.visible = false
		main.employee_container.visible = false
		main.courtyard.set_active(true)
		for i in range(10):
			if i == 4 and main.courtyard.atmosphere != null:
				main.courtyard.atmosphere.trigger_npc_bark("marco")
			var t := float(i) / 9.0
			var y := lerpf(Courtyard.SPAWN.y - 10.0, Courtyard.SPAWN.y - 150.0, t)
			main.player.position = Vector2(Courtyard.SPAWN.x, y)
			main.player.face_direction(Vector2.UP)
			await _wait_frames(12)
			_save_frame(out_dir, idx)
			idx += 1

	print("RECORDING_OK: %d frames in %s" % [idx, out_dir])
	quit(0)

func _wait_frames(count: int) -> void:
	for _i in range(count):
		await process_frame

func _save_frame(out_dir: String, idx: int) -> void:
	var img := root.get_viewport().get_texture().get_image()
	if img == null or img.is_empty():
		return
	var path := out_dir.path_join("frame_%03d.png" % idx)
	img.save_png(path)
