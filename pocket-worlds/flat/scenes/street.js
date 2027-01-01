// A busy city street as flat sheets. Spud drives an auto rickshaw.
import { band, box, cloud, cut, HEIGHT, oval, PATH, person, random, ring, strip, TILE } from '../kit.js';
import { head } from '../spud.js';

const DARK = '#2b2d36', CREAM = '#f6ead0', GLASS = '#486780';
const line = (color, width, ...points) => cut(color, strip(width, ...points));

// Pale blocks far away. Whole blocks fill the tile, so the join does not show.
function skyline(color, base, low, high, wide, seed) {
  const next = random(seed);
  const shapes = [];
  for (let x = 0; x < TILE - 20; x += wide) {
    const h = low + next() * (high - low), w = wide * (0.72 + next() * 0.24);
    shapes.push(box(color, x + 4, base - h, w, h));
    if (next() > 0.45) shapes.push(box(color, x + w * 0.35, base - h - 24, w * 0.3, 28));
    else shapes.push(box(color, x + w * 0.5, base - h - 46, 7, 50));
  }
  return shapes;
}
function clockGate(x, base) {
  const stone = '#c98f6b', dark = '#a46a4e';
  return [
    box(stone, x - 92, base - 190, 50, 190), box(stone, x + 42, base - 190, 50, 190),
    cut(stone, [[x - 104, base - 176], [x - 104, base - 232], [x + 104, base - 232], [x + 104, base - 176], [x + 42, base - 150], [x + 24, base - 176], [x - 24, base - 176], [x - 42, base - 150]]),
    box(dark, x - 112, base - 242, 224, 13),
    box(stone, x - 36, base - 344, 72, 104), box(dark, x - 44, base - 352, 88, 12),
    cut(dark, [[x - 36, base - 352], [x, base - 404], [x + 36, base - 352]]),
    oval('#fff3cf', x, base - 296, 25, 25, { lit: true }),
    line(DARK, 6, [x, base - 296], [x, base - 314]), line(DARK, 6, [x, base - 296], [x + 13, base - 290]),
  ];
}
function tank(x, base, color = '#30343e') {
  return [box('#77685c', x - 20, base - 16, 7, 16), box('#77685c', x + 13, base - 16, 7, 16), box(color, x - 25, base - 58, 50, 44), oval(color, x, base - 58, 25, 8), box('#50566a', x - 25, base - 40, 50, 6)];
}
function windowOf(x, y, shutter, lit) {
  return [
    box(CREAM, x - 25, y - 5, 50, 68),
    box(lit ? '#ffcf7a' : GLASS, x - 18, y, 36, 56, { lit }),
    box(shutter, x - 38, y - 2, 18, 60), box(shutter, x + 20, y - 2, 18, 60),
    cut(CREAM, [[x - 34, y - 8], [x - 28, y - 18], [x + 28, y - 18], [x + 34, y - 8]]),
  ];
}
function balcony(x, y, w, color, plants) {
  const shapes = [box(CREAM, x, y, w, 10), box(color, x, y - 36, w, 7)];
  for (let i = 0; i <= Math.floor(w / 17); i += 1) shapes.push(box(color, x + (i * (w - 6)) / Math.floor(w / 17), y - 34, 6, 35));
  for (const px of plants) shapes.push(oval('#3f8a4a', x + px, y - 46, 15, 13), oval('#5aa653', x + px + 9, y - 52, 9, 9), box('#b9643f', x + px - 9, y - 38, 20, 14));
  return shapes;
}
function awning(x, y, w, color, other = CREAM) {
  const count = Math.round(w / 30), step = w / count;
  return Array.from({ length: count }, (_, i) => {
    const a = x + i * step, t = (v) => x + w / 2 + (v - x - w / 2) * 0.9;
    return cut(i % 2 ? other : color, [[t(a), y], [t(a + step), y], [a + step, y + 32], [a + step / 2, y + 43], [a, y + 32]]);
  });
}
// Pictures on the signs, in place of words.
const ICONS = {
  potato: (x, y) => [oval('#c98f4e', x, y, 22, 16), oval('#8f6236', x - 7, y - 4, 4, 3), oval('#8f6236', x + 8, y + 4, 4, 3)],
  tea: (x, y) => [cut('#fff6e0', [[x - 15, y - 9], [x + 13, y - 9], [x + 9, y + 15], [x - 11, y + 15]]), cut('#b9643f', [[x - 13, y - 4], [x + 11, y - 4], [x + 10, y + 3], [x - 12, y + 3]]), line('#fff6e0', 6, [x + 12, y - 4], [x + 21, y], [x + 11, y + 8])],
  book: (x, y) => [cut('#fff6e0', [[x - 25, y - 11], [x, y - 5], [x, y + 15], [x - 25, y + 9]]), cut('#f2dfb4', [[x + 25, y - 11], [x, y - 5], [x, y + 15], [x + 25, y + 9]])],
  shirt: (x, y) => [cut('#fff6e0', [[x - 9, y - 14], [x + 9, y - 14], [x + 24, y - 5], [x + 18, y + 4], [x + 11, y], [x + 11, y + 16], [x - 11, y + 16], [x - 11, y], [x - 18, y + 4], [x - 24, y - 5]])],
  tool: (x, y) => [cut('#fff6e0', ring(x, y, 17, 17, 0, 12)), oval('#4a2f7a', x, y, 7, 7), ...[0, 1, 2, 3].map((i) => box('#fff6e0', x + Math.cos(i * 1.57) * 19 - 4, y + Math.sin(i * 1.57) * 19 - 4, 8, 8))],
  flower: (x, y) => [...[0, 1, 2, 3, 4].map((i) => oval('#fff6e0', x + Math.cos(i * 1.257) * 11, y + Math.sin(i * 1.257) * 11, 9, 9)), oval('#f2b824', x, y, 7, 7)],
};
const GOODS = {
  potato: (x, y, w) => Array.from({ length: 3 }, (_, k) => k).flatMap((k) => [...Array.from({ length: 4 }, (_, i) => oval(['#c98f4e', '#d9542f', '#5aa653'][k], x + 28 + k * (w / 3) + i * 13, y - 48, 9, 8)), box('#a9763f', x + 16 + k * (w / 3), y - 44, 58, 24)]),
  tea: (x, y, w) => [box('#8a5a38', x + 14, y - 52, w - 28, 52), box('#d9a25a', x + 10, y - 58, w - 20, 9), oval('#aab0ba', x + 52, y - 74, 20, 17), line('#aab0ba', 6, [x + 68, y - 76], [x + 86, y - 88]), ...[0, 1, 2, 3].map((i) => box('#c9783f', x + 106 + i * 18, y - 74, 11, 16))],
  book: (x, y, w) => Array.from({ length: 22 }, (_, i) => box(['#c8372f', '#3566b8', '#f2b824', '#4f9a48', '#6d3f8f'][(i * 3) % 5], x + 18 + (i % 11) * ((w - 36) / 11), y - (i > 10 ? 76 : 30) - (i % 3) * 5, 12, 26 + (i % 3) * 5)),
  shirt: (x, y, w) => [box(DARK, x + 14, y - 92, w - 28, 6), ...[0, 1, 2, 3].map((i) => cut(['#d4607c', '#f2b824', '#2f9e97', '#3566b8'][i], [[x + 24 + i * 44, y - 86], [x + 50 + i * 44, y - 86], [x + 58 + i * 44, y - 20], [x + 16 + i * 44, y - 20]]))],
  tool: (x, y, w) => [...[0, 1, 2].flatMap((i) => [oval(DARK, x + 44 + i * 60, y - 34, 27, 27), oval('#aab0ba', x + 44 + i * 60, y - 34, 12, 12)]), box('#c8372f', x + w - 50, y - 86, 34, 16)],
  flower: (x, y, w) => Array.from({ length: 4 }, (_, i) => i).flatMap((i) => [oval(['#d4607c', '#f2b824', '#fff6e0', '#ee7f2d'][i], x + 36 + i * (w - 70) / 3, y - 56, 20, 17), oval('#4f9a48', x + 36 + i * (w - 70) / 3, y - 42, 15, 8), box('#3566b8', x + 23 + i * (w - 70) / 3, y - 38, 27, 36)]),
};
function shopHouse({ x, w, top, wall, trim, kind, sign, roof, seed }) {
  const base = 702, next = random(seed), middle = x + w / 2;
  const shapes = [box(wall, x, top, w, base - top), box(CREAM, x - 3, top - 10, w + 6, 16), box(trim, x, 486, w, 9)];
  const floors = top < 270 ? 2 : 1;
  for (let f = 0; f < floors; f += 1) {
    const y = 406 - f * 120;
    for (const side of [-1, 1]) shapes.push(...windowOf(middle + side * w * 0.25, y, trim, next() > 0.45));
    if ((f + seed) % 2) shapes.push(...balcony(x + 10, y + 74, w - 20, DARK, [34, w - 58]));
    else shapes.push(box(trim, x + 12, y + 66, w - 24, 8));
  }
  shapes.push(box('#ffdf9c', x + 12, 566, w - 24, base - 566, { lit: false }), box('#8a5a3a', x + 12, 600, w - 24, 6));
  shapes.push(...GOODS[kind](x + 8, base - 6, w - 16), box(trim, x, 560, 13, base - 560), box(trim, x + w - 13, 560, 13, base - 560));
  shapes.push(box(sign, x + 16, 500, w - 32, 46, { tape: seed % 2 === 0 }), ...ICONS[kind](middle, 522), ...[-1, 1].map((s) => box('#fff6e0', middle + s * (w * 0.27) - 24, 518, 48, 8)));
  shapes.push(...awning(x - 4, 552, w + 8, trim));
  return [...roof === 'tank' ? tank(x + w * 0.3, top - 8) : roof === 'wash' ? [
    line('#77685c', 6, [x + 30, top - 8], [x + 30, top - 62]), line('#77685c', 6, [x + w - 30, top - 8], [x + w - 30, top - 62]), line('#77685c', 6, [x + 30, top - 58], [x + w - 30, top - 58]),
    ...[0, 1, 2, 3].map((i) => box(['#ee7f2d', '#fff6e0', '#3566b8', '#d4607c'][i], x + 48 + i * (w - 90) / 4, top - 56, 28, 38 - (i % 2) * 10)),
  ] : [line('#50566a', 6, [x + w - 50, top - 8], [x + w - 50, top - 76]), line('#50566a', 6, [x + w - 78, top - 66], [x + w - 22, top - 66]), line('#50566a', 6, [x + w - 70, top - 50], [x + w - 30, top - 50]), ...tank(x + 46, top - 8, '#3b6f9a')], ...shapes];
}
function pole(x, base) {
  const wood = '#5a5560';
  return [
    box(wood, x - 7, base - 440, 14, 440), box(wood, x - 48, base - 424, 96, 10), box(wood, x - 38, base - 392, 76, 9),
    box('#7a8290', x + 8, base - 366, 32, 46), box('#565e6c', x + 8, base - 352, 32, 6),
    line(wood, 8, [x, base - 290], [x - 46, base - 306], [x - 66, base - 298]), cut('#3a4652', [[x - 90, base - 288], [x - 78, base - 306], [x - 54, base - 306], [x - 44, base - 288]]), oval('#fff2b8', x - 67, base - 285, 17, 8, { lit: true }),
    box('#f2b824', x - 8, base - 92, 16, 22), box(DARK, x - 8, base - 70, 16, 22),
  ];
}
// A cable that hangs between two points.
const cable = (x1, y1, x2, y2, sag) => line('#3a3c48', 6, ...Array.from({ length: 9 }, (_, i) => [x1 + ((x2 - x1) * i) / 8, y1 + ((y2 - y1) * i) / 8 + Math.sin((i / 8) * Math.PI) * sag]));
function scooter(x, base, color, rider) {
  const shapes = [
    oval(DARK, x - 42, base - 18, 18, 18), oval('#aab0ba', x - 42, base - 18, 7, 7), oval(DARK, x + 46, base - 18, 18, 18), oval('#aab0ba', x + 46, base - 18, 7, 7),
    ...(rider ? [cut('#3b3f4d', [[x - 24, base - 66], [x + 4, base - 66], [x + 18, base - 28], [x + 2, base - 24], [x - 8, base - 48], [x - 26, base - 48]]), cut(rider, [[x - 26, base - 60], [x - 20, base - 104], [x + 2, base - 104], [x + 4, base - 60]]), line('#a8673f', 9, [x - 6, base - 96], [x + 14, base - 78], [x + 32, base - 82]), oval('#a8673f', x - 6, base - 117, 13, 14), cut('#f2b824', [[x - 23, base - 118], [x - 20, base - 134], [x - 6, base - 140], [x + 8, base - 132], [x + 10, base - 118]])] : []),
    cut(color, [[x - 66, base - 34], [x - 54, base - 56], [x - 12, base - 58], [x - 4, base - 26], [x + 20, base - 24], [x + 30, base - 82], [x + 40, base - 82], [x + 50, base - 38], [x + 34, base - 14], [x - 24, base - 14], [x - 30, base - 32]]),
    cut(DARK, [[x - 56, base - 56], [x - 50, base - 66], [x - 12, base - 66], [x - 8, base - 56]]),
    line(DARK, 7, [x + 24, base - 88], [x + 42, base - 84]), oval('#fff2b8', x + 42, base - 74, 7, 8),
  ];
  return shapes;
}
function bus(x, base) {
  const shapes = [cut('#c8372f', [[x - 190, base - 26], [x - 190, base - 168], [x - 178, base - 182], [x + 176, base - 182], [x + 192, base - 160], [x + 196, base - 26]], { tape: true }), box(CREAM, x - 190, base - 82, 386, 16), box('#f2b824', x - 190, base - 66, 386, 7)];
  for (let i = 0; i < 6; i += 1) {
    const wx = x - 176 + i * 52;
    shapes.push(box('#ffe0a0', wx, base - 156, 42, 54));
    if (i !== 2) shapes.push(oval(['#a8673f', '#8f5636', '#bd7d4f'][i % 3], wx + 21, base - 122, 11, 12), oval('#2a1c14', wx + 21, base - 131, 12, 7), box(['#3566b8', '#4f9a48', '#d4607c', '#ee7f2d'][i % 4], wx + 8, base - 112, 26, 10));
  }
  shapes.push(box(GLASS, x + 146, base - 160, 42, 64), oval('#fff2b8', x + 188, base - 46, 8, 9), box('#6d3f8f', x - 120, base - 210, 62, 28), box('#a9763f', x - 48, base - 206, 54, 24), box('#4f9a48', x + 18, base - 202, 44, 20));
  for (const dx of [-116, 118]) shapes.push(oval(DARK, x + dx, base - 28, 29, 29), oval('#aab0ba', x + dx, base - 28, 12, 12));
  return shapes;
}
function stall(x, base) {
  return [
    box('#8a5a38', x - 62, base - 128, 8, 128), box('#8a5a38', x + 54, base - 128, 8, 128), ...awning(x - 76, base - 150, 152, '#ee7f2d'),
    ...person(x - 6, base - 12, 1, '#2f9e97', '#3b3f4d'), box('#a9763f', x - 66, base - 50, 132, 50), box('#c79a63', x - 70, base - 56, 140, 9),
    ...[0, 1, 2, 3, 4].map((i) => oval(i % 2 ? '#8fbf4d' : '#5f9a3c', x - 50 + i * 25, base - 64, 14, 12)),
  ];
}
function dog(x, base) {
  const coat = '#c79a63';
  return [
    ...[-22, -10, 14, 24].map((d) => line(coat, 7, [x + d, base - 20], [x + d + 3, base])), oval(coat, x, base - 28, 32, 13), line(coat, 7, [x - 28, base - 32], [x - 44, base - 52], [x - 36, base - 58]),
    oval(coat, x + 36, base - 44, 14, 12), oval('#a87a48', x + 47, base - 39, 9, 6), cut('#8a5a38', [[x + 26, base - 54], [x + 30, base - 66], [x + 38, base - 53]]),
  ];
}
const bird = (x, y, s, up) => [oval('#7c8598', x, y, 16 * s, 8 * s), oval('#5f677a', x + 15 * s, y - 6 * s, 7 * s, 6 * s), cut('#aeb6c6', [[x - 8 * s, y - 2 * s], [x - 14 * s, y - up * 28 * s], [x + 9 * s, y - 3 * s]]), cut('#5f677a', [[x - 12 * s, y], [x - 30 * s, y - 5 * s], [x - 28 * s, y + 6 * s]])];

const HOUSES = [
  { x: 6, w: 248, top: 250, wall: '#39a39a', trim: '#c8452f', kind: 'potato', sign: '#4f7f3a', roof: 'tank', seed: 1 },
  { x: 262, w: 226, top: 318, wall: '#eaa843', trim: '#1f7f78', kind: 'tea', sign: '#b3372f', roof: 'wash', seed: 2 },
  { x: 496, w: 258, top: 232, wall: '#d96f86', trim: '#4a5f8a', kind: 'book', sign: '#1f7f78', roof: 'mast', seed: 3 },
  { x: 762, w: 264, top: 322, wall: '#7c9bd0', trim: '#d9732c', kind: 'shirt', sign: '#8a3f7c', roof: 'wash', seed: 5 },
  { x: 1034, w: 264, top: 244, wall: '#e5d3a8', trim: '#3f8a5a', kind: 'flower', sign: '#c8452f', roof: 'mast', seed: 8 },
  { x: 1306, w: 288, top: 312, wall: '#cf7a50', trim: '#3b5f8a', kind: 'tool', sign: '#4a2f7a', roof: 'tank', seed: 7 },
];
const dashes = Array.from({ length: 10 }, (_, i) => box('#f3ead2', 20 + i * 160, PATH + 32, 84, 11));
const kerb = Array.from({ length: 20 }, (_, i) => box(i % 2 ? '#f4efe0' : '#2f333e', i * 80, 720, 80, 14));
function plant(x, y, s, bloom) {
  return [...[-2, -1, 0, 1, 2].map((i) => cut(i % 2 ? '#4f9a48' : '#2f6e3a', [[x - 6 * s + i * 6 * s, y - 30 * s], [x + i * 24 * s, y - (88 - Math.abs(i) * 14) * s], [x + 6 * s + i * 6 * s, y - 30 * s]])), oval(bloom, x - 20 * s, y - 70 * s, 9 * s, 9 * s), oval(bloom, x + 22 * s, y - 74 * s, 9 * s, 9 * s), cut('#b9643f', [[x - 28 * s, y - 36 * s], [x + 28 * s, y - 36 * s], [x + 20 * s, y + 20], [x - 20 * s, y + 20]])];
}
const cone = (x, y) => [cut('#ee7f2d', [[x - 22, y], [x - 6, y - 62], [x + 6, y - 62], [x + 22, y]]), cut('#fff6e0', [[x - 16, y - 20], [x - 11, y - 38], [x + 11, y - 38], [x + 16, y - 20]]), box('#c85a1e', x - 30, y - 6, 60, 12)];

const SHEETS = [
  { id: 'clouds', depth: 0.03, shapes: [...cloud(200, 190, 1.2), ...cloud(620, 130, 0.9), ...cloud(1010, 210, 1), ...cloud(1400, 150, 1.1)] },
  { id: 'skyline', depth: 0.07, shapes: [...skyline('#b9cbd6', 640, 250, 400, 100, 3), band('#b9cbd6', 600, 760, 0, 1)] },
  { id: 'rooftops', depth: 0.15, shapes: [...skyline('#98aebc', 660, 190, 330, 133, 9), ...clockGate(712, 530), ...clockGate(1420, 530), band('#98aebc', 515, 780, 0, 1)] },
  { id: 'houses', depth: 0.42, shapes: HOUSES.flatMap(shopHouse) },
  {
    id: 'walk', depth: 0.6,
    shapes: [
      band('#c9b79a', 696, 800, 0, 1), ...kerb,
      cable(0, 300, 420, 300, 46), cable(420, 300, 1220, 300, 74), cable(1220, 300, TILE, 300, 46), cable(0, 334, 420, 332, 60), cable(420, 332, 1220, 332, 96), cable(1220, 332, TILE, 334, 60),
      ...pole(420, 716), ...pole(1220, 716), ...scooter(130, 716, '#3566b8'), ...scooter(266, 716, '#ee7f2d'), ...stall(700, 716), ...person(820, 716, 1, '#d4607c', '#4a3d5c'), ...person(860, 716, 0.7, '#f2b824', '#3566b8'),
      ...person(1040, 714, 1.05, '#4f9a48', '#3b3f4d'), ...dog(1110, 716), ...scooter(1440, 716, '#4f9a48'),
    ],
  },
  { id: 'road', depth: 0.8, shapes: [band('#62636d', 730, 850, 0, 1)] },
  { id: 'path', depth: 1, shapes: [band('#50525d', PATH - 16, HEIGHT, 2, 3), ...dashes, oval('#3d3f49', 480, PATH + 86, 46, 11), oval('#62636d', 1130, PATH + 80, 70, 9)] },
  { id: 'front', depth: 1.5, shapes: [band('#d6c6a8', 874, HEIGHT + 30, 0, 1), ...Array.from({ length: 16 }, (_, i) => box(i % 2 ? '#f2b824' : DARK, i * 100, 866, 100, 15)), ...plant(160, 886, 0.9, '#d4607c'), ...cone(640, 888), ...cone(712, 890), ...plant(1160, 886, 1, '#f2b824')] },
];

// The auto rickshaw: a yellow cloth hood on a green body, open at the side.
const rickshaw = {
  w: 370, h: 320, anchor: 190, ground: 308,
  paint(cut2, frame) {
    const { spin, clock } = frame;
    const GREEN = '#1f8a6c', YELLOW = '#f5bd2b', RED = '#c8372f';
    const tyre = (x, y, r) => {
      cut2(DARK, ring(x, y, r, r));
      cut2('#b9c0ca', ring(x, y, r * 0.56, r * 0.56));
      for (let i = 0; i < 3; i += 1) { const a = spin + (i * Math.PI) / 3; cut2('#5d6470', strip(5, [x - Math.cos(a) * r * 0.5, y - Math.sin(a) * r * 0.5], [x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5]), { clean: true }); }
      cut2(RED, ring(x, y, r * 0.2, r * 0.2, 0, 8));
    };
    cut2('#8a5a38', [[72, 40], [76, 14], [136, 12], [140, 40]]); // luggage on the roof
    cut2('#3566b8', [[146, 40], [146, 20], [200, 20], [200, 40]]);
    cut2('#f6ead0', strip(6, [104, 12], [106, 40]));
    cut2('#264e58', [[56, 62], [262, 58], [306, 210], [300, 262], [46, 262]]); // the dark inside
    cut2(RED, [[62, 150], [104, 146], [112, 214], [62, 214]]); // the back seat
    for (let i = 0; i < 5; i += 1) cut2(['#ee7f2d', '#f2b824'][i % 2], ring(112 + i * 32, 82 + Math.sin(clock * 3 + i) * 2, 8, 8, 0, 8)); // flowers along the roof
    head(cut2, 190, 158, 0.88, frame);
    cut2('#b07a45', strip(11, [208, 200], [238, 206], [262, 190])); // the arm to the handle
    cut2(DARK, strip(8, [252, 182], [274, 186], [284, 226]));
    cut2(GREEN, [[32, 204], [150, 204], [162, 236], [236, 238], [252, 204], [300, 196], [330, 226], [338, 262], [300, 264], [262, 276], [126, 276], [118, 250], [66, 250], [50, 272], [30, 262]], { tape: true });
    cut2(YELLOW, [[32, 218], [154, 218], [160, 230], [31, 230]]);
    cut2('#f6ead0', ring(194, 257, 10, 10, 0, 10)); // a flower on the side
    for (let i = 0; i < 5; i += 1) cut2(RED, ring(194 + Math.cos(i * 1.257) * 10, 257 + Math.sin(i * 1.257) * 10, 5, 5, 0, 8));
    cut2(YELLOW, [[28, 206], [30, 92], [44, 56], [78, 38], [232, 36], [266, 50], [274, 66], [92, 72], [74, 94], [72, 206]]); // the hood
    for (const x of [112, 158, 204]) cut2('#d69a18', strip(6, [x, 40], [x + 2, 68]));
    cut2('#264e58', [[38, 110], [60, 108], [60, 150], [38, 152]]); // the small back window
    cut2(DARK, strip(8, [266, 60], [304, 200])); // the windscreen post
    cut2(DARK, strip(6, [284, 120], [306, 112])); cut2('#b9c0ca', ring(310, 112, 8, 12, 0, 10)); // the mirror
    cut2('#ffe9a0', ring(328, 222, 11, 13, 0, 12)); // the headlight
    const sway = Math.sin(clock * 4) * 4;
    cut2(DARK, strip(4, [270, 70], [270 + sway, 92])); cut2('#f2d23c', ring(270 + sway, 96, 8, 9, 0, 10)); cut2('#4f9a48', strip(6, [270 + sway, 104], [268 + sway * 1.5, 122]));
    tyre(92, 272, 35);
    tyre(304, 276, 31);
    cut2(GREEN, [[264, 262], [276, 242], [304, 234], [334, 244], [346, 266], [330, 262], [304, 252], [282, 262]]); // the mudguard
    cut2('#8d93a1', strip(8, [34, 262], [22, 272]));
    for (let i = 0; i < 2; i += 1) { const t = (clock * 1.4 + i * 0.5) % 1; cut2('#d9d6d0', ring(20 - t * 12, 274 - t * 18, 4 + t * 7, 4 + t * 6, 0, 8), { clean: true }); }
  },
};

export default {
  sky: { day: ['#79bfe0', '#fde6c0'], evening: ['#1d2350', '#d0705f'] },
  orb: { day: '#ffdb78', evening: '#f4efd8' },
  ground: '#d6c6a8',
  sheets: SHEETS,
  puppets: [
    { on: 'walk', x: 560, walk: 18, shapes: person(0, 718, 1.05, '#3566b8', '#4a3d5c') },
    { on: 'walk', x: 960, walk: -22, shapes: person(0, 718, 1, '#c8372f', '#39506b') },
    { on: 'road', x: 1250, walk: 70, shapes: bus(0, 744) },
    { on: 'road', x: 320, walk: 105, shapes: scooter(0, 748, '#c8372f', '#2f9e97') },
    { on: 'road', x: 820, walk: 88, shapes: scooter(0, 748, '#6d3f8f', '#ee7f2d') },
  ],
  ride: rickshaw,
  actions: [
    { label: 'Horn', sound: 'horn', effect: { type: 'ring', at: [336, 200] } },
    { label: 'Bell', sound: 'whistle', effect: { type: 'cross', y: 330, speed: 330, shapes: [...bird(0, 0, 1.2, 1), ...bird(-70, 40, 1, -0.7), ...bird(-90, -44, 1.1, 1), ...bird(-160, 6, 1, 1), ...bird(-190, 66, 0.9, -0.7)] } },
    { label: 'Wave', sound: 'cheer', effect: { type: 'hop', by: 60 } },
  ],
};
