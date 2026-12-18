#!/usr/bin/env python3
"""png2svg - convert a raster image to a clean SVG with potrace.

potrace (GPL-2.0, Peter Selinger) is the tracing engine; everything here is
the preparation that decides how good its output is. The pipeline is

  1. soft mask   alpha channel when the PNG has one, otherwise the colour
                 distance from the border colour (or luminance for --mode
                 dark/light), Otsu-thresholded
  2. blur        removes edge micro-noise (AI renders, JPEG, spray texture)
  3. supersample k x bilinear, then threshold: recovers the sub-pixel boundary
                 that a 1-bit threshold at native resolution throws away
  4. potrace     optimal polygon + cubic Bezier fitting (curve optimisation on)
  5. flatten     potrace's relative coordinates under a translate/scale group
                 become plain absolute user units, divided by k

Measured on an 864x1152 silhouette, scored as IoU between the rasterised SVG
and the PNG's own alpha mask (sharp/librsvg, 864x1152):

  variant                                       IoU     anchors   bytes
  reference SVG (Gemini)                        0.9964  185        7.9 KB
  potrace 1.16 defaults                         0.9958  173        6.3 KB
  potrace, 3x supersample, no blur              0.9988  347       13.7 KB
  potrace, 3x supersample, blur 1.2 (default)   0.9977  188        7.7 KB
  VTracer 1.0 binary/spline, same mask          0.9962  390       11.4 KB

Supersampling alone traces the edge noise and doubles the anchor count; the
blur is what keeps the curve count at hand-drawn level while IoU stays above
the reference. Keep both, and keep --longcurve out of the potrace call: that
flag turns curve optimisation OFF (potrace -n), which inflates anchors ~4x.

Every run scores itself (--verify, on by default): the path is rasterised with
an even-odd scanline fill and compared against the mask it came from, so the
printed IoU is measured here, not guessed.

Usage:
  png2svg input.png                     write input.svg next to the input
  png2svg a.png b.png -d out/           several inputs into a directory
  png2svg figures/ -r                   every image in a directory
  png2svg logo.png -o logo.svg --mode dark --fill '#1f2937' --crop
  png2svg figure.png --crop --height 1000   drop-in for src/data/human-figures.json

Presets: balanced (default) | smooth (fewer anchors) | detail (keeps fine edges).
1-bit input (screenshots, GIF, pixel art) skips blur and supersampling on its
own: there is no anti-aliased edge to recover, and tracing the pixel staircase
would only add anchors.

Requires Pillow (python3 -m pip install Pillow) and the potrace binary
(brew install potrace / apt install potrace).
"""

from __future__ import annotations

import argparse
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

try:
    from PIL import Image, ImageChops, ImageFilter
except ImportError:  # pragma: no cover - environment problem, not a code path
    sys.exit("png2svg needs Pillow: python3 -m pip install Pillow")

IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".bmp", ".gif", ".tif", ".tiff"}
VERSION = "1.0"
# Blur values are expressed at the scale of the 864px-wide reference image and
# scale with the input, so a 4000px render is cleaned as thoroughly as an 864px one.
BLUR_REFERENCE_WIDTH = 864
PRESETS = {
    # name: (blur, supersample, alphamax, tolerance)
    "smooth": (1.8, 3, 1.1, 0.45),
    "balanced": (1.2, 3, 1.0, 0.3),
    "detail": (0.6, 4, 1.0, 0.2),
}
NUM = re.compile(r"-?\d+(?:\.\d+)?")
TRANSPARENT, OPAQUE = 16, 240


class ConvertError(Exception):
    pass


def fmt_num(v: float, nd: int) -> str:
    s = f"{v:.{nd}f}"
    return s.rstrip("0").rstrip(".") if nd > 0 else s


# --------------------------------------------------------------------------
# masks
# --------------------------------------------------------------------------

def has_usable_alpha(rgba: Image.Image) -> bool:
    """True when alpha actually cuts a figure out (not just a stray pixel)."""
    hist = rgba.getchannel("A").histogram()
    total = sum(hist)
    return sum(hist[:TRANSPARENT]) / total >= 0.02 and sum(hist[OPAQUE:]) / total >= 0.02


def background_color(rgb: Image.Image) -> tuple[int, int, int]:
    """Median colour of the border frame - the background in almost every
    logo, sticker and product render. Estimated on a thumbnail for speed."""
    small = rgb.copy()
    small.thumbnail((256, 256))
    sw, sh = small.size
    frame = max(2, round(min(sw, sh) * 0.03))
    px = small.load()
    samples = [px[x, y] for y in range(sh) for x in range(sw)
               if x < frame or y < frame or x >= sw - frame or y >= sh - frame]
    return tuple(sorted(c[i] for c in samples)[len(samples) // 2] for i in range(3))


def otsu(hist: list[int]) -> int:
    """Threshold separating the two classes Otsu finds, placed halfway between
    their means. The raw Otsu cut sits at the edge of whichever class is purer
    (a crisp black-on-white logo yields 0, which would select the whole
    anti-aliased fringe); the midpoint of the means lands on the 50% blend,
    which is where the true contour is."""
    total = sum(hist)
    sum_all = sum(i * h for i, h in enumerate(hist))
    sum_b = 0.0
    w_b = 0
    best, best_means = 0.0, (0.0, 255.0)
    for t in range(256):
        w_b += hist[t]
        if w_b == 0:
            continue
        w_f = total - w_b
        if w_f == 0:
            break
        sum_b += t * hist[t]
        m_b = sum_b / w_b
        m_f = (sum_all - sum_b) / w_f
        var = w_b * w_f * (m_b - m_f) ** 2
        if var > best:
            best, best_means = var, (m_b, m_f)
    return int(round((best_means[0] + best_means[1]) / 2))


def soft_mask(rgba: Image.Image, mode: str, bg: tuple[int, int, int] | None,
              threshold: int | None) -> tuple[Image.Image, int, str]:
    """Return (soft mask, L-mode, 255 = figure), (threshold, 0-255), (mode used)."""
    if mode == "auto":
        mode = "alpha" if has_usable_alpha(rgba) else "distance"
    if mode == "alpha":
        hist = rgba.getchannel("A").histogram()
        if sum(hist[:16]) / max(1, sum(hist)) < 0.001:
            raise ConvertError("--mode alpha: this image has no transparency; use --mode dark/light/auto")
        return rgba.getchannel("A"), 128 if threshold is None else threshold, mode
    rgb = rgba.convert("RGB")
    if mode == "distance":
        color = bg or background_color(rgb)
        diff = ImageChops.difference(rgb, Image.new("RGB", rgb.size, color))
        r, g, b = diff.split()
        # max channel, not the sum: summing clips at 255 and flattens the edge
        # ramp, which costs ~1% IoU on a dark figure over a light background
        soft = ImageChops.lighter(ImageChops.lighter(r, g), b)
    elif mode == "dark":
        soft = Image.eval(rgb.convert("L"), lambda p: 255 - p)
    elif mode == "light":
        soft = rgb.convert("L")
    else:
        raise ConvertError(f"unknown mode {mode!r}")
    return soft, otsu(soft.histogram()) if threshold is None else threshold, mode


def parse_color(value: str) -> tuple[int, int, int]:
    v = value.strip()
    if re.fullmatch(r"#[0-9a-fA-F]{6}", v):
        return tuple(int(v[i:i + 2], 16) for i in (1, 3, 5))
    if re.fullmatch(r"#[0-9a-fA-F]{3}", v):
        return tuple(int(c * 2, 16) for c in v[1:])
    raise argparse.ArgumentTypeError(f"expected '#rrggbb', got {value!r}")


def binarize(soft: Image.Image, thr: int, k: int, blur_px: float, denoise: int = 0) -> Image.Image:
    """Denoise (median) and blur at native resolution, upsample k x, threshold. 255 = ink."""
    if denoise >= 3:
        soft = soft.filter(ImageFilter.MedianFilter(denoise if denoise % 2 else denoise + 1))
    if blur_px > 0:
        soft = soft.filter(ImageFilter.GaussianBlur(blur_px))
    if k != 1:
        soft = soft.resize((soft.width * k, soft.height * k), Image.BILINEAR)
    return soft.point(lambda p: 255 if p >= thr else 0)


# --------------------------------------------------------------------------
# potrace
# --------------------------------------------------------------------------

def run_potrace(hard: Image.Image, k: int, alphamax: float, tolerance: float,
                turdsize: int, nd: int = 2) -> str:
    """Trace a binary mask (255 = ink, k x the source) and return one absolute
    path in source pixel units.

    tolerance and turdsize are given in source pixels and scaled here because
    the mask handed to potrace is k x larger.
    """
    if hard.getbbox() is None:
        raise ConvertError("mask is empty: nothing counts as the figure (try --mode, --threshold or --bg)")
    if ImageChops.invert(hard).getbbox() is None:
        raise ConvertError("mask covers the whole image: no background found (try --mode, --threshold or --bg)")
    with tempfile.TemporaryDirectory() as tmp:
        pbm = Path(tmp) / "mask.pbm"
        Image.eval(hard, lambda p: 255 - p).convert("1").save(pbm)
        raw = Path(tmp) / "trace.svg"
        proc = subprocess.run(
            ["potrace", str(pbm), "--svg", "--flat", "-o", str(raw),
             "--alphamax", f"{alphamax:.4f}", "--opttolerance", f"{tolerance * k:.4f}",
             "--turdsize", str(max(1, round(turdsize * k * k)))],
            capture_output=True, text=True,
        )
        if proc.returncode != 0:
            raise ConvertError(f"potrace failed: {proc.stderr.strip()}")
        markup = raw.read_text()
    group = re.search(r'<g[^>]*transform="([^"]*)"[^>]*>(.*)</g>', markup, re.S)
    tx, ty, sx, sy = parse_transform(group.group(1) if group else "")
    inner = group.group(2) if group else markup
    ds = re.findall(r'\sd="([^"]+)"', inner)
    if not ds:
        raise ConvertError("potrace produced no path")
    return "".join(flatten(d, tx, ty, sx, sy, k, nd) for d in ds)


def parse_transform(value: str) -> tuple[float, float, float, float]:
    tx = ty = 0.0
    sx = sy = 1.0
    for name, body in re.findall(r"(translate|scale|matrix)\(([^)]*)\)", value or ""):
        nums = [float(n) for n in NUM.findall(body)]
        if name == "translate" and len(nums) >= 2:
            tx, ty = nums[0], nums[1]
        elif name == "scale" and nums:
            sx = nums[0]
            sy = nums[1] if len(nums) > 1 else nums[0]
        elif name == "matrix" and len(nums) == 6:
            sx, sy, tx, ty = nums[0], nums[3], nums[4], nums[5]
    return tx, ty, sx, sy


def flatten(d: str, tx: float, ty: float, sx: float, sy: float, k: float, nd: int = 2) -> str:
    """potrace emits relative commands inside translate/scale; return absolute
    user units divided by the supersample factor k, with nd decimals."""
    tokens = re.findall(r"[MmLlHhVvCcZz]|-?\d*\.?\d+(?:e-?\d+)?", d)

    def fmt(v: float) -> str:
        return fmt_num(v, nd)

    def mapped(x: float, y: float) -> tuple[float, float]:
        return (tx + x * sx) / k, (ty + y * sy) / k

    out: list[str] = []
    cx = cy = 0.0
    start_x = start_y = 0.0
    cmd = ""
    i = 0

    def take(n: int) -> list[float]:
        nonlocal i
        vals = [float(tokens[i + j]) for j in range(n)]
        i += n
        return vals

    while i < len(tokens):
        if tokens[i].isalpha():
            cmd = tokens[i]
            i += 1
            if cmd in "Zz":
                out.append("Z")
                cx, cy = start_x, start_y
                cmd = ""
                continue
        if cmd in "Mm":
            x, y = take(2)
            if cmd == "m":
                x, y = x + cx, y + cy
            cx, cy = x, y
            start_x, start_y = cx, cy
            out.append("M%s %s" % tuple(map(fmt, mapped(cx, cy))))
            cmd = "L" if cmd == "M" else "l"
        elif cmd in "Ll":
            x, y = take(2)
            if cmd == "l":
                x, y = x + cx, y + cy
            cx, cy = x, y
            out.append("L%s %s" % tuple(map(fmt, mapped(cx, cy))))
        elif cmd in "Hh":
            (x,) = take(1)
            cx = x if cmd == "H" else cx + x
            out.append("L%s %s" % tuple(map(fmt, mapped(cx, cy))))
        elif cmd in "Vv":
            (y,) = take(1)
            cy = y if cmd == "V" else cy + y
            out.append("L%s %s" % tuple(map(fmt, mapped(cx, cy))))
        elif cmd in "Cc":
            v = take(6)
            if cmd == "c":
                v = [v[0] + cx, v[1] + cy, v[2] + cx, v[3] + cy, v[4] + cx, v[5] + cy]
            pts = [mapped(v[0], v[1]), mapped(v[2], v[3]), mapped(v[4], v[5])]
            out.append("C" + " ".join(f"{fmt(p[0])} {fmt(p[1])}" for p in pts))
            cx, cy = v[4], v[5]
        else:
            raise ConvertError(f"unsupported path command {cmd!r}")
    return "".join(out)


# --------------------------------------------------------------------------
# path utilities
# --------------------------------------------------------------------------

def sample_subpath(d: str, per_segment: int = 12) -> list[tuple[float, float]]:
    """Points along one closed subpath (M ... Z), enough for area and bbox."""
    tokens = re.findall(r"[MLCZ]|-?\d*\.?\d+(?:e-?\d+)?", d)
    pts: list[tuple[float, float]] = []
    x = y = 0.0
    i = 0
    while i < len(tokens):
        cmd = tokens[i]
        i += 1
        if cmd == "Z":
            continue
        v = [float(t) for t in tokens[i:i + (6 if cmd == "C" else 2)]]
        i += 6 if cmd == "C" else 2
        if cmd == "M":
            x, y = v
            pts.append((x, y))
        elif cmd == "L":
            for s in range(1, per_segment + 1):
                u = s / per_segment
                pts.append((x + (v[0] - x) * u, y + (v[1] - y) * u))
            x, y = v
        else:
            p0, p1, p2, p3 = (x, y), (v[0], v[1]), (v[2], v[3]), (v[4], v[5])
            for s in range(1, per_segment + 1):
                u = s / per_segment
                a, b, c, e = (1 - u) ** 3, 3 * (1 - u) ** 2 * u, 3 * (1 - u) * u * u, u ** 3
                pts.append((a * p0[0] + b * p1[0] + c * p2[0] + e * p3[0],
                            a * p0[1] + b * p1[1] + c * p2[1] + e * p3[1]))
            x, y = p3
    return pts


def polygon_area(pts: list[tuple[float, float]]) -> float:
    """Signed shoelace area; the sign flips between outer contours and holes."""
    return 0.5 * sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1]
                     for i in range(len(pts)))


def split_subpaths(d: str) -> list[str]:
    return [s for s in re.split(r"(?=M)", d) if s]


def bounds(pts: list[tuple[float, float]]) -> tuple[float, float, float, float]:
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    return min(xs), min(ys), max(xs), max(ys)


def rasterise(d: str, size: tuple[int, int], ss: int = 4) -> Image.Image:
    """Anti-aliased even-odd fill: exact horizontal coverage, ss sub-rows per pixel.

    ImageDraw.polygon is boundary-inclusive (+0.5 px per side), which on a
    4600 px perimeter reads as ~1% extra ink - enough to make a good trace look
    bad. This scanline version samples sub-rows at pixel centres and integrates
    the horizontal coverage exactly, so a 100x100 square measures 10000.
    """
    w, h = size
    edges: list[tuple[float, float, float, float]] = []
    for sub in split_subpaths(d):
        pts = sample_subpath(sub, per_segment=8)
        if len(pts) < 3:
            continue
        for i in range(len(pts)):
            x1, y1 = pts[i - 1]
            x2, y2 = pts[i]
            if y1 != y2:
                edges.append((x1, y1, x2, y2) if y1 < y2 else (x2, y2, x1, y1))
    if not edges:
        return Image.new("L", (w, h), 0)

    edges.sort(key=lambda e: e[1])
    cov = [0.0] * (w * h)
    active: list[tuple[float, float, float, float]] = []
    ei = 0
    rows = h * ss
    for r in range(rows):
        y = (r + 0.5) / ss
        while ei < len(edges) and edges[ei][1] <= y:
            active.append(edges[ei])
            ei += 1
        if active:
            active = [e for e in active if e[3] > y]
        if not active:
            continue
        xs = sorted(x1 + (y - y1) * (x2 - x1) / (y2 - y1) for x1, y1, x2, y2 in active)
        yp = min(h - 1, r // ss)
        base = yp * w
        for j in range(0, len(xs) - 1, 2):
            xa, xb = xs[j], xs[j + 1]
            if xb <= 0 or xa >= w:
                continue
            xa = max(0.0, xa)
            xb = min(float(w), xb)
            if xb <= xa:
                continue
            i0, i1 = int(xa), min(w - 1, int(xb))
            if i0 == i1:
                cov[base + i0] += (xb - xa) / ss
                continue
            cov[base + i0] += (i0 + 1 - xa) / ss
            for i in range(i0 + 1, i1):
                cov[base + i] += 1.0 / ss
            cov[base + i1] += (xb - i1) / ss

    out = Image.new("L", (w, h))
    out.putdata([255 if c >= 0.5 else 0 for c in cov])
    return out


def edge_softness(soft: Image.Image) -> float:
    """Share of the canvas that is a partial value: how much anti-aliasing the
    edges carry. ~0 means the mask is 1-bit art, where blurring + supersampling
    would only trace the pixel staircase, and potrace should see the mask as is."""
    hist = soft.histogram()
    total = sum(hist) or 1
    return sum(hist[32:224]) / total


def verify(d: str, soft: Image.Image, thr: int) -> dict:
    """Score the traced path against the mask it was derived from.

    Both sides are thresholded at the same level and compared at <=1200 px so
    the check costs milliseconds; IoU is the single number that says whether a
    parameter change helped or just changed the file size.
    """
    w, h = soft.size
    scale = min(1.0, 1200.0 / max(w, h))
    vw, vh = max(1, round(w * scale)), max(1, round(h * scale))
    if scale != 1.0:
        d = rescale(d, 0.0, 0.0, scale, 3)  # path units follow the canvas down
    hard = soft.resize((vw, vh), Image.BOX).point(lambda p: 255 if p >= thr else 0)
    got = rasterise(d, (vw, vh)).point(lambda p: 255 if p >= 128 else 0)
    inter = ImageChops.multiply(hard, got)
    union = ImageChops.lighter(hard, got)
    area = max(1, sum(hard.histogram()[128:]))
    return {
        "iou": sum(inter.histogram()[128:]) / max(1, sum(union.histogram()[128:])),
        "missing": sum(ImageChops.subtract(hard, got).histogram()[128:]) / area,
        "excess": sum(ImageChops.subtract(got, hard).histogram()[128:]) / area,
    }


def filter_subpaths(d: str, min_area: float | None, keep_largest: bool) -> str:
    """Drop specks by area and optionally everything but the largest contour
    (holes and islands inside its box stay, so the shape is not filled in)."""
    info = [(s, sample_subpath(s)) for s in split_subpaths(d)]
    if min_area:
        info = [t for t in info if abs(polygon_area(t[1])) >= min_area]
    if keep_largest and info:
        main = max(info, key=lambda t: abs(polygon_area(t[1])))[1]
        mx0, my0, mx1, my1 = bounds(main)
        info = [t for t in info if mx0 - 0.5 <= bounds(t[1])[0] and my0 - 0.5 <= bounds(t[1])[1]
                and bounds(t[1])[2] <= mx1 + 0.5 and bounds(t[1])[3] <= my1 + 0.5]
    return "".join(s for s, _ in info)


def rescale(d: str, dx: float, dy: float, factor: float, nd: int = 2) -> str:
    """Translate by (-dx, -dy) then scale every coordinate by factor."""
    tokens = re.findall(r"[MLCZ]|-?\d*\.?\d+(?:e-?\d+)?", d)
    out: list[str] = []
    i = 0
    while i < len(tokens):
        cmd = tokens[i]
        out.append(cmd)
        i += 1
        if cmd == "Z":
            continue
        n = 6 if cmd == "C" else 2
        # numbers must stay space separated: "56.94"+"402.42" would otherwise
        # collapse into "56.94402.42" and the path silently self-intersects
        nums = []
        for j in range(0, n, 2):
            x, y = float(tokens[i + j]), float(tokens[i + j + 1])
            nums.extend((fmt_num((x - dx) * factor, nd), fmt_num((y - dy) * factor, nd)))
        out.append(" ".join(nums))
        i += n
    return "".join(out)


def trace_layer(soft: Image.Image, thr: int, k: int, blur_px: float, alphamax: float,
                tolerance: float, turdsize: int, nd: int, denoise: int = 0) -> str:
    hard = binarize(soft, thr, k, blur_px, denoise)
    return run_potrace(hard, k, alphamax, tolerance, turdsize, nd)


def color_layers(rgba: Image.Image, colors: int, k: int, blur_px: float, alphamax: float,
                 tolerance: float, turdsize: int, nd: int, min_area: float | None,
                 keep_largest: bool, denoise: int = 0, floor: float = 0.0) -> list[tuple[str, str]]:
    """Stacked colour layers for flat-colour art: quantise, then trace one mask
    per palette colour that also contains every smaller region, largest first,
    so each layer covers the seams of the ones below it (VTracer's 'stacked'
    idea, traced with potrace). Transparent pixels and a background covering
    the whole canvas are left out."""
    q = rgba.convert("RGB").quantize(colors=colors, method=Image.Quantize.FASTOCTREE,
                                     dither=Image.Dither.NONE)
    palette = q.getpalette()
    order = sorted(range(colors), key=lambda i: -q.histogram()[i])
    lut = [255] * 256
    for rank, idx in enumerate(order):
        lut[idx] = rank
    ranked = Image.frombytes("L", q.size, q.tobytes()).point(lut)  # palette index -> rank
    alpha = rgba.getchannel("A").point(lambda p: 255 if p >= 128 else 0) if has_usable_alpha(rgba) else None
    # Quantised layers have hard 1px staircases instead of anti-aliased edges;
    # without ~1px of blur the supersampled trace follows every step (measured:
    # 0.7px -> 849 anchors, 1.0px -> 254 on a two-shape test card).
    blur_px = max(blur_px, floor)
    layers: list[tuple[str, str]] = []
    for rank, idx in enumerate(order):
        soft = ranked.point(lambda p, rank=rank: 255 if p >= rank else 0)  # this region and every smaller one
        if alpha is not None:
            soft = ImageChops.multiply(soft, alpha)
        if soft.getbbox() is None:
            continue
        try:
            d = trace_layer(soft, 128, k, blur_px, alphamax, tolerance, turdsize, nd)
        except ConvertError:
            continue
        d = filter_subpaths(d, min_area, keep_largest)
        if d:
            layers.append((d, "#%02x%02x%02x" % tuple(palette[idx * 3:idx * 3 + 3])))
    return layers


# --------------------------------------------------------------------------
# conversion
# --------------------------------------------------------------------------

def convert(src: Path, *, mode: str = "auto", bg: tuple[int, int, int] | None = None,
            threshold: int | None = None, colors: int = 8, preset: str = "balanced",
            blur: float | None = None, supersample: int | None = None,
            alphamax: float | None = None, tolerance: float | None = None, turdsize: int | None = None,
            precision: int = 2, fill: str = "#000000", min_area: float | None = None,
            keep_largest: bool = False, crop: bool = False, height: float | None = None,
            max_size: int = 2400, denoise: int = 0, verify_iou: bool = True) -> tuple[str, dict]:
    """Convert one image; returns (svg markup, stats)."""
    p_blur, p_k, p_am, p_tol = PRESETS[preset]
    blur_arg, supersample_arg = blur, supersample
    blur_given = blur is not None
    blur = p_blur if blur is None else blur
    k = p_k if supersample is None else supersample
    alphamax = p_am if alphamax is None else alphamax
    tolerance = p_tol if tolerance is None else tolerance
    if k < 1:
        raise ConvertError("--supersample must be >= 1")

    im = Image.open(src)
    im.load()
    rgba = im.convert("RGBA")
    W, H = rgba.size
    scale = min(1.0, max_size / max(W, H))
    if scale < 1.0:
        rgba = rgba.resize((max(1, round(W * scale)), max(1, round(H * scale))), Image.LANCZOS)
    inv = 1.0 / scale  # traced coordinates -> original pixel units
    blur_px = blur * min(rgba.size) / BLUR_REFERENCE_WIDTH
    min_area_px = None if min_area is None else min_area / inv ** 2
    # Speck suppression grows with the image: a 20x20 dot in a 4000px render is
    # a detail, a 20x20 blob in a 400px logo is dirt. ~1e-5 of the area clears
    # the 1-2px texture specks that AI renders leave without eating real dots.
    if turdsize is None:
        turdsize = max(2, round(rgba.width * rgba.height * 1e-5))

    if mode == "color":
        paths = color_layers(rgba, colors, k, blur_px, alphamax, tolerance, turdsize, precision,
                             min_area_px, keep_largest, denoise, floor=0.0 if blur_given else 1.0)
        if not paths:
            raise ConvertError("no colour layers were traced")
        thr, mode_used = None, "color"
        fidelity = None
        softness = None
        blur_eff = blur
    else:
        soft, thr, mode_used = soft_mask(rgba, mode, bg, threshold)
        softness = edge_softness(soft)
        # 1-bit input (screenshot, GIF, pixel art): blurring + supersampling
        # would recover the pixel staircase as thousands of anchors. potrace's
        # optimal polygon is built to smooth exactly that, so hand it the mask
        # as is. Explicit --blur/--supersample still win.
        blur_eff = blur
        if softness < 0.002 and blur_arg is None and supersample_arg is None:
            blur_px, k, blur_eff = 0.0, 1, 0.0
        d = trace_layer(soft, thr, k, blur_px, alphamax, tolerance, turdsize, precision, denoise)
        d = filter_subpaths(d, min_area_px, keep_largest)
        if not d:
            raise ConvertError("every contour was removed by --min-area/--keep-largest")
        paths = [(d, fill)]
        fidelity = verify(d, soft, thr) if verify_iou else None

    pts = [p for d, _ in paths for s in split_subpaths(d) for p in sample_subpath(s)]
    x0, y0, x1, y1 = bounds(pts)

    if crop or height:
        vx, vy = max(0.0, x0 - 0.5), max(0.0, y0 - 0.5)
        vw, vh = min(rgba.width, x1 + 0.5) - vx, min(rgba.height, y1 + 0.5) - vy
        factor = (height / vh) if height else 1.0
        paths = [(rescale(d, vx, vy, factor, precision), f) for d, f in paths]
        vx, vy, vw, vh = 0.0, 0.0, vw * factor, vh * factor
    elif inv != 1.0:
        paths = [(rescale(d, 0.0, 0.0, inv, precision), f) for d, f in paths]
        vx, vy, vw, vh = 0.0, 0.0, float(W), float(H)
    else:
        vx, vy, vw, vh = 0.0, 0.0, float(W), float(H)

    body = "".join(f'<path fill="{f}" d="{d}"/>\n' for d, f in paths)
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{fmt_num(vw, 0)}" height="{fmt_num(vh, 0)}" '
           f'viewBox="{fmt_num(vx, precision)} {fmt_num(vy, precision)} '
           f'{fmt_num(vw, precision)} {fmt_num(vh, precision)}" fill-rule="evenodd">\n{body}</svg>\n')
    stats = {
        "mode": mode_used, "threshold": thr, "bytes": len(svg.encode()),
        "anchors": sum(len(re.findall(r"[MC]", d)) for d, _ in paths),
        "subpaths": sum(len(split_subpaths(d)) for d, _ in paths), "layers": len(paths),
        "width": W, "height": H, "supersample": k, "blur": round(blur_eff, 2),
        "softness": softness,
        "iou": fidelity["iou"] if fidelity else None,
        "missing": fidelity["missing"] if fidelity else None,
        "excess": fidelity["excess"] if fidelity else None,
    }
    return svg, stats


# --------------------------------------------------------------------------
# CLI
# --------------------------------------------------------------------------

def expand_inputs(items: list[str], recursive: bool) -> list[Path]:
    import glob as globmod

    files: list[Path] = []
    for item in items:
        p = Path(item)
        if p.is_dir():
            pattern = "**/*" if recursive else "*"
            files.extend(sorted(q for q in p.glob(pattern) if q.suffix.lower() in IMAGE_EXTENSIONS))
        elif p.suffix.lower() in IMAGE_EXTENSIONS and p.exists():
            files.append(p)
        else:
            files.extend(sorted(Path(q) for q in globmod.glob(item)))
    seen, unique = set(), []
    for f in files:
        if f not in seen:
            seen.add(f)
            unique.append(f)
    return unique


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(
        prog="png2svg",
        description="Convert PNG/JPG/WebP to a clean SVG with potrace (silhouettes, logos, flat-colour art).",
        epilog="modes: auto (alpha, else colour distance from the border colour) | alpha | dark | light | color\n"
               "presets: smooth (fewest anchors) | balanced (default) | detail (keeps fine edges)",
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    ap.add_argument("inputs", nargs="+", help="image files, directories or globs")
    ap.add_argument("-o", "--output", help="output file (single input only)")
    ap.add_argument("-d", "--out-dir", help="write <name>.svg for each input here (default: next to the input)")
    ap.add_argument("-r", "--recursive", action="store_true", help="recurse into directories")
    ap.add_argument("--mode", default="auto", choices=["auto", "alpha", "dark", "light", "color"])
    ap.add_argument("--bg", type=parse_color, help="background colour for --mode auto, e.g. '#ffffff'")
    ap.add_argument("--threshold", type=int, help="mask threshold 0-255 instead of Otsu (alpha: default 128)")
    ap.add_argument("--colors", type=int, default=8, help="palette size for --mode color (default 8)")
    ap.add_argument("--preset", default="balanced", choices=sorted(PRESETS))
    ap.add_argument("--blur", type=float, help=f"edge blur at the scale of a {BLUR_REFERENCE_WIDTH}px-wide image (scales with input)")
    ap.add_argument("--supersample", type=int, help="trace resolution multiplier (1-4)")
    ap.add_argument("--alphamax", type=float, help="potrace corner threshold: 0 sharp .. 1.334 all smooth (default 1.0)")
    ap.add_argument("--tolerance", type=float, help="potrace curve optimisation tolerance in pixels (default 0.3)")
    ap.add_argument("--turdsize", type=int, help="suppress specks up to this area in pixels (default: 0.01%% of the image area, min 2)")
    ap.add_argument("--denoise", type=int, default=0, help="median filter of this odd size before blurring (noisy or JPEG inputs, try 3 or 5)")
    ap.add_argument("--precision", type=int, default=2, help="coordinate decimals (default 2)")
    ap.add_argument("--fill", default="#000000", help="fill for single-colour output (default #000000)")
    ap.add_argument("--min-area", type=float, help="drop contours smaller than this area in pixels")
    ap.add_argument("--keep-largest", action="store_true", help="keep only the largest contour (with its holes)")
    ap.add_argument("--crop", action="store_true", help="tight viewBox around the figure")
    ap.add_argument("--height", type=float, help="scale so the figure is this tall (implies --crop)")
    ap.add_argument("--max-size", type=int, default=2400, help="downscale larger inputs before tracing (default 2400)")
    ap.add_argument("--no-verify", dest="verify", action="store_false",
                    help="skip the IoU check of the path against its mask")
    ap.add_argument("-q", "--quiet", action="store_true")
    ap.add_argument("-V", "--version", action="version", version=f"png2svg {VERSION}")
    args = ap.parse_args(argv)

    if shutil.which("potrace") is None:
        print("png2svg: potrace binary not found. Install it with `brew install potrace` or `apt install potrace`.",
              file=sys.stderr)
        return 2
    if args.output and len(args.inputs) != 1:
        ap.error("-o/--output takes exactly one input (use -d for several)")

    files = expand_inputs(args.inputs, args.recursive)
    if not files:
        print("png2svg: no image files found", file=sys.stderr)
        return 2

    failures = 0
    used: set[Path] = set()
    for src in files:
        if args.output:
            dst = Path(args.output)
        elif args.out_dir:
            dst = Path(args.out_dir) / (src.stem + ".svg")
        else:
            dst = src.with_suffix(".svg")
        if dst in used and not args.output:  # a.png and a.jpg in one batch
            dst = dst.with_name(src.stem + src.suffix + ".svg")
        used.add(dst)
        try:
            svg, st = convert(
                src, mode=args.mode, bg=args.bg, threshold=args.threshold, colors=args.colors,
                preset=args.preset, blur=args.blur, supersample=args.supersample, alphamax=args.alphamax,
                tolerance=args.tolerance, turdsize=args.turdsize, precision=args.precision,
                fill=args.fill, min_area=args.min_area, keep_largest=args.keep_largest,
                crop=args.crop, height=args.height, max_size=args.max_size, denoise=args.denoise,
                verify_iou=args.verify,
            )
            dst.parent.mkdir(parents=True, exist_ok=True)
            dst.write_text(svg, encoding="utf-8")
        except (ConvertError, OSError) as exc:
            failures += 1
            print(f"png2svg: {src}: {exc}", file=sys.stderr)
            continue
        if not args.quiet:
            thr = "-" if st["threshold"] is None else str(st["threshold"])
            line = (f"{src.name}: {st['mode']:8s} thr {thr:>3}  {st['bytes'] / 1024:5.1f} KB  "
                    f"{st['anchors']:4d} anchors  {st['subpaths']:3d} contours  -> {dst}")
            if st["iou"] is not None:
                line += (f"  |  IoU {st['iou']:.4f}  miss {st['missing'] * 100:.2f}%"
                         f"  excess {st['excess'] * 100:.2f}%")
            print(line)
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
