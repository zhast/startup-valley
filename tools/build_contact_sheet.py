#!/usr/bin/env python3
"""
Builds a high-resolution labeled contact sheet (`docs/art/CONTACT_SHEET.png`) of all
accepted Nano Banana 3 restyled and new assets on branch `art/nb3-restyle`.
"""

import glob
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

BG = (244, 235, 214, 255)        # cream_highlight
CARD_BG = (227, 216, 191, 255)   # cream_warm
BORDER = (116, 66, 37, 255)      # wood_chestnut
TEXT = (28, 20, 16, 255)         # ink_espresso
HEADER_BG = (87, 51, 30, 255)    # wood_walnut
HEADER_TXT = (244, 235, 214, 255)


def collect_assets():
    groups = [
        ("Architecture & Terrain", [
            "game/assets/runtime/office/architecture/floor.png",
            "game/assets/runtime/office/architecture/wall.png",
            "game/assets/runtime/office/architecture/trim.png",
            "game/assets/runtime/office/architecture/window.png",
            "game/assets/runtime/office/architecture/door.png",
            "game/assets/runtime/office/terrain-v1/yard-atlas.png",
            "game/assets/runtime/office/yard-fence-v1/fence-atlas.png",
        ]),
        ("Core Characters (6x4, Seated & Work)", [
            "game/assets/runtime/characters/founder-locomotion.png",
            "game/assets/runtime/characters/mira-locomotion.png",
            "game/assets/runtime/characters/theo-locomotion.png",
            "game/assets/runtime/characters/creative-locomotion.png",
            "game/assets/runtime/characters/mira-seated.png",
            "game/assets/runtime/characters/theo-seated.png",
            "game/assets/runtime/characters/mira-work.png",
            "game/assets/runtime/characters/theo-work.png",
            "game/assets/runtime/characters/workstations-v2/mira-east.png",
            "game/assets/runtime/characters/workstations-v2/theo-east.png",
            "game/assets/runtime/characters/research-v1/mira-south.png",
            "game/assets/runtime/characters/research-v1/theo-south.png",
        ]),
        ("New 8-Direction NPCs (6x8)", sorted(glob.glob("game/assets/runtime/characters/npcs/*-8dir.png"))),
        ("New NPC Pixel Bust Portraits", sorted(glob.glob("game/assets/runtime/characters/npcs/*-portrait.png"))),
        ("Restyled UI Chrome & Controls", [
            "game/assets/runtime/ui/founders-ledger/ledger-hud-frame.png",
            "game/assets/runtime/ui/founders-ledger/movement-plaque.png",
            "game/assets/runtime/ui/notebook/portrait-frame.png",
            "game/assets/runtime/ui/notebook/tab-vermilion.png",
            "game/assets/runtime/ui/cozy-controls/primary-normal.png",
            "game/assets/runtime/ui/cozy-controls/secondary-normal.png",
        ]),
        ("Restyled Core & Directional Furniture", [
            "game/assets/runtime/office/workstations-v2/desk-south-front.png",
            "game/assets/runtime/office/workstations-v2/desk-north-front.png",
            "game/assets/runtime/office/workstations-v2/desk-east-front.png",
            "game/assets/runtime/office/workstations-v2/chair-south.png",
            "game/assets/runtime/office/workstations-v2/monitor-south.png",
            "game/assets/runtime/office/coffee-station-v1/south-counter_front.png",
            "game/assets/runtime/office/archive-v1/south-whole.png",
            "game/assets/runtime/office/approval-console-v1/south-rear_structure.png",
            "game/assets/runtime/office/collaboration-cluster-v2/south-table_rear_structure.png",
            "game/assets/runtime/office/research-bench-v1/south-rear_structure.png",
            "game/assets/runtime/office/prototype-bench-v1/south-rear_structure.png",
            "game/assets/runtime/office/cozy-furniture-v1/cafe-table-south.png",
            "game/assets/runtime/office/cozy-furniture-v1/cafe-chair-south.png",
            "game/assets/runtime/office/cozy-furniture-v1/phone-booth-south.png",
            "game/assets/runtime/office/furnishing-library/broadleaf_planter/south-whole.png",
            "game/assets/runtime/office/furnishing-library/compact_desk/south-front_structure.png",
            "game/assets/runtime/office/furnishing-library/shared_workbench/south-front_structure.png",
            "game/assets/runtime/office/furnishing-library/two_seat_sofa/south-whole.png",
        ]),
        ("New Phase 2 & 3 Props, Pond, Eaves, Terrain & Occluders", [
            p for p in sorted(glob.glob("game/assets/runtime/office/restyle-props/*.png"))
            if not p.endswith("-trunk.png") and not p.endswith("-canopy.png")
        ]),
        ("Ambient Animations, Shadows & Core VFX", [
            "game/assets/runtime/effects/character-shadows.png",
            "game/assets/runtime/effects/world-state-vfx.png",
            "game/assets/runtime/effects/ambient-office.png",
            *sorted(glob.glob("game/assets/runtime/effects/ambient/*.png")),
        ]),
    ]
    return [(title, [Path(p) for p in paths if Path(p).is_file()]) for title, paths in groups if any(Path(p).is_file() for p in paths)]


def trim_alpha(im: Image.Image) -> Image.Image:
    im = im.convert("RGBA")
    bbox = im.getbbox()
    return im.crop(bbox) if bbox else im


def main():
    groups = collect_assets()
    cols = 6
    cell_w, cell_h = 220, 210
    pad = 16
    header_h = 36
    title_h = 56

    total_h = title_h + pad
    for _, paths in groups:
        rows = math.ceil(len(paths) / cols)
        total_h += header_h + rows * (cell_h + pad) + pad

    sheet_w = pad + cols * (cell_w + pad)
    canvas = Image.new("RGBA", (sheet_w, total_h), BG)
    draw = ImageDraw.Draw(canvas)

    # Top title banner
    draw.rectangle([0, 0, sheet_w, title_h], fill=HEADER_BG)
    total_count = sum(len(p) for _, p in groups)
    draw.text((20, 18), f"STARTUP VALLEY — NANO BANANA 3 RESTYLE CONTACT SHEET ({total_count} ACCEPTED ASSETS)", fill=HEADER_TXT)

    y = title_h + pad
    for title, paths in groups:
        draw.rectangle([pad, y, sheet_w - pad, y + header_h - 4], fill=BORDER)
        draw.text((pad + 12, y + 9), f"{title} ({len(paths)})", fill=HEADER_TXT)
        y += header_h

        for idx, p in enumerate(paths):
            r, c = divmod(idx, cols)
            x0 = pad + c * (cell_w + pad)
            y0 = y + r * (cell_h + pad)
            draw.rectangle([x0, y0, x0 + cell_w, y0 + cell_h], fill=CARD_BG, outline=BORDER, width=2)

            im = Image.open(p).convert("RGBA")
            # For character sheets, show first row (or full sheet if compact) cleanly
            if "locomotion" in p.name or "8dir" in p.name:
                # Show first 2 rows so front/side details are legible
                crop_h = min(im.height, 160)
                preview = im.crop((0, 0, im.width, crop_h))
            else:
                preview = trim_alpha(im)

            pw, ph = preview.size
            avail_w, avail_h = cell_w - 20, cell_h - 44
            scale = min(avail_w / max(1, pw), avail_h / max(1, ph))
            if scale >= 1.5:
                scale = float(int(scale))  # crisp integer pixel upscale!
            nw, nh = max(1, int(round(pw * scale))), max(1, int(round(ph * scale)))
            resized = preview.resize((nw, nh), Image.Resampling.NEAREST)
            px = x0 + (cell_w - nw) // 2
            py = y0 + 8 + (avail_h - nh) // 2
            canvas.paste(resized, (px, py), resized)

            label = p.stem[:26]
            dims = f"{im.width}x{im.height}"
            draw.text((x0 + 8, y0 + cell_h - 32), label, fill=TEXT)
            draw.text((x0 + 8, y0 + cell_h - 17), dims, fill=BORDER)

        rows = math.ceil(len(paths) / cols)
        y += rows * (cell_h + pad) + pad

    out = Path("docs/art/CONTACT_SHEET.png")
    canvas.convert("RGB").save(out, format="PNG", optimize=True)
    print(f"WROTE {out} ({canvas.size[0]}x{canvas.size[1]}, {total_count} assets)")


if __name__ == "__main__":
    main()
