# Startup Valley — Proven Nano Banana 3 Prompt Templates (`nb3-restyle-v1`)

Reusable `gemini-nano-banana-3` prompt templates verified to pass `tools/art_qa.py` (0 off-palette pixels, crisp 1px outlines, clean alpha, exact grid) and score **≥ 9.0/10** in live Godot playtests.

---

## Master Style Clause (Include in Every Prompt)

> Detailed HD 2D pixel art in a 3/4 elevated top-down orthographic camera (~38° pitch, screen-aligned horizontal front edges, NO diamond isometric rotation). Muted, rich warm palette: warm walnut/chestnut/oak/honey woods (`#57331e`, `#744225`, `#945b35`, `#b27646`, `#cb965e`), warm sunlit cream plaster (`#e3d8bf`, `#f4ebd6`), desaturated forest teals & sage greens (`#244d4f`, `#3c736d`, `#527c4e`, `#7d9450`), muted slate denim & brushed metal (`#2a4463`, `#476c8f`, `#9aa8ad`), terracotta & warm amber accents (`#b85334`, `#db9b43`). Continuous crisp 1px dark espresso/near-black outer outlines (`#1c1410`), selective dark-ramp internal lines, gentle 2–3 step cel-pixel shading, warm sunlight from upper-left, grounded soft dark drop shadow underneath. True sharp pixel clusters, zero anti-aliasing blur, zero painterly gradients, zero text labels. Cozy indie startup office & neighborhood town aesthetic (Game Dev Tycoon meets Stardew Valley) — NOT Chinese xianxia.

---

## Template A: Seamless Architecture & Terrain Tiles (`floor` / `wall` / `trim` / `yard-atlas`)

**References to attach:** `docs/art/golden/golden-office-scene.jpg`, `docs/art/reference/cayden-seaside-scene.jpg`, plus the legacy asset for layout fidelity.

```text
[MASTER STYLE CLAUSE]

Create a seamless, tileable 2D pixel art [SUBJECT: e.g., warm honey-oak wood floorboard texture / north interior wall with cream plaster top and vertical walnut wainscoting / lush village yard grass with subtle organic olive-sage tufts].
- Strictly flat top-down orthographic tile texture, edge-to-edge seamless horizontal [and vertical] repeat, NO borders, NO vignette, NO drop shadows along tile edges, NO perspective vanishing point.
- Wood planks / flagstones: horizontal screen-aligned joints, 1px dark espresso seam lines (#3c2315 / #1c1410), subtle plank-to-plank hue variation across warm honey (#cb965e), oak (#b27646), and chestnut (#945b35).
- Avoid tiny bright white speckles or noisy high-frequency dithering so tiles stay calm under characters at 1:1 game zoom.
```

**Post-process command:**
```sh
python tools/art_postprocess.py input.png output.png --width 128 --height 128 --opaque
```

---

## Template B: Character Locomotion & 8-Direction NPC Sheets (One Call per Character)

**References to attach:** `docs/art/golden/golden-roster.png`, `docs/art/golden/golden-roster-extended.png`, `docs/art/reference/cayden-teahouse-npcs.jpg`.

### B1. 4-Direction Core Character (`6×4` = 24 frames → `288×320`, `48×80` cells)
```text
[MASTER STYLE CLAUSE]

Create a clean, evenly spaced 6-column by 4-row pixel art character sprite sheet on a PURE SOLID WHITE (#FFFFFF) or NATIVE TRANSPARENT background (zero shadows outside feet, zero grid lines, zero text labels).
Character: [NAME & ROLE — e.g., Mina, product designer: dark hair in a neat high bun, sage-green cardigan over warm cream shirt, canvas crossbody satchel, dark trousers, soft simple 1x2px dark dot eyes (NO glossy anime highlights or large pupils)].
Proportions: compact ~3-head cozy pixel RPG proportions matching the attached golden roster exactly. Every sprite must have identical height, head size, and foot baseline within its grid cell.
Layout (6 columns x 4 rows):
- Row 1 (Facing South / Down): Col 1 neutral idle, Col 2 subtle blink/breath idle, Cols 3-6 smooth 4-frame walk cycle (left foot, contact, right foot, contact).
- Row 2 (Facing North / Up, back view): Col 1 neutral idle, Col 2 subtle breath idle, Cols 3-6 smooth 4-frame walk cycle.
- Row 3 (Facing West / Left, side profile): Col 1 neutral idle, Col 2 blink idle, Cols 3-6 smooth 4-frame walk cycle.
- Row 4 (Facing East / Right, side profile): Col 1 neutral idle, Col 2 blink idle, Cols 3-6 smooth 4-frame walk cycle.
Keep generous empty margin between every sprite so sprites never touch or overlap.
```

### B2. 8-Direction + Idle Town/Studio NPC (`6×8` = 48 frames → `288×640`, generated in ONE call)
```text
[MASTER STYLE CLAUSE]

Create a clean, evenly spaced 6-column by 8-row pixel art RPG character sprite sheet for ONE single character on a PURE SOLID WHITE (#FFFFFF) or NATIVE TRANSPARENT background (NO grid borders, NO labels, NO overlapping limbs).
Character: [NAME & DISTINCT ROLE/PROP — e.g., Sora, brand artist: warm brown bob hair, dark espresso artist beret, sage-green painter smock apron over cream sleeves, wooden sketchbook tucked at side].
Proportions: compact ~3-head proportions matching the attached golden roster; soft 1x2px dark dot eyes (NO glossy highlights or white sclera dots). Identical height and outfit across all 48 frames.
8 rows (one per compass direction), each row having 6 frames (Col 1 idle, Col 2 blink/subtle idle, Cols 3-6 4-frame walk cycle):
- Row 1: South (front)
- Row 2: South-West (3/4 front-left)
- Row 3: West (left profile)
- Row 4: North-West (3/4 back-left)
- Row 5: North (back)
- Row 6: North-East (3/4 back-right)
- Row 7: East (right profile)
- Row 8: South-East (3/4 front-right)
```

**Post-process + QA commands:**
```sh
python tools/pack_character_sheet.py raw.png game/assets/runtime/characters/npcs/<name>-8dir.png --cols 6 --rows 8 --target-height 62 --foot-y 72
python tools/art_qa.py game/assets/runtime/characters/npcs/<name>-8dir.png --width 288 --height 640 --character --cols 6 --rows 8 --min-char-height 52 --max-char-height 68 --foot-y 72
```

---

## Template C: Layered Office Furniture, Trees & Foreground Occluders

**References to attach:** `docs/art/golden/golden-office-scene.jpg`, `docs/art/reference/cayden-seaside-scene.jpg` (plus legacy furniture PNG when restyling an existing catalog item).

```text
[MASTER STYLE CLAUSE]

Create a clean studio prop sheet containing [1 to 4] distinct 3/4 top-down pixel art objects arranged with generous empty space between them on a PURE TRANSPARENT (or pure #FFFFFF) background. Zero text labels, zero floor tiles underneath, zero UI boxes.
Objects:
1. [ITEM 1 — e.g., Warm carved oak studio desk with brass architect lamp on left, dark matte monitor in center, cream stoneware coffee mug on right, recessed front modesty panel and drawers]
2. [ITEM 2 — e.g., Lush gnarled coastal pine tree with twisted chestnut trunk and layered sage-teal pixel needle clusters, generous sunlit crown overhang for characters to walk underneath]
- Maintain strictly consistent game scale relative to a ~62px tall 3-head character.
- Screen-aligned horizontal front face (3/4 orthographic), warm top-left sunlight, dark walnut/espresso 1px crisp outer outline (#1c1410), clean 2-3 step shading.
- Leave crisp, fully enclosed silhouettes with zero pale semi-transparent fringes.
```

**Post-process + Bounds Sync:**
```sh
python tools/art_postprocess.py crop.png out.png --width W --height H --strip-corners
python tools/sync_furniture_bounds.py
python tools/art_qa.py out.png --width W --height H
```

---

## Template D: Ambient Animated Sprite Strips (4-Frame Seamless Loops)

**References to attach:** `docs/art/golden/golden-office-scene.jpg`, `docs/art/reference/cayden-seaside-scene.jpg`.

```text
[MASTER STYLE CLAUSE]

Create a horizontal 4-frame pixel art animation strip (4 equal square/rectangular cells side by side, seamless loop from frame 4 back to frame 1) on a NATIVE TRANSPARENT background.
Subject: [e.g., Potted terracotta split-leaf monstera gently swaying left-to-right in a warm studio breeze — pot stays completely anchored at exact same foot pixels while upper leaves shift 1-2px smoothly across frames 1..4 / OR soft curling cream coffee steam wisps rising cleanly].
- Anchor the base pixels identically in all 4 frames (0px base jitter).
- Pure 32-color STYLE.md palette, crisp pixel clusters, zero blur or feathering.
```

**QA command:**
```sh
python tools/art_qa.py game/assets/runtime/effects/ambient/<anim>.png --width W --height H --frames 4
```
