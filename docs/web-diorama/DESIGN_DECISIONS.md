# Kamakura Seaside Studio — Design & Engineering Decisions

## 1. Architecture Boundaries (Strictly Preserved)
- **Single source of offline tycoon truth**: All simulation rules, SQLite persistence (OPFS WASM), reviews, sales curves, seasons, contracts, rivals, upgrades, research, payroll, pace/raises/profit-share, and flash sales stay inside `harness/` and `web/src/worker.ts` + `web/src/bridge.ts`.
- **Clean presentation & story layer (`web/src/ui/japaneseTheme.ts`, `web/src/ui/storyEngine.ts`)**: Maps authoritative worker IDs to cohesive Kamakura Japanese indie game studio prose and persists narrative chapters, `storyFlags`, Field Notes, Combo Rumors, CRT HI-SCOREs, Golden Cartridge Trophies, 10 Career Milestones, Regional Gift Pouch + Daily Coastal Gift Tokens, and Niboshi treats alongside OPFS SQLite (`sv_kamakura_story_v1`, cleared cleanly on *Start New Studio*) without duplicating tycoon math or breaking `eval:offline` or Godot tests.
- **Zero runtime AI/network**: All NB3 artwork is bundled statically in `web/public/`; pixel Box-Art (`web/src/ui/boxArt.ts`), playable 16-bit CRT scenes (`web/src/ui/crtDemo.ts`), Director Takeda's crimson wax-seal crest SVG, living-world 4-season shaders, fireworks, and procedural soundscapes (`web/src/engine/audio.ts`) run 100% offline.

## 2. Pixel-Quantized Living World & 4-Season GPU Shader (`tools/build_anim_masks.py` + `web/src/engine/livingWorldFilter.ts`)
- **640×360 RGB Animation Masks (`anim_mask.png`) for ALL 5 dioramas**:
  - **Red (`R`)**: Gradient-weighted foliage & cloth sway (coastal pines, red/gold autumn maples, bamboo groves, potted veranda bamboo, Enoshima Game Shop *noren* curtains, coffee/taiyaki scalloped awnings, expo standing *nobori* & eave banners, shrine *omikuji* wish slips) with trunks/rods 0px anchored.
  - **Green (`G`)**: Organic dual-frequency phase-jittered ocean shimmer (zero horizontal banding!), breaking shoreline foam crawl (`248`), and Bamboo Hill Shrine two-basin koi pond (`162`).
  - **Blue (`B`)**: ALL 4 coastal wooden rowboats (`tier1`, `tier2`, `town`, `expo`) gently bobbing 1px vertically on the tide (`96`) + hanging paper lanterns swinging 1px horizontally (`152..255` cord-to-tassel gradient).
- **GPU 4-Season World Transformations (`uSeason: 0..3`)**: Strictly gated inside organic foliage (`m.r > 0.02`, hue-filtered so cloth noren & striped awnings remain unaffected!) and water (`m.g > 0.02`) masks while preserving `StaticBox: 0px` bit-exact static architecture:
  - **Spring (`0`)**: Soft sakura pink cherry-blossom highlights blooming across upper foliage crowns + fresh spring jade surf.
  - **Summer (`1`)**: Rich saturated emerald pines & bamboo + sunlit turquoise Shonan bay + pulsing warm dusk fireflies (`ambientEffects.ts`).
  - **Fall (`2`)**: Deep persimmon/amber/crimson Kamakura autumn maples + golden copper coastal reflection tint.
  - **Winter (`3`)**: Cool winter cedar & crisp snow/frost-dusted pine crowns + cool slate-teal winter sea + gentle snow flurries + boosted warm glowing lanterns (`1.32×`).
- **Live Season Preview Cycler**: Accessible directly from Photo Mode (`P`) and the Kamakura Studio Chronicle modal (`J`).

## 3. Playable 16-Bit Retro CRT Mini-Preview (`web/src/ui/crtDemo.ts` + `web/src/engine/audio.ts`)
- Pure offline `160×100` nearest-neighbor `<canvas>` inside a warm walnut-bezel Shonan Trinitron CRT modal with crisp pixel scanlines, phosphor vignette, game Title Banner, Critic Score seal, live `SCORE` / persistent `HI-SCORE`, and toggleable synthesized 8-bit chiptune BGM (`startCrtChiptune`, `playRetroJump`, `playRetroCoin`).
- Handcrafted procedural pixel vignettes for **all 10 Themes** (*Pixel Dungeon* torchlit dungeon & slimes, *Coastal Surfing* waves & gulls, *Ramen & Café* sliding bowls & noren, *Shinkansen Rail* Mt. Fuji & sakura, *Cyber Tokyo* synthwave skyline, plus *Kamakura School*, *Flea Market*, *Street Skate*, *Shrine Romance*, and *Sumo & Tactics*) with a snappy 1-button playable loop (`Space` / Click / Tap).
- Wired naturally into: (1) Tier 2 CRT Playtest Nook station & retro arcade cabinet upgrades, (2) Enoshima Pier Expo CRT Showcase (`▶ Demo & Play on CRT`), (3) every shipped game card on the Released Games Shelf & Studio Hall of Fame, and (4) Aoi's Enoshima Game Shop storefront window.

## 4. Golden Cartridge Awards Ceremony, 10 Career Milestones & Stardew-Style Regional Gifting (`modals.ts` + `hud.ts` + `storyEngine.ts`)
- **Annual Kamakura Golden Cartridge Awards Ceremony**: Triggered automatically on `tycoon.award` entry or Year-End Festival (and replayable from Hall of Fame), staging 3 boxed-art nominees (Player vs Mei's *Kitsune Softworks* vs *Kurogane Corp*), drumroll suspense, envelope reveal, falling pixel confetti, team acceptance speech, and permanent Golden Trophy ribbons mounted in Hall of Fame & Studio Chronicle.
- **10 Studio Career Milestones (`X / 10`)**: Evaluated across shipping, 9+ Gold Seal hits, 6 & 12 Field Notes, 10 discovered combos, Tier 2 Ocean Loft, recruiting Mina/Theo/Sora, 4 Character Heart Keepsakes, Golden Cartridge Awards, and Chapter 5 Finale, with celebratory toast & Web Audio fanfare.
- **Stardew-Style Regional Gifting**: 5 Kamakura regional gifts (🍵 Uji Matcha, 🕹 Vintage Famicom Cartridge, 🎨 Kamakura Sea-Glass Swatch, 📼 Retro 16-Bit Blank Tape, 🍡 Warm Enoshima Taiyaki) claimed at Aoi's Kamakura Gift Stall via a free daily Coastal Gift Token (zero interference with authoritative `harness` cash) and gifted directly inside `PortraitDialogueBox` for **Loved (`♥♥` + sparkle burst + bespoke quote)** vs **Liked (`♥`)** reactions boosting friendships toward 2♥ & 4♥ Heart Cutscenes!

## 5. Tactile Craft Loop, 12 Field Notes & Ship-Ready Ergonomics
- **Above-the-Fold Pre-Production Pitch**: Visual Theme & Genre chip grid (`🔥 Trend`, `⚠ Rival`, `★ Great`, `💡 Rumor`), live pixel Box-Art, and `#btn-start-dev` verified 100% visible above the fold at `1280×720` (`bottom: 630 <= 720`).
- **Mid-Build Creative Direction Spark Cards**, **12 Kamakura Field Notes → high-contrast amber `💡` Combo Matrix Rumors**, **Playable Desk Bug-Swat**, **Launch Week Fan Review Ticker**, **3-viewport zero-overlap responsive layout** (`1280×720`, `800×720`, `390×844` mobile bottom-sheet), and **JSON Studio Backup Export / Import**.
