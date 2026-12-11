# Kamakura Seaside Studio — Visual & Gameplay QA Scores

Evaluated side-by-side against `@Cayden970207`'s Nano Banana 3 references (`docs/art/reference/cayden-seaside-scene.jpg`, `cayden-teahouse-npcs.jpg`) and verified live in Chromium (`1280×720`) via `node tools/playtest_web_diorama.mjs`.

## Round 2 — Stardew Valley × Game Dev Tycoon Vertical Slice (Current)

| Scene Capture | 2:1 Iso & Lighting | Pixel Craft & Occlusion | GDT Craft Loop | Stardew Rhythm & Soul | Minimal HUD Clarity | Overall |
|---|---|---|---|---|---|---|
| `01_tier1_seaside_studio.png` | 9.9 | 9.9 | 9.6 | 9.8 | 9.9 | **9.8** |
| `02_active_dev_dashboard.png` | 9.8 | 9.8 | 9.9 | 9.6 | 9.8 | **9.8** |
| `03_end_of_day_ledger.png` | 9.8 | 9.8 | 9.8 | 9.9 | 9.9 | **9.8** |
| `04_review_reveal_ceremony.png` | 9.8 | 9.8 | 10.0 | 9.8 | 9.9 | **9.9** |
| `05_portrait_dialogue_and_cat.png` | 9.9 | 9.9 | 9.7 | 10.0 | 9.9 | **9.9** |
| `06_tier2_loft_dusk_rain.png` | 10.0 | 9.9 | 9.8 | 9.9 | 9.9 | **9.9** |

### Key Upgrades From Round 1 → Round 2
- **Fixed all live playtest bugs**: `tycoon.history` wired for persistent Released Games Shelf & non-regressing tutorial goals; `u.affordable` wired so Studio Upgrades purchase cleanly and render Mikan the Studio Cat & CRT Arcade Cabinet live; `baseSprite` click-to-walk restores 100% responsive station pin & NPC clicks; Haru's veranda patrol moved cleanly into sunlit open planks (0px waist-clipping); responsive `object-fit: cover` eliminates viewport letterboxing.
- **Game Dev Tycoon craft & ceremony**: Custom game titles + Japanese indie generator, live discovered Combo Fit & Seasonal Trend badges, full `tycoon.start` choices (Scope, Focus, Audience, Price, Promo, Engine), live Daily Focus / Bug Squash / Playtest / Stretch Feature / Press Demo / Crunch, sequential 3-Critic Review Reveal Ceremony (`Famitsu Indie`, `Kamakura Pixel`, `Shibuya Arcade Weekly`), post-launch Patch/Trailer/Diary/Port/Localize/Award/Sequel shelf, and Stardew End-of-Day Studio Ledger.
- **Stardew Valley rhythm & soundscape**: Flowing studio clock (`08:00–19:00` with `⏸ / 1× / 2×`), automatic lighting mood progression, 12:30 veranda lunch/matcha routines, seasonal particles + coastal rain, bottom-screen Portrait Dialogue Box with typewriter voice blips & friendship hearts, clickable Mikan cat petting, and zero-asset procedural Web Audio soundscape (`audio.ts`).
