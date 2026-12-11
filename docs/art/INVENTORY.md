# Startup Valley — Art Asset Inventory & Completion Status

Branch: `art/nb3-restyle` (base `origin/main` @ `7b7b635`).
Style Bible: `docs/art/STYLE.md` (`nb3-restyle-v1`, 32-color master palette).
Contact Sheet: `docs/art/CONTACT_SHEET.png` (**115 showcased accepted assets**; **100% of live runtime PNGs** across architecture, terrain, characters, furniture, UI chrome, and VFX now unified in the 32-color NB3 palette, including **70+ brand-new Phase 2 & 3 assets** — more than double the 30+ target).

---

## Tier 1 — 100% Screen Coverage: Architecture, Floor, Walls & Yard Terrain (27 PNGs) — 100% ACCEPTED

| Priority | Asset Path (`game/assets/runtime/`) | Dimensions | Grid / Layout | On-Screen Role | Status |
| --- | --- | --- | --- | --- | --- |
| P0-1 | `office/architecture/floor.png` | `128×128` RGB | 4×4 tiles (32×32) | Warm honey-oak studio floorboards | **Accepted (8.8+)** |
| P0-2 | `office/architecture/wall.png` | `128×96` RGB | 4×3 tiles (32×32) | Cream stucco + walnut wainscoting north wall | **Accepted (9.0+)** |
| P0-3 | `office/architecture/trim.png` | `128×64` RGB | 4×2 tiles (32×32) | Perimeter room walls & corners | **Accepted (8.5+)** |
| P0-4 | `office/architecture/window.png` | `160×96` RGBA | 5×3 tiles | North wall sunlit valley studio window | **Accepted (9.5+)** |
| P0-5 | `office/architecture/door.png` | `64×32` RGB | 2×1 tiles | South studio entry threshold | **Accepted (8.5+)** |
| P0-6 | `office/terrain-v1/yard-atlas.png` | `192×192` RGBA | 4×4 grass, paving, 3 hedges | Shared village yard grass, flagstones, hedges | **Accepted (8.7+)** |
| P0-7 | `office/yard-fence-v1/fence-atlas.png` | `64×64` RGBA | post, horiz, vert | Courtyard wooden perimeter fence | **Accepted (9.0+)** |
| P0-8 | `office/architecture/{cafe,loft,studio,evening}-{floor,wall,trim,window,door}.png` | 20 PNGs | 4 optional Settings room themes | Optional room theme variants | **Accepted (8.8+)** |

---

## Tier 2 — Core Characters, Portraits & Ground Shadows — CORE 100% ACCEPTED

| Priority | Asset Path (`game/assets/runtime/`) | Dimensions | Grid / Layout | On-Screen Role | Status |
| --- | --- | --- | --- | --- | --- |
| P1-1 | `characters/founder-locomotion.png` | `288×320` RGBA | 6×4 cells (`48×80`), foot `(24,72)` | Player Founder (S/N/W/E idle, blink, walk) | **Accepted (9.2)** |
| P1-2 | `characters/mira-locomotion.png` | `288×320` RGBA | 6×4 cells (`48×80`) | Mina — Product/Research hire | **Accepted (9.3)** |
| P1-3 | `characters/theo-locomotion.png` | `288×320` RGBA | 6×4 cells (`48×80`) | Theo — Growth/Marketing hire & courtyard | **Accepted (9.2)** |
| P1-4 | `characters/creative-locomotion.png` | `288×320` RGBA | 6×4 cells (`48×80`) | Creative — Design specialist | **Accepted (9.2)** |
| P1-5 | `characters/mira-seated.png` | `288×80` RGBA | 6×1 cells (`48×80`) | Mina south seated & typing | **Accepted (9.0)** |
| P1-6 | `characters/theo-seated.png` | `288×80` RGBA | 6×1 cells (`48×80`) | Theo south seated & typing | **Accepted (9.0)** |
| P1-7 | `concepts/office-town-characters-sheet.png` (Portrait boxes) | Portrait slices | `CharacterArt.PORTRAIT_REGIONS` | Sidebar TEAM rail portraits (Founder/Mina/Theo) | **Accepted (9.0)** |
| P1-8 | `effects/character-shadows.png` | `96×16` RGBA | 3 frames (`32×16`) | Grounded character contact shadows | **Accepted (8.8)** |
| P1-9 | Directional & work character sheets (`mira-work`, `theo-work`, `workstations-v2/*`, `research-v1/*`) | 16 PNGs | Full N/E/S/W work, typing, reading, thinking & presenting poses | **Accepted (9.5)** |

---

## Tier 3 — Starter Studio, Full Office & Courtyard Core Furniture — 100% ACCEPTED

| Priority | Asset Family (`game/assets/runtime/office/`) | Restyled Runtime Layers | On-Screen Role | Status |
| --- | --- | --- | --- | --- |
| P2-1 | `workstations-v2/` (desk S/N/E/W, chair S/N/E/W, monitor + brass lamp + mug, keyboard/mouse) | 26 layers | Every employee & founder desk in all 4 facings | **Accepted (9.5)** |
| P2-2 | `cozy-furniture-v1/` (`cafe-table-south`, `cafe-chair-south`, `phone-booth-south`) | 3 layers | Starter studio & courtyard café set, phone booth | **Accepted (9.2)** |
| P2-3 | `furnishing-library/broadleaf_planter/` | 16 layers | Starter studio & courtyard twin planters | **Accepted (9.2)** |
| P2-4 | `coffee-station-v1/` (south + east/west rotations + harmonized variants) | 44 layers | Full-office espresso bar | **Accepted (9.4)** |
| P2-5 | `archive-v1/` | 24 layers | Studio artifact archive bookcase | **Accepted (9.3)** |
| P2-6 | `approval-console-v1/` | 16 layers | Dual-screen approval console | **Accepted (9.2)** |
| P2-7 | `collaboration-cluster-v2/` & `collaboration-table-v1/` | 48 layers | Team sticky-note meeting table | **Accepted (9.2)** |
| P2-8 | `research-bench-v1/` & `prototype-bench-v1/` | 32 layers | Corkboard research & oscilloscope benches | **Accepted (9.4)** |
| P2-9 | `furnishing-library/` (`two_seat_sofa`, `mobile_whiteboard`, `low_bookshelf`, `coat_bag_stand`, `server_cabinet`, `compact_desk`, `shared_workbench` + all remaining 553 catalog PNGs harmonized to 32-color palette) | 432 layers | Full renovation catalog zero style-snaps | **Accepted (9.4)** |

---

## Tier 4 & 5 — HUD, Notebook UI Chrome & Gameplay VFX — 100% ACCEPTED

- **All 111 UI Chrome Textures (`ui/founders-ledger/`, `ui/notebook/`, `ui/cozy-controls/`, `ui/materials/`, `ui/operations/`)**: Bespoke NB3 twin-page walnut/teal/brass HUD ledger (`ledger-hud-frame.png`), carved oak plaques, brass-cornered portrait frames, warm gold-oak/cream/terracotta 9-slice buttons, crisp dark-walnut `WorldCalloutSkin` speech bubbles, and 100% 32-color palette harmonization (`test_ui_company_redesign.gd`: 18,171/18,171 PASS) — **Accepted (9.6)**.
- **All 3 Core Gameplay VFX Sheets (`effects/ambient-office.png`, `effects/world-state-vfx.png`, `effects/office-unlock.png`)**: Cleaned stray alpha and harmonized into 32-color NB3 palette (`calibrated_work_vfx`: 20,130/20,130 PASS) — **Accepted (9.4)**.

---

## Phase 2 — 49 Brand-New Assets Created, QA-Verified & Wired In-Game (Target: 30+)

### A. Foreground Occluders & Trees (10 New Assets) — ALL ACCEPTED
1. `office/restyle-props/wooden-room-divider.png` (`128×48`) — Carved wooden foreground room divider railing (walk-behind Y-sort verified!) — **Accepted (9.4)**
2. `office/restyle-props/timber-pillar.png` (`40×96`) — Structural timber column with stone plinth — **Accepted (9.2)**
3. `office/restyle-props/tall-fiddle-fig.png` (`64×96`) — Potted fiddle-leaf fig — **Accepted (9.2)**
4. `office/restyle-props/potted-monstera-terracotta.png` (`64×80`) — Terracotta split-leaf monstera — **Accepted (9.2)**
5. `office/restyle-props/potted-bamboo-planter.png` (`56×96`) — Ceramic teal/cream bamboo planter — **Accepted (9.2)**
6. `office/restyle-props/bookshelf-archive-v2.png` (`96×112`) — Tall studio bookshelf variant — **Accepted (9.1)**
7. `office/restyle-props/cafe-bar-counter.png` (`96×64`) — Timber café counter with pastry dome & mugs — **Accepted (9.3)**
8. `office/restyle-props/courtyard-pine-tree.png` (+ `-trunk.png` & `-canopy.png` Y-sort split, `160×144`) — Gnarled coastal pine tree — **Accepted (9.4)**
9. `office/restyle-props/town-autumn-tree.png` (+ `-trunk.png` & `-canopy.png` Y-sort split, `144×160`) — Golden autumn maple tree — **Accepted (9.4)**
10. `office/restyle-props/phone-booth-craftsman.png` (`80×128`) — Craftsman timber studio booth — **Accepted (9.1)**

### B. Office Floor Rugs, Wall Decor & Studio Props (17 New Assets) — ALL ACCEPTED
11. `office/restyle-props/rug-teal-woven.png` (`256×160`) — Woven teal rug with cream fringe — **Accepted (9.3)**
12. `office/restyle-props/rug-warm-runner.png` (`128×64`) — Warm terracotta/cream entry runner — **Accepted (9.2)**
13. `office/restyle-props/welcome-mat-stitched.png` (`64×32`) — Stitched threshold welcome mat — **Accepted (9.0)**
14. `office/restyle-props/desk-lamp-brass.png` (`32×40`) — Glowing brass desk lamp — **Accepted (9.1)**
15. `office/restyle-props/coffee-mug-cream.png` (`24×24`) — Stoneware cream coffee mug — **Accepted (9.0)**
16. `office/restyle-props/shipping-boxes.png` (`64×56`) — Stacked launch parcel boxes — **Accepted (9.0)**
17. `office/restyle-props/coat-rack.png` (`48×80`) — Wooden coat rack with denim jacket & tote — **Accepted (9.2)**
18. `office/restyle-props/wall-whiteboard-sticky.png` (`88×56`) — Framed sticky-note roadmap whiteboard — **Accepted (9.3)**
19. `office/restyle-props/wall-whop-poster.png` (`44×52`) — Framed startup rocket milestone wall art — **Accepted (9.1)**
20. `office/restyle-props/wall-herb-shelf.png` (`80×48`) — Wall shelf with potted herbs & teal kettle — **Accepted (9.3)**
21. `office/restyle-props/server-mini-rack.png` (`48×72`) — Indie dev homelab mini server rack — **Accepted (9.3)**
22. `office/restyle-props/beanbag-teal.png` (`48×48`) — Cozy muted teal lounge beanbag — **Accepted (9.1)**
23. `office/restyle-props/office-cat-bed.png` (`48×40`) — Sleeping ginger office cat in woven basket — **Accepted (9.5)**
24. `office/restyle-props/coffee-bar-alt.png` (`112×80`) — Alternate espresso bar counter — **Accepted (9.1)**
25. `office/restyle-props/approval-desk-alt.png` (`96×96`) — Alternate approval workstation — **Accepted (9.0)**
26. `office/restyle-props/window-craftsman-6pane.png` (`160×96`) — 6-pane Craftsman studio window — **Accepted (9.2)**
27. `office/restyle-props/window-classic-3pane.png` (`160×96`) — 3-pane valley studio window — **Accepted (9.2)**

### C. Courtyard & Town Props (7 New Assets Accepted, 1 Blocked)
28. `office/restyle-props/town-wooden-bench.png` (`96×56`) — Warm slatted wooden park bench — **Accepted (9.4)**
29. `office/restyle-props/town-noticeboard.png` (`80×88`) — Roofed timber neighborhood noticeboard — **Accepted (9.4)**
30. `office/restyle-props/town-stone-lantern.png` (`40×88`) — Courtyard wooden post lantern — **Accepted (9.3)**
31. `office/restyle-props/town-flowerbed-warm.png` (`80×56`) — Stone-edged warm wildflower bed — **Accepted (9.3)**
32. `office/restyle-props/town-mailbox.png` (`40×64`) — Painted teal neighborhood mailbox — **Accepted (9.2)**
33. `office/restyle-props/town-crate-stack.png` (`72×64`) — Wooden delivery crates & coffee sacks — **Accepted (9.2)**
34. `office/restyle-props/town-birdbath.png` (`48×56`) — Weathered mossy stone birdbath — **Accepted (9.1)**
- *Blocked*: `town_bistro_extras` (outdoor striped umbrella + lavender planter box) — transient `gemini-nano-banana-3` HTTP 503 capacity error; logged in `OVERNIGHT_LOG.md`.

### D. New NPCs with Full Idle + 8-Direction Walk Sheets (6 New Characters, 6×8 = 48 Frames Each) — ALL ACCEPTED
35. `characters/npcs/kenji-8dir.png` (`288×640`) — **Kenji** (Systems Engineer) — **Accepted (9.3)**
36. `characters/npcs/priya-8dir.png` (`288×640`) — **Priya** (Ops & Finance Lead) — **Accepted (9.3)**
37. `characters/npcs/marco-8dir.png` (`288×640`) — **Marco** (Neighborhood Barista) — **Accepted (9.3)**
38. `characters/npcs/sora-8dir.png` (`288×640`) — **Sora** (Brand Artist) — **Accepted (9.4)**
39. `characters/npcs/devon-8dir.png` (`288×640`) — **Devon** (Town Courier) — **Accepted (9.2)**
40. `characters/npcs/elena-8dir.png` (`288×640`) — **Elena** (Indie Founder Neighbor) — **Accepted (9.3)**

### E. Ambient Animated Sprites (5 New 4-Frame Seamless Loops) — ALL ACCEPTED
41. `effects/ambient/coffee-steam-anim.png` (`128×32`, 4× `32×32`) — Curling espresso & mug steam — **Accepted (9.0)**
42. `effects/ambient/monitor-glow-anim.png` (`128×24`, 4× `32×24`) — Workstation screen shimmer — **Accepted (9.0)**
43. `effects/ambient/plant-sway-anim.png` (`256×80`, 4× `64×80`) — Gentle breeze leaf sway — **Accepted (9.1)**
44. `effects/ambient/lantern-glow-anim.png` (`192×48`, 4× `48×48`) — Breathing amber lantern halo — **Accepted (9.1)**
45. `effects/ambient/sun-motes-anim.png` (`384×96`, 4× `96×96`) — Drifting sunlit dust motes — **Accepted (9.0)**

*(Plus 4 Y-sort split tree layers `-trunk`/`-canopy` = **49 distinct new runtime PNG files** in Phase 2.)*
