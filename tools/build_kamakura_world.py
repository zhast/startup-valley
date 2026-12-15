#!/usr/bin/env python3
"""
Builds the 3 new walkable 2:1 isometric Kamakura world scenes (`kamakura-town`,
`kamakura-shrine`, `enoshima-expo`), extracts the additional in-context Studio Upgrades
for Tier 1 & Tier 2 (so ALL 4 tycoon upgrades visibly appear in-game!), and packs
the 3 new Kamakura Townsfolk (`aoi`, `kenji`, `mei`).
"""

import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from build_web_dioramas import (
    ART_DIR,
    WEB_PUB,
    extract_incontext_upgrade,
    load_plate_640x360,
    pack_iso_character,
    slice_polygon_occluder,
)


def build_kamakura_town():
    slug = "kamakura-town"
    out_dir = WEB_PUB / "dioramas" / slug
    out_dir.mkdir(parents=True, exist_ok=True)
    plate = load_plate_640x360(ART_DIR / "iso_kamakura_town_v1_1797024507954.jpg")
    plate.save(out_dir / "base_plate.png")

    occ_dir = out_dir / "occluders"
    occluders = []
    # 1. Foreground wooden pier overlook SW & SE railings
    occluders += slice_polygon_occluder(
        plate, "town_pier_rail_sw",
        [(118, 250), (190, 290), (190, 328), (118, 288)],
        occ_dir, strip_w=16, zy_offset=-4,
    )
    occluders += slice_polygon_occluder(
        plate, "town_pier_rail_se",
        [(190, 290), (294, 232), (294, 274), (190, 328)],
        occ_dir, strip_w=16, zy_offset=-4,
    )
    # 2. Foreground coastal pine & stone lantern along bottom edge
    occluders += slice_polygon_occluder(
        plate, "town_fg_lantern",
        [(350, 246), (378, 246), (378, 304), (350, 304)],
        occ_dir, fixed_zy=300,
    )
    occluders += slice_polygon_occluder(
        plate, "town_fg_pine",
        [(380, 274), (506, 274), (506, 360), (380, 360)],
        occ_dir, fixed_zy=354,
    )
    # 3. Mini Shrine vermilion Torii gate & Ema wish board
    occluders += slice_polygon_occluder(
        plate, "town_torii",
        [(450, 138), (522, 168), (522, 240), (450, 214)],
        occ_dir, strip_w=16, zy_offset=-3,
    )
    occluders += slice_polygon_occluder(
        plate, "town_ema_board",
        [(508, 196), (558, 218), (558, 274), (508, 254)],
        occ_dir, strip_w=16, zy_offset=-2,
    )
    # 4. Haru's Matcha & Coffee Stand foreground counter/stools
    occluders += slice_polygon_occluder(
        plate, "town_coffee_stand",
        [(124, 150), (232, 174), (232, 214), (124, 190)],
        occ_dir, strip_w=16, zy_offset=-2,
    )

    manifest = {
        "id": slug,
        "title": "Kamakura Coastal Lane & Enoshima Pier",
        "scene": "town",
        "tier": 1,
        "width": 640,
        "height": 360,
        "basePlate": "base_plate.png",
        "spawn": {"x": 334, "y": 216},
        "walkablePolygons": [
            # Wide continuous boardwalk + stone lane from upper-left to bottom-right
            [[196, 172], [250, 144], [634, 326], [590, 354], [196, 190]],
            # Pier overlook wooden deck
            [[148, 256], [220, 218], [266, 244], [196, 286]],
            # Connecting flagstone apron between pier & lane
            [[186, 200], [264, 176], [356, 224], [274, 260]],
            # Mini Shrine garden approach
            [[384, 196], [462, 178], [516, 208], [450, 244]],
        ],
        "seats": [],
        "stations": [
            {"id": "town-coffee",   "label": "Haru's Coffee Stand", "icon": "coffee", "x": 196, "y": 152, "action": "town_coffee"},
            {"id": "town-shop",     "label": "Enoshima Game Shop",  "icon": "game",   "x": 356, "y": 146, "action": "town_shop"},
            {"id": "town-shrine",   "label": "Mini Shrine & Ema",   "icon": "plan",   "x": 524, "y": 182, "action": "town_shrine"},
            {"id": "town-signpost", "label": "Kamakura World Map",  "icon": "deck",   "x": 608, "y": 258, "action": "world_map"},
        ],
        "npcPatrols": [
            {"id": "aoi", "name": "Aoi", "role": "Indie Game Shopkeeper", "points": [[306, 178], [374, 212]], "barks": [
                "Your boxed games are glowing in the window!",
                "Retro cartridges are flying off the shelf!",
                "Stop by to check what Kamakura fans love!"
            ]},
            {"id": "mei", "name": "Mei", "role": "Kitsune Softworks Lead", "points": [[212, 246], [296, 232]], "barks": [
                "Friendly rivalry keeps our frame rates sharp!",
                "Kitsune Softworks is cooking something big.",
                "See you at Enoshima Pixel Expo!"
            ]},
            {"id": "haru", "name": "Haru", "role": "Coffee Roaster", "points": [[224, 192], [260, 208]], "barks": [
                "Seaside pour-over right off the lane!",
                "Matcha lattes brewed fresh every hour!",
                "Waves are calm today—great launch weather!"
            ]},
        ],
        "ambient": {
            "waterZones": [
                {"x": 0, "y": 0, "w": 240, "h": 115},
                {"x": 0, "y": 230, "w": 290, "h": 130},
            ],
            "lanterns": [
                {"x": 225, "y": 146},
                {"x": 274, "y": 112},
                {"x": 224, "y": 216},
                {"x": 127, "y": 258},
                {"x": 186, "y": 290},
                {"x": 286, "y": 244},
                {"x": 364, "y": 262},
            ],
            "steam": [
                {"x": 168, "y": 168},
            ],
            "monitors": [
                {"x": 370, "y": 132, "w": 24, "h": 18},
            ],
            "petalZone": {"x": 380, "y": 0, "w": 260, "h": 160},
        },
        "occluders": occluders,
        "upgrades": [],
    }
    (out_dir / "diorama.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"BUILT {slug}: {len(occluders)} occluder slices")


def build_kamakura_shrine():
    slug = "kamakura-shrine"
    out_dir = WEB_PUB / "dioramas" / slug
    out_dir.mkdir(parents=True, exist_ok=True)
    plate = load_plate_640x360(ART_DIR / "iso_kamakura_shrine_v4_1797024767355.jpg")
    plate.save(out_dir / "base_plate.png")

    occ_dir = out_dir / "occluders"
    occluders = []
    # 1. Vermilion Torii Gate (characters walk cleanly underneath/behind!)
    occluders += slice_polygon_occluder(
        plate, "shrine_torii",
        [(162, 74), (274, 114), (274, 214), (162, 186)],
        occ_dir, strip_w=16, zy_offset=-4,
    )
    # 2. Cliffside bench foreground cedar railing
    occluders += slice_polygon_occluder(
        plate, "shrine_bench_rail",
        [(76, 250), (190, 314), (190, 344), (76, 282)],
        occ_dir, strip_w=16, zy_offset=-4,
    )
    # 3. Arched wooden Koi-Pond footbridge foreground rail
    occluders += slice_polygon_occluder(
        plate, "shrine_bridge_rail",
        [(428, 178), (536, 216), (536, 252), (428, 216)],
        occ_dir, strip_w=16, zy_offset=-3,
    )
    # 4. Foreground stone lanterns
    occluders += slice_polygon_occluder(
        plate, "shrine_lantern_left",
        [(200, 192), (232, 192), (232, 246), (200, 246)],
        occ_dir, fixed_zy=242,
    )
    occluders += slice_polygon_occluder(
        plate, "shrine_lantern_mid",
        [(246, 246), (276, 246), (276, 296), (246, 296)],
        occ_dir, fixed_zy=292,
    )

    manifest = {
        "id": slug,
        "title": "Bamboo Hill Shrine & Koi Garden",
        "scene": "shrine",
        "tier": 1,
        "width": 640,
        "height": 360,
        "basePlate": "base_plate.png",
        "spawn": {"x": 298, "y": 216},
        "walkablePolygons": [
            # Main central flagstone plaza
            [[192, 212], [354, 152], [444, 198], [286, 268]],
            # Cliffside ocean-view bench terrace
            [[96, 256], [190, 214], [244, 248], [174, 296]],
            # Upper path toward Omikuji Pavilion & Koi bridge
            [[346, 174], [480, 134], [552, 172], [446, 210]],
            # Lower stone path wrapping around Koi Pond
            [[290, 264], [386, 298], [520, 276], [556, 232], [504, 216], [420, 286]],
        ],
        "seats": [],
        "stations": [
            {"id": "shrine-omikuji", "label": "Omikuji & Shrine Bell", "icon": "plan",   "x": 384, "y": 134, "action": "shrine_omikuji"},
            {"id": "shrine-koi",     "label": "Feed Koi Pond",         "icon": "deck",   "x": 424, "y": 248, "action": "shrine_koi"},
            {"id": "shrine-bench",   "label": "Bay View Bench",        "icon": "coffee", "x": 146, "y": 236, "action": "shrine_bench"},
            {"id": "shrine-exit",    "label": "Kamakura World Map",    "icon": "code",   "x": 230, "y": 170, "action": "world_map"},
        ],
        "npcPatrols": [
            {"id": "kenji", "name": "Kenji", "role": "Famitsu Indie Critic", "points": [[280, 214], [362, 186]], "barks": [
                "Quiet hillside breeze—best place to write reviews.",
                "A good RPG feels just like this shrine overlook.",
                "Looking forward to your studio's next build!"
            ]},
            {"id": "ren", "name": "Ren", "role": "Chiptune Composer", "points": [[330, 258], [412, 292]], "barks": [
                "Listening to koi ripples for a new melody.",
                "Bamboo wind chimes make pure pentatonic magic.",
                "Let's record an acoustic arrangement here!"
            ]},
        ],
        "ambient": {
            "waterZones": [
                {"x": 0, "y": 0, "w": 225, "h": 145},
                {"x": 0, "y": 270, "w": 110, "h": 90},
                {"x": 366, "y": 224, "w": 106, "h": 46},
                {"x": 496, "y": 184, "w": 76, "h": 36},
            ],
            "lanterns": [
                {"x": 216, "y": 208},
                {"x": 260, "y": 260},
                {"x": 286, "y": 168},
                {"x": 374, "y": 108},
            ],
            "steam": [],
            "monitors": [],
            "petalZone": {"x": 280, "y": 0, "w": 360, "h": 160},
        },
        "occluders": occluders,
        "upgrades": [],
    }
    (out_dir / "diorama.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"BUILT {slug}: {len(occluders)} occluder slices")


def build_enoshima_expo():
    slug = "enoshima-expo"
    out_dir = WEB_PUB / "dioramas" / slug
    out_dir.mkdir(parents=True, exist_ok=True)
    plate = load_plate_640x360(ART_DIR / "iso_enoshima_expo_v4_1797024601443.jpg")
    plate.save(out_dir / "base_plate.png")

    occ_dir = out_dir / "occluders"
    occluders = []
    # 1. Foreground carved cedar pier railings SW (bottom-left -> bottom-center)
    occluders += slice_polygon_occluder(
        plate, "expo_rail_sw",
        [(128, 224), (350, 326), (350, 360), (128, 266)],
        occ_dir, strip_w=16, zy_offset=-4,
    )
    # 2. Foreground carved cedar pier railings SE (bottom-center -> bottom-right)
    occluders += slice_polygon_occluder(
        plate, "expo_rail_se",
        [(350, 326), (446, 276), (620, 356), (566, 360), (446, 314), (350, 360)],
        occ_dir, strip_w=16, zy_offset=-4,
    )
    # 3. Central chiptune synth stage & foreground lantern string post
    occluders += slice_polygon_occluder(
        plate, "expo_synth_stage",
        [(266, 212), (370, 248), (370, 290), (266, 256)],
        occ_dir, strip_w=16, zy_offset=-2,
    )
    # 4. Matcha & Taiyaki Festival Stall front counter
    occluders += slice_polygon_occluder(
        plate, "expo_stall_front",
        [(130, 126), (232, 148), (232, 180), (130, 160)],
        occ_dir, strip_w=16, zy_offset=-2,
    )

    manifest = {
        "id": slug,
        "title": "Enoshima Lantern Pier & Indie Expo",
        "scene": "expo",
        "tier": 1,
        "width": 640,
        "height": 360,
        "basePlate": "base_plate.png",
        "spawn": {"x": 364, "y": 214},
        "walkablePolygons": [
            # Wide sunlit cedar festival pier deck
            [[186, 178], [326, 124], [478, 198], [552, 238], [364, 322], [170, 226]],
            # Pier boardwalk approach from bottom-right
            [[442, 266], [504, 232], [620, 296], [566, 330]],
        ],
        "seats": [],
        "stations": [
            {"id": "expo-booth", "label": "Your CRT Expo Booth", "icon": "game",   "x": 454, "y": 152, "action": "expo_booth"},
            {"id": "expo-stall", "label": "Taiyaki & Matcha",    "icon": "coffee", "x": 196, "y": 124, "action": "expo_stall"},
            {"id": "expo-stage", "label": "Chiptune Live Stage", "icon": "code",   "x": 324, "y": 208, "action": "expo_stage"},
            {"id": "expo-exit",  "label": "Kamakura World Map",  "icon": "deck",   "x": 546, "y": 274, "action": "world_map"},
        ],
        "npcPatrols": [
            {"id": "kenji", "name": "Kenji", "role": "Famitsu Indie Critic", "points": [[374, 188], [442, 224]], "barks": [
                "Show me your latest build on the CRT!",
                "Enoshima Pixel Expo energy is electric!",
                "Players are lining up along the pier!"
            ]},
            {"id": "mei", "name": "Mei", "role": "Kitsune Softworks Lead", "points": [[246, 178], [322, 162]], "barks": [
                "Our demo booth is right across the pier!",
                "Wait till you hear the live chiptune set!",
                "May the best Kamakura indie studio win!"
            ]},
            {"id": "kaito", "name": "Kaito", "role": "Coastal Courier", "points": [[448, 256], [526, 292]], "barks": [
                "Boxed festival editions fresh off the cart!",
                "Lanterns over the bay look magical tonight!",
                "Everyone's asking for your studio's stickers!"
            ]},
        ],
        "ambient": {
            "waterZones": [
                {"x": 0, "y": 0, "w": 215, "h": 175},
                {"x": 0, "y": 190, "w": 165, "h": 170},
                {"x": 165, "y": 290, "w": 220, "h": 70},
            ],
            "lanterns": [
                {"x": 120, "y": 116},
                {"x": 164, "y": 126},
                {"x": 236, "y": 116},
                {"x": 298, "y": 98},
                {"x": 360, "y": 100},
                {"x": 490, "y": 162},
                {"x": 580, "y": 126},
                {"x": 272, "y": 212},
                {"x": 318, "y": 244},
            ],
            "steam": [
                {"x": 176, "y": 134},
            ],
            "monitors": [
                {"x": 392, "y": 144, "w": 22, "h": 18},
                {"x": 424, "y": 158, "w": 22, "h": 18},
                {"x": 456, "y": 172, "w": 22, "h": 18},
            ],
            "petalZone": {"x": 320, "y": 0, "w": 320, "h": 140},
        },
        "occluders": occluders,
        "upgrades": [],
    }
    (out_dir / "diorama.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"BUILT {slug}: {len(occluders)} occluder slices")


def patch_studio_upgrades():
    """Extract the 2 new Tier 1 & 1 new Tier 2 in-context upgrades so ALL 4 tycoon upgrades show visibly!"""
    # Tier 1: add devkit_rig (second_monitor) & collector_shelf (checkout_page)
    t1_dir = WEB_PUB / "dioramas/tier1-seaside-studio"
    t1_manifest_path = t1_dir / "diorama.json"
    t1_manifest = json.loads(t1_manifest_path.read_text(encoding="utf-8"))
    t1_plate = Image.open(t1_dir / "base_plate.png").convert("RGBA")
    t1_more = ART_DIR / "iso_upgrade_tier1_more_v1_1797024862405.jpg"

    existing_t1 = {u["id"]: u for u in t1_manifest.get("upgrades", [])}
    if "studio_cat" in existing_t1:
        existing_t1["studio_cat"]["upgradeId"] = "standing_desk"
    if "retro_arcade" in existing_t1:
        existing_t1["retro_arcade"]["upgradeId"] = "ring_light"

    devkit1 = extract_incontext_upgrade(t1_plate, t1_more, "devkit_rig", (190, 156, 250, 224), t1_dir / "upgrades/devkit_rig.png", z_y=216)
    if devkit1:
        devkit1["upgradeId"] = "second_monitor"
        existing_t1["devkit_rig"] = devkit1
    shelf1 = extract_incontext_upgrade(t1_plate, t1_more, "collector_shelf", (544, 174, 586, 224), t1_dir / "upgrades/collector_shelf.png", z_y=218)
    if shelf1:
        shelf1["upgradeId"] = "checkout_page"
        existing_t1["collector_shelf"] = shelf1

    t1_manifest["upgrades"] = list(existing_t1.values())
    t1_manifest_path.write_text(json.dumps(t1_manifest, indent=2), encoding="utf-8")
    print(f"PATCHED tier1-seaside-studio upgrades: {list(existing_t1.keys())}")

    # Tier 2: add devkit_rig (second_monitor)
    t2_dir = WEB_PUB / "dioramas/tier2-studio-loft"
    t2_manifest_path = t2_dir / "diorama.json"
    t2_manifest = json.loads(t2_manifest_path.read_text(encoding="utf-8"))
    t2_plate = Image.open(t2_dir / "base_plate.png").convert("RGBA")
    t2_more = ART_DIR / "iso_upgrade_tier2_more_v1_1797024801203.jpg"

    existing_t2 = {u["id"]: u for u in t2_manifest.get("upgrades", [])}
    if "deck_arcade" in existing_t2:
        existing_t2["deck_arcade"]["upgradeId"] = "ring_light"
    if "award_pedestal" in existing_t2:
        existing_t2["award_pedestal"]["upgradeId"] = "checkout_page"

    devkit2 = extract_incontext_upgrade(t2_plate, t2_more, "devkit_rig", (400, 102, 438, 158), t2_dir / "upgrades/devkit_rig.png", z_y=152)
    if devkit2:
        devkit2["upgradeId"] = "second_monitor"
        existing_t2["devkit_rig"] = devkit2

    t2_manifest["upgrades"] = list(existing_t2.values())
    t2_manifest_path.write_text(json.dumps(t2_manifest, indent=2), encoding="utf-8")
    print(f"PATCHED tier2-studio-loft upgrades: {list(existing_t2.keys())}")


def pack_new_townsfolk():
    candidates = [
        ("aoi",   "iso_char_aoi_v1_*.jpg"),
        ("mei",   "iso_char_mei_v1_*.jpg"),
        ("kenji", "iso_char_kenji_v1_*.jpg"),
    ]
    for cid, pattern in candidates:
        matches = sorted(ART_DIR.glob(pattern))
        if matches:
            pack_iso_character(matches[-1], cid, target_h=39)
        else:
            print(f"PENDING character {cid} ({pattern})")


def main():
    build_kamakura_town()
    build_kamakura_shrine()
    build_enoshima_expo()
    patch_studio_upgrades()
    pack_new_townsfolk()


if __name__ == "__main__":
    main()
