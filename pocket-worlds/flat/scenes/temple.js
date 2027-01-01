// A temple street in the south of India as flat sheets. Spud walks with a pooja plate.
import { band, box, cloud, cut, HEIGHT, oval, palm, PATH, person, ring, strip } from '../kit.js';
import { head } from '../spud.js';
import { curve, flyer, put, tree } from '../nature.js';

const PAINT = ['#e0664f', '#3f9fa8', '#f0b840', '#d76a98', '#5aa567', '#5e7fc4', '#ef9250'];
// A temple tower: a stone gate, painted storeys that get smaller, and a vault with gold pots.
function gopuram(x, base, s, storeys) {
  const shapes = [];
  const add = (shape) => shapes.push(shape);
  const block = (color, left, y, w, h, more) => add(box(color, x + left * s, base + y * s, w * s, h * s, more));
  block('#a8937a', -168, -18, 336, 18);
  block('#c9b394', -156, -122, 312, 106);
  for (const d of [-138, -100, -62, 48, 86, 124]) { block('#a8937a', d, -108, 14, 88); block('#e3d2b4', d - 4, -112, 22, 9); }
  add(cut('#4b342c', [[x - 34 * s, base], [x - 34 * s, base - 92 * s], [x + 34 * s, base - 92 * s], [x + 34 * s, base]])); block('#ffcb62', -16, -66, 32, 66, { lit: true }); block('#8a6b4e', -44, -102, 88, 12);
  let y = -122, half = 150;
  for (let i = 0; i < storeys; i += 1) {
    const tall = 48 - i * 2.6, next = half - 104 / storeys;
    add(cut(i % 2 ? '#f2dcae' : '#eec58c', [[x - half * s, base + y * s], [x - (next + 4) * s, base + (y - tall) * s], [x + (next + 4) * s, base + (y - tall) * s], [x + half * s, base + y * s]]));
    add(cut(PAINT[(i * 3 + 1) % 7], [[x - (half + 9) * s, base + y * s], [x - (half + 3) * s, base + (y - 11) * s], [x + (half + 3) * s, base + (y - 11) * s], [x + (half + 9) * s, base + y * s]]));
    const many = Math.max(2, Math.round((half - 26) / (s < 1 ? 40 : 29)));
    for (const side of [-1, 1]) {
      for (let k = 0; k < many; k += 1) { // painted figures, each in a niche
        const px = side * (29 + ((k + 0.3) * (half - 36)) / many), color = PAINT[(k * 2 + i + (side > 0 ? 1 : 0)) % 7];
        add(cut(color, [[x + (px - 8) * s, base + (y - 11) * s], [x + (px - 6) * s, base + (y - tall * 0.66) * s], [x + (px + 6) * s, base + (y - tall * 0.66) * s], [x + (px + 8) * s, base + (y - 11) * s]]));
        add(oval(k % 2 ? '#f7dfb8' : '#d99a62', x + px * s, base + (y - tall * 0.78) * s, 5.5 * s, 6 * s));
      }
    }
    block('#b5533f', -18, -(-y) - tall * 0.9, 36, tall * 0.9 - 9); block('#4b342c', -10, y - tall * 0.74, 20, tall * 0.74 - 10, { lit: true });
    y -= tall; half = next;
  }
  block('#3f9fa8', -half - 10, y - 10, half * 2 + 20, 12);
  add(curve('#e0664f', [[-half - 4, y - 8], [-half - 8, y - 30], [-half + 10, y - 52], [0, y - 58], [half - 10, y - 52], [half + 8, y - 30], [half + 4, y - 8]].map(([a, b]) => [x + a * s, base + b * s]), { tape: true }));
  for (const side of [-1, 1]) add(oval('#f0b840', x + side * (half - 4) * s, base + (y - 28) * s, 13 * s, 17 * s));
  add(oval('#f2dcae', x, base + (y - 28) * s, 17 * s, 18 * s)); add(oval('#3f9fa8', x, base + (y - 28) * s, 9 * s, 10 * s));
  for (let k = -2; k <= 2; k += 1) { const px = x + k * (half * 0.38) * s; add(oval('#f5c542', px, base + (y - 62) * s, 7 * s, 8 * s)); add(cut('#f5c542', [[px - 4 * s, base + (y - 66) * s], [px, base + (y - 86) * s], [px + 4 * s, base + (y - 66) * s]])); }
  return shapes;
}
// An old house: a tiled roof, wooden pillars and a raised veranda.
function house(x, base, w, wall, door, upper) {
  const shapes = [], floor = base - 26, eave = floor - 92;
  if (upper) {
    shapes.push(box(wall, x - w * 0.36, eave - 96, w * 0.72, 84));
    for (const d of [-0.22, 0, 0.22]) shapes.push(box('#4f6f6a', x + d * w - 13, eave - 78, 26, 38, { lit: d !== 0 }), box('#8a5a38', x + d * w - 16, eave - 40, 32, 7));
    shapes.push(...roof(x, eave - 88, w * 0.8, 44));
  }
  shapes.push(box(wall, x - w / 2 + 12, eave - 4, w - 24, 98), box('#6b3f27', x - 21, floor - 76, 42, 76), box(door, x - 15, floor - 70, 30, 70));
  for (const d of [-1, 1]) shapes.push(box('#4f6f6a', x + d * w * 0.3 - 15, floor - 64, 30, 34, { lit: d > 0 }));
  for (const d of [-22, -11, 0, 11, 22]) shapes.push(oval('#f59a23', x + d, floor - 72 + (22 - Math.abs(d)) * 0.3, 6, 6));
  shapes.push(box('#c98d6b', x - w / 2, floor, w, 26), box('#e9dcc0', x - w / 2 - 4, floor - 5, w + 8, 9));
  for (const d of [-0.44, -0.17, 0.17, 0.44]) shapes.push(box('#7c4c2e', x + d * w - 5, eave, 10, 90), box('#a86b42', x + d * w - 9, eave + 4, 18, 9));
  for (let i = 0; i < 3; i += 1) shapes.push(box('#b9a78d', x - 24 - i * 5, floor + 5 + i * 8, 48 + i * 10, 8));
  return [...shapes, ...roof(x, eave + 8, w + 26, 50)];
}
function roof(x, low, w, h) {
  const shapes = [cut('#b9573a', [[x - w / 2, low], [x - w / 2 + 34, low - h], [x + w / 2 - 34, low - h], [x + w / 2, low]], { tape: true })];
  for (let i = 1; i < w / 30; i += 1) { const k = i / (w / 30); shapes.push(cut('#94402a', strip(6, [x - w / 2 + 34 + k * (w - 68), low - h + 4], [x - w / 2 + k * w, low - 3]))); }
  return [...shapes, box('#843a28', x - w / 2 + 28, low - h - 5, w - 56, 10)];
}
// A woman in a saree, with flowers in her hair. A child is a smaller one.
const saree = (x, base, s, color, edge) => [
  curve(color, [[x - 18 * s, base], [x - 15 * s, base - 30 * s], [x - 11 * s, base - 56 * s], [x + 11 * s, base - 56 * s], [x + 16 * s, base - 28 * s], [x + 18 * s, base]]), box(edge, x - 17 * s, base - 9 * s, 34 * s, 8 * s),
  cut(edge, [[x - 12 * s, base - 52 * s], [x - 12 * s, base - 82 * s], [x + 12 * s, base - 82 * s], [x + 12 * s, base - 52 * s]]), cut(color, [[x - 13 * s, base - 50 * s], [x + 2 * s, base - 84 * s], [x + 13 * s, base - 82 * s], [x + 12 * s, base - 50 * s]]),
  oval('#231712', x - 5 * s, base - 98 * s, 15 * s, 14 * s), oval('#a8673f', x + 2 * s, base - 95 * s, 11 * s, 12 * s), oval('#fffaf0', x - 15 * s, base - 92 * s, 4 * s, 8 * s),
];
const plate = (x, y) => [cut('#d9a030', [[x - 20, y], [x + 20, y], [x + 13, y + 9], [x - 13, y + 9]]), oval('#7a4a2a', x - 7, y - 5, 8, 8), oval('#f2c230', x + 7, y - 4, 8, 5)];
function stall(x, base, w, cloth, other) {
  const shapes = [box('#5b4032', x - w / 2 + 8, base - 138, w - 16, 138), box('#7c5a3e', x - w / 2 + 4, base - 150, 9, 150), box('#7c5a3e', x + w / 2 - 13, base - 150, 9, 150)];
  const top = [], n = 6, step = (w + 30) / n;
  for (let i = 0; i < n; i += 1) { const l = x - w / 2 - 15 + i * step; top.push(cut(i % 2 ? other : cloth, [[l, base - 130], [l + step * 0.1 + 4, base - 172], [l + step * 0.9 + 4, base - 172], [l + step, base - 130], [l + step / 2, base - 120]], { tape: i === 1 })); }
  return { back: shapes, top };
}
const chain = (x, top, length, colors) => Array.from({ length: Math.round(length / 14) }, (_, i) => oval(colors[i % colors.length], x, top + i * 14, 8, 8));
function garlandShop(x, base) {
  const { back, top } = stall(x, base, 210, '#3f9a68', '#f7ecd2');
  return [...back, ...saree(x + 8, base, 1, '#3b7fb6', '#f0b840'),
    ...[-82, -60, -38, 44, 64, 84].flatMap((d, i) => chain(x + d, base - 122, 60 - (i % 2) * 12, [['#f59a23', '#f2c230'], ['#fffaf0', '#fffaf0', '#d8432f'], ['#d8432f', '#f2c230']][i % 3])),
    box('#b9814a', x - 108, base - 52, 216, 52), ...[-76, -26, 26, 76].flatMap((d, i) => [oval(['#f59a23', '#fffaf0', '#d2447a', '#f2c230'][i], x + d, base - 58, 21, 15), cut('#8a5a34', [[x + d - 25, base - 54], [x + d + 25, base - 54], [x + d + 18, base - 32], [x + d - 18, base - 32]])]), ...top];
}
// A standing brass lamp.
const lamp = (x, base, s) => [
  cut('#b57f22', [[x - 20 * s, base], [x - 12 * s, base - 12 * s], [x + 12 * s, base - 12 * s], [x + 20 * s, base]]), box('#e0ac3a', x - 4 * s, base - 84 * s, 8 * s, 74 * s), oval('#e0ac3a', x, base - 44 * s, 8 * s, 7 * s),
  cut('#e0ac3a', [[x - 24 * s, base - 88 * s], [x + 24 * s, base - 88 * s], [x + 12 * s, base - 74 * s], [x - 12 * s, base - 74 * s]]), cut('#e0ac3a', [[x - 5 * s, base - 88 * s], [x, base - 112 * s], [x + 5 * s, base - 88 * s]]),
  ...[-19, 19].map((d) => cut('#ff9d2e', [[x + (d - 6) * s, base - 89 * s], [x + d * s, base - 106 * s], [x + (d + 6) * s, base - 89 * s]], { lit: true })),
];
function lampShop(x, base) {
  const { back, top } = stall(x, base, 200, '#c8412f', '#f5c75a');
  return [...back, ...person(x - 4, base, 1.02, '#e9dcc0', '#4b4f5c'), ...[-66, -38, 40, 68].flatMap((d) => [cut('#8a5a34', strip(6, [x + d, base - 126], [x + d, base - 108])), curve('#e0ac3a', [[x + d - 11, base - 88], [x + d - 7, base - 106], [x + d + 7, base - 106], [x + d + 11, base - 88]])]),
    box('#9c6a3e', x - 104, base - 44, 208, 44), ...[-76, -28, 26, 76].flatMap((d, i) => lamp(x + d, base - 42, 0.55 + (i % 2) * 0.12)), ...top];
}
function offeringShop(x, base) {
  const { back, top } = stall(x, base, 200, '#8a4fa0', '#f7ecd2');
  return [...back, ...person(x + 10, base, 1, '#5aa567', '#3b3f4d'), ...[-70, -44, 56].flatMap((d) => [0, 1, 2, 3].map((i) => cut(i % 2 ? '#f2c230' : '#dfb02a', strip(9, [x + d, base - 122 + i * 9], [x + d + (i % 2 ? 14 : -14), base - 108 + i * 9])))),
    box('#b9814a', x - 104, base - 50, 208, 50), ...[-84, -62, -73].map((d, i) => oval('#7a4a2a', x + d, base - 60 - (i > 1 ? 17 : 0), 12, 12)), ...[-30, -8, 14].map((d) => cut('#d8432f', [[x + d - 9, base - 50], [x + d, base - 78], [x + d + 9, base - 50]])), ...[44, 62, 80].map((d) => cut('#7a4a8a', strip(6, [x + 62, base - 50], [x + d, base - 88]))), box('#d9a030', x + 46, base - 62, 32, 14), ...top];
}
// The temple chariot at rest, with cloth drums and a flag.
function chariot(x, base) {
  const shapes = [];
  for (const d of [-66, 66]) shapes.push(oval('#6b3f27', x + d, base - 36, 36, 36), oval('#a86b42', x + d, base - 36, 25, 25), oval('#6b3f27', x + d, base - 36, 9, 9));
  shapes.push(cut('#7c4a2c', [[x - 92, base - 128], [x + 92, base - 128], [x + 70, base - 54], [x - 70, base - 54]]), box('#a86b42', x - 102, base - 138, 204, 14), box('#a86b42', x - 78, base - 90, 156, 9));
  for (const d of [-60, -30, 0, 30, 60]) shapes.push(oval('#d39a5c', x + d, base - 108, 9, 11));
  for (const d of [-66, -24, 24, 66]) shapes.push(box(d % 48 ? '#d8432f' : '#f5c75a', x + d - 8, base - 200, 16, 64));
  shapes.push(box('#4b342c', x - 15, base - 186, 30, 48), oval('#ffcb62', x, base - 158, 8, 12, { lit: true }));
  ['#d8432f', '#f7ecd2', '#3f9a68', '#f5c75a', '#d8432f'].forEach((c, i) => shapes.push(cut(c, [[x - 92 + i * 15, base - 198 - i * 22], [x - 78 + i * 15, base - 222 - i * 22], [x + 78 - i * 15, base - 222 - i * 22], [x + 92 - i * 15, base - 198 - i * 22]], { tape: i === 0 })));
  shapes.push(oval('#f5c542', x, base - 318, 9, 11), cut('#6b3f27', strip(6, [x, base - 326], [x, base - 358])), cut('#f59a23', [[x, base - 358], [x + 40, base - 346], [x, base - 334]]));
  return shapes;
}
// A kolam: petals and dots of white powder, seen flat on the ground.
const kolam = (x, y, s) => [
  ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2 + 0.2; return cut(i % 2 ? '#fffaf0' : '#f3b6c0', ring(Math.cos(a) * 44, Math.sin(a) * 44, 22, 10, a, 10).map(([px, py]) => [x + px * s, y + py * 0.36 * s])); }),
  ...Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * Math.PI * 2 + 0.2; return oval('#fffaf0', x + Math.cos(a) * 74 * s, y + Math.sin(a) * 27 * s, 6 * s, 4 * s); }), oval('#f5c75a', x, y, 13 * s, 6 * s),
];
// Strings of leaves and marigolds between poles.
function festoon(x1, x2, y, drop) {
  return Array.from({ length: 15 }, (_, i) => {
    const k = i / 14, x = x1 + (x2 - x1) * k, at = y + Math.sin(k * Math.PI) * drop;
    return i % 2 ? cut('#4f9a45', [[x - 8, at - 4], [x + 8, at - 4], [x, at + 24]]) : oval(i % 4 ? '#f59a23' : '#f2c230', x, at, 9, 9);
  });
}
const pole = (x, base, top) => [box('#8a5a38', x - 5, top, 10, base - top), oval('#f5c542', x, top - 4, 9, 9)];

const LEAF = ['#3f7540', '#57904a', '#76aa58'];
const SHEETS = [
  {
    id: 'tower', depth: 0.008,
    shapes: [...cloud(150, 230, 0.9, '#fff3dc'), ...cloud(800, 260, 0.8, '#fff3dc'), ...cloud(1400, 220, 1, '#fff3dc'),
      ...palm(700, 590, 0.9, 3), ...palm(190, 590, 0.8, 4), ...palm(1380, 590, 1, 5), ...gopuram(1060, 630, 0.82, 5), ...gopuram(425, 640, 1.06, 7),
      band('#e9d2a8', 560, 760, 0, 1), ...Array.from({ length: 20 }, (_, i) => box('#c8553f', 12 + i * 80, 566, 38, 90)), band('#b99a72', 552, 568, 0, 1)],
  },
  { id: 'lane', depth: 0.1, shapes: [...[60, 700, 1290].flatMap((x, i) => tree(x, 640, 0.62, 12 + i, LEAF)), band('#d6b287', 626, 800, 2, 2), ...[180, 330, 560, 900, 1010, 1180, 1480].flatMap((x, i) => (i % 2 ? saree(x, 646, 0.5, PAINT[i % 7], '#f5c75a') : person(x, 646, 0.5, PAINT[i % 7], '#f4ede0')))] },
  {
    id: 'houses', depth: 0.3,
    shapes: [band('#cfa67a', 664, 820, 2, 2),
      ...house(170, 684, 250, '#f1d9a5', '#3f7f8f', false), ...house(470, 684, 220, '#a9cfc0', '#b5533f', false), ...tree(680, 686, 0.85, 22, LEAF), ...house(890, 684, 250, '#eeb58d', '#3f9a68', true), ...house(1180, 684, 230, '#f1d9a5', '#8a4fa0', false), ...house(1450, 684, 236, '#b8cde0', '#b5533f', false),
      ...saree(110, 656, 0.62, '#d2447a', '#f5c75a'), ...person(1240, 656, 0.62, '#f4ede0', '#e8e2d0')],
  },
  {
    id: 'shops', depth: 0.6,
    shapes: [band('#c19a72', 708, 830, 2, 3),
      ...pole(40, 726, 470), ...pole(500, 726, 470), ...pole(960, 726, 470), ...pole(1540, 726, 470), ...festoon(40, 500, 476, 34), ...festoon(500, 960, 476, 34),
      ...garlandShop(200, 726), ...lampShop(740, 726), ...chariot(1110, 728), ...offeringShop(1400, 726), ...saree(372, 728, 0.98, '#8a4fa0', '#f5c75a'), ...plate(394, 664), ...saree(424, 728, 0.66, '#f0b840', '#d2447a')],
  },
  {
    id: 'path', depth: 1,
    shapes: [band('#b39a80', PATH - 24, HEIGHT, 1, 2), band('#d3bda0', PATH - 14, HEIGHT, 1, 2),
      ...[0, 1, 2, 3].map((r) => box('#b49c80', 0, PATH + 12 + r * 34, 1600, 6)), ...[0, 1, 2].flatMap((r) => Array.from({ length: 10 }, (_, i) => cut('#b49c80', strip(6, [60 + i * 160 + (r % 2) * 80, PATH + 14 + r * 34], [56 + i * 160 + (r % 2) * 80, PATH + 46 + r * 34])))),
      ...kolam(230, 806, 1.05), ...kolam(760, 808, 1.2), ...kolam(1300, 806, 1.1)],
  },
  {
    id: 'front', depth: 1.45,
    shapes: [band('#8f7257', 884, HEIGHT + 30, 2, 2), ...lamp(150, 902, 1.1), ...lamp(1180, 902, 1.1),
      ...[[420, '#f59a23', '#f2c230'], [530, '#d2447a', '#f7a8c4'], [900, '#fffaf0', '#f3ead6'], [1450, '#f59a23', '#d8432f']].flatMap(([x, a, b]) => [...[-32, -11, 11, 32, -20, 0, 20].map((d, i) => oval(i % 2 ? a : b, x + d, 862 - (i > 3 ? 13 : 0), 14, 12)), cut('#9c6a3e', [[x - 52, 862], [x + 52, 862], [x + 38, 904], [x - 38, 904]]), cut('#c08a4a', strip(7, [x - 48, 874], [x + 48, 874]))])],
  },
];
const PUPPETS = [
  { on: 'shops', x: 590, walk: 26, shapes: [...saree(0, 738, 1.02, '#c8412f', '#f5c75a'), ...plate(22, 672)] },
  { on: 'shops', x: 900, walk: -22, shapes: [...person(0, 740, 1.05, '#f4ede0', '#efe7d4'), ...person(-40, 740, 0.66, '#3b7fb6', '#4b4f5c')] },
  { on: 'shops', x: 1560, walk: 24, shapes: [...saree(0, 738, 1, '#3f9a68', '#d2447a'), ...person(46, 738, 1.05, '#5e7fc4', '#f4ede0')] },
  { on: 'houses', x: 700, walk: 20, shapes: saree(0, 694, 0.72, '#5e7fc4', '#f0b840') },
];

const walker = {
  w: 290, h: 340, anchor: 120, ground: 330,
  holes: [],
  paint(cut, frame) {
    const SHADE = '#b07a45', WHITE = '#fffaf0', GOLD = '#dba52f';
    const t = frame.clock * 5.5, lift = Math.abs(Math.cos(t)) * 4;
    const on = (color, points) => cut(color, points.map(([x, y]) => [x, y - lift]));
    for (const [phase, skin, cloth] of [[Math.PI, '#8f6236', '#dfd6c2'], [0, SHADE, WHITE]]) {
      const swing = Math.sin(t + phase) * 24, up = Math.max(0, Math.cos(t + phase)) * 9, foot = [112 + swing, 322 - up];
      cut(skin, strip(14, [110 + swing * 0.5, 276], foot)); cut(skin, oval('', foot[0] + 8, foot[1] + 1, 18, 7).points);
      cut(cloth, [[88, 224], [136, 224], [132 + swing * 0.8, 296 - up], [90 + swing * 0.8, 296 - up]]); cut(GOLD, strip(7, [91 + swing * 0.8, 292 - up], [131 + swing * 0.8, 292 - up]));
    }
    on('#8f6236', strip(13, [146, 198], [176, 212], [204, 204])); // the far arm
    head((c, p) => on(c, p), 110, 134, 1.08, frame);
    on(WHITE, curve('', [[66, 194], [86, 200], [112, 204], [138, 200], [158, 192], [158, 220], [148, 254], [112, 260], [76, 254], [64, 220]]).points); // the veshti
    on(GOLD, strip(7, [65, 198], [86, 205], [112, 209], [138, 205], [159, 196])); on('#dfd6c2', strip(6, [118, 212], [126, 254]));
    on(GOLD, [[178, 188], [272, 188], [256, 206], [194, 206]]); on('#f5cf6a', strip(7, [176, 188], [274, 188])); // the plate
    on('#7a4a2a', oval('', 200, 170, 17, 17).points); on('#5a3420', [[193, 157], [200, 140], [207, 157]]);
    for (const x of [222, 232, 242]) on('#f2c230', strip(9, [x - 4, 184], [x + 2, 170], [x - 2, 154]));
    for (const [x, c] of [[186, '#f59a23'], [216, '#d8432f'], [234, '#fffaf0'], [248, '#d2447a']]) on(c, oval('', x, 184, 8, 7).points);
    const flame = 5 + Math.sin(frame.clock * 11) * 2;
    on('#b57f22', [[250, 176], [272, 176], [267, 187], [255, 187]]); on('#ff9d2e', [[254, 176], [261, 156 - flame], [268, 176]]);
    on(SHADE, strip(14, [134, 204], [166, 222], [212, 210]));
  },
};

export default {
  sky: { day: ['#86bfe0', '#ffdca0'], evening: ['#241f50', '#dd7a5c'] },
  orb: { day: '#ffcb5c', evening: '#f6edd0' },
  ground: '#8f7257',
  pace: 0.36,
  sheets: SHEETS,
  puppets: PUPPETS,
  ride: walker,
  actions: [
    { label: 'Temple bell', sound: 'call', effect: { type: 'cross', y: 230, speed: 300, shapes: [[0, 0], [-60, 34], [-70, -30], [-130, 8], [-180, 46], [-200, -24], [-260, 14]].flatMap(([x, y], i) => put(flyer(i % 3 ? '#8f98a8' : '#f4f1ea', i % 3 ? '#6d7688' : '#d9d6d0', '#4a4038'), x, y, 0.75)) } },
    { label: 'Shower petals', sound: 'cheer', effect: { type: 'fall', colors: ['#f59a23', '#d2447a', '#f2c230', '#fffaf0', '#d8432f'], count: 46, size: [10, 7], from: 120 } },
  ],
};
