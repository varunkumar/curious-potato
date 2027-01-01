// A tour of an empty cricket stadium. The path is one long walk: the street and its wall, the gate, the columns
// under a stand, a stand of yellow seats, the open side of the field with a light tower, and a second stand.
import { band, box, building, cloud, cut, HEIGHT, oval, palm, PATH, person, random, ring, strip } from '../kit.js';
import { head } from '../spud.js';

const TILE = 4800;
const SEAT = '#f2c21f', SEAT_DARK = '#c99512', STEEL = '#8b98a3', CONCRETE = '#cfc8ba', CLOTH = '#fbfaf4', FOLD = '#d5dfe4', BLUE = '#2f5f94';
const wide = (color, top, bottom, wave = 0, turns = 1) => band(color, top, bottom, wave, turns, {}, TILE);
const repeat = (count, make) => Array.from({ length: count }, (_, i) => make(i)).flat();

// ---- Spud, the visitor: a cap, a pass on a ribbon and a small bag.
const ride = {
  w: 190, h: 270, anchor: 95, ground: 258,
  paint(cut, frame) {
    const { spin } = frame, x = 92, step = Math.abs(Math.cos(spin)) * 4, y = 112 - step;
    const leg = (turn, skin) => {
      const s = Math.sin(turn), lift = Math.max(0, Math.cos(turn)) * 14, foot = [x + s * 34, 250 - lift];
      cut(skin, strip(14, [x + s * 4, y + 46], [x + s * 17 + 8, (y + 46 + foot[1]) / 2], foot));
      cut('#f6f1e6', ring(foot[0] + 6, foot[1], 18, 8, 0, 12));
      cut('#c8412f', strip(5, [foot[0] - 8, foot[1] + 4], [foot[0] + 22, foot[1] + 4]));
    };
    const swing = Math.sin(spin) * 20;
    leg(spin + Math.PI, '#8f6236');
    cut('#8f6236', strip(11, [x + 36, y + 26], [x + 50 - swing * 0.4, y + 48], [x + 48 - swing, y + 68]));
    cut('#3f7f6a', [[x - 70, y - 8], [x - 40, y - 16], [x - 34, y + 42], [x - 66, y + 42]]); // bag
    cut('#2f6354', [[x - 68, y + 14], [x - 42, y + 12], [x - 40, y + 36], [x - 64, y + 36]]);
    leg(spin, '#b07a45');
    head(cut, x, y, 1, frame);
    cut(BLUE, [[x - 48, y - 24], [x - 40, y - 48], [x - 10, y - 63], [x + 22, y - 58], [x + 42, y - 36], [x + 46, y - 26]]);
    cut('#f6f1e6', [[x + 18, y - 34], [x + 70, y - 30], [x + 72, y - 22], [x + 18, y - 22]]);
    cut('#c8412f', strip(6, [x - 22, y + 28], [x + 10, y + 52], [x + 36, y + 30]));
    cut('#fffdf6', [[x - 2, y + 48], [x + 24, y + 48], [x + 24, y + 78], [x - 2, y + 78]]);
    cut('#f0b93a', [[x + 3, y + 54], [x + 19, y + 54], [x + 19, y + 64], [x + 3, y + 64]]);
    cut('#b07a45', strip(12, [x - 34, y + 30], [x - 46 + swing * 0.4, y + 52], [x - 38 + swing, y + 74]));
  },
};

// ---- The parts of a stadium
// One pointed roof of white cloth, held up by its mast and by cables. `w` is the width of its rim at y.
function cone(x, y, w, h, mast = 40) {
  const half = w / 2, slope = (side) => [[1, 0], [0.62, 0.2], [0.34, 0.46], [0.14, 0.8], [0.05, 1]].map(([dx, up]) => [x + side * dx * half, y - up * h]);
  const rim = Array.from({ length: 9 }, (_, i) => [x + half - (i * w) / 8, y + (i % 2 ? 14 : 2) * (w / 300)]).slice(1, -1);
  return [
    cut(CLOTH, [...slope(-1), ...slope(1).reverse(), ...rim], { tape: w > 250 }),
    cut(FOLD, [[x + 0.03 * half, y - h], ...slope(1).reverse(), ...rim.slice(0, 2), [x + 0.3 * half, y - 0.25 * h]]),
    cut(FOLD, [[x - 0.05 * half, y - 0.9 * h], [x - 0.3 * half, y + 4], [x - 0.42 * half, y + 4]]),
    box(STEEL, x - Math.max(3, w * 0.014), y - h - mast, Math.max(6, w * 0.028), mast + 8),
  ];
}
// A light tower. Its head has `rows` by `cols` lamps.
function tower(x, base, top, s, cols, rows) {
  const shapes = [], w = cols * 24 * s, h = rows * 24 * s, foot = top + h;
  const at = (k) => [14 * s + 20 * s * k, foot + (base - foot) * k];
  for (const side of [-1, 1]) shapes.push(cut(STEEL, strip(Math.max(6, 9 * s), [x + side * at(0)[0], foot], [x + side * at(1)[0], base])));
  for (let i = 0; i < 6; i += 1) {
    const [a, y] = at(i / 6), [b, z] = at((i + 1) / 6), side = i % 2 ? 1 : -1;
    shapes.push(cut(STEEL, strip(6, [x + side * a, y], [x - side * b, z])));
  }
  shapes.push(cut('#4b5863', [[x - w / 2 - 10 * s, top - 8 * s], [x + w / 2 + 10 * s, top - 8 * s], [x + w / 2 + 4 * s, foot + 8 * s], [x - w / 2 - 4 * s, foot + 8 * s]]));
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) shapes.push(oval('#fff3c4', x - w / 2 + (c + 0.5) * 24 * s, top + (r + 0.5) * 24 * s, 9 * s, 9 * s, { lit: true }));
  return shapes;
}
// A stand across the field: rows of seats as lines, aisles and a front wall.
function farStand(x, base, w) {
  const shapes = [cut('#b8b2a8', [[x - 6, base], [x + 14, base - 168], [x + w - 14, base - 168], [x + w + 6, base]])];
  for (let i = 0; i < 7; i += 1) {
    const inset = 14 * (i / 7), y = base - 30 - i * 19;
    shapes.push(box(i === 3 ? '#8d98a0' : i % 2 ? '#e0ae18' : SEAT, x + inset, y - 12, w - inset * 2, 13));
  }
  for (const k of [0.25, 0.5, 0.75]) shapes.push(cut('#e6e0d3', [[x + w * k - 6, base - 20], [x + w * k - 4, base - 160], [x + w * k + 4, base - 160], [x + w * k + 6, base - 20]]));
  return [...shapes, box(BLUE, x - 6, base - 18, w + 12, 20), box('#59636c', x + 20, base - 196, w - 40, 26)];
}
// A stand beside the path. Each seat is a piece.
function nearStand(x, w, rows) {
  const shapes = [cut('#b3aa9b', [[x - 20, 742], [x, 742 - rows * 48 - 40], [x + w, 742 - rows * 48 - 40], [x + w + 20, 742]])];
  const aisles = [Math.round(w / 48 / 3), Math.round((w / 48 / 3) * 2)];
  for (let r = rows - 1; r >= 0; r -= 1) {
    const y = 700 - r * 48;
    shapes.push(box(r % 2 ? CONCRETE : '#dad3c5', x, y - 10, w, 22));
    for (let c = 0; c < Math.floor(w / 48); c += 1) {
      const l = x + 6 + c * 48;
      if (aisles.includes(c)) { shapes.push(box('#eee8da', l - 2, y - 30, 42, 20), box('#a69d8d', l - 2, y - 12, 42, 8)); continue; }
      shapes.push(cut(SEAT, [[l + 1, y - 2], [l, y - 34], [l + 7, y - 41], [l + 31, y - 41], [l + 38, y - 34], [l + 37, y - 2]]));
      shapes.push(box(SEAT_DARK, l + 1, y - 9, 36, 10));
    }
  }
  return [...shapes, box(BLUE, x - 20, 706, w + 40, 40), box('#f6f1e6', x - 20, 714, w + 40, 8)];
}
// The cloth roofs over a near stand, with tall masts at the back and cables between them.
function nearRoof(x, w, count) {
  const each = w / count, shapes = [];
  for (let i = 0; i <= count; i += 1) shapes.push(box('#a3afb8', x + i * each - 7, 186, 14, 530));
  for (let i = 0; i < count; i += 1) {
    const mid = x + (i + 0.5) * each;
    shapes.push(cut('#6d7a86', strip(6, [x + i * each, 190], [mid, 312], [x + (i + 1) * each, 190])), cut('#77838d', ring(mid, 372, each * 0.47, 17)), ...cone(mid, 368, each + 16, 150, 46));
  }
  return shapes;
}
function wall(x, w) { // the wall on the street
  const shapes = [box('#eadfc6', x, 586, w, 160), box(BLUE, x, 706, w, 40), box(SEAT, x, 576, w, 16)];
  for (let i = 0; i < w / 150 - 0.3; i += 1) shapes.push(box('#d8caab', x + i * 150, 566, 26, 180), box(SEAT, x + i * 150 - 5, 556, 36, 14));
  return shapes;
}
// A plain sign: a bat and a ball.
const sign = (x, y, s) => [cut('#e8c07c', strip(15 * s, [x - 24 * s, y + 20 * s], [x + 6 * s, y - 8 * s])), cut('#6e4b2c', strip(7 * s, [x + 6 * s, y - 8 * s], [x + 22 * s, y - 24 * s])), oval('#d6452f', x + 24 * s, y + 14 * s, 10 * s, 10 * s)];
function booth(x) {
  return [
    box('#f6f1e6', x, 600, 150, 148), box('#4b5863', x + 22, 634, 106, 52), box('#ffe9a8', x + 28, 640, 94, 42, { lit: true }), ...person(x + 75, 700, 0.62, '#4f9d69', '#39506b').slice(1),
    box(CONCRETE, x + 14, 684, 122, 12), box(BLUE, x, 712, 150, 36), ...repeat(5, (i) => [cut(i % 2 ? '#fbfaf4' : '#d8402f', [[x - 10 + i * 34, 574], [x + 24 + i * 34, 574], [x + 26 + i * 34, 612], [x - 12 + i * 34, 612]])]),
  ];
}
function auto(x, base) { // a yellow auto rickshaw
  return [
    cut('#2c2f36', [[x - 74, base - 92], [x - 62, base - 134], [x + 34, base - 134], [x + 58, base - 92]]), box('#f2c21f', x - 78, base - 128, 10, 90),
    cut('#f2c21f', [[x - 82, base - 24], [x - 82, base - 74], [x - 20, base - 74], [x - 14, base - 36], [x + 24, base - 36], [x + 30, base - 78], [x + 60, base - 90], [x + 84, base - 48], [x + 84, base - 24]]),
    box('#3f8a55', x - 82, base - 40, 166, 12), cut('#a9cfd8', [[x + 34, base - 128], [x + 58, base - 90], [x + 32, base - 82]]), box('#5b3a2a', x - 58, base - 86, 36, 20),
    oval('#ffe28a', x + 80, base - 56, 8, 10, { lit: true }), ...[-50, 58].flatMap((dx) => [oval('#26262e', x + dx, base - 18, 20, 20), oval('#c9cdd4', x + dx, base - 18, 8, 8)]),
  ];
}
function flagPole(x, color) { return [box('#77838d', x - 4, 392, 8, 180), cut(color, [[x + 4, 394], [x + 40, 404], [x + 78, 396], [x + 78, 444], [x + 40, 452], [x + 4, 444]])]; }
function columns(x, count) { // under the stand: the field shows between the columns
  const w = count * 170, shapes = [];
  for (let i = 0; i <= count; i += 1) shapes.push(cut(i % 2 ? '#bdb4a4' : CONCRETE, [[x + i * 170 - 20, 746], [x + i * 170 - 20, 470], [x + i * 170 - 46, 430], [x + i * 170 + 46, 430], [x + i * 170 + 20, 470], [x + i * 170 + 20, 746]]));
  shapes.push(cut('#a69d8d', [[x - 60, 440], [x - 60, 330], [x + w + 60, 262], [x + w + 60, 440]], { tape: true }));
  for (let i = 0; i < count * 2; i += 1) shapes.push(box('#8f8677', x - 30 + i * 85, 352 - i * 7, 62, 12)); // the steps seen from below
  shapes.push(box(SEAT, x - 60, 418, w + 120, 16));
  for (let i = 0; i < count; i += 1) shapes.push(box('#59636c', x + 82 + i * 170, 430, 6, 26), box('#fff0b8', x + 50 + i * 170, 454, 70, 13, { lit: true }));
  return [...shapes, box(BLUE, x + 215, 500, 80, 62), ...sign(x + 255, 532, 0.9), box('#4f9d69', x + 555, 500, 80, 62), cut('#f6f1e6', [[x + 572, 524], [x + 596, 524], [x + 596, 510], [x + 622, 531], [x + 596, 552], [x + 596, 538], [x + 572, 538]])];
}
function rail(x, w) { return [box('#eef1f2', x, 668, w, 9), box('#c5cdd2', x, 700, w, 7), ...repeat(Math.floor(w / 90) + 1, (i) => [box('#aeb8bf', x + i * 90, 664, 9, 82)])]; }
function visitor(x, base, shirt, legs, cap) { return [...person(x, base, 1.1, shirt, legs), cut(cap, [[x - 15, base - 112], [x - 8, base - 126], [x + 9, base - 125], [x + 15, base - 113], [x + 28, base - 110], [x + 15, base - 107]])]; }

const GATE = 1060;
const slabs = random(4);
const SHEETS = [
  { id: 'clouds', depth: 0.03, shapes: repeat(6, (i) => cloud(240 + i * 800, 150 + (i % 3) * 46, 1 + (i % 2) * 0.25)) },
  { id: 'city', depth: 0.07, shapes: repeat(6, (i) => [...building(210 + i * 800, 400, 100, 90, '#b7c2cb', i + 9), ...building(560 + i * 800, 400, 150, 60, '#d8c6a8', i + 15)]) },
  { id: 'towers', depth: 0.13, shapes: repeat(6, (i) => tower(420 + i * 800, 560, 188, 1, 6, 4)) },
  {
    id: 'bowl', depth: 0.18,
    shapes: [wide('#a9b0b3', 470, 610), ...repeat(8, (i) => [
      ...farStand(20 + i * 600, 596, 540),
      ...[0, 1, 2].flatMap((k) => [cut(STEEL, strip(6, [20 + i * 600 + k * 180, 400], [110 + i * 600 + k * 180, 268], [200 + i * 600 + k * 180, 400])), ...cone(110 + i * 600 + k * 180, 408, 190, 92, 46)]),
    ])],
  },
  {
    id: 'field', depth: 0.3,
    shapes: [
      wide('#5fa04a', 592, 780), ...repeat(20, (i) => [cut('#74b356', [[i * 240 + 20, 596], [i * 240 + 110, 596], [i * 240 + 60, 776], [i * 240 - 70, 776]])]),
      // The pitch is roped off. A roller and a cover stand beside it.
      ...repeat(4, (i) => {
        const x = 560 + i * 1200;
        return [cut('#d9bd86', [[x - 150, 640], [x + 150, 640], [x + 190, 668], [x - 190, 668]]), ...[-120, 120].flatMap((dx) => [-8, 0, 8].map((d) => box('#f6ead0', x + dx + d - 3, 614, 6, 34))), ...[-230, -115, 0, 115, 230].map((dx) => box('#f6f1e6', x + dx - 4, 656, 8, 28)), cut('#f6f1e6', strip(6, [x - 230, 662], [x - 115, 668], [x, 662], [x + 115, 668], [x + 230, 662])),
          oval('#77838d', x + 330, 640, 26, 26), oval('#b7c2cb', x + 330, 640, 12, 12), cut('#4b5863', strip(8, [x + 330, 640], [x + 392, 606])), cut('#e9eef0', [[x - 420, 650], [x - 400, 612], [x - 310, 612], [x - 290, 650]])];
      }),
      ...repeat(24, (i) => [box(['#2f5f94', '#f6f1e6', '#d8402f', '#f2c21f'][i % 4], i * 200 + 4, 692, 192, 34)]), // boards with no words
    ],
  },
  {
    id: 'path', depth: 1, stitches: PATH + 66,
    shapes: [
      ...palm(60, 740, 1.5, 21), ...palm(800, 740, 1.6, 23), ...flagPole(250, '#f2c21f'), ...flagPole(700, '#2f5f94'), ...flagPole(560, '#d8402f'), ...wall(-10, GATE + 30), ...booth(500), ...auto(210, 750), ...sign(405, 640, 1.2), ...sign(875, 640, 1.2),
      // The far half of the gate, and the beam over Spud's head
      box('#f6f1e6', GATE + 70, 420, 62, 328), box(SEAT, GATE + 62, 410, 78, 18), box(BLUE, GATE + 70, 690, 62, 58),
      ...repeat(5, (i) => [box('#3b4650', GATE + 148 + i * 24, 520, 8, 226)]), box('#3b4650', GATE + 140, 540, 120, 9), box('#3b4650', GATE + 140, 690, 120, 9),
      ...columns(1420, 4),
      ...nearRoof(2230, 860, 3).slice(0, 4), ...nearStand(2230, 860, 6), ...nearRoof(2230, 860, 3).slice(4),
      ...rail(3130, 640), ...tower(3440, 748, 176, 1.25, 8, 6), box(CONCRETE, 3380, 716, 120, 34),
      ...nearRoof(3830, 620, 2).slice(0, 3), ...nearStand(3830, 620, 6), ...nearRoof(3830, 620, 2).slice(3),
      ...wall(4510, 300), ...flagPole(4640, '#f2c21f'),
      wide('#d8ccb6', PATH - 20, HEIGHT, 1, 3), wide('#bfb29a', PATH + 84, HEIGHT, 1, 3),
      ...repeat(40, (i) => [cut('#c3b69e', strip(6, [i * 120 + 50, PATH - 12], [i * 120 + 20, PATH + 78]))]), ...repeat(30, () => [oval('#e9dfcb', slabs() * TILE, PATH + 4 + slabs() * 66, 12, 5)]),
    ],
  },
  {
    // The near half of the gate passes in front of Spud.
    id: 'gate', depth: 1,
    shapes: [
      cut('#d9cfb9', [[GATE - 62, 330], [GATE + 24, 330], [GATE + 142, 388], [GATE + 142, 428], [GATE + 24, 400], [GATE - 62, 400]]),
      cut(BLUE, [[GATE + 24, 338], [GATE + 136, 392], [GATE + 136, 420], [GATE + 24, 390]]),
      box('#f6f1e6', GATE - 50, 390, 62, 430), box(SEAT, GATE - 64, 318, 90, 20), box(BLUE, GATE - 64, 338, 90, 62), ...sign(GATE - 20, 368, 0.9), box(BLUE, GATE - 50, 744, 62, 78), box(SEAT, GATE - 58, 808, 78, 16),
      ...cone(GATE + 40, 322, 290, 120, 30),
    ],
  },
  {
    id: 'front', depth: 1.5,
    shapes: [box('#8f8677', 0, 888, TILE, 46), ...repeat(60, (i) => (i % 10 === 9 ? [] : [cut(i % 2 ? '#e8b71a' : SEAT, [[i * 80 + 8, 934], [i * 80 + 6, 872], [i * 80 + 18, 860], [i * 80 + 60, 860], [i * 80 + 72, 872], [i * 80 + 70, 934]]), box(SEAT_DARK, i * 80 + 26, 874, 26, 8)]))],
  },
];

export default {
  tile: TILE,
  sky: { day: ['#6fb8e2', '#e6f1ea'], evening: ['#18214a', '#b9708a'] },
  orb: { day: '#ffdc78', evening: '#f4efd8' },
  ground: '#8f8677',
  pace: 0.8,
  sheets: SHEETS,
  puppets: [
    { on: 'path', x: 330, walk: -22, shapes: visitor(0, 756, '#d8402f', '#39506b', '#f6f1e6') },
    { on: 'path', x: 1750, walk: 30, shapes: visitor(0, 754, '#4f9d69', '#3b3f4d', '#f2c21f') },
    { on: 'path', x: 3300, walk: -18, shapes: visitor(0, 756, '#5b7fd6', '#4a3d5c', '#d8402f') },
    { on: 'field', x: 900, walk: 12, shapes: person(0, 690, 0.5, '#f6f1e6', '#39506b') },
  ],
  ride,
  actions: [
    { label: 'Confetti', sound: 'cheer', effect: { type: 'rise', colors: [SEAT, '#f6f1e6', BLUE, '#4f9d69'], count: 32, size: [13, 9], from: 60 } },
    { label: 'Whistle', sound: 'whistle', effect: { type: 'ring', at: [140, 122] } },
    { label: 'Birds', sound: 'call', effect: { type: 'cross', y: 190, speed: 260, shapes: [[0, 0], [-60, 26], [-64, -24], [-126, 48], [-130, -44]].flatMap(([x, y]) => [cut('#39424c', [[x - 26, y - 16], [x - 4, y - 3], [x + 8, y - 20], [x + 8, y + 4], [x - 6, y + 6]]), oval('#39424c', x + 4, y + 2, 14, 6)]) } },
  ],
};
