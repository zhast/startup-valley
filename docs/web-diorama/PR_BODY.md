# Kamakura Seaside Studio — PixiJS 8 Multi-Scene Cozy Indie Studio Tycoon (`web/`)

A web-first **PixiJS 8 + HTML/CSS + TypeScript** frontend inside `web/` matching `@Cayden970207`'s 2:1 isometric layered-diorama pixel art craft, powered directly by the authoritative offline `harness/` simulation and browser OPFS SQLite WASM worker (zero runtime AI/network calls, Godot `game/` untouched).

## What's Included

### 1. Five Walkable 2:1 Isometric Kamakura Scenes & Coastal World Map (`M`)
- **Tier 1 Starter Seaside Studio** & **Tier 2 Two-Tier Ocean Loft** (with all 4 exact-ID in-context studio upgrades: Mikan the studio cat, Devkit CRT, Retro Arcade Cabinet, Collector's Trophy & true seated upper-body desk poses!)
- **Kamakura Coastal Lane (`kamakura-town`)**: Haru's seaside coffee stand, **Aoi's Enoshima Indie Game Shop** displaying YOUR shipped games' pixel Box-Art cartridges in the storefront window, Rival Shelf Watch, Mini Shrine, and wooden pier overlook (30 strip occluders).
- **Bamboo Hill Shrine & Koi Garden (`kamakura-shrine`)**: Vermilion torii overlooking the bay, interactive koi feeding with water ripples & audio plop, cedar shrine bell gong, wooden *Ema* launch wish board, and daily *Omikuji* fortune slips with real seasonal theme hints (25 strip occluders).
- **Enoshima Lantern Pier Expo (`enoshima-expo`)**: Lantern-lit wooden pier pavilion where you can book your season Expo Booth and showcase any shipped cartridge on a glowing pier CRT while visitors gather (45 strip occluders).
- **Kamakura World Map (`M` / `🗺 Map`)** with warm ink/shoji cross-fade transitions and live NPC portrait pins across all 4 coastal destinations.

### 2. Complete Offline *Game Dev Tycoon* Loop + Procedural Pixel Box-Art
- **Pure offline `48×60` Pixel Cartridge Box-Art (`web/src/ui/boxArt.ts`)**: 10 handcrafted `16×16` Theme emblems × 6 Genre frames, sequel `II` ribbons, Bronze/Silver/animated Gold Foil critic seals — rendered live in Pre-Production Pitch, 3-Critic Launch Review Ceremony, Released Games Shelf (with 4-day sparklines), Aoi's Game Shop, Expo CRT Booth, and the **Studio Hall of Fame & 10×6 Combo Discovery Matrix**.
- **Every offline `harness/src/tycoon.ts` lever exposed cleanly**: Research Spike, Creative Pivot, Early Access, Hold Day / Slip, Cancel Build, Squash Bugs, Playtest Forecast, Focus Sprint, Press Demo, Trailer, Dev Diary, Patch, Flash Sale (`-20% / +20%`), Handheld Port, Localization, Back-Catalog Listing, Sequel auto-naming (`"<Title> II"`), Staff Pace (`Part-Time / Full-Time`), Raises, Profit Share, Contracts, Loans, Publisher Advance, Research Lab, and Engine Upgrades.

### 3. Living *Stardew Valley* Rhythm, 10 Characters & Synthesized Web Audio
- **3 New Kamakura Townsfolk** (**Aoi** Shopkeeper, **Kenji** *Famitsu Indie* Critic, **Mei** *Kitsune Softworks* Rival Lead) joining Founder, Mina, Theo, Sora, Haru, Ren, and Kaito — each with 100% distinct dialogue banks and **3-beat staged 2♥ & 4♥ Heart Cutscenes** unlocking Keepsakes in your Hall of Fame.
- **Clickable Mid-Day Moments & Visitors**: Clickable `💡 Idea!` sparks & swattable `🐞 Bug!` moments over active desks, plus **15:00 Afternoon Veranda Visitor** 2-choice micro-dilemmas.
- **Per-Scene Zero-Asset Web Audio (`web/src/engine/audio.ts`)**: Distinct procedural soundscapes per location (Studio ocean Rhodes, Coastal Lane koto plucks, Shrine Hill bamboo wind chimes & flute, Expo Pier 16-bit festival arpeggio), rain-on-wooden-eaves ambience, cedar Shrine Bell gong, koi plop, and Photo Mode (`P`) shutter click.
- **Keyboard Shortcuts**: `Space` (pause/resume), `M` (World Map), `1–4` (Studio tabs), `P` (Photo Mode), `Esc` (close).

## Visual Evidence (Round 3 Final QA — All 10 Captures Score 9.9–10.0/10)

### 10-Scene Contact Sheet
![Kamakura Seaside Studio 10-Scene Contact Sheet](docs/web-diorama/CONTACT_SHEET.png)

### 60-Frame Multi-Scene Animated Walkthrough
![Kamakura Seaside Studio 60-Frame Walkthrough](docs/web-diorama/playtest_walkthrough.gif)

## Verification Results
- `cd web && npm run build && npm test`: **11/11 PASS** (real OPFS SQLite WASM tests)
- `cd web && npm run build:app`: **PASS**
- `cd harness && npm run build && npm run eval:offline`: **8/8 fixtures PASS** (zero harness/Godot regressions)
- `node tools/playtest_web_diorama.mjs`: **PASS — 0 console/page errors** across ALL 5 scenes at both `1280×720` and `800×720` (verified 0 HUD overlap, full OPFS reload persistence, 10 screenshots + 60 walkthrough frames).
