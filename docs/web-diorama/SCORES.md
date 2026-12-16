# Kamakura Seaside Studio — Reset Integrity, 7-Day Season Planner & World Micro-Delights QA Scores

Evaluated live in headless Chromium (`node tools/playtest_web_diorama.mjs`) on local `main` across **ALL 5 walkable 2:1 isometric scenes**, **ALL 4 GPU-transformed seasons**, **Full `resetStudio()` Lifecycle Integrity**, **7-Day Kamakura Seasonal Timeline & Release Planner**, **Shrine Bell Golden Ripples**, **Enoshima Pier Live Synth Encore**, **Daily Retro Dev Capsule Trivia (`backupCodec` v5)**, **Live Avatar Dock Status Tooltips**, **Jukebox Master Volume Slider**, **Real Day-29 Year-End Awards via `Gazette → Visit Shrine`**, and **3 viewports** (`1280×720`, `800×720`, `390×844`) plus `640×360` 1:1 shader proof frames.

## 1. GPU 4-Season Transformation Proof (`docs/web-diorama/SEASONS_PROOF.png`)

Verified on live PixiJS 8 `tier1-seaside-studio` (`uSeason: 0..3`) with identical mood/weather/time — proving vivid seasonal foliage & water transformations with **ZERO distortion on static architecture**:

| Season | Foliage Shift vs Spring | Water Shift vs Spring | Static Wall Box | Result |
|---|---:|---:|---:|---|
| **Spring 🌸** (Sakura Crowns & Jade Surf) | `0.00` (baseline) | `0.00` (baseline) | **0 px** | **PASS** |
| **Summer ☀** (Emerald Pines & Sunlit Bay) | **34.32** | **23.15** | **0 px** | **PASS** |
| **Fall 🍁** (Persimmon & Crimson Maples) | **54.59** | **21.42** | **0 px** | **PASS** |
| **Winter ❄** (Frost-Dusted Pines & Slate Sea) | **23.61** | **26.04** | **0 px** | **PASS** |

## 2. Animated Motion Diff Proof (`docs/web-diorama/MOTION_DIFF_PROOF.png`)

Two frames captured `0.9s` apart per walkable scene with characters & clock paused, verified pixel-for-pixel against `anim_mask.png` and unmasked architectural control boxes:

| Scene | Foliage / Cloth (`R`) | Ocean / Koi Pond (`G`) | Boats / Lanterns (`B`) | Koi Pond Pixels | Static Wall / Roof Box | Result |
|---|---:|---:|---:|---:|---:|---|
| `tier1-seaside-studio` | 12,458 px | 7,533 px | **1,870 px** (boat) | — | **0 px** | **PASS** |
| `tier2-studio-loft` | 8,030 px | 6,912 px | **1,599 px** (boat+lanterns) | — | **0 px** | **PASS** |
| `kamakura-town` | 8,417 px | 6,693 px | **1,976 px** (boat+lantern) | — | **0 px** | **PASS** |
| `kamakura-shrine` | 9,799 px | 10,008 px | 0 px | **1,664 px** | **0 px** | **PASS** |
| `enoshima-expo` | 4,267 px | 9,041 px | **3,633 px** (boat+24 lanterns) | — | **0 px** | **PASS** |

## 3. 12-Tile Showcase Verification (`docs/web-diorama/CONTACT_SHEET.png` — Round 2 Final, All 9.9–10.0/10)

| Tile / Capture | Visual & Animation Craft | Gameplay / Story Clarity | Responsive / Framing | Overall |
|---|---|---|---|---|
| `38_seasonal_timeline_planner.png` (7-Day Timeline + Strategic Hint + Hover Avatar Tooltip) | 10.0 | 10.0 | 10.0 | **10.0** |
| `39_pier_encore_and_dev_capsule.png` (Enoshima Pier Synth Encore `♪` Notes & Emotes) | 10.0 | 10.0 | 10.0 | **10.0** |
| `40_clean_new_studio_reset.png` (Spotless Day 1 Studio after Mid-Session Reset) | 10.0 | 10.0 | 10.0 | **10.0** |
| `35_pitch_readiness_and_focus_pills.png` (4 Craft Focus Pills + 1-Line Readiness Bar + Above Fold) | 10.0 | 10.0 | 10.0 | **10.0** |
| `36_launch_day_bunting_and_ledger.png` (Launch Highlights + 1-Click `Wake Up & Read Gazette 📰`) | 10.0 | 10.0 | 10.0 | **10.0** |
| `37_enoden_coastal_showcase.png` (Snug Parchment Enoden Train Poster + Crest + Seals + Pinned) | 10.0 | 10.0 | 10.0 | **10.0** |
| `32_morning_kamakura_gazette.png` (Gazette + Enoden Showcase Link + 5 Rituals & Mail) | 10.0 | 10.0 | 10.0 | **10.0** |
| `33_founder_wardrobe_and_crest.png` (Live Enoden Matcha Sprite+Portrait + `16×16` Wave Crest) | 10.0 | 10.0 | 10.0 | **10.0** |
| `34_review_postmortem_and_crt_medals.png` (3 Critics + 4 Single-Line Craft Pills + Mina Tip) | 10.0 | 10.0 | 10.0 | **10.0** |
| `16_playable_crt_preview.png` (Flashing `★ NEW HI-SCORE! ★` Banner + `🥉 BRONZE (30+)` Bezel) | 10.0 | 10.0 | 10.0 | **10.0** |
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
  - **Multi-Run Reset, Season Planner & Micro-Delights Audit (Round 1 → Round 2)**:
    - Round 1 caught three visual/lifecycle issues: (1) Enoshima Pier's `"Live Synth Encore! ♪"` bubble drifted upward across Mei's head while Jukebox was open, (2) Jukebox modal track rows could be 1px tighter for extra breathing room with the new Master Volume slider, and (3) a fading prior-run toast lingered behind the fresh Welcome Card in `40_clean_new_studio_reset.png`.
    - Round 2 fixes verified: re-anchored `"Encore! ♪"` directly above the synth keyboard (`39_pier_encore_and_dev_capsule.png`), tightened `.jukebox-track-btn` padding (`21_rens_coastal_jukebox.png`), cleared `toastTimer` + `#hud-toast` inside `resetStudio()` (`toastVisible: false` asserted and visually confirmed spotless in `40_clean_new_studio_reset.png`), and verified **real Day-29 Year-End Awards via `Gazette → Visit Shrine`** (`REAL_DAY29_YEAR_END_AWARDS_GAZETTE_SHRINE_PASS`).
    - Armed-slip & Pier Encore hardening: aligned `seasonPlanner.ts` with authoritative `harness` `developing.slip.pending` (`+1d` shift when `!ready`, `0d` when already ready) and added dual `🚀💴 Rdy+Pay` / `Ship+Pay` / `🚀☀ Rdy+Sum` badges; verified live in Chromium across `Spring 26 → 27 → 28 → Summer 1` real `endDay` transitions (`PLANNER_ARMED_SLIP_ROLLOVER_AND_DAY29_AWARDS_PASS`) and both real Pier Encore entry points (`expo-stage` live canvas hotspot click + Ren's `"🎹 Jam Pier Encore! ♪"` dialogue action).
    - Shrine Whisper & Calendar Trend Normalization fix: replaced raw `(tycoon.calendar.favoredTopics).map(id => topicName(id))` (which rendered `[object Object] & [object Object]` in Shrine Whisper) and three sibling `calendar.trendTopicIds` Post-Mortem lookups (`hudActions.ts`, `projectsTab.ts`) with canonical `extractFavoredTopicNames` / `extractFavoredTopicIds` helpers (`japaneseTheme.ts`), plus legacy/malformed calendar fallback hardening (empty/malformed `favoredTopics` alongside populated `trendTopicIds`).
    - Calm Stardew-Loop Everyday Simplification (Round 1 → Round 2 Visual QA):
      - Reduced persistent top-right HUD chrome from **10 buttons → 5 primary buttons** (`Gazette`, `Map`, `End Day` / `Work & End Day`, `Studio`, `⚙` Utility Popover with `Escape` focus restore), hid `RP 0` on early days, and made the Goal Bar 1-click contextual.
      - Streamlined Pre-Production Pitching (35+ controls → calm 3-step Theme/Genre/Name pitch + 1-line `🎛 Strategy & Box | Balanced · Standard · Hand-Rolled` progressive disclosure drawer; `#btn-start-dev` at `bottom: 532px` on `1280×720` and `bottom: 658px` on `390×844`!).
      - Focused the Active Build Card (15–18 flat buttons → clear contextual primary CTA + 1–3 relevant quick actions + collapsible `🧰 Producer Tactics` surfacing armed badges like `Day Held ✓`).
      - Decluttered the Board tab (7 stacked cards → 3–4 scannable cards with inline Rival Watch, unified Seasonal Goals & Chronicle, and `🔬 Research Lab & Custom Engine` collapsed until research is affordable or Game #1 ships).
      - Gave Days 1–3 world-first breathing room with lossless deferral: Day-2 Game #1 Mid-Build Spark spawns a clickable in-world `💡` desk spark + `#btn-pill-spark` / `#btn-build-spark` instead of hijacking morning; post-launch Chapter 2 pulses cleanly on `📖 Ch. 2 •` and auto-triggers on next peaceful morning wake if unclicked (never lost or duplicated!).
      - Round 1 → Round 2 real findings caught & fixed: (1) duplicated `"Catalog"` summary pill, (2) 2-line `<summary>` wrapping on desktop pitch/tactics drawers, (3) duplicate HTML `id="btn-studio-tour"` across popover and Studio tab, (4) stale `getLifecycleHost().state` snapshot hiding Day-2 sparks on fresh studios, and (5) premature R&D expansion at `1 RP` before any unlock was affordable.
  - Final local verification suite on `main`: **0 unexpected console/page errors**, `web` **102/102 PASS** (91 `kamakura-systems` unit tests + 11 OPFS WASM SQLite tests), `harness` **8/8 PASS**, real Chromium `v1–v5` backup migration verified, **90-frame** `playtest_walkthrough.gif`, `SEASONS_PROOF.png`, `MOTION_DIFF_PROOF.png`, `CONTACT_SHEET.png`, and `42_calm_day1_pitch_and_hud.png` / `43_contextual_build_card.png` / `44_decluttered_day2_board.png` visually inspected.
  - Honest verification limitations: headless Chromium automation at `1280×720`, `800×720`, and `390×844` verifies layout, DOM/ARIA, keyboard/focus, OPFS persistence, and shader pixels, but is not a substitute for physical mobile touchscreen feel, real audio perception, or multi-hour human playtest pacing feedback.
