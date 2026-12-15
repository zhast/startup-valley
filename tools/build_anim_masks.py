#!/usr/bin/env python3
"""
Generates crisp 640x360 pixel-exact animation masks (`anim_mask.png`) for all 5
Kamakura Seaside Studio dioramas using tight polygon ROIs + HSV/RGB segmentation:

  - Red channel   (R): Foliage & Cloth Wind Sway (0 = anchored, 1..255 = sway weight)
      Coastal pines, autumn red/gold maples, bamboo groves, potted veranda bamboo,
      Enoshima Game Shop noren curtains, coffee/taiyaki awnings, expo hanging banners,
      and shrine omikuji wish slips.
  - Green channel (G): Animated Ocean Surf & Koi Pond Water
      ~148 = open turquoise ocean / koi pond water (wave ripple + shimmer bands)
      ~248 = shoreline foam edge & breaking surf crests (1px foam crawl)
  - Blue channel  (B): Tidal Bob & Hanging Lantern Swing
      1..127   (96)           = moored wooden rowboats (1px vertical tidal bob)
      128..255 (152..255 grad) = hanging paper lanterns (1px horizontal pendulum swing)

Run with `--preview-dir <dir>` to emit 1280x360 overlay debug previews for visual QA.
"""

from __future__ import annotations

import argparse
from pathlib import Path
from typing import Iterable, Sequence

import numpy as np
from PIL import Image, ImageDraw

REPO = Path(__file__).resolve().parent.parent
DIORAMAS_DIR = REPO / "web" / "public" / "dioramas"
W, H = 640, 360


def rgb_to_hsv_np(rgb: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Vectorized RGB [0..255] -> H [0..360), S [0..1], V [0..1]."""
    arr = rgb.astype(np.float32) / 255.0
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    cmax = np.maximum(np.maximum(r, g), b)
    cmin = np.minimum(np.minimum(r, g), b)
    delta = cmax - cmin

    h = np.zeros_like(cmax)
    nz = delta > 1e-6
    rm = nz & (cmax == r)
    gm = nz & (cmax == g)
    bm = nz & (cmax == b)
    h[rm] = 60.0 * (((g[rm] - b[rm]) / delta[rm]) % 6.0)
    h[gm] = 60.0 * (((b[gm] - r[gm]) / delta[gm]) + 2.0)
    h[bm] = 60.0 * (((r[bm] - g[bm]) / delta[bm]) + 4.0)

    s = np.where(cmax > 1e-6, delta / np.maximum(cmax, 1e-6), 0.0)
    v = cmax
    return h, s, v


def poly_mask(points: Sequence[tuple[int, int]]) -> np.ndarray:
    im = Image.new("L", (W, H), 0)
    ImageDraw.Draw(im).polygon(points, fill=255)
    return np.array(im, dtype=np.uint8) > 0


def ellipse_mask(cx: int, cy: int, rx: int, ry: int) -> np.ndarray:
    im = Image.new("L", (W, H), 0)
    ImageDraw.Draw(im).ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=255)
    return np.array(im, dtype=np.uint8) > 0


def rect_mask(x0: int, y0: int, x1: int, y1: int) -> np.ndarray:
    m = np.zeros((H, W), dtype=bool)
    m[max(0, y0):min(H, y1), max(0, x0):min(W, x1)] = True
    return m


def dilate1(mask: np.ndarray) -> np.ndarray:
    p = np.pad(mask, 1, mode="constant", constant_values=False)
    return p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]


def remove_isolated(mask: np.ndarray) -> np.ndarray:
    p = np.pad(mask.astype(np.uint8), 1, mode="constant", constant_values=0)
    nbrs = (
        p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]
        + p[:-2, :-2] + p[:-2, 2:] + p[2:, :-2] + p[2:, 2:]
    )
    return mask & (nbrs >= 2)


def vertical_gradient(y_anchor: float, y_tip: float, lo: float = 0.0, hi: float = 1.0) -> np.ndarray:
    yy = np.arange(H, dtype=np.float32)[:, None]
    denom = (y_tip - y_anchor) if abs(y_tip - y_anchor) > 1e-3 else 1.0
    t = np.clip((yy - y_anchor) / denom, 0.0, 1.0)
    return np.broadcast_to(lo + (hi - lo) * t, (H, W)).copy()


def horizontal_gradient(x_anchor: float, x_tip: float, lo: float = 0.0, hi: float = 1.0) -> np.ndarray:
    xx = np.arange(W, dtype=np.float32)[None, :]
    denom = (x_tip - x_anchor) if abs(x_tip - x_anchor) > 1e-3 else 1.0
    t = np.clip((xx - x_anchor) / denom, 0.0, 1.0)
    return np.broadcast_to(lo + (hi - lo) * t, (H, W)).copy()


def is_pine_foliage(h: np.ndarray, s: np.ndarray, v: np.ndarray, rgb: np.ndarray) -> np.ndarray:
    """Rich deep/mid pine & bush green (strictly excludes pale yellow-tan ground grass & wood)."""
    r = rgb[..., 0].astype(np.int16)
    g = rgb[..., 1].astype(np.int16)
    b = rgb[..., 2].astype(np.int16)
    return (
        (h >= 78.0)
        & (h <= 156.0)
        & (s >= 0.28)
        & (v >= 0.13)
        & (g >= r + 6)
        & (g >= b + 6)
    )


def is_bamboo_foliage(h: np.ndarray, s: np.ndarray, v: np.ndarray, rgb: np.ndarray) -> np.ndarray:
    """Bamboo culms and bright chartreuse/emerald bamboo leaves."""
    r = rgb[..., 0].astype(np.int16)
    g = rgb[..., 1].astype(np.int16)
    b = rgb[..., 2].astype(np.int16)
    return (
        (h >= 66.0)
        & (h <= 152.0)
        & (s >= 0.24)
        & (v >= 0.16)
        & (g >= r - 2)
        & (g >= b + 8)
    )


def is_red_maple(h: np.ndarray, s: np.ndarray, v: np.ndarray, rgb: np.ndarray) -> np.ndarray:
    """Vibrant crimson/vermilion autumn maple leaves (excludes warm shoji paper & brown wood)."""
    r = rgb[..., 0].astype(np.int16)
    g = rgb[..., 1].astype(np.int16)
    b = rgb[..., 2].astype(np.int16)
    return (
        ((h <= 30.0) | (h >= 344.0))
        & (s >= 0.50)
        & (v >= 0.30)
        & (r >= g + 34)
        & (r >= b + 62)
    )


def is_gold_maple(h: np.ndarray, s: np.ndarray, v: np.ndarray, rgb: np.ndarray) -> np.ndarray:
    """Bright golden-amber autumn maple leaves (strictly excludes duller wood floor planks)."""
    r = rgb[..., 0].astype(np.int16)
    g = rgb[..., 1].astype(np.int16)
    b = rgb[..., 2].astype(np.int16)
    return (
        (h >= 24.0)
        & (h <= 52.0)
        & (s >= 0.54)
        & (v >= 0.48)
        & (r >= b + 82)
        & (g >= b + 40)
    )


def is_ocean_water(h: np.ndarray, s: np.ndarray, v: np.ndarray, rgb: np.ndarray) -> np.ndarray:
    r = rgb[..., 0].astype(np.int16)
    g = rgb[..., 1].astype(np.int16)
    b = rgb[..., 2].astype(np.int16)
    return (
        (h >= 152.0)
        & (h <= 222.0)
        & (s >= 0.15)
        & (v >= 0.20)
        & (b >= r + 6)
        & (g >= r + 4)
    )


def is_surf_foam(h: np.ndarray, s: np.ndarray, v: np.ndarray, rgb: np.ndarray, water_near: np.ndarray) -> np.ndarray:
    r = rgb[..., 0].astype(np.int16)
    g = rgb[..., 1].astype(np.int16)
    b = rgb[..., 2].astype(np.int16)
    bright_cool = (v >= 0.72) & (s <= 0.34) & (b >= r - 22) & (g >= r - 10)
    return bright_cool & water_near


def paint_foliage_roi(
    r_chan: np.ndarray,
    roi: np.ndarray,
    color_mask: np.ndarray,
    y_anchor: float,
    y_tip: float,
    min_w: float = 0.20,
    max_w: float = 1.0,
) -> None:
    sel = remove_isolated(roi & color_mask)
    grad = vertical_gradient(y_anchor, y_tip, min_w, max_w)
    vals = np.where(sel, np.clip(grad * 255.0, 0, 255), 0).astype(np.uint8)
    np.maximum(r_chan, vals, out=r_chan)


def paint_water_roi(
    g_chan: np.ndarray,
    roi: np.ndarray,
    h: np.ndarray,
    s: np.ndarray,
    v: np.ndarray,
    rgb: np.ndarray,
    open_val: int = 148,
    foam_val: int = 248,
) -> None:
    water = remove_isolated(roi & is_ocean_water(h, s, v, rgb))
    near_water = water
    for _ in range(5):
        near_water = dilate1(near_water)
    foam = remove_isolated(roi & is_surf_foam(h, s, v, rgb, near_water))
    g_out = np.zeros((H, W), dtype=np.uint8)
    g_out[water] = open_val
    g_out[foam] = foam_val
    np.maximum(g_chan, g_out, out=g_chan)


def paint_lanterns(
    b_chan: np.ndarray,
    centers: Iterable[tuple[int, int, int, int]],
    h: np.ndarray,
    s: np.ndarray,
    v: np.ndarray,
    rgb: np.ndarray,
) -> None:
    """
    Masks ONLY the glowing oval paper lantern bodies using (cx, cy, rx, ry) ellipses
    intersected with bright cream-yellow or glowing orange-red lantern pixels —
    guaranteed ZERO wood-plank bleed!
    """
    r = rgb[..., 0].astype(np.int16)
    g = rgb[..., 1].astype(np.int16)
    b = rgb[..., 2].astype(np.int16)
    # Bright glowing cream/warm-white lantern OR vivid glowing orange-red festival lantern
    bright_cream = (v >= 0.78) & (r >= 200) & (g >= 170) & (b >= 100)
    bright_orange = (v >= 0.72) & (r >= 205) & (g >= 95) & (r >= b + 75) & (s >= 0.45) & (h <= 46.0)
    glow = bright_cream | bright_orange

    for cx, cy, rx, ry in centers:
        roi = ellipse_mask(cx, cy, rx, ry)
        body = remove_isolated(roi & glow)
        # Fill 1px dark cap/rim strictly inside the tight oval
        body = roi & dilate1(body)
        if not np.any(body):
            continue
        ys = np.where(body)[0]
        top_y = float(ys.min())
        bot_y = float(ys.max())
        grad = vertical_gradient(top_y, bot_y, 152.0 / 255.0, 1.0)
        vals = np.where(body, np.clip(grad * 255.0, 152, 255), 0).astype(np.uint8)
        np.maximum(b_chan, vals, out=b_chan)


def paint_boat(
    b_chan: np.ndarray,
    g_chan: np.ndarray,
    poly: Sequence[tuple[int, int]],
    h: np.ndarray,
    s: np.ndarray,
    v: np.ndarray,
    rgb: np.ndarray,
) -> None:
    roi = poly_mask(poly)
    water = is_ocean_water(h, s, v, rgb)
    r = rgb[..., 0].astype(np.int16)
    g = rgb[..., 1].astype(np.int16)
    b = rgb[..., 2].astype(np.int16)
    # Cedar/walnut wooden boat hull & gunwales (strictly excludes bright pale beach sand & turquoise water!)
    pale_sand = (v >= 0.72) & (r >= 185) & (g >= 152) & (b >= 96)
    boat_wood = remove_isolated(roi & (~water) & (~pale_sand) & ((r >= b + 8) | (v <= 0.34)))
    g_chan[boat_wood] = 0
    b_chan[boat_wood] = 96


def build_tier1_seaside_studio(rgb: np.ndarray, h: np.ndarray, s: np.ndarray, v: np.ndarray) -> np.ndarray:
    r_ch = np.zeros((H, W), dtype=np.uint8)
    g_ch = np.zeros((H, W), dtype=np.uint8)
    b_ch = np.zeros((H, W), dtype=np.uint8)
    pine = is_pine_foliage(h, s, v, rgb)
    bamboo = is_bamboo_foliage(h, s, v, rgb)
    maple = is_red_maple(h, s, v, rgb)

    # Ocean surf (top-left bay, cleanly excluding ONLY the rowboat hull!)
    ocean_roi = poly_mask([(0, 0), (368, 0), (332, 34), (242, 48), (195, 72), (110, 88), (34, 124), (0, 128)])
    boat_poly = [(242, 10), (274, 14), (320, 38), (312, 58), (276, 52), (246, 32)]
    boat_excl = poly_mask(boat_poly)
    paint_water_roi(g_ch, ocean_roi & (~boat_excl), h, s, v, rgb)
    # Coastal wooden rowboat -> Blue channel 1px tidal bob!
    paint_boat(b_ch, g_ch, boat_poly, h, s, v, rgb)

    # Tiny garden pond edge bottom-right corner
    paint_water_roi(g_ch, rect_mask(614, 234, 640, 266), h, s, v, rgb, open_val=136, foam_val=200)

    # Exclude studio deck railings from pine masks so wood railings never sway
    deck_railing_excl = poly_mask([
        (124, 212), (254, 148), (264, 198), (362, 314), (496, 250), (640, 316),
        (640, 360), (528, 360), (494, 276), (362, 336), (124, 240),
    ])

    # Coastal pine canopies (anchored near trunks, swaying on canopies)
    paint_foliage_roi(r_ch, rect_mask(0, 256, 114, 358), pine, y_anchor=356, y_tip=266, min_w=0.22, max_w=0.95)
    paint_foliage_roi(r_ch, rect_mask(52, 130, 198, 236) & (~deck_railing_excl), pine, y_anchor=230, y_tip=134, min_w=0.22, max_w=0.95)
    paint_foliage_roi(r_ch, rect_mask(154, 92, 260, 158) & (~deck_railing_excl), pine, y_anchor=158, y_tip=96, min_w=0.22, max_w=0.95)
    paint_foliage_roi(r_ch, rect_mask(332, 0, 418, 42), pine, y_anchor=38, y_tip=2, min_w=0.28, max_w=0.95)
    paint_foliage_roi(r_ch, poly_mask([(228, 322), (326, 320), (336, 360), (226, 360)]), pine, y_anchor=360, y_tip=320, min_w=0.30, max_w=0.95)
    paint_foliage_roi(r_ch, poly_mask([(434, 318), (526, 314), (534, 360), (430, 360)]), pine, y_anchor=360, y_tip=316, min_w=0.30, max_w=0.95)
    paint_foliage_roi(r_ch, ellipse_mask(138, 304, 22, 18), pine, y_anchor=322, y_tip=288, min_w=0.22, max_w=0.72)

    # Potted veranda bamboos (anchored at ceramic pot rim, swaying at top leaves!)
    paint_foliage_roi(r_ch, rect_mask(252, 134, 284, 184), bamboo, y_anchor=184, y_tip=136, min_w=0.10, max_w=1.0)
    paint_foliage_roi(r_ch, rect_mask(342, 250, 382, 302), bamboo, y_anchor=302, y_tip=252, min_w=0.10, max_w=1.0)

    # Indoor right-side bonsai (subtle leaf rustle)
    paint_foliage_roi(r_ch, rect_mask(578, 146, 622, 192), pine, y_anchor=192, y_tip=148, min_w=0.15, max_w=0.65)

    # Top-right autumn red/orange maple tree
    maple_roi = poly_mask([(560, 0), (640, 0), (640, 94), (600, 94), (564, 58)])
    paint_foliage_roi(r_ch, maple_roi, maple, y_anchor=94, y_tip=8, min_w=0.28, max_w=1.0)

    return np.stack([r_ch, g_ch, b_ch], axis=-1)


def build_tier2_studio_loft(rgb: np.ndarray, h: np.ndarray, s: np.ndarray, v: np.ndarray) -> np.ndarray:
    r_ch = np.zeros((H, W), dtype=np.uint8)
    g_ch = np.zeros((H, W), dtype=np.uint8)
    b_ch = np.zeros((H, W), dtype=np.uint8)
    pine = is_pine_foliage(h, s, v, rgb)
    bamboo = is_bamboo_foliage(h, s, v, rgb)
    gold = is_gold_maple(h, s, v, rgb)

    # Ocean bay water (left side + bottom-left shoreline, excluding wooden pier!)
    ocean_top = poly_mask([(0, 0), (242, 0), (242, 60), (206, 108), (144, 152), (90, 210), (0, 250)])
    pier_excl = poly_mask([(64, 72), (104, 52), (208, 102), (170, 126)])
    ocean_bot = poly_mask([(0, 294), (96, 326), (112, 360), (0, 360)])
    paint_water_roi(g_ch, (ocean_top & (~pier_excl)) | ocean_bot, h, s, v, rgb)

    # Moored floating wooden rowboat next to the pier -> B channel tidal bob!
    paint_boat(b_ch, g_ch, [(34, 86), (102, 114), (92, 134), (42, 114)], h, s, v, rgb)

    # 4 Hanging paper lanterns -> tight oval B channel horizontal swing!
    paint_lanterns(
        b_ch,
        [
            (116, 135, 6, 9),   # upper pier railing post lantern
            (214, 122, 6, 9),   # veranda roof eave lantern
            (196, 286, 6, 9),   # lower stairs post lantern
            (476, 79, 6, 10),   # indoor tea-bar hanging lantern
        ],
        h, s, v, rgb,
    )

    # Coastal pines & bamboo groves
    paint_foliage_roi(r_ch, rect_mask(0, 152, 98, 232), pine, y_anchor=230, y_tip=154, min_w=0.22, max_w=0.95)
    paint_foliage_roi(r_ch, poly_mask([(332, 0), (402, 0), (370, 24), (332, 24)]), bamboo, y_anchor=24, y_tip=0, min_w=0.35, max_w=1.0)
    paint_foliage_roi(r_ch, poly_mask([(574, 0), (640, 0), (640, 58), (586, 46)]), pine, y_anchor=56, y_tip=2, min_w=0.25, max_w=0.95)
    paint_foliage_roi(r_ch, poly_mask([(560, 260), (620, 244), (640, 244), (640, 360), (558, 360)]), pine, y_anchor=356, y_tip=246, min_w=0.22, max_w=0.95)
    paint_foliage_roi(r_ch, ellipse_mask(518, 318, 20, 17), pine, y_anchor=336, y_tip=302, min_w=0.18, max_w=0.75)

    # Potted veranda bamboos (3 pots on decks + 2 indoor plants)
    paint_foliage_roi(r_ch, rect_mask(212, 134, 242, 176), bamboo, y_anchor=176, y_tip=136, min_w=0.10, max_w=1.0)
    paint_foliage_roi(r_ch, rect_mask(100, 220, 130, 258), bamboo, y_anchor=258, y_tip=222, min_w=0.10, max_w=1.0)
    paint_foliage_roi(r_ch, rect_mask(336, 200, 364, 240), bamboo, y_anchor=240, y_tip=202, min_w=0.10, max_w=1.0)
    paint_foliage_roi(r_ch, rect_mask(542, 134, 564, 162), pine, y_anchor=162, y_tip=136, min_w=0.14, max_w=0.68)
    paint_foliage_roi(r_ch, rect_mask(516, 248, 536, 272), pine, y_anchor=272, y_tip=250, min_w=0.14, max_w=0.68)

    # Golden autumn maple tree: STRICT contour matching loft_autumn_maple occluder so ZERO floor planks bleed!
    gold_canopy_roi = poly_mask([
        (414, 228), (446, 232), (468, 250), (476, 272), (464, 294),
        (434, 302), (398, 298), (376, 286), (374, 264), (390, 240),
    ])
    paint_foliage_roi(r_ch, gold_canopy_roi, gold, y_anchor=300, y_tip=230, min_w=0.22, max_w=1.0)

    return np.stack([r_ch, g_ch, b_ch], axis=-1)


def build_kamakura_town(rgb: np.ndarray, h: np.ndarray, s: np.ndarray, v: np.ndarray) -> np.ndarray:
    r_ch = np.zeros((H, W), dtype=np.uint8)
    g_ch = np.zeros((H, W), dtype=np.uint8)
    b_ch = np.zeros((H, W), dtype=np.uint8)
    pine = is_pine_foliage(h, s, v, rgb)
    maple = is_red_maple(h, s, v, rgb)

    # Ocean surf top-left & bottom-left around pier
    ocean_top = poly_mask([(0, 0), (242, 0), (195, 22), (124, 62), (50, 96), (0, 118)])
    ocean_bot = poly_mask([(0, 220), (88, 252), (112, 290), (280, 318), (310, 360), (0, 360)])
    pier_excl = poly_mask([(110, 250), (218, 214), (290, 246), (290, 312), (186, 354), (110, 314)])
    paint_water_roi(g_ch, ocean_top | (ocean_bot & (~pier_excl)), h, s, v, rgb)

    # Coastal wooden rowboat on Kamakura beach/tide -> Blue channel 1px tidal bob!
    paint_boat(b_ch, g_ch, [(126, 24), (160, 28), (204, 52), (196, 72), (156, 66), (128, 44)], h, s, v, rgb)

    # Coastal pines (strictly excluding water!)
    paint_foliage_roi(r_ch, poly_mask([(26, 126), (52, 88), (94, 76), (144, 96), (142, 134), (102, 148), (26, 148)]), pine, y_anchor=150, y_tip=78, min_w=0.22, max_w=0.95)
    paint_foliage_roi(r_ch, poly_mask([(224, 40), (244, 6), (314, 4), (312, 54), (224, 62)]), pine, y_anchor=60, y_tip=6, min_w=0.22, max_w=0.95)
    paint_foliage_roi(r_ch, poly_mask([(382, 326), (430, 272), (484, 274), (518, 322), (508, 354), (382, 354)]), pine, y_anchor=354, y_tip=274, min_w=0.22, max_w=0.95)
    paint_foliage_roi(r_ch, ellipse_mask(424, 176, 18, 14), pine, y_anchor=190, y_tip=162, min_w=0.16, max_w=0.65)
    paint_foliage_roi(r_ch, ellipse_mask(512, 148, 18, 13), pine, y_anchor=160, y_tip=136, min_w=0.16, max_w=0.65)
    paint_foliage_roi(r_ch, ellipse_mask(622, 184, 16, 14), pine, y_anchor=198, y_tip=170, min_w=0.16, max_w=0.65)

    # Autumn red/orange maples on right side (tightly contoured so ZERO shoji window pixels bleed!)
    paint_foliage_roi(r_ch, poly_mask([(408, 0), (470, 0), (466, 26), (414, 22)]), maple, y_anchor=26, y_tip=0, min_w=0.32, max_w=0.95)
    paint_foliage_roi(r_ch, poly_mask([(574, 0), (640, 0), (640, 82), (584, 78), (576, 40)]), maple, y_anchor=80, y_tip=4, min_w=0.26, max_w=1.0)
    # Mid maple canopy strictly inside the leafy crown (stops right before shoji wall on top-right!)
    paint_foliage_roi(
        r_ch,
        poly_mask([(470, 62), (512, 66), (538, 92), (536, 128), (500, 144), (454, 130), (446, 98)]),
        maple, y_anchor=144, y_tip=66, min_w=0.22, max_w=1.0,
    )
    paint_foliage_roi(
        r_ch,
        poly_mask([(612, 86), (640, 86), (640, 174), (602, 170), (588, 134)]),
        maple, y_anchor=170, y_tip=88, min_w=0.22, max_w=1.0,
    )

    # Enoshima Game Shop Noren curtains (hanging red & teal fabric panels!)
    xx = np.arange(W, dtype=np.float32)[None, :]
    yy = np.arange(H, dtype=np.float32)[:, None]
    noren_roi = poly_mask([(298, 82), (348, 105), (348, 126), (298, 103)])
    noren_cloth = noren_roi & (s >= 0.24) & (v >= 0.22)
    y_rod = 82.0 + (xx - 298.0) * (23.0 / 50.0)
    noren_t = np.clip((yy - y_rod) / 21.0, 0.0, 1.0)
    np.maximum(r_ch, np.where(noren_cloth, np.clip(noren_t * 255.0, 0, 255), 0).astype(np.uint8), out=r_ch)

    # Kamakura Coffee Stand striped green/white awning (lower scalloped cloth valence!)
    awning_roi = poly_mask([(146, 134), (224, 114), (225, 136), (150, 155), (118, 141), (118, 128)])
    awning_cloth = awning_roi & ((v >= 0.50) | ((h >= 70.0) & (h <= 165.0) & (s >= 0.18)))
    y_top_awning = np.where(xx < 150.0, 128.0 + (xx - 118.0) * 0.35, 136.0 - (xx - 150.0) * 0.27)
    awning_t = np.clip((yy - y_top_awning) / 18.0, 0.0, 1.0)
    np.maximum(r_ch, np.where(awning_cloth, np.clip(awning_t * 225.0, 0, 225), 0).astype(np.uint8), out=r_ch)

    # Coffee stand hanging paper lantern -> tight oval B channel swing!
    paint_lanterns(b_ch, [(221, 147, 7, 10)], h, s, v, rgb)

    return np.stack([r_ch, g_ch, b_ch], axis=-1)


def build_kamakura_shrine(rgb: np.ndarray, h: np.ndarray, s: np.ndarray, v: np.ndarray) -> np.ndarray:
    r_ch = np.zeros((H, W), dtype=np.uint8)
    g_ch = np.zeros((H, W), dtype=np.uint8)
    b_ch = np.zeros((H, W), dtype=np.uint8)
    pine = is_pine_foliage(h, s, v, rgb)
    bamboo = is_bamboo_foliage(h, s, v, rgb)

    # Coastal bay surf (left & bottom-left)
    ocean_top = poly_mask([(0, 0), (242, 0), (242, 62), (170, 122), (80, 146), (0, 152)])
    ocean_bot = poly_mask([(0, 216), (62, 240), (76, 360), (0, 360)])
    paint_water_roi(g_ch, ocean_top | ocean_bot, h, s, v, rgb)

    # Bamboo Hill Shrine Koi Pond (left & right basins, strictly excluding stone rim & bridge!)
    pond_left = poly_mask([
        (372, 248), (384, 232), (420, 220), (464, 218), (496, 236),
        (502, 260), (484, 282), (446, 286), (398, 280), (376, 266),
    ])
    pond_right = poly_mask([
        (498, 194), (520, 178), (558, 176), (590, 190), (596, 212),
        (572, 228), (534, 228), (506, 214),
    ])
    bridge_excl = poly_mask([(434, 188), (476, 174), (546, 212), (546, 250), (510, 256), (434, 214)])
    pond_roi = (pond_left | pond_right) & (~bridge_excl)
    r_i = rgb[..., 0].astype(np.int16)
    g_i = rgb[..., 1].astype(np.int16)
    b_i = rgb[..., 2].astype(np.int16)
    pond_water = remove_isolated(
        pond_roi
        & (
            is_ocean_water(h, s, v, rgb)
            | ((h >= 120.0) & (h <= 220.0) & (s >= 0.14) & (g_i >= r_i + 2))
            | ((v >= 0.72) & (s <= 0.35) & (b_i >= r_i - 16))
        )
    )
    g_ch[pond_water] = 162

    # Tightly contoured coastal pines (ZERO ground grass bleed!)
    paint_foliage_roi(r_ch, poly_mask([(0, 62), (34, 50), (78, 72), (82, 122), (42, 130), (0, 126)]), pine, y_anchor=130, y_tip=52, min_w=0.22, max_w=0.95)
    paint_foliage_roi(r_ch, poly_mask([(0, 168), (40, 158), (86, 180), (88, 226), (52, 232), (0, 228)]), pine, y_anchor=232, y_tip=158, min_w=0.22, max_w=0.95)
    paint_foliage_roi(r_ch, poly_mask([(594, 164), (624, 148), (640, 148), (640, 246), (596, 236)]), pine, y_anchor=246, y_tip=150, min_w=0.22, max_w=0.95)
    paint_foliage_roi(r_ch, poly_mask([(540, 326), (594, 276), (640, 274), (640, 360), (540, 360)]), pine, y_anchor=358, y_tip=276, min_w=0.22, max_w=0.95)

    # Bamboo groves (strictly bamboo stalks & top foliage behind walls, anchored cleanly at wall/roots!)
    paint_foliage_roi(r_ch, poly_mask([(336, 0), (566, 0), (562, 56), (476, 78), (440, 66), (402, 24), (344, 24)]), bamboo, y_anchor=78, y_tip=0, min_w=0.10, max_w=1.0)
    paint_foliage_roi(r_ch, poly_mask([(602, 22), (640, 22), (640, 126), (602, 114)]), bamboo, y_anchor=124, y_tip=24, min_w=0.12, max_w=1.0)
    paint_foliage_roi(r_ch, poly_mask([(272, 86), (300, 88), (298, 134), (272, 132)]), bamboo, y_anchor=134, y_tip=88, min_w=0.15, max_w=0.90)

    # Potted plant by overlook bench + rounded shrine shrubs (ellipses -> zero box cuts!)
    paint_foliage_roi(r_ch, rect_mask(160, 220, 188, 248), bamboo, y_anchor=248, y_tip=222, min_w=0.12, max_w=0.82)
    paint_foliage_roi(r_ch, ellipse_mask(150, 214, 18, 15), pine, y_anchor=230, y_tip=200, min_w=0.16, max_w=0.68)
    paint_foliage_roi(r_ch, ellipse_mask(290, 282, 22, 19), pine, y_anchor=302, y_tip=262, min_w=0.16, max_w=0.68)
    paint_foliage_roi(r_ch, ellipse_mask(438, 346, 28, 18), pine, y_anchor=360, y_tip=328, min_w=0.16, max_w=0.72)

    # Fluttering white omikuji fortune paper slips on wooden rack!
    omikuji_roi = poly_mask([(434, 82), (472, 100), (472, 126), (434, 108)])
    omikuji_paper = omikuji_roi & (v >= 0.64) & (s <= 0.30)
    r_ch[omikuji_paper] = 212

    return np.stack([r_ch, g_ch, b_ch], axis=-1)


def build_enoshima_expo(rgb: np.ndarray, h: np.ndarray, s: np.ndarray, v: np.ndarray) -> np.ndarray:
    r_ch = np.zeros((H, W), dtype=np.uint8)
    g_ch = np.zeros((H, W), dtype=np.uint8)
    b_ch = np.zeros((H, W), dtype=np.uint8)
    pine = is_pine_foliage(h, s, v, rgb)
    bamboo = is_bamboo_foliage(h, s, v, rgb)

    # Ocean bay water (left + bottom under pier pilings!)
    ocean_left = poly_mask([(0, 0), (242, 0), (242, 48), (112, 100), (48, 152), (48, 192), (118, 228), (118, 310), (0, 360)])
    ocean_bot = poly_mask([(0, 290), (468, 344), (484, 360), (0, 360)])
    paint_water_roi(g_ch, ocean_left | ocean_bot, h, s, v, rgb)

    # Moored floating wooden rowboat on left bay -> B channel tidal bob!
    paint_boat(b_ch, g_ch, [(10, 200), (98, 236), (86, 258), (16, 226)], h, s, v, rgb)

    # Festival hanging paper lanterns -> tight oval silhouettes (ZERO deck-plank squares!)
    lantern_ovals = [
        # Left taiyaki stall string
        (65, 118, 7, 10),
        (82, 130, 7, 10),
        (100, 141, 7, 10),
        (117, 148, 7, 10),
        (135, 154, 7, 10),
        # Stall awning lanterns
        (106, 103, 7, 10),
        (158, 127, 7, 10),
        (232, 94, 7, 10),
        # Back railing string
        (262, 76, 7, 10),
        (280, 84, 7, 10),
        (300, 89, 7, 10),
        (319, 93, 7, 10),
        (339, 91, 7, 10),
        (361, 97, 7, 10),
        # Expo pavilion corner lanterns
        (497, 160, 7, 11),
        (594, 117, 7, 11),
        # Front pier & synth stage string
        (144, 203, 7, 10),
        (212, 197, 7, 10),
        (230, 212, 7, 10),
        (248, 225, 7, 10),
        (271, 237, 7, 10),
        (296, 249, 7, 10),
        (319, 257, 7, 10),
        (335, 294, 7, 10),
    ]
    paint_lanterns(b_ch, lantern_ovals, h, s, v, rgb)

    # Coastal pines, bamboo grove & potted pier plants
    paint_foliage_roi(r_ch, poly_mask([(288, 22), (324, 0), (374, 0), (368, 46), (290, 38)]), pine, y_anchor=46, y_tip=0, min_w=0.22, max_w=0.95)
    paint_foliage_roi(r_ch, poly_mask([(372, 0), (422, 0), (414, 42), (374, 46)]), bamboo, y_anchor=46, y_tip=0, min_w=0.18, max_w=1.0)
    paint_foliage_roi(r_ch, poly_mask([(566, 62), (586, 4), (640, 0), (640, 92), (566, 86)]), pine, y_anchor=90, y_tip=2, min_w=0.22, max_w=0.95)
    paint_foliage_roi(r_ch, rect_mask(616, 142, 640, 198), bamboo, y_anchor=198, y_tip=142, min_w=0.12, max_w=1.0)
    paint_foliage_roi(r_ch, rect_mask(142, 218, 164, 246), bamboo, y_anchor=246, y_tip=220, min_w=0.12, max_w=0.88)

    # Taiyaki stall striped awning lower valence cloth sway (strictly lower scalloped cloth!)
    xx = np.arange(W, dtype=np.float32)[None, :]
    yy = np.arange(H, dtype=np.float32)[:, None]
    awning_roi = poly_mask([(160, 104), (235, 72), (235, 88), (164, 118), (104, 96), (104, 86)])
    awning_cloth = awning_roi & ((v >= 0.45) | ((h >= 120.0) & (h <= 185.0) & (s >= 0.16)))
    y_top_aw = np.where(xx < 162.0, 86.0 + (xx - 104.0) * 0.28, 104.0 - (xx - 162.0) * 0.43)
    aw_t = np.clip((yy - y_top_aw) / 16.0, 0.0, 1.0)
    np.maximum(r_ch, np.where(awning_cloth, np.clip(aw_t * 230.0, 0, 230), 0).astype(np.uint8), out=r_ch)

    # Standing teal nobori banner next to Expo booth (anchored on right pole x=368, swaying left!)
    banner_roi = poly_mask([(350, 114), (368, 110), (370, 162), (352, 166)])
    banner_cloth = banner_roi & (h >= 145.0) & (h <= 200.0) & (s >= 0.18)
    b_grad = horizontal_gradient(369.0, 352.0, 0.10, 1.0)
    np.maximum(r_ch, np.where(banner_cloth, np.clip(b_grad * 255.0, 0, 255), 0).astype(np.uint8), out=r_ch)

    # Expo pavilion hanging cloth valances/banners under eaves!
    eave_left = poly_mask([(380, 96), (488, 150), (488, 168), (380, 114)])
    eave_right = poly_mask([(506, 146), (576, 112), (576, 130), (506, 164)])
    eave_cloth = (eave_left | eave_right) & (
        ((h >= 140.0) & (h <= 200.0) & (s >= 0.15)) | ((v >= 0.62) & (s <= 0.38))
    )
    y_eave = np.where(xx < 495.0, 96.0 + (xx - 380.0) * 0.50, 146.0 - (xx - 506.0) * 0.48)
    eave_t = np.clip((yy - y_eave) / 18.0, 0.0, 1.0)
    np.maximum(r_ch, np.where(eave_cloth, np.clip(eave_t * 235.0, 0, 235), 0).astype(np.uint8), out=r_ch)

    return np.stack([r_ch, g_ch, b_ch], axis=-1)


BUILDERS = {
    "tier1-seaside-studio": build_tier1_seaside_studio,
    "tier2-studio-loft": build_tier2_studio_loft,
    "kamakura-town": build_kamakura_town,
    "kamakura-shrine": build_kamakura_shrine,
    "enoshima-expo": build_enoshima_expo,
}


def save_debug_preview(base_rgb: np.ndarray, mask_rgb: np.ndarray, out_path: Path, slug: str) -> None:
    """Saves a 1280x360 side-by-side debug preview: [Left: Overlay on base plate | Right: Raw RGB mask]."""
    base_f = base_rgb.astype(np.float32)
    mask_f = mask_rgb.astype(np.float32)

    active = np.max(mask_f, axis=-1, keepdims=True) / 255.0
    ov_color = np.zeros_like(base_f)
    ov_color[..., 0] = np.clip(mask_f[..., 0] * 1.0 + np.where(mask_f[..., 2] >= 128, 255.0, 0.0), 0, 255)
    ov_color[..., 1] = np.clip(mask_f[..., 1] * 1.0 + np.where(mask_f[..., 2] >= 128, 220.0, 0.0), 0, 255)
    ov_color[..., 2] = np.clip(np.where((mask_f[..., 2] > 0) & (mask_f[..., 2] < 128), 255.0, 0.0) + mask_f[..., 1] * 0.45, 0, 255)

    blend = np.clip(base_f * (1.0 - 0.58 * active) + ov_color * (0.58 * active), 0, 255).astype(np.uint8)
    canvas = np.concatenate([blend, mask_rgb], axis=1)
    im = Image.fromarray(canvas)
    draw = ImageDraw.Draw(im)
    draw.rectangle([4, 4, 420, 20], fill=(15, 12, 10))
    draw.text((8, 6), f"{slug}  |  RED:Foliage/Cloth  CYAN:Water/Foam  BLUE:Boat  GOLD:Lanterns", fill=(255, 245, 220))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    im.save(out_path)


def main() -> None:
    parser = argparse.ArgumentParser(description="Build 640x360 anim_mask.png for all 5 Kamakura dioramas.")
    parser.add_argument("--preview-dir", type=Path, default=None, help="Optional directory to write overlay debug previews.")
    args = parser.parse_args()

    for slug, fn in BUILDERS.items():
        d_dir = DIORAMAS_DIR / slug
        plate_path = d_dir / "base_plate.png"
        im = Image.open(plate_path).convert("RGB")
        if im.size != (W, H):
            raise RuntimeError(f"Expected {W}x{H} base_plate for {slug}, got {im.size}")
        rgb = np.array(im, dtype=np.uint8)
        h, s, v = rgb_to_hsv_np(rgb)
        mask = fn(rgb, h, s, v)

        out_mask = d_dir / "anim_mask.png"
        Image.fromarray(mask).save(out_mask, optimize=True)

        r_px = int(np.count_nonzero(mask[..., 0]))
        g_px = int(np.count_nonzero(mask[..., 1]))
        b_boat = int(np.count_nonzero((mask[..., 2] > 0) & (mask[..., 2] < 128)))
        b_lant = int(np.count_nonzero(mask[..., 2] >= 128))
        print(f"[anim_mask] {slug:22s}  R(foliage/cloth)={r_px:5d}  G(water)={g_px:5d}  B(boat)={b_boat:4d}  B(lanterns)={b_lant:4d}")

        if args.preview_dir is not None:
            save_debug_preview(rgb, mask, args.preview_dir / f"{slug}_mask_preview.png", slug)


if __name__ == "__main__":
    main()
