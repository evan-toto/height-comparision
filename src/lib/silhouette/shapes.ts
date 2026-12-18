import type { Category, Dimension } from "@/types/content";
import humanFigures from "@/data/human-figures.json";

export type Prim =
  | { k: "e"; cx: number; cy: number; rx: number; ry: number; rot?: number }
  | { k: "r"; x: number; y: number; w: number; h: number; rx?: number }
  | { k: "p"; d: string }
  | { k: "s"; d: string; w: number };

export interface ShapeDef {
  key: string;
  label: string;
  category: Category;
  /** Declared drawing box in centimetres; coordinate space for the prims. */
  box: { w: number; h: number };
  /** Tight ink bounds of the artwork, in the same coordinate space. */
  content: { x: number; y: number; w: number; h: number };
  /** Artwork is drawn facing left and must be mirrored to face right. */
  flip?: boolean;
  /** Measured span as a fraction of the box, counted from the bottom. */
  vertical: Partial<Record<Dimension, [number, number]>>;
  /** Measured span as a fraction of the box, counted from the left. */
  horizontal: Partial<Record<Dimension, [number, number]>>;
  prims: Prim[];
}

const round = (n: number) => Math.round(n * 10) / 10;

const e = (cx: number, cy: number, rx: number, ry: number, rot?: number): Prim =>
  rot === undefined
    ? { k: "e", cx: round(cx), cy: round(cy), rx: round(rx), ry: round(ry) }
    : { k: "e", cx: round(cx), cy: round(cy), rx: round(rx), ry: round(ry), rot: round(rot) };

const r = (x: number, y: number, w: number, h: number, rx = 0): Prim => ({
  k: "r",
  x: round(x),
  y: round(y),
  w: round(w),
  h: round(h),
  rx: round(rx),
});

/** Tapered limb / segment from (x1,y1) to (x2,y2). */
const t = (x1: number, y1: number, x2: number, y2: number, w1: number, w2: number): Prim => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const ax = x1 + (nx * w1) / 2;
  const ay = y1 + (ny * w1) / 2;
  const bx = x1 - (nx * w1) / 2;
  const by = y1 - (ny * w1) / 2;
  const cx = x2 - (nx * w2) / 2;
  const cy = y2 - (ny * w2) / 2;
  const dx2 = x2 + (nx * w2) / 2;
  const dy2 = y2 + (ny * w2) / 2;
  return {
    k: "p",
    d: `M${round(ax)},${round(ay)} L${round(bx)},${round(by)} L${round(cx)},${round(cy)} L${round(dx2)},${round(dy2)} Z`,
  };
};

const p = (d: string): Prim => ({ k: "p", d });
const stroke = (d: string, w: number): Prim => ({ k: "s", d, w: round(w) });

const GIRAFFE: Prim[] = [
  t(102, 225, 86, 336, 10, 3),
  t(140, 240, 136, 498, 32, 17), t(104, 242, 100, 498, 29, 16),
  e(200, 225, 108, 48), e(112, 220, 44, 48), e(292, 218, 46, 52),
  t(298, 205, 336, 42, 64, 22),
  t(300, 240, 296, 498, 30, 17), t(266, 242, 262, 498, 27, 15),
  e(350, 26, 17, 15), e(365, 32, 9, 8),
  t(342, 14, 340, 5, 4, 2.5), t(356, 14, 358, 5, 4, 2.5),
  e(334, 20, 4, 8, -28),
];

const ELEPHANT: Prim[] = [
  t(148, 185, 138, 300, 9, 3),
  t(186, 238, 178, 338, 54, 42), t(132, 235, 126, 338, 48, 38),
  t(424, 214, 418, 338, 52, 42), t(362, 218, 356, 338, 45, 36),
  e(292, 158, 148, 78), e(402, 120, 64, 60),
  e(470, 104, 58, 56), e(460, 112, 48, 54),
  t(512, 146, 534, 268, 32, 10), t(534, 268, 516, 306, 10, 6),
  t(500, 168, 544, 220, 6, 2),
];

const RHINO: Prim[] = [
  t(96, 116, 66, 152, 8, 3),
  t(112, 122, 108, 188, 34, 24), t(80, 124, 76, 188, 30, 22),
  e(180, 112, 92, 48),
  e(286, 106, 44, 38), e(318, 116, 26, 22),
  t(328, 100, 346, 74, 12, 4), t(310, 96, 320, 78, 9, 3),
  t(268, 152, 264, 188, 40, 28), t(216, 154, 212, 188, 36, 26),
];

const HIPPO: Prim[] = [
  t(120, 122, 116, 173, 38, 26), t(86, 124, 82, 173, 34, 24),
  t(340, 158, 336, 173, 40, 26), t(298, 156, 294, 173, 36, 24),
  e(200, 112, 112, 46), e(300, 104, 52, 44),
  e(342, 118, 34, 30),
  t(96, 118, 70, 132, 8, 4), e(150, 74, 9, 12),
];

const LION: Prim[] = [
  t(62, 74, 38, 100, 7, 3), e(35, 104, 7, 8),
  t(72, 92, 68, 118, 18, 11), t(98, 94, 96, 118, 16, 10),
  t(158, 92, 156, 118, 18, 11), t(136, 94, 134, 118, 16, 10),
  e(120, 72, 62, 28),
  e(192, 54, 37, 35),
  e(206, 46, 18, 17),
  e(224, 56, 12, 8),
  e(222, 64, 8, 5),
  e(190, 22, 6, 6), e(210, 20, 6, 6),
];

const BIGCAT: Prim[] = [
  t(112, 78, 44, 100, 7, 3), e(42, 102, 5, 5),
  t(68, 90, 64, 113, 17, 10), t(92, 92, 90, 113, 15, 9),
  t(150, 90, 148, 113, 17, 10), t(128, 92, 126, 113, 15, 9),
  e(112, 68, 60, 26),
  e(176, 52, 22, 20), e(194, 58, 10, 7),
  e(170, 34, 5, 5), e(184, 32, 5, 5),
];

const BEAR: Prim[] = [
  t(126, 98, 44, 124, 8, 4),
  t(74, 106, 70, 148, 26, 16), t(104, 108, 102, 148, 24, 15),
  t(176, 106, 174, 148, 26, 16), t(150, 108, 148, 148, 24, 15),
  e(126, 86, 72, 34),
  e(200, 64, 26, 24), e(214, 74, 12, 9),
  e(184, 42, 7, 7), e(206, 40, 7, 7),
];

const WOLF: Prim[] = [
  t(84, 66, 32, 90, 6, 3), e(30, 92, 5, 4),
  t(52, 82, 48, 98, 13, 7), t(72, 84, 70, 98, 11, 6),
  t(116, 82, 112, 98, 13, 7), t(98, 84, 96, 98, 11, 6),
  e(84, 58, 46, 22),
  e(132, 44, 17, 14), e(146, 50, 9, 6),
  e(126, 28, 4, 6), e(140, 26, 4, 6),
];

const DOG: Prim[] = [
  t(56, 46, 20, 64, 5, 2),
  t(34, 58, 32, 68, 9, 6), t(48, 58, 46, 68, 8, 5),
  t(76, 58, 74, 68, 9, 6), t(64, 58, 62, 68, 8, 5),
  e(56, 44, 32, 16),
  e(94, 34, 13, 12), e(102, 40, 7, 5), e(86, 22, 4, 7),
];

const HORSE: Prim[] = [
  t(122, 106, 40, 148, 10, 5),
  t(70, 108, 66, 168, 20, 12), t(96, 110, 94, 168, 18, 10),
  t(168, 108, 164, 168, 20, 12), t(142, 110, 140, 168, 18, 10),
  e(120, 96, 72, 40),
  t(186, 90, 208, 44, 34, 16),
  e(218, 32, 18, 12), e(232, 38, 10, 7),
  t(206, 24, 204, 8, 6, 3),
];

const CATTLE: Prim[] = [
  t(132, 112, 46, 148, 8, 4),
  t(78, 110, 74, 168, 26, 16), t(106, 112, 104, 168, 24, 14),
  t(180, 110, 176, 168, 26, 16), t(152, 112, 150, 168, 24, 14),
  e(130, 98, 78, 42), e(168, 84, 44, 34),
  t(198, 84, 214, 54, 32, 24),
  e(228, 48, 22, 20), e(236, 58, 12, 10),
  t(214, 32, 196, 20, 5, 3), t(242, 32, 258, 20, 5, 3),
  t(96, 62, 88, 40, 5, 3),
];

const DEER: Prim[] = [
  t(96, 92, 64, 122, 9, 4),
  t(62, 96, 58, 158, 13, 8), t(80, 98, 78, 158, 12, 7),
  t(130, 96, 126, 158, 13, 8), t(112, 98, 110, 158, 12, 7),
  e(96, 86, 48, 26),
  t(140, 78, 152, 44, 20, 13),
  e(158, 34, 13, 11), e(168, 40, 7, 5), e(146, 26, 4, 7),
  t(156, 24, 148, 6, 3, 2), t(150, 14, 138, 4, 2, 1.5), t(154, 18, 166, 8, 2, 1.5),
];

const BISON: Prim[] = [
  t(128, 116, 44, 150, 8, 4),
  t(80, 116, 76, 168, 24, 15), t(106, 118, 104, 168, 22, 13),
  t(184, 116, 180, 168, 24, 15), t(158, 118, 156, 168, 22, 13),
  e(132, 104, 76, 40),
  e(174, 78, 52, 44),
  e(212, 96, 22, 20), e(222, 106, 11, 8),
  t(206, 82, 190, 66, 5, 3),
];

const PIG: Prim[] = [
  t(80, 72, 88, 84, 5, 3),
  t(48, 74, 46, 106, 20, 12), t(70, 76, 68, 106, 18, 10),
  t(118, 74, 116, 106, 20, 12), t(96, 76, 94, 106, 18, 10),
  e(82, 66, 46, 24),
  e(132, 58, 20, 20), e(150, 64, 9, 8),
  t(126, 38, 124, 26, 4, 6), t(134, 38, 136, 26, 4, 6),
];

const SHEEP: Prim[] = [
  t(72, 78, 42, 96, 10, 4),
  t(46, 80, 44, 112, 14, 9), t(64, 82, 62, 112, 12, 8),
  t(104, 80, 102, 112, 14, 9), t(86, 82, 84, 112, 12, 8),
  e(74, 70, 40, 24), e(74, 52, 34, 16), e(52, 62, 18, 14), e(98, 60, 18, 14),
  e(122, 58, 15, 14), e(134, 64, 9, 7), e(118, 42, 4, 7),
];

const KANGAROO: Prim[] = [
  t(46, 118, 10, 158, 13, 5),
  e(64, 98, 32, 38),
  e(46, 136, 22, 28),
  t(44, 152, 62, 166, 14, 8),
  t(80, 84, 88, 42, 18, 10),
  e(92, 34, 13, 12), e(102, 38, 8, 6), e(84, 18, 4, 8),
  t(78, 96, 96, 116, 7, 4),
  t(30, 140, 16, 158, 11, 5),
];

const GORILLA: Prim[] = [
  e(70, 112, 50, 44),
  e(80, 76, 43, 34),
  t(88, 62, 92, 52, 24, 20),
  e(94, 38, 24, 21),
  e(92, 16, 15, 10),
  e(114, 46, 12, 9),
  e(94, 27, 19, 4.5),
  e(70, 44, 5, 7),
  t(106, 80, 118, 150, 24, 15), e(120, 158, 13, 9),
  t(48, 78, 34, 150, 22, 14), e(32, 158, 12, 9),
  e(78, 142, 26, 20),
  t(66, 154, 62, 168, 24, 15), t(94, 154, 98, 168, 24, 15),
];

const MONKEY: Prim[] = [
  e(42, 88, 28, 30),
  e(52, 62, 24, 18),
  e(66, 42, 16, 15),
  e(78, 47, 8, 6),
  e(66, 30, 14, 5),
  e(50, 44, 4, 6),
  t(60, 66, 68, 122, 14, 8), e(69, 126, 7, 5),
  t(38, 66, 30, 122, 13, 7), e(29, 126, 7, 5),
  t(36, 106, 28, 128, 17, 9), e(26, 128, 9, 4),
];

const WHALE: Prim[] = [
  p("M60,206 C64,150 150,92 320,80 C640,58 1080,66 1500,104 C1820,134 2120,166 2300,196 L2300,226 C2120,252 1800,300 1440,326 C1100,350 700,344 420,318 C220,300 66,258 60,216 Z"),
  p("M2298,196 L2400,104 L2372,196 Z"),
  p("M2298,226 L2400,318 L2372,228 Z"),
  p("M820,330 L744,402 L890,362 Z"),
  p("M1860,128 L1900,74 L1944,136 Z"),
  p("M120,214 L260,206 L260,220 L120,226 Z"),
];

const DOLPHIN: Prim[] = [
  p("M40,55 C90,20 200,15 300,35 C340,44 370,52 390,55 C370,62 340,72 300,80 C200,98 90,92 40,55 Z"),
  p("M228,32 L244,4 L262,34 Z"),
  p("M378,55 L400,28 L400,82 Z"),
  p("M168,80 L156,102 L202,86 Z"),
];

const SHARK: Prim[] = [
  p("M50,80 C120,40 260,30 360,55 C400,66 425,74 440,80 C425,86 400,96 360,107 C260,132 120,122 50,80 Z"),
  p("M230,42 L256,2 L292,46 Z"),
  p("M436,80 L480,18 L470,80 Z"),
  p("M436,80 L480,142 L466,82 Z"),
  p("M296,104 L276,146 L342,120 Z"),
];

const MANTA: Prim[] = [
  p("M258,64 C182,8 78,8 6,46 C86,60 178,124 258,134 Z"),
  p("M292,64 C368,8 472,8 544,46 C464,60 372,124 292,134 Z"),
  e(275, 96, 34, 54),
  p("M248,58 L232,26 L262,48 Z"),
  p("M302,58 L318,26 L288,48 Z"),
  stroke("M275,140 C286,164 264,176 250,186", 7),
];

const TURTLE: Prim[] = [
  p("M18,80 C28,40 88,24 138,34 C164,39 176,54 179,70 C150,86 58,92 18,80 Z"),
  e(18, 76, 14, 11), t(34, 74, 16, 68, 16, 12),
  p("M116,80 L152,106 L116,96 Z"), p("M52,80 L30,106 L54,92 Z"),
  p("M88,34 L96,20 L108,36 Z"),
];

const SEAL: Prim[] = [
  p("M46,66 C70,36 190,28 296,42 C342,48 372,56 390,62 C374,70 344,80 296,92 C190,108 74,100 46,66 Z"),
  e(56, 54, 28, 24),
  e(34, 62, 14, 11),
  p("M186,98 L200,128 L224,102 Z"),
  p("M348,86 L394,118 L370,124 Z"),
  p("M344,94 L374,126 L352,128 Z"),
  e(392, 60, 7, 5),
];

const OSTRICH: Prim[] = [
  t(80, 152, 78, 246, 11, 5), t(106, 152, 108, 246, 11, 5),
  r(70, 240, 18, 8, 3), r(100, 240, 18, 8, 3),
  e(100, 140, 44, 36), e(68, 130, 20, 18),
  t(122, 118, 134, 44, 20, 9),
  e(140, 30, 11, 9), p("M148,26 L162,30 L148,34 Z"),
  t(78, 108, 66, 92, 10, 6),
];

const EAGLE: Prim[] = [
  p("M104,40 C68,18 28,12 2,24 C40,38 76,52 104,62 Z"),
  p("M116,40 C152,18 192,12 218,24 C180,38 144,52 116,62 Z"),
  e(110, 52, 12, 30), e(110, 20, 9, 9),
  p("M110,10 L118,2 L110,4 Z"),
  p("M102,80 L110,110 L118,80 Z"),
];

const PENGUIN: Prim[] = [
  p("M29,116 C14,116 8,96 8,74 C8,50 16,34 29,34 C42,34 50,50 50,74 C50,96 44,116 29,116 Z"),
  e(29, 26, 13, 14),
  p("M29,26 L38,30 L29,34 Z"),
  t(10, 60, 3, 94, 7, 4), t(48, 60, 55, 94, 7, 4),
  r(17, 112, 9, 5, 2), r(32, 112, 9, 5, 2),
];

const SWAN: Prim[] = [
  p("M36,96 C44,64 82,48 116,58 C104,80 74,94 36,96 Z"),
  e(66, 104, 44, 26),
  t(102, 92, 118, 44, 14, 7),
  e(124, 36, 10, 9),
  p("M132,32 L148,30 L132,38 Z"),
];

const CROCODILE: Prim[] = [
  p("M64,50 L12,54 L12,76 L64,80 Z"),
  p("M62,48 C142,36 250,36 332,46 L344,80 C250,92 142,92 62,82 Z"),
  p("M340,48 C392,42 444,32 492,18 L494,40 C450,62 398,78 340,80 Z"),
  t(146, 82, 134, 94, 18, 10), t(264, 82, 252, 94, 18, 10),
  t(150, 52, 142, 40, 12, 6), t(210, 50, 202, 38, 12, 6), t(270, 50, 262, 38, 12, 6),
];

function snakeBody(): string {
  const steps = 46;
  const points: Array<{ x: number; y: number; r: number }> = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = 24 + t * 368;
    const y = 32 + Math.sin(t * Math.PI * 2.3) * 9;
    const r = 12.5 * (1 - t) ** 0.75 + 1.6;
    points.push({ x, y, r });
  }
  const top = points.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${(pt.y - pt.r).toFixed(1)}`).join(" ");
  const bottom = [...points]
    .reverse()
    .map((pt) => `L${pt.x.toFixed(1)},${(pt.y + pt.r).toFixed(1)}`)
    .join(" ");
  return `${top} ${bottom} Z`;
}

const SNAKE: Prim[] = [
  p(snakeBody()),
  e(20, 31, 13, 10),
  e(12, 30, 7, 6),
];

const TREX: Prim[] = [
  t(356, 208, 58, 258, 96, 22),
  e(506, 188, 178, 104),
  t(654, 150, 754, 112, 100, 66),
  p("M748,70 L906,86 L948,132 L886,168 L782,160 Z"),
  t(884, 152, 950, 168, 34, 12),
  e(472, 256, 84, 74),
  t(476, 306, 452, 378, 44, 22),
  t(452, 378, 520, 392, 30, 12),
  t(704, 186, 744, 206, 16, 6),
  p("M792,74 L806,54 L818,78 Z"),
];

const RAPTOR: Prim[] = [
  t(50, 32, 6, 20, 15, 4),
  e(90, 32, 40, 20),
  t(120, 24, 146, 16, 22, 12),
  p("M144,8 L186,12 L188,28 L150,30 Z"),
  t(180, 26, 192, 30, 10, 4),
  e(78, 46, 22, 17),
  t(84, 58, 76, 68, 12, 5),
  t(118, 34, 136, 46, 8, 4),
  p("M156,6 L162,-2 L168,8 Z"),
];

const TRICERATOPS: Prim[] = [
  t(262, 172, 176, 212, 42, 10),
  t(340, 222, 336, 296, 48, 32), t(400, 224, 396, 296, 44, 30),
  t(540, 222, 536, 296, 44, 30), t(600, 224, 596, 296, 40, 28),
  e(430, 162, 180, 82),
  p("M600,104 C652,78 720,92 742,142 L702,204 L618,212 Z"),
  t(742, 142, 826, 124, 16, 5), t(702, 108, 732, 56, 11, 4),
  t(744, 162, 796, 172, 18, 9),
];

const SAUROPOD: Prim[] = [
  t(620, 822, 118, 1150, 142, 22),
  e(900, 800, 322, 182),
  t(1100, 700, 1244, 302, 122, 54),
  e(1268, 282, 42, 26),
  t(760, 930, 750, 1290, 92, 60), t(880, 940, 870, 1290, 86, 55),
  t(1020, 940, 1010, 1290, 86, 55), t(1120, 930, 1110, 1290, 80, 50),
];

const STEGOSAURUS: Prim[] = [
  t(252, 252, 122, 302, 82, 20),
  e(430, 250, 202, 92),
  t(600, 222, 682, 192, 92, 52),
  e(702, 186, 36, 23),
  t(318, 320, 314, 394, 44, 28), t(378, 322, 374, 394, 40, 26),
  t(520, 322, 516, 394, 40, 26), t(568, 320, 564, 394, 38, 24),
  p("M300,210 L332,120 L364,206 Z"),
  p("M380,196 L416,96 L452,192 Z"),
  p("M470,190 L506,88 L542,188 Z"),
  p("M552,196 L582,110 L612,194 Z"),
];

const ANKYLOSAURUS: Prim[] = [
  t(268, 112, 190, 104, 54, 20),
  e(158, 100, 46, 34),
  e(400, 108, 200, 66),
  e(586, 112, 46, 32),
  t(322, 160, 318, 178, 36, 22), t(402, 162, 398, 178, 34, 20),
  t(522, 160, 518, 178, 34, 20), t(582, 160, 578, 178, 30, 18),
  p("M298,60 L312,36 L326,60 Z"), p("M396,54 L410,28 L424,54 Z"), p("M494,56 L508,32 L522,56 Z"),
  p("M600,100 L628,96 L618,112 Z"),
];

/**
 * Human figures are single-path artwork traced from the source renders with
 * potrace after a blur pre-pass (scripts/build-figures.py). The blur is what
 * keeps the outline clean: fed the raw soft edge, any tracer reproduces the
 * source's pixel noise as visible dents and spikes.
 */
function humanShape(
  key: string,
  label: string,
  figure: { d: string; w: number; h: number },
): ShapeDef {
  return {
    key,
    label,
    category: "person",
    box: { w: figure.w, h: figure.h },
    content: { x: 0, y: 0, w: figure.w, h: figure.h },
    vertical: { height: [0, 1] },
    horizontal: {},
    prims: [p(figure.d)],
  };
}

export const SHAPES: Record<string, ShapeDef> = {
  "human-male-front": humanShape("human-male-front", "Adult man (front view)", humanFigures.male),
  "human-female-front": humanShape("human-female-front", "Adult woman (front view)", humanFigures.female),
  "human-neutral-front": humanShape("human-neutral-front", "Adult (front view)", humanFigures.male),
  "human-child-front": humanShape("human-child-front", "Child (front view)", humanFigures.child),
  "giraffe-side": {
    key: "giraffe-side",
    label: "Giraffe (side view)",
    category: "animal",
    box: { w: 420, h: 500 },
    content: { x: 68, y: 4.7, w: 306, h: 493.4 },
    vertical: { height: [0, 0.99], shoulder_height: [0, 0.6] },
    horizontal: { body_length: [0.15, 0.88], total_length: [0.15, 0.95] },
    prims: GIRAFFE,
  },
  "elephant-side": {
    key: "elephant-side",
    label: "Elephant (side view)",
    category: "animal",
    box: { w: 620, h: 340 },
    content: { x: 107, y: 48, w: 437.8, h: 291.7 },
    vertical: { height: [0, 0.86], shoulder_height: [0, 0.82] },
    horizontal: { body_length: [0.08, 0.95], total_length: [0.08, 0.95] },
    prims: ELEPHANT,
  },
  "rhino-side": {
    key: "rhino-side",
    label: "Rhinoceros (side view)",
    category: "animal",
    box: { w: 390, h: 190 },
    content: { x: 64.8, y: 64, w: 282.8, h: 125.5 },
    vertical: { height: [0, 0.92], shoulder_height: [0, 0.72] },
    horizontal: { body_length: [0.06, 0.95], total_length: [0.06, 0.95] },
    prims: RHINO,
  },
  "hippo-side": {
    key: "hippo-side",
    label: "Hippopotamus (side view)",
    category: "animal",
    box: { w: 430, h: 175 },
    content: { x: 69.1, y: 60, w: 306.9, h: 116.3 },
    vertical: { height: [0, 0.8], shoulder_height: [0, 0.62] },
    horizontal: { body_length: [0.06, 0.94], total_length: [0.06, 0.94] },
    prims: HIPPO,
  },
  "lion-side": {
    key: "lion-side",
    label: "Lion (side view)",
    category: "animal",
    box: { w: 240, h: 120 },
    content: { x: 28, y: 14, w: 208, h: 104.8 },
    vertical: { height: [0, 0.86], shoulder_height: [0, 0.72] },
    horizontal: { body_length: [0.06, 0.92], total_length: [0.04, 0.96] },
    prims: LION,
  },
  "bigcat-side": {
    key: "bigcat-side",
    label: "Large cat (side view)",
    category: "animal",
    box: { w: 230, h: 115 },
    content: { x: 37, y: 27, w: 167, h: 86.9 },
    vertical: { height: [0, 0.88], shoulder_height: [0, 0.74] },
    horizontal: { body_length: [0.06, 0.92], total_length: [0.04, 0.96] },
    prims: BIGCAT,
  },
  "bear-side": {
    key: "bear-side",
    label: "Bear (side view)",
    category: "animal",
    box: { w: 250, h: 150 },
    content: { x: 43.4, y: 33, w: 182.6, h: 115.8 },
    vertical: { height: [0, 0.82], shoulder_height: [0, 0.66] },
    horizontal: { body_length: [0.05, 0.93], total_length: [0.05, 0.95] },
    prims: BEAR,
  },
  "wolf-side": {
    key: "wolf-side",
    label: "Wolf (side view)",
    category: "animal",
    box: { w: 170, h: 100 },
    content: { x: 25, y: 20, w: 130, h: 78.8 },
    vertical: { height: [0, 0.86], shoulder_height: [0, 0.74] },
    horizontal: { body_length: [0.05, 0.92], total_length: [0.03, 0.96] },
    prims: WOLF,
  },
  "dog-side": {
    key: "dog-side",
    label: "Dog (side view)",
    category: "animal",
    box: { w: 110, h: 70 },
    content: { x: 19.6, y: 15, w: 89.4, h: 53.6 },
    vertical: { height: [0, 0.92], shoulder_height: [0, 0.8] },
    horizontal: { body_length: [0.05, 0.92], total_length: [0.04, 0.96] },
    prims: DOG,
  },
  "horse-side": {
    key: "horse-side",
    label: "Horse (side view)",
    category: "animal",
    box: { w: 260, h: 170 },
    content: { x: 38.9, y: 7.8, w: 203.1, h: 160.6 },
    vertical: { height: [0, 0.95], shoulder_height: [0, 0.78] },
    horizontal: { body_length: [0.05, 0.93], total_length: [0.02, 0.95] },
    prims: HORSE,
  },
  "cattle-side": {
    key: "cattle-side",
    label: "Cattle (side view)",
    category: "animal",
    box: { w: 280, h: 170 },
    content: { x: 45.2, y: 18.8, w: 213.7, h: 149.8 },
    vertical: { height: [0, 0.9], shoulder_height: [0, 0.78] },
    horizontal: { body_length: [0.05, 0.94], total_length: [0.03, 0.95] },
    prims: CATTLE,
  },
  "bison-side": {
    key: "bison-side",
    label: "Bison (side view)",
    category: "animal",
    box: { w: 300, h: 180 },
    content: { x: 43.2, y: 34, w: 190.8, h: 134.6 },
    vertical: { height: [0, 0.92], shoulder_height: [0, 0.82] },
    horizontal: { body_length: [0.05, 0.94], total_length: [0.03, 0.95] },
    prims: BISON,
  },
  "deer-side": {
    key: "deer-side",
    label: "Deer (side view)",
    category: "animal",
    box: { w: 200, h: 160 },
    content: { x: 48, y: 3.4, w: 127, h: 154.9 },
    vertical: { height: [0, 1], shoulder_height: [0, 0.62] },
    horizontal: { body_length: [0.05, 0.92], total_length: [0.02, 0.95] },
    prims: DEER,
  },
  "pig-side": {
    key: "pig-side",
    label: "Pig (side view)",
    category: "animal",
    box: { w: 170, h: 110 },
    content: { x: 36, y: 25.5, w: 123, h: 80.9 },
    vertical: { height: [0, 0.9], shoulder_height: [0, 0.76] },
    horizontal: { body_length: [0.05, 0.93], total_length: [0.05, 0.95] },
    prims: PIG,
  },
  "sheep-side": {
    key: "sheep-side",
    label: "Sheep (side view)",
    category: "animal",
    box: { w: 150, h: 115 },
    content: { x: 34, y: 35, w: 109, h: 77.3 },
    vertical: { height: [0, 0.9], shoulder_height: [0, 0.76] },
    horizontal: { body_length: [0.05, 0.93], total_length: [0.04, 0.95] },
    prims: SHEEP,
  },
  "kangaroo-side": {
    key: "kangaroo-side",
    label: "Kangaroo (side view)",
    category: "animal",
    box: { w: 110, h: 170 },
    content: { x: 8.1, y: 10, w: 101.9, h: 159.2 },
    vertical: { height: [0, 1], shoulder_height: [0, 0.68] },
    horizontal: { body_length: [0.02, 0.96], total_length: [0.02, 0.96] },
    prims: KANGAROO,
  },
  "gorilla-side": {
    key: "gorilla-side",
    label: "Gorilla (side view)",
    category: "animal",
    box: { w: 150, h: 170 },
    content: { x: 20, y: 6, w: 113, h: 164.1 },
    vertical: { height: [0, 1], shoulder_height: [0, 0.7] },
    horizontal: {},
    prims: GORILLA,
  },
  "monkey-side": {
    key: "monkey-side",
    label: "Ape (side view)",
    category: "animal",
    box: { w: 100, h: 130 },
    content: { x: 14, y: 25, w: 72, h: 107 },
    vertical: { height: [0, 1], shoulder_height: [0, 0.66] },
    horizontal: {},
    prims: MONKEY,
  },
  "whale-side": {
    key: "whale-side",
    label: "Baleen whale (side view)",
    category: "animal",
    box: { w: 2400, h: 410 },
    content: { x: 60, y: 67.9, w: 2340, h: 334.1 },
    vertical: {},
    horizontal: { body_length: [0.06, 0.94], total_length: [0.05, 0.95] },
    flip: true,
    prims: WHALE,
  },
  "dolphin-side": {
    key: "dolphin-side",
    label: "Dolphin (side view)",
    category: "animal",
    box: { w: 400, h: 110 },
    content: { x: 40, y: 4, w: 360, h: 98 },
    vertical: {},
    horizontal: { body_length: [0.08, 0.92], total_length: [0.05, 0.96] },
    flip: true,
    prims: DOLPHIN,
  },
  "shark-side": {
    key: "shark-side",
    label: "Shark (side view)",
    category: "animal",
    box: { w: 480, h: 160 },
    content: { x: 50, y: 2, w: 430, h: 144 },
    vertical: {},
    horizontal: { body_length: [0.06, 0.92], total_length: [0.04, 0.96] },
    flip: true,
    prims: SHARK,
  },
  "manta-side": {
    key: "manta-side",
    label: "Manta ray (top view)",
    category: "animal",
    box: { w: 550, h: 190 },
    content: { x: 6, y: 19.4, w: 538, h: 166.6 },
    vertical: {},
    horizontal: { wingspan: [0.01, 0.99] },
    prims: MANTA,
  },
  "turtle-side": {
    key: "turtle-side",
    label: "Sea turtle (side view)",
    category: "animal",
    box: { w: 180, h: 110 },
    content: { x: 4, y: 20, w: 175, h: 86 },
    vertical: {},
    horizontal: { body_length: [0.02, 0.98], total_length: [0.02, 0.99] },
    flip: true,
    prims: TURTLE,
  },
  "seal-side": {
    key: "seal-side",
    label: "Seal (side view)",
    category: "animal",
    box: { w: 400, h: 130 },
    content: { x: 20, y: 30, w: 379, h: 98 },
    vertical: {},
    horizontal: { body_length: [0.06, 0.94], total_length: [0.06, 0.98] },
    prims: SEAL,
  },
  "ostrich-side": {
    key: "ostrich-side",
    label: "Ostrich (side view)",
    category: "animal",
    box: { w: 200, h: 250 },
    content: { x: 48, y: 21, w: 114, h: 227 },
    vertical: { height: [0, 0.98], shoulder_height: [0, 0.62] },
    horizontal: {},
    prims: OSTRICH,
  },
  "eagle-soaring": {
    key: "eagle-soaring",
    label: "Eagle (wings spread)",
    category: "animal",
    box: { w: 220, h: 110 },
    content: { x: 2, y: 2, w: 216, h: 108 },
    vertical: {},
    horizontal: { wingspan: [0.01, 0.99] },
    prims: EAGLE,
  },
  "penguin-front": {
    key: "penguin-front",
    label: "Penguin (front view)",
    category: "animal",
    box: { w: 58, h: 115 },
    content: { x: 1, y: 12, w: 56, h: 105 },
    vertical: { height: [0, 1] },
    horizontal: {},
    prims: PENGUIN,
  },
  "swan-side": {
    key: "swan-side",
    label: "Swan (side view)",
    category: "animal",
    box: { w: 230, h: 140 },
    content: { x: 22, y: 27, w: 126, h: 103 },
    vertical: {},
    horizontal: { wingspan: [0.01, 0.99] },
    prims: SWAN,
  },
  "crocodile-side": {
    key: "crocodile-side",
    label: "Crocodile (side view)",
    category: "animal",
    box: { w: 500, h: 95 },
    content: { x: 12, y: 18, w: 482, h: 79.5 },
    vertical: {},
    horizontal: { body_length: [0.02, 0.68], total_length: [0.02, 0.98] },
    flip: true,
    prims: CROCODILE,
  },
  "snake-side": {
    key: "snake-side",
    label: "Snake (side view)",
    category: "animal",
    box: { w: 400, h: 60 },
    content: { x: 5, y: 15.6, w: 387, h: 37.5 },
    vertical: {},
    horizontal: { body_length: [0.03, 0.97], total_length: [0.03, 0.97] },
    flip: true,
    prims: SNAKE,
  },
  "trex-side": {
    key: "trex-side",
    label: "Tyrannosaurus (side view)",
    category: "dinosaur",
    box: { w: 1200, h: 400 },
    content: { x: 56.2, y: 54, w: 895.2, h: 343.9 },
    vertical: {},
    horizontal: { body_length: [0.05, 0.78], total_length: [0.05, 0.96] },
    prims: TREX,
  },
  "raptor-side": {
    key: "raptor-side",
    label: "Dromaeosaur (side view)",
    category: "dinosaur",
    box: { w: 200, h: 70 },
    content: { x: 5.5, y: -2, w: 187.1, h: 71.6 },
    vertical: {},
    horizontal: { body_length: [0.04, 0.91], total_length: [0.04, 0.96] },
    prims: RAPTOR,
  },
  "triceratops-side": {
    key: "triceratops-side",
    label: "Triceratops (side view)",
    category: "dinosaur",
    box: { w: 900, h: 300 },
    content: { x: 173.9, y: 55, w: 652.6, h: 241.9 },
    vertical: {},
    horizontal: { body_length: [0.06, 0.82], total_length: [0.06, 0.93] },
    prims: TRICERATOPS,
  },
  "sauropod-side": {
    key: "sauropod-side",
    label: "Sauropod (side view)",
    category: "dinosaur",
    box: { w: 2100, h: 1300 },
    content: { x: 112, y: 256, w: 1198, h: 1034.8 },
    vertical: {},
    horizontal: { body_length: [0.3, 0.94], total_length: [0.05, 0.94] },
    prims: SAUROPOD,
  },
  "stegosaurus-side": {
    key: "stegosaurus-side",
    label: "Stegosaurus (side view)",
    category: "dinosaur",
    box: { w: 900, h: 400 },
    content: { x: 118.4, y: 88, w: 619.6, h: 306.8 },
    vertical: {},
    horizontal: { body_length: [0.13, 0.82], total_length: [0.13, 0.93] },
    prims: STEGOSAURUS,
  },
  "ankylosaurus-side": {
    key: "ankylosaurus-side",
    label: "Ankylosaurus (side view)",
    category: "dinosaur",
    box: { w: 800, h: 180 },
    content: { x: 112, y: 28, w: 520, h: 152.4 },
    vertical: {},
    horizontal: { body_length: [0.2, 0.78], total_length: [0.2, 0.95] },
    prims: ANKYLOSAURUS,
  },
};

export const FALLBACK_SHAPE: Record<Category, string> = {
  person: "human-neutral-front",
  animal: "bigcat-side",
  dinosaur: "trex-side",
};

export function getShape(key: string | undefined, category: Category): ShapeDef {
  const byKey = key ? SHAPES[key] : undefined;
  if (byKey) return byKey;
  return SHAPES[FALLBACK_SHAPE[category]] ?? SHAPES["human-neutral-front"];
}

export function shapeAspect(key: string, category: Category): number {
  const shape = getShape(key, category);
  return shape.content.w / shape.content.h;
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Declared spans are fractions of the drawing box, but the artwork rarely fills
 * the box exactly. Convert a span into content-relative fractions so that the
 * rendered size matches the measured value.
 */
function rebaseSpan(
  shape: ShapeDef,
  span: [number, number],
  orientation: "vertical" | "horizontal",
): [number, number] {
  const c = shape.content;
  if (orientation === "vertical") {
    const H = shape.box.h;
    const toFraction = (f: number) => (c.y + c.h - (H - f * H)) / c.h;
    const a = clamp01(toFraction(span[0]));
    const b = clamp01(toFraction(span[1]));
    return [Math.min(a, b), Math.max(a, b)];
  }
  const W = shape.box.w;
  const toFraction = (f: number) => (f * W - c.x) / c.w;
  let a = clamp01(toFraction(span[0]));
  let b = clamp01(toFraction(span[1]));
  if (shape.flip) {
    a = 1 - a;
    b = 1 - b;
  }
  return [Math.min(a, b), Math.max(a, b)];
}

export function shapeSpan(
  key: string,
  category: Category,
  dimension: Dimension,
): [number, number] {
  const shape = getShape(key, category);
  const vertical = shape.vertical[dimension];
  if (vertical) return rebaseSpan(shape, vertical, "vertical");
  const horizontal = shape.horizontal[dimension];
  if (horizontal) return rebaseSpan(shape, horizontal, "horizontal");
  return [0, 1];
}

export function shapeSupports(
  key: string,
  category: Category,
  dimension: Dimension,
): boolean {
  const shape = getShape(key, category);
  return Boolean(shape.vertical[dimension] || shape.horizontal[dimension]);
}

export function shapeForDimension(
  key: string,
  category: Category,
  dimension: Dimension,
): { aspect: number; span: [number, number]; orientation: "vertical" | "horizontal" } {
  const shape = getShape(key, category);
  const orientation: "vertical" | "horizontal" = shape.horizontal[dimension]
    ? "horizontal"
    : "vertical";
  const raw = orientation === "horizontal"
    ? shape.horizontal[dimension] ?? [0, 1]
    : shape.vertical[dimension] ?? [0, 1];
  return {
    aspect: shape.content.w / shape.content.h,
    span: rebaseSpan(shape, raw as [number, number], orientation),
    orientation,
  };
}

export function primsToSvgBody(shape: ShapeDef): string {
  return shape.prims
    .map((prim) => {
      if (prim.k === "e") {
        const rot = prim.rot ? ` transform="rotate(${prim.rot} ${prim.cx} ${prim.cy})"` : "";
        return `<ellipse cx="${prim.cx}" cy="${prim.cy}" rx="${prim.rx}" ry="${prim.ry}"${rot} />`;
      }
      if (prim.k === "r") {
        return `<rect x="${prim.x}" y="${prim.y}" width="${prim.w}" height="${prim.h}" rx="${prim.rx ?? 0}" />`;
      }
      if (prim.k === "s") {
        return `<path d="${prim.d}" fill="none" stroke="currentColor" stroke-width="${prim.w}" stroke-linecap="round" />`;
      }
      return `<path d="${prim.d}" />`;
    })
    .join("");
}

export function shapeToSvgDocument(shape: ShapeDef, color = "#334155"): string {
  const c = shape.content;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${c.x} ${c.y} ${c.w} ${c.h}" role="img" aria-label="${shape.label}"><g fill="${color}" stroke="none">${primsToSvgBody(shape)}</g></svg>`;
}
