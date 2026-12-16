# Kamakura Seaside Studio — Design & Engineering Decisions

## 1. Architecture Boundaries (Strictly Preserved)
- **Single source of offline tycoon truth**: All simulation rules, SQLite persistence (OPFS WASM), reviews, sales curves, seasons, contracts, rivals, upgrades, research, payroll, pace/raises/profit-share, and flash sales stay inside `harness/` and `web/src/worker.ts` + `web/src/bridge.ts`. Zero changes to `harness/` or `game/`.
- **Complete Frontend & CSS Modularization (`web/src/ui/` & `web/src/engine/`)**:
  - `web/src/ui/hud.css`: Decomposed from **3,066 lines → 6 lines (`-99.8%`)** into 5 focused native-Vite CSS partials under `web/src/ui/styles/` (`base-hud.css`, `drawer-tabs.css`, `modals-dialogue.css`, `crt-jukebox-postcard.css`, `responsive.css`).
  - `web/src/ui/storyEngine.ts`: Decomposed from **1,878 lines → 5 lines (`-99.7%`, `< 120` target)** barrel re-exporting 4 clean submodules under `web/src/ui/story/` (`kamakuraWorldData.ts`, `storyState.ts`, `storyChapters.ts`, `seasonalChallenges.ts`).
  - `web/src/ui/modals.ts`: Decomposed from **2,120 lines → 248 lines (`-88.3%`)** into 5 submodules under `web/src/ui/modals/`.
  - `web/src/engine/dioramaApp.ts`: Decomposed from **1,537 lines → 936 lines (`-39.1%`)** via `sceneDirector.ts`, `worldWidgets.ts`, `dioramaCamera.ts`, and `studioDecor.ts`.
  - Fast Node unit test suite (`web/test/kamakura-systems.test.mjs`, **30 unit tests**, zero new npm packages) wired into `cd web && npm test` alongside the 11 OPFS WASM SQLite tests (**41/41 total**).
- **Zero runtime AI/network**: All NB3 artwork is bundled statically in `web/public/`; pixel Box-Art, 3-mechanic 16-bit CRT scenes, Studio Decor, Kamakura Postcard & Scrapbook thumbnails, Director Takeda's crest SVG, living-world 4-season shaders, festival sky atmospheres, and Ren's 6-track procedural Web Audio jukebox run 100% offline.

## 2. Seasonal Kamakura Challenges & Dynamic Postmark Seals (`seasonalChallenges.ts` + `backupCodec.ts` v3)
- **12 Unique Seasonal Studio Challenges (3 per season)** evaluated automatically from authoritative `harness` state + local social/exploration progress (`Spring Debut Craft`, `Coastal Neighbor Warmth`, `Shonan Explorer`, `Trinitron High-Roller`, `Festival Hype`, `Tidepool Alchemist`, `Autumn Critic Darling`, `Cozy Cedar Studio`, `Lantern Friendship`, `Winter Studio Craft`, `Year-End Legend`, `Kamakura Naturalist`).
- Completing all 3 challenges in a season permanently unlocks that season's **Seasonal Postmark Seal** (`🌸 SAKURA`, `☀ SHONAN`, `🍁 MOMIJI`, `❄ YUKI`) with a fanfare toast, displayed on the **Board Tab Seasonal Seals Ribbon**, stamped in the **Kamakura Studio Chronicle** header, and inked dynamically beside the circular wave cancel postmark on exported **Kamakura Postcards** (`postcard.ts`).
- `backupCodec.ts` upgraded to **`kamakura-studio-backup-v3`** (preserving seasonal seals & scrapbook photos) while remaining 100% backwards-compatible with `v1` and `v2` backup files.

## 3. In-Game Kamakura Photo Scrapbook Album & Photo Mode Lighting Toggle (`scrapbook.ts` + `hudChrome.ts`)
- **Photo Mode (`P`) Pill Bar**: Includes 1-click **`☀/🌙 Lighting`** (`Morning / Sunny / Golden / Dusk`), **`Season`**, **`Festival Sky`**, **`📷 Save Postcard`**, and **`Exit`**.
- **Offline Scrapbook Album (`sv_kamakura_scrapbook_v1`)**: `#postcard-preview-modal` offers **`📌 Pin to Scrapbook`**, compressing postcards into compact `480×307` JPEG thumbnails (capped cleanly at 6 memories with quota-safe persistence).
- **Studio Chronicle 2×3 Polaroid Gallery**: Players click any pinned Polaroid to open the Memory Lightbox, edit its 1-line memory caption, download it, or unpin it; cleared cleanly on `Start New Studio`.
- **Gold-Star Wall Posters (`studioDecor.ts`)**: Wall of Fame mini posters feature warm 1px cedar drop shadows plus a crisp golden corner star pixel on `9–10` Gold-Seal cartridges.

## 4. Live Team Mood Synergy Cues & 4-Stop Studio Showcase Tour (`teamTab.ts` + `sceneDirector.ts`)
- **Live Team Mood Synergy (`computeTeamMemberMood`)**: Pure presentation layer reading real `harness` + social state (`☕ Needs Tea` during crunch or `>= 2` bugs → `✨ Inspired` after a Loved gift, Tea Picnic, `8+` hit, or `4♥` → `⚡ In the Zone` during clean builds → `🌿 Cozy`), displayed on each staff card in `teamTab.ts` with actionable tips and floating studio emotes.
- **4-Stop Interactive Studio Tour (`buildStudioTourStops` + `dioramaCamera.ts`)**: Launched via **`🎬 Tour`** inside `studioTab.ts` or the **`T`** keyboard shortcut in the Studio scene; glides smoothly across **Dev Desks**, **Wall of Fame & Corkboard**, **Mikan & Tea Counter**, and **Seaside Veranda & Bay** with personalized captions referencing your top shipped game and placed decor, automatically shifting `#studio-tour-bar` clear of open drawers and returning camera control cleanly on completion or `Esc`.

## 5. Living World, Year 2 Story Arc, 3-Mode CRT & Accessibility
- **640×360 RGB Animation Masks & 4-Season GPU Shader (`livingWorldFilter.ts`)**: All 5 scenes & all 4 seasons preserve bit-exact `StaticBox: 0px` static architecture while animating foliage/cloth (`R`), dual-frequency ocean & koi pond (`G`), and all 4 coastal boats + hanging lanterns (`B`), plus 4 Festival Sky Atmospheres and Calm Motion Mode.
- **7-Chapter Story Arc, 3-Mode Playable CRT & Honest Awards**: Year 1 (Ch. 1–5 + 10-character Finale) + Year 2 (Ch. 6–7 + 48-Hour Pier Game Jam + Custom Cartridge Designer + 12/12 Milestones), `ACTION` / `PUZZLE` / `COZY RHYTHM` CRT loops + Arcade High-Score Leaderboard, Ren's 6-Track Coastal Jukebox, Career Analytics `<canvas>`, Honest Golden Cartridge Awards, and full ARIA dialog accessibility.
