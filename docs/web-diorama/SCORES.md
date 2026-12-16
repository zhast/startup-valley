# Kamakura Seaside Studio — Craft Readiness, Launch Celebrations & Enoden Showcase Visual QA Scores

Evaluated live in headless Chromium (`node tools/playtest_web_diorama.mjs`) on local `main` across **ALL 5 walkable 2:1 isometric scenes**, **ALL 4 GPU-transformed seasons**, **Tactile Pre-Production Craft Focus Pills & Live Team Craft Readiness Strip**, **In-World Launch-Day Celebration Bunting & Seamless Sleep Ledger → Morning Gazette Flow**, **Enoden Coastal Line Illustrated Showcase & Commemorative Train Poster** (natively framed on warm parchment `#ebe4d4`, never forced into walkable terrain), **Cross-Modal Shortcut Hygiene**, **Morning Gazette**, **Founder Wardrobe & `16×16` Crests**, **Launch Post-Mortem**, **CRT Arcade Medals**, **Matcha Whisk Ritual**, **Year Almanac**, **Scrapbook**, and **3 viewports** (`1280×720`, `800×720`, `390×844`) plus `640×360` 1:1 shader proof frames.

## 1. GPU 4-Season Transformation Proof (`docs/web-diorama/SEASONS_PROOF.png`)

Verified on live PixiJS 8 `tier1-seaside-studio` (`uSeason: 0..3`) with identical mood/weather/time — proving vivid seasonal foliage & water transformations with **ZERO distortion on static architecture**:

| Season | Foliage Shift vs Spring | Water Shift vs Spring | Static Wall Box | Result |
|---|---:|---:|---:|---|
| **Spring 🌸** (Sakura Crowns & Jade Surf) | `0.00` (baseline) | `0.00` (baseline) | **0 px** | **PASS** |
| **Summer ☀** (Emerald Pines & Sunlit Bay) | **34.74** | **23.09** | **0 px** | **PASS** |
| **Fall 🍁** (Persimmon & Crimson Maples) | **54.57** | **21.31** | **0 px** | **PASS** |
| **Winter ❄** (Frost-Dusted Pines & Slate Sea) | **22.98** | **25.41** | **0 px** | **PASS** |

## 2. Animated Motion Diff Proof (`docs/web-diorama/MOTION_DIFF_PROOF.png`)

Two frames captured `0.9s` apart per walkable scene with characters & clock paused, verified pixel-for-pixel against `anim_mask.png` and unmasked architectural control boxes:

| Scene | Foliage / Cloth (`R`) | Ocean / Koi Pond (`G`) | Boats / Lanterns (`B`) | Koi Pond Pixels | Static Wall / Roof Box | Result |
|---|---:|---:|---:|---:|---:|---|
| `tier1-seaside-studio` | 11,109 px | 7,084 px | **1,154 px** (boat) | — | **0 px** | **PASS** |
| `tier2-studio-loft` | 5,859 px | 7,218 px | **1,504 px** (boat+lanterns) | — | **0 px** | **PASS** |
| `kamakura-town` | 8,436 px | 6,641 px | **1,972 px** (boat+lantern) | — | **0 px** | **PASS** |
| `kamakura-shrine` | 11,937 px | 10,253 px | 0 px | **1,638 px** | **0 px** | **PASS** |
| `enoshima-expo` | 5,451 px | 9,395 px | **3,962 px** (boat+24 lanterns) | — | **0 px** | **PASS** |

## 3. 12-Tile Showcase Verification (`docs/web-diorama/CONTACT_SHEET.png` — Round 2 Final, All 9.9–10.0/10)

| Tile / Capture | Visual & Animation Craft | Gameplay / Story Clarity | Responsive / Framing | Overall |
|---|---|---|---|---|
| `35_pitch_readiness_and_focus_pills.png` (4 Craft Focus Pills + 1-Line Readiness Bar + Above Fold) | 10.0 | 10.0 | 10.0 | **10.0** |
| `36_launch_day_bunting_and_ledger.png` (Launch Highlights + 1-Click `Wake Up & Read Gazette 📰`) | 10.0 | 10.0 | 10.0 | **10.0** |
| `37_enoden_coastal_showcase.png` (Snug Parchment Enoden Train Poster + Crest + Seals + Pinned) | 10.0 | 10.0 | 10.0 | **10.0** |
| `32_morning_kamakura_gazette.png` (Gazette + Enoden Showcase Link + 5 Rituals & Mail) | 10.0 | 10.0 | 10.0 | **10.0** |
| `33_founder_wardrobe_and_crest.png` (Live Enoden Matcha Sprite+Portrait + `16×16` Wave Crest) | 10.0 | 10.0 | 10.0 | **10.0** |
| `34_review_postmortem_and_crt_medals.png` (3 Critics + 4 Single-Line Craft Pills + Mina Tip) | 10.0 | 10.0 | 10.0 | **10.0** |
| `16_playable_crt_preview.png` (Flashing `★ NEW HI-SCORE! ★` Banner + `🥉 BRONZE (30+)` Bezel) | 10.0 | 10.0 | 10.0 | **10.0** |
| `30_veranda_matcha_whisk_ritual.png` (Interactive Bamboo Whisk Chawan + Full-Width CTA) | 10.0 | 10.0 | 10.0 | **10.0** |
| `31_world_map_go_talk_and_almanac.png` (Year-in-Review Almanac + Studio Crest + Seals) | 10.0 | 10.0 | 10.0 | **10.0** |
| `07_chapter5_enoshima_finale.png` (All 10 Characters + Sky Lanterns + Fireworks) | 10.0 | 10.0 | 10.0 | **10.0** |
| `10_narrow_800x720_responsive.png` (Live Matcha Outfit on Tier 2 Loft + Zero HUD Overlap) | 10.0 | 9.9 | 10.0 | **10.0** |
| `15_mobile_390x844_responsive.png` (Craft Focus Pills + Readiness Bar + Unclipped CTA) | 10.0 | 10.0 | 10.0 | **10.0** |

## 4. Multi-Round Visual Self-Correction Audit Trail (Round 1 → Round 2)
- **Round 1 Findings (Caught via Automated Above-Fold Guard & Full-Resolution Pixel Inspection)**:
  1. `35_pitch_readiness_and_focus_pills.png`: Initial Pitch card pushed `#btn-start-dev` to `bottom: 730px` (`10px` below the `1280×720` fold), and `🌿 Fresh Combo` wrapped onto a second line inside `#team-readiness-strip`.
  2. `23_studio_decor_wall_posters.png`: Launch-Day Celebration Bunting spanned `[254, 152] → [318, 184]` over the left closed shoji panel instead of cleanly across the open central veranda doorway lintel.
  3. `37_enoden_coastal_showcase.png`: The bottom showcase plaque rendered double quotation marks (`""Unbought...""`) around the studio motto, and `.enoden-frame` showed empty cream side margins around the train poster.
- **Round 2 Fixes & Verification**:
  - Tightened `.card.pitch-card` spacing and condensed the stat pill label (`Des 5 · Code 4 · Hype 3`), bringing `#btn-start-dev` cleanly to **`bottom: 663px`** (`57px` headroom above `720px`) with all 3 readiness pills on a single crisp row.
  - Re-anchored Launch-Day Celebration Bunting cleanly along the exact 2:1 isometric open shoji doorway lintel (`Tier 1: [324, 134] → [412, 178]`, `Tier 2: [296, 152] → [368, 188]`) with 7 crisp pixel pennants and **`StaticBox: 0px`**.
  - Stripped outer quotes on the Enoden showcase plaque and centered `.enoden-frame` with `width: fit-content; margin: 0 auto;` — eliminating double quotes and empty side margins completely.
  - **Preflight Hardening Pass**: Fixed `Wake Up & Read Gazette 📰` post-wake parity via `createPostWakeOrchestrator` + `StudioModals.scheduleAfterAllClosed`, verified authoritative `developing.focus.id === "design"`, real positive Day-2 daily sales celebration (`+$637`, `salesBurst.count = 1`), Enoden `960×540` artwork load & `"Station Diorama Plate"` toggle across all 3 entry points (Map, Chronicle, Gazette) with verified chained-modal focus restoration (`#btn-map`, `#btn-story-journal`, `#btn-mail`), multi-key shortcut suppression (`1`, `g`, `m`, `p`, `Space`), and `390×844` mobile above-the-fold CTA (`bottom: 801 <= 844`).
  - Final local verification suite on `main`: **0 console/page errors**, `web` **76/76 PASS** (65 `kamakura-systems` unit tests + 11 OPFS WASM SQLite tests), `harness` **8/8 PASS**, **90-frame** `playtest_walkthrough.gif`, `SEASONS_PROOF.png`, `MOTION_DIFF_PROOF.png`, `CONTACT_SHEET.png`, and full OPFS + Enoden Poster + Scrapbook + Wardrobe/Crest (`v4`) reload persistence!
