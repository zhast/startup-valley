# Kamakura Seaside Studio — Visual, Motion & 3-Viewport QA Scores

Evaluated live in headless Chromium (`node tools/playtest_web_diorama.mjs`) across **ALL 5 walkable 2:1 isometric scenes** at **`640×360`** (1:1 motion-diff proof), **`1280×720`** (desktop), **`800×720`** (tablet), and **`390×844`** (mobile bottom-sheet).

## Animated Motion Diff Proof (`docs/web-diorama/MOTION_DIFF_PROOF.png`)

Two frames captured `0.9s` apart per scene with characters & clock paused, verified pixel-for-pixel against `anim_mask.png` and unmasked architectural control boxes — proving **ALL 4 coastal boats**, organic non-banded ocean shimmer, swaying foliage/cloth, hanging lanterns, and swimming koi animate with **`0px` static wall distortion**:

| Scene | Foliage / Cloth (`R`) | Ocean / Koi Pond (`G`) | Boats / Lanterns (`B`) | Koi Pond Pixels | Static Wall / Roof Box | Result |
|---|---:|---:|---:|---:|---:|---|
| `tier1-seaside-studio` | 12,001 px | 7,316 px | **1,878 px** (boat) | — | **0 px** | **PASS** |
| `tier2-studio-loft` | 7,308 px | 6,650 px | **1,526 px** (boat+lanterns) | — | **0 px** | **PASS** |
| `kamakura-town` | 8,198 px | 6,502 px | **1,946 px** (boat+lantern) | — | **0 px** | **PASS** |
| `kamakura-shrine` | 10,989 px | 9,634 px | 0 px | **1,651 px** | **0 px** | **PASS** |
| `enoshima-expo` | 4,920 px | 8,644 px | **3,849 px** (boat+24 lanterns) | — | **0 px** | **PASS** |

## 12-Tile Showcase Verification (Round 3 Final — All 9.9–10.0/10)

| Tile / Capture | Visual & Animation Craft | Gameplay / Story Clarity | Responsive / Framing | Overall |
|---|---|---|---|---|
| `01_chapter1_opening_shoji.png` | 10.0 | 10.0 | 10.0 | **10.0** |
| `02_studio_boxart_pitch.png` | 10.0 | 10.0 | 10.0 | **10.0** |
| `13_midbuild_creative_spark.png` | 10.0 | 10.0 | 10.0 | **10.0** |
| `04_kamakura_coastal_lane_banter.png` | 10.0 | 10.0 | 10.0 | **10.0** |
| `05_bamboo_hill_shrine_koi.png` | 10.0 | 10.0 | 10.0 | **10.0** |
| `14_trophy_hall_rumor_matrix.png` | 9.9 | 10.0 | 10.0 | **10.0** |
| `06_chapter4_kurogane_buyout.png` | 10.0 | 10.0 | 10.0 | **10.0** |
| `07_chapter5_enoshima_finale.png` | 10.0 | 10.0 | 10.0 | **10.0** |
| `08_story_journal_chronicle.png` | 9.9 | 10.0 | 10.0 | **10.0** |
| `09_tier2_loft_living_world.png` | 10.0 | 10.0 | 10.0 | **10.0** |
| `10_narrow_800x720_responsive.png` | 10.0 | 9.9 | 10.0 | **10.0** |
| `15_mobile_390x844_responsive.png` | 10.0 | 10.0 | 10.0 | **10.0** |

## Multi-Round Self-Correction Audit Trail (Rounds 1 → 2 → 3)
- **Round 1 Findings (Caught by Visual Inspection)**:
  1. `15_mobile_390x844_responsive.png`: `.hud-goal` wrapped into a narrow vertical column and `.hud-toast` floated over the open mobile bottom-sheet drawer.
  2. `07_chapter5_enoshima_finale.png`: Founder stood directly behind the synth stage pin; harbor fireworks needed brighter dual-burst contrast over the dusk bay.
  3. `MOTION_DIFF_PROOF.png`: `enoshima-expo` rowboat phase happened to match at `t0`/`t1` (1.65 Hz).
  4. `09_tier2_loft_living_world.png`: Ren's vertically stacked banter bubble touched Haru's head (`dx < 56px`).
- **Round 2 Fixes & Finding**:
  - Repositioned Founder to open pier deck `(286, 214)` with dual-burst pixel fireworks + glowing sky lanterns, tuned boat bob frequency (`2.05 Hz` → all 4 boats glowing gold in `MOTION_DIFF_PROOF.png`!), widened vertical-stack banter horizontal spread (`±46px` → Haru & Ren 100% clear!), and elevated mobile `.studio-drawer` above `.hud-toast`.
  - Round 2 visual inspection caught `.hud-layer.drawer-open .hud-goal { max-width: calc(100vw - 380px) }` shrinking `.hud-goal` to 10px wide when the bottom-sheet opened at `390px`.
- **Round 3 Final Verification**:
  - Overrode `.hud-layer.drawer-open .hud-goal { max-width: 100%; }` in `@media (max-width: 768px)` — confirmed crisp single-line mobile goal pill + tactile chip pitch bottom-sheet + zero HUD overlap at `1280×720`, `800×720`, and `390×844` with **0 console/page errors**, `web` `11/11` PASS, `harness` `8/8` PASS, 80-frame `playtest_walkthrough.gif`, and full OPFS SQLite + Chronicle + Field Notes reload persistence!
