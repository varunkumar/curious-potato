// A night market lane as flat sheets. Spud pushes a snack cart on foot.
import { band, box, cloud, cut, HEIGHT, oval, PATH, person, random, ring, strip, TILE } from '../kit.js';
import { head } from '../spud.js';

const DARK = '#241c2c', CREAM = '#fbeccb', GLOW = '#ffd27a', WOOD = '#8a5a34', BRASS = '#e0a93a', STEEL = '#b9bec8';
const line = (color, width, ...points) => cut(color, strip(width, ...points));

// Dark houses, so that the lit windows and the stalls stand out.
function oldHouse(x, base, w, h, wall, trim, seed) {
  const next = random(seed), shapes = [];
  if (seed % 3 === 0) shapes.push(cut('#5b3040', [[x - 12, base - h], [x + w * 0.18, base - h - 54], [x + w * 0.82, base - h - 54], [x + w + 12, base - h]]));
  else if (seed % 3 === 1) shapes.push(box('#332a44', x + 24, base - h - 52, 52, 40), box('#1f1a2c', x + 30, base - h - 14, 7, 16), box('#1f1a2c', x + 62, base - h - 14, 7, 16));
  else shapes.push(box('#332a44', x + w - 70, base - h - 40, 50, 42), box(GLOW, x + w - 56, base - h - 30, 20, 28, { lit: true }));
  shapes.push(box(wall, x, base - h, w, h), box(trim, x - 6, base - h - 8, w + 12, 14));
  const cols = Math.floor(w / 62), rows = Math.floor((h - 90) / 88);
  for (let r = 0; r < rows; r += 1) {
    const y = base - h + 30 + r * 88;
    for (let c = 0; c < cols; c += 1) {
      const px = x + ((c + 0.5) * w) / cols, on = next() > 0.38;
      shapes.push(cut(trim, [[px - 21, y + 54], [px - 21, y], [px, y - 16], [px + 21, y], [px + 21, y + 54]]), cut(on ? '#ffc768' : '#2c3352', [[px - 14, y + 50], [px - 14, y + 3], [px, y - 8], [px + 14, y + 3], [px + 14, y + 50]], { lit: on }));
    }
    shapes.push(box(trim, x + 4, y + 58, w - 8, 7));
  }
  return shapes;
}
function clockTower(x, base) {
  return [
    box('#4a3a60', x - 44, base - 360, 88, 360), box('#6b4f74', x - 54, base - 368, 108, 14), cut('#7c3f52', [[x - 50, base - 368], [x, base - 440], [x + 50, base - 368]]), box('#6b4f74', x - 54, base - 262, 108, 10),
    oval('#ffe2a0', x, base - 312, 32, 32, { lit: true }), line(DARK, 6, [x, base - 312], [x, base - 334]), line(DARK, 6, [x, base - 312], [x - 15, base - 304]),
  ];
}
const cone = (x, y, w, h, color) => cut(color, [[x - w, y], [x - w * 0.3, y - h * 0.8], [x, y - h], [x + w * 0.3, y - h * 0.8], [x + w, y]]);
const basket = (x, y, w, color = '#c79149') => [cut(color, [[x - w, y - 24], [x + w, y - 24], [x + w * 0.78, y], [x - w * 0.78, y]]), box('#8f6230', x - w - 3, y - 29, w * 2 + 6, 8)];
const heap = (x, y, w, colors, r = 10) => Array.from({ length: 9 }, (_, i) => { const row = i < 4 ? 0 : i < 7 ? 1 : 2, at = [i, i - 4, i - 7][row], count = [4, 3, 2][row]; return oval(colors[i % colors.length], x + (at - (count - 1) / 2) * (w / 2.3), y - 30 - row * r * 1.3, r, r); });

const GOODS = {
  spice: (x, y) => [-84, -42, 0, 42, 84].flatMap((d, i) => [cone(x + d, y - 18, 21, 46, ['#d9401f', '#f2b31c', '#8a4a22', '#e8761c', '#7f9a32'][i]), box(BRASS, x + d - 21, y - 20, 42, 18)]),
  fruit: (x, y) => [-72, 0, 72].flatMap((d, i) => [...heap(x + d, y, 32, [['#f08a24', '#f6a63a'], ['#c8322f', '#e0563f'], ['#9ab83a', '#c9cf4a']][i]), ...basket(x + d, y, 33)]),
  bangle: (x, y) => [0, 1, 2].flatMap((r) => [box('#c9a06a', x - 98, y - 34 - r * 34, 196, 9), ...Array.from({ length: 7 }, (_, i) => box(['#f2589a', '#5ee0d0', '#ffc23c', '#a36be0', '#ff6a4a'][(i * 2 + r) % 5], x - 92 + i * 28, y - 43 - r * 34, 18, 27))]),
  cloth: (x, y) => [0, 1, 2, 3].flatMap((i) => { const at = x - 96 + i * 50, c = ['#d4306a', '#1c8f96', '#f0a020', '#7b3fa6'][i]; return [cut(c, [[at, y - 128], [at + 40, y - 128], [at + 44, y - 12], [at - 4, y - 12]]), box('#ffe2a0', at - 2, y - 34, 44, 8), oval('#ffe2a0', at + 20, y - 74, 7, 7)]; }),
  lamp: (x, y) => [0, 1, 2, 3].flatMap((i) => { const at = x - 78 + i * 52, c = ['#ff7a3c', '#f2589a', '#ffc23c', '#5ee0d0'][i], dy = (i % 2) * 26; return [box(DARK, at - 3, y - 140, 6, 40 + dy), cut(c, [[at - 10, y - 104 + dy], [at + 10, y - 104 + dy], [at + 21, y - 80 + dy], [at + 10, y - 54 + dy], [at - 10, y - 54 + dy], [at - 21, y - 80 + dy]], { lit: i % 2 === 0 }), box(BRASS, at - 12, y - 56 + dy, 24, 7)]; }),
  snack: (x, y) => [oval('#2b2530', x - 56, y - 16, 44, 15), ...[0, 1, 2, 3].map((i) => oval('#f0a83c', x - 84 + i * 19, y - 24, 9, 8)), box(STEEL, x + 12, y - 54, 34, 54), box('#e8eaf0', x + 8, y - 62, 42, 9), oval('#fff6e6', x + 78, y - 12, 24, 9), oval('#f0c060', x + 72, y - 22, 9, 8), oval('#f0c060', x + 86, y - 22, 9, 8)],
};
function stall(x, base, kind, color, shirt) {
  const w = 246, top = base - 262, count = 8, step = (w + 24) / count, left = x - w / 2 - 12;
  const shapes = [
    box('#5a3040', x - w / 2 + 6, top + 50, w - 12, 130), box('#b5623c', x - w / 2 + 16, top + 50, w - 32, 122),
    ...(kind === 'cloth' || kind === 'lamp' ? [] : person(x + (kind === 'bangle' ? 0 : 40), base - 34, 1.3, shirt, '#3b2f4d')),
    box(WOOD, x - w / 2, top + 26, 10, 236), box(WOOD, x + w / 2 - 10, top + 26, 10, 236), ...GOODS[kind](x, base - 74),
    box(WOOD, x - w / 2 - 6, base - 78, w + 12, 14), cut(color, [[x - w / 2, base - 66], [x + w / 2, base - 66], [x + w / 2 - 4, base], [x - w / 2 + 4, base]]),
    ...[0, 1, 2, 3, 4].map((i) => cut(CREAM, [[x - 104 + i * 46, base - 66], [x - 80 + i * 46, base - 66], [x - 92 + i * 46, base - 44]])),
  ];
  for (let i = 0; i < count; i += 1) {
    const a = left + i * step, t = (v) => x + (v - x) * 0.78;
    shapes.push(cut(i % 2 ? CREAM : color, [[t(a), top - 16], [t(a + step), top - 16], [a + step, top + 30], [a + step / 2, top + 46], [a, top + 30]], { tape: i === 4 }));
  }
  for (const d of [-70, 70]) shapes.push(box(DARK, x + d - 3, top + 36, 6, 20), oval('#fff0b8', x + d, top + 64, 12, 13, { lit: true }));
  return shapes;
}
// Strings of bulbs over the lane. Each one starts and ends at a pole.
function lights(x1, x2, y, sag, seed) {
  const at = (t) => [x1 + (x2 - x1) * t, y + Math.sin(t * Math.PI) * sag];
  const shapes = [line('#3b3048', 6, ...Array.from({ length: 11 }, (_, i) => at(i / 10)))];
  for (let i = 1; i < 10; i += 1) { const [px, py] = at(i / 10); shapes.push(oval(['#ffe2a0', '#ff7a5a', '#5ee0d0', '#ffc23c'][(i + seed) % 4], px, py + 13, 9, 11, { lit: (i + seed) % 2 === 0 })); }
  return shapes;
}
function lantern(x, y, s, color) {
  return [box('#3b3048', x - 3, y - 54 * s, 6, 30 * s), box(BRASS, x - 13 * s, y - 34 * s, 26 * s, 8 * s), oval(color, x, y, 30 * s, 28 * s, { lit: true }), box(BRASS, x - 13 * s, y + 24 * s, 26 * s, 8 * s), line(color, 7 * s, [x, y + 32 * s], [x, y + 56 * s])];
}
const pole = (x) => [box('#3f3350', x - 7, 196, 14, 510), box('#3f3350', x - 30, 210, 60, 9)];
function shopper(x, base, s, shirt, legs, bag) {
  return [...person(x, base, s, shirt, legs), line(shirt, 8 * s, [x + 10 * s, base - 74 * s], [x + 20 * s, base - 44 * s]), cut(bag, [[x + 10 * s, base - 44 * s], [x + 32 * s, base - 44 * s], [x + 36 * s, base - 14 * s], [x + 8 * s, base - 14 * s]])];
}
function cow(x, base) {
  const c = '#e6d3b4', d = '#a8704a';
  return [
    line(d, 7, [x - 72, base - 98], [x - 88, base - 62], [x - 84, base - 40]), ...[-54, -34, 32, 50].map((a, i) => box(i % 2 ? '#cdb592' : c, x + a, base - 50, 13, 50)),
    cut(c, [[x - 74, base - 102], [x - 20, base - 104], [x + 30, base - 120], [x + 60, base - 100], [x + 66, base - 62], [x + 46, base - 42], [x - 58, base - 42], [x - 78, base - 62]]), oval(d, x - 30, base - 80, 24, 17), oval(d, x + 22, base - 64, 13, 10),
    cut(c, [[x + 48, base - 102], [x + 66, base - 130], [x + 92, base - 128], [x + 116, base - 96], [x + 108, base - 82], [x + 66, base - 84]]), oval('#e9a99a', x + 108, base - 90, 11, 10), oval(DARK, x + 86, base - 114, 5, 6),
    line('#5a4636', 7, [x + 72, base - 128], [x + 68, base - 148], [x + 78, base - 156]), cut(d, [[x + 66, base - 124], [x + 44, base - 128], [x + 56, base - 110]]), box(BRASS, x + 56, base - 82, 12, 14),
  ];
}
const cobbles = (() => {
  const next = random(12), shapes = [];
  for (let row = 0; row < 3; row += 1) for (let i = 0; i < 20; i += 1) shapes.push(oval(['#8a7486', '#75617a', '#9a8490'][Math.floor(next() * 3)], 40 + i * 80 + (row % 2) * 34 - 17, PATH + 22 + row * 36, 30 + next() * 5, 11 + next() * 3));
  return shapes;
})();
const sky = (() => {
  const next = random(31);
  return Array.from({ length: 44 }, () => oval('#fff3d0', 20 + next() * (TILE - 40), 20 + next() * 330, 3.5 + next() * 2.5, 3.5 + next() * 2.5))
    .filter(({ points: [[x, y]] }) => x < 900 || x > 1120 || y > 280); // no star in front of the moon
})();

const STALLS = [[140, 'spice', '#c8322f', '#1f7f86'], [408, 'bangle', '#1f7f86', '#d4306a'], [676, 'fruit', '#e08a1a', '#5a2a8a'], [944, 'cloth', '#7b2f7d', '#e08a1a'], [1212, 'snack', '#3f8a4a', '#c8322f'], [1462, 'lamp', '#c8322f', '#3f8a4a']];
const SHEETS = [
  { id: 'stars', depth: 0.02, shapes: [...sky, ...cloud(330, 250, 1.1, '#5a4a80'), ...cloud(900, 190, 0.9, '#4d4276'), ...cloud(1390, 270, 1, '#5a4a80')] },
  { id: 'towers', depth: 0.07, shapes: [...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [box('#40365e', i * 200, 400 - (i * 67) % 130, 196, 400), box(GLOW, i * 200 + 40, 440 - (i * 67) % 130, 12, 18, { lit: true }), box(GLOW, i * 200 + 120, 470 - (i * 67) % 130, 12, 18, { lit: true })]), ...clockTower(520, 640), ...clockTower(1290, 640)] },
  {
    id: 'houses', depth: 0.17,
    shapes: [
      ...oldHouse(8, 680, 236, 380, '#574069', '#80608a', 3), ...oldHouse(254, 680, 190, 310, '#3f4f74', '#6a7ca0', 4), ...oldHouse(454, 680, 260, 400, '#6a4058', '#96667a', 5),
      ...oldHouse(724, 680, 200, 330, '#4a4674', '#7670a0', 6), ...oldHouse(934, 680, 250, 390, '#3d5a70', '#688a9c', 7), ...oldHouse(1194, 680, 180, 320, '#704a4e', '#a07470', 8), ...oldHouse(1384, 680, 208, 370, '#54406e', '#806a98', 9),
    ],
  },
  { id: 'stalls', depth: 0.44, shapes: [band('#5c4a62', 690, 820, 0, 1), ...STALLS.flatMap(([x, kind, color, shirt]) => stall(x, 706, kind, color, shirt))] },
  {
    id: 'lights', depth: 0.56,
    shapes: [...pole(20), ...pole(820), ...lights(20, 420, 222, 66, 0), ...lights(420, 820, 222, 66, 1), ...lights(820, 1210, 222, 66, 2), ...lights(1210, TILE, 222, 66, 3), ...lantern(220, 372, 1, '#ff8a3c'), ...lantern(620, 360, 0.9, '#f2589a'), ...lantern(1015, 372, 1, '#ffb03c'), ...lantern(1410, 360, 0.9, '#ff6a4a')],
  },
  {
    id: 'shoppers', depth: 0.72,
    shapes: [band('#6d5a70', 722, 840, 0, 1), ...shopper(110, 738, 1.15, '#e0a020', '#3b2f4d', '#4f9a48'), ...person(160, 740, 0.8, '#5ec0b8', '#5a2a4a'), ...cow(420, 740), ...shopper(760, 738, 1.2, '#d4306a', '#2f3a5c', '#f0c060'), ...basket(880, 740, 36), ...heap(880, 742, 32, ['#c8322f', '#e0563f']), ...shopper(1120, 738, 1.15, '#4f8fd0', '#3b2f4d', '#e08a1a'), ...basket(1390, 740, 38), ...heap(1390, 742, 36, ['#7fae3c', '#5f9a3c'])],
  },
  { id: 'path', depth: 1, shapes: [band('#5f4d66', PATH - 16, HEIGHT, 2, 4), ...cobbles] },
  {
    id: 'front', depth: 1.5,
    shapes: [band('#3f3350', 874, HEIGHT + 30, 4, 3), ...[[130, ['#f08a24', '#f6a63a']], [560, ['#f2c230', '#ff9a2b']], [980, ['#8a3f7c', '#a8559a']], [1400, ['#c8322f', '#e0563f']]].flatMap(([x, c]) => [...heap(x, 906, 50, c, 15), ...basket(x, 908, 52)]), ...[330, 1190].flatMap((x) => [box(WOOD, x - 56, 850, 112, 60), box('#b98d4c', x - 60, 858, 120, 13), box('#b98d4c', x - 60, 882, 120, 13)])],
  },
];

// Spud on foot behind a snack cart with a striped cover.
const cart = {
  w: 440, h: 330, anchor: 200, ground: 318,
  paint(put, pose) {
    const { spin, clock } = pose, RED = '#c8322f', SKIN = '#b07a45', FAR = '#8f6236';
    const hip = [92, 226];
    const leg = (turn, color) => { // the foot goes back on the ground and comes forward in the air
      const foot = [hip[0] + 2 + Math.cos(turn) * 34, 310 - Math.max(0, -Math.sin(turn)) * 20];
      const knee = [(hip[0] + foot[0]) / 2 + 12, (hip[1] + foot[1]) / 2 - 2];
      put(color, strip(15, hip, knee, foot));
      put('#3b3f4d', ring(foot[0] + 7, foot[1] + 1, 17, 7, 0, 12));
    };
    leg(spin + Math.PI, FAR);
    put(FAR, strip(12, [106, 196], [138, 208], [170, 198]));
    for (const x of [196, 394]) put(WOOD, [[x, 86], [x + 9, 86], [x + 9, 210], [x, 210]]);
    // steam from the kettle and the pan
    for (let i = 0; i < 5; i += 1) { const t = (clock * 0.45 + i / 5) % 1; put('#d9cfe0', ring((i % 2 ? 352 : 252) - t * 14, 146 - t * 46, 5 + t * 8, 5 + t * 6, 0, 10), { clean: true }); }
    put('#2b2530', [[326, 176], [384, 176], [374, 196], [336, 196]]);
    for (let i = 0; i < 4; i += 1) put('#f0a83c', ring(334 + i * 14, 173 + Math.sin(clock * 6 + i * 2) * 2, 9, 8, 0, 10));
    put(BRASS, ring(252, 176, 23, 20)); put('#8a5a1c', [[240, 158], [264, 158], [260, 150], [244, 150]]); put(BRASS, strip(8, [270, 178], [286, 160]));
    for (const [x, c] of [[208, '#d9401f'], [292, '#f2b31c'], [310, '#7f9a32']]) { put(c, [[x, 166], [x + 15, 166], [x + 15, 196], [x, 196]]); put(CREAM, [[x - 1, 160], [x + 16, 160], [x + 16, 168], [x - 1, 168]]); }
    const swing = Math.sin(spin) * 4;
    put(DARK, strip(5, [302, 92], [302 + swing, 114])); put('#fff0b8', ring(302 + swing, 124, 12, 13, 0, 12)); // the lamp
    for (let i = 0; i < 8; i += 1) { // the cover
      const a = 176 + i * 31, t = (v) => 300 + (v - 300) * 0.76;
      put(i % 2 ? CREAM : RED, [[t(a), 44], [t(a + 31), 44], [a + 31, 82], [a + 15, 97], [a, 82]]);
    }
    put(BRASS, [[196, 36], [404, 36], [404, 46], [196, 46]]);
    put('#1f7f86', [[180, 196], [420, 196], [412, 262], [188, 262]], { tape: true });
    put(WOOD, [[172, 192], [428, 192], [428, 205], [172, 205]]);
    for (let i = 0; i < 4; i += 1) put(['#ffc23c', '#f2589a'][i % 2], [[206 + i * 50, 232], [224 + i * 50, 214], [242 + i * 50, 232], [224 + i * 50, 250]]);
    for (const x of [230, 372]) {
      put(DARK, ring(x, 282, 36, 36)); put('#c98a3c', ring(x, 282, 27, 27));
      for (let i = 0; i < 3; i += 1) { const a = spin + (i * Math.PI) / 3; put(DARK, strip(6, [x - Math.cos(a) * 28, 282 - Math.sin(a) * 28], [x + Math.cos(a) * 28, 282 + Math.sin(a) * 28]), { clean: true }); }
      put(BRASS, ring(x, 282, 8, 8, 0, 10));
    }
    put(DARK, strip(9, [184, 212], [154, 196], [146, 190]));
    const bob = Math.abs(Math.cos(spin)) * 4;
    leg(spin, SKIN);
    head(put, 90, 166 + bob, 1.02, pose);
    put(RED, [[44, 182 + bob], [90, 198 + bob], [138, 184 + bob], [136, 198 + bob], [92, 214 + bob], [46, 198 + bob]]); // the scarf
    put(SKIN, strip(13, [84, 210 + bob], [118, 220], [150, 193]));
  },
};

export default {
  sky: { day: ['#1f1c48', '#8a4a78'], evening: ['#0f1230', '#4a2f62'] },
  orb: { day: '#fbeec4', evening: '#f4efd8' },
  ground: '#3f3350',
  sheets: SHEETS,
  puppets: [
    { on: 'shoppers', x: 600, walk: 26, shapes: shopper(0, 742, 1.15, '#8a4fc0', '#2f3a5c', '#c8322f') },
    { on: 'shoppers', x: 1260, walk: -30, shapes: person(0, 742, 1.15, '#f0843c', '#3b2f4d') },
    { on: 'shoppers', x: 1530, walk: -18, shapes: shopper(0, 742, 1.1, '#3fa08a', '#5a2a4a', '#ffc23c') },
    { on: 'shoppers', x: 300, walk: 40, shapes: person(0, 744, 0.8, '#ffc23c', '#1f7f86') },
  ],
  ride: cart,
  pace: 0.6,
  actions: [
    { label: 'Ring bell', sound: 'call', effect: { type: 'ring', at: [412, 120] } },
    { label: 'Cheer', sound: 'cheer', effect: { type: 'fall', colors: ['#ff9a2b', '#ffc23c', '#f2589a', '#ff7a5a'], count: 34, size: [9, 7] } },
    { label: 'Toss a snack', sound: 'whistle', effect: { type: 'rise', colors: ['#f0a83c', '#e08a1a', '#f6c560'], count: 14, size: [13, 12], from: 150 } },
  ],
};
