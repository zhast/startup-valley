# Kamakura Seaside Studio — Design & Engineering Decisions

## 1. Architecture Boundaries (Strictly Preserved)
- **Single source of offline tycoon truth**: All simulation rules, SQLite persistence (OPFS WASM), reviews, sales curves, seasons, contracts, rivals, upgrades, research, payroll, pace/raises/profit-share, and flash sales stay inside `harness/` and `web/src/worker.ts` + `web/src/bridge.ts`.
- **Clean presentation theme layer (`web/src/ui/japaneseTheme.ts`)**: Maps authoritative worker IDs (`gaming`, `course`, `standing_desk`, `creative`, etc.) to cohesive Kamakura Japanese indie game studio prose (`Pixel Dungeon`, `Cozy RPG`, `Cedar Standing Desk & Studio Cat`, `Sora`, `Famitsu Indie`, `Enoshima Pixel Expo`) without mutating `harness/` contracts or breaking `eval:offline` or Godot tests.
- **Zero runtime AI/network**: All NB3 artwork is generated ahead of time and bundled statically in `web/public/`; game cartridge Box-Art (`web/src/ui/boxArt.ts`) and per-scene soundscapes (`web/src/engine/audio.ts`) run 100% procedurally offline.

## 2. Five Walkable 2:1 Isometric Cutaway Dioramas & 16px Strip Occluders
- `tools/build_kamakura_world.py` slices 16px vertical-strip diagonal occluders with exact `zY` baselines across all 5 scenes:
  1. `tier1-seaside-studio` — Starter Kamakura Seaside Cottage (all 4 exact-ID upgrades: `standing_desk` Mikan cat, `second_monitor` Devkit CRT, `ring_light` Retro Arcade, `checkout_page` Collector Trophy)
  2. `tier2-studio-loft` — Two-Tier Expanded Ocean Loft (all 4 upgrades + true seated upper-body desk poses `36×34` crop so devs sit cleanly behind monitors)
  3. `kamakura-town` — Kamakura Coastal Lane (30 strip occluders; Aoi's Enoshima Indie Game Shop showing YOUR shipped Box-Art cartridges, Haru's Coffee Stand, Mini Shrine & Pier)
  4. `kamakura-shrine` — Bamboo Hill Shrine & Koi Garden (25 strip occluders; Omikuji fortune slip with real seasonal theme hint, cedar bell gong, wooden Ema launch wish, interactive Koi feeding)
  5. `enoshima-expo` — Enoshima Lantern Pier & Indie Expo (45 strip occluders; glowing pier CRT demo booth for any shipped cartridge, festival music stage, taiyaki stall)
- Warm ink/shoji cross-fade transitions (`.scene-fade`) and the **Kamakura Coastal Map (`M`)** track live NPC locations across all 4 coastal destinations.

## 3. Procedural Pixel Cartridge Box-Art & Hall of Fame (`web/src/ui/boxArt.ts`)
- Pure offline `48×60` nearest-neighbor `<canvas>` renderer combining 10 handcrafted `16×16` Theme pixel emblems × 6 Genre frames/spines, sequel `II` ribbons, and critic seals (Bronze `5–6`, Silver `7–8`, animated CSS Gold Foil `9–10`).
- Appears live in Pre-Production Pitch, 3-Critic Review Ceremony, Released Games Shelf (with 4-day sales sparklines), Aoi's Game Shop window, Enoshima Expo CRT booth picker, and the **Studio Hall of Fame & 10×6 Combo Discovery Matrix** (strictly derived from shipped `tycoon.history`).

## 4. Living World, 9 Characters & Staged Multi-Beat Heart Cutscenes
- Added 3 rich-palette 2:1 isometric townsfolk (`aoi`, `kenji`, `mei`, uniform `h=39px`, zero 32-color crunch) alongside `founder`, `mira`, `theo`, `creative`, `haru`, `ren`, `kaito`.
- 100% distinct per-character dialogue banks, 3-beat staged **2♥ & 4♥ Heart Cutscenes** (`beats[]` + unlocked Keepsakes in Hall of Fame), clickable mid-day `💡 Idea!` sparks and swattable `🐞 Bug!` moments, and **15:00 Afternoon Veranda Visitor** 2-choice micro-dilemmas.

## 5. Per-Scene Synthesized Web Audio (`web/src/engine/audio.ts`)
- Pure Web Audio API (zero external audio files): distinct ambient music per location (**Studio** ocean surf + warm D-major pentatonic Rhodes, **Coastal Lane** harbor breeze + koto plucks, **Shrine Hill** bamboo wind chime + serene flute, **Expo Pier** upbeat 16-bit festival arpeggio), procedural rain-on-wooden-eaves ambience, cedar Shrine Bell gong, koi water plop, camera shutter click (`P` Photo Mode), wooden UI taps, bubble chimes, critic reveal chimes, and cat purr.
