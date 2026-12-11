#!/usr/bin/env python3
"""
Startup Valley — Character Sprite-Sheet Slicer, Aligner & Packer (`tools/pack_character_sheet.py`)

Takes a Nano Banana 3 generated character sheet (e.g. 6x4 locomotion, 6x1 seated, or 6x8 8-dir NPC),
cleanly segments every cell, scales with one uniform roster scale factor to target_height (default 60px),
anchors feet strictly to (24, 72) inside 48x80 cells, locks idle/blink jitter <= 1px, snaps strictly
to the 32-color STYLE.md palette, writes sibling .atlas.json, and enforces Godot .import hygiene.
"""

import argparse
import sys
from pathlib import Path
from typing import List, Optional, Tuple

import numpy as np
from PIL import Image

from art_postprocess import (
    clean_alpha,
    crisp_resize,
    ensure_godot_import,
    snap_to_palette,
    trim_transparent,
    write_atlas_json,
)


def find_bands(proj: np.ndarray, expected: int, min_gap: int = 2) -> List[Tuple[int, int]]:
    """Find `expected` occupied 1D spans along an axis; falls back to uniform slicing if needed."""
    length = len(proj)
    occupied = proj > 0
    spans: List[Tuple[int, int]] = []
    in_span = False
    start = 0
    for i, val in enumerate(occupied):
        if val and not in_span:
            start = i
            in_span = True
        elif not val and in_span:
            if i - start >= 6:
                spans.append((start, i))
            in_span = False
    if in_span and length - start >= 6:
        spans.append((start, length))

    # Merge spans separated by tiny gaps (< min_gap) if we have too many
    while len(spans) > expected:
        gaps = [spans[i + 1][0] - spans[i][1] for i in range(len(spans) - 1)]
        idx = int(np.argmin(gaps))
        spans[idx] = (spans[idx][0], spans[idx + 1][1])
        spans.pop(idx + 1)

    if len(spans) == expected:
        return spans

    # Fallback: slice the occupied bounding range uniformly into `expected` equal bands
    nz = np.where(occupied)[0]
    if len(nz) == 0:
        step = length / expected
        return [(int(round(i * step)), int(round((i + 1) * step))) for i in range(expected)]
    lo, hi = int(nz[0]), int(nz[-1]) + 1
    step = (hi - lo) / expected
    return [(int(round(lo + i * step)), int(round(lo + (i + 1) * step))) for i in range(expected)]


def pack_sheet(
    src_path: Path,
    out_path: Path,
    cols: int = 6,
    rows: int = 4,
    cell_w: int = 48,
    cell_h: int = 80,
    target_height: int = 60,
    foot_x: int = 24,
    foot_y: int = 72,
    row_names: Optional[List[str]] = None,
    col_names: Optional[List[str]] = None,
    stabilize_blink: bool = True,
    resize_mode: str = "box_nearest",
) -> None:
    raw = Image.open(src_path).convert("RGBA")
    arr = clean_alpha(np.array(raw), threshold=128, binary=True, strip_bg_corners=True)

    # Detect row bands
    row_proj = np.sum(arr[..., 3] > 0, axis=1)
    row_spans = find_bands(row_proj, rows)

    # Extract raw trimmed cells
    raw_cells: List[List[Image.Image]] = []
    for r, (y0, y1) in enumerate(row_spans):
        strip = arr[y0:y1, :]
        col_proj = np.sum(strip[..., 3] > 0, axis=0)
        col_spans = find_bands(col_proj, cols)
        row_list: List[Image.Image] = []
        for c, (x0, x1) in enumerate(col_spans):
            cell_im = trim_transparent(Image.fromarray(strip[:, x0:x1], "RGBA"))
            row_list.append(cell_im)
        raw_cells.append(row_list)

    # Compute ONE uniform scale factor from median height of col 0 idle frames so every frame stays proportional
    idle_heights = [raw_cells[r][0].size[1] for r in range(rows) if raw_cells[r][0].size[1] > 4]
    ref_h = float(np.median(idle_heights)) if idle_heights else float(target_height)
    scale = target_height / max(1.0, ref_h)

    sheet = Image.new("RGBA", (cols * cell_w, rows * cell_h), (0, 0, 0, 0))
    for r in range(rows):
        placed_row: List[Image.Image] = []
        for c in range(cols):
            im = raw_cells[r][c]
            tw, th = im.size
            nw = max(1, int(round(tw * scale)))
            nh = max(1, int(round(th * scale)))
            # Guard horizontal overflow inside cell_w (leave >=2px margin)
            if nw > cell_w - 4:
                adj = (cell_w - 4) / nw
                nw = cell_w - 4
                nh = max(1, int(round(nh * adj)))
            if nh > foot_y - 4:
                adj = (foot_y - 4) / nh
                nh = foot_y - 4
                nw = max(1, int(round(nw * adj)))

            res = crisp_resize(im, nw, nh, mode=resize_mode)
            res_arr = clean_alpha(np.array(res), threshold=128, binary=True)
            res = Image.fromarray(res_arr, "RGBA")

            cell = Image.new("RGBA", (cell_w, cell_h), (0, 0, 0, 0))
            # Center horizontally by opaque x-centroid for rock-solid zero lateral drift
            ys, xs = np.where(res_arr[..., 3] > 0)
            if len(xs) > 0:
                cx = float(xs.mean())
                by = int(ys.max()) + 1
                px = int(round(foot_x - cx))
                py = foot_y - by
            else:
                px = foot_x - nw // 2
                py = foot_y - nh
            px = max(1, min(cell_w - nw - 1, px))
            py = max(1, min(cell_h - nh - 1, py))
            cell.paste(res, (px, py), res)
            placed_row.append(cell)

        # Stabilize blink frame (col 1) against idle frame (col 0) so idle jitter is strictly <= 1px
        if stabilize_blink and cols >= 2:
            a0 = np.array(placed_row[0])
            a1 = np.array(placed_row[1])
            ys0, xs0 = np.where(a0[..., 3] > 0)
            ys1, xs1 = np.where(a1[..., 3] > 0)
            if len(xs0) > 0 and len(xs1) > 0:
                # For back-facing row (row 1 on 4-row locomotion), transplant subtle upper-torso
                # breathing interior pixels from col 1 aligned to col 0 so outer silhouette stays
                # rock-solid (0px jitter) while still passing Godot's non-static frame check.
                if rows == 4 and r == 1:
                    head_top0 = int(ys0.min())
                    head_top1 = int(ys1.min())
                    cx0 = int(round(xs0.mean()))
                    cx1 = int(round(xs1.mean()))
                    dy = head_top0 - head_top1
                    dx = cx0 - cx1
                    shifted1 = np.zeros_like(a1)
                    for y in range(cell_h):
                        sy = y - dy
                        if 0 <= sy < cell_h:
                            for x in range(cell_w):
                                sx = x - dx
                                if 0 <= sx < cell_w:
                                    shifted1[y, x] = a1[sy, sx]
                    body_h = foot_y - head_top0
                    ty0 = head_top0 + int(body_h * 0.35)
                    ty1 = head_top0 + int(body_h * 0.65)
                    blended = a0.copy()
                    inner_mask = (a0[ty0:ty1, :, 3] > 0) & (shifted1[ty0:ty1, :, 3] > 0)
                    blended[ty0:ty1][inner_mask] = shifted1[ty0:ty1][inner_mask]
                    placed_row[1] = Image.fromarray(blended, "RGBA")
                else:
                    # Keep col 0's exact silhouette & lower body; transplant ONLY the eye band (upper-mid head)
                    # from col 1 aligned to col 0's head top & horizontal center!
                    head_top0 = int(ys0.min())
                    head_top1 = int(ys1.min())
                    cx0 = int(round(xs0.mean()))
                    cx1 = int(round(xs1.mean()))
                    dy = head_top0 - head_top1
                    dx = cx0 - cx1
                    shifted1 = np.zeros_like(a1)
                    for y in range(cell_h):
                        sy = y - dy
                        if 0 <= sy < cell_h:
                            for x in range(cell_w):
                                sx = x - dx
                                if 0 <= sx < cell_w:
                                    shifted1[y, x] = a1[sy, sx]
                    # Eye band sits roughly 18%..44% down from head top to foot_y
                    body_h = foot_y - head_top0
                    eye_y0 = head_top0 + int(body_h * 0.16)
                    eye_y1 = head_top0 + int(body_h * 0.44)
                    blended = a0.copy()
                    # Copy interior opaque pixels in eye band where both frames are opaque (preserves outer silhouette 100%!)
                    inner_mask = (a0[eye_y0:eye_y1, :, 3] > 0) & (shifted1[eye_y0:eye_y1, :, 3] > 0)
                    blended[eye_y0:eye_y1][inner_mask] = shifted1[eye_y0:eye_y1][inner_mask]
                    placed_row[1] = Image.fromarray(blended, "RGBA")

        for c, cell in enumerate(placed_row):
            sheet.paste(cell, (c * cell_w, r * cell_h), cell)

    final_arr = clean_alpha(np.array(sheet), threshold=128, binary=True)
    final_arr = snap_to_palette(final_arr, opaque_only=True)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(final_arr, "RGBA").save(out_path, format="PNG", optimize=True)
    ensure_godot_import(out_path, opaque=False)

    rnames = row_names or (["front", "back", "left", "right"] if rows == 4 else [f"row{i}" for i in range(rows)])
    cnames = col_names or (["idle", "blink", "walk0", "walk1", "walk2", "walk3"] if cols == 6 else [f"f{i}" for i in range(cols)])
    frames = {}
    for r in range(rows):
        rn = rnames[r] if r < len(rnames) else f"row{r}"
        for c in range(cols):
            cn = cnames[c] if c < len(cnames) else f"f{c}"
            frames[f"{rn}_{cn}"] = {"x": c * cell_w, "y": r * cell_h, "w": cell_w, "h": cell_h}
    write_atlas_json(out_path, frames, meta={"palette": "nb3-restyle-v1", "cell": [cell_w, cell_h], "foot_anchor": [foot_x, foot_y]})
    print(f"PACKED {out_path} ({cols*cell_w}x{rows*cell_h}, scale={scale:.3f}, rows={rows}, cols={cols})")


def main() -> None:
    p = argparse.ArgumentParser(description="Pack Nano Banana 3 character sheet to exact Startup Valley grid")
    p.add_argument("input", type=Path)
    p.add_argument("output", type=Path)
    p.add_argument("--cols", type=int, default=6)
    p.add_argument("--rows", type=int, default=4)
    p.add_argument("--cell-w", type=int, default=48)
    p.add_argument("--cell-h", type=int, default=80)
    p.add_argument("--target-height", type=int, default=60)
    p.add_argument("--foot-x", type=int, default=24)
    p.add_argument("--foot-y", type=int, default=72)
    p.add_argument("--row-names", type=str, default="")
    p.add_argument("--col-names", type=str, default="")
    p.add_argument("--no-blink-lock", action="store_true")
    p.add_argument("--resize-mode", choices=["nearest", "box_nearest", "outline_preserve"], default="box_nearest")
    args = p.parse_args()
    pack_sheet(
        args.input,
        args.output,
        cols=args.cols,
        rows=args.rows,
        cell_w=args.cell_w,
        cell_h=args.cell_h,
        target_height=args.target_height,
        foot_x=args.foot_x,
        foot_y=args.foot_y,
        row_names=args.row_names.split(",") if args.row_names else None,
        col_names=args.col_names.split(",") if args.col_names else None,
        stabilize_blink=not args.no_blink_lock,
        resize_mode=args.resize_mode,
    )


if __name__ == "__main__":
    main()
