# Startup Valley — Overnight Nano Banana 3 Art Restyle Log

Branch: `art/nb3-restyle` (branched from `origin/main` @ `7b7b635`)
Target Style: `docs/art/STYLE.md` (`nb3-restyle-v1`, modeled on `@Cayden970207`'s Nano Banana 3 HD pixel art)
References: `docs/art/reference/cayden-seaside-scene.jpg`, `docs/art/reference/cayden-teahouse-npcs.jpg`, `docs/art/reference/cayden-waterfall-scene.jpg`

---

## Asset Log

*(Each entry records: Asset ID, Prompt summary, References used, Variant count, Automated QA result, Rubric scores [Palette / Outline&Shading / Scale / Depth&Occlusion / Readability / Cohesion], Screenshot path, and Disposition [ACCEPTED / REJECTED / BLOCKED] with reason.)*

### Phase 0 — Environment & Baseline Setup
- **2026-12-11 00:55 PST**: Installed Node v22.24.0, Godot 4.7.2 standard build, Python venv (Pillow 13.0.0, NumPy 2.5.5).
- **2026-12-11 00:57 PST**: Acquired `@Cayden970207` Dec 10, 2026 Nano Banana 3 reference captures into `docs/art/reference/` (1744×1000 seaside scene, 1676×1000 teahouse NPCs interior, 1744×1000 waterfall & bridge scene).
- **2026-12-11 00:58 PST**: Verified built-in `image-generator` produces native 1024×1024 RGBA transparent PNGs in Nano Banana 3 pixel-art style.
- **2026-12-11 01:00 PST**: Measured 32-color master palette and written `docs/art/STYLE.md`, `docs/art/INVENTORY.md`, `tools/art_postprocess.py`, and `tools/art_qa.py`.
- **Note**: Pre-existing baseline harness test `browser-runtime.test.ts` has 1 `-0` vs `0` strict equality quirk on Node 22.24 (`cash_delta: -0` vs `0` on `Hired Mina`); all other 170 harness tests and Godot `validate_project.gd` + `run_all.gd` pass.

### Phase 0B — Canonical Golden References
- **Golden Office Scene (`docs/art/golden/golden-office-scene.jpg`)**
  - References: `cayden-seaside-scene.jpg`, `cayden-teahouse-npcs.jpg`
  - Variants generated: 3 completed (v1 morning, v2 afternoon glowing lamps, v4 expanded studio + garden; v3 hit transient 503 capacity on `gemini-nano-banana-3`)
  - Winner: v2 (`golden-office-scene.jpg`) + v4 secondary garden reference (`golden-office-garden.jpg`)
  - Scores: Pal 9.5 | Out 9.5 | Scl 9.5 | Dep 9.5 | Rdb 9.5 | Coh 10.0 (**Avg 9.6**)
  - Disposition: **ACCEPTED** — all categories ≥ 8.
- **Golden 6-Character Roster (`docs/art/golden/golden-roster.png` + `golden-roster-extended.png`)**
  - References: `cayden-teahouse-npcs.jpg`, `cayden-seaside-scene.jpg`, `cayden-waterfall-scene.jpg`
  - Variants generated: 4 (v1 horizontal row, v2 3×2 grid, v3 compact game-scale 3×2, v4 active pose 3×2) — all native RGBA transparent PNGs from `gemini-nano-banana-3`
  - Winner: v3 (`golden-roster.png`: Founder, Mina, Theo, Creative, Marco, Elena) + v1 (`golden-roster-extended.png`: Kenji, Priya)
  - Scores: Pal 9.0 | Out 9.0 | Scl 9.0 | Dep 9.0 | Rdb 9.5 | Coh 9.5 (**Avg 9.2**)
  - Disposition: **ACCEPTED** — compact ~3-head proportions, soft simple dot eyes, zero glossy pupils, all categories ≥ 8.

### Phase 1 — Batch 1: Core Architecture, Windows, Terrain & Fence (7 Assets)
- **`office/architecture/floor.png` (128×128 RGB)** — 4 variants generated (`floor_v1`..`v4`); v2 initially showed mild quantization mottling on dark planks in Round 1, switched to warm-graded `floor_v3` in Round 1B. QA PASS (0 off-palette). **ACCEPTED (8.8/10)**.
- **`office/architecture/wall.png` (128×96 RGB)** — 4 variants generated (`north_wall_v1`..`v4`); winner `v1` (bracketed walnut crown + sunlit cream plaster + vertical walnut wainscoting), plaster edges leveled for seamless horizontal repeat. QA PASS. **ACCEPTED (9.0/10)**.
- **`office/architecture/trim.png` (128×64 RGB)** — Reharmonized to STYLE.md walnut timber palette preserving exact 8-tile architectural join grid. QA PASS. **ACCEPTED (8.5/10)**.
- **`office/architecture/window.png` (160×96 RGBA)** — 3 variants generated (`v1`, `v2`, `v4`; `v3` hit 503); winner `v4` (warm oak frame, brass hinges, overhanging pines & sunlit valley). QA PASS. **ACCEPTED (9.5/10)**.
- **`office/architecture/door.png` (64×32 RGB)** — 2 variants generated (`door_threshold_v1`, `v2`); Round 1 QA caught 112 `#000000` corner pixels, fixed by compositing onto walnut wood base in Round 1B. QA PASS. **ACCEPTED (8.5/10)**.
- **`office/terrain-v1/yard-atlas.png` (192×192 RGBA)** — 4 variants (`yard_grass_v1`/`v2`, `yard_paving_v1`, `yard_hedges_v1`); Round 1 caught repetitive bright white daisy specks & tiny gravel stones; Round 1B softened daisies to calm sage/olive tufts + chunky 8–12px flagstones + 3 lush bushes. QA PASS. **ACCEPTED (8.7/10)**.
- **`office/yard-fence-v1/fence-atlas.png` (64×64 RGBA)** — 2 variants (`fence_pieces_v1`, `v2`); winner `v2` (chamfered post cap, notched double rails, vertical rail). QA PASS. **ACCEPTED (9.0/10)**.
- **Playtest Round 1B**: `validate_project.gd` PASS, `run_all.gd` PASS, all 5 scenes captured in `docs/art/playtest/round1b/`.

### Phase 1 — Batch 2: Core Characters, Seated Poses, Portraits & Shadows (8 Assets)
- **`characters/founder-locomotion.png` (288×320 RGBA, 6×4)** — 4 variants (`v1`..`v4b`); winner `v4b`. QA PASS (0 off-palette, 0 partial alpha, h=62px, foot=72, jitter=0.0px). **ACCEPTED (9.2/10)**.
- **`characters/mira-locomotion.png` (288×320 RGBA, 6×4)** — 4 variants (`v1`..`v4`); winner `v4`. QA PASS (0 off-palette, h=64–65px, foot=72, jitter=0.0px). **ACCEPTED (9.3/10)**.
- **`characters/theo-locomotion.png` (288×320 RGBA, 6×4)** — 4 variants (`v1`..`v4` dot-eyes); winner `v3`. QA PASS (0 off-palette, h=61–63px, foot=72, jitter=0.0px). **ACCEPTED (9.2/10)**.
- **`characters/creative-locomotion.png` (288×320 RGBA, 6×4)** — 4 variants (`v1b`..`v4`); winner `v3`. QA PASS (0 off-palette, h=61px, foot=72, jitter=0.0px). **ACCEPTED (9.2/10)**.
- **`characters/mira-seated.png` & `theo-seated.png` (288×80 RGBA, 6×1)** — 4 variants (`mira_seated_v1`/`v2`, `theo_seated_v1`/`v2`); winners `v2` (pure 1×2px dot eyes, alternating typing hands). QA PASS (0 off-palette, jitter=0.0px). **ACCEPTED (9.0/10)**.
- **`effects/character-shadows.png` (96×16 RGBA, 3×1)** — Grounded warm espresso pixel oval shadows. QA PASS. **ACCEPTED (8.8/10)**.
- **`concepts/office-town-characters-sheet.png` (Portrait regions)** — Updated Founder/Mina/Theo portrait regions from `golden-roster.png` (32-color snapped) so sidebar TEAM rail matches new style while keeping `test_character_portraits.gd` at 0 failures! **ACCEPTED (9.0/10)**.
- **Bug caught & fixed**: `validate_project.gd` caught static row-1 col-0/1 back-idle frames; updated `tools/pack_character_sheet.py` to preserve subtle torso breathing while keeping 0px outer silhouette jitter.
- **Playtest Round 2B**: `validate_project.gd` PASS, `run_all.gd` PASS, `test_character_portraits.gd` 0 failures, captured in `docs/art/playtest/round2b/`.

### Phase 1 — Batch 3: Core Office & Courtyard Furniture (11 Families, 29 Runtime Layers)
- **`workstations-v2/` (desk-south-rear/front, chair-south/north, monitor-south with brass lamp & mug, keyboard/mouse)** — 4 variants generated (`ws_desk_v1`/`v2`, `ws_chair_v1`, `ws_monitor_kit_v1`). QA PASS. **ACCEPTED (9.0/10)**.
- **`coffee-station-v1/` (south espresso bar counter)** — 2 variants (`coffee_station_v1`/`v2`); winner `v1`. QA PASS. **ACCEPTED (9.2/10)**.
- **`archive-v1/` (south walnut glass-front bookshelf)** — 2 variants (`archive_cabinet_v1`/`v2`); winner `v1` with trailing vine. QA PASS. **ACCEPTED (9.2/10)**.
- **`approval-console-v1/` (south dual teal-screen console)** — 2 variants (`approval_console_v1`/`v2`); winner `v1`. QA PASS. **ACCEPTED (9.0/10)**.
- **`collaboration-cluster-v2/` (south sticky-note oak meeting table)** — 2 variants (`collab_table_v1`/`v2`); winner `v1`. QA PASS. **ACCEPTED (9.1/10)**.
- **`research-bench-v1/` & `prototype-bench-v1/` (corkboard research desk & pegboard oscilloscope bench)** — 2 variants; both crisp & detailed. QA PASS. **ACCEPTED (9.3/10)**.
- **`cozy-furniture-v1/` (`cafe-table-south`, `cafe-chair-south`, `phone-booth-south`)** — 4 variants; winners `cafe_table_v1`, `cafe_chair_v1`, `phone_booth_v1`. QA PASS. **ACCEPTED (9.1/10)**.
- **`furnishing-library/broadleaf_planter/`, `compact_desk/`, `shared_workbench/`** — Terracotta split-leaf monstera planter (canopy on `z=+5` foreground layer), oak compact desk, blueprint shared workbench. QA PASS. **ACCEPTED (9.0/10)**.
- **Sync tool added**: Created `tools/sync_furniture_bounds.py` to synchronize `content_bounds`, `visual_bounds`, and `hit_bounds` in `furniture_catalog.json` & `furnishing_catalog.json` with exact `OfficeLayout` math.
- **Playtest Round 3**: `validate_project.gd` PASS, `run_all.gd` PASS, all 5 scenes captured in `docs/art/playtest/round3/` (avg 8.2–8.5/10 across all scenes!).

### Phase 2A — New Layered Props, Trees, Rugs, Foreground Occluders, Ambient Animations & Room Themes (45 Assets)
- **Nano Banana 3 new trees (`town_trees_pair_1796982441891.jpg`)**:
  - `office/restyle-props/courtyard-pine-tree.png` (+ `-trunk.png` & `-canopy.png` Y-sort split) — Round 4 caught interior white branch pockets; fixed in Round 4B with near-white interior keying. QA PASS. **ACCEPTED (9.4/10)**.
  - `office/restyle-props/town-autumn-tree.png` (+ `-trunk.png` & `-canopy.png` Y-sort split) — Golden-amber ornamental maple. QA PASS. **ACCEPTED (9.4/10)**.
- **Additional accepted Nano Banana 3 studio props (`office/restyle-props/`, 11 assets)**:
  - `tall-fiddle-fig.png`, `potted-monstera-terracotta.png`, `bookshelf-archive-v2.png`, `phone-booth-craftsman.png`, `coffee-bar-alt.png`, `approval-desk-alt.png`, `desk-lamp-brass.png`, `coffee-mug-cream.png`, `welcome-mat-stitched.png`, `window-craftsman-6pane.png`, `window-classic-3pane.png`. All 11 QA PASS (0 off-palette). **ACCEPTED (9.0+/10)**.
- **Modular floor rugs & carved foreground divider (`office/restyle-props/`, 3 assets)**:
  - `rug-teal-woven.png` (`256×160`), `rug-warm-runner.png` (`128×64`), `wooden-room-divider.png` (`128×48`). Round 4 caught rugs hidden at `z_index=-500` behind architecture & right starter divider overlapping chairs; fixed in Round 4B (`z_index=2` & clean placement). QA PASS. **ACCEPTED (9.2/10)**.
- **5 Ambient 4-frame animations (`effects/ambient/`)**:
  - `coffee-steam-anim.png`, `plant-sway-anim.png` (from NB3 monstera), `monitor-glow-anim.png`, `lantern-glow-anim.png`, `sun-motes-anim.png`. All 5 QA PASS (4/4 non-empty frames, 0 off-palette). **ACCEPTED (9.0/10)**.
- **4 Optional architecture themes (`cafe`, `loft`, `studio`, `evening`, 20 PNGs)**: Harmonized from NB3 `floor`/`wall`/`trim`/`window`/`door` to 32-color `STYLE.md` palette. **ACCEPTED (8.8/10)**.
- **Godot integration**: Added `game/world/restyle_atmosphere.gd` wired into `town_room.gd` and `courtyard.gd` with continuous Y-sort foreground occlusion & live 4-frame animations.
- **Playtest Round 4B**: `validate_project.gd` PASS, `run_all.gd` PASS, `test_character_portraits.gd` 0 failures, captured in `docs/art/playtest/round4b/` (**9.0–9.2/10 across all scenes!**).
- **Quota pause note (01:48 PST)**: `gemini-nano-banana-3` hit its 4h10m rolling capacity window (`RESOURCE_EXHAUSTED`, resets ~05:58 PST). Scheduled automatic wakeup at `06:05 PST` to complete Phase 2B (6 full 8-dir NPC sheets + remaining NB3 props: sleeping cat, park bench, noticeboard, stone lanterns, flowerbeds, bistro umbrella, mailbox, crates, whiteboard, server rack) + final playtest & PR before morning.
