# Startup Valley — Nano Banana 3 Restyle Style Bible (`nb3-restyle-v1`)

This document is the canonical visual specification for the Startup Valley art restyle on branch `art/nb3-restyle`. Every generated, post-processed, and QA-verified asset must conform to the measured values below.

## 1. Visual Direction & References

Reference captures in `docs/art/reference/` (from `@Cayden970207`'s Dec 10, 2026 Nano Banana 3 posts):
- `docs/art/reference/cayden-seaside-scene.jpg` (1744×1000) — warm timber deck, coastal pine foliage, crisp railing depth occlusion, compact 3-head characters walking on planks and sand.
- `docs/art/reference/cayden-teahouse-npcs.jpg` (1676×1000) — cozy sunlit interior, cream plaster walls, walnut trim and cabinets, teal/slate accents, wooden furniture with characters seated and walking behind foreground counters and bonsai.
- `docs/art/reference/cayden-waterfall-scene.jpg` (1744×1000) — lush outdoor foliage, stone pathing, warm wooden bench, noticeboard, lanterns, layered greenery and foreground rocks.

**Translation to Startup Valley:**
- Borrow the **rendering craft, palette harmony, character proportions, pixel density, shading, and layered Y-sort occlusion** — NOT the Chinese xianxia setting.
- Keep Startup Valley's identity: a cozy indie software startup office and neighborhood courtyard/town (*Game Dev Tycoon* meets *Stardew Valley*, with light Whop-flavored humor).
- **100% offline**: All Nano Banana 3 generation happens offline during asset production; zero runtime API calls.

## 2. Camera, Grid & Scale Contract

These measurements match Startup Valley's live Godot 4.7.2 coordinate system (`office-square-grid-v1`) so collision, pathfinding, placement, and Y-sorting work seamlessly without breaking gameplay:

| Parameter | Measured Value | Notes |
| --- | --- | --- |
| Logical floor tile size | **32 × 32 px** | Native `1.0` scale, nearest-neighbor filtering, zero mipmaps |
| Viewport internal resolution | **1280 × 720 px** | 40 × 22.5 tiles visible at native 1:1 pixel ratio |
| Camera projection | **3/4 elevated top-down orthographic (~38° pitch)** | Screen-aligned X/Y floor axes; horizontal furniture front edges; vertical faces rise along −Y. No 45° diamond-isometric floor rotation on the room grid. |
| Wall height | **3 tiles (96 px)** | 64 px cream stucco upper wall + 32 px warm walnut wainscoting & baseboard |
| Character frame cell | **48 × 80 px** | Preserves `CharacterArt.FRAME_SIZE` and all Godot region math |
| Character foot anchor | **(24, 72) px** inside cell | Bottom of shoes sits at `y = 72`; 8 px bottom margin for grounded shadow |
| Character standing height | **44 – 52 px** (target **48 px**) | Compact **~3-head proportions**: head ~16 px, torso ~17 px, legs ~15 px |
| Character locomotion sheet | **288 × 320 px** (`6 cols × 4 rows`) | Rows: `0=front (S)`, `1=back (N)`, `2=left (W)`, `3=right (E)`. Cols: `0=idle`, `1=blink`, `2–5=walk cycle` |
| New NPC 8-dir sheet | **288 × 640 px** (`6 cols × 8 rows`) | Rows: `S, SE, E, NE, N, NW, W, SW`; cols: `0=idle, 1=blink, 2–5=walk` |
| Portrait crop region | **32 × 32 px** centered on head | Clear bust/head framing with soft simple eyes |

## 3. Master Palette (32 Curated Colors)

Sampled directly from the `@Cayden970207` reference scenes and tuned for a warm cozy startup office & town. `tools/art_postprocess.py` and `tools/art_qa.py` enforce this exact 32-color palette (exact hex match for strict snapping; nearest perceptual Lab match during quantization).

### A. Outlines & Deep Shadows (4)
| Role | Hex | RGB | Usage |
| --- | --- | --- | --- |
| `ink_espresso` | `#1c1410` | `(28, 20, 16)` | Primary 1px outer silhouette outline (warm near-black, never harsh `#000000`) |
| `ink_slate` | `#232a2c` | `(35, 42, 44)` | Cool dark outline for metal, monitors, dark hair, slate roofs |
| `shadow_umber` | `#3d2416` | `(61, 36, 22)` | Deep wood crease, interior furniture outline, dark hair shade |
| `shadow_pine` | `#1f332c` | `(31, 51, 44)` | Deep foliage shadow, dark teal underside |

### B. Warm Woods — Walnut, Chestnut, Oak & Honey Teak (6)
| Role | Hex | RGB | Usage |
| --- | --- | --- | --- |
| `wood_walnut` | `#57331e` | `(87, 51, 30)` | Dark wainscot, desk shadow face, fence shadow, coffee counter |
| `wood_chestnut` | `#744225` | `(116, 66, 37)` | Core rich timber (railings, beams, cabinet carcass, trim) |
| `wood_oak` | `#945b35` | `(148, 91, 53)` | Primary tabletops, warm floor planks, chair frames |
| `wood_teak` | `#b27646` | `(178, 118, 70)` | Lit top surfaces, sunlit floor planks, wooden plaques |
| `wood_honey` | `#cb965e` | `(203, 150, 94)` | Sunlit wood bevel highlights, warm sand/oak trim |
| `wood_straw` | `#e4be83` | `(228, 190, 131)` | Bright wood specular rim, sunlit brass/straw highlight |

### C. Cream, Plaster, Parchment & Warm Stone (6)
| Role | Hex | RGB | Usage |
| --- | --- | --- | --- |
| `stone_slate` | `#5c5a54` | `(92, 90, 84)` | Dark cobblestone shadow, graphite hardware, stone plinth shade |
| `stone_warm` | `#837c6d` | `(131, 124, 109)` | Courtyard flagstones, concrete planter, neutral stone |
| `stone_pebble` | `#a89f8c` | `(168, 159, 140)` | Lit paving stones, warm mortar, stucco shadow |
| `cream_linen` | `#c8beaa` | `(200, 190, 170)` | Interior plaster wall midtone, paper shadow, cream upholstery |
| `cream_warm` | `#e3d8bf` | `(227, 216, 191)` | Sunlit studio plaster, notebook pages, warm mugs, shirts |
| `cream_highlight` | `#f4ebd6` | `(244, 235, 214)` | Soft cream top-left specular highlight, sky clouds, paper edge |

### D. Desaturated Teals & Lush Greens (6)
| Role | Hex | RGB | Usage |
| --- | --- | --- | --- |
| `teal_deep` | `#244d4f` | `(36, 77, 79)` | Deep teal water/rug/monitor bezel, dark evergreen foliage |
| `teal_muted` | `#3c736d` | `(60, 115, 109)` | Desaturated teal accents, rugs, jackets, ceramic pots |
| `teal_mist` | `#6ca094` | `(108, 160, 148)` | Soft mint-teal highlights, monitor glow, foam/glass tint |
| `green_forest` | `#2f533a` | `(47, 83, 58)` | Deep plant/hedge/pine cluster shadow |
| `green_sage` | `#527c4e` | `(82, 124, 78)` | Midtone indoor plants, courtyard bushes, Mina's jacket |
| `green_olive` | `#7d9450` | `(125, 148, 80)` | Sunlit grass blades, lit leaf tips, moss highlights |

### E. Slate Blues & Tech Hardware (4)
| Role | Hex | RGB | Usage |
| --- | --- | --- | --- |
| `blue_indigo` | `#2a4463` | `(42, 68, 99)` | Founder hoodie shadow, denim pants, deep tech chassis |
| `blue_denim` | `#476c8f` | `(71, 108, 143)` | Founder hoodie midtone, sky reflection, UI secondary |
| `blue_sky` | `#7ea4be` | `(126, 164, 190)` | Window sky, glass highlight, soft blue shirt |
| `metal_cool` | `#9aa8ad` | `(154, 168, 173)` | Brushed steel espresso machine, laptop aluminum, glass glint |

### F. Warm Accents & Skin Tones (6)
| Role | Hex | RGB | Usage |
| --- | --- | --- | --- |
| `terracotta_dark` | `#7d3423` | `(125, 52, 35)` | Clay pot shadow, autumn maple shade, brick shadow |
| `terracotta` | `#b85334` | `(184, 83, 52)` | Terracotta pots, Theo's jacket, muted Whop vermilion accent |
| `amber_glow` | `#db9b43` | `(219, 155, 67)` | Warm lamp glow, brass emblems, marigold flowers, gold plaques |
| `skin_light` | `#ecc4a1` | `(236, 196, 161)` | Warm peach skin highlight/midtone |
| `skin_warm` | `#c98d66` | `(201, 141, 102)` | Warm tan/medium skin tone & peach skin shadow |
| `skin_deep` | `#8f593c` | `(143, 89, 60)` | Deep warm skin tone (Theo) & tan skin shadow |

*(Total: 4 + 6 + 6 + 6 + 4 + 6 = **32 hex colors**.)*

## 4. Outline, Shading & Lighting Rules

- **Light source:** Fixed top-left directional sunlight (`315°`, ~45° elevation). Top and left edges receive `1` step brighter highlight; bottom and right undersides receive `1–2` steps darker shadow.
- **Outer silhouette outline:** Continuous 1 px `ink_espresso` (`#1c1410`) or `ink_slate` (`#232a2c`). No double-thick blobs, no anti-aliased fuzzy halos, no broken outer gaps.
- **Internal structural lines:** Selective colored outlines one ramp step darker than the adjacent fill (`shadow_umber` inside wood, `shadow_pine` inside foliage, `stone_slate` inside masonry).
- **Shading depth:** Gentle 2–3 step pixel-art cel clusters (shadow → midtone → lit top-left highlight). Avoid noisy single-pixel confetti ("pillow shading" or random speckle).
- **Drop shadows:**
  - Characters: soft grounded oval directly beneath feet (`24 × 8 px` centered at `(24, 72)` in `character-shadows.png`, cool espresso tint at 35% opacity).
  - Furniture & props: crisp contact shadow on the floor layer offset `+2 px` right and `+2 px` down, never baked into floating foreground layers.

## 5. Character Design Rules

Matching the compact, charming proportions observed across all characters in `@Cayden970207`'s references:
- **Proportions:** ~3 heads tall (`44–52 px` total height inside `48×80` cell). Head is ~16 px tall with rounded cheeks and distinct hair silhouette; sturdy compact torso; grounded boots/shoes touching `y = 72`.
- **Eyes & Faces:** Soft, simple pixel eyes — `1×2 px` or `2×2 px` dark espresso (`#1c1410`) dots/bars. **ZERO glossy anime highlights, ZERO white sclera rings, ZERO uncanny pupils.** Blink frame (`col 1`) replaces eyes with clean `2×1 px` horizontal dark-brown lid lines without touching bangs or skin silhouette.
- **Role Readability:** Every character has an unmistakable silhouette, color-blocked outfit, and signature role prop (e.g., Founder: denim hoodie + notebook; Mina: sage utility jacket + crossbody satchel + bun; Theo: terracotta bomber jacket + courier bag/coffee cup; Creative: olive artist smock + beret/stylus; Engineer: deep teal hoodie + headphones; Barista: cream apron + espresso pitcher).
- **Animation stability:** Idle frames (`col 0` & `col 1`) must have **≤ 1 px** centroid/foot drift so characters never jitter while blinking. Walk frames (`cols 2–5`) must clearly alternate left/right feet and arm swing while maintaining foot line at `y = 72 ± 1 px`.

## 6. Layered Depth & Y-Sort Occlusion

- Every tall or front-facing prop (desks, planters, railings, pillars, counters, courtyard trees, fences) separates into rear/ground layers and foreground occluder layers (`DeskRear` / `DeskFront`, `rear_structure` / `front_structure`, or canopy sprites with higher `z_index`).
- Walking characters use `z_index = int(position.y)` (`z_as_relative = false`). Foreground occluders sit at `int(anchor.y) + z_offset` so characters naturally walk **behind** desk fronts, railings, potted palms, trees, and pillars, and **in front** of north walls and rear chair backs.

## 7. Godot Import Settings & Technical Hygiene

Every PNG in `game/assets/runtime/` MUST satisfy:
- Lossless 8-bit PNG (RGB for opaque tiles, RGBA for transparent sprites).
- `.import` file settings:
  - `compress/mode=0` (Lossless)
  - `mipmaps/generate=false`
  - `process/size_limit=0`
- Every sprite/node uses `CanvasItem.TEXTURE_FILTER_NEAREST`.
- Every generated sheet gets a sibling JSON atlas (`*.atlas.json`) listing every frame's `{x, y, w, h}` for reproducible tooling and QA.
