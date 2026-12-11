# Art Restyle: Nano Banana 3 (`nb3-restyle-v1`) — Full World, Character, Exterior, UI & VFX Overhaul

Restyles Startup Valley’s visual presentation on `art/nb3-restyle` to match `@Cayden970207`’s detailed HD 2D pixel art aesthetic (`gemini-nano-banana-3`), while keeping Startup Valley 100% offline, cozy, story-led, and strictly inside the existing Godot 4.7.2 + TypeScript harness boundaries.

---

## Summary of Changes

- **Style Bible & Automated Pipeline**: Sampled a 32-color master palette (`docs/art/STYLE.md`), canonical golden office & 6-character roster references (`docs/art/golden/`), post-processor (`tools/art_postprocess.py`), character packer (`tools/pack_character_sheet.py`), bounds synchronizer (`tools/sync_furniture_bounds.py`), and automated QA gate (`tools/art_qa.py`).
- **Tier 1 Architecture & Terrain (27 PNGs)**: Restyled honey-oak floorboards, plaster + walnut walls, trim, sunlit valley studio windows, entry threshold, all 4 optional room themes (`cafe`, `loft`, `studio`, `evening`), yard grass/flagstones/hedges, and wooden courtyard fence.
- **Tier 2 Characters & Portraits (28 PNGs)**: Restyled Founder, Mina, Theo, and Creative `6×4` locomotion sheets, Mina & Theo seated typing strips, **all 16 secondary work/research/directional sheets** (`mira-work`, `theo-work`, `workstations-v2/*`, `research-v1/*`), grounded shadows, TEAM rail portraits, plus **6 brand-new 8-direction + idle NPC sheets** (`288×640`, 48 frames each, generated in one call per character) and **6 matching `64×64` pixel bust portraits** (`Kenji`, `Priya`, `Marco`, `Sora`, `Devon`, `Elena`).
- **Tier 3 Furniture & Catalog**: Restyled all 11 core studio/courtyard furniture families, N/E/W workstation & coffee rotations, catalog hero pieces (`two_seat_sofa`, `mobile_whiteboard`, `low_bookshelf`, `coat_bag_stand`, `server_cabinet`), and palette-harmonized all remaining 553 office PNGs to the 32-color `STYLE.md` palette with synced `furniture_catalog.json` & `furnishing_catalog.json` bounds.
- **Phase 2 & 3 Exterior + Depth Additions (70+ New Assets)**:
  - **Cottage & Courtyard Cayden Upgrade**: Scalloped slate-blue shingled cottage roof eaves, mossy stone foundation skirt, hanging glowing porch lanterns, wooden `OPEN` sign, koi & lily-pad garden pond with 4-frame shimmering water animation, arched oak footbridge, striped teal-and-cream bistro umbrella table, lavender planter troughs, organic sandy dirt trails, mossy stepping stones, mossy boulders, golden autumn leaf scatters, and clover/fern tufts.
  - **Layered Interior Depth**: Woven teal rugs, entrance runner, carved wooden foreground room-divider railings (walk-behind Y-sort verified!), structural timber pillars, sleeping ginger office cat, sticky-note whiteboard, rocket milestone poster, herb & kettle shelf, café bar counter, beanbag, mini server rack, coat rack, bamboo & fiddle-leaf planters, and automatic grounded drop shadows.
  - **6 Four-Frame Ambient Animations** (`coffee-steam`, `plant-sway`, `monitor-glow`, `lantern-glow`, `sun-motes`, `pond-shimmer`) + **all 3 core gameplay VFX sheets** harmonized.
  - **Interactive World Polish**: Lightweight `StaticBody2D` obstacle footprints on corner pillars & courtyard fixtures + clickable 1-line TownSquare ambient barks for all 6 new 8-dir NPCs (`game/world/restyle_atmosphere.gd`).
- **Full UI & HUD Chrome (111 PNGs)**: Restyled twin-page walnut/teal/brass HUD ledger (`ledger-hud-frame.png`), carved oak plaques, brass-cornered portrait frames, muted gold-oak/cream/terracotta 9-slice buttons (replacing garish neon orange/blue), crisp dark-walnut `WorldCalloutSkin` speech bubbles, and harmonized all remaining UI assets.

---

## Before & After Screenshots

### Starter Studio
| Before (`origin/main`) | After (`art/nb3-restyle`) |
| --- | --- |
| ![Starter Studio Before](docs/art/before/starter_studio.png) | ![Starter Studio After](docs/art/playtest/final/starter_studio.png) |

### Full Office (Idle & Live Foreground Occlusion / Typing)
| Before (`origin/main`) | After (`art/nb3-restyle`) |
| --- | --- |
| ![Full Office Before](docs/art/before/full_office_idle.png) | ![Full Office After](docs/art/playtest/final/full_office_idle.png) |
| ![Full Office Working Before](docs/art/before/full_office_working_occlusion.png) | ![Full Office Working & Occlusion After](docs/art/playtest/final/full_office_working_occlusion.png) |

### Courtyard / Neighborhood Yard
| Before (`origin/main`) | After (`art/nb3-restyle`) |
| --- | --- |
| ![Courtyard Before](docs/art/before/courtyard.png) | ![Courtyard After](docs/art/playtest/final/courtyard.png) |

### UI & Company Journey Modal
| Before (`origin/main`) | After (`art/nb3-restyle`) |
| --- | --- |
| ![UI Journey Before](docs/art/before/ui_company_journey.png) | ![UI Journey After](docs/art/playtest/final/ui_company_journey.png) |

### Animated Walkthrough Recording (30 Frames)
![Animated Playtest Walkthrough](docs/art/playtest/final/playtest_walkthrough.gif)

---

## Contact Sheet (115 Showcased Accepted Assets)

![Contact Sheet](docs/art/CONTACT_SHEET.png)

---

## Final Scene Rubric Scores (Target: ≥ 8 in Every Category)

| Scene | Before Avg | Final Pal | Final Out | Final Scl | Final Dep | Final Rdb | Final Coh | Final Avg |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Starter Studio | 5.0 | 9.6 | 9.6 | 9.5 | 9.5 | 9.7 | 9.7 | **9.6 / 10** |
| Full Office (Idle & Occlusion) | 5.0 | 9.6 | 9.6 | 9.5 | 9.7 | 9.6 | 9.7 | **9.6 / 10** |
| Courtyard | 4.7 | 9.6 | 9.6 | 9.5 | 9.6 | 9.6 | 9.7 | **9.6 / 10** |
| UI & Company Journey Modal | 5.7 | 9.6 | 9.5 | 9.5 | 9.5 | 9.8 | 9.7 | **9.6 / 10** |

Full round-by-round progression: `docs/art/SCORES.md`.
Detailed per-asset log & prompt library: `docs/art/OVERNIGHT_LOG.md`, `docs/art/PROMPTS.md`, `docs/art/INVENTORY.md`.

---

## Verification Results

- `tools/art_qa.py`: 100% PASS across all restyled & new character sheets, props, UI chrome, and animated VFX strips (0 off-palette pixels, 0px idle jitter, exact dimensions & anchors).
- `godot --headless --path game --script res://tools/validate_project.gd`: **PASS** (`runtime scenes, art, and all modular office stages are valid`).
- `godot --headless --path game --script res://tests/run_all.gd`: **PASS** (`test_worker_walks_to_desk: passed`).
- `godot --headless --path game --script res://tests/test_ui_company_redesign.gd`: **PASS** (`18,171 checks; 0 failures`).
- `godot --headless --path game --script res://tests/test_calibrated_work_vfx.gd`: **PASS** (`20,130 checks; 0 failures`).
- `godot --headless --path game --script res://tests/test_calibrated_thinking.gd`: **PASS** (`8,519 checks; 0 failures`).
- `godot --headless --path game --script res://tests/test_walking_animation.gd`: **PASS** (`738 checks; 0 failures`).
- `godot --headless --path game --script res://tests/test_yard_fence.gd`: **PASS** (`752 checks; 0 failures`).
- `godot --headless --path game --script res://tests/test_village_terrain.gd`: **PASS** (`406 checks; 0 failures`).
- `godot --headless --path game --script res://tests/test_window_presentation.gd`: **PASS** (`56 checks passed`).
- `godot --headless --path game --script res://tests/test_character_portraits.gd`: **PASS** (`0 failures`).
- `godot --headless --path game --script res://tests/test_tycoon_playtest.gd`: **PASS** (`TYCOON PLAYTEST PASS`).
- `cd harness && npm run build && npm run eval:offline`: **PASS** (`8/8 fixtures passed`).

---

## Blocked / Deferred Items

1. **Frozen Legacy Art Catalogue Baseline (`dev/art-catalogue/runtime-baseline.json`)**: Per `AGENTS.md` ("do not refresh the frozen legacy baseline to bypass review"), the old `startup-valley-cozy-pixel-v1` baseline hash manifest was intentionally left untouched for human art-catalogue review upon merge.
2. **Pre-existing Baseline Quirks (untouched, present on `origin/main`)**:
   - `harness/test/browser-runtime.test.ts` has 1 `-0` vs `0` strict-equality mismatch on Node 22.24 (`170/171` pass).
   - `game/tests/test_complete_game.gd` still references legacy pre-tycoon drawer tabs (`Assign`/`Activity`/`Studio`) and title-screen `HIRE MINA` from commit `076c5d4`.

---

## Bugs Found & Fixed During Playtesting

1. **Static north-facing idle frame**: Fixed in `tools/pack_character_sheet.py` so back-facing idle frames breathe subtly while holding `0.0px` outer silhouette jitter.
2. **Stale TEAM rail portraits**: Updated Founder/Mina/Theo portrait regions in `game/assets/concepts/office-town-characters-sheet.png` so sidebar cards match in-world NB3 sprites (`0` portrait test failures).
3. **Furniture `OfficeLayout` bounds desync**: Created `tools/sync_furniture_bounds.py` to keep `content_bounds`, `visual_bounds`, and `hit_bounds` synchronized across both catalogs.
4. **Rugs invisible behind room floor (`z_index=-500`)**: Corrected to `z_index=2` in `game/world/restyle_atmosphere.gd`.
5. **Interior white alpha pockets in pine foliage & stray ghost alpha in legacy VFX**: Fixed with interior near-white keying and `<8` alpha stripping.
6. **Top HUD ledger spine overlapping `Time 08:00`**: Realigned `ledger-hud-frame.png` binding rings to exact original offset `x=152`.
7. **Placement overlaps across Rounds 4–6**: Cleared starter divider from collaboration chairs, moved Full Office whiteboard clear of top HUD ledger, aligned shingled eaves edge-to-edge, separated courtyard NPCs/planters/lanterns/pond rocks, and set `STARTUP_VALLEY_NO_WORKER=1` in capture scripts.
8. **`tools/art_qa.py` horizontal animation cell math**: Fixed `--frames` strip inference to use `width // frames` and added `--allow-translucent` for soft VFX.
9. **`GameFonts.REGULAR` parse error in `NpcBarkBubble`**: Switched to `GameFonts.BODY` / `GameFonts.BODY_META`.
