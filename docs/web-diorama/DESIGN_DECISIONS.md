# Kamakura Seaside Studio — Design & Engineering Decisions

## 1. Architecture Boundaries (Strictly Preserved)
- **Single source of offline tycoon truth**: All simulation rules, SQLite persistence (OPFS WASM), reviews, sales curves, seasons, contracts, rivals, upgrades, research, payroll, pace/raises/profit-share, and flash sales stay inside `harness/` and `web/src/worker.ts` + `web/src/bridge.ts`. Zero changes to `harness/` or `game/`.
- **Modular UI architecture (`web/src/ui/`)**: Decomposed the former 3,025-line `hud.ts` monolith down to **912 lines** (`-69.9%`) into focused, strongly-typed modules:
  - `web/src/ui/backupCodec.ts` — Schema-validated studio JSON backup export/import & corruption rejection.
  - `web/src/ui/tabs/` — `tabContext.ts`, `projectsTab.ts`, `teamTab.ts`, `studioTab.ts`, `boardTab.ts`.
  - `web/src/ui/dialogueFlows.ts`, `web/src/ui/hudChrome.ts`, `web/src/ui/hudActions.ts`.
  - Fast Node unit test suite (`web/test/kamakura-systems.test.mjs`, 11 tests, zero new npm packages) wired into `cd web && npm test` alongside the 11 OPFS WASM SQLite tests (**22/22 total**).
- **Zero runtime AI/network**: All NB3 artwork is bundled statically in `web/public/`; pixel Box-Art (`web/src/ui/boxArt.ts`), playable 16-bit CRT scenes (`web/src/ui/crtDemo.ts`), Director Takeda's crimson wax-seal crest SVG, living-world 4-season shaders, fireworks, and Ren's 6-track procedural Web Audio jukebox (`web/src/engine/audio.ts`) run 100% offline.

## 2. Pixel-Quantized Living World, 4-Season GPU Shader & Calm Motion (`livingWorldFilter.ts` + `ambientEffects.ts`)
- **640×360 RGB Animation Masks (`anim_mask.png`) for ALL 5 dioramas**:
  - **Red (`R`)**: Gradient-weighted foliage & cloth sway with trunks/rods 0px anchored.
  - **Green (`G`)**: Organic dual-frequency phase-jittered ocean shimmer (zero horizontal banding!), shoreline foam crawl (`248`), and Bamboo Hill Shrine two-basin koi pond (`162`).
  - **Blue (`B`)**: ALL 4 coastal wooden rowboats (`tier1`, `tier2`, `town`, `expo`) gently bobbing 1px vertically on the tide + hanging paper lanterns swinging 1px horizontally.
- **GPU 4-Season World Transformations (`uSeason: 0..3`)**: Strictly gated inside organic foliage (`m.r > 0.02`, hue-filtered) and water (`m.g > 0.02`) masks while preserving `StaticBox: 0px` bit-exact static architecture across Spring, Summer, Fall, and Winter.
- **Calm Motion Mode (`uMotionScale` + `prefers-reduced-motion`)**: Persisted preference (`sv_kamakura_calm_motion_v1`) toggled inside the `?` Studio Guide modal (`#btn-toggle-calm-motion`) that gently scales shader displacement (`1.0 → 0.28`), halves ambient particle density, slows particle cadence, and dampens UI animations while keeping `StaticBox: 0px` and pixel crispness intact.

## 3. Year 2 Expansion: Chapters 6–7, Custom Cartridge Designer & 48-Hour Pier Game Jam
- **7-Chapter Kamakura Story Arc (`web/src/ui/storyEngine.ts`)**: Extends Year 1 (Chapters 1–5) into Year 2 with **Chapter 6 (*The Enoden Coastal Crossover*)** (multi-speaker cutscene + persistent `enodenChoice` unlocking the Custom Cartridge Designer) and **Chapter 7 (*The Shonan All-Night Indie Game Jam*)** (unlocking the replayable Pier Game Jam + `12 / 12` Studio Career Milestones).
- **Custom Cartridge Designer (`web/src/ui/boxArt.ts` + `projectsTab.ts`)**: 5 tactile Cartridge Shell & Spine swatches (Classic Famicom Crimson, Enoden Tram Green, Kamakura Indigo, Sunset Gold, Sakurairo Pink) + Collector's Sticker Badges (`★ INDIE`, `♪ OST`, `♥ COZY`, `⚡ 60FPS`), persisted per game (`sv_kamakura_cart_designs_v1`) and rendered across Pre-Production, Shelf, Game Shop, Hall of Fame, and CRT bezel while keeping `#btn-start-dev` 100% above the fold at `1280×720` (`bottom: 689 <= 720`) and unclipped on `390×844` mobile!
- **Playable 48-Hour Enoshima Pier Game Jam (`modals.ts` `showPierGameJam`)**: Interactive 3-beat sprint (Hour 0 Wild Modifier → Hour 24 Midnight Ramen/Synth Crisis → Hour 48 Pier Reveal) minting permanent CRT-playable **Jam Edition Cartridges** mounted in Hall of Fame.

## 4. Ren's Coastal Jukebox & Studio Career Analytics Dashboard
- **Ren's Coastal Jukebox (`audio.ts` + `modals.ts` `#jukebox-modal`)**: Accessible from `#btn-jukebox` (`♪`) beside the mute button; offers **6 selectable pure-Web-Audio coastal tracks** (*Kamakura Morning Rhodes*, *Coastal Lane Koto*, *Bamboo Hill Wind Flute*, *Enoshima Pier 16-Bit*, *Rainy Shoji Lo-Fi*, *Midnight Pixel Boss*) plus `Auto by Scene`, separate persisted **Music / SFX** toggles, a **Now Playing** card, and a beat-synced 8-bar animated pixel equalizer `<canvas id="jukebox-eq-canvas">`.
- **Studio Career Analytics Dashboard (`modals.ts` `#trophy-hall-modal`)**: Adds 6 Studio Breakdown Chips (Lifetime Revenue, Avg Critic Score, Top Theme & Genre, Field Notes `X/12`, Combo Matrix %, Golden Cartridges Won) and a crisp offline `<canvas id="career-analytics-canvas">` plotting chronological Revenue bars alongside a high-contrast cream-pill Critic Score trajectory line.

## 5. Accessibility & Honest Awards Scoring
- **ARIA & Keyboard Ergonomics**: Every modal (`StudioModals`), the 16-bit CRT cabinet (`RetroCrtModal`), and `PortraitDialogueBox` carry `role="dialog"`, `aria-modal="true"`, descriptive `aria-label`, automatic focus-into-dialog + focus-restore on close, high-contrast `:focus-visible` warm-amber outlines (`#e6a93a`), and `Enter`/`Space` cutscene typewriter skip & beat advancement.
- **Honest Golden Cartridge Awards Brackets (`computeAwardBracket`)**: Scales award tiers (`Kamakura Indie Finalist` `<5`, `Kamakura Rising Indie Award` `5–6`, `Best Cozy Pixel Craft` `7–8`, `Golden Cartridge · Kamakura Game of the Year` `9–10`) and rival nominee scores honestly so a winning player cartridge always genuinely outscores Mei & Kurogane (verified across scores `1..10` by unit tests and Playwright!).
