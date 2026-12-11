#!/usr/bin/env python3
"""
Builds the locked 640x360 layered isometric diorama packages (`web/public/dioramas/`)
and rich-palette 8-direction/4-diagonal isometric character sheets (`web/public/sprites/`)
for the PixiJS 8 web frontend.

Key visual guarantees:
  - NO destructive 32-color palette quantization (preserves NB3's rich natural shading & AO)
  - Exact 2x downsample (1344x756 -> 672x378 -> center crop 640x360) for zero mixels
  - Diagonal foreground occluders sliced into 16px strips with exact per-strip `zY` baselines
    so isometric walk-behind occlusion is mathematically seamless along 26.5° walls & railings
  - In-context upgrade overlays diff-extracted cleanly with baked floor shadows
"""

import json
import sys
from pathlib import Path
from collections import deque
import numpy as np
from PIL import Image, ImageDraw

ART_DIR = Path("/Users/zhast/.gemini/antigravity/brain/6f95e166-4be1-4e24-b7f7-ed448d72ae3b")
REPO = Path("/Volumes/MacMiniSSD/Projects/GitHub/startup-valley")
WEB_PUB = REPO / "web/public"


def load_plate_640x360(src_path: Path) -> Image.Image:
    im = Image.open(src_path).convert("RGBA")
    half = im.resize((672, 378), Image.Resampling.BOX)
    return half.crop((16, 9, 16 + 640, 9 + 360))


def slice_polygon_occluder(
    plate: Image.Image,
    name: str,
    poly: list[tuple[int, int]],
    out_dir: Path,
    strip_w: int = 16,
    fixed_zy: int | None = None,
    zy_offset: int = 0,
) -> list[dict]:
    """Cut a polygon region from base_plate.png into crisp vertical slices with exact bottom zY."""
    mask_im = Image.new("L", plate.size, 0)
    ImageDraw.Draw(mask_im).polygon(poly, fill=255)
    mask = np.array(mask_im) > 128
    arr = np.array(plate)

    ys, xs = np.where(mask)
    if len(xs) == 0:
        return []
    x_min, x_max = int(xs.min()), int(xs.max()) + 1
    out_dir.mkdir(parents=True, exist_ok=True)
    entries = []

    if fixed_zy is not None:
        strip_w = x_max - x_min

    idx = 0
    for sx0 in range(x_min, x_max, strip_w):
        sx1 = min(sx0 + strip_w, x_max)
        sub_mask = mask[:, sx0:sx1]
        sys_y, sys_x = np.where(sub_mask)
        if len(sys_y) == 0:
            continue
        y0, y1 = int(sys_y.min()), int(sys_y.max()) + 1
        x0 = sx0 + int(sys_x.min())
        x1 = sx0 + int(sys_x.max()) + 1
        crop = arr[y0:y1, x0:x1].copy()
        crop[~mask[y0:y1, x0:x1]] = 0
        fname = f"{name}.png" if fixed_zy is not None else f"{name}_{idx:02d}.png"
        Image.fromarray(crop, "RGBA").save(out_dir / fname)
        zy = fixed_zy if fixed_zy is not None else (y1 + zy_offset)
        entries.append({
            "id": f"{name}_{idx:02d}" if fixed_zy is None else name,
            "file": f"occluders/{fname}",
            "x": x0,
            "y": y0,
            "w": x1 - x0,
            "h": y1 - y0,
            "zY": int(zy),
        })
        idx += 1
    return entries


def extract_incontext_upgrade(
    base_plate: Image.Image,
    edited_src: Path,
    name: str,
    roi: tuple[int, int, int, int],
    out_path: Path,
    z_y: int,
    diff_thresh: float = 20.0,
) -> dict | None:
    if not edited_src.exists():
        return None
    edited = load_plate_640x360(edited_src)
    b = np.array(base_plate, dtype=np.float32)
    e = np.array(edited, dtype=np.float32)
    x0, y0, x1, y1 = roi
    diff = np.max(np.abs(e[y0:y1, x0:x1, :3] - b[y0:y1, x0:x1, :3]), axis=-1)
    changed = diff > diff_thresh
    # Dilate 1px + fill interior holes so cat/trophy matches floor color cleanly with zero pinholes!
    from scipy.ndimage import binary_dilation, binary_fill_holes, label
    changed = binary_fill_holes(binary_dilation(changed, iterations=1))
    # Keep only significant connected components (> 20 px)
    labeled, num = label(changed)
    if num > 0:
        counts = np.bincount(labeled.ravel())
        keep = np.zeros_like(changed)
        for cid in range(1, num + 1):
            if counts[cid] >= 20:
                keep |= (labeled == cid)
        changed = keep
    ys, xs = np.where(changed)
    if len(xs) == 0:
        return None
    cy0, cy1 = int(ys.min()), int(ys.max()) + 1
    cx0, cx1 = int(xs.min()), int(xs.max()) + 1
    patch = np.array(edited)[y0 + cy0 : y0 + cy1, x0 + cx0 : x0 + cx1].copy()
    patch[~changed[cy0:cy1, cx0:cx1]] = 0
    out_path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(patch, "RGBA").save(out_path)
    return {
        "id": name,
        "file": f"upgrades/{out_path.name}",
        "x": x0 + cx0,
        "y": y0 + cy0,
        "w": cx1 - cx0,
        "h": cy1 - cy0,
        "zY": z_y,
    }


def strip_white_bg(rgba: np.ndarray, tol: int = 26) -> np.ndarray:
    """Flood-fill exterior white background cleanly while preserving interior cream/white highlights."""
    h, w = rgba.shape[:2]
    out = rgba.copy()
    r, g, b = out[..., 0].astype(int), out[..., 1].astype(int), out[..., 2].astype(int)
    is_bg = (r >= 255 - tol) & (g >= 255 - tol) & (b >= 255 - tol) & (np.abs(r - g) < 18) & (np.abs(g - b) < 18)
    visited = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        if is_bg[0, x]:
            visited[0, x] = True
            q.append((0, x))
        if is_bg[h - 1, x]:
            visited[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if is_bg[y, 0] and not visited[y, 0]:
            visited[y, 0] = True
            q.append((y, 0))
        if is_bg[y, w - 1] and not visited[y, w - 1]:
            visited[y, w - 1] = True
            q.append((y, w - 1))
    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_bg[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))
    out[visited] = 0
    # Strip 1px bright anti-aliased fringe pixels directly adjacent to background
    from scipy.ndimage import binary_dilation
    fringe_zone = binary_dilation(visited, iterations=1) & (~visited)
    bright_fringe = fringe_zone & (r > 195) & (g > 195) & (b > 195)
    out[bright_fringe] = 0
    return out


def pack_iso_character(src_path: Path, char_id: str, target_h: int = 39):
    """Pack a 6x4 NB3 isometric character sheet via connected-component blob detection into crisp 36x48 cells."""
    from scipy.ndimage import binary_dilation, label
    im = Image.open(src_path).convert("RGBA")
    full_arr = strip_white_bg(np.array(im), tol=28)
    # Slightly dilate alpha vertically/horizontally to unite disconnected hair/foot pixels per character
    fg = binary_dilation(full_arr[..., 3] > 0, iterations=6)
    labeled, num = label(fg)
    blobs = []
    for bid in range(1, num + 1):
        ys, xs = np.where(labeled == bid)
        if len(xs) < 400:
            continue
        blobs.append((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1, float(ys.mean()), float(xs.mean())))
    assert len(blobs) == 24, f"Expected 24 character blobs for {char_id}, got {len(blobs)}"
    # Sort into 4 rows of 6 by y-center then x-center
    blobs.sort(key=lambda b: b[4])
    rows = [sorted(blobs[r * 6 : (r + 1) * 6], key=lambda b: b[5]) for r in range(4)]

    cell_w, cell_h = 36, 48
    foot_y = 45
    out_sheet = Image.new("RGBA", (cell_w * 6, cell_h * 4), (0, 0, 0, 0))
    portrait_img = None

    for r in range(4):
        for c in range(6):
            bx0, by0, bx1, by1, _, _ = rows[r][c]
            sub = full_arr[by0:by1, bx0:bx1]
            ys, xs = np.where(sub[..., 3] > 0)
            tight = Image.fromarray(sub, "RGBA").crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))

            if r == 0 and c == 0:
                pw, ph = tight.size
                bust = tight.crop((0, 0, pw, int(ph * 0.62)))
                sc_p = min(40.0 / bust.width, 42.0 / bust.height)
                bw_p, bh_p = max(1, int(round(bust.width * sc_p))), max(1, int(round(bust.height * sc_p)))
                p_canvas = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
                p_res = bust.resize((bw_p, bh_p), Image.Resampling.BOX)
                pa = np.array(p_res)
                pa[pa[..., 3] < 128] = 0
                pa[pa[..., 3] >= 128, 3] = 255
                p_canvas.paste(Image.fromarray(pa, "RGBA"), ((48 - bw_p) // 2, 48 - bh_p))
                portrait_img = p_canvas

            tw, th = tight.size
            sc = float(target_h) / th
            nw, nh = min(cell_w - 2, max(1, int(round(tw * sc)))), target_h
            res = tight.resize((nw, nh), Image.Resampling.BOX)
            ra = np.array(res)
            ra[ra[..., 3] < 128] = 0
            ra[ra[..., 3] >= 128, 3] = 255
            cell = Image.new("RGBA", (cell_w, cell_h), (0, 0, 0, 0))
            cell.paste(Image.fromarray(ra, "RGBA"), ((cell_w - nw) // 2, foot_y - nh))
            out_sheet.paste(cell, (c * cell_w, r * cell_h))

    char_dir = WEB_PUB / "sprites/characters"
    port_dir = WEB_PUB / "sprites/portraits"
    char_dir.mkdir(parents=True, exist_ok=True)
    port_dir.mkdir(parents=True, exist_ok=True)
    out_sheet.save(char_dir / f"{char_id}.png")
    if portrait_img is not None:
        portrait_img.save(port_dir / f"{char_id}.png")
    print(f"PACKED character {char_id}.png ({out_sheet.size}, 24/24 uniform h={target_h}px) + portrait ({portrait_img.size})")


def build_tier1():
    slug = "tier1-seaside-studio"
    out_dir = WEB_PUB / "dioramas" / slug
    plate = load_plate_640x360(ART_DIR / "iso_tier1_studio_v2_1797010006762.jpg")
    plate.save(out_dir / "base_plate.png")

    occ_dir = out_dir / "occluders"
    occluders = []
    # 1. Left shoji door frame & indoor bamboo pot (characters inside walk behind it!)
    occluders += slice_polygon_occluder(
        plate, "shoji_left",
        [(252, 134), (324, 114), (326, 214), (252, 214)],
        occ_dir, strip_w=16, zy_offset=-2,
    )
    # 2. Right cutaway shoji divider wall (characters inside walk behind!)
    occluders += slice_polygon_occluder(
        plate, "shoji_right",
        [(406, 158), (452, 178), (452, 274), (406, 260)],
        occ_dir, strip_w=16, zy_offset=-2,
    )
    # 3. Coffee & matcha counter island (walk behind it!)
    occluders += slice_polygon_occluder(
        plate, "coffee_island",
        [(464, 168), (546, 200), (546, 236), (464, 204)],
        occ_dir, strip_w=16, zy_offset=-2,
    )
    # 4. Outdoor cedar veranda tea table & stools
    occluders += slice_polygon_occluder(
        plate, "deck_tea_table",
        [(234, 218), (328, 250), (328, 286), (234, 258)],
        occ_dir, strip_w=16, zy_offset=-2,
    )
    # 5. Foreground bamboo pot near deck corner
    occluders += slice_polygon_occluder(
        plate, "fg_bamboo_pot",
        [(340, 256), (382, 256), (382, 322), (340, 322)],
        occ_dir, fixed_zy=316,
    )
    # 6. Main foreground seaside cedar deck railing (diagonal left -> bottom center!)
    occluders += slice_polygon_occluder(
        plate, "fg_railing_sw",
        [(128, 196), (366, 314), (366, 356), (128, 238)],
        occ_dir, strip_w=16, zy_offset=-4,
    )
    # 7. Lower-right deck & bridge foreground railing (bottom center -> bottom right!)
    occluders += slice_polygon_occluder(
        plate, "fg_railing_se",
        [(366, 314), (490, 250), (640, 324), (640, 360), (490, 288), (366, 356)],
        occ_dir, strip_w=16, zy_offset=-4,
    )
    # 8. Far-right boardwalk back/front railing corner lantern
    occluders += slice_polygon_occluder(
        plate, "boardwalk_rail_right",
        [(560, 206), (640, 246), (640, 276), (560, 238)],
        occ_dir, strip_w=16, zy_offset=-2,
    )

    # In-context diff-extracted upgrades (sleeping ginger cat + veranda arcade cabinet!)
    upgrades = []
    u_src = ART_DIR / "iso_upgrade_tier1_extras_v1_1797010144720.jpg"
    cat_u = extract_incontext_upgrade(plate, u_src, "studio_cat", (440, 194, 502, 246), out_dir / "upgrades/studio_cat.png", z_y=232)
    if cat_u:
        upgrades.append(cat_u)
    arc_u = extract_incontext_upgrade(plate, u_src, "retro_arcade", (164, 154, 248, 240), out_dir / "upgrades/retro_arcade.png", z_y=226)
    if arc_u:
        upgrades.append(arc_u)

    manifest = {
        "id": slug,
        "title": "Kamakura Seaside Starter Studio",
        "tier": 1,
        "width": 640,
        "height": 360,
        "basePlate": "base_plate.png",
        "spawn": {"x": 388, "y": 236},
        # Continuous indoor studio -> sliding shoji doors -> outdoor cedar veranda -> right boardwalk!
        "walkablePolygons": [
            # Studio interior floor
            [[320, 198], [452, 134], [526, 174], [472, 206], [534, 240], [456, 276], [320, 208]],
            # Open shoji doorway + spacious outdoor cedar veranda deck
            [[160, 214], [286, 152], [352, 186], [420, 224], [476, 266], [362, 326], [160, 226]],
            # Right seaside boardwalk extension
            [[444, 268], [556, 214], [626, 250], [626, 286], [516, 304]],
        ],
        "seats": [
            {"id": "desk-1", "employee": "mira", "x": 374, "y": 182, "facing": "NW"},
            {"id": "desk-2", "employee": "theo", "x": 438, "y": 148, "facing": "NW"},
            {"id": "desk-3", "employee": "creative", "x": 494, "y": 184, "facing": "NE"},
        ],
        "stations": [
            {"id": "dev-desks", "label": "Dev Workstations", "icon": "code", "x": 392, "y": 144, "action": "projects"},
            {"id": "corkboard", "label": "Roadmap Board", "icon": "plan", "x": 562, "y": 134, "action": "story"},
            {"id": "coffee-bar", "label": "Matcha & Coffee", "icon": "coffee", "x": 510, "y": 186, "action": "upgrades"},
            {"id": "seaside-deck", "label": "Seaside Veranda", "icon": "deck", "x": 274, "y": 228, "action": "team"},
        ],
        "npcPatrols": [
            {"id": "haru", "name": "Haru", "role": "Coffee Roaster", "points": [[212, 220], [312, 272]], "barks": [
                "Haru: Fresh Kamakura pour-over ready for crunch time!",
                "Haru: Ocean breeze is calm—great omen for launch day.",
                "Haru: Try the ceremonial matcha before shipping your build!"
            ]},
            {"id": "ren", "name": "Ren", "role": "Chiptune Composer", "points": [[520, 258], [596, 294]], "barks": [
                "Ren: Sketching a nostalgic seaside boss theme on my synth.",
                "Ren: Nothing beats writing 16-bit melodies by the surf.",
                "Ren: Let me know when your next game needs a title track!"
            ]},
        ],
        "ambient": {
            "waterZones": [
                {"x": 4, "y": 4, "w": 240, "h": 92},
                {"x": 244, "y": 4, "w": 120, "h": 48},
            ],
            "lanterns": [
                {"x": 134, "y": 200},
                {"x": 362, "y": 312},
                {"x": 494, "y": 248},
                {"x": 566, "y": 212},
            ],
            "steam": [
                {"x": 488, "y": 170},
                {"x": 276, "y": 224},
            ],
            "monitors": [
                {"x": 344, "y": 140, "w": 46, "h": 22},
                {"x": 412, "y": 108, "w": 46, "h": 22},
            ],
            "petalZone": {"x": 460, "y": 0, "w": 180, "h": 140},
        },
        "occluders": occluders,
        "upgrades": upgrades,
    }
    (out_dir / "diorama.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"BUILT {slug}: {len(occluders)} occluder slices, {len(upgrades)} in-context upgrades")


def build_tier2():
    slug = "tier2-studio-loft"
    out_dir = WEB_PUB / "dioramas" / slug
    plate = load_plate_640x360(ART_DIR / "iso_tier2_loft_v2_1797010036092.jpg")
    plate.save(out_dir / "base_plate.png")

    occ_dir = out_dir / "occluders"
    occluders = []
    # 1. Shoji doorway divider wall
    occluders += slice_polygon_occluder(
        plate, "loft_shoji_left",
        [(248, 126), (284, 144), (284, 206), (248, 188)],
        occ_dir, strip_w=16, zy_offset=-2,
    )
    occluders += slice_polygon_occluder(
        plate, "loft_shoji_right",
        [(314, 162), (350, 180), (350, 240), (314, 224)],
        occ_dir, strip_w=16, zy_offset=-2,
    )
    # 2. Central sticky-note collaboration table
    occluders += slice_polygon_occluder(
        plate, "loft_collab_table",
        [(358, 148), (452, 180), (452, 214), (358, 186)],
        occ_dir, strip_w=16, zy_offset=-2,
    )
    # 3. Terracotta lounge sofa + CRT playtest nook
    occluders += slice_polygon_occluder(
        plate, "loft_lounge_crt",
        [(462, 194), (582, 224), (582, 286), (462, 256)],
        occ_dir, strip_w=16, zy_offset=-2,
    )
    # 4. Golden autumn maple tree foreground canopy
    occluders += slice_polygon_occluder(
        plate, "loft_autumn_maple",
        [(374, 226), (470, 226), (470, 326), (374, 326)],
        occ_dir, fixed_zy=316,
    )
    # 5. Upper veranda deck foreground railing & stairs
    occluders += slice_polygon_occluder(
        plate, "loft_upper_railing",
        [(88, 152), (206, 204), (206, 240), (88, 184)],
        occ_dir, strip_w=16, zy_offset=-4,
    )
    occluders += slice_polygon_occluder(
        plate, "loft_mid_railing",
        [(244, 232), (384, 238), (384, 288), (244, 282)],
        occ_dir, strip_w=16, zy_offset=-4,
    )
    # 6. Lower seaside deck foreground railing
    occluders += slice_polygon_occluder(
        plate, "loft_lower_railing",
        [(88, 254), (236, 328), (236, 360), (88, 290)],
        occ_dir, strip_w=16, zy_offset=-4,
    )

    upgrades = []
    u2_list = sorted(ART_DIR.glob("iso_upgrade_tier2_extras_v1_*.jpg"))
    if u2_list:
        u2_src = u2_list[-1]
        arc2 = extract_incontext_upgrade(plate, u2_src, "deck_arcade", (184, 128, 248, 206), out_dir / "upgrades/deck_arcade.png", z_y=198)
        if arc2:
            upgrades.append(arc2)
        trp2 = extract_incontext_upgrade(plate, u2_src, "award_pedestal", (548, 182, 616, 244), out_dir / "upgrades/award_pedestal.png", z_y=236)
        if trp2:
            upgrades.append(trp2)

    manifest = {
        "id": slug,
        "title": "Kamakura Expanded Studio Loft",
        "tier": 2,
        "width": 640,
        "height": 360,
        "basePlate": "base_plate.png",
        "spawn": {"x": 356, "y": 212},
        "walkablePolygons": [
            # Spacious expanded studio interior
            [[284, 178], [434, 108], [588, 188], [472, 266], [336, 206]],
            # Upper seaside veranda deck & outdoor café
            [[118, 168], [220, 120], [312, 168], [344, 224], [254, 242], [118, 180]],
            # Lower deck & stairs
            [[116, 256], [192, 224], [238, 254], [218, 304], [116, 268]],
        ],
        "seats": [
            {"id": "desk-1", "employee": "mira", "x": 334, "y": 146, "facing": "NW"},
            {"id": "desk-2", "employee": "theo", "x": 374, "y": 128, "facing": "NW"},
            {"id": "desk-3", "employee": "creative", "x": 414, "y": 108, "facing": "NW"},
        ],
        "stations": [
            {"id": "dev-desks", "label": "4-Desk Dev Bay", "icon": "code", "x": 362, "y": 108, "action": "projects"},
            {"id": "collab-table", "label": "Design Table", "icon": "plan", "x": 402, "y": 168, "action": "story"},
            {"id": "coffee-bar", "label": "Matcha & Espresso Bar", "icon": "coffee", "x": 484, "y": 134, "action": "upgrades"},
            {"id": "playtest-lounge", "label": "CRT Playtest Nook", "icon": "game", "x": 524, "y": 228, "action": "team"},
        ],
        "npcPatrols": [
            {"id": "haru", "name": "Haru", "role": "Coffee Roaster", "points": [[162, 176], [244, 212]], "barks": [
                "Haru: The expanded loft espresso bar is pulling silky shots!",
                "Haru: Two-tier seaside deck—best indie studio in Kamakura.",
                "Haru: Fans are already talking about your next release!"
            ]},
            {"id": "ren", "name": "Ren", "role": "Chiptune Composer", "points": [[260, 232], [326, 254]], "barks": [
                "Ren: Listening to the waves right by the golden maple.",
                "Ren: Your CRT playtest corner is pure retro heaven.",
                "Ren: Just finished the victory fanfare for launch day!"
            ]},
            {"id": "kaito", "name": "Kaito", "role": "Coastal Courier", "points": [[144, 266], [202, 294]], "barks": [
                "Kaito: Boxed editions flying out to every game shop in town!",
                "Kaito: Brought two crates of fresh Uji matcha up the stairs.",
                "Kaito: Your studio's making waves all along the coast!"
            ]},
        ],
        "ambient": {
            "waterZones": [
                {"x": 0, "y": 0, "w": 220, "h": 150},
                {"x": 0, "y": 270, "w": 108, "h": 90},
            ],
            "lanterns": [
                {"x": 116, "y": 132},
                {"x": 216, "y": 120},
                {"x": 472, "y": 78},
                {"x": 314, "y": 266},
                {"x": 196, "y": 284},
            ],
            "steam": [
                {"x": 468, "y": 116},
                {"x": 160, "y": 152},
            ],
            "monitors": [
                {"x": 272, "y": 126, "w": 32, "h": 16},
                {"x": 308, "y": 110, "w": 36, "h": 16},
                {"x": 348, "y": 90, "w": 36, "h": 16},
                {"x": 388, "y": 72, "w": 36, "h": 16},
            ],
            "petalZone": {"x": 360, "y": 200, "w": 140, "h": 140},
        },
        "occluders": occluders,
        "upgrades": upgrades,
    }
    (out_dir / "diorama.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"BUILT {slug}: {len(occluders)} occluder slices, {len(upgrades)} in-context upgrades")


def main():
    build_tier1()
    build_tier2()

    chars = {
        "founder": "iso_char_founder_v1_1797010159137.jpg",
        "mina":    "iso_char_mina_v1_1797010158696.jpg",
        "theo":    "iso_char_theo_v1_1797010202008.jpg",
        "sora":    "iso_char_sora_v1_1797010155213.jpg",
        "haru":    "iso_char_haru_v1_1797010138480.jpg",
        "ren":     "iso_char_ren_v1_1797010144620.jpg",
        "kaito":   "iso_char_kaito_v1_1797010136976.jpg",
    }
    for cid, fname in chars.items():
        pack_iso_character(ART_DIR / fname, cid, target_h=39)


if __name__ == "__main__":
    main()
