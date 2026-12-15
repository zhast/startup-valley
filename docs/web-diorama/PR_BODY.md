# Kamakura Seaside Studio — 4-Season GPU World, Playable 16-Bit CRT, Golden Awards & Regional Gifting (`web/`)

A pure-offline **PixiJS 8 + HTML/CSS + TypeScript** cozy indie studio tycoon powered by the authoritative `harness/` simulation and OPFS SQLite WASM worker (zero runtime AI/network calls; `harness/` and Godot `game/` 100% intact).

## Signature Pillars

### 1. GPU-Driven 4-Season Visual World Transformations & Living 2:1 Isometric Scenes
- **4-Season `LivingWorldFilter` (`uSeason: 0..3`)**: Transforms all 5 dioramas live across **Spring 🌸** (sakura-dusted canopy crowns & jade surf), **Summer ☀** (lush emerald pines, sunlit turquoise bay & warm dusk fireflies), **Fall 🍁** (persimmon/crimson autumn maples & golden surf), and **Winter ❄** (snow/frost-dusted pine crowns, slate-teal winter sea, snow flurries & boosted glowing lanterns) while preserving **`StaticBox: 0px`** static wall integrity!
- **Pixel-Quantized Living Motion**: Exact whole `640×360` virtual-pixel swaying foliage/cloth, organic non-banded surf & shoreline foam crawl, ALL 4 coastal rowboats bobbing on the tide, 29 swinging paper lanterns, 4 swimming pixel koi, coastal gulls, Mikan micro-life, live dev monitors, playable desk bug-swat, and a live Season Preview Cycler in Photo Mode (`P`) & Chronicle (`J`).

### 2. Playable 16-Bit Retro CRT Mini-Preview (`web/src/ui/crtDemo.ts`)
- Pure offline `160×100` nearest-neighbor **Shonan Trinitron CRT** cabinet modal with pixel scanlines, phosphor vignette, game Title Banner, Critic Score seal, persistent `HI-SCORE`, toggleable 8-bit chiptune BGM, and handcrafted theme-specific playable scenes covering **all 10 Themes** (`Space` / Click / Tap 1-button loop).
- Wired directly into the **Tier 2 CRT Playtest Nook & arcade cabinets**, **Enoshima Pier Expo CRT Booth**, **Released Games Shelf & Hall of Fame**, and **Aoi's Enoshima Game Shop** storefront window.

### 3. Annual Kamakura Golden Cartridge Awards Ceremony & 10 Career Milestones
- **Golden Cartridge Awards Night**: Animated stage spotlight with 3 boxed-art nominees (your hit vs Mei's *Kitsune Softworks* vs *Kurogane Corp*), drumroll suspense, Golden Envelope reveal, confetti burst, team acceptance quote, and permanent Golden Trophy ribbons in Hall of Fame & Studio Chronicle.
- **10 Studio Career Milestones (`X / 10`)**: Progress grid in Hall of Fame with live unlock fanfare & toasts across shipping, 9+ Gold Foil hits, Field Notes, Combo Discovery, Ocean Loft expansion, Found Family roster, Heart Keepsakes, Golden Cartridge Awards, and Chapter 5 Finale.

### 4. Stardew-Style Regional Gifting & Above-the-Fold UI Polish
- **Kamakura Regional Gift Stall & Dialogue Gifting**: Pick up 5 regional gifts (🍵 Uji Matcha, 🕹 Famicom Cart, 🎨 Sea-Glass Swatch, 📼 16-Bit Blank Tape, 🍡 Enoshima Taiyaki) via a free daily Coastal Gift Token at Aoi's stall and gift them directly inside `PortraitDialogueBox` for **Loved (`♥♥` + sparkle burst + bespoke reaction)** vs **Liked (`♥`)** boosts toward 2♥ & 4♥ Heart Cutscenes!
- **UI Polish**: Pre-Production `#btn-start-dev` sits 100% above the fold at `1280×720` (`bottom: 630px`), and all 10 Theme rows + high-contrast warm amber `💡` Rumor badges render cleanly inside Hall of Fame (`215px` height, zero clipping).

## Visual, Seasonal & Motion Proof

### GPU 4-Season World Transformation Proof (`StaticBox: 0px` Across All 4 Seasons)
![Kamakura 4-Season GPU World Proof](docs/web-diorama/SEASONS_PROOF.png)

### Motion Diff Proof Across All 5 Scenes (All 4 Boats + Organic Surf + `StaticBox: 0px`)
![Kamakura Living World Motion Diff Proof](docs/web-diorama/MOTION_DIFF_PROOF.png)

### 12-Tile Showcase Contact Sheet (CRT, Awards, Milestones, Gifting, Finale & 3 Viewports)
![Kamakura Seaside Studio 12-Tile Contact Sheet](docs/web-diorama/CONTACT_SHEET.png)

### 90-Frame Animated Walkthrough (4 Seasons + Playable CRT + All 5 Scenes)
![Kamakura Seaside Studio 90-Frame Walkthrough](docs/web-diorama/playtest_walkthrough.gif)

## Verification Results
- `cd web && npm run build && npm test`: **11/11 PASS**
- `cd web && npm run build:app`: **PASS**
- `cd harness && npm run build && npm run eval:offline`: **8/8 fixtures PASS**
- `node tools/playtest_web_diorama.mjs`: **PASS — 0 console/page errors** across `1280×720`, `800×720`, and `390×844`; 4-Season GPU proof (`StaticBox: 0px`), 5-scene motion diff (`StaticBox: 0px`), Playable 16-bit CRT score verification, Golden Cartridge Awards Ceremony, 10 Career Milestones, Loved Regional Gift reaction, 10-character Ch. 5 finale, Field Notes → `💡` Matrix Rumors, JSON backup round-trip, and full OPFS SQLite reload persistence!
