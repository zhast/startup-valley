# Kamakura Seaside Studio — Design & Engineering Decisions

## 1. Architecture Boundaries (Strictly Preserved)
- **Single source of offline tycoon truth**: All simulation rules, SQLite persistence (OPFS WASM), reviews, sales curves, seasons, contracts, rivals, upgrades, research, payroll, pace/raises/profit-share, and flash sales stay inside `harness/` and `web/src/worker.ts` + `web/src/bridge.ts`.
- **Clean presentation & story layer (`web/src/ui/japaneseTheme.ts`, `web/src/ui/storyEngine.ts`)**: Maps authoritative worker IDs to cohesive Kamakura Japanese indie game studio prose and persists narrative chapters, `storyFlags`, and journal memories alongside OPFS SQLite (`sv_kamakura_story_v1`, cleared cleanly on *Start New Studio*) without mutating `harness/` contracts or breaking `eval:offline` or Godot tests.
- **Zero runtime AI/network**: All NB3 artwork is generated ahead of time and bundled statically in `web/public/`; pixel Box-Art (`web/src/ui/boxArt.ts`), Director Takeda's crimson wax-seal crest SVG, living-world animations, and procedural soundscapes (`web/src/engine/audio.ts`) run 100% offline.

## 2. Pixel-Quantized Living World GLSL Shader (`tools/build_anim_masks.py` + `web/src/engine/livingWorldFilter.ts`)
- **640×360 RGB Animation Masks (`anim_mask.png`) for ALL 5 dioramas** built via tight polygon ROIs + HSV/RGB segmentation and verified visually on side-by-side overlay debug previews:
  - **Red (`R`)**: Gradient-weighted foliage & cloth sway (coastal pines, red/gold autumn maples, bamboo groves, potted veranda bamboo, Enoshima Game Shop *noren* curtains, coffee/taiyaki scalloped awnings, expo standing *nobori* & eave banners, shrine *omikuji* wish slips) with trunks/rods 0px anchored.
  - **Green (`G`)**: Ocean surf (`148`), breaking shoreline foam crawl (`248`), and Bamboo Hill Shrine two-basin koi pond water (`162`).
  - **Blue (`B`)**: Split cleanly into moored wooden rowboat 1px vertical tidal bob (`96`) and hanging paper lantern 1px horizontal pendulum swing (`152..255` cord-to-tassel gradient).
- **Exact Whole-Pixel Lockstep (`LivingWorldFilter`)**: Uses PixiJS 8 `filterManager.calculateSpriteMatrix(uFilterMatrix, maskSprite)` so BOTH `baseSprite` AND foreground foliage/cloth occluders (`fg_bamboo_pot`, `loft_autumn_maple`, `town_fg_pine`, `town_coffee_stand`, `expo_stall_front`) displace on identical world-UV whole `640×360` virtual pixels (`floor(...) / uResolution`) with ZERO seam gaps and `0px` distortion on static timber walls, roofs, and stonework.
- **Shared Coastal Wind Gust Envelope (`computeWindGust`)**: Drives synchronized 4.5–6s sea gusts across shader canopy waves, seasonal petal/leaf acceleration (`AmbientEffects`), and procedural wind-rustle audio swells (`StudioAudio`).

## 3. Living Wildlife, Studio Micro-Life & Wind-Synced Audio (`ambientEffects.ts` + `audio.ts`)
- **4 Swimming Pixel Koi (`kamakura-shrine`)**: Distinct calico/gold/crimson pixel koi gliding on looping arcs across both pond basins with velocity-oriented tail wag, underwater shadows, and excited darting toward concentric ripples on *Feed Koi*.
- **Coastal Seagulls & Harbor Swallows**: 2-frame flapping pixel birds with soft surface shadows gliding across the bay on sunny/breezy days, paired with occasional gentle distant seagull calls on sunny mornings.
- **Studio Micro-Life**: Mikan the studio cat's rhythmic sleeping pixel `Zzz`s + ginger tail-flick cue + floating pixel heart bursts on pet; live scrolling syntax-colored code bars, color-palette blocks, and blinking 1px cursors on active dev monitors; golden-hour diagonal shoji sunbeams; and 5-puff wind-drifted steam over Haru's kettle, Kamakura Coffee Stand, and the Enoshima taiyaki griddle.

## 4. 5-Chapter "Kamakura Year" Story Arc, Multi-Speaker Cutscenes & Studio Chronicle
- **5 Milestone Chapters (`web/src/ui/storyEngine.ts`)**:
  1. *Ch. 1 — Opening the Shoji*: Leaving Tokyo crunch (*Kurogane Corp*) to revive Haru's grandfather's cedar boathouse before the pier auction.
  2. *Ch. 2 — The Coastal Rivalry*: Mei (*Kitsune Softworks*) & Kenji (*Famitsu Indie*) visit after Game #1 — real persistent choice (`Accept Friendly Challenge` vs `Propose Co-Op Indie Showcase`).
  3. *Ch. 3 — The Rainy-Day Breakthrough*: Heartfelt veranda lantern gathering inspiring the **Two-Tier Ocean Loft**.
  4. *Ch. 4 — The Kurogane Buyout Offer*: Former boss *Director Takeda*'s crimson wax-sealed buyout letter & Team Veranda Council (`Stay Proudly Independent in Kamakura` vs `Sign Strict Indie-First Distribution Pact`).
  5. *Ch. 5 — The Enoshima Lantern Expo Finale*: Staged festival celebration on `enoshima-expo` under swaying dusk lanterns with direct callbacks to your earlier `storyFlags` & unlocking the **Kamakura Year 1 Scrapbook Keepsake**.
- **Multi-Speaker Cutscene Stage (`web/src/ui/dialogueBox.ts`)**: Dynamic per-beat portrait, name, role, voice-blip pitch, hearts, and bouncing pixel emote badges (`!`, `♥`, `♪`, `…`, `✨`) synced to in-world emote bubbles; powers all 5 chapters plus bespoke 3–4 beat handcrafted **2♥ & 4♥ Heart Cutscenes** for all 9 characters.
- **Living World Social Rhythm**: 2-beat ambient character-to-character world banter every ~20s across all scenes, seamless walk-off scene portals (`[E]` / click / edge walk), and the **Kamakura Studio Chronicle** modal (`📖 Ch. X` pill / Board tab / `J` shortcut) with custom earned Studio Motto, Key Story Decisions log, and Replay Cutscene controls.
