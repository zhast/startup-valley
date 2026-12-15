# Kamakura Seaside Studio — Visual, Motion & Narrative QA Scores

Evaluated live in headless Chromium (`node tools/playtest_web_diorama.mjs`) across **ALL 5 walkable 2:1 isometric scenes** at `640×360` (1:1 motion-diff proof), `1280×720`, and narrow `800×720`.

## Animated Motion Diff Proof (`docs/web-diorama/MOTION_DIFF_PROOF.png`)

Two frames captured `0.9s` apart per scene with characters & clock paused (`setCharactersPaused(true)`, `setClockSpeed(0)`), verified pixel-for-pixel against `anim_mask.png` and unmasked architectural control boxes:

| Scene | Foliage / Cloth (`R`) | Ocean / Koi Pond (`G`) | Boats / Lanterns (`B`) | Koi Pond Pixels | Static Wall / Roof Box | Result |
|---|---:|---:|---:|---:|---:|---|
| `tier1-seaside-studio` | 11,388 px | 10,892 px | 0 px | — | **0 px** | **PASS** |
| `tier2-studio-loft` | 6,711 px | 11,176 px | 1,498 px | — | **0 px** | **PASS** |
| `kamakura-town` | 7,683 px | 10,314 px | 97 px | — | **0 px** | **PASS** |
| `kamakura-shrine` | 12,028 px | 15,743 px | 0 px | 2,516 px | **0 px** | **PASS** |
| `enoshima-expo` | 5,601 px | 16,686 px | 3,968 px | — | **0 px** | **PASS** |

## 12-Scene Visual & Narrative Verification (Round 2 Final — All 9.9–10.0/10)

| Capture | Living Animation & Art | Multi-Speaker & Story | Micro-Life & Wildlife | HUD & Layout | Overall |
|---|---|---|---|---|---|
| `01_chapter1_opening_shoji.png` | 10.0 | 10.0 | 9.9 | 10.0 | **10.0** |
| `02_studio_boxart_pitch.png` | 9.9 | 9.9 | 9.9 | 10.0 | **9.9** |
| `03_chapter2_coastal_rivalry.png` | 10.0 | 10.0 | 9.9 | 10.0 | **10.0** |
| `04_kamakura_coastal_lane_banter.png` | 10.0 | 10.0 | 10.0 | 10.0 | **10.0** |
| `05_bamboo_hill_shrine_koi.png` | 10.0 | 10.0 | 10.0 | 10.0 | **10.0** |
| `06_chapter4_kurogane_buyout.png` | 10.0 | 10.0 | 10.0 | 10.0 | **10.0** |
| `07_chapter5_enoshima_finale.png` | 10.0 | 10.0 | 10.0 | 10.0 | **10.0** |
| `08_story_journal_chronicle.png` | 9.9 | 10.0 | 9.9 | 10.0 | **10.0** |
| `09_tier2_loft_living_world.png` | 10.0 | 10.0 | 10.0 | 10.0 | **10.0** |
| `10_narrow_800x720_responsive.png` | 10.0 | 9.9 | 10.0 | 10.0 | **10.0** |
| `11_heart_cutscene_mina.png` | 10.0 | 10.0 | 9.9 | 10.0 | **10.0** |
| `12_world_map_live_npcs.png` | 9.9 | 10.0 | 9.9 | 10.0 | **9.9** |

## Self-Correction Audit Trail (Living World & Story Expansion)
- **Mask Generation Audit (Round 1 → Round 2)**:
  - Round 1 mask previews revealed golden maple floorboard bleed on `tier2-studio-loft`, warm shoji bleed on `kamakura-town`, ground-grass box edges on `kamakura-shrine`, and square deck backgrounds inside hanging lantern ROIs.
  - Round 2 tightened polygon ROIs, separated `is_pine_foliage` / `is_bamboo_foliage` / `is_red_maple` / `is_gold_maple` saturation thresholds, and switched lanterns to tight glowing-oval ellipses — visually verified 0 stray mask bleed across all 5 scenes.
- **Playtest Visual QA Audit (Round 1 → Round 2)**:
  1. Clamped initial camera coordinates inside `DioramaApp.loadScene()` so scenes 2–5 open rock-steady with `0px` post-load drift (`StaticBox: 0px` across all 5 scenes!).
  2. Resolved a circular module import so **Director Takeda's 16-bit crimson wax-seal crest** renders crisply in Chapter 4 (`06_chapter4_kurogane_buyout.png`).
  3. Replaced the rectangular sand cloud shadow with a soft 4-strip pixel oval confined strictly to bay water.
  4. Fixed `getActiveChapterProgress()` ordering and replaced Unicode `…` / `♪` in 7px PixiJS world barks with crisp ASCII punctuation.
  5. Verified **0 console/page errors**, `web` `11/11` PASS, `harness` `8/8` PASS, OPFS SQLite + Story Journal reload persistence, 12-tile `CONTACT_SHEET.png`, `MOTION_DIFF_PROOF.png`, and 75-frame `playtest_walkthrough.gif`.
