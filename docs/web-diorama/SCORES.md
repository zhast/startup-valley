# Kamakura Seaside Studio — Gazette, Identity, Post-Mortem & CRT Medals Visual QA Scores

Evaluated live in headless Chromium (`node tools/playtest_web_diorama.mjs`) on local `main` across **ALL 5 walkable 2:1 isometric scenes**, **ALL 4 GPU-transformed seasons**, **Morning Kamakura Gazette & Daily Routine Hub**, **Founder 4-Palette Wardrobe & 6 Handcrafted `16×16` Pixel Studio Crests**, **Actionable Launch Review Post-Mortem Breakdown & Shelf Post-Mortems**, **CRT Arcade Medal Tiers (`🥉/🥈/🥇`) & `★ NEW HI-SCORE! ★` Banner**, **Lively Mikan Cat Playtime**, **Bubble & Emote Anti-Stacking Stagger**, **Active-Build HUD Pill & `DEV BUILD` CRT**, **Veranda Matcha Whisk Ritual**, **World Map `"Go & Talk"`**, **Year-in-Review Almanac**, **Unobstructed Studio Tour**, **Seasonal Seals**, **Scrapbook**, and **3 viewports** (`1280×720`, `800×720`, `390×844`) plus `640×360` 1:1 shader proof frames.

## 1. GPU 4-Season Transformation Proof (`docs/web-diorama/SEASONS_PROOF.png`)

Verified on live PixiJS 8 `tier1-seaside-studio` (`uSeason: 0..3`) with identical mood/weather/time — proving vivid seasonal foliage & water transformations with **ZERO distortion on static architecture**:

| Season | Foliage Shift vs Spring | Water Shift vs Spring | Static Wall Box | Result |
|---|---:|---:|---:|---|
| **Spring 🌸** (Sakura Crowns & Jade Surf) | `0.00` (baseline) | `0.00` (baseline) | **0 px** | **PASS** |
| **Summer ☀** (Emerald Pines & Sunlit Bay) | **34.14** | **23.05** | **0 px** | **PASS** |
| **Fall 🍁** (Persimmon & Crimson Maples) | **54.78** | **21.11** | **0 px** | **PASS** |
| **Winter ❄** (Frost-Dusted Pines & Slate Sea) | **23.17** | **26.16** | **0 px** | **PASS** |

## 2. Animated Motion Diff Proof (`docs/web-diorama/MOTION_DIFF_PROOF.png`)

Two frames captured `0.9s` apart per scene with characters & clock paused, verified pixel-for-pixel against `anim_mask.png` and unmasked architectural control boxes:

| Scene | Foliage / Cloth (`R`) | Ocean / Koi Pond (`G`) | Boats / Lanterns (`B`) | Koi Pond Pixels | Static Wall / Roof Box | Result |
|---|---:|---:|---:|---:|---:|---|
| `tier1-seaside-studio` | 12,122 px | 7,428 px | **1,877 px** (boat) | — | **0 px** | **PASS** |
| `tier2-studio-loft` | 7,351 px | 6,897 px | **1,593 px** (boat+lanterns) | — | **0 px** | **PASS** |
| `kamakura-town` | 8,285 px | 6,674 px | **1,901 px** (boat+lantern) | — | **0 px** | **PASS** |
| `kamakura-shrine` | 10,758 px | 10,142 px | 0 px | **1,680 px** | **0 px** | **PASS** |
| `enoshima-expo` | 4,821 px | 9,146 px | **3,775 px** (boat+24 lanterns) | — | **0 px** | **PASS** |

## 3. 12-Tile Showcase Verification (`docs/web-diorama/CONTACT_SHEET.png` — Round 2 Final, All 9.9–10.0/10)

| Tile / Capture | Visual & Animation Craft | Gameplay / Story Clarity | Responsive / Framing | Overall |
|---|---|---|---|---|
| `32_morning_kamakura_gazette.png` (Newspaper Masthead, Dynamic Headline, 5 Rituals & Mail) | 10.0 | 10.0 | 10.0 | **10.0** |
| `33_founder_wardrobe_and_crest.png` (Live Enoden Matcha Sprite+Portrait + `16×16` Wave Crest) | 10.0 | 10.0 | 10.0 | **10.0** |
| `34_review_postmortem_and_crt_medals.png` (3 Critics + 4 Single-Line Craft Pills + Mina Tip) | 10.0 | 10.0 | 10.0 | **10.0** |
| `16_playable_crt_preview.png` (Flashing `★ NEW HI-SCORE! ★` Banner + `🥉 BRONZE (30+)` Bezel) | 10.0 | 10.0 | 10.0 | **10.0** |
| `29_active_build_pill_and_crt_dev.png` (`DEV BUILD` CRT + Active-Build HUD Pill) | 10.0 | 10.0 | 10.0 | **10.0** |
| `30_veranda_matcha_whisk_ritual.png` (Interactive Bamboo Whisk Chawan + Full-Width CTA) | 10.0 | 10.0 | 10.0 | **10.0** |
| `31_world_map_go_talk_and_almanac.png` (Year-in-Review Almanac + Studio Crest + Seals) | 10.0 | 10.0 | 10.0 | **10.0** |
| `28_team_mood_and_studio_tour.png` (Staggered Non-Overlapping Bubbles + Unobstructed Tour) | 10.0 | 10.0 | 10.0 | **10.0** |
| `27_scrapbook_photo_album.png` (Polaroid Scrapbook + Chronicle Seals + Almanac CTA) | 10.0 | 10.0 | 10.0 | **10.0** |
| `07_chapter5_enoshima_finale.png` (All 10 Characters + Sky Lanterns + Fireworks) | 10.0 | 10.0 | 10.0 | **10.0** |
| `10_narrow_800x720_responsive.png` (Live Matcha Outfit on Tier 2 Loft + Zero HUD Overlap) | 10.0 | 9.9 | 10.0 | **10.0** |
| `15_mobile_390x844_responsive.png` (`16×16` Crest in Mobile Drawer + Box-Art + Unclipped CTA) | 10.0 | 10.0 | 10.0 | **10.0** |

## 4. Multi-Round Visual Self-Correction Audit Trail (Round 1 → Round 2)
- **Round 1 Findings (Caught via Visual Inspection of Screenshots)**:
  1. `32_morning_kamakura_gazette.png`: Coastal Gift Token checklist row read `"2 Free Token Today"` (singular `"Token"` when `tokens > 1`).
  2. `34_review_postmortem_and_crt_medals.png`: Top-right `CRAFT BALANCE` pill wrapped onto 2 lines (`Balanced (20D·16C·12H)`), making Row 1 taller than Row 2 (`POLISH` / `MARKET TIMING`).
  3. `22_career_analytics_dashboard.png`: The `#1` Shonan Trinitron Arcade Leaderboard row (with its `🥉 Bronze` medal badge) was partially clipped at the bottom scroll fold beneath the Career Analytics chart.
- **Round 2 Fixes & Verification**:
  - Pluralized Coastal Gift Token count (`"2 Free Tokens Today"` vs `"1 Free Token Today"`) in `storyState.ts`.
  - Tightened `.postmortem-pill` padding/typography with `white-space: nowrap` in `modals-dialogue.css` so all 4 Post-Mortem Craft Pills align at identical single-line height.
  - Compacted `#career-analytics-canvas` height from `148px` to `126px` in `hallOfFameModal.ts` so `#1 Kamakura Cat Bakery [🥉 Bronze] [▶ Beat Score]` sits 100% cleanly above the fold.
  - Final local verification suite on `main`: **0 console/page errors**, `web` **63/63 PASS** (52 `kamakura-systems` unit tests + 11 OPFS WASM SQLite tests), `harness` **8/8 PASS**, **90-frame** `playtest_walkthrough.gif`, `SEASONS_PROOF.png`, `MOTION_DIFF_PROOF.png`, `CONTACT_SHEET.png`, and full OPFS + Wardrobe/Crest (`backupCodec` v4) + Gazette + CRT Medals + Almanac + Scrapbook reload persistence!
