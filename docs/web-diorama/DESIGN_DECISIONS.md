# Kamakura Seaside Studio — Design & Engineering Decisions

## 1. Architecture Boundaries (Strictly Preserved)
- **Single source of offline tycoon truth**: All simulation rules, SQLite persistence (OPFS WASM), reviews, sales curves, seasons, contracts, rivals, upgrades, research, payroll, pace/raises/profit-share, and flash sales stay inside `harness/` and `web/src/worker.ts` + `web/src/bridge.ts`.
- **Clean presentation & story layer (`web/src/ui/japaneseTheme.ts`, `web/src/ui/storyEngine.ts`)**: Maps authoritative worker IDs to cohesive Kamakura Japanese indie game studio prose and persists narrative chapters, `storyFlags`, Field Notes, Combo Rumors, Niboshi treats, and journal memories alongside OPFS SQLite (`sv_kamakura_story_v1`, cleared cleanly on *Start New Studio*) without duplicating tycoon math or breaking `eval:offline` or Godot tests.
- **Zero runtime AI/network**: All NB3 artwork is bundled statically in `web/public/`; pixel Box-Art (`web/src/ui/boxArt.ts`), Director Takeda's crimson wax-seal crest SVG, living-world shaders, fireworks, and procedural soundscapes (`web/src/engine/audio.ts`) run 100% offline.

## 2. Pixel-Quantized Living World GLSL Shader (`tools/build_anim_masks.py` + `web/src/engine/livingWorldFilter.ts`)
- **640×360 RGB Animation Masks (`anim_mask.png`) for ALL 5 dioramas**:
  - **Red (`R`)**: Gradient-weighted foliage & cloth sway (coastal pines, red/gold autumn maples, bamboo groves, potted veranda bamboo, Enoshima Game Shop *noren* curtains, coffee/taiyaki scalloped awnings, expo standing *nobori* & eave banners, shrine *omikuji* wish slips) with trunks/rods 0px anchored.
  - **Green (`G`)**: Organic dual-frequency phase-jittered ocean shimmer (zero horizontal banding!), breaking shoreline foam crawl (`248`), and Bamboo Hill Shrine two-basin koi pond (`162`).
  - **Blue (`B`)**: ALL 4 coastal wooden rowboats (`tier1`, `tier2`, `town`, `expo`) gently bobbing 1px vertically on the tide (`96`) + hanging paper lanterns swinging 1px horizontally (`152..255` cord-to-tassel gradient).
- **Exact Whole-Pixel Lockstep (`LivingWorldFilter`)**: Applied to BOTH `baseSprite` AND foreground foliage/cloth occluders via PixiJS 8 `calculateSpriteMatrix`, snapping every UV offset to exact whole `640×360` virtual pixels with `StaticBox: 0px` static wall integrity and a shared **Coastal Wind Gust Envelope** synced to petals and Web Audio wind swells.

## 3. Living Wildlife, Studio Micro-Life & 10-Character Festival Finale (`ambientEffects.ts` + `dioramaApp.ts` + `audio.ts`)
- **4 Swimming Pixel Koi** (`kamakura-shrine`) turning with velocity and darting to concentric ripples on *Feed Koi*; **2-frame flapping coastal seagulls & harbor swallows** with shadows and distant morning calls; **Mikan micro-life** (sleeping pixel `Zzz`s, ginger tail-flick, heart bursts, and *Dried Niboshi Treats* perk from Aoi's shop); **live scrolling dev monitor code bars** & blinking cursors; **playable desk bug-swat mini-juice** (up to 3 jittering pixel beetles around active dev desks that splat with ascending audio pops and arm `tycoon.fixBugs()`).
- **Full 10-Character Chapter 5 Enoshima Lantern Festival Finale**: Physically gathers all 10 Kamakura characters onto `enoshima-expo` at dusk with rising glowing pixel sky lanterns, dual-burst nearest-neighbor pixel harbor fireworks, and synchronized Web Audio firework pops.

## 4. Tactile Craft Loop, 12 Field Notes & Ship-Ready Web Ergonomics (`hud.ts` + `modals.ts` + `hud.css`)
- **Tactile Theme & Genre Chip Grid**: Visual chips with emoji emblems, live `🔥 +20% Trend`, `⚠ -10% Rival`, `★ Discovered Great`, and `💡 Field Note Rumor` badges right beside the live `48×60` Pixel Box-Art and projected studio build rhythm.
- **Interactive Mid-Build Creative Direction Spark Cards**: 1× per build (Day 2 or on clicking `💡 Idea!`) featuring Mina, Theo, or Sora with 2 tactile choices tied directly to real `harness` actions (`addFeature`, `fixBugs`, `setDayPlan`, `crunch`, `showPressDemo`).
- **12 Discoverable Kamakura Inspiration Field Notes**: Subtly glinting golden sparkles (`✦`) across all 5 dioramas; clicking one unlocks an authentic `great` Theme × Genre **Combo Rumor (`💡`)** directly from authoritative `tycoon.fits` on both the Pitch Chip Grid and the **10×6 Combo Discovery Matrix**.
- **Launch Week Fan Review Ticker**: 4-day Launch Sales Bar Curve + rotating tailored 1-line Kamakura fan posts (`@enoshima_retro`, `@shonan_dev`, `@kamakura_carts`).
- **Ship-Ready Ergonomics**: `?` Studio Guide & Controls modal, first-minute `.onboard-pulse` highlights, touch-friendly tap-to-walk/interact, **3-viewport responsive layout** (`1280×720` desktop, `800×720` tablet, `390×844` mobile bottom-sheet drawer with ZERO HUD overlap), and one-click **Studio Backup Export / Import (`.json`)**.
