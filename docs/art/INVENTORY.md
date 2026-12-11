# Startup Valley — Art Asset Inventory & Priority Ranking

Generated against branch `art/nb3-restyle` (base `origin/main` @ `7b7b635`).
Total live runtime PNGs inventoried: **809** across `game/assets/runtime/`.
Assets are ranked from **Tier 1 (highest on-screen visibility, always visible)** to **Tier 6 (secondary/contextual)**, followed by **Phase 2 New Asset Gaps (35+ planned additions)**.

---

## Tier 1 — 100% Screen Coverage: Architecture, Floor, Walls & Yard Terrain (27 PNGs)

Visible on **every single frame** of Starter Studio, Expanded Office, and Courtyard. Restyling these immediately transforms ~70% of pixels on screen.

| Priority | Asset Path (`game/assets/runtime/`) | Dimensions | Grid / Layout | On-Screen Role | Status |
| --- | --- | --- | --- | --- | --- |
| P0-1 | `office/architecture/floor.png` | `128×128` RGB | 4×4 tiles (32×32) | Default oak studio floorboards | Pending |
| P0-2 | `office/architecture/wall.png` | `128×96` RGB | 4×3 tiles (32×32) | Cream stucco + walnut wainscoting north wall | Pending |
| P0-3 | `office/architecture/trim.png` | `128×64` RGB | 4×2 tiles (32×32) | Perimeter room walls & corners | Pending |
| P0-4 | `office/architecture/window.png` | `160×96` RGBA | 5×3 tiles | North wall sunlit valley studio window | Pending |
| P0-5 | `office/architecture/door.png` | `64×32` RGB | 2×1 tiles | South studio entry threshold | Pending |
| P0-6 | `office/terrain-v1/yard-atlas.png` | `192×192` RGBA | 4×4 grass (32px), 1 paving (32px), 3 hedges (64×64) | Shared village yard grass, stone path, hedges | Pending |
| P0-7 | `office/yard-fence-v1/fence-atlas.png` | `64×64` RGBA | post (16×32), horiz (32×32), vert (16×64) | Courtyard wooden perimeter fence | Pending |
| P0-8 | `office/architecture/{cafe,loft,studio,evening}-{floor,wall,trim,window,door}.png` | Same as default (20 PNGs) | 4 optional Settings room themes | Optional room theme variants | Pending |

---

## Tier 2 — Core Characters & Ground Shadows (23 PNGs)

Always center of player attention in every scene, dialogue, portrait rail, and animation.

| Priority | Asset Path (`game/assets/runtime/`) | Dimensions | Grid / Layout | On-Screen Role | Status |
| --- | --- | --- | --- | --- | --- |
| P1-1 | `characters/founder-locomotion.png` | `288×320` RGBA | 6×4 cells (`48×80`), foot `(24,72)` | Player Founder (S/N/W/E idle, blink, 4-frame walk) | Pending |
| P1-2 | `characters/mira-locomotion.png` | `288×320` RGBA | 6×4 cells (`48×80`) | Mina — Product/Research hire + portrait | Pending |
| P1-3 | `characters/theo-locomotion.png` | `288×320` RGBA | 6×4 cells (`48×80`) | Theo — Growth/Marketing hire + courtyard guest + portrait | Pending |
| P1-4 | `characters/creative-locomotion.png` | `288×320` RGBA | 6×4 cells (`48×80`) | Creative — Design specialist + portrait | Pending |
| P1-5 | `characters/mira-seated.png` | `288×80` RGBA | 6×1 cells (`48×80`) | Mina south seated & typing | Pending |
| P1-6 | `characters/theo-seated.png` | `288×80` RGBA | 6×1 cells (`48×80`) | Theo south seated & typing | Pending |
| P1-7 | `characters/mira-work.png` & `theo-work.png` | `384×320` RGBA | 8×4 cells (`48×80`) | Legacy work/approval/thinking poses | Pending |
| P1-8 | `characters/workstations-v2/{mira,theo}-{north,east,west}.png` | `288×80` RGBA (6 PNGs) | 6×1 cells (`48×80`) | Directional seated/typing poses | Pending |
| P1-9 | `characters/research-v1/{mira,theo}-{north,east,south,west}.png` | `192×80` RGBA (8 PNGs) | 4×1 cells (`48×80`) | Directional research poses | Pending |
| P1-10 | `effects/character-shadows.png` | `96×16` RGBA | 3 frames (`32×16`) | Grounded character contact shadows | Pending |

---

## Tier 3 — Starter Studio, Full Office & Courtyard Core Furniture (130+ PNGs)

High-visibility interactive props present in the opening studio, expanded office, and courtyard.

| Priority | Asset Family (`game/assets/runtime/office/`) | File Count | Dimensions | On-Screen Role | Status |
| --- | --- | --- | --- | --- | --- |
| P2-1 | `workstations-v2/` (desk rear/front, chair rear/front, monitor, keyboard, mouse) | 26 PNGs | `96×160` / `160×160` RGBA | Every employee & founder desk (south visible Day 1) | Pending |
| P2-2 | `cozy-furniture-v1/cafe-table-south.png`, `cafe-chair-south.png`, `phone-booth-south.png` | 3 PNGs | `96×160` / `128×192` RGBA | Starter studio café table/chair, courtyard café, phone booth | Pending |
| P2-3 | `furnishing-library/broadleaf_planter/` | 16 PNGs | `128×192` RGBA | Starter studio corner plant & courtyard twin planters | Pending |
| P2-4 | `coffee-station-v1/` | 44 PNGs | `192×256` RGBA | Full-office espresso bar (Day 2+ / 1 hire) | Pending |
| P2-5 | `archive-v1/` | 24 PNGs | `192×288` RGBA | Studio artifact archive cabinet | Pending |
| P2-6 | `approval-console-v1/` | 16 PNGs | `192×288` RGBA | Activity / Approval console | Pending |
| P2-7 | `collaboration-cluster-v2/` & `collaboration-table-v1/` | 48 PNGs | `256×272` RGBA | Team collaboration meeting table & chairs | Pending |
| P2-8 | `research-bench-v1/` & `prototype-bench-v1/` | 32 PNGs | `192×320` RGBA | Research bench & hardware prototype bench | Pending |
| P2-9 | `furnishing-library/{compact_desk,shared_workbench,lounge_sofa,whiteboard,...}` | 416 PNGs | Various RGBA | Expanded office & renovation catalog items | Pending |

---

## Tier 4 — HUD, Notebook UI Chrome & World Callouts (117 PNGs)

Visible whenever playing, inspecting team rail, or opening Company Journey / Chat / Settings.

| Priority | Asset Group (`game/assets/runtime/ui/`) | File Count | On-Screen Role | Status |
| --- | --- | --- | --- | --- |
| P3-1 | `hud/` (`ledger-hud-frame`, `interaction-prompt`, `movement-plaque`, `notification-memo`, `title-plaque`) | 5 PNGs | Always-visible top HUD bar & world prompts | Pending |
| P3-2 | `notebook/` (`outer-frame`, `wood-fill`, `parchment-panel`, `portrait-frame`, `name-plaque`, `card`, `tab-vermilion`, `tab-wood`, etc.) | 22 PNGs | Right-hand team rail & journal panels | Pending |
| P3-3 | `operations/` (buttons, activity icons, scrollbars, chat bubbles, close icons) | 90 PNGs | Interactive controls & modal chrome | Pending |

---

## Tier 5 — Effects & Ambient Overlays (3 PNGs)

| Priority | Asset Path (`game/assets/runtime/effects/`) | Dimensions | On-Screen Role | Status |
| --- | --- | --- | --- | --- |
| P4-1 | `ambient-office.png` | `128×160` RGBA | Ambient office dust / sparkles / status cues | Pending |
| P4-2 | `world-state-vfx.png` | `96×144` RGBA | Work state VFX (thought bubbles, typing sparks, approval pulse) | Pending |
| P4-3 | `office-unlock.png` | `384×64` RGBA | 6-frame furniture unlock burst | Pending |

---

## Phase 2 — Missing / Gap Assets & New Depth Additions (36 Planned New Assets)

Items currently missing from Startup Valley that make the world feel alive, deep, and cozy like `@Cayden970207`'s scenes:

### A. Foreground Occluders (True Y-Sort Walk-Behind Depth — 8 New Assets)
1. `office/restyle-props/wooden-room-divider.png` — carved warm timber lattice screen/railing (walk behind!)
2. `office/restyle-props/timber-pillar.png` — structural studio wood column with warm base plinth
3. `office/restyle-props/tall-fiddle-fig.png` — lush potted fiddle-leaf fig in terracotta pot
4. `office/restyle-props/potted-monstera.png` — detailed split-leaf monstera in ceramic teal pot
5. `office/restyle-props/potted-bamboo-planter.png` — ceramic blue/cream planter with slender indoor bamboo
6. `office/restyle-props/bookshelf-tall.png` — tall walnut bookshelf packed with startup books, binders, tiny plant
7. `office/restyle-props/cafe-bar-counter.png` — foreground timber coffee counter with pastry dome & mugs
8. `office/restyle-props/courtyard-pine-tree.png` — gnarled lush coastal/valley pine tree (trunk collision + high canopy occlusion!)

### B. Office Floor Rugs & Desk/Studio Clutter Props (12 New Assets)
9. `office/restyle-props/rug-teal-woven.png` — large desaturated teal woven rug with cream fringe (zero collision, anchors desk zone)
10. `office/restyle-props/rug-warm-runner.png` — warm terracotta/oatmeal entrance runner rug
11. `office/restyle-props/rug-round-jute.png` — braided warm round rug for lounge/meeting area
12. `office/restyle-props/desk-lamp-brass.png` — warm glowing brass banker/architect desk lamp
13. `office/restyle-props/coffee-mug-cluster.png` — stoneware mugs & pour-over carafe
14. `office/restyle-props/shipping-boxes.png` — stacked cardboard merch/Whop launch parcel boxes
15. `office/restyle-props/coat-rack.png` — wooden coat stand with denim jacket & tote bag
16. `office/restyle-props/wall-whiteboard-sticky.png` — framed roadmap whiteboard with muted pastel sticky notes
17. `office/restyle-props/wall-whop-poster.png` — cozy framed "SHIP IT" / startup milestone wall art
18. `office/restyle-props/server-mini-rack.png` — compact wood-trimmed indie dev homelab rack with soft teal LEDs
19. `office/restyle-props/beanbag-teal.png` — cozy muted teal beanbag lounge seat
20. `office/restyle-props/office-cat-bed.png` — sleeping ginger office cat curled in a woven basket!

### C. Courtyard & Town Props (8 New Assets)
21. `office/restyle-props/town-wooden-bench.png` — warm slatted wooden park bench (matches Cayden waterfall bench)
22. `office/restyle-props/town-noticeboard.png` — roofed timber neighborhood noticeboard with flyers ("Whop Market Day!")
23. `office/restyle-props/town-stone-lantern.png` — cozy warm courtyard garden post lantern
24. `office/restyle-props/town-flowerbed-warm.png` — lush wildflower & clover bed (marigold, cream daisies, sage leaves)
25. `office/restyle-props/town-stepping-stones.png` — organic stone garden path tiles (`32×32` variants)
26. `office/restyle-props/town-mailbox.png` — classic painted teal neighborhood mailbox with startup letters
27. `office/restyle-props/town-crate-stack.png` — wooden market delivery crates & coffee sacks
28. `office/restyle-props/town-autumn-tree.png` — warm golden-amber ornamental maple tree for courtyard corner depth

### D. New NPCs with Full Idle + 8-Direction Walk Sheets (6 New Characters, Generated in One Call Each)
29. `characters/npcs/kenji-8dir.png` — **Kenji** (Systems Engineer: dark teal hoodie, round glasses, laptop satchel)
30. `characters/npcs/priya-8dir.png` — **Priya** (Ops & Finance Lead: cream blouse, terracotta vest, clipboard)
31. `characters/npcs/marco-8dir.png` — **Marco** (Neighborhood Barista: walnut pants, cream apron, espresso cup)
32. `characters/npcs/sora-8dir.png` — **Sora** (Brand Artist: sage smock, warm beret, sketchbook)
33. `characters/npcs/devon-8dir.png` — **Devon** (Town Courier: denim jacket, cap, parcel satchel)
34. `characters/npcs/elena-8dir.png` — **Elena** (Indie Founder Neighbor: amber cardigan, scarf, notebook)

### E. Ambient Animated Sprites (5 New Multi-Frame Sheets)
35. `effects/ambient/coffee-steam-anim.png` — 4-frame curling soft cream steam rising from espresso machine & mugs (`32×32` × 4)
36. `effects/ambient/monitor-glow-anim.png` — 4-frame subtle screen shimmer/scanline for studio workstations (`32×24` × 4)
37. `effects/ambient/plant-sway-anim.png` — 4-frame gentle leaf breeze sway for studio & courtyard plants (`64×80` × 4)
38. `effects/ambient/lantern-glow-anim.png` — 4-frame warm breathing amber lantern halo for courtyard & desk lamps (`48×48` × 4)
39. `effects/ambient/sun-motes-anim.png` — 4-frame floating sunlit dust motes near studio windows (`96×96` × 4)
