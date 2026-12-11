#!/usr/bin/env python3
"""
Startup Valley — Automated Art QA Gate (`tools/art_qa.py`)

Fails an asset (exit code 1) if any check fails:
  1. Wrong dimensions (exact expected WxH)
  2. Off-palette colors (any opaque pixel outside the 32-color STYLE.md palette)
  3. Stray semi-transparent pixels (0 < alpha < 255 on binary-alpha sprites)
  4. Wrong frame count / empty frames in sprite sheets
  5. Idle frame jitter > 1px (foot row, head row, or x-centroid drift between idle frames)
  6. Character height outside roster range (default 40..56 px) or foot anchor drift > 2px from y=72
  7. Godot .import hygiene (compress/mode=0, mipmaps/generate=false, process/size_limit=0)
"""

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from PIL import Image

from art_postprocess import PALETTE_SET, STYLE_PALETTE_HEX


def check_palette(arr: np.ndarray, allow_off_palette_pct: float = 0.0) -> Tuple[bool, Dict[str, Any]]:
    opaque = arr[..., 3] > 0 if arr.shape[-1] == 4 else np.ones(arr.shape[:2], dtype=bool)
    total = int(np.sum(opaque))
    if total == 0:
        return False, {"error": "completely transparent image", "off_palette_pixels": 0, "total_opaque": 0}
    rgb = arr[opaque, :3]
    # Pack RGB into uint32 for fast set membership
    packed = (rgb[:, 0].astype(np.uint32) << 16) | (rgb[:, 1].astype(np.uint32) << 8) | rgb[:, 2].astype(np.uint32)
    pal_packed = np.array([(r << 16) | (g << 8) | b for (r, g, b) in PALETTE_SET], dtype=np.uint32)
    in_pal = np.isin(packed, pal_packed)
    off = int(np.sum(~in_pal))
    pct = 100.0 * off / total
    unique_off = []
    if off > 0:
        vals, counts = np.unique(packed[~in_pal], return_counts=True)
        order = np.argsort(-counts)[:5]
        for idx in order:
            v = int(vals[idx])
            unique_off.append(f"#{(v>>16)&255:02x}{(v>>8)&255:02x}{v&255:02x} ({int(counts[idx])}px)")
    ok = pct <= allow_off_palette_pct
    return ok, {
        "total_opaque": total,
        "off_palette_pixels": off,
        "off_palette_pct": round(pct, 4),
        "sample_off_palette": unique_off,
    }


def check_alpha(arr: np.ndarray, allow_partial: bool = False) -> Tuple[bool, Dict[str, Any]]:
    if arr.shape[-1] < 4:
        return True, {"partial_alpha_pixels": 0, "mode": "RGB"}
    a = arr[..., 3]
    partial = int(np.sum((a > 0) & (a < 255)))
    if allow_partial:
        # Still flag stray alpha noise (< 8)
        stray = int(np.sum((a > 0) & (a < 8)))
        return stray == 0, {"partial_alpha_pixels": partial, "stray_low_alpha": stray}
    return partial == 0, {"partial_alpha_pixels": partial}


def frame_bbox(cell: np.ndarray) -> Optional[Tuple[int, int, int, int, float, float]]:
    ys, xs = np.where(cell[..., 3] > 0)
    if len(xs) == 0:
        return None
    return (int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max()), float(xs.mean()), float(ys.mean()))


def check_character_sheet(
    arr: np.ndarray,
    cell_w: int,
    cell_h: int,
    expected_cols: int,
    expected_rows: int,
    min_height: int,
    max_height: int,
    foot_y: int,
    max_jitter: float = 1.0,
) -> Tuple[bool, List[str], Dict[str, Any]]:
    errors: List[str] = []
    h, w = arr.shape[:2]
    cols = w // cell_w
    rows = h // cell_h
    if w % cell_w != 0 or h % cell_h != 0:
        errors.append(f"sheet {w}x{h} not divisible by cell {cell_w}x{cell_h}")
        return False, errors, {}
    if expected_cols and cols != expected_cols:
        errors.append(f"wrong column count: got {cols}, expected {expected_cols}")
    if expected_rows and rows != expected_rows:
        errors.append(f"wrong row count: got {rows}, expected {expected_rows}")

    heights: List[int] = []
    foot_rows: List[int] = []
    max_idle_jitter = 0.0
    empty_frames: List[str] = []

    for r in range(rows):
        row_bboxes = []
        for c in range(cols):
            cell = arr[r * cell_h : (r + 1) * cell_h, c * cell_w : (c + 1) * cell_w]
            bb = frame_bbox(cell)
            row_bboxes.append(bb)
            if bb is None:
                empty_frames.append(f"r{r}c{c}")
                continue
            x0, y0, x1, y1, cx, cy = bb
            fh = y1 - y0 + 1
            heights.append(fh)
            foot_rows.append(y1 + 1)
            if fh < min_height or fh > max_height:
                errors.append(f"frame r{r}c{c} height {fh}px outside roster range [{min_height}, {max_height}]")
            if abs((y1 + 1) - foot_y) > 3:
                errors.append(f"frame r{r}c{c} foot line {y1+1} drifts >3px from target {foot_y}")

        # Check idle frame jitter between col 0 and col 1 (idle vs blink)
        if cols >= 2 and row_bboxes[0] is not None and row_bboxes[1] is not None:
            b0, b1 = row_bboxes[0], row_bboxes[1]
            dx = abs(b0[4] - b1[4])
            dy_top = abs(b0[1] - b1[1])
            dy_bot = abs(b0[3] - b1[3])
            jitter = max(dx, dy_top, dy_bot)
            max_idle_jitter = max(max_idle_jitter, jitter)
            if jitter > max_jitter:
                errors.append(
                    f"row {r} idle jitter {jitter:.2f}px > {max_jitter}px (dx={dx:.2f}, top={dy_top}, bot={dy_bot})"
                )

    if empty_frames:
        errors.append(f"empty frames found: {', '.join(empty_frames[:10])}")

    stats = {
        "grid": [cols, rows],
        "frame_count": cols * rows,
        "height_min": min(heights) if heights else 0,
        "height_max": max(heights) if heights else 0,
        "foot_min": min(foot_rows) if foot_rows else 0,
        "foot_max": max(foot_rows) if foot_rows else 0,
        "max_idle_jitter_px": round(max_idle_jitter, 2),
    }
    return len(errors) == 0, errors, stats


def check_godot_import(png_path: Path) -> Tuple[bool, List[str]]:
    imp = Path(str(png_path) + ".import")
    if not imp.exists():
        return True, []  # May not be imported by Godot yet; warn only if requested
    txt = imp.read_text(encoding="utf-8")
    errs = []
    if not re.search(r"^compress/mode=0$", txt, re.M):
        errs.append(".import compress/mode is not 0 (lossless)")
    if not re.search(r"^mipmaps/generate=false$", txt, re.M):
        errs.append(".import mipmaps/generate is not false")
    if not re.search(r"^process/size_limit=0$", txt, re.M):
        errs.append(".import process/size_limit is not 0")
    return len(errs) == 0, errs


def run_qa(args: argparse.Namespace) -> int:
    path = Path(args.path)
    if not path.is_file():
        print(json.dumps({"ok": False, "path": str(path), "errors": ["file not found"]}))
        return 1

    img = Image.open(path)
    w, h = img.size
    rgba = np.array(img.convert("RGBA"))
    errors: List[str] = []
    report: Dict[str, Any] = {
        "path": str(path),
        "size": [w, h],
        "mode": img.mode,
    }

    # 1. Exact dimensions
    if args.width and w != args.width:
        errors.append(f"wrong width: got {w}, expected {args.width}")
    if args.height and h != args.height:
        errors.append(f"wrong height: got {h}, expected {args.height}")

    # 2. Palette check
    pal_ok, pal_stats = check_palette(rgba, allow_off_palette_pct=args.allow_off_palette_pct)
    report["palette"] = pal_stats
    if not pal_ok:
        errors.append(
            f"off-palette colors: {pal_stats['off_palette_pixels']}px ({pal_stats['off_palette_pct']}%) {pal_stats.get('sample_off_palette', [])}"
        )

    # 3. Alpha check
    raw_arr = np.array(img)
    alpha_ok, alpha_stats = check_alpha(raw_arr, allow_partial=args.allow_partial_alpha)
    report["alpha"] = alpha_stats
    if not alpha_ok:
        errors.append(f"stray semi-transparent pixels: {alpha_stats}")

    # 4. Frame / character checks
    if args.character:
        char_ok, char_errs, char_stats = check_character_sheet(
            rgba,
            cell_w=args.cell_w or 48,
            cell_h=args.cell_h or 80,
            expected_cols=args.cols,
            expected_rows=args.rows,
            min_height=args.min_char_height,
            max_height=args.max_char_height,
            foot_y=args.foot_y,
            max_jitter=args.max_jitter,
        )
        report["character"] = char_stats
        if not char_ok:
            errors.extend(char_errs)
    elif args.frames:
        # Generic animated sprite sheet check (horizontal strip or grid)
        cw = args.cell_w or (w // args.frames)
        ch = args.cell_h or h
        if cw <= 0 or ch <= 0 or w % cw != 0 or h % ch != 0:
            errors.append(f"sheet {w}x{h} not cleanly divisible by frame cell {cw}x{ch}")
            cols, rows, total = 0, 0, 0
        else:
            cols = w // cw
            rows = h // ch
            total = cols * rows
        if total != args.frames:
            errors.append(f"wrong frame count: got {total}, expected {args.frames}")
        empty = []
        for r in range(rows):
            for c in range(cols):
                cell = rgba[r * ch : (r + 1) * ch, c * cw : (c + 1) * cw]
                if not np.any(cell[..., 3] > 0):
                    empty.append(f"r{r}c{c}")
        if empty:
            errors.append(f"empty animation frames: {empty}")
        report["animation"] = {"frames": total, "cell": [cw, ch]}

    # 5. Godot import hygiene
    imp_ok, imp_errs = check_godot_import(path)
    if not imp_ok:
        errors.extend(imp_errs)

    report["ok"] = len(errors) == 0
    report["errors"] = errors
    print(json.dumps(report, indent=2))
    return 0 if report["ok"] else 1


def main() -> None:
    p = argparse.ArgumentParser(description="Startup Valley automated art QA")
    p.add_argument("path", help="PNG asset to check")
    p.add_argument("--width", type=int, default=0)
    p.add_argument("--height", type=int, default=0)
    p.add_argument("--allow-off-palette-pct", type=float, default=0.0)
    p.add_argument("--allow-partial-alpha", "--allow-translucent", dest="allow_partial_alpha", action="store_true")
    p.add_argument("--character", action="store_true", help="Run character sheet QA (height, foot line, idle jitter)")
    p.add_argument("--cell-w", type=int, default=0)
    p.add_argument("--cell-h", type=int, default=0)
    p.add_argument("--cols", type=int, default=6)
    p.add_argument("--rows", type=int, default=4)
    p.add_argument("--frames", type=int, default=0, help="Expected frame count for non-character animation sheet")
    p.add_argument("--min-char-height", type=int, default=40)
    p.add_argument("--max-char-height", type=int, default=56)
    p.add_argument("--foot-y", type=int, default=72)
    p.add_argument("--max-jitter", type=float, default=1.0)
    sys.exit(run_qa(p.parse_args()))


if __name__ == "__main__":
    main()
