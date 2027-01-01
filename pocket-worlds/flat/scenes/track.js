// A toy race track in a living room, as flat sheets. Spud drives a wind-up car and is as small as a toy.
import { band, box, cloud, cut, HEIGHT, oval, PATH, random, ring, strip, TILE } from '../kit.js';
import { head } from '../spud.js';

const DARK = '#2b2d36', CREAM = '#f9efd8', ORANGE = '#f0702a', BLUE = '#2f7fc4', RED = '#d23c32', YELLOW = '#f5bd2b', GREEN = '#4f9f5a', WOOD = '#a86f42';
const TOYS = [RED, BLUE, YELLOW, GREEN, '#8a5bb0', ORANGE];
const line = (color, width, ...points) => cut(color, strip(width, ...points));

function frame(x, y, w, h, paint) {
  return [box(WOOD, x, y, w, h, { tape: true }), box(CREAM, x + 10, y + 10, w - 20, h - 20), ...paint(x + w / 2, y + h / 2)];
}
function windowWall(x) {
  const top = 190, w = 380, h = 320;
  return [
    box('#fffaf0', x, top, w, 16), box('#fffaf0', x, top, 16, h), box('#fffaf0', x + w - 16, top, 16, h), box('#fffaf0', x, top + h - 18, w, 18),
    box('#fffaf0', x + w / 2 - 7, top, 14, h), box('#fffaf0', x, top + 136, w, 12), box('#e8d9b8', x - 20, top + h - 4, w + 40, 20),
    line(WOOD, 12, [x - 74, top - 20], [x + w + 74, top - 20]),
    ...[-1, 1].flatMap((s) => {
      const at = (d) => (s < 0 ? x + 22 - d : x + w - 22 + d);
      return [cut('#e2694f', [[at(0), top - 16], [at(90), top - 16], [at(96), top + h + 60], [at(34), top + h + 60], [at(24), top + 170]]), ...[34, 66].map((d) => cut('#f2937a', [[at(d), top - 14], [at(d + 11), top - 14], [at(d + 20), top + h + 56], [at(d + 8), top + h + 56]]))];
    }),
  ];
}
function shelf(x, y, w, seed) {
  const next = random(seed), shapes = [];
  let at = x + 12;
  while (at < x + w - 90) { const bw = 13 + next() * 13, h = 48 + next() * 34; shapes.push(box(TOYS[Math.floor(next() * 6)], at, y - h, bw, h)); if (next() > 0.5) shapes.push(box(CREAM, at, y - h + 12, bw, 7)); at += bw + 1; }
  shapes.push(oval('#3f8a4a', x + w - 46, y - 58, 26, 24), oval('#62ab55', x + w - 30, y - 70, 16, 15), cut('#c9683f', [[x + w - 68, y - 38], [x + w - 24, y - 38], [x + w - 32, y], [x + w - 60, y]]));
  return [...shapes, box(WOOD, x, y, w, 13), box('#7c4e2c', x + 24, y + 13, 10, 22), box('#7c4e2c', x + w - 34, y + 13, 10, 22)];
}
function clock(x, y) {
  return [oval(RED, x, y, 50, 50), oval(CREAM, x, y, 40, 40), ...[0, 1, 2, 3].map((i) => oval(DARK, x + Math.cos(i * 1.57) * 31, y + Math.sin(i * 1.57) * 31, 4, 4)), line(DARK, 7, [x, y], [x, y - 25]), line(DARK, 7, [x, y], [x + 19, y + 9])];
}
function sofa(x, base) {
  const c = '#2f8f8a', d = '#24736f';
  return [
    box('#7c4e2c', x + 34, base - 24, 22, 24), box('#7c4e2c', x + 424, base - 24, 22, 24),
    cut(c, [[x + 24, base - 60], [x + 26, base - 236], [x + 46, base - 254], [x + 434, base - 254], [x + 454, base - 236], [x + 456, base - 60]], { tape: true }),
    cut('#3da39c', [[x + 62, base - 120], [x + 64, base - 226], [x + 234, base - 226], [x + 236, base - 120]]), cut('#3da39c', [[x + 244, base - 120], [x + 246, base - 226], [x + 416, base - 226], [x + 418, base - 120]]),
    box(d, x + 50, base - 124, 380, 50), box(c, x + 20, base - 80, 440, 58),
    cut(c, [[x, base - 20], [x - 4, base - 150], [x + 14, base - 172], [x + 50, base - 172], [x + 66, base - 150], [x + 64, base - 20]]), cut(c, [[x + 416, base - 20], [x + 414, base - 150], [x + 430, base - 172], [x + 466, base - 172], [x + 484, base - 150], [x + 480, base - 20]]),
    cut(YELLOW, [[x + 84, base - 124], [x + 74, base - 196], [x + 146, base - 206], [x + 156, base - 130]]), line(ORANGE, 8, [x + 80, base - 158], [x + 150, base - 168]),
    cut('#e2694f', [[x + 330, base - 128], [x + 342, base - 204], [x + 410, base - 192], [x + 398, base - 122]]),
  ];
}
function lamp(x, base) {
  return [oval(DARK, x, base - 6, 46, 10), box(DARK, x - 5, base - 350, 10, 346), cut('#ffdf8c', [[x - 68, base - 330], [x - 40, base - 430], [x + 40, base - 430], [x + 68, base - 330]], { lit: true })];
}
function toyCabinet(x, base) {
  const shapes = [box(WOOD, x, base - 190, 360, 176), box('#c88c58', x - 10, base - 202, 380, 18), box('#7c4e2c', x + 16, base - 16, 18, 16), box('#7c4e2c', x + 326, base - 16, 18, 16)];
  for (let i = 0; i < 3; i += 1) shapes.push(box('#c88c58', x + 14 + i * 114, base - 172, 104, 144), oval(CREAM, x + 66 + i * 114, base - 100, 9, 9));
  // a robot, a radio and a globe
  const t = base - 202;
  shapes.push(box('#8aa0b4', x + 40, t - 66, 56, 52), box('#aebfce', x + 46, t - 108, 44, 38), oval('#ffd971', x + 58, t - 90, 7, 7, { lit: true }), oval('#ffd971', x + 79, t - 90, 7, 7, { lit: true }), box(RED, x + 64, t - 126, 8, 18), box('#5f7488', x + 46, t - 14, 15, 14), box('#5f7488', x + 76, t - 14, 15, 14), line('#5f7488', 9, [x + 40, t - 56], [x + 24, t - 32]), line('#5f7488', 9, [x + 96, t - 56], [x + 114, t - 74]), oval(RED, x + 68, t - 40, 9, 9));
  shapes.push(box('#c9683f', x + 146, t - 72, 106, 72), oval(CREAM, x + 176, t - 36, 22, 22), oval(DARK, x + 176, t - 36, 9, 9), box(CREAM, x + 206, t - 58, 36, 16), oval(YELLOW, x + 214, t - 22, 7, 7), oval(YELLOW, x + 236, t - 22, 7, 7), line(DARK, 6, [x + 236, t - 72], [x + 262, t - 124]));
  shapes.push(box(DARK, x + 290, t - 10, 44, 10), box(DARK, x + 308, t - 26, 8, 18), oval(BLUE, x + 312, t - 60, 38, 38), cut(GREEN, [[x + 290, t - 82], [x + 314, t - 88], [x + 318, t - 62], [x + 300, t - 50]]), cut(GREEN, [[x + 322, t - 60], [x + 342, t - 62], [x + 334, t - 40]]));
  return shapes;
}
// A raised track: a colored line with a pale edge, on toy supports.
function rail(points, base, every = 2) {
  const shapes = [];
  points.forEach(([x, y], i) => { if (i % every === 1 && y < base - 34) shapes.push(box('#7d6aa8', x - 7, y, 14, base - y), box('#5f4f88', x - 20, base - 10, 40, 12)); });
  return [...shapes, cut(ORANGE, strip(26, ...points)), cut('#ffd9a8', strip(7, ...points.map(([x, y]) => [x, y - 10])))];
}
function loop(x, base, r) {
  const arc = (a0, a1, n, rr) => Array.from({ length: n }, (_, i) => { const a = a0 + ((a1 - a0) * i) / (n - 1); return [x + Math.cos(a) * rr, base - r + Math.sin(a) * rr]; });
  const shapes = [cut('#7d6aa8', [[x - r - 44, base], [x - r - 16, base - r * 1.5], [x - r - 2, base - r * 1.5], [x - r - 20, base]]), cut('#7d6aa8', [[x + r + 44, base], [x + r + 16, base - r * 1.5], [x + r + 2, base - r * 1.5], [x + r + 20, base]])];
  for (let i = 0; i < 4; i += 1) {
    const a = Math.PI / 2 + i * (Math.PI / 2);
    shapes.push(cut(ORANGE, strip(28, ...arc(a, a + Math.PI / 2 + 0.03, 8, r))), cut('#ffd9a8', strip(7, ...arc(a, a + Math.PI / 2 + 0.03, 8, r - 10))));
  }
  for (let i = 0; i < 8; i += 1) { const a = i * 0.785 + 0.4; shapes.push(oval('#7d6aa8', x + Math.cos(a) * (r + 5), base - r + Math.sin(a) * (r + 5), 8, 8)); }
  return shapes;
}
function toyCar(x, base, color, other) {
  return [
    cut('#9fd0e6', [[x - 30, base - 44], [x - 16, base - 70], [x + 16, base - 70], [x + 30, base - 44]]), oval(CREAM, x - 4, base - 62, 12, 14), cut(other, [[x - 18, base - 62], [x - 14, base - 76], [x + 4, base - 78], [x + 12, base - 62]]),
    cut(color, [[x - 74, base - 18], [x - 74, base - 46], [x - 40, base - 52], [x + 30, base - 50], [x + 70, base - 36], [x + 76, base - 18]]), box(other, x - 74, base - 34, 146, 8), cut(other, [[x - 84, base - 62], [x - 54, base - 62], [x - 58, base - 46], [x - 72, base - 46]]),
    ...[-44, 44].flatMap((d) => [oval(DARK, x + d, base - 17, 18, 17), oval(YELLOW, x + d, base - 17, 8, 8)]),
  ];
}
function block(x, base, s, color, mark) {
  return [box(color, x, base - s, s, s), box(CREAM, x + s * 0.14, base - s * 0.86, s * 0.72, s * 0.72), ...mark(x + s / 2, base - s / 2, s * 0.24, color)];
}
const disc = (x, y, r, c) => [oval(c, x, y, r, r)];
const tri = (x, y, r, c) => [cut(c, [[x - r, y + r], [x, y - r], [x + r, y + r]])];
const star = (x, y, r, c) => [cut(c, Array.from({ length: 10 }, (_, i) => [x + Math.sin(i * 0.628) * r * (i % 2 ? 0.5 : 1.25), y - Math.cos(i * 0.628) * r * (i % 2 ? 0.5 : 1.25)]))];
const heart = (x, y, r, c) => [cut(c, [[x, y + r * 1.1], [x - r * 1.1, y - r * 0.1], [x - r * 0.6, y - r], [x, y - r * 0.4], [x + r * 0.6, y - r], [x + r * 1.1, y - r * 0.1]])];
function books(x, base, sizes) {
  let y = base;
  return sizes.flatMap(([w, h, dx, color]) => { y -= h; return [box(color, x + dx, y, w, h), box(CREAM, x + dx + w - 16, y + 5, 16, h - 10), box(YELLOW, x + dx + 20, y, 9, h)]; });
}
function cat(x, base) {
  const c = '#e39a4a', d = '#c0742c';
  return [
    line(c, 24, [x - 120, base - 22], [x - 170, base - 34], [x - 186, base - 78], [x - 160, base - 96]),
    cut(c, [[x - 140, base], [x - 142, base - 62], [x - 104, base - 110], [x - 30, base - 122], [x + 44, base - 104], [x + 84, base - 50], [x + 86, base]], { tape: true }),
    ...[0, 1, 2].map((i) => cut(d, [[x - 104 + i * 42, base - 112 + (i === 1 ? -8 : 0)], [x - 84 + i * 42, base - 118], [x - 92 + i * 40, base - 66]])),
    line(c, 24, [x + 50, base - 12], [x + 148, base - 11]), oval(CREAM, x + 150, base - 12, 14, 12),
    cut(c, [[x + 46, base - 148], [x + 48, base - 202], [x + 82, base - 172]]), cut(c, [[x + 142, base - 148], [x + 142, base - 202], [x + 106, base - 172]]), cut('#f2b7a0', [[x + 55, base - 166], [x + 56, base - 186], [x + 70, base - 172]]), cut('#f2b7a0', [[x + 133, base - 166], [x + 133, base - 186], [x + 118, base - 172]]),
    oval(c, x + 95, base - 126, 56, 50), cut(d, [[x + 86, base - 176], [x + 104, base - 176], [x + 95, base - 148]]), oval(CREAM, x + 96, base - 104, 27, 19),
    oval('#fffdf0', x + 74, base - 134, 12, 13), oval('#fffdf0', x + 117, base - 134, 12, 13), oval('#2f6e3a', x + 77, base - 133, 6, 10), oval('#2f6e3a', x + 120, base - 133, 6, 10), cut('#c8574a', [[x + 88, base - 116], [x + 104, base - 116], [x + 96, base - 106]]),
  ];
}
function teddy(x, base) {
  const c = '#a8703f', d = '#dcae78';
  return [oval(c, x - 32, base - 148, 16, 16), oval(c, x + 32, base - 148, 16, 16), oval(c, x, base - 50, 48, 50), oval(d, x, base - 48, 28, 32), oval(c, x - 42, base - 14, 26, 16), oval(c, x + 42, base - 14, 26, 16), oval(c, x - 48, base - 66, 15, 28), oval(c, x + 48, base - 66, 15, 28), oval(c, x, base - 118, 44, 40), oval(d, x, base - 106, 20, 15), oval(DARK, x - 16, base - 124, 5, 6), oval(DARK, x + 16, base - 124, 5, 6), oval(DARK, x, base - 112, 7, 5), cut(RED, [[x - 26, base - 88], [x, base - 78], [x + 26, base - 88], [x + 26, base - 68], [x, base - 76], [x - 26, base - 68]])];
}
const rings = (x, base) => [box(WOOD, x - 5, base - 128, 10, 120), ...[58, 49, 40, 31, 22].map((r, i) => oval([RED, ORANGE, YELLOW, GREEN, BLUE][i], x, base - 14 - i * 23, r, 13)), oval(RED, x, base - 130, 13, 13)];
function crayon(x, y, turn, color, s = 1) {
  const at = (a, b) => [x + (a * Math.cos(turn) - b * Math.sin(turn)) * s, y + (a * Math.sin(turn) + b * Math.cos(turn)) * s];
  return [cut(color, [at(-80, -14), at(60, -14), at(66, -7), at(92, -5), at(92, 5), at(66, 7), at(60, 14), at(-80, 14)]), cut(CREAM, [at(-54, -14), at(36, -14), at(36, 14), at(-54, 14)]), cut(color, [at(-44, -5), at(26, -5), at(26, 5), at(-44, 5)])];
}
const HILL = Array.from({ length: 23 }, (_, i) => [630 + i * 44, 638 - Math.max(0, Math.sin((i / 22) * Math.PI * 3)) * 120 - Math.sin((i / 22) * Math.PI) * 70]);
// The wall goes above y = 0, because a tall phone shows more of the top.
// The wall is in parts around the two windows, so the sky shows through them by day and by night.
const WINDOWS = [250, 1080], PAPER = '#f7dfb4', STRIPE = '#f2d3a0';
const wall = [
  box(PAPER, -10, -500, TILE + 20, 696), box(PAPER, -10, 504, TILE + 20, 156), box(PAPER, -10, 190, 266, 320), box(PAPER, 624, 190, 462, 320), box(PAPER, 1454, 190, 156, 320),
  ...Array.from({ length: 20 }, (_, i) => i * 80 + 20).flatMap((x) => (WINDOWS.some((w) => x + 34 > w && x < w + 380) ? [box(STRIPE, x, -500, 34, 690), box(STRIPE, x, 510, 34, 100)] : [box(STRIPE, x, -500, 34, 1110)])),
];
const garden = [
  ...[120, 560, 980, 1400].flatMap((x, i) => cloud(x, 262 + (i % 2) * 34, 0.7)), band('#a9d48c', 400, 620, 16, 3), band('#7fbd6c', 436, 620, 10, 5),
  ...[60, 330, 470, 760, 1060, 1210, 1500].flatMap((x, i) => [box(WOOD, x - 6, 430, 12, 70), oval(i % 2 ? '#4f9a52' : '#62ab55', x, 408, 36 + (i % 3) * 6, 44)]),
];

const SHEETS = [
  { id: 'garden', depth: 0.04, shapes: garden },
  {
    id: 'window', depth: 0.08,
    shapes: [
      ...wall, ...WINDOWS.flatMap(windowWall), ...shelf(800, 330, 230, 4), ...shelf(800, 470, 230, 8), ...clock(74, 250),
      ...frame(690, 190, 84, 108, (x, y) => [oval(GREEN, x, y + 18, 24, 12), oval(RED, x, y - 6, 15, 15), line(GREEN, 6, [x, y + 8], [x, y + 24])]),
      box('#fff8e8', 0, 596, TILE, 40),
    ],
  },
  { id: 'furniture', depth: 0.18, shapes: [band('#c98d58', 628, 800, 0, 1), ...Array.from({ length: 8 }, (_, i) => box('#b87b48', i * 200 + 60, 656 + (i % 2) * 26, 130, 7)), ...sofa(90, 650), ...lamp(660, 650), ...toyCabinet(790, 650), ...lamp(1240, 650), ...books(1330, 650, [[190, 34, 0, RED], [160, 30, 14, BLUE], [176, 38, 6, GREEN], [130, 28, 24, '#8a5bb0']]), ...teddy(1420, 520)] },
  {
    id: 'loops', depth: 0.36,
    shapes: [band('#4f8f9a', 664, 820, 0, 1), band('#f6e3bd', 676, 684, 0, 1), ...loop(300, 668, 148), ...rail([[0, 656], [180, 656], [300, 656], [430, 656], [630, 638]], 668, 9), ...rail(HILL, 672, 3), ...rail([[1598, 638], [1600, 656]], 668, 9)],
  },
  {
    id: 'toys', depth: 0.62,
    shapes: [
      band('#d8654f', 704, HEIGHT, 0, 1), ...Array.from({ length: 20 }, (_, i) => cut(i % 2 ? YELLOW : CREAM, [[i * 80 + 12, 728], [i * 80 + 40, 712], [i * 80 + 68, 728], [i * 80 + 40, 742]])),
      ...block(30, 720, 76, RED, star), ...block(112, 720, 76, BLUE, tri), ...block(70, 644, 76, YELLOW, heart), ...cat(470, 722), ...rings(740, 720),
      ...books(850, 720, [[180, 30, 0, BLUE], [150, 34, 16, YELLOW], [166, 28, 4, RED]]), ...block(1100, 720, 80, GREEN, disc), ...block(1186, 720, 80, '#8a5bb0', star), ...block(1142, 640, 80, ORANGE, tri), oval(RED, 1386, 672, 50, 50), cut(CREAM, [[1337, 662], [1435, 662], [1435, 684], [1337, 684]]), ...star(1386, 673, 17, YELLOW), ...crayon(1510, 704, -0.14, GREEN),
    ],
  },
  { id: 'lane', depth: 0.84, shapes: [band('#1f5f98', 742, 800, 0, 1), band(BLUE, 736, 766, 0, 1), box('#a9d6ef', 0, 737, TILE, 7)] },
  {
    id: 'path', depth: 1,
    shapes: [
      band('#b87b48', 850, HEIGHT, 0, 1), ...Array.from({ length: 8 }, (_, i) => [box('#7d6aa8', i * 200 + 80, 800, 40, 80), box('#5f4f88', i * 200 + 62, 870, 76, 14)]).flat(),
      band('#c24f16', 790, 824, 0, 1), band(ORANGE, PATH - 2, 800, 0, 1), box('#ffd9a8', 0, PATH - 4, TILE, 8), ...Array.from({ length: 16 }, (_, i) => box(CREAM, i * 100 + 16, 778, 56, 8)),
      ...[0, 1, 2, 3].flatMap((i) => [box('#7d6aa8', i * 400 + 180, PATH - 2, 44, 70), oval('#d9d2ec', i * 400 + 202, 782, 7, 7), oval('#d9d2ec', i * 400 + 202, 812, 7, 7)]),
    ],
  },
  { id: 'front', depth: 1.5, shapes: [...crayon(140, 890, 0.06, RED, 1.2), ...crayon(330, 896, -0.1, BLUE, 1.1), ...block(560, 920, 74, YELLOW, star), ...crayon(880, 892, 0.1, GREEN, 1.2), oval('#8a5bb0', 1120, 896, 36, 36), oval('#b894d6', 1110, 884, 10, 8), ...crayon(1370, 892, -0.05, ORANGE, 1.2)] },
];

// A wind-up racing car. The key in its back turns.
const car = {
  w: 350, h: 300, anchor: 180, ground: 284,
  paint(put, pose) {
    const { spin, clock: time } = pose;
    const tyre = (x, y, r) => {
      put(DARK, ring(x, y, r, r));
      put(YELLOW, ring(x, y, r * 0.62, r * 0.62));
      for (let i = 0; i < 5; i += 1) { const a = spin + i * 1.257; put(RED, strip(7, [x, y], [x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5]), { clean: true }); }
      put(CREAM, ring(x, y, r * 0.2, r * 0.2, 0, 8));
    };
    const wide = Math.cos(time * 3) * 24; // the key turns
    put('#c9962a', strip(10, [44, 188], [14, 188]));
    for (const s of [-1, 1]) put(YELLOW, ring(14, 188 + s * wide * 0.8, 10, Math.max(5, Math.abs(wide) * 0.75), 0, 12));
    put('#4a1f24', [[104, 196], [112, 164], [222, 168], [226, 200]]); // the seat
    const flap = Math.sin(time * 9) * 7;
    put(BLUE, [[136, 166], [98, 156 + flap], [70, 168 - flap], [78, 182 - flap], [104, 174 + flap], [138, 182]]); // the scarf
    head(put, 168, 122, 0.95, pose);
    put(BLUE, strip(15, [134, 172], [168, 180], [200, 170]));
    put('#9fd0e6', [[228, 196], [244, 146], [254, 146], [258, 198]]); // the windscreen
    put('#b07a45', strip(11, [188, 184], [212, 186], [226, 174]));
    put(DARK, strip(8, [220, 158], [234, 190]));
    put(RED, [[34, 250], [30, 204], [48, 184], [108, 184], [124, 200], [222, 202], [270, 198], [316, 212], [336, 236], [334, 254]], { tape: true });
    put('#a82a26', [[34, 256], [32, 236], [336, 238], [334, 258]]);
    put(CREAM, [[42, 206], [110, 206], [122, 216], [264, 214], [318, 222], [324, 230], [36, 226]]);
    put(CREAM, ring(172, 228, 24, 22));
    put(BLUE, Array.from({ length: 10 }, (_, i) => [172 + Math.sin(i * 0.628) * (i % 2 ? 8 : 17), 228 - Math.cos(i * 0.628) * (i % 2 ? 8 : 17)])); // a star, in place of a number
    put(YELLOW, [[20, 168], [78, 160], [80, 174], [22, 182]]); // the wing
    put(DARK, strip(8, [56, 176], [60, 190]));
    put('#fff0b0', ring(326, 224, 9, 11, 0, 10));
    for (const y of [240, 252]) put('#aab4c0', strip(8, [112, y], [140, y]));
    tyre(84, 250, 34);
    tyre(276, 252, 32);
  },
};
const rocket = [
  cut(ORANGE, [[-96, -14], [-150, 0], [-96, 14]]), cut(YELLOW, [[-94, -8], [-124, 0], [-94, 8]]), cut(BLUE, [[-96, -20], [-118, -58], [-44, -26]]), cut(BLUE, [[-96, 20], [-118, 58], [-44, 26]]),
  cut(CREAM, [[-98, -24], [20, -30], [70, -16], [96, 0], [70, 16], [20, 30], [-98, 24]], { tape: true }), cut(RED, [[44, -24], [70, -16], [98, 0], [70, 16], [44, 24]]), oval(BLUE, 4, 0, 16, 16), oval('#a9d6ef', 4, 0, 10, 10), box(RED, -74, -25, 14, 50),
];

export default {
  sky: { day: ['#7cc4ec', '#d9f0f2'], evening: ['#161c48', '#5f5f9c'] },
  orb: { day: '#ffe08a', evening: '#f4efd8' },
  ground: '#b87b48',
  sheets: SHEETS,
  puppets: [
    { on: 'lane', x: 300, walk: 90, shapes: toyCar(0, 740, GREEN, CREAM) },
    { on: 'lane', x: 980, walk: -60, shapes: toyCar(0, 740, '#8a5bb0', YELLOW) },
    { on: 'lane', x: 1500, walk: 130, shapes: toyCar(0, 740, YELLOW, BLUE) },
  ],
  ride: car,
  pace: 1.25,
  actions: [
    { label: 'Toy rocket', sound: 'roar', effect: { type: 'cross', y: 330, speed: 520, shapes: rocket } },
    { label: 'Jump', sound: 'whistle', effect: { type: 'hop', by: 130 } },
    { label: 'Horn', sound: 'horn', effect: { type: 'ring', at: [330, 205] } },
  ],
};
