extends SceneTree
## Captures real rendered 1280x720 screenshots of Startup Valley scenes for visual QA.
## Run without --headless on macOS so Viewport rendering is real:
##   SV_SHOT_DIR=/abs/path godot --path game --script /abs/path/tools/capture_restyle_playtest.gd

const MAIN_SCENE: PackedScene = preload("res://world/main.tscn")

func _init() -> void:
	call_deferred("_run")

func _run() -> void:
	var out_dir := OS.get_environment("SV_SHOT_DIR")
	if out_dir.is_empty():
		out_dir = ProjectSettings.globalize_path("res://../docs/art/playtest/latest")
	DirAccess.make_dir_recursive_absolute(out_dir)

	var win := get_root()
	win.size = Vector2i(1280, 720)
	win.content_scale_size = Vector2i(1280, 720)
	win.content_scale_mode = Window.CONTENT_SCALE_MODE_CANVAS_ITEMS
	win.content_scale_aspect = Window.CONTENT_SCALE_ASPECT_KEEP

	var main: GameMain = MAIN_SCENE.instantiate() as GameMain
	root.add_child(main)
	await _wait_frames(8)

	# Hide startup title modal if present so we see the live world
	if main.company_panel != null and main.company_panel.visible:
		main.company_panel.visible = false
	if main.job_panel != null:
		main.job_panel.close_drawer(false)

	# 1. Starter Studio scene (cottage layout with Founder + Mina)
	main.room.load_layout("res://data/office_layout_starter.json")
	main.room.set_hire_count(1)
	main.player.position = main.room.grid_to_world_position(Vector2i(15, 17))
	main.player.face_direction(Vector2.DOWN)
	var starter_emps: Array[EmployeeRecord] = []
	for rec: EmployeeRecord in main.room.placeholder_records():
		if rec.id == "mira":
			starter_emps.append(rec)
	main._spawn_employees(starter_emps)
	if main.get_employee("mira") != null:
		main.get_employee("mira").position = main.room.grid_to_world_position(Vector2i(19, 15))
		main.get_employee("mira").work_state = EmployeeAvatar.WorkState.IDLE
	await _wait_frames(8)
	_save_shot(out_dir.path_join("starter_studio.png"))

	# 2. Full Expanded Office (Level 2, all hires, desks, coffee, archive, console, collab)
	main.room.unlocked_office_level = 2
	main.room.load_layout("res://data/office_layout.json")
	main.room.set_hire_count(4)
	main._spawn_employees(main.room.placeholder_records())
	main.player.position = main.room.grid_to_world_position(Vector2i(17, 18))
	main.player.face_direction(Vector2.DOWN)
	if main.get_employee("mira") != null:
		main.get_employee("mira").position = main.room.grid_to_world_position(Vector2i(10, 11))
	if main.get_employee("theo") != null:
		main.get_employee("theo").position = main.room.grid_to_world_position(Vector2i(20, 11))
	if main.get_employee("creative") != null:
		main.get_employee("creative").position = main.room.grid_to_world_position(Vector2i(14, 11))
	await _wait_frames(8)
	_save_shot(out_dir.path_join("full_office_idle.png"))

	# 3. Full Office Occlusion & Work Check (Founder walking behind desk/planter, employees seated/working)
	var mira := main.get_employee("mira")
	if mira != null:
		mira.position = mira.desk_position
		mira.work_state = EmployeeAvatar.WorkState.TYPING
	var theo := main.get_employee("theo")
	if theo != null:
		theo.position = theo.desk_position
		theo.work_state = EmployeeAvatar.WorkState.TYPING
	# Place Founder directly behind Founder desk / collaboration table to verify Y-sort occlusion
	var fdesk := main.room.prop_node("founder-workstation")
	if fdesk != null:
		main.player.position = fdesk.global_position + Vector2(0, -14)
		main.player.face_direction(Vector2.DOWN)
	await _wait_frames(8)
	_save_shot(out_dir.path_join("full_office_working_occlusion.png"))

	# 4. Courtyard / Town scene
	if main.courtyard != null:
		main._location = "courtyard"
		main.room.visible = false
		main.employee_container.visible = false
		main.courtyard.set_active(true)
		main.player.position = Courtyard.SPAWN + Vector2(0, -32)
		main.player.face_direction(Vector2.UP)
		await _wait_frames(8)
		_save_shot(out_dir.path_join("courtyard.png"))

		# Restore office
		main.courtyard.set_active(false)
		main.room.visible = true
		main.employee_container.visible = true
		main._location = "office"

	# 5. Company Journey UI Overlay
	main.player.position = main.room.grid_to_world_position(Vector2i(17, 18))
	if main.company_panel != null:
		main.company_panel.present("journey")
	await _wait_frames(8)
	_save_shot(out_dir.path_join("ui_company_journey.png"))

	print("CAPTURE_OK: " + out_dir)
	quit(0)

func _wait_frames(count: int) -> void:
	for _i in range(count):
		await process_frame

func _save_shot(path: String) -> void:
	var img := root.get_viewport().get_texture().get_image()
	if img == null or img.is_empty():
		push_error("Empty viewport capture for " + path)
		return
	var err := img.save_png(path)
	if err != OK:
		push_error("Failed saving " + path)
	else:
		print("SAVED " + path)
