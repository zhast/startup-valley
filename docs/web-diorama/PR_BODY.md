# Kamakura Seaside Studio — Ship-Ready Living World, Tactile Craft & 5-Chapter Story (`web/`)

A pure-offline **PixiJS 8 + HTML/CSS + TypeScript** cozy indie studio tycoon powered by the authoritative `harness/` simulation and OPFS SQLite WASM worker (zero runtime AI/network calls; `harness/` and Godot `game/` 100% intact).

## Highlights

### 1. Living 2:1 Isometric Pixel Backgrounds, 4 Bobbing Boats & 10-Character Festival Finale
- **5-Scene Pixel Animation Masks (`tools/build_anim_masks.py`) + GLSL `LivingWorldFilter`**: Exact whole `640×360` virtual-pixel swaying pines/maples/bamboo/noren/awnings/banners, organic dual-frequency non-banded ocean shimmer + shoreline foam crawl, ALL 4 coastal wooden rowboats (`tier1`, `tier2`, `town`, `expo`) bobbing on the tide, 29 hanging paper lanterns swinging gently, and `StaticBox: 0px` distortion on static walls/roofs.
- **Wildlife, Micro-Life & Wind-Synced Audio**: 4 swimming pixel koi darting to *Feed Koi* ripples, flapping coastal seagulls & swallows with distant morning calls, Mikan sleeping `Zzz`s + *Dried Niboshi Treats*, live scrolling dev monitor code bars, playable **Desk Bug-Swat** beetles, and wind-synced audio swells.
- **Full 10-Character Chapter 5 Enoshima Lantern Festival Finale**: All 10 characters physically gather on `enoshima-expo` under rising glowing sky lanterns and dual-burst pixel harbor fireworks with synchronized Web Audio pops.

### 2. Tactile *Game Dev Story* Craft Loop & 12 Exploration Field Notes
- **Visual Theme & Genre Chip Grid**: Emoji emblems + live `🔥 +20% Trend`, `⚠ -10% Rival`, `★ Discovered Great`, and `💡 Field Note Rumor` badges right beside live `48×60` Pixel Box-Art and projected studio build rhythm.
- **Mid-Build Creative Direction Spark Cards**: Mina, Theo, or Sora pop up mid-build with 2 tactile creative choices wired directly to real `harness` actions (`addFeature`, `fixBugs`, `setDayPlan`, `crunch`, `showPressDemo`).
- **12 Kamakura Inspiration Field Notes (`✦`)**: Discovering glinting coastal sparkles across all 5 scenes permanently unlocks genuine `great` Theme × Genre **Combo Rumors (`💡`)** from authoritative `tycoon.fits` on both the Pitch Chip Grid and the **10×6 Combo Discovery Matrix**.
- **Launch Week Sales Bar Curve & Rotating Kamakura Fan Review Ticker**: Tailored fan posts (`@enoshima_retro`, `@shonan_dev`, `@kamakura_carts`) in the bottom-right ticker and Released Games Shelf.

### 3. 5-Chapter Story Arc, Studio Guide, 3-Viewport Mobile UX & JSON Backup
- **5-Chapter Kamakura Story Arc + Multi-Speaker Cutscene Stage + Bespoke 2♥ & 4♥ Heart Scenes + Studio Chronicle (`J`) + Walk-Off Portals (`E`) + Collision-Free 2-NPC World Banter**.
- **Ship-Ready Ergonomics**: `?` Studio Guide & Controls modal, first-minute onboarding pulses, touch-friendly tap-to-walk/interact, **3-viewport zero-overlap responsive layout** (`1280×720`, `800×720`, and `390×844` mobile bottom-sheet drawer), and one-click **Export / Import Studio Backup (`.json`)**.

## Visual & Motion Evidence

### Motion Diff Proof Across All 5 Scenes (All 4 Boats + Organic Surf + `StaticBox: 0px`)
![Kamakura Living World Motion Diff Proof](docs/web-diorama/MOTION_DIFF_PROOF.png)

### 12-Tile Showcase Contact Sheet (Desktop + Tablet + Mobile 390×844)
![Kamakura Seaside Studio 12-Tile Contact Sheet](docs/web-diorama/CONTACT_SHEET.png)

### 80-Frame Multi-Scene Animated Walkthrough
![Kamakura Seaside Studio 80-Frame Walkthrough](docs/web-diorama/playtest_walkthrough.gif)

## Verification Results
- `cd web && npm run build && npm test`: **11/11 PASS**
- `cd web && npm run build:app`: **PASS**
- `cd harness && npm run build && npm run eval:offline`: **8/8 fixtures PASS**
- `node tools/playtest_web_diorama.mjs`: **PASS — 0 console/page errors** across `1280×720`, `800×720`, and `390×844`, all 4 boats & 5 scenes motion-verified (`StaticBox: 0px`), 10-character Ch. 5 finale, Field Note → `💡` Matrix Rumor, Mid-Build Spark, Desk Bug-Swat, JSON backup round-trip, and full OPFS reload persistence.
