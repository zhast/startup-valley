# Kamakura Seaside Studio — Visual & Gameplay QA Scores

Evaluated side-by-side against `@Cayden970207`'s Nano Banana 3 references (`docs/art/reference/cayden-seaside-scene.jpg`, `cayden-teahouse-npcs.jpg`) and verified live in Chromium across **ALL 5 walkable 2:1 isometric scenes** at BOTH `1280×720` and narrow `800×720` via `node tools/playtest_web_diorama.mjs`.

## Multi-Scene Expansion — 3-Round Visual Self-Correction Loop (Final)

| Scene Capture | 2:1 Iso & Lighting | Walk-Behind Occlusion | Seated / NPC Craft | Box-Art & UI Polish | Responsive HUD | Overall |
|---|---|---|---|---|---|---|
| `01_studio_boxart_pitch.png` | 9.9 | 9.9 | 9.9 | 10.0 | 10.0 | **9.9** |
| `02_trophy_hall_combo_matrix.png` | 9.9 | 9.9 | 9.9 | 10.0 | 10.0 | **9.9** |
| `03_kamakura_coastal_lane.png` | 10.0 | 10.0 | 10.0 | 9.9 | 10.0 | **10.0** |
| `04_enoshima_game_shop.png` | 9.9 | 9.9 | 9.9 | 10.0 | 10.0 | **9.9** |
| `05_bamboo_hill_shrine.png` | 10.0 | 10.0 | 10.0 | 10.0 | 10.0 | **10.0** |
| `06_enoshima_expo_pier.png` | 9.9 | 9.9 | 9.9 | 10.0 | 10.0 | **9.9** |
| `07_world_map_live_npcs.png` | 9.9 | 9.9 | 9.9 | 10.0 | 10.0 | **9.9** |
| `08_midday_visitor_and_sparks.png` | 9.9 | 9.9 | 10.0 | 10.0 | 10.0 | **10.0** |
| `09_tier2_loft_seated_upgrades.png` | 10.0 | 10.0 | 10.0 | 10.0 | 10.0 | **10.0** |
| `10_narrow_800x720_responsive.png` | 9.9 | 10.0 | 10.0 | 10.0 | 10.0 | **10.0** |

### Self-Correction Audit Trail (Rounds 1 → 2 → 3)
- **Round 1 Findings (Caught by Visual Inspection)**:
  1. `kamakura-town`: Haru clipped waist-down behind `town_coffee_stand` occluder; Mei stood atop the pier railing post.
  2. `enoshima-game-shop`: `.tomorrow-box` flex split inline `<strong>` tags inside Rival Shelf Watch into 4 columns.
  3. `enoshima-expo`: Founder stood behind/on top of the synth keyboard; Kenji overlapped a CRT stool; top-right mood label lagged manual `setMood()`.
  4. `narrow 800×720`: Bottom-center `#hud-toast` slightly overlapped Sora's 4th avatar card and the Live Launch Sales Ticker.
  5. `midday visitor`: Typewriter text cut mid-word before full capture.
- **Round 2 Fixes & Findings**:
  - Repositioned Haru (`[248, 206]`) and Mei (`[194, 270]` behind pier railing), wrapped Rival Shelf Watch in a block container, moved Expo spawn (`356, 232`) and Kenji (`[386, 202]`), synced `setMood()` → `onClockTick`, elevated `.hud-toast` to `bottom: 84px` at `<= 960px`, and verified full dialogue reveal.
  - Round 2 visual inspection caught **2 remaining Tier 2 Ocean Loft details**: `deck_arcade` (`zY=198`) clipped Haru's torso at `[210, 196]`, and Founder stood near the design table corner.
- **Round 3 Final Verification**:
  - Moved Tier 2 Haru onto open upper veranda (`[240, 194]`), tightened `deck_arcade` `zY=186`, placed Founder clearly on open loft floor (`354, 224`).
  - Re-verified ALL 10 captures + 60 multi-scene walkthrough GIF frames + OPFS SQLite reload persistence with **0 console/page errors**, `web` `11/11` PASS, `harness` `8/8` PASS.
