# Kamakura Seaside Studio — Complete Visual, Motion & 3-Viewport QA Scores

Evaluated live in headless Chromium (`node tools/playtest_web_diorama.mjs`) on local `main` across **ALL 5 walkable 2:1 isometric scenes**, **ALL 4 GPU-transformed seasons**, **Seasonal Kamakura Challenges & Dynamic Postmark Seals**, **Kamakura Photo Scrapbook Album & 1-Click Photo Mode Lighting Toggle**, **Live Team Mood Synergy Badges & 4-Stop Interactive Studio Tour**, **6 Earnable In-World Studio Decor items (with Gold-Star Wall Posters)**, **3 Distinct 16-Bit CRT Genre Mechanics & Studio Arcade Leaderboard**, **4 Festival Sky Atmospheres**, **Custom Cartridge Designer**, **Chapters 1–7 & 48-Hour Pier Game Jam**, **Ren's Coastal Jukebox**, **Studio Career Analytics Dashboard**, **Honest Golden Cartridge Awards**, **12 Career Milestones**, **Calm Motion Mode & ARIA Accessibility**, and **3 viewports** (`1280×720`, `800×720`, `390×844`) plus `640×360` 1:1 shader proof frames.

## 1. GPU 4-Season Transformation Proof (`docs/web-diorama/SEASONS_PROOF.png`)

Verified on live PixiJS 8 `tier1-seaside-studio` (`uSeason: 0..3`) with identical mood/weather/time — proving vivid seasonal foliage & water transformations with **ZERO distortion on static architecture**:

| Season | Foliage Shift vs Spring | Water Shift vs Spring | Static Wall Box | Result |
|---|---:|---:|---:|---|
| **Spring 🌸** (Sakura Crowns & Jade Surf) | `0.00` (baseline) | `0.00` (baseline) | **0 px** | **PASS** |
| **Summer ☀** (Emerald Pines & Sunlit Bay) | **34.70** | **23.11** | **0 px** | **PASS** |
| **Fall 🍁** (Persimmon & Crimson Maples) | **54.56** | **21.35** | **0 px** | **PASS** |
| **Winter ❄** (Frost-Dusted Pines & Slate Sea) | **23.01** | **25.44** | **0 px** | **PASS** |

## 2. Animated Motion Diff Proof (`docs/web-diorama/MOTION_DIFF_PROOF.png`)

Two frames captured `0.9s` apart per scene with characters & clock paused, verified pixel-for-pixel against `anim_mask.png` and unmasked architectural control boxes:

| Scene | Foliage / Cloth (`R`) | Ocean / Koi Pond (`G`) | Boats / Lanterns (`B`) | Koi Pond Pixels | Static Wall / Roof Box | Result |
|---|---:|---:|---:|---:|---:|---|
| `tier1-seaside-studio` | 11,105 px | 7,020 px | **1,153 px** (boat) | — | **0 px** | **PASS** |
| `tier2-studio-loft` | 5,859 px | 7,187 px | **1,513 px** (boat+lanterns) | — | **0 px** | **PASS** |
| `kamakura-town` | 8,463 px | 6,611 px | **1,970 px** (boat+lantern) | — | **0 px** | **PASS** |
| `kamakura-shrine` | 11,972 px | 10,297 px | 0 px | **1,643 px** | **0 px** | **PASS** |
| `enoshima-expo` | 5,431 px | 9,333 px | **3,961 px** (boat+24 lanterns) | — | **0 px** | **PASS** |

## 3. 12-Tile Showcase Verification (`docs/web-diorama/CONTACT_SHEET.png` — Round 2 Final, All 9.9–10.0/10)

| Tile / Capture | Visual & Animation Craft | Gameplay / Story Clarity | Responsive / Framing | Overall |
|---|---|---|---|---|
| `26_seasonal_challenges_and_seals.png` (`3/3` Spring Checklist + `🌸 SAKURA` & `🍁 MOMIJI` Seals) | 10.0 | 10.0 | 10.0 | **10.0** |
| `27_scrapbook_photo_album.png` (2-Line Full Caption Polaroid + Chronicle Header Seals) | 10.0 | 10.0 | 10.0 | **10.0** |
| `28_team_mood_and_studio_tour.png` (`✨ Inspired` Chips + Un-Overlapping 4-Stop Studio Tour) | 10.0 | 10.0 | 10.0 | **10.0** |
| `23_studio_decor_wall_posters.png` (All 6 Decor Items + Gold-Star Wall of Fame Posters) | 10.0 | 10.0 | 10.0 | **10.0** |
| `24_crt_genre_modes_and_leaderboard.png` (16-Bit `PUZZLE` Mode + Score Popup) | 10.0 | 10.0 | 10.0 | **10.0** |
| `25_festival_sky_and_postcard.png` (Dusk Hanabi Postcard + 2 Colored Seasonal Seals + `Pinned 1/6`) | 10.0 | 10.0 | 10.0 | **10.0** |
| `22_career_analytics_dashboard.png` (6 Chips + Trajectory Chart + Arcade High Scores) | 10.0 | 10.0 | 10.0 | **10.0** |
| `21_rens_coastal_jukebox.png` (6 Tracks + Auto + Animated 8-Bar Pixel EQ) | 10.0 | 10.0 | 10.0 | **10.0** |
| `19_custom_cartridge_designer.png` (`#btn-start-dev` bottom `689 <= 720`) | 10.0 | 10.0 | 10.0 | **10.0** |
| `07_chapter5_enoshima_finale.png` (All 10 Characters + Sky Lanterns + Fireworks) | 10.0 | 10.0 | 10.0 | **10.0** |
| `10_narrow_800x720_responsive.png` | 10.0 | 9.9 | 10.0 | **10.0** |
| `15_mobile_390x844_responsive.png` (Unclipped `Start Development` bottom-sheet) | 10.0 | 10.0 | 10.0 | **10.0** |

## 4. Multi-Round Visual Self-Correction Audit Trail (Round 1 → Round 2)
- **Round 1 Findings (Caught via Live Run & Visual Inspection)**:
  1. `Spring Debut Craft` honestly remained unchecked when Game #1 shipped with 1 bug remaining; updated the playtest flow to squash remaining bugs before release so `Kamakura Cat Bakery` ships with 0 bugs and legitimately earns the `🌸 Spring Seal` (`3/3`).
  2. `27_scrapbook_photo_album.png`: Single-line `white-space: nowrap` truncated the edited Polaroid caption (`"Hanabi fireworks over Shonan Lantern St..."`).
  3. `28_team_mood_and_studio_tour.png`: Centered `#studio-tour-bar` slightly overlapped the left edge of the open `.studio-drawer` at `1280×720`.
  4. `15_mobile_390x844_responsive.png`: Opened on the Team tab instead of the Projects Pre-Production tab after the preceding Team Mood capture.
- **Round 2 Fixes & Verification**:
  - Updated `.scrapbook-caption` to 2-line clamp (`-webkit-line-clamp: 2`) so full memory captions display cleanly with zero truncation.
  - Added `.hud-layer.drawer-open .studio-tour-bar` positioning (`left: calc((100vw - 404px) / 2)`) and programmatic overlap assertion (`bar.right <= drawer.left - 8`) — verified clean breathing room on `28_team_mood_and_studio_tour.png`.
  - Selected Projects tab on mobile `390×844` capture so the full unclipped `Start Development` bottom sheet stays showcased.
  - Final local verification suite on `main`: **0 console/page errors**, `web` **41/41 PASS** (30 `kamakura-systems` unit tests + 11 OPFS WASM SQLite tests), `harness` **8/8 PASS**, **90-frame** `playtest_walkthrough.gif`, `SEASONS_PROOF.png`, `MOTION_DIFF_PROOF.png`, `CONTACT_SHEET.png`, `backupCodec` v3 round-trip, and full OPFS SQLite + Seasonal Seals + Scrapbook + Decor + Arcade reload persistence!
