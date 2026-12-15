# Kamakura Seaside Studio — Living 2:1 Isometric World & 5-Chapter Story Arc (`web/`)

A pure-offline **PixiJS 8 + HTML/CSS + TypeScript** frontend inside `web/` powered by the authoritative `harness/` simulation and OPFS SQLite WASM worker (zero runtime AI/network calls, Godot `game/` and `harness/` 100% intact).

## Two Major Pillars Added

### Pillar 1 — Living 2:1 Isometric Pixel Backgrounds, Wildlife & Wind-Synced Audio
- **5-Scene Pixel Animation Masks (`tools/build_anim_masks.py` → `anim_mask.png`)**: Crisp `640×360` RGB segmentation masks across `tier1-seaside-studio`, `tier2-studio-loft`, `kamakura-town`, `kamakura-shrine`, and `enoshima-expo` (`R` = gradient-weighted foliage/noren/awnings/banners, `G` = turquoise ocean/shoreline foam/koi pond, `B` = moored rowboat tidal bob & hanging paper lantern swing).
- **Pixel-Quantized GLSL `LivingWorldFilter` (`web/src/engine/livingWorldFilter.ts`)**: Applied to BOTH `baseSprite` and foreground foliage/cloth occluders using shared world-UV `calculateSpriteMatrix` coordinates snapped to exact whole `640×360` virtual pixels — zero seam gaps and `0px` distortion on static walls/roofs, driven by a shared **Coastal Wind Gust Envelope**.
- **Pixel Wildlife & Studio Micro-Life (`web/src/engine/ambientEffects.ts`)**:
  - **4 Swimming Pixel Koi** (`kamakura-shrine`) gliding along smooth looping arcs and darting excitedly toward concentric ripples on *Feed Koi*.
  - **Coastal Seagulls & Harbor Swallows** (2-frame flapping pixel birds with soft surface shadows), gentle drifting sea cloud shadows, and golden-hour diagonal shoji sunbeams.
  - **Studio Micro-Life**: Mikan's sleeping pixel `Zzz`s + ginger tail-flick + pet heart bursts, live scrolling syntax-colored pixel code bars & blinking cursors on active dev monitors, and 5-puff wind-drifted steam.
- **Wind-Synced Procedural Audio (`web/src/engine/audio.ts`)**: Subtle coastal wind-rustle swells synchronized to `LivingWorldFilter` gusts plus occasional gentle distant seagull calls on sunny mornings.

### Pillar 2 — 5-Chapter "Kamakura Year" Story Arc, Multi-Speaker Cutscenes & Studio Chronicle
- **Complete 5-Chapter Main Story Arc (`web/src/ui/storyEngine.ts`)**:
  1. **Ch. 1 · *Opening the Shoji*** — Leaving Tokyo's *Kurogane Corp* to revive Haru's grandfather's cedar workshop before the pier auction.
  2. **Ch. 2 · *The Coastal Rivalry*** — Mei (*Kitsune Softworks*) & Kenji (*Famitsu Indie*) visit after Game #1 with a real persistent choice (`Accept Friendly Challenge` vs `Propose Co-Op Indie Showcase`).
  3. **Ch. 3 · *The Rainy-Day Breakthrough*** — Rainy veranda lantern council inspiring the **Two-Tier Ocean Loft**.
  4. **Ch. 4 · *The Kurogane Buyout Offer*** — Director Takeda's crimson wax-sealed buyout letter & Team Veranda Council (`Stay Proudly Independent in Kamakura` vs `Sign Strict Indie-First Distribution Pact`).
  5. **Ch. 5 · *The Enoshima Lantern Expo Finale*** — Staged dusk festival celebration on `enoshima-expo` calling back directly to your recorded `storyFlags` & unlocking the **Kamakura Year 1 Scrapbook Keepsake** before seamless endless play.
- **Multi-Speaker Cutscene Stage (`web/src/ui/dialogueBox.ts`)**: Dynamic portrait, name, role, voice-blip pitch, hearts, and bouncing pixel emote badges (`!`, `♥`, `♪`, `…`, `✨`) powering all 5 chapters AND bespoke 3–4 beat handcrafted **2♥ & 4♥ Heart Cutscenes** for all 9 characters.
- **Ambient World Banter, Walk-Off Portals & Story Journal (`dioramaApp.ts`, `modals.ts`, `hud.ts`)**:
  - 2-beat floating character-to-character banter exchanges every ~20s across all scenes.
  - Seamless walk-off scene portals (`→ Walk to Kamakura Coastal Lane [E]`) complementing `🗺 Map (M)`.
  - **Kamakura Studio Chronicle** modal (`📖 Ch. X` pill / Board tab / `J` shortcut) with custom earned Studio Motto, Key Story Decisions, friendship tracker, Scrapbook Keepsake, and Replay Cutscene controls.

## Visual & Motion Proof (All 12 Captures Score 9.9–10.0/10, 0 Browser Errors)

### Pixel-Exact Animated Motion Diff Proof Across All 5 Scenes (`StaticBox: 0px`)
![Kamakura Living World Motion Diff Proof](docs/web-diorama/MOTION_DIFF_PROOF.png)

### 12-Scene Contact Sheet
![Kamakura Seaside Studio 12-Scene Contact Sheet](docs/web-diorama/CONTACT_SHEET.png)

### 75-Frame Multi-Scene Animated Walkthrough
![Kamakura Seaside Studio 75-Frame Walkthrough](docs/web-diorama/playtest_walkthrough.gif)

## Verification Results
- `cd web && npm run build && npm test`: **11/11 PASS** (real OPFS SQLite WASM suite)
- `cd web && npm run build:app`: **PASS**
- `cd harness && npm run build && npm run eval:offline`: **8/8 fixtures PASS** (zero `harness/` or `game/` regressions)
- `node tools/playtest_web_diorama.mjs`: **PASS — 0 console/page errors**, verified non-zero motion pixels in every foliage/water/boat/lantern/koi region with `0px` static-wall distortion on all 5 scenes, all 5 story chapters + persistent `storyFlags` + bespoke Heart Cutscene + world banter + walk-off portal + Story Journal across a full OPFS SQLite reload!
