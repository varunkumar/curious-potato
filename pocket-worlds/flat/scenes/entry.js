// The hero entry: Spud in dark sunglasses walks beside a black vintage car, through a dusty yard.
import { band, box, cloud, cut, HEIGHT, oval, palm, PATH, random, ring, strip, TILE } from '../kit.js';
import { head } from '../spud.js';

const INK = '#1f2027', GLOSS = '#454958', CHROME = '#d9dce2', RED = '#b8322a';
const SKIN = '#b07a45', DEEP = '#8f6236';

// ---- The car. It fits x 20 to 540, with its wheels on `base`. One drawing serves Spud's car and the convoy.
function car(cut, base, spin) {
  const y = (up) => base - up;
  const put = (color, ...points) => cut(color, points.map(([x, up]) => [x, y(up)]));
  put('#33353f', [60, 62], [480, 62], [470, 34], [80, 34]); // the frame under the body
  put(INK, [64, 60], [56, 110], [72, 146], [88, 196], [112, 212], [290, 212], [312, 200], [330, 146], [476, 138], [484, 60]);
  put('#14151a', [84, 198], [108, 220], [292, 220], [318, 200]); // roof
  for (const [a, b, c, d] of [[108, 176, 102, 176], [188, 244, 188, 244], [256, 290, 256, 304]]) put('#f0c987', [a, 196], [b, 196], [d, 150], [c, 150]);
  for (const x of [182, 250]) cut('#0f1014', strip(6, [x, y(146)], [x, y(66)]));
  cut(CHROME, strip(6, [72, y(142)], [330, y(142)], [474, y(134)]));
  for (const x of [196, 264]) cut(CHROME, strip(7, [x, y(126)], [x + 20, y(126)]));
  for (let i = 0; i < 5; i += 1) cut(GLOSS, strip(7, [362 + i * 20, y(120)], [356 + i * 20, y(80)])); // bonnet slots
  put(CHROME, [474, 152], [494, 146], [498, 60], [474, 56]); // the grille, seen from its side
  put(RED, [478, 152], [488, 176], [494, 150]);
  // Wings, the running board and the wheels
  for (const x of [118, 436]) cut(INK, [...Array.from({ length: 13 }, (_, i) => [x - Math.cos((i / 12) * Math.PI) * 70, y(46) - Math.sin((i / 12) * Math.PI) * 62]), [x + 50, y(40)], [x - 50, y(40)]]);
  cut(GLOSS, strip(8, [72, y(78)], [92, y(98)], [118, y(104)], [144, y(98)]));
  cut(GLOSS, strip(8, [390, y(78)], [410, y(98)], [436, y(104)], [462, y(98)]));
  cut('#6b4a33', strip(13, [170, y(38)], [384, y(38)]));
  for (const x of [118, 436]) {
    cut('#0f1014', ring(x, y(42), 42, 42, 0, 22));
    cut('#f3ead8', ring(x, y(42), 31, 31, 0, 20));
    cut(RED, ring(x, y(42), 22, 22, 0, 16));
    for (let i = 0; i < 3; i += 1) {
      const a = spin + (i * Math.PI) / 3;
      cut(CHROME, strip(5, [x - Math.cos(a) * 21, y(42) - Math.sin(a) * 21], [x + Math.cos(a) * 21, y(42) + Math.sin(a) * 21]));
    }
    cut(CHROME, ring(x, y(42), 8, 8, 0, 10));
  }
  cut(CHROME, strip(9, [494, y(50)], [528, y(50)], [532, y(36)]));
  cut(CHROME, strip(9, [56, y(50)], [32, y(50)], [28, y(36)]));
  cut(CHROME, ring(504, y(118), 17, 20)); // headlamp
  cut('#ffe28a', ring(512, y(118), 11, 17));
}

// Spud's path is nearer than the car, so his feet are lower.
const ride = {
  w: 560, h: 330, anchor: 290, ground: 314,
  paint(cut, frame) {
    const { spin, clock } = frame;
    car(cut, 300, spin);
    for (let i = 0; i < 7; i += 1) { // dust behind each wheel
      const t = (clock * 0.45 + i / 7) % 1, from = i % 2 ? 404 : 84;
      cut(i % 3 ? '#e2b983' : '#efd2a3', ring(from - t * 62, 298 - t * 30, 8 + t * 20, 6 + t * 13, 0, 12));
    }
    const x = 302, swing = Math.sin(spin), step = Math.abs(Math.cos(spin)) * 4;
    const hip = 222 - step;
    const leg = (turn, color, trouser) => {
      const s = Math.sin(turn), lift = Math.max(0, Math.cos(turn)) * 14;
      const foot = [x + s * 34, 306 - lift], knee = [x + s * 17 + 7, (hip + foot[1]) / 2];
      cut(trouser, strip(21, [x + s * 4, hip - 12], knee, [foot[0], foot[1] - 9]));
      cut(color, [[foot[0] - 11, foot[1] - 11], [foot[0] + 8, foot[1] - 11], [foot[0] + 24, foot[1] - 1], [foot[0] + 24, foot[1] + 6], [foot[0] - 12, foot[1] + 6]]);
    };
    const flap = (k) => Math.sin(clock * 3 - k) * 7;
    leg(spin + Math.PI, '#5a2c1c', '#d8ccb4');
    cut(DEEP, strip(12, [x + 34, 190 - step], [x + 54 - swing * 8, 214 - step], [x + 50 - swing * 26, 238 - step])); // far arm
    // The long scarf blows back over the black car
    cut('#d8402f', [[x - 30, 168 - step], [x - 78, 154 + flap(1)], [x - 130, 168 + flap(2)], [x - 118, 196 + flap(2)], [x - 74, 184 + flap(1)], [x - 30, 204 - step]]);
    leg(spin, '#7a3b24', '#f4ead4');
    head(cut, x, 152 - step, 1, frame);
    const at = (dx, dy) => [x + dx, 152 - step + dy];
    cut('#d8402f', [at(-46, 20), at(-20, 36), at(16, 40), at(46, 26), at(44, 44), at(14, 58), at(-24, 55), at(-48, 38)]);
    cut('#f0b93a', [at(-44, 32), at(-20, 47), at(14, 50), at(45, 37), at(44, 44), at(14, 58), at(-24, 55), at(-46, 40)]);
    // Sunglasses
    cut('#111217', strip(7, at(-46, -18), at(-14, -16)));
    cut('#111217', strip(8, at(-16, -21), at(54, -21)));
    cut('#111217', [at(-18, -24), at(16, -24), at(14, -4), at(5, 4), at(-9, 3), at(-17, -6)]);
    cut('#111217', [at(20, -24), at(55, -24), at(54, -6), at(46, 3), at(31, 4), at(22, -4)]);
    for (const dx of [-10, 28]) cut('#8fb4cf', strip(5, at(dx, -8), at(dx + 9, -18)));
    cut(SKIN, strip(13, [x - 38, 182 - step], [x - 52 + swing * 10, 210 - step], [x - 36 + swing * 30, 236 - step]));
  },
};

// ---- The yard
function crane(x, base, s, color, turn) {
  const top = base - 360 * s, d = turn * s, shapes = [];
  for (const side of [-1, 1]) shapes.push(box(color, x + side * 15 * s - 4, top, 8, 360 * s));
  for (let i = 0; i < 9; i += 1) shapes.push(cut(color, strip(6, [x - 15 * s, base - i * 40 * s], [x + 15 * s, base - (i + 1) * 40 * s])));
  shapes.push(
    cut(color, strip(13 * s, [x - 90 * d, top], [x + 260 * d, top])), cut(color, strip(6, [x - 84 * d, top], [x, top - 62 * s], [x + 240 * d, top])),
    box(color, x - 6, top - 64 * s, 12, 66 * s), box('#6d4437', x - 90 * d - 20 * s, top, 40 * s, 34 * s), box(color, x - 20 * s, top + 6, 40 * s, 30 * s),
    cut(color, strip(6, [x + 190 * d, top], [x + 190 * d, top + 120 * s])), box('#8f4a35', x + 190 * d - 28 * s, top + 120 * s, 56 * s, 28 * s),
  );
  return shapes;
}
function container(x, y, w, color, dark) {
  const shapes = [box(color, x, y - 66, w, 66)];
  for (let i = 1; i < w / 22; i += 1) shapes.push(box(dark, x + i * 22 - 4, y - 58, 8, 50));
  return shapes;
}
function warehouse(x, base, bays) {
  const w = bays * 130, shapes = [box('#a9644a', x, base - 200, w, 200)];
  for (let i = 0; i < bays; i += 1) {
    const l = x + i * 130;
    shapes.push(
      cut(i % 2 ? '#7a5147' : '#8a5d50', [[l - 4, base - 196], [l - 4, base - 286], [l + 134, base - 210], [l + 134, base - 196]], { tape: i === 2 }),
      cut('#ffd98a', [[l + 8, base - 212], [l + 8, base - 262], [l + 44, base - 242], [l + 44, base - 212]], { lit: true }),
    );
    if (i % 2) {
      shapes.push(box('#5b6b73', l + 18, base - 140, 94, 140));
      for (let k = 0; k < 5; k += 1) shapes.push(box('#73858d', l + 22, base - 132 + k * 26, 86, 10));
    } else {
      for (const dx of [20, 72]) shapes.push(box('#4d3a3a', l + dx - 5, base - 155, 48, 64), box('#ffc868', l + dx, base - 150, 17, 54, { lit: true }), box('#ffc868', l + dx + 21, base - 150, 17, 54, { lit: true }));
      shapes.push(box('#8c4b38', l, base - 50, 130, 50), box('#c27a5a', l + 10, base - 42, 44, 10), box('#c27a5a', l + 68, base - 28, 44, 10));
    }
  }
  return shapes;
}
function fan(x, base, s, shirt, legs, up, skin) { // a person in the crowd with both arms up
  const shapes = [
    box(legs, x - 12 * s, base - 46 * s, 24 * s, 46 * s),
    cut(shirt, [[x - 15 * s, base - 42 * s], [x - 13 * s, base - 88 * s], [x + 13 * s, base - 88 * s], [x + 15 * s, base - 42 * s]]),
  ];
  for (const side of [-1, 1]) shapes.push(cut(skin, strip(8 * s, [x + side * 12 * s, base - 82 * s], [x + side * 25 * s, base - (up ? 104 : 66) * s], [x + side * (up ? 20 : 12) * s, base - (up ? 134 : 62) * s])));
  return [...shapes, oval(skin, x, base - 102 * s, 13 * s, 14 * s), oval('#2a1c14', x - 2, base - 110 * s, 14 * s, 9 * s)];
}
const SHIRTS = ['#e4572e', '#3f7f9a', '#f0b93a', '#5f9a5b', '#a6487a', '#f2e6cf', '#4f63a8'];
const SKINS = ['#a8673f', '#8a5230', '#bd7d4e'];
function crowd(x, base, count, seed) {
  const next = random(seed), shapes = [];
  for (const [row, dy] of [[0, -34], [1, 0]]) {
    for (let i = 0; i < count; i += 1) shapes.push(...fan(x + i * 46 + row * 22 + next() * 10, base + dy, 0.95 + next() * 0.15, SHIRTS[Math.floor(next() * 7)], row ? '#3f3a48' : '#54424a', next() > 0.3, SKINS[Math.floor(next() * 3)]));
  }
  for (let i = -0.3; i < count; i += 2) shapes.push(box('#8a5a34', x + i * 46, base - 62, 10, 72));
  return [...shapes, cut('#b9753f', strip(11, [x - 26, base - 46], [x + count * 46 + 24, base - 42]))];
}
function drummer(x, base, shirt) {
  return [
    ...fan(x, base, 1.1, shirt, '#f4ead4', false, '#8a5230'),
    oval('#8f3a28', x + 12, base - 54, 40, 27), oval('#f6ead0', x + 46, base - 54, 11, 27), oval('#f6ead0', x - 22, base - 54, 9, 25),
    cut('#f0b93a', strip(6, [x - 14, base - 76], [x + 8, base - 32], [x + 34, base - 76])),
    cut('#6e4b2c', strip(7, [x + 24, base - 92], [x + 62, base - 66])),
  ];
}
function fire(x, base) {
  return [
    cut('#ff8a2b', [[x - 22, base - 66], [x - 26, base - 100], [x - 8, base - 92], [x + 2, base - 138], [x + 14, base - 96], [x + 26, base - 108], [x + 22, base - 66]], { lit: true }),
    cut('#ffe07a', [[x - 11, base - 66], [x - 8, base - 88], [x + 3, base - 108], [x + 12, base - 66]], { lit: true }),
    box('#4b5a66', x - 27, base - 72, 54, 72), box('#6b7c88', x - 29, base - 54, 58, 8), box('#6b7c88', x - 29, base - 26, 58, 8),
  ];
}
function flag(x, base, color) {
  return [box('#6e4b2c', x - 4, base - 260, 8, 260), cut(color, [[x + 4, base - 258], [x + 46, base - 246], [x + 92, base - 256], [x + 80, base - 228], [x + 94, base - 200], [x + 46, base - 192], [x + 4, base - 200]], { tape: true })];
}
function garland(x0, x1, y) { // marigolds on a sagging line
  return Array.from({ length: 15 }, (_, i) => oval(i % 2 ? '#f59a23' : '#f3c53a', x0 + ((x1 - x0) * i) / 14, y + Math.sin((i / 14) * Math.PI) * 42, 11, 10));
}
const tyre = (x, y, s) => [oval('#2c2b30', x, y, 40 * s, 15 * s), oval('#77695c', x, y - 2 * s, 18 * s, 6 * s)];
const bits = (y, deep, count, seed, colors) => {
  const next = random(seed);
  return Array.from({ length: count }, () => cut(colors[Math.floor(next() * colors.length)], ring(20 + next() * (TILE - 40), y + next() * deep, 7 + next() * 7, 4 + next() * 3, next() * 3, 8)));
};
function weed(x, y, s) {
  return [-2, -1, 0, 1, 2].map((i) => cut(i % 2 ? '#8f8a3c' : '#a89a48', [[x + i * 7 * s - 5 * s, y], [x + i * 20 * s, y - (50 - Math.abs(i) * 11) * s], [x + i * 7 * s + 5 * s, y]]));
}

const convoy = [];
car((color, points) => convoy.push({ color, points: points.map(([x, y]) => [(x - 280) * 0.72, 716 + (y - 300) * 0.72]) }), 300, 0.4);

const SHEETS = [
  { id: 'smoke', depth: 0.03, shapes: [...cloud(150, 190, 1.2, '#f6cf98'), ...cloud(560, 120, 1, '#fbdfb0'), ...cloud(1000, 220, 1.3, '#f3c58c'), ...cloud(1400, 140, 0.9, '#fbdfb0')] },
  { id: 'cranes', depth: 0.08, shapes: [band('#d98f5c', 500, 640, 12, 3), ...crane(210, 560, 0.95, '#a55f45', 1), ...crane(840, 560, 1.1, '#96543f', -1), ...crane(1220, 560, 0.8, '#b06a4c', 1), band('#c07a52', 545, 660, 9, 5)] },
  {
    id: 'containers', depth: 0.18,
    shapes: [
      band('#cf965f', 606, 760, 6, 3),
      ...container(20, 618, 200, '#3f7f8a', '#33697a'), ...container(60, 552, 180, '#c8573a', '#a8442d'), ...container(250, 618, 190, '#d9a13c', '#b98430'),
      ...container(900, 618, 200, '#5f8a5b', '#4c7349'), ...container(920, 552, 180, '#3f6f9a', '#335c82'), ...container(940, 486, 150, '#d9a13c', '#b98430'), ...container(1120, 618, 190, '#c8573a', '#a8442d'),
      ...palm(560, 620, 1, 5), ...palm(1400, 620, 1.1, 8),
    ],
  },
  {
    id: 'warehouse', depth: 0.34,
    shapes: [
      band('#dba76c', 656, 800, 7, 2), ...warehouse(70, 668, 6),
      // The yard gate with a plain hoarding, and the wall on both sides of it
      box('#b9785a', 905, 570, 180, 98), box('#8c4b38', 900, 560, 190, 14), box('#b9785a', 1370, 570, 190, 98), box('#8c4b38', 1365, 560, 200, 14),
      box('#7a4434', 1085, 420, 30, 250), box('#7a4434', 1345, 420, 30, 250), cut('#f0b93a', [[1070, 360], [1390, 352], [1390, 440], [1070, 446]], { tape: true }),
      cut('#d8402f', [[1084, 372], [1376, 365], [1376, 428], [1084, 433]]), cut('#f6e3b8', ring(1230, 399, 27, 24)), cut('#1f2027', strip(12, [1206, 394], [1254, 394])), oval('#1f2027', 1220, 401, 10, 9), oval('#1f2027', 1241, 401, 10, 9),
      ...[930, 1010, 1400, 1480].flatMap((x, i) => [box('#f4e6c8', x, 592, 52, 62), oval(SHIRTS[i], x + 26, 616, 14, 15), box(SHIRTS[i + 2], x + 8, 636, 36, 10)]),
    ],
  },
  {
    id: 'crowd', depth: 0.6,
    shapes: [
      band('#d79c60', 712, 830, 6, 3),
      ...flag(40, 716, '#d8402f'), ...crowd(90, 716, 7, 3), ...garland(44, 470, 470), ...flag(470, 716, '#f0b93a'), ...fire(520, 722),
      ...drummer(600, 726, '#d8402f'), ...drummer(700, 728, '#f0b93a'),
      ...flag(800, 716, '#d8402f'), ...crowd(850, 716, 8, 9), ...garland(804, 1270, 470), ...flag(1272, 716, '#f0b93a'), ...fire(1330, 722),
      box('#a8683a', 1420, 656, 76, 66), cut('#7d4a28', strip(9, [1424, 660], [1492, 718])), box('#b9753f', 1452, 600, 66, 58), cut('#7d4a28', strip(8, [1456, 604], [1514, 654])), ...tyre(1560, 716, 0.9), ...tyre(1560, 700, 0.9), ...tyre(1560, 684, 0.9),
    ],
  },
  {
    id: 'path', depth: 1, stitches: PATH + 62,
    shapes: [band('#e0ad70', PATH - 30, HEIGHT, 5, 4), band('#c98f56', PATH + 6, PATH + 18, 3, 5), band('#c98f56', PATH + 34, PATH + 46, 3, 5), ...bits(PATH - 8, 110, 46, 7, ['#d8402f', '#f59a23', '#f3c53a', '#a8683a', '#7f7a3a'])],
  },
  {
    id: 'front', depth: 1.5,
    shapes: [
      ...[80, 420, 760, 1130, 1450].map((x, i) => oval(i % 2 ? '#efcf9c' : '#e7bf86', x, 900, 190, 34 + (i % 3) * 8)),
      band('#c48a50', 882, HEIGHT + 30, 9, 4), ...weed(250, 896, 1.1), ...weed(930, 898, 1.3), ...weed(1340, 896, 0.9), ...tyre(600, 890, 1.2),
    ],
  },
];

export default {
  sky: { day: ['#e58f4c', '#fde3a8'], evening: ['#2a1c40', '#d4623c'] },
  orb: { day: '#fff0bd', evening: '#ff9c4d' },
  ground: '#c48a50',
  pace: 0.45,
  sheets: SHEETS,
  puppets: [
    { on: 'warehouse', x: 700, walk: 14, shapes: fan(0, 672, 0.62, '#f2e6cf', '#3f3a48', true, '#8a5230') },
    { on: 'crowd', x: 1500, walk: 34, shapes: convoy },
    { on: 'crowd', x: 130, walk: 46, shapes: drummer(0, 732, '#3f7f9a') },
  ],
  ride,
  actions: [
    { label: 'Sunglasses', sound: 'hit', effect: { type: 'hop', by: 70 } },
    { label: 'Petal shower', sound: 'whistle', effect: { type: 'fall', colors: ['#d8402f', '#f59a23', '#f3c53a', '#f7ead6'], count: 44, size: [11, 7], from: 60 } },
    { label: 'Car horn', sound: 'horn', effect: { type: 'ring', at: [512, 182] } },
  ],
};
