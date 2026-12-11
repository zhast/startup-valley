# Kamakura Seaside Studio — Design & Engineering Decisions

## 1. Architecture Boundaries (Strictly Preserved)
- **Single source of offline tycoon truth**: All simulation rules, SQLite persistence (OPFS WASM), reviews, sales curves, seasons, contracts, rivals, upgrades, research, and payroll stay inside `harness/` and `web/src/worker.ts` + `web/src/bridge.ts`.
- **Clean presentation theme layer (`web/src/ui/japaneseTheme.ts`)**: Maps authoritative worker IDs (`gaming`, `course`, `standing_desk`, `creative`, etc.) to cohesive Kamakura Japanese indie game studio prose (`Pixel Dungeon`, `Cozy RPG`, `Cedar Standing Desk & Studio Cat`, `Sora`, `Famitsu Indie`, `Enoshima Pixel Expo`) without mutating `harness/` contracts or breaking `eval:offline` or Godot tests.
- **Custom player titles & friendship hearts**: Persisted cleanly in `localStorage` keyed by SQLite `product.id` / `charId`, complementing the authoritative OPFS SQLite database without schema migrations.

## 2. Interactive PixiJS 8 Hit-Testing Fix
- Putting `hitArea = app.screen` on `app.stage` swallowed child pointer events in PixiJS v8.
- Moving click-to-walk onto `loaded.baseSprite` (`zIndex = -1000`, `eventMode = "static"`) and marking foreground occluders `eventMode = "none"` ensures floating station pins (`zIndex = 900`), teammates, neighborhood NPCs, and unlocked upgrades (like Mikan the `studio_cat`) cleanly receive hover tooltips and click events first.

## 3. Living Clock, Schedules & Seasonal Weather
- `DioramaApp` runs a smooth ticking `minuteOfDay` (`08:00 → 19:00`, `Pause / 1× / 2×`) periodically synced to `clock.set` in SQLite.
- Automatic cross-fade through `Morning → Sunny → Golden Hour → Cozy Lantern Dusk`, plus `12:30–13:30` lunch break routing where hired teammates walk through the shoji doors onto the seaside veranda to sip matcha beside Haru.
- `AmbientEffects` pairs `tycoon.calendar.season` (`spring` sakura petals, `summer` warm motes, `fall` maple leaves, `winter` snow flurries) with deterministic coastal rain days (angled rain streaks, ocean ripples, boosted warm lantern halos).

## 4. Zero-Asset Synthesized Web Audio (`web/src/engine/audio.ts`)
- Pure Web Audio API (unlocked on first gesture, with persistent mute toggle): procedural Kamakura surf noise with tidal LFO swell, gentle D-major pentatonic Rhodes-style ambient chords, wooden UI taps, per-character typewriter voice blips, ascending bubble-pop chimes vs low bug buzz, critic card flip chimes, coin clinks, tea pours, and cat purrs.
