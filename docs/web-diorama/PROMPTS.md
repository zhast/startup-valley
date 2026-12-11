# Startup Valley (Web PixiJS 8) — Proven Nano Banana 3 Prompts

## 1. Master 2:1 Isometric Cutaway Diorama Plate (Zero People, Zero UI)
- **References attached**: `docs/art/reference/cayden-seaside-scene.jpg`, `docs/art/reference/cayden-teahouse-npcs.jpg`.
- **Key clauses that worked**:
  - `16:9 widescreen HD 2D pixel art 2:1 isometric cutaway diorama (26.5° diagonal walls, thick cutaway timber wall caps, elevated seaside cedar deck on stilts, natural rich ~200-color pixel shading, baked ambient occlusion, warm sunlight from upper-left).`
  - `CRITICAL: ZERO PEOPLE / ZERO CHARACTERS, ZERO UI / ZERO TEXT. Generous open walkable wood floor inside the studio and across the seaside deck.`
  - `Cozy Japanese Indie Game Studio by the Sea (Kamakura / Kyoto machiya loft): dual-monitor pixel-art & code dev desks, glowing brass lamps, game-magazine bookshelf, pour-over coffee & matcha bar, sticky-note corkboard, sliding shoji doors opening directly onto an elevated cedar deck with carved foreground railings, glowing post lanterns, coastal pines, autumn maple, rocky shore, moored rowboat, turquoise surf.`

## 2. In-Context Studio Upgrade Editing (Image-to-Image Diff Extraction)
- **Reference attached**: Exact accepted master plate (`iso_tier1_studio_v2` or `iso_tier2_loft_v2`).
- **Key clause**: `Edit the existing image to add ONLY [upgrade props + baked floor shadows] in the open floor space while keeping EVERY other pixel of the image, camera, lighting, and room layout 100% identical! Zero people, zero readable text.`
- **Post-process**: Exact 2× BOX downsample + center crop to `640×360` → per-pixel RGB diff (`> 20`) inside ROI → 1px dilation + `binary_fill_holes` → transparent PNG overlay with 0px lighting seam.

## 3. Rich-Palette 2:1 Isometric Character Sheets (`6×4` SE/SW/NW/NE)
- **References attached**: `docs/art/reference/cayden-teahouse-npcs.jpg`, `docs/art/reference/cayden-seaside-scene.jpg`.
- **Key clause**: `Clean, evenly spaced 6-column × 4-row HD 2D isometric pixel art character sprite sheet on PURE SOLID WHITE (#FFFFFF) with generous whitespace, NO grid lines, NO text labels. Compact ~3-head proportions, 1px dark outlines, rich warm shading, soft simple dark dot eyes (NO glossy anime highlights). Row 1 South-East, Row 2 South-West, Row 3 North-West, Row 4 North-East (Col 1 idle, Col 2 blink/subtle idle, Cols 3-6 smooth 4-frame walk cycle).`
- **Post-process**: Exterior white flood-fill + 1px bright-fringe trim → connected-component 24-blob detection → uniform `h=39px` inside `36×48` cells (`216×192`, `foot_y=45`), **ZERO 32-color palette quantization**.
