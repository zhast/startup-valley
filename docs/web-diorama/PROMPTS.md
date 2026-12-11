# Startup Valley (Web PixiJS 8) — Proven Nano Banana 3 Prompts

## 1. Master 2:1 Isometric Cutaway Diorama Plates (Zero People, Zero UI)
- **References attached**: `docs/art/reference/cayden-seaside-scene.jpg`, `docs/art/reference/cayden-teahouse-npcs.jpg` (plus accepted Tier 1/2 plates for world cohesion).
- **Accepted Plates (all 9.9–10.0/10)**:
  - `tier1-seaside-studio`: Starter Kamakura Seaside Cottage with dual dev desks, tea counter, shoji doors, cedar deck, pine & autumn maple.
  - `tier2-studio-loft`: Two-Tier Expanded Kamakura Ocean Loft with 4 dev desks, espresso bar, CRT sofa lounge, upper/lower decks, wooden boat pier.
  - `kamakura-town` (`iso_kamakura_town_v1`): Sunlit stone-and-timber seaside lane with green-and-cream striped coffee stand, wooden Enoshima Indie Game Shop with glowing CRT window, mini vermilion torii & ema wish board, wooden pier overlook.
  - `kamakura-shrine` (`iso_kamakura_shrine_v4`): Peaceful hillside vermilion torii overlooking Kamakura Bay, cedar shrine hall with brass bell, arched wooden footbridge over lily-pad koi pond, stone lanterns, ocean-view cedar bench.
  - `enoshima-expo` (`iso_enoshima_expo_v4`): Wooden seaside pier pavilion strung with warm paper lanterns, retro CRT playtest demo counter & cartridge rack, striped taiyaki/matcha stall, cozy harbor chiptune synth stage.
- **Core Prompt Clauses**:
  - `16:9 widescreen HD 2D pixel art 2:1 isometric diorama (26.5° diagonal axes, natural ~200-color harmonious pixel shading, baked ambient occlusion, warm sunlight from upper-left).`
  - `CRITICAL: ZERO PEOPLE / ZERO CHARACTERS, ZERO UI / ZERO TEXT. Generous open walkable paths.`

## 2. In-Context Studio Upgrade Editing (Image-to-Image Diff Extraction)
- **References attached**: Exact accepted `tier1` or `tier2` master plate.
- **All 4 Exact-ID Upgrades Extracted**:
  - Tier 1: `studio_cat` (`standing_desk` — Mikan sleeping on zabuton), `devkit_rig` (`second_monitor` — retro CRT devkit), `retro_arcade` (`ring_light` — mini arcade cabinet), `collector_shelf` (`checkout_page` — gold award trophy & boxes).
  - Tier 2: `devkit_rig` (`second_monitor`), `deck_arcade` (`ring_light`), `award_pedestal` (`checkout_page`), plus built-in Mikan sofa spot (`standing_desk`).
- **Post-process**: Exact 2× BOX downsample + center crop to `640×360` → per-pixel RGB diff (`> 20`) inside tight ROI → 1px dilation + `binary_fill_holes` → transparent PNG overlay with 0px lighting seam.

## 3. Rich-Palette 2:1 Isometric Character Sheets (`6×4` SE/SW/NW/NE)
- **References attached**: `docs/art/reference/cayden-teahouse-npcs.jpg`, `docs/art/reference/cayden-seaside-scene.jpg`.
- **10 Complete Characters** (`founder`, `mira`, `theo`, `creative`, `haru`, `ren`, `kaito`, plus newly added `aoi` shopkeeper in teal kimono cardigan + crimson apron, `kenji` *Famitsu Indie* journalist in olive trench + film camera, `mei` *Kitsune Softworks* rival lead in high ponytail + orange vest).
- **Post-process**: Exterior white flood-fill + 1px bright-fringe trim → 24-blob detection → uniform `h=39px` inside `36×48` cells (`216×192`, `foot_y=45`), plus `48×48` bust portraits. **ZERO 32-color palette quantization**. Seated devs use clean `36×34` upper-body desk crops.
