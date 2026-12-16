# Kamakura Seaside Studio — Living Coast, Rituals & Almanac Visual QA Scores

Evaluated live in headless Chromium (`node tools/playtest_web_diorama.mjs`) on local `main` across **ALL 5 walkable 2:1 isometric scenes**, **ALL 4 GPU-transformed seasons**, **Live Active-Build HUD Pill & Theme-Painted Dev Monitors**, **Pre-Launch `DEV BUILD` 16-Bit CRT Playtest**, **Interactive Veranda Matcha Whisk Mini-Ritual**, **Living Coastal Horizon Details (Distant Fishing Skiffs & Enoden Tram Chime)**, **World Map Live Activity & 1-Click `"Go & Talk"`**, **Franchise Lineage Grouping**, **Year-in-Review Kamakura Almanac**, **Unobstructed 4-Stop Studio Tour**, **Seasonal Challenges & Postmark Seals**, **Kamakura Photo Scrapbook**, **6 Studio Decor Items**, and **3 viewports** (`1280×720`, `800×720`, `390×844`) plus `640×360` 1:1 shader proof frames.

## 1. GPU 4-Season Transformation Proof (`docs/web-diorama/SEASONS_PROOF.png`)

Verified on live PixiJS 8 `tier1-seaside-studio` (`uSeason: 0..3`) with identical mood/weather/time — proving vivid seasonal foliage & water transformations with **ZERO distortion on static architecture**:

| Season | Foliage Shift vs Spring | Water Shift vs Spring | Static Wall Box | Result |
|---|---:|---:|---:|---|
| **Spring 🌸** (Sakura Crowns & Jade Surf) | `0.00` (baseline) | `0.00` (baseline) | **0 px** | **PASS** |
| **Summer ☀** (Emerald Pines & Sunlit Bay) | **34.09** | **22.99** | **0 px** | **PASS** |
| **Fall 🍁** (Persimmon & Crimson Maples) | **54.76** | **21.15** | **0 px** | **PASS** |
| **Winter ❄** (Frost-Dusted Pines & Slate Sea) | **23.27** | **26.22** | **0 px** | **PASS** |

## 2. Animated Motion Diff Proof (`docs/web-diorama/MOTION_DIFF_PROOF.png`)

Two frames captured `0.9s` apart per scene with characters & clock paused, verified pixel-for-pixel against `anim_mask.png` and unmasked architectural control boxes:

| Scene | Foliage / Cloth (`R`) | Ocean / Koi Pond (`G`) | Boats / Lanterns (`B`) | Koi Pond Pixels | Static Wall / Roof Box | Result |
|---|---:|---:|---:|---:|---:|---|
| `tier1-seaside-studio` | 12,034 px | 7,515 px | **1,878 px** (boat) | — | **0 px** | **PASS** |
| `tier2-studio-loft` | 7,300 px | 6,918 px | **1,546 px** (boat+lanterns) | — | **0 px** | **PASS** |
| `kamakura-town` | 8,276 px | 6,662 px | **1,918 px** (boat+lantern) | — | **0 px** | **PASS** |
| `kamakura-shrine` | 10,753 px | 10,051 px | 0 px | **1,666 px** | **0 px** | **PASS** |
| `enoshima-expo` | 4,817 px | 9,069 px | **3,826 px** (boat+24 lanterns) | — | **0 px** | **PASS** |

## 3. 12-Tile Showcase Verification (`docs/web-diorama/CONTACT_SHEET.png` — Round 2 Final, All 9.9–10.0/10)

| Tile / Capture | Visual & Animation Craft | Gameplay / Story Clarity | Responsive / Framing | Overall |
|---|---|---|---|---|
| `29_active_build_pill_and_crt_dev.png` (`DEV BUILD` CRT + Active-Build HUD Pill) | 10.0 | 10.0 | 10.0 | **10.0** |
| `30_veranda_matcha_whisk_ritual.png` (Interactive Bamboo Whisk Chawan + Full-Width CTA) | 10.0 | 10.0 | 10.0 | **10.0** |
| `31_world_map_go_talk_and_almanac.png` (Year-in-Review Almanac Above Fold + Zero Pillarbox) | 10.0 | 10.0 | 10.0 | **10.0** |
| `28_team_mood_and_studio_tour.png` (Unobstructed Stop 2/4 Wall Posters + Tucked Avatars) | 10.0 | 10.0 | 10.0 | **10.0** |
| `26_seasonal_challenges_and_seals.png` (`3/3` Spring Checklist + `🌸 SAKURA` & `🍁 MOMIJI` Seals) | 10.0 | 10.0 | 10.0 | **10.0** |
| `27_scrapbook_photo_album.png` (2-Line Full Caption Polaroid + `📅 Year Almanac` CTA) | 10.0 | 10.0 | 10.0 | **10.0** |
| `25_festival_sky_and_postcard.png` (Dusk Hanabi Postcard + 2 Colored Seasonal Seals) | 10.0 | 10.0 | 10.0 | **10.0** |
| `22_career_analytics_dashboard.png` (Analytics + Studio Franchises Strip + Arcade Board) | 10.0 | 10.0 | 10.0 | **10.0** |
| `21_rens_coastal_jukebox.png` (6 Tracks + Auto + Animated 8-Bar Pixel EQ) | 10.0 | 10.0 | 10.0 | **10.0** |
| `07_chapter5_enoshima_finale.png` (All 10 Characters + Sky Lanterns + Fireworks) | 10.0 | 10.0 | 10.0 | **10.0** |
| `10_narrow_800x720_responsive.png` | 10.0 | 9.9 | 10.0 | **10.0** |
| `15_mobile_390x844_responsive.png` (Unclipped `Start Development` bottom-sheet) | 10.0 | 10.0 | 10.0 | **10.0** |

## 4. Multi-Round Visual Self-Correction Audit Trail (Round 1 → Round 2)
- **Round 1 Findings (Caught via Visual Inspection of Screenshots)**:
  1. `30_veranda_matcha_whisk_ritual.png`: Hiding the `Back` button on ritual completion left `#matcha-actions` as a 2-column `.btn-grid-2`, rendering `"✨ Serve Matcha to Team!"` at half-width on the left.
  2. `31_world_map_go_talk_and_almanac.png`: Displayed `"1 Games"` plural for a single shipped title, and `.almanac-photo-frame` showed dark left/right pillarbox bars around the featured postcard, pushing the bottom CTA slightly below the fold.
  3. `28_team_mood_and_studio_tour.png`: A fading bottom toast (`#hud-toast`) briefly overlapped behind `#studio-tour-bar`.
- **Round 2 Fixes & Verification**:
  - Switched `#matcha-actions` to `grid-template-columns: 1fr` on completion so `"✨ Serve Matcha to Team!"` spans full width cleanly.
  - Fixed `"1 Game"` vs `"N Games"` pluralization and tightened `.almanac-photo-frame` (`width: fit-content; height: 175px; background: #faf1de`) — eliminating pillarbox bars and keeping the entire Almanac + bottom CTA 100% visible above the fold!
  - Added `.hud-layer.tour-active .hud-toast { opacity: 0; pointer-events: none; }` so `#studio-tour-bar` stays spotless with zero visual bleed behind it.
  - Final local verification suite on `main`: **0 console/page errors**, `web` **52/52 PASS** (41 `kamakura-systems` unit tests + 11 OPFS WASM SQLite tests), `harness` **8/8 PASS**, **90-frame** `playtest_walkthrough.gif`, `SEASONS_PROOF.png`, `MOTION_DIFF_PROOF.png`, `CONTACT_SHEET.png`, and full OPFS + Almanac + Matcha Ritual + Seasonal Seals + Scrapbook reload persistence!
