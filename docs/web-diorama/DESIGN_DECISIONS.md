# Kamakura Seaside Studio — Design & Engineering Decisions

## 1. Architecture Boundaries (Strictly Preserved)
- **Single source of offline tycoon truth**: All simulation rules, SQLite persistence (OPFS WASM), reviews, sales curves, seasons, contracts, rivals, upgrades, research, payroll, pace/raises/profit-share, and flash sales stay inside `harness/` and `web/src/worker.ts` + `web/src/bridge.ts`. Zero changes to `harness/` or `game/`.
- **Complete Frontend Modularization (`web/src/ui/` & `web/src/engine/`)**:
  - `web/src/ui/hud.ts`: Decomposed from 3,025 lines down to focused UI tabs (`tabs/projectsTab.ts`, `tabs/teamTab.ts`, `tabs/studioTab.ts`, `tabs/boardTab.ts`, `tabs/tabContext.ts`), `backupCodec.ts`, `dialogueFlows.ts`, `hudChrome.ts`, `hudActions.ts`, and `postcard.ts`.
  - `web/src/ui/modals.ts`: Decomposed from **2,120 lines → 243 lines (`-88.5%`)** into 5 cohesive submodules under `web/src/ui/modals/` (`modalShell.ts`, `ceremonyModals.ts`, `worldModals.ts`, `hallOfFameModal.ts`, `chronicleAndJamModals.ts`).
  - `web/src/engine/dioramaApp.ts`: Decomposed from **1,537 lines → 933 lines (`-39.3%`)** by extracting `sceneDirector.ts` (ambient banter, visitor scheduling, festival cast staging, walk-off portals, work-bubble selection), `worldWidgets.ts` (Field Notes, Creative Sparks, Desk Bugs, Portal Prompts), `dioramaCamera.ts`, and `studioDecor.ts`.
  - Fast Node unit test suite (`web/test/kamakura-systems.test.mjs`, **20 unit tests**, zero new npm packages) wired into `cd web && npm test` alongside the 11 OPFS WASM SQLite tests (**31/31 total**).
- **Zero runtime AI/network**: All NB3 artwork is bundled statically in `web/public/`; pixel Box-Art (`web/src/ui/boxArt.ts`), 3-mechanic playable 16-bit CRT scenes (`web/src/ui/crtDemo.ts`), Studio Decor (`web/src/engine/studioDecor.ts`), Kamakura Postcard compositor (`web/src/ui/postcard.ts`), Director Takeda's crimson wax-seal crest SVG, living-world 4-season shaders, festival sky atmospheres, and Ren's 6-track procedural Web Audio jukebox (`web/src/engine/audio.ts`) run 100% offline.

## 2. Pixel-Quantized Living World, 4-Season Shader & 4 Festival Skies (`livingWorldFilter.ts` + `ambientEffects.ts`)
- **640×360 RGB Animation Masks (`anim_mask.png`) for ALL 5 dioramas**:
  - **Red (`R`)**: Gradient-weighted foliage & cloth sway with trunks/rods 0px anchored.
  - **Green (`G`)**: Organic dual-frequency phase-jittered ocean shimmer (zero horizontal banding!), shoreline foam crawl (`248`), and Bamboo Hill Shrine two-basin koi pond (`162`).
  - **Blue (`B`)**: ALL 4 coastal wooden rowboats (`tier1`, `tier2`, `town`, `expo`) gently bobbing 1px vertically on the tide + hanging paper lanterns swinging 1px horizontally.
- **GPU 4-Season World Transformations (`uSeason: 0..3`)**: Strictly gated inside organic foliage (`m.r > 0.02`, hue-filtered) and water (`m.g > 0.02`) masks while preserving `StaticBox: 0px` bit-exact static architecture across Spring, Summer, Fall, and Winter.
- **4 Signature Festival Sky Atmospheres (`ambientEffects.ts`)**: Selectable inside Photo Mode (`P`) & Chronicle (and triggered on calendar festival/expo days): **🌸 Sakura Night Breeze**, **🎆 Enoshima Summer Fireworks** (pixel starbursts + warm halos + bay water reflections), **🌕 Autumn Tsukimi Moon** (luminous moon + shimmering water column), and **❄ Winter Snow Lanterns** (crystalline snow + amber lantern blooms). All respect Calm Motion Mode (`sv_kamakura_calm_motion_v1` + `prefers-reduced-motion`).

## 3. Earnable In-World Studio Decor & Dynamic Shipped-Game Wall Posters (`studioDecor.ts` + `studioTab.ts`)
- **6 Pixel-Native `640×360` Studio Decor Items** rendered across both `tier1-seaside-studio` and `tier2-studio-loft` with split depth layering (`wallLayer` at `zIndex: 120` + `propLayer` at `zIndex: 235`) and `StaticBox: 0px` preserved:
  1. **Wall of Fame Mini Posters** (ship Game #1) — dynamically renders up to 3 framed pixel posters on the cedar studio wall matching the Theme palette & Cartridge Shell accent of your top shipped & Pier Jam games.
  2. **Indoor Paper Lantern Garland** (Ch. 2 or 2+ Keepsakes) — gently swaying warm amber paper lanterns strung along the timber beam.
  3. **Sakura & Sea-Glass Desk Bonsai** (3+ Field Notes) — crisp ceramic-potted pixel bonsai on the studio counter.
  4. **Enoden Tram & Mini Trophy** (Ch. 6 or 1+ Award) — green-and-cream Enoden tram collectible beside a golden trophy.
  5. **Kitsune Friendly Rival Pennant** (Ch. 2/7 or 1+ Pier Game Jam) — crimson-and-gold pennant mounted by the corkboard.
  6. **Hearth Tea Lantern for Mikan** (Niboshi Treats or Standing Desk) — warm glowing shoji floor lantern beside Mikan's cushion.
- Unlocked & placed state persists in `storyEngine.ts` and `backupCodec.ts` v2 JSON backups, toggled live inside `studioTab.ts` (`Decor: X / 6 Placed`).

## 4. 3 Distinct 16-Bit CRT Genre Mechanics & Studio Arcade Leaderboard (`crtDemo.ts` + `hallOfFameModal.ts`)
- Dispatches genuine genre-tailored 1-button (`Space` / Click / Tap) playable loops across all 10 Theme worlds on the `160×100` nearest-neighbor retro CRT:
  - **ACTION** (`Cozy RPG` / `Metroidvania`): Platformer jump & double-spark dash with Combo Streak multiplier (`×2`–`×4`) and pixel hit-stop flash.
  - **PUZZLE** (`Pixel Puzzle` / `Tactics RPG`): 5-column gliding rune & timing-lock drop into glowing target columns for chain clears & harmonic arpeggios.
  - **COZY RHYTHM** (`Life Sim` / `Visual Novel`): Matcha cups, musical notes, and hearts drifting across a rhythm catch ring with `PERFECT!` streak feedback.
- Per-cartridge Arcade `HI-SCORE` records persist in `storyEngine.ts` + JSON backup and power the **🕹 Shonan Trinitron Arcade High Scores** strip inside Hall of Fame with one-click `"▶ Beat Score"` launches.

## 5. Photo Mode Kamakura Pixel Postcard Exporter (`postcard.ts` + `modals.ts`)
- Photo Mode (`P`) offers compact `[Season]`, `[Festival Sky]`, `[📷 Save Postcard]`, and `[Exit]` controls.
- `renderKamakuraPostcardDataUrl` composites the live PixiJS WebGL canvas (`preserveDrawingBuffer: true`, upscaled 2× nearest-neighbor to `1280×720`) onto a warm-parchment `1344×860` postcard frame with Studio Name, Season/Year/Day, earned Studio Motto, Kamakura wave postmark seal, and a perforated corner Pixel Box-Art postage stamp of your flagship cartridge — previewed in an accessible `#postcard-preview-modal` (`role="dialog"`, `aria-modal="true"`) with offline PNG download.

## 6. Year 2 Story Arc, Ren's Jukebox, Career Analytics & Honest Awards
- **7-Chapter Kamakura Story Arc (`storyEngine.ts`)**: Year 1 (Ch. 1–5 + 10-character Enoshima Lantern Finale) + Year 2 **Ch. 6 (*The Enoden Coastal Crossover*)** + **Ch. 7 (*The Shonan All-Night Indie Game Jam*)** with playable **48-Hour Pier Game Jam**, **Custom Cartridge Designer**, **12/12 Career Milestones**, **Ren's 6-Track Coastal Jukebox** with animated 8-bar pixel EQ, **Studio Career Analytics `<canvas>`** chart, **Honest Golden Cartridge Awards Brackets**, and full ARIA modal accessibility.
