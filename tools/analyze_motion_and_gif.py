#!/usr/bin/env python3
"""
Phase 5 Visual & Motion Diff Verifier + Contact Sheet + 75-Frame GIF Assembler.
1. Verifies non-zero animated pixel deltas specifically inside R/G/B masked regions
   (foliage, cloth, surf, koi pond, boats, lanterns) across ALL 5 scenes, while asserting
   ZERO distortion on static architectural timber/roof control patches!
2. Builds a visual motion-diff proof sheet so every moving pixel can be inspected visually.
3. Assembles the updated 75-frame `docs/web-diorama/playtest_walkthrough.gif` and
   `docs/web-diorama/CONTACT_SHEET.png`.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

REPO = Path(__file__).resolve().parent.parent
DIORAMAS_DIR = REPO / "web" / "public" / "dioramas"
DOCS_DIR = REPO / "docs" / "web-diorama"
SHOTS_DIR = DOCS_DIR / "screenshots"

# Static architectural wall/roof boxes (x0, y0, x1, y1 in 640x360 virtual coords)
# far from lanterns, steam, monitors, birds, and petals -> must have 0 shader distortion!
STATIC_WALL_BOXES = {
    "tier1-seaside-studio": (452, 62, 494, 86),   # solid interior plaster/timber wall above bookshelf
    "tier2-studio-loft":    (560, 108, 600, 128), # solid right plaster wall & cedar beam
    "kamakura-town":        (320, 44, 372, 72),   # solid blue-slate shop roof tiles
    "kamakura-shrine":      (328, 38, 376, 66),   # solid blue-slate shrine pavilion roof
    "enoshima-expo":        (430, 56, 488, 86),   # solid blue-slate expo pavilion roof
}


def verify_motion_diffs(motion_dir: Path, preview_out: Path) -> dict:
    results = {}
    tiles = []

    for slug, static_box in STATIC_WALL_BOXES.items():
        f1_path = motion_dir / f"{slug}_t0.png"
        f2_path = motion_dir / f"{slug}_t1.png"
        mask_path = DIORAMAS_DIR / slug / "anim_mask.png"

        im1 = Image.open(f1_path).convert("RGB")
        im2 = Image.open(f2_path).convert("RGB")
        # Motion frames are captured at exact 640x360 (1:1 virtual pixel grid!)
        if im1.size != (640, 360):
            im1 = im1.resize((640, 360), Image.Resampling.NEAREST)
            im2 = im2.resize((640, 360), Image.Resampling.NEAREST)

        a1 = np.array(im1, dtype=np.int16)
        a2 = np.array(im2, dtype=np.int16)
        diff_mag = np.max(np.abs(a1 - a2), axis=-1)
        changed = diff_mag >= 4

        mask = np.array(Image.open(mask_path).convert("RGB"), dtype=np.uint8)
        r_mask = mask[..., 0] > 20
        g_mask = mask[..., 1] > 20
        b_mask = mask[..., 2] > 20

        r_changed = int(np.count_nonzero(changed & r_mask))
        g_changed = int(np.count_nonzero(changed & g_mask))
        b_changed = int(np.count_nonzero(changed & b_mask))

        x0, y0, x1, y1 = static_box
        static_changed = int(np.count_nonzero(changed[y0:y1, x0:x1]))

        # Extra check for swimming pixel koi inside Bamboo Hill Shrine pond!
        koi_changed = 0
        if slug == "kamakura-shrine":
            pond_box = changed[226:280, 386:486]
            koi_changed = int(np.count_nonzero(pond_box))

        results[slug] = {
            "foliage_cloth_px": r_changed,
            "water_surf_px": g_changed,
            "boat_lantern_px": b_changed,
            "static_wall_px": static_changed,
            "koi_pond_px": koi_changed,
        }

        if r_changed < 50:
            raise RuntimeError(f"Motion diff FAIL on {slug}: foliage/cloth changed only {r_changed}px!")
        if g_changed < 50:
            raise RuntimeError(f"Motion diff FAIL on {slug}: water/surf changed only {g_changed}px!")
        if slug in ("tier1-seaside-studio", "tier2-studio-loft", "kamakura-town", "enoshima-expo") and b_changed < 10:
            raise RuntimeError(f"Motion diff FAIL on {slug}: boats/lanterns changed only {b_changed}px!")
        if slug == "kamakura-shrine" and koi_changed < 20:
            raise RuntimeError(f"Motion diff FAIL on {slug}: koi pond changed only {koi_changed}px!")
        if static_changed > 0:
            raise RuntimeError(f"Static wall integrity FAIL on {slug}: {static_changed}px changed inside static roof/wall box {static_box}!")

        # Build visual diff heatmap tile for human visual inspection
        vis = a1.astype(np.float32) * 0.48
        vis[changed & r_mask] = [255, 70, 90]     # Red = foliage/cloth moved!
        vis[changed & g_mask] = [40, 240, 230]    # Cyan = ocean/koi pond moved!
        vis[changed & b_mask] = [255, 220, 50]    # Gold = boats/lanterns moved!
        other_mv = changed & (~r_mask) & (~g_mask) & (~b_mask)
        vis[other_mv] = [180, 120, 255]           # Lavender = ambient petals/steam/birds
        tile = Image.fromarray(np.clip(vis, 0, 255).astype(np.uint8))
        draw = ImageDraw.Draw(tile)
        draw.rectangle([x0, y0, x1, y1], outline=(0, 255, 0), width=1)
        draw.rectangle([4, 4, 460, 20], fill=(12, 10, 8))
        draw.text(
            (8, 6),
            f"{slug} | R:{r_changed}px G:{g_changed}px B:{b_changed}px | StaticBox:{static_changed}px",
            fill=(255, 248, 224),
        )
        tiles.append(tile)

    # Stack 5 tiles into a crisp 1280x1080 2x3 proof grid
    sheet = Image.new("RGB", (1280, 1080), (18, 14, 12))
    positions = [(0, 0), (640, 0), (0, 360), (640, 360), (320, 720)]
    for tile, pos in zip(tiles, positions):
        sheet.paste(tile, pos)
    preview_out.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(preview_out)
    return results


def verify_seasons_proof(seasons_dir: Path, seasons_out: Path) -> dict:
    """
    Verifies GPU 4-season visual transformations on tier1-seaside-studio across
    Spring / Summer / Fall / Winter:
      - Asserts clear mean RGB color shifts inside foliage (R>20) & water (G>20) masks
      - Asserts 0px change inside the static plaster/timber wall control box!
      - Builds a crisp 2x2 1280x720 SEASONS_PROOF.png visual comparison sheet.
    """
    mask = np.array(Image.open(DIORAMAS_DIR / "tier1-seaside-studio" / "anim_mask.png").convert("RGB"), dtype=np.uint8)
    r_mask = mask[..., 0] > 20
    g_mask = mask[..., 1] > 20
    x0, y0, x1, y1 = STATIC_WALL_BOXES["tier1-seaside-studio"]

    seasons = [
        ("spring", "SPRING - Sakura Crowns & Spring Jade Surf"),
        ("summer", "SUMMER - Lush Emerald Pines & Sunlit Bay"),
        ("fall",   "FALL - Persimmon & Crimson Autumn Maples"),
        ("winter", "WINTER - Frost-Dusted Pines & Slate Sea"),
    ]
    arrays = {}
    tiles = []
    stats = {}

    for sid, label in seasons:
        p = seasons_dir / f"season_{sid}.png"
        im = Image.open(p).convert("RGB")
        if im.size != (640, 360):
            im = im.resize((640, 360), Image.Resampling.NEAREST)
        arr = np.array(im, dtype=np.int16)
        arrays[sid] = arr

    spring_arr = arrays["spring"]
    spring_static = spring_arr[y0:y1, x0:x1]

    for sid, label in seasons:
        arr = arrays[sid]
        static_diff = int(np.count_nonzero(np.max(np.abs(arr[y0:y1, x0:x1] - spring_static), axis=-1) >= 4))
        if static_diff > 0:
            raise RuntimeError(f"4-Season StaticBox integrity FAIL on {sid}: {static_diff}px changed!")

        fol_mean = arr[r_mask].mean(axis=0)
        wat_mean = arr[g_mask].mean(axis=0)
        delta_fol = float(np.linalg.norm(fol_mean - spring_arr[r_mask].mean(axis=0)))
        delta_wat = float(np.linalg.norm(wat_mean - spring_arr[g_mask].mean(axis=0)))

        stats[sid] = {
            "foliage_rgb": [round(float(v), 1) for v in fol_mean],
            "water_rgb": [round(float(v), 1) for v in wat_mean],
            "foliage_shift_vs_spring": round(delta_fol, 2),
            "water_shift_vs_spring": round(delta_wat, 2),
            "static_box_px": static_diff,
        }

        if sid != "spring" and delta_fol < 5.0:
            raise RuntimeError(f"4-Season foliage transform too weak on {sid}: delta={delta_fol:.2f}")
        if sid != "spring" and delta_wat < 3.0:
            raise RuntimeError(f"4-Season water transform too weak on {sid}: delta={delta_wat:.2f}")

        tile = Image.fromarray(arr.astype(np.uint8))
        draw = ImageDraw.Draw(tile)
        draw.rectangle([x0, y0, x1, y1], outline=(0, 255, 0), width=1)
        draw.rectangle([4, 4, 468, 22], fill=(16, 12, 10))
        draw.text((8, 7), f"{label} | StaticBox:{static_diff}px", fill=(255, 246, 220))
        tiles.append(tile)

    sheet = Image.new("RGB", (1280, 720), (18, 14, 12))
    for tile, pos in zip(tiles, [(0, 0), (640, 0), (0, 360), (640, 360)]):
        sheet.paste(tile, pos)
    seasons_out.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(seasons_out, optimize=True)
    return stats


def build_gif(frames_dir: Path, out_gif: Path) -> int:
    frame_paths = sorted(frames_dir.glob("frame_*.png"))
    if not frame_paths:
        raise RuntimeError(f"No GIF frames found in {frames_dir}")
    frames = []
    for p in frame_paths:
        im = Image.open(p).convert("RGB").resize((640, 360), Image.Resampling.NEAREST)
        frames.append(im.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE))
    out_gif.parent.mkdir(parents=True, exist_ok=True)
    frames[0].save(
        out_gif,
        save_all=True,
        append_images=frames[1:],
        duration=130,
        loop=0,
        optimize=True,
    )
    return len(frames)


def build_contact_sheet(shots_dir: Path, out_sheet: Path) -> None:
    ordered = [
        ("32_morning_kamakura_gazette.png", "01 - Morning Kamakura Gazette & Rituals"),
        ("33_founder_wardrobe_and_crest.png", "02 - Founder Wardrobe & 16x16 Studio Crest"),
        ("34_review_postmortem_and_crt_medals.png", "03 - Launch Review Post-Mortem & Mina Tip"),
        ("16_playable_crt_preview.png", "04 - 16-Bit CRT Playtest & Arcade Medals"),
        ("29_active_build_pill_and_crt_dev.png", "05 - Active Build Pill & DEV BUILD CRT"),
        ("30_veranda_matcha_whisk_ritual.png", "06 - Veranda Matcha Whisk Mini-Ritual"),
        ("31_world_map_go_talk_and_almanac.png", "07 - Kamakura Year-in-Review Almanac"),
        ("28_team_mood_and_studio_tour.png", "08 - Unobstructed Studio Tour & Posters"),
        ("27_scrapbook_photo_album.png", "09 - Kamakura Photo Scrapbook & Seals"),
        ("07_chapter5_enoshima_finale.png", "10 - 10-Char Ch.5 Lantern Finale"),
        ("10_narrow_800x720_responsive.png", "11 - 800x720 Tablet Zero-Overlap"),
        ("15_mobile_390x844_responsive.png", "12 - 390x844 Mobile Bottom-Sheet"),
    ]
    tw, th = 426, 240
    cols, rows = 3, 4
    pad = 8
    header = 34
    canvas = Image.new("RGB", (cols * tw + (cols + 1) * pad, header + rows * th + (rows + 1) * pad), (28, 22, 18))
    draw = ImageDraw.Draw(canvas)
    draw.text((14, 10), "Kamakura Seaside Studio -- Morning Gazette, Founder Wardrobe & 16x16 Crests, Launch Post-Mortem, CRT Medals & 3-Viewport Visual QA", fill=(255, 244, 214))

    for idx, (fname, label) in enumerate(ordered):
        p = shots_dir / fname
        if not p.exists():
            continue
        src = Image.open(p).convert("RGB")
        # Fit portrait mobile screenshots cleanly centered on a dark cedar frame without stretching!
        if src.height > src.width:
            tile = Image.new("RGB", (tw, th), (24, 18, 14))
            scale = (th - 18) / src.height
            nw = max(1, int(src.width * scale))
            nh = max(1, int(src.height * scale))
            resized = src.resize((nw, nh), Image.Resampling.LANCZOS)
            tile.paste(resized, ((tw - nw) // 2, 0))
            im = tile
        else:
            im = src.resize((tw, th), Image.Resampling.LANCZOS)
        r = idx // cols
        c = idx % cols
        x = pad + c * (tw + pad)
        y = header + pad + r * (th + pad)
        canvas.paste(im, (x, y))
        draw.rectangle([x, y + th - 18, x + tw, y + th], fill=(22, 16, 12))
        draw.text((x + 6, y + th - 15), label, fill=(255, 246, 220))

    canvas.save(out_sheet, optimize=True)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--motion-dir", type=Path, required=True)
    parser.add_argument("--motion-preview", type=Path, required=True)
    parser.add_argument("--seasons-dir", type=Path, required=False)
    parser.add_argument("--seasons-preview", type=Path, required=False)
    parser.add_argument("--gif-frames", type=Path, required=True)
    args = parser.parse_args()

    res = verify_motion_diffs(args.motion_dir, args.motion_preview)
    print("MOTION_DIFF_VERIFIED:", json.dumps(res))
    if args.seasons_dir and args.seasons_preview:
        sres = verify_seasons_proof(args.seasons_dir, args.seasons_preview)
        print("SEASONS_PROOF_VERIFIED:", json.dumps(sres))
    n_frames = build_gif(args.gif_frames, DOCS_DIR / "playtest_walkthrough.gif")
    print(f"GIF_BUILT: {n_frames} frames -> {DOCS_DIR / 'playtest_walkthrough.gif'}")
    build_contact_sheet(SHOTS_DIR, DOCS_DIR / "CONTACT_SHEET.png")
    print(f"CONTACT_SHEET_BUILT: {DOCS_DIR / 'CONTACT_SHEET.png'}")


if __name__ == "__main__":
    main()
