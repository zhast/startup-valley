## Summary

Built a web-first **PixiJS 8 + HTML/CSS + TypeScript** 2:1 isometric Japanese indie game studio frontend (**Kamakura Seaside Studio**) inside `web/`, elevated into a full playable ***Stardew Valley* × *Game Dev Tycoon*** vertical slice wired directly to the existing offline OPFS SQLite WASM Worker (`web/src/worker.ts`, `web/src/bridge.ts`, and `harness/`).

### Key Highlights
- **True 2:1 Isometric Cutaway Dioramas (`640×360` locked nearest-neighbor pixel grid, zero 32-color crunch)**:
  - **Tier 1 Kamakura Seaside Studio** & **Tier 2 Two-Tier Ocean Loft** master plates generated via `gemini-nano-banana-3`, preserving full atmospheric shading and baked AO.
  - **107 diagonal vertical-strip foreground occluders** (59 Tier 1, 48 Tier 2) with exact per-strip `zY` baselines for seamless walk-behind occlusion behind railings, desks, shoji screens, and trees.
  - **4 in-context image-to-image studio upgrades** with baked floor shadows (`studio_cat` Mikan, `retro_arcade`, `deck_arcade`, `award_pedestal`) + **7 rich-palette 2:1 isometric characters** & `48×48` pixel portraits (`founder`, `mina`, `theo`, `sora`, `haru`, `ren`, `kaito`).
- ***Game Dev Tycoon* Craft Loop & Launch Ceremony**:
  - Tactile pre-production pitch card: custom game title + Japanese indie generator, Theme × Genre with live **discovered Combo Fit badges** (`tycoon.fits`) & Seasonal Trend `+20%` hints, Scope, Craft Focus, Audience, Launch Price, Promo, and Kuma2D Engine.
  - Live active-development dashboard: Daily Focus (`tycoon.setDayPlan`), Bug Squashing (`tycoon.fixBugs`), Playtest review band (`tycoon.playtest`), Bonus Side-Quest (`tycoon.addFeature`), Press Demo (`tycoon.showPressDemo`), and Focus Sprint (`tycoon.crunch`).
  - Iconic **3-Critic Launch Review Reveal Ceremony** (`Famitsu Indie`, `Kamakura Pixel`, `Shibuya Arcade Weekly`) + persistent **Released Games Shelf** (`tycoon.history`) with Patch, Trailer, Dev Diary, Handheld Port, Localization, Awards, and Sequel actions.
  - **Studio Board** tab exposing Season Calendar & Festivals, Enoshima Pixel Expo, Kamakura Matcha Picnic, Freelance Commissions, Rival Studio Watch, Research Lab, and Payroll/Finances.
- ***Stardew Valley* Living Rhythm, Dialogue & Cozy Audio**:
  - Flowing day clock (`08:00 → 19:00` with `⏸ / 1× / 2×`) driving automatic lighting transitions (`Morning → Sunny → Golden → Dusk`), `12:30–13:30` veranda lunch/matcha routines, seasonal particles (sakura, summer motes, maple leaves, snow), and occasional cozy Kamakura coastal rain.
  - **End-of-Day Studio Ledger** summarizing build progress, daily sales, fans, balance, and tomorrow's coastal weather & festival forecast.
  - Bottom-screen **Portrait Dialogue Box** with typewriter text, per-character voice blips, friendship hearts, contextual reactions to your active game/reviews/weather/season, `Share Matcha ♥`, and clickable Mikan studio cat petting (`♥ Purr!`).
  - Zero-asset procedural **Web Audio** soundscape (`web/src/engine/audio.ts`) with mute toggle: Kamakura surf bed, pentatonic ambient chords, wooden UI clicks, dialogue blips, bubble chimes, critic reveals, coin clinks, and cat purrs.

### Play Locally
```sh
cd web && npm run build:app && npm run preview:app
```
Open `http://127.0.0.1:4174/`.

### Visual Proof
- **6-Scene Contact Sheet**: `docs/web-diorama/CONTACT_SHEET.png`
- **30-Frame Animated Walkthrough GIF**: `docs/web-diorama/playtest_walkthrough.gif`
- **Detailed Scores**: `docs/web-diorama/SCORES.md` (9.8–9.9/10 across all 6 live Chromium captures)

### Verification
- `cd web && npm run build && npm test` — **11/11 PASS** (real OPFS SQLite WASM persistence & recovery)
- `cd web && npm run build:app` — **PASS** (`tsc --noEmit` + worker/bridge + PixiJS 8 production bundle)
- `node tools/playtest_web_diorama.mjs` — **PASS** (`0` console/page errors; verified flowing clock, Mina recruitment, custom-named Cozy RPG launch, 3-critic Review Ceremony, End-of-Day Ledger, live canvas station-pin click, affordable Studio Upgrade install, Mina Portrait Dialogue Box, Tier 2 Dusk Rain, and full `page.reload()` OPFS persistence)
- `cd harness && npm run build && npm run eval:offline` — **8/8 PASS** (offline provider-free eval untouched and green)
