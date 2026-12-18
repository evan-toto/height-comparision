#!/usr/bin/env python3
"""Build the human figure artwork: raster source -> single-path SVG path data.

The tracing itself lives in `scripts/png-to-svg.py` (also installed as
`png2svg`): alpha/colour mask, blur, 3x supersample, potrace, flattened to
plain absolute coordinates, then scored against the source mask (IoU / missing
/ excess). This script is only the project-side driver:

  1. run png2svg on each render in assets/source/people with --height 1000
     --crop, so every figure is normalised to a 1000-unit tall ink box
  2. read the resulting single path plus its viewBox
  3. write {d, w, h} per figure into src/data/human-figures.json, which
     src/lib/silhouette/shapes.ts consumes

The sources are real alpha cut-outs (an RGBA render with a transparent
background), so the alpha channel is the mask - no colour-distance guesswork
and no blur needed. Each run self-scores; expect IoU >= 0.997 and ~180 anchors
per 864x1152 figure.

Run: python3 scripts/build-figures.py   (or: pnpm figures)
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "assets/source/people"
MANIFEST = ROOT / "src/data/human-figures.json"
TRACER = ROOT / "scripts/png-to-svg.py"

HEIGHT = 1000.0

FIGURES = {
    "male": "male-source.png",
    "female": "female-source.png",
    "child": "child-source.png",
}

VIEWBOX = re.compile(r'viewBox="([^"]+)"')
PATH_DATA = re.compile(r'\bd="([^"]+)"')


def trace(name: str, filename: str, *, mode: str, threshold: int | None,
          preset: str, denoise: int) -> dict:
    """Trace one render with png2svg and return {d, w, h} for the manifest."""
    source = SOURCE / filename
    if not source.exists():
        raise SystemExit(f"{name}: missing source render {source}")

    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / f"{name}.svg"
        cmd = [
            sys.executable, str(TRACER), str(source),
            "-o", str(out),
            "--mode", mode,
            "--height", f"{HEIGHT:.0f}",
            "--crop",
            "--preset", preset,
        ]
        if threshold is not None:
            cmd += ["--threshold", str(threshold)]
        if denoise > 1:
            cmd += ["--denoise", str(denoise)]
        # png2svg prints its own verification line (IoU / miss / excess).
        subprocess.run(cmd, check=True)
        markup = out.read_text(encoding="utf8")

    box = VIEWBOX.search(markup)
    paths = PATH_DATA.findall(markup)
    if not box or not paths:
        raise SystemExit(f"{name}: png2svg produced no path/viewBox")
    if len(paths) > 1:
        raise SystemExit(f"{name}: expected one combined path, got {len(paths)}")

    _, _, width, height = (float(v) for v in box.group(1).replace(",", " ").split())
    return {
        "d": paths[0],
        "w": round(width, 1),
        "h": round(height, 1),
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", default="alpha", choices=["auto", "alpha", "dark", "light"])
    parser.add_argument("--threshold", type=int, default=None)
    parser.add_argument("--preset", default="balanced", choices=["balanced", "smooth", "detail"])
    parser.add_argument("--denoise", type=int, default=0, help="median filter size (0 = off)")
    parser.add_argument("--only", default=None, help="build a single figure")
    parser.add_argument("--out", default=None, help="write the path JSON here instead of the manifest")
    args = parser.parse_args()

    manifest = {}
    figures = {k: v for k, v in FIGURES.items() if args.only is None or k == args.only}
    for name, filename in figures.items():
        figure = trace(name, filename, mode=args.mode, threshold=args.threshold,
                       preset=args.preset, denoise=args.denoise)
        manifest[name] = figure
        print(f"{name:7s} {len(figure['d']) / 1024:>5.1f} KB path  "
              f"{figure['w']:.1f} x {figure['h']:.0f}  aspect {figure['w'] / figure['h']:.3f}")

    target = Path(args.out) if args.out else MANIFEST
    target.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf8")
    print(f"manifest -> {target}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
