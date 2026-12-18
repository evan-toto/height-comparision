"""Tests for scripts/png-to-svg.py (python3 -m unittest tests/png_to_svg_test.py).

Pure-Python parts always run; the tracing tests need the potrace binary and
are skipped when it is not installed.
"""

from __future__ import annotations

import importlib.util
import math
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = ROOT / "scripts" / "png-to-svg.py"


def load():
    spec = importlib.util.spec_from_file_location("png_to_svg", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


p2s = load()
HAS_POTRACE = shutil.which("potrace") is not None


def anti_aliased(size, draw_fn, bg=(0, 0, 0, 0)):
    """Draw at 4x and downsample so edges are anti-aliased like a real render."""
    im = Image.new("RGBA", (size[0] * 4, size[1] * 4), bg)
    draw_fn(ImageDraw.Draw(im), 4)
    return im.resize(size, Image.LANCZOS)


class FlattenTest(unittest.TestCase):
    def test_relative_commands_under_group_transform(self):
        # potrace's SVG backend: translate(0,H) scale(0.1,-0.1); k = supersample
        d = p2s.flatten("m10 20l5 5c1 1 2 2 3 3z", 0.0, 100.0, 0.1, -0.1, 2)
        self.assertEqual(d, "M0.5 49L0.75 48.75C0.8 48.7 0.85 48.65 0.9 48.6Z")

    def test_h_v_and_implicit_lineto(self):
        self.assertEqual(p2s.flatten("M0 0H10V5z", 0, 0, 1, 1, 1), "M0 0L10 0L10 5Z")
        self.assertEqual(p2s.flatten("M0 0 10 10 20 0z", 0, 0, 1, 1, 1), "M0 0L10 10L20 0Z")

    def test_precision(self):
        d = p2s.flatten("M1.2345 2.3456z", 0, 0, 1, 1, 1, nd=1)
        self.assertEqual(d, "M1.2 2.3Z")
        self.assertEqual(p2s.flatten("M1.2345 2.3456z", 0, 0, 1, 1, 1, nd=0), "M1 2Z")

    def test_rescale_never_concatenates_numbers(self):
        # "56.94" + "402.42" used to collapse into "56.94402.42"
        d = p2s.rescale("M1 2C3 4 5 6 7 8Z", 1.0, 2.0, 2.5)
        self.assertEqual(d, "M0 0C5 5 10 10 15 15Z")
        tokens = re.findall(r"[MLCZ]|-?\d*\.?\d+", d)
        self.assertEqual(tokens, ["M", "0", "0", "C", "5", "5", "10", "10", "15", "15", "Z"])


class MaskTest(unittest.TestCase):
    def test_otsu_separates_two_bumps(self):
        hist = [0] * 256
        for v in range(256):
            hist[v] = 1000 * math.exp(-((v - 30) ** 2) / 50) + 1000 * math.exp(-((v - 200) ** 2) / 50)
        self.assertTrue(80 < p2s.otsu(hist) < 160)

    def test_background_is_border_median(self):
        im = Image.new("RGB", (100, 100), (255, 255, 255))
        ImageDraw.Draw(im).rectangle([30, 30, 70, 70], fill=(200, 20, 20))
        self.assertEqual(p2s.background_color(im), (255, 255, 255))

    def test_mode_selection(self):
        clear = Image.new("RGBA", (50, 50), (0, 0, 0, 0))
        self.assertTrue(p2s.has_usable_alpha(clear) is False)  # nothing opaque
        ImageDraw.Draw(clear).rectangle([10, 10, 40, 40], fill=(0, 0, 0, 255))
        self.assertTrue(p2s.has_usable_alpha(clear))
        opaque = Image.new("RGBA", (50, 50), (255, 255, 255, 255))
        ImageDraw.Draw(opaque).rectangle([10, 10, 40, 40], fill=(0, 0, 0, 255))
        self.assertEqual(p2s.soft_mask(opaque, "auto", None, None)[2], "distance")

    def test_dark_threshold_near_midpoint(self):
        opaque = Image.new("RGB", (50, 50), (255, 255, 255))
        ImageDraw.Draw(opaque).rectangle([10, 10, 40, 40], fill=(0, 0, 0))
        _, thr, mode = p2s.soft_mask(opaque.convert("RGBA"), "dark", None, None)
        self.assertEqual(mode, "dark")
        self.assertTrue(60 < thr < 200, thr)

    def test_color_strings(self):
        self.assertEqual(p2s.parse_color("#1a2b3c"), (26, 43, 60))
        self.assertEqual(p2s.parse_color("#abc"), (170, 187, 204))
        with self.assertRaises(Exception):
            p2s.parse_color("navy")


class PathUtilsTest(unittest.TestCase):
    big = "M0 0L100 0L100 100L0 100Z"
    hole = "M40 40L60 40L60 60L40 60Z"
    tiny = "M150 150L153 150L153 153Z"

    def test_area_and_bounds(self):
        pts = p2s.sample_subpath(self.big)
        self.assertAlmostEqual(abs(p2s.polygon_area(pts)), 10000.0)
        self.assertEqual(p2s.bounds(pts), (0.0, 0.0, 100.0, 100.0))

    def test_keep_largest_keeps_hole_drops_specks(self):
        d = self.big + self.hole + self.tiny
        kept = p2s.filter_subpaths(d, None, True)
        self.assertEqual(len(p2s.split_subpaths(kept)), 2)
        self.assertNotIn("M150", kept)
        by_area = p2s.filter_subpaths(d, 10.0, False)
        self.assertEqual(len(p2s.split_subpaths(by_area)), 2)

    def test_rasterise_measures_area_without_boundary_bias(self):
        # a drawn polygon must not come out one pixel fatter per side
        got = p2s.rasterise("M100 100L200 100L200 200L100 200Z", (300, 300))
        self.assertEqual(sum(1 for p in got.getdata() if p >= 128), 10000)

    def test_rasterise_fills_holes_by_even_odd(self):
        ring = "M0 0L200 0L200 200L0 200Z" + "M80 80L120 80L120 120L80 120Z"
        got = p2s.rasterise(ring, (200, 200))
        px = got.load()
        self.assertEqual(px[100, 100], 0)      # inside the hole
        self.assertEqual(px[20, 20], 255)      # inside the ring
        self.assertAlmostEqual(sum(1 for p in got.getdata() if p >= 128), 40000 - 1600, delta=200)


@unittest.skipUnless(HAS_POTRACE, "potrace binary not installed")
class TraceTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dir = Path(self.tmp.name)

    def tearDown(self):
        self.tmp.cleanup()

    def circle(self, name="circle.png", r=60):
        size = (200, 200)
        im = anti_aliased(size, lambda d, s: d.ellipse([(100 - r) * s, (100 - r) * s, (100 + r) * s, (100 + r) * s],
                                                       fill=(0, 0, 0, 255)))
        path = self.dir / name
        im.save(path)
        return path

    def test_alpha_circle_area_and_viewbox(self):
        r = 60
        svg, st = p2s.convert(self.circle(r=r))
        self.assertEqual(st["mode"], "alpha")
        self.assertIn('viewBox="0 0 200 200"', svg)
        self.assertIn('fill-rule="evenodd"', svg)
        d = re.search(r'd="([^"]+)"', svg).group(1)
        area = abs(p2s.polygon_area(p2s.sample_subpath(d)))
        self.assertLess(abs(area - math.pi * r * r) / (math.pi * r * r), 0.01, area)
        x0, y0, x1, y1 = p2s.bounds(p2s.sample_subpath(d))
        for got, want in ((x0, 40), (y0, 40), (x1, 160), (y1, 160)):
            self.assertLess(abs(got - want), 1.0, (x0, y0, x1, y1))

    def test_crop_and_height(self):
        svg, _ = p2s.convert(self.circle(), crop=True)
        vb = [float(v) for v in re.search(r'viewBox="([^"]+)"', svg).group(1).split()]
        self.assertEqual(vb[:2], [0.0, 0.0])
        self.assertLess(abs(vb[2] - 121) , 2.0, vb)
        svg, _ = p2s.convert(self.circle(), height=1000)
        vb = [float(v) for v in re.search(r'viewBox="([^"]+)"', svg).group(1).split()]
        self.assertEqual(vb[3], 1000.0)
        self.assertLess(abs(vb[2] - 1000), 10.0, vb)

    def test_opaque_circle_and_keep_largest(self):
        path = self.dir / "opaque.png"
        im = anti_aliased((200, 200), lambda d, s: (d.ellipse([40 * s, 40 * s, 160 * s, 160 * s], fill=(20, 30, 40, 255)),
                                                    d.ellipse([5 * s, 5 * s, 9 * s, 9 * s], fill=(20, 30, 40, 255))),
                          bg=(255, 255, 255, 255))
        im.save(path)
        svg, st = p2s.convert(path)
        self.assertEqual(st["mode"], "distance")
        self.assertEqual(st["subpaths"], 2)  # circle + the stray dot
        svg, st = p2s.convert(path, keep_largest=True)
        self.assertEqual(st["subpaths"], 1)

    def test_color_layers(self):
        path = self.dir / "colors.png"
        size = (120, 120)
        im = anti_aliased(size, lambda d, s: (d.rectangle([0, 0, 120 * s, 120 * s], fill=(250, 210, 60, 255)),
                                              d.ellipse([20 * s, 20 * s, 100 * s, 100 * s], fill=(40, 90, 200, 255))),
                          bg=(250, 210, 60, 255))
        im.save(path)
        svg, st = p2s.convert(path, mode="color", colors=2)
        fills = re.findall(r'fill="([^"]+)"', svg)
        # the full-canvas background is dropped, the circle survives with its colour
        self.assertEqual(st["layers"], 1, fills)
        self.assertEqual(len(fills), 1, fills)
        rgb = tuple(int(fills[0][i:i + 2], 16) for i in (1, 3, 5))
        for got, want in zip(rgb, (40, 90, 200)):
            self.assertLess(abs(got - want), 12, fills)

    def test_alpha_mode_rejects_opaque_input(self):
        path = self.dir / "opaque_alpha.png"
        Image.new("RGB", (40, 40), (255, 255, 255)).save(path)
        with self.assertRaises(p2s.ConvertError) as ctx:
            p2s.convert(path, mode="alpha")
        self.assertIn("no transparency", str(ctx.exception))

    def test_binary_input_skips_supersampling(self):
        # no anti-aliased edge to recover: potrace's polygon handles the
        # staircase, and k=1 keeps the anchor count at hand-drawn level
        path = self.dir / "binary.png"
        im = Image.new("RGBA", (200, 200), (0, 0, 0, 0))
        ImageDraw.Draw(im).ellipse([40, 40, 160, 160], fill=(0, 0, 0, 255))
        im.save(path)
        svg, st = p2s.convert(path, verify_iou=False)
        self.assertEqual(st["supersample"], 1)
        self.assertEqual(st["blur"], 0.0)
        self.assertLess(st["anchors"], 30, st)

    def test_verify_reports_fidelity(self):
        svg, st = p2s.convert(self.circle())
        self.assertGreater(st["iou"], 0.99, st)
        self.assertLess(st["missing"] + st["excess"], 0.05, st)

    def test_verify_holds_when_input_is_downscaled(self):
        # the path is in downscaled units; the score must scale with it
        path = self.dir / "large.png"
        anti_aliased((1600, 1600), lambda d, s: d.ellipse([200 * s, 200 * s, 1400 * s, 1400 * s],
                                                         fill=(0, 0, 0, 255))).save(path)
        svg, st = p2s.convert(path, max_size=800)
        self.assertGreater(st["iou"], 0.99, st)

    def test_glob_inputs_expand(self):
        self.circle("globbed.png")
        found = p2s.expand_inputs([str(self.dir / "glob*.png")], False)
        self.assertEqual([f.name for f in found], ["globbed.png"])

    def test_cli_end_to_end(self):
        src = self.circle("cli.png")
        out = self.dir / "cli.svg"
        proc = subprocess.run([sys.executable, str(SCRIPT), str(src), "-o", str(out), "-q"], capture_output=True, text=True)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        self.assertTrue(out.exists())
        proc = subprocess.run([sys.executable, str(SCRIPT), str(src), "--threshold", "0", "-o", str(out)], capture_output=True, text=True)
        self.assertEqual(proc.returncode, 1)
        self.assertIn("mask covers the whole image", proc.stderr)


if __name__ == "__main__":
    unittest.main()
