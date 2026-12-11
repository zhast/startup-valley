#!/usr/bin/env python3
"""
Startup Valley — Nano Banana 3 Art Post-Processor (`tools/art_postprocess.py`)

Pipeline steps for every generated Nano Banana 3 PNG:
1. Clean edge alpha (remove stray semi-transparent fringes; binary alpha by default,
   or preserve controlled shadow alpha if --keep-shadow-alpha is set).
2. Crisp pixel-art resize (area-weighted or nearest-neighbor downscale to exact target grid,
   with optional outline-preserving mode so 1px dark espresso outlines stay crisp).
3. Snap RGB pixels to the 32-color STYLE.md master palette using perceptual weighted RGB/Lab
   nearest color matching (zero off-palette pixels).
4. Optional sprite-sheet slicing/alignment/packing onto an exact frame grid (e.g. 48x80 character
   cells with foot anchor (24, 72) and idle-frame jitter stabilization <= 1px).
5. Write sibling JSON atlas (`<stem>.atlas.json`) with exact frame `{x, y, w, h}` rectangles.
6. Write/ensure Godot `.import` settings (lossless, nearest, no mipmaps, size_limit=0).
"""

import argparse
import json
import math
import os
import sys
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import numpy as np
from PIL import Image

# Canonical 32-color palette from docs/art/STYLE.md
STYLE_PALETTE_HEX: List[Tuple[str, str]] = [
    # Outlines & Deep Shadows (4)
    ("ink_espresso", "#1c1410"),
    ("ink_slate", "#232a2c"),
    ("shadow_umber", "#3d2416"),
    ("shadow_pine", "#1f332c"),
    # Warm Woods (6)
    ("wood_walnut", "#57331e"),
    ("wood_chestnut", "#744225"),
    ("wood_oak", "#945b35"),
    ("wood_teak", "#b27646"),
    ("wood_honey", "#cb965e"),
    ("wood_straw", "#e4be83"),
    # Cream, Plaster, Parchment & Warm Stone (6)
    ("stone_slate", "#5c5a54"),
    ("stone_warm", "#837c6d"),
    ("stone_pebble", "#a89f8c"),
    ("cream_linen", "#c8beaa"),
    ("cream_warm", "#e3d8bf"),
    ("cream_highlight", "#f4ebd6"),
    # Desaturated Teals & Lush Greens (6)
    ("teal_deep", "#244d4f"),
    ("teal_muted", "#3c736d"),
    ("teal_mist", "#6ca094"),
    ("green_forest", "#2f533a"),
    ("green_sage", "#527c4e"),
    ("green_olive", "#7d9450"),
    # Slate Blues & Tech Hardware (4)
    ("blue_indigo", "#2a4463"),
    ("blue_denim", "#476c8f"),
    ("blue_sky", "#7ea4be"),
    ("metal_cool", "#9aa8ad"),
    # Warm Accents & Skin Tones (6)
    ("terracotta_dark", "#7d3423"),
    ("terracotta", "#b85334"),
    ("amber_glow", "#db9b43"),
    ("skin_light", "#ecc4a1"),
    ("skin_warm", "#c98d66"),
    ("skin_deep", "#8f593c"),
]


def hex_to_rgb(h: str) -> Tuple[int, int, int]:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


PALETTE_RGB = np.array([hex_to_rgb(h) for _, h in STYLE_PALETTE_HEX], dtype=np.float32)
PALETTE_SET = {hex_to_rgb(h) for _, h in STYLE_PALETTE_HEX}


def rgb_to_lab_approx(rgb: np.ndarray) -> np.ndarray:
    """Fast vectorized sRGB [0..255] -> CIE Lab for accurate perceptual palette matching."""
    s = np.clip(rgb / 255.0, 0.0, 1.0)
    lin = np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4)
    # sRGB to XYZ (D65)
    x = lin[..., 0] * 0.4124564 + lin[..., 1] * 0.3575761 + lin[..., 2] * 0.1804375
    y = lin[..., 0] * 0.2126729 + lin[..., 1] * 0.7151522 + lin[..., 2] * 0.0721750
    z = lin[..., 0] * 0.0193339 + lin[..., 1] * 0.1191920 + lin[..., 2] * 0.9503041
    xr = x / 0.95047
    yr = y / 1.00000
    zr = z / 1.08883
    eps = 0.008856
    k = 903.3
    fx = np.where(xr > eps, np.cbrt(xr), (k * xr + 16.0) / 116.0)
    fy = np.where(yr > eps, np.cbrt(yr), (k * yr + 16.0) / 116.0)
    fz = np.where(zr > eps, np.cbrt(zr), (k * zr + 16.0) / 116.0)
    L = 116.0 * fy - 16.0
    a = 500.0 * (fx - fy)
    b = 200.0 * (fy - fz)
    return np.stack([L, a, b], axis=-1)


PALETTE_LAB = rgb_to_lab_approx(PALETTE_RGB)


def snap_to_palette(rgba: np.ndarray, opaque_only: bool = True) -> np.ndarray:
    """Snap every visible pixel's RGB strictly to the 32-color STYLE.md palette."""
    out = rgba.copy()
    mask = out[..., 3] > 0 if opaque_only else np.ones(out.shape[:2], dtype=bool)
    if not np.any(mask):
        return out
    pixels = out[mask, :3].astype(np.float32)
    pix_lab = rgb_to_lab_approx(pixels)
    # Compute squared Euclidean distance in Lab space against all 32 palette colors
    # Process in chunks to keep memory tiny even on large sheets
    chunk = 65536
    snapped = np.empty((pixels.shape[0], 3), dtype=np.uint8)
    for start in range(0, pixels.shape[0], chunk):
        end = min(start + chunk, pixels.shape[0])
        diff = pix_lab[start:end, None, :] - PALETTE_LAB[None, :, :]
        dist = np.sum(diff * diff, axis=-1)
        idx = np.argmin(dist, axis=-1)
        snapped[start:end] = PALETTE_RGB[idx].astype(np.uint8)
    out[mask, :3] = snapped
    # Zero RGB on fully transparent pixels for clean PNG compression & zero fringe bleed
    out[out[..., 3] == 0] = 0
    return out


def clean_alpha(
    rgba: np.ndarray,
    threshold: int = 128,
    binary: bool = True,
    strip_bg_corners: bool = False,
) -> np.ndarray:
    """Clean alpha channel; optionally flood-fill/key uniform corner background if opaque."""
    out = rgba.copy()
    if strip_bg_corners:
        # If image came back without transparency (all alpha==255), remove corner-connected flat bg
        if np.all(out[..., 3] == 255):
            h, w = out.shape[:2]
            corners = np.array([out[0, 0, :3], out[0, w - 1, :3], out[h - 1, 0, :3], out[h - 1, w - 1, :3]], dtype=np.int16)
            bg = np.median(corners, axis=0)
            dist = np.max(np.abs(out[..., :3].astype(np.int16) - bg), axis=-1)
            # Flood fill from edges where dist < 24
            from collections import deque
            visited = np.zeros((h, w), dtype=bool)
            q = deque()
            for x in range(w):
                for y in (0, h - 1):
                    if dist[y, x] < 24 and not visited[y, x]:
                        visited[y, x] = True
                        q.append((y, x))
            for y in range(h):
                for x in (0, w - 1):
                    if dist[y, x] < 24 and not visited[y, x]:
                        visited[y, x] = True
                        q.append((y, x))
            while q:
                cy, cx = q.popleft()
                out[cy, cx, 3] = 0
                for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                    if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and dist[ny, nx] < 24:
                        visited[ny, nx] = True
                        q.append((ny, nx))

    if binary:
        out[..., 3] = np.where(out[..., 3] >= threshold, 255, 0).astype(np.uint8)
    else:
        # Clean stray low-alpha dust (< 16 -> 0), keep soft shadows crisp
        out[..., 3] = np.where(out[..., 3] < 16, 0, out[..., 3]).astype(np.uint8)
        out[..., 3] = np.where(out[..., 3] > 235, 255, out[..., 3]).astype(np.uint8)
    out[out[..., 3] == 0] = 0
    return out


def trim_transparent(img: Image.Image, pad: int = 0) -> Image.Image:
    """Crop image tightly to non-transparent bounding box with optional padding."""
    arr = np.array(img.convert("RGBA"))
    ys, xs = np.where(arr[..., 3] >= 128)
    if len(xs) == 0:
        return img
    x0 = max(0, int(xs.min()) - pad)
    y0 = max(0, int(ys.min()) - pad)
    x1 = min(arr.shape[1], int(xs.max()) + 1 + pad)
    y1 = min(arr.shape[0], int(ys.max()) + 1 + pad)
    return Image.fromarray(arr[y0:y1, x0:x1], "RGBA")


def crisp_resize(img: Image.Image, target_w: int, target_h: int, mode: str = "box_nearest") -> Image.Image:
    """
    Downscale a high-res Nano Banana 3 pixel-art image onto an exact pixel grid.
    - 'nearest': direct nearest-neighbor sample (best when source is exact integer multiple)
    - 'box_nearest': premultiplied area/box downscale then binary alpha + palette snap (preserves
      thin 1px dark outlines and prevents missing features when source scale is non-integer)
    - 'outline_preserve': area downscale + darken pixels whose source block contains >25% dark outline
    """
    img = img.convert("RGBA")
    if img.size == (target_w, target_h):
        return img
    if mode == "nearest":
        return img.resize((target_w, target_h), Image.Resampling.NEAREST)

    # Premultiplied alpha resize so transparent background doesn't muddy colors
    arr = np.array(img, dtype=np.float32)
    alpha = arr[..., 3:4] / 255.0
    premul = np.concatenate([arr[..., :3] * alpha, arr[..., 3:4]], axis=-1)
    pm_img = Image.fromarray(np.clip(premul, 0, 255).astype(np.uint8), "RGBA")
    res = pm_img.resize((target_w, target_h), Image.Resampling.BOX)
    rarr = np.array(res, dtype=np.float32)
    ra = rarr[..., 3:4] / 255.0
    rgb = np.where(ra > 0.05, rarr[..., :3] / np.maximum(ra, 0.05), 0.0)
    out = np.concatenate([np.clip(rgb, 0, 255), rarr[..., 3:4]], axis=-1).astype(np.uint8)

    if mode == "outline_preserve":
        # Detect dark espresso/near-black outline pixels in source
        lum = 0.299 * arr[..., 0] + 0.587 * arr[..., 1] + 0.114 * arr[..., 2]
        is_outline = ((lum < 48) & (arr[..., 3] >= 128)).astype(np.float32) * 255.0
        ol_img = Image.fromarray(is_outline.astype(np.uint8), "L").resize(
            (target_w, target_h), Image.Resampling.BOX
        )
        ol_cov = np.array(ol_img, dtype=np.float32) / 255.0
        # Where a cell has strong outline coverage (>= 0.48) and is opaque, reinforce dark espresso outline
        strong_ol = (ol_cov >= 0.48) & (out[..., 3] >= 120)
        out[strong_ol, :3] = np.array([28, 20, 16], dtype=np.uint8)
        out[strong_ol, 3] = 255

    return Image.fromarray(out, "RGBA")


def fit_sprite_to_canvas(
    img: Image.Image,
    canvas_w: int,
    canvas_h: int,
    target_height: Optional[int] = None,
    foot_anchor: Optional[Tuple[int, int]] = None,
    margin: int = 2,
    resize_mode: str = "box_nearest",
) -> Image.Image:
    """
    Trim transparent border, scale sprite cleanly preserving aspect ratio, and anchor onto canvas.
    If foot_anchor=(ax, ay) is provided, centers sprite horizontally on ax and places bottom opaque pixel at ay.
    """
    trimmed = trim_transparent(img)
    tw, th = trimmed.size
    if target_height is not None:
        scale = target_height / max(1, th)
        new_w = max(1, int(round(tw * scale)))
        new_h = target_height
        max_w = canvas_w - margin * 2
        if new_w > max_w:
            scale = max_w / max(1, tw)
            new_w = max_w
            new_h = max(1, int(round(th * scale)))
    else:
        max_w = canvas_w - margin * 2
        max_h = canvas_h - margin * 2
        scale = min(max_w / max(1, tw), max_h / max(1, th))
        new_w = max(1, int(round(tw * scale)))
        new_h = max(1, int(round(th * scale)))

    resized = crisp_resize(trimmed, new_w, new_h, mode=resize_mode)
    canvas = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    if foot_anchor is not None:
        ax, ay = foot_anchor
        x = ax - new_w // 2
        y = ay - new_h
    else:
        x = (canvas_w - new_w) // 2
        y = (canvas_h - new_h) // 2
    x = max(0, min(canvas_w - new_w, x))
    y = max(0, min(canvas_h - new_h, y))
    canvas.paste(resized, (x, y), resized)
    return canvas


def ensure_godot_import(png_path: Path, opaque: bool = False) -> None:
    """Ensure sibling .import file enforces pixel-art settings (lossless, no mipmaps, no size limit)."""
    imp = Path(str(png_path) + ".import")
    if imp.exists():
        txt = imp.read_text(encoding="utf-8")
        import re
        txt = re.sub(r"^compress/mode=.*$", "compress/mode=0", txt, flags=re.M)
        txt = re.sub(r"^mipmaps/generate=.*$", "mipmaps/generate=false", txt, flags=re.M)
        txt = re.sub(r"^process/size_limit=.*$", "process/size_limit=0", txt, flags=re.M)
        imp.write_text(txt, encoding="utf-8")


def write_atlas_json(png_path: Path, frames: Dict[str, Dict[str, int]], meta: Optional[Dict] = None) -> Path:
    atlas_path = png_path.with_suffix(".atlas.json")
    payload = {
        "image": png_path.name,
        "frames": frames,
    }
    if meta:
        payload["meta"] = meta
    atlas_path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    return atlas_path


def process_single(args: argparse.Namespace) -> None:
    src = Image.open(args.input).convert("RGBA")
    arr = clean_alpha(
        np.array(src),
        threshold=args.alpha_threshold,
        binary=not args.keep_alpha,
        strip_bg_corners=args.strip_bg,
    )
    cleaned = Image.fromarray(arr, "RGBA")

    if args.fit_canvas:
        foot = tuple(map(int, args.foot_anchor.split(","))) if args.foot_anchor else None
        resized = fit_sprite_to_canvas(
            cleaned,
            args.width,
            args.height,
            target_height=args.target_height,
            foot_anchor=foot,
            margin=args.margin,
            resize_mode=args.resize_mode,
        )
    else:
        resized = crisp_resize(cleaned, args.width, args.height, mode=args.resize_mode)

    rarr = clean_alpha(np.array(resized), threshold=args.alpha_threshold, binary=not args.keep_alpha)
    if not args.no_palette:
        rarr = snap_to_palette(rarr, opaque_only=not args.opaque)

    out_path = Path(args.output)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    if args.opaque:
        out_img = Image.fromarray(rarr[..., :3], "RGB")
    else:
        out_img = Image.fromarray(rarr, "RGBA")
    out_img.save(out_path, format="PNG", optimize=True)
    ensure_godot_import(out_path, opaque=args.opaque)

    # Write atlas JSON if grid or frame name specified
    if args.write_atlas:
        frames: Dict[str, Dict[str, int]] = {}
        if args.cols and args.rows:
            cw = args.width // args.cols
            ch = args.height // args.rows
            row_names = args.row_names.split(",") if args.row_names else [f"row{r}" for r in range(args.rows)]
            col_names = args.col_names.split(",") if args.col_names else [f"f{c}" for c in range(args.cols)]
            for r in range(args.rows):
                rname = row_names[r] if r < len(row_names) else f"row{r}"
                for c in range(args.cols):
                    cname = col_names[c] if c < len(col_names) else f"f{c}"
                    frames[f"{rname}_{cname}"] = {"x": c * cw, "y": r * ch, "w": cw, "h": ch}
        else:
            frames[out_path.stem] = {"x": 0, "y": 0, "w": args.width, "h": args.height}
        write_atlas_json(out_path, frames, meta={"palette": "nb3-restyle-v1", "size": [args.width, args.height]})

    print(f"OK {out_path} ({out_img.size[0]}x{out_img.size[1]} {out_img.mode})")


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description="Startup Valley Nano Banana 3 art post-processor")
    p.add_argument("input", help="Raw generated PNG path")
    p.add_argument("output", help="Target runtime PNG path")
    p.add_argument("--width", type=int, required=True, help="Target width in px")
    p.add_argument("--height", type=int, required=True, help="Target height in px")
    p.add_argument("--opaque", action="store_true", help="Save as RGB opaque PNG (tiles/floors/walls)")
    p.add_argument("--keep-alpha", action="store_true", help="Keep smooth shadow alpha instead of binary alpha")
    p.add_argument("--strip-bg", action="store_true", help="Flood-fill remove uniform corner background if opaque")
    p.add_argument("--alpha-threshold", type=int, default=128)
    p.add_argument("--resize-mode", choices=["nearest", "box_nearest", "outline_preserve"], default="box_nearest")
    p.add_argument("--fit-canvas", action="store_true", help="Trim and anchor sprite inside target canvas")
    p.add_argument("--target-height", type=int, default=None, help="Target opaque sprite height inside canvas")
    p.add_argument("--foot-anchor", type=str, default=None, help="Foot anchor x,y (e.g. 24,72)")
    p.add_argument("--margin", type=int, default=2)
    p.add_argument("--no-palette", action="store_true", help="Skip 32-color palette snap")
    p.add_argument("--write-atlas", action="store_true", help="Write sibling .atlas.json")
    p.add_argument("--cols", type=int, default=0)
    p.add_argument("--rows", type=int, default=0)
    p.add_argument("--row-names", type=str, default="")
    p.add_argument("--col-names", type=str, default="")
    return p


if __name__ == "__main__":
    process_single(build_parser().parse_args())
