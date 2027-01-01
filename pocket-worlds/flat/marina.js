// Marina Beach as flat sheets. The units are those of a picture 900 high; the picture repeats each TILE.
import { random } from './media.js';

export const TILE = 1600;
export const HEIGHT = 900;
export const PATH = 760; // the line that the wheels roll on
export const SKY = { day: ['#7fc4e8', '#fbe3b8'], evening: ['#1c2450', '#c2657a'] };
export const GROUND = '#e3bd7c'; // below the picture

// How far a sheet at this depth has moved.
export const offsetOf = (depth, gone) => (((gone * depth) % TILE) + TILE) % TILE;

const cut = (color, points, more) => ({ color, points, ...more });
const box = (color, x, y, w, h, more) => cut(color, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], more);
const oval = (color, x, y, rx, ry, more) => cut(color, Array.from({ length: 14 }, (_, i) => [x + Math.cos((i / 14) * Math.PI * 2) * rx, y + Math.sin((i / 14) * Math.PI * 2) * ry]), more);
// A strip of land or water. The wave on its top repeats with the tile.
function band(color, top, bottom, wave, turns, more) {
  const points = [];
  for (let i = 0; i <= 40; i += 1) points.push([-40 + (i * (TILE + 80)) / 40, top + Math.sin(((-40 + (i * (TILE + 80)) / 40) / TILE) * Math.PI * 2 * turns) * wave]);
  points.push([TILE + 40, bottom], [-40, bottom]);
  return cut(color, points, more);
}

function cloud(x, y, s) {
  return [oval('#fdf8ef', x - 40 * s, y + 8 * s, 40 * s, 22 * s), oval('#fdf8ef', x + 40 * s, y + 10 * s, 46 * s, 20 * s), oval('#ffffff', x, y, 48 * s, 32 * s)];
}
function building(x, base, w, h, color, seed) {
  const next = random(seed);
  const shapes = [box(color, x, base - h, w, h), box('#9a5b43', x - 5, base - h - 10, w + 10, 12)];
  for (let row = 0; row < Math.floor((h - 20) / 30); row += 1) {
    for (let col = 0; col < Math.floor((w - 12) / 26); col += 1) {
      shapes.push(box('#5d6f86', x + 12 + col * 26, base - h + 14 + row * 30, 12, 16, { lit: next() > 0.5 }));
    }
  }
  return shapes;
}
function lighthouse(x, base) {
  const shapes = [cut('#f6f1e6', [[x - 34, base], [x - 20, base - 270], [x + 20, base - 270], [x + 34, base]], { tape: true })];
  for (let i = 0; i < 3; i += 1) {
    const y = base - 55 - i * 80, w = 31 - i * 4;
    shapes.push(cut('#c8412f', [[x - w, y], [x - w + 3, y - 36], [x + w - 3, y - 36], [x + w, y]]));
  }
  shapes.push(box('#333d52', x - 28, base - 284, 56, 14), box('#ffd971', x - 16, base - 318, 32, 34, { lit: true }), cut('#c8412f', [[x - 24, base - 318], [x, base - 352], [x + 24, base - 318]]));
  return shapes;
}
function palm(x, base, s, seed) {
  const next = random(seed);
  const lean = (next() - 0.5) * 50 * s, top = base - 180 * s;
  const shapes = [cut('#8a5a34', [[x - 9 * s, base], [x - 5 * s + lean, top], [x + 5 * s + lean, top], [x + 9 * s, base]])];
  for (let i = 0; i < 6; i += 1) {
    const a = Math.PI * (1.05 + i * 0.18), len = (80 + next() * 30) * s;
    const tip = [x + lean + Math.cos(a) * len, top + Math.sin(a) * len * 0.6 + 26 * s];
    const mid = [x + lean + Math.cos(a) * len * 0.55, top + Math.sin(a) * len * 0.75];
    shapes.push(cut(i % 2 ? '#2f7d46' : '#3f9656', [[x + lean, top], [mid[0], mid[1] - 10 * s], tip, [mid[0], mid[1] + 14 * s]]));
  }
  shapes.push(oval('#6b4a23', x + lean - 7 * s, top + 8 * s, 8 * s, 9 * s), oval('#6b4a23', x + lean + 8 * s, top + 9 * s, 8 * s, 9 * s));
  return shapes;
}
function umbrella(x, base, s, color, other) {
  const y = base - 90 * s;
  return [
    box('#6e4b2c', x - 3 * s, y, 6 * s, 90 * s),
    cut(color, [[x - 70 * s, y + 12 * s], [x - 50 * s, y - 20 * s], [x, y - 38 * s], [x + 50 * s, y - 20 * s], [x + 70 * s, y + 12 * s]], { tape: true }),
    cut(other, [[x - 24 * s, y + 10 * s], [x, y - 38 * s], [x + 24 * s, y + 10 * s]]),
  ];
}
export function person(x, base, s, shirt, legs, skin = '#a8673f') {
  return [
    cut(legs, [[x - 13 * s, base], [x - 9 * s, base - 44 * s], [x + 9 * s, base - 44 * s], [x + 13 * s, base], [x + 5 * s, base], [x, base - 30 * s], [x - 5 * s, base]]),
    cut(shirt, [[x - 14 * s, base - 42 * s], [x - 11 * s, base - 82 * s], [x + 11 * s, base - 82 * s], [x + 14 * s, base - 42 * s]]),
    oval(skin, x, base - 96 * s, 12 * s, 13 * s),
    oval('#2a1c14', x, base - 104 * s, 13 * s, 8 * s),
  ];
}
// A push cart: a flat top, two wheels and a striped roof on two posts.
function cart(x, base, roof) {
  const shapes = [
    box('#5d4636', x - 62, base - 130, 6, 70), box('#5d4636', x + 56, base - 130, 6, 70),
    cut(roof, [[x - 82, base - 122], [x - 66, base - 158], [x + 66, base - 158], [x + 82, base - 122]], { tape: true }),
    box('#b9753f', x - 74, base - 66, 148, 32),
  ];
  for (let i = -2; i <= 2; i += 2) shapes.push(cut('#fbf3e2', [[x + i * 28 - 12, base - 122], [x + i * 22 - 9, base - 158], [x + i * 22 + 9, base - 158], [x + i * 28 + 12, base - 122]]));
  for (const side of [-1, 1]) shapes.push(oval('#2f2a2a', x + side * 46, base - 22, 22, 22), oval('#c9a36a', x + side * 46, base - 22, 8, 8));
  return shapes;
}
function cornCart(x, base) {
  const shapes = [...cart(x, base, '#d9542f'), box('#3a3434', x - 50, base - 82, 56, 16)];
  for (let i = 0; i < 4; i += 1) shapes.push(oval('#ff8a2b', x - 40 + i * 13, base - 82, 6, 4, { lit: true }));
  for (let i = 0; i < 5; i += 1) shapes.push(oval('#f2c230', x + 18 + (i % 3) * 16, base - 74 - (i > 2 ? 11 : 0), 7, 15));
  return [...shapes, ...person(x - 104, base, 1.05, '#2f6f8f', '#3b3f4d')];
}
function mangoStall(x, base) {
  const shapes = cart(x, base, '#2f8a6a');
  for (let i = 0; i < 11; i += 1) shapes.push(oval(i % 3 ? '#f5a623' : '#e7c93a', x - 55 + (i % 6) * 22 + (i > 5 ? 11 : 0), base - 74 - (i > 5 ? 15 : 0), 12, 10));
  return [...shapes, ...person(x + 106, base, 1.05, '#a2456b', '#4a3d5c')];
}
function horse(x, base) {
  const coat = '#7a4a2a';
  return [
    ...[-48, -30, 30, 48].map((dx, i) => cut(i % 2 ? '#5f381f' : coat, [[x + dx - 7, base - 70], [x + dx + 7, base - 70], [x + dx + (i - 1.5) * 5 + 4, base], [x + dx + (i - 1.5) * 5 - 4, base]])),
    cut('#3a2416', [[x - 66, base - 98], [x - 96, base - 56], [x - 80, base - 52], [x - 56, base - 84]]),
    oval(coat, x, base - 84, 70, 30),
    cut(coat, [[x + 38, base - 98], [x + 70, base - 152], [x + 88, base - 146], [x + 72, base - 78]]),
    cut(coat, [[x + 66, base - 158], [x + 112, base - 130], [x + 104, base - 116], [x + 68, base - 134]]),
    cut('#3a2416', [[x + 40, base - 104], [x + 68, base - 160], [x + 74, base - 140], [x + 52, base - 96]]),
    box('#c8412f', x - 22, base - 118, 42, 18),
    ...person(x - 2, base - 70, 0.85, '#e0b23c', '#39506b'),
  ];
}
function balloonSeller(x, base) {
  const colors = ['#e4572e', '#f3a712', '#4f9d69', '#5b7fd6', '#b45fb0'];
  return [
    ...person(x, base, 1, '#d98c3f', '#4b4f5c'),
    box('#6e4b2c', x + 14, base - 190, 4, 130),
    ...colors.map((color, i) => oval(color, x + 16 + Math.cos(i * 1.9) * 28, base - 206 + Math.sin(i * 1.9) * 22, 18, 22)),
  ];
}
const shells = (y, count, seed) => {
  const next = random(seed);
  return Array.from({ length: count }, () => {
    const x = 30 + next() * (TILE - 60);
    return oval(next() > 0.5 ? '#f7ead6' : '#e59a7a', x, y + next() * 60, 5 + next() * 7, 4 + next() * 4);
  });
};
function tuft(x, y, s, color) {
  return [-2, -1, 0, 1, 2].map((i) => cut(color, [[x + i * 8 * s - 5 * s, y], [x + i * 22 * s, y - (54 - Math.abs(i) * 12) * s], [x + i * 8 * s + 5 * s, y]]));
}

// From far to near. `depth` is how fast a sheet moves: 1 is the path under the wheels.
export const SHEETS = [
  { id: 'clouds', depth: 0.03, shapes: [...cloud(180, 130, 1.1), ...cloud(640, 80, 0.8), ...cloud(1040, 170, 0.9), ...cloud(1420, 100, 1)] },
  { id: 'sea', depth: 0.06, shapes: [band('#2f86a8', 410, 620, 2, 5), band('#3f9cba', 452, 620, 5, 9), band('#58b3c8', 498, 620, 7, 12)] },
  { id: 'foam', depth: 0.1, wave: true, shapes: [band('#f4fbf8', 536, 600, 10, 14), band('#79c7d1', 548, 600, 9, 14)] },
  {
    id: 'shore', depth: 0.16,
    shapes: [
      band('#eed29a', 572, 760, 7, 3),
      ...lighthouse(330, 580),
      ...building(850, 580, 120, 110, '#e7a67c', 3), ...building(985, 580, 90, 150, '#efd9a7', 4), ...building(1090, 580, 140, 90, '#c9785c', 5),
      ...palm(150, 590, 0.8, 11), ...palm(760, 592, 0.7, 12), ...palm(1300, 588, 0.75, 13),
    ],
  },
  {
    id: 'beach', depth: 0.34,
    shapes: [
      band('#e8c687', 632, 830, 9, 2),
      ...umbrella(180, 660, 0.9, '#e4572e', '#f6d365'), ...person(240, 662, 0.6, '#4f9d69', '#3b3f4d'), ...person(270, 664, 0.52, '#d6618a', '#5a4468'),
      ...umbrella(600, 668, 0.8, '#3b6fb6', '#f4ede0'), ...person(560, 670, 0.62, '#f3a712', '#4b4f5c'),
      ...umbrella(1010, 658, 0.95, '#4f9d69', '#f6d365'), ...person(1090, 664, 0.6, '#c8412f', '#39506b'),
      ...umbrella(1390, 672, 0.82, '#b45fb0', '#f4ede0'), ...person(1340, 674, 0.56, '#2f6f8f', '#3b3f4d'),
    ],
  },
  { id: 'carts', depth: 0.6, shapes: [...palm(90, 716, 1.35, 21), ...cornCart(440, 712), ...mangoStall(960, 712), ...palm(1260, 718, 1.2, 22)] },
  { id: 'path', depth: 1, stitches: PATH + 44, shapes: [band('#d9ab6a', PATH - 22, HEIGHT, 4, 6), ...shells(PATH + 60, 26, 7)] },
  {
    id: 'front', depth: 1.5,
    shapes: [band('#c99458', 872, HEIGHT + 30, 12, 4), ...tuft(120, 896, 1.2, '#5a8a3c'), ...tuft(620, 900, 0.9, '#6f9c45'), ...tuft(1180, 898, 1.35, '#4d7c35'), ...shells(858, 10, 9)],
  },
];

// Figures that walk on their own. `on` is the sheet behind them, `walk` their own speed.
export const PUPPETS = [
  { on: 'beach', x: 780, walk: 16, shapes: person(0, 668, 0.66, '#5b7fd6', '#39506b') },
  { on: 'carts', x: 700, walk: -28, shapes: person(0, 724, 0.95, '#e4572e', '#4a3d5c') },
  { on: 'carts', x: 1500, walk: 20, shapes: balloonSeller(0, 722) },
  { on: 'carts', x: 180, walk: 55, shapes: horse(0, 726) },
];
