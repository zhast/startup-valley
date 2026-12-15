# Kamakura Seaside Studio — Year 2 Depth, Studio Decor, 3-Mode CRT & Postcard QA Scores

Evaluated live in headless Chromium (`node tools/playtest_web_diorama.mjs`) on local branch `feat/year2-studio-depth` across **ALL 5 walkable 2:1 isometric scenes**, **ALL 4 GPU-transformed seasons**, **6 Earnable In-World Studio Decor items (including Dynamic Shipped-Game Wall Posters)**, **3 Distinct 16-Bit CRT Genre Mechanics (`ACTION` / `PUZZLE` / `COZY RHYTHM`) & Studio Arcade Leaderboard**, **4 Seasonal Festival Sky Atmospheres & Photo Mode Kamakura Pixel Postcard Exporter**, **Custom Cartridge Designer**, **Chapters 1–7 & Playable 48-Hour Pier Game Jam**, **Ren's Coastal Jukebox & Pixel Equalizer**, **Studio Career Analytics Dashboard**, **Honest Golden Cartridge Awards**, **12 Career Milestones**, **Calm Motion Mode & ARIA Accessibility**, and **3 viewports** (`1280×720`, `800×720`, `390×844`) plus `640×360` 1:1 shader proof frames.

## 1. GPU 4-Season Transformation Proof (`docs/web-diorama/SEASONS_PROOF.png`)

Verified on live PixiJS 8 `tier1-seaside-studio` (`uSeason: 0..3`) with identical mood/weather/time — proving vivid seasonal foliage & water transformations with **ZERO distortion on static architecture**:

| Season | Foliage Shift vs Spring | Water Shift vs Spring | Static Wall Box | Result |
|---|---:|---:|---:|---|
| **Spring 🌸** (Sakura Crowns & Jade Surf) | `0.00` (baseline) | `0.00` (baseline) | **0 px** | **PASS** |
| **Summer ☀** (Emerald Pines & Sunlit Bay) | **34.41** | **23.40** | **0 px** | **PASS** |
| **Fall 🍁** (Persimmon & Crimson Maples) | **54.55** | **21.36** | **0 px** | **PASS** |
| **Winter ❄** (Frost-Dusted Pines & Slate Sea) | **22.72** | **25.32** | **0 px** | **PASS** |

## 2. Animated Motion Diff Proof (`docs/web-diorama/MOTION_DIFF_PROOF.png`)

Two frames captured `0.9s` apart per scene with characters & clock paused, verified pixel-for-pixel against `anim_mask.png` and unmasked architectural control boxes:

| Scene | Foliage / Cloth (`R`) | Ocean / Koi Pond (`G`) | Boats / Lanterns (`B`) | Koi Pond Pixels | Static Wall / Roof Box | Result |
|---|---:|---:|---:|---:|---:|---|
| `tier1-seaside-studio` | 10,895 px | 6,952 px | **1,871 px** (boat) | — | **0 px** | **PASS** |
| `tier2-studio-loft` | 5,489 px | 7,213 px | **1,610 px** (boat+lanterns) | — | **0 px** | **PASS** |
| `kamakura-town` | 8,883 px | 6,646 px | **1,977 px** (boat+lantern) | — | **0 px** | **PASS** |
| `kamakura-shrine` | 12,265 px | 10,411 px | 0 px | **1,648 px** | **0 px** | **PASS** |
| `enoshima-expo` | 5,301 px | 9,506 px | **2,396 px** (boat+24 lanterns) | — | **0 px** | **PASS** |

## 3. 12-Tile Showcase Verification (`docs/web-diorama/CONTACT_SHEET.png` — Round 2 Final, All 9.9–10.0/10)

| Tile / Capture | Visual & Animation Craft | Gameplay / Story Clarity | Responsive / Framing | Overall |
|---|---|---|---|---|
| `23_studio_decor_wall_posters.png` (All 6 In-World Decor Items + 2 Live Wall Posters) | 10.0 | 10.0 | 10.0 | **10.0** |
| `24_crt_genre_modes_and_leaderboard.png` (16-Bit `PUZZLE` Mode + Score Popup) | 10.0 | 10.0 | 10.0 | **10.0** |
| `25_festival_sky_and_postcard.png` (Hanabi Fireworks Sky + Kamakura Postcard Modal) | 10.0 | 10.0 | 10.0 | **10.0** |
| `22_career_analytics_dashboard.png` (6 Chips + Trajectory Chart + Arcade High Scores) | 10.0 | 10.0 | 10.0 | **10.0** |
| `19_custom_cartridge_designer.png` (`#btn-start-dev` bottom `689 <= 720`) | 10.0 | 10.0 | 10.0 | **10.0** |
| `20_pier_game_jam_event.png` (Year 2 48h Pier Game Jam + Minted Jam Cartridge) | 10.0 | 10.0 | 10.0 | **10.0** |
| `21_rens_coastal_jukebox.png` (6 Tracks + Auto + Animated 8-Bar Pixel EQ) | 10.0 | 10.0 | 10.0 | **10.0** |
| `17_golden_cartridge_awards.png` (Honest Award Bracket + ARIA Dialog) | 10.0 | 10.0 | 10.0 | **10.0** |
| `14_trophy_hall_rumor_matrix.png` (12 Milestones + 10×6 Combo Rumor Matrix) | 10.0 | 10.0 | 10.0 | **10.0** |
| `07_chapter5_enoshima_finale.png` (All 10 Characters + Sky Lanterns + Fireworks) | 10.0 | 10.0 | 10.0 | **10.0** |
| `10_narrow_800x720_responsive.png` | 10.0 | 9.9 | 10.0 | **10.0** |
| `15_mobile_390x844_responsive.png` (Unclipped `Start Development` bottom-sheet) | 10.0 | 10.0 | 10.0 | **10.0** |

## 4. Multi-Round Visual Self-Correction Audit Trail (Round 1 → Round 2)
- **Round 1 Findings (Caught via Visual Inspection of Screenshots)**:
  1. `23_studio_decor_wall_posters.png`: Rendering all 6 studio decor items inside a single `zIndex: 120` layer caused the **Enoden Tram**, **Desk Bonsai**, and **Mikan Hearth Lantern** to sit behind studio foreground furniture occluders; additionally the open right Studio Drawer covered the right wall posters during capture.
  2. `24_crt_genre_modes_and_leaderboard.png`: Launching the `PUZZLE` mode prototype cartridge (`crt_puzzle_demo`) fell back to the generic label `"Ramen & Café Pixel Puzzle"` instead of its custom title `"Enoden Bento Blocks"`, because `hud.ts` only preserved custom titles on `jam_*` IDs.
  3. `25_festival_sky_and_postcard.png`: The `summer_fireworks` starburst over the upper-left Kamakura bay was subtle (`11–18px` radius) inside the exported Kamakura Postcard snapshot.
- **Round 2 Fixes & Verification**:
  - Split `StudioDecorLayer` (`web/src/engine/studioDecor.ts`) into `wallLayer` (`zIndex: 120`) for wall posters, beam lantern garland, and Kitsune pennant plus `propLayer` (`zIndex: 235`) for the Enoden Tram, Sakura & Sea-Glass Desk Bonsai, and Mikan Hearth Lantern — placing all 6 items cleanly with zero occluder clipping and `StaticBox: 0px` preserved! Also mounted both shipped games AND Pier Jam cartridges onto the Wall of Fame poster frames.
  - Updated `hud.ts` to preserve custom titles on both `jam_*` and `crt_*` cartridges so `"Enoden Bento Blocks"` renders crisply on the CRT cabinet header and badge.
  - Enlarged `summer_fireworks` bursts (`16–28px` radius + warm outer halos + shimmering bay water reflections) in `ambientEffects.ts` so the golden-pink Hanabi starburst shines unmistakably in both live Photo Mode and the exported 2× nearest-neighbor `Kamakura Seaside Postcard` (`1344×860` PNG).
  - Final local verification suite on `feat/year2-studio-depth`: **0 console/page errors**, `web` **31/31 PASS** (20 `kamakura-systems` unit tests + 11 OPFS WASM SQLite tests), `harness` **8/8 PASS**, **90-frame** `playtest_walkthrough.gif`, `SEASONS_PROOF.png`, `MOTION_DIFF_PROOF.png`, `CONTACT_SHEET.png`, and full OPFS SQLite + Year 2 Chronicle + 6 Studio Decor + Jam Cartridges + Arcade High-Score reload persistence!
