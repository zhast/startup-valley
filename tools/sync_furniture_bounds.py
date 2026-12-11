#!/usr/bin/env python3
"""
Synchronize measured `content_bounds` and `visual_bounds` in `game/data/furniture_catalog.json`
and `game/data/furnishing_catalog.json` to match updated Nano Banana 3 runtime art layers.
Follows exact `OfficeLayout` validation math (`game/world/office_layout.gd` lines 632-641).
"""

import json
from pathlib import Path
import numpy as np
from PIL import Image

GAME_ROOT = Path("game")
CACHE = {}


def load_alpha(res_path: str) -> np.ndarray:
    if res_path not in CACHE:
        rel = res_path.replace("res://", "")
        im = Image.open(GAME_ROOT / rel).convert("RGBA")
        CACHE[res_path] = np.array(im)[..., 3]
    return CACHE[res_path]


def measured_ink(layer: dict):
    alpha = load_alpha(layer["art"])
    rx, ry, rw, rh = [int(v) for v in layer["region"]]
    sub = alpha[ry : ry + rh, rx : rx + rw]
    ys, xs = np.where(sub > 0)
    if len(xs) == 0:
        return None
    x0, y0 = int(xs.min()), int(ys.min())
    x1, y1 = int(xs.max()) + 1, int(ys.max()) + 1
    return [x0, y0, x1 - x0, y1 - y0]


def sync_catalog(path: Path) -> int:
    data = json.loads(path.read_text(encoding="utf-8"))
    root = data.get("furniture", data.get("catalog", data))
    changed = 0
    for kind, item in root.items():
        if not isinstance(item, dict):
            continue
        profiles = item.get("facing_profiles", {})
        if not isinstance(profiles, dict):
            continue
        for facing, prof in profiles.items():
            if not isinstance(prof, dict) or "render_layers" not in prof:
                continue
            ux0, uy0, ux1, uy1 = None, None, None, None
            for layer in prof["render_layers"]:
                ink = measured_ink(layer)
                if "content_bounds" in layer:
                    new_cb = ink if ink is not None else [0, 0, 0, 0]
                    if layer["content_bounds"] != new_cb:
                        layer["content_bounds"] = new_cb
                        changed += 1
                    content = new_cb
                else:
                    content = ink if ink is not None else [0, 0, 0, 0]
                if content[2] > 0 and content[3] > 0:
                    rx, ry, rw, rh = [int(v) for v in layer["region"]]
                    ox, oy = [int(v) for v in layer["offset"]]
                    dest_x = ox - rw // 2
                    dest_y = oy - rh // 2
                    px0 = dest_x + content[0]
                    py0 = dest_y + content[1]
                    px1 = px0 + content[2]
                    py1 = py0 + content[3]
                    if ux0 is None:
                        ux0, uy0, ux1, uy1 = px0, py0, px1, py1
                    else:
                        ux0 = min(ux0, px0)
                        uy0 = min(uy0, py0)
                        ux1 = max(ux1, px1)
                        uy1 = max(uy1, py1)
            if ux0 is not None and "visual_bounds" in prof:
                new_vb = [int(ux0), int(uy0), int(ux1 - ux0), int(uy1 - uy0)]
                if prof["visual_bounds"] != new_vb:
                    prof["visual_bounds"] = new_vb
                    changed += 1
                if "hit_bounds" in prof and isinstance(prof["hit_bounds"], list) and len(prof["hit_bounds"]) == 4:
                    hx, hy, hw, hh = [int(v) for v in prof["hit_bounds"]]
                    hx0 = max(int(ux0), hx)
                    hy0 = max(int(uy0), hy)
                    hx1 = min(int(ux1), hx + hw)
                    hy1 = min(int(uy1), hy + hh)
                    if hx1 <= hx0 or hy1 <= hy0:
                        new_hb = new_vb
                    else:
                        new_hb = [hx0, hy0, hx1 - hx0, hy1 - hy0]
                    if prof["hit_bounds"] != new_hb:
                        prof["hit_bounds"] = new_hb
                        changed += 1
    if changed:
        path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print(f"Synced {path}: {changed} field updates")
    return changed


if __name__ == "__main__":
    sync_catalog(Path("game/data/furniture_catalog.json"))
    sync_catalog(Path("game/data/furnishing_catalog.json"))
