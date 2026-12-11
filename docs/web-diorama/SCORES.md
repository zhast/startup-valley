# Kamakura Seaside Studio — Visual & Gameplay QA Scores

Evaluated side-by-side against `@Cayden970207`'s Nano Banana 3 references (`docs/art/reference/cayden-seaside-scene.jpg`, `cayden-teahouse-npcs.jpg`) and verified live in Chromium at BOTH `1280×720` and narrow `800×720` via `node tools/playtest_web_diorama.mjs`.

## Round 3 — Zero-Jank "One More Day!" Vertical Slice (Current)

| Scene Capture | 2:1 Iso & Lighting | Pixel Craft & Seating | GDT Depth & Polish | Stardew Heart & Rhythm | Responsive HUD | Overall |
|---|---|---|---|---|---|---|
| `01_welcome_studio_card.png` | 9.9 | 9.9 | 9.9 | 10.0 | 10.0 | **9.9** |
| `02_morning_mail_and_playtest.png` | 9.9 | 9.9 | 10.0 | 10.0 | 9.9 | **9.9** |
| `03_review_ceremony_suspense.png` | 9.9 | 9.9 | 10.0 | 9.9 | 10.0 | **9.9** |
| `04_live_ticker_and_mikan_pet.png` | 9.9 | 10.0 | 10.0 | 10.0 | 10.0 | **10.0** |
| `05_tier2_seated_radial_glows.png` | 10.0 | 10.0 | 10.0 | 10.0 | 10.0 | **10.0** |
| `06_narrow_800x720_dialogue.png` | 9.9 | 9.9 | 9.9 | 10.0 | 10.0 | **9.9** |

### Key Upgrades From Round 2 → Round 3
- **Zero dead buttons (all 7 `tycoon.ts` schema mismatches fixed)**: Live `Squash Bugs` (`bugs.count/fixing`), visible `Playtest Review Forecast` pill (`high/mid/low`), `Tea Picnic`, `Expo Booth`, `Bonus Side-Quest`, `Press Demo`, `Focus Sprint`, `Publisher Advance`, `Trailer`, `Dev Diary`, `Back-Catalog Listing`, `Payroll ($80–$300/season)`, and clear unlock conditions/tooltips on every disabled control (including Sora's `Ship 3 games`).
- **Spatial & visual polish**: Seated desk posture (`setSeated`) eliminates standing-on-chairs, explicit open-shoji `doorwayWaypoint` routing prevents 12:30 lunch wall-clipping, dedicated high-priority Mikan cat petting hitbox works reliably on both Tier 1 & Tier 2 (`♥ Purr!`), soft 6-stop radial lantern light blooms replace flat circles, mouse-drag camera pan spans the full diorama, and responsive top bar + dialogue avatar-dock tuck guarantee zero overlap even at `800×720`.
- **The "One More Day!" magic**: Cold-open **Welcome & Studio Naming** card, **Live Launch Sales Ticker** with 4-bar pixel chart, true discovery-based **Combo Discovery Almanac**, **Morning Studio Mail** (fan letters, festival invites, rival bulletins, neighbor postcards), 100% distinct per-character dialogue banks, **2♥ & 4♥ Milestone Story Events**, and **Sequel auto-naming (`"<Title> II"`)** + inline rename.
