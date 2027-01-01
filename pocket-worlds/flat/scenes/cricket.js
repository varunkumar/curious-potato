// Gully cricket: a match in a narrow lane. The view holds still, and one ball is one loop of the ride.
import { band, box, building, cloud, cut, HEIGHT, oval, PATH, random, ring, strip, TILE } from '../kit.js';
import { head } from '../spud.js';

// ---- The players are vegetables. `arms` holds the two hands, from the middle of the body, and `stride` opens the legs.
const KINDS = {
  brinjal: ['#6b3f86', '#4f9a4a', 34, 46], tomato: ['#d8402f', '#4f9a4a', 41, 37], carrot: ['#ee8430', '#5aa04a', 27, 48],
  onion: ['#b4567c', '#a8b45a', 38, 40], lime: ['#8fb53c', '#4a7d35', 36, 36], pumpkin: ['#e59a2c', '#5a7d35', 46, 36],
};
function veg(cut, x, base, s, kind, arms, stride = 8, look = -1) {
  const [skin, leaf, rx, ry] = KINDS[kind], mid = base - (36 + ry) * s;
  const line = (w, ...points) => strip(w * s, ...points);
  for (const side of [-1, 1]) {
    cut('#4a3428', line(9, [x + side * 11 * s, base - 46 * s], [x + side * (11 + stride) * s, base - 6 * s]));
    cut('#f4efe2', ring(x + side * (11 + stride) * s + look * 4 * s, base - 4 * s, 12 * s, 6 * s, 0, 10));
  }
  const [far, near] = arms.map(([dx, dy]) => [x + dx * s, mid + dy * s]);
  cut('#4a3428', line(8, [x + rx * 0.75 * s, mid], far));
  for (const t of [-0.7, 0, 0.7]) cut(leaf, line(9, [x, mid - ry * 0.85 * s], [x + Math.sin(t) * 24 * s, mid - (ry + 22) * s]));
  cut(skin, ring(x, mid, rx * s, ry * s, 0, 20));
  for (const dx of [-9, 11]) {
    cut('#fffdf6', ring(x + (dx + look * 7) * s, mid - 8 * s, 8 * s, 9 * s, 0, 12));
    cut('#2a1c14', ring(x + (dx + look * 10) * s, mid - 7 * s, 4 * s, 5 * s, 0, 10));
  }
  cut('#3a1c1c', line(5, [x + (look * 7 - 7) * s, mid + 11 * s], [x + look * 7 * s, mid + 15 * s], [x + (look * 7 + 8) * s, mid + 10 * s]));
  cut('#4a3428', line(8, [x - rx * 0.75 * s, mid], near));
}
const player = (...args) => { const shapes = []; veg((color, points) => shapes.push({ color, points }), ...args); return shapes; };

// ---- One ball: run up, release, bounce, shot. The ball stays in the box of the ride until it is hit away.
const LOOP = 3.4, THROW = 1, BOUNCE = 1.42, HIT = 1.72, FLOOR = 440;
const mix = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
function ballAt(t) {
  if (t < THROW) return null;
  if (t < BOUNCE) { const k = (t - THROW) / (BOUNCE - THROW); return [mix(394, 320, k), mix(291, FLOOR - 8, k * k)]; }
  if (t < HIT) { const k = (t - BOUNCE) / (HIT - BOUNCE); return [mix(320, 262, k), mix(FLOOR - 8, FLOOR - 74, 1 - (1 - k) ** 2)]; }
  const k = (t - HIT) / 0.8;
  return k < 1 ? [mix(262, 590, k), FLOOR - 74 - k * 470 + k * k * 90] : null;
}
const ride = {
  w: 580, h: 470, anchor: 200, ground: FLOOR,
  paint(cut, frame) {
    const t = frame.clock % LOOP;
    // Chalk creases and the worn pitch between them
    cut('#c9a67c', [[70, FLOOR - 4], [500, FLOOR - 4], [524, FLOOR + 20], [48, FLOOR + 20]]);
    for (const x of [150, 424]) cut('#fbf7ea', [[x, FLOOR - 5], [x + 9, FLOOR - 5], [x + 3, FLOOR + 21], [x - 8, FLOOR + 21]]);
    // Brick stumps behind Spud
    for (let i = 0; i < 5; i += 1) {
      cut(i % 2 ? '#c2573a' : '#a9452d', [[70 + (i % 2) * 4, FLOOR - 19 - i * 19], [118 + (i % 2) * 4, FLOOR - 19 - i * 19], [118 + (i % 2) * 4, FLOOR - 2 - i * 19], [70 + (i % 2) * 4, FLOOR - 2 - i * 19]]);
    }
    // The bowler runs in, and his arm goes over the top.
    const run = mix(34, 0, t / 0.85), arm = mix(3.3, 0.7, (t - 0.75) / 0.6);
    const hand = [Math.sin(arm) * -52, Math.cos(arm) * 52 - 8];
    veg(cut, 446 + run, FLOOR + 2, 1.25, 'brinjal', [[40, 14], hand], t < 0.9 ? Math.sin(t * 16) * 16 : 15);
    if (t < THROW) cut('#d6452f', ring(446 + run + hand[0] * 1.25, FLOOR + 2 - 82 * 1.25 + hand[1] * 1.25, 9, 9, 0, 12));
    // Spud: pads, a bat that swings, and a cap
    const swing = mix(0, 1, (t - HIT + 0.2) / 0.3) - mix(0, 1, (t - HIT - 0.6) / 0.5);
    const lean = swing * 10, x = 200 + lean, y = FLOOR - 150;
    for (const [dx, skin] of [[-20, '#8f6236'], [24, '#b07a45']]) {
      const foot = 200 + dx * 1.5 + (dx > 0 ? swing * 14 : 0);
      cut(skin, strip(15, [x + dx * 0.7, y + 46], [foot, FLOOR - 8]));
      cut('#f8f3e4', strip(25, [mix(x + dx * 0.7, foot, 0.35), FLOOR - 76], [foot + 2, FLOOR - 14]));
      for (const up of [60, 42, 26]) cut('#a9b6bd', strip(4, [foot - 9, FLOOR - up], [foot + 12, FLOOR - up]));
      cut('#3f6f9a', ring(foot + 7, FLOOR - 5, 19, 8, 0, 12));
    }
    const grip = [x + 50 + swing * 14, y + 42 - swing * 12];
    const turn = mix(1.9 + Math.max(0, Math.sin(t * 9)) * 0.12, -0.7, swing); // it taps the ground, then goes up through the ball
    const along = (d, side = 0) => [grip[0] + Math.cos(turn) * d - Math.sin(turn) * side, grip[1] + Math.sin(turn) * d + Math.cos(turn) * side];
    cut('#8f6236', strip(13, [x + 30, y + 24], [x + 46, y + 44], grip));
    head(cut, x, y, 1.05, frame);
    cut('#2f6fae', [[x - 50, y - 24], [x - 42, y - 50], [x - 10, y - 66], [x + 24, y - 60], [x + 44, y - 36], [x + 48, y - 26]]);
    cut('#f0b93a', [[x + 20, y - 34], [x + 74, y - 30], [x + 76, y - 22], [x + 20, y - 22]]);
    cut('#3a2a22', strip(10, along(-14), along(26)));
    cut('#e8c07c', [along(24, -9), along(36, -14), along(104, -15), along(110, 0), along(104, 14), along(36, 13), along(24, 9)]);
    cut('#c8412f', strip(9, along(44, -11), along(44, 11)));
    cut('#b07a45', strip(13, [x - 30, y + 30], [x + 8, y + 54], grip));
    cut('#f4efe2', ring(grip[0], grip[1], 13, 12, 0, 12));
    const ball = ballAt(t);
    if (!ball) return;
    for (const back of [0.1, 0.05]) { const old = ballAt(t - back); if (old) cut('#f6b9a4', ring(old[0], old[1], 6, 6, 0, 10)); }
    cut('#d6452f', ring(ball[0], ball[1], 10, 10, 0, 14));
    if (t > HIT && t < HIT + 0.12) for (let i = 0; i < 6; i += 1) cut('#ffe28a', strip(6, [266 + Math.cos(i) * 18, FLOOR - 74 + Math.sin(i) * 18], [266 + Math.cos(i) * 34, FLOOR - 74 + Math.sin(i) * 34]));
  },
};

// ---- The lane
function windowAt(x, y, w, h, frame, lit) {
  const shapes = [box(frame, x - 7, y - 7, w + 14, h + 14), box(lit ? '#ffd98a' : '#50697c', x, y, w, h, { lit })];
  for (let i = 1; i < 3; i += 1) shapes.push(box(frame, x + (w * i) / 3 - 3, y, 6, h));
  return [...shapes, box(frame, x, y + h / 2 - 3, w, 6), box('#f4ead4', x - 12, y + h + 6, w + 24, 9)];
}
function door(x, base, w, color, dark) {
  return [
    box('#f4ead4', x - 10, base - 142, w + 20, 142), box(color, x, base - 132, w, 132), box(dark, x + w / 2 - 3, base - 132, 6, 132),
    ...[0, 1].flatMap((k) => [box(dark, x + 8 + k * (w / 2), base - 120, w / 2 - 16, 42), box(dark, x + 8 + k * (w / 2), base - 64, w / 2 - 16, 44)]),
    ...Array.from({ length: 6 }, (_, i) => oval(i % 2 ? '#f3c53a' : '#f08a24', x + (w * i) / 5, base - 138 + Math.sin((i / 5) * Math.PI) * 12, 8, 8)), // marigolds
    box('#b9a58c', x - 24, base - 12, w + 48, 16), box('#d3c2a6', x - 14, base - 24, w + 28, 14),
  ];
}
function tiledRoof(x, y, w) {
  const shapes = [cut('#b4512f', [[x - 18, y], [x + 16, y - 58], [x + w - 16, y - 58], [x + w + 18, y]], { tape: true })];
  for (let i = 0; i < w / 30; i += 1) shapes.push(oval(i % 2 ? '#cf6a40' : '#9c4226', x - 4 + i * 30, y - 2, 16, 10));
  return [...shapes, cut('#cf6a40', strip(9, [x + 4, y - 32], [x + w - 4, y - 32]))];
}
function balcony(x, y, w, color) {
  return [box('#d3c2a6', x - 8, y, w + 16, 14), box(color, x, y - 52, w, 9), ...Array.from({ length: Math.floor(w / 20) + 1 }, (_, i) => box(color, x + i * 20 - 3, y - 48, 7, 50))];
}
function tank(x, y) { return [box('#6b6f76', x - 22, y - 16, 8, 16), box('#6b6f76', x + 14, y - 16, 8, 16), box('#2c2f36', x - 28, y - 62, 56, 48), oval('#3d414a', x, y - 62, 28, 9)]; }
const B = 700; // the foot of the houses
const HOUSES = [
  // Blue house with a tiled roof
  box('#6fa9bd', 0, 400, 300, 300), box('#4c8196', 0, 640, 300, 60), ...tiledRoof(0, 402, 300), ...windowAt(34, 470, 66, 84, '#f4ead4', true), ...door(160, B, 84, '#8a4f2c', '#6b3a1f'),
  // Pink house with a balcony
  box('#e39a8c', 312, 300, 310, 400), box('#c26f62', 312, 640, 310, 60), box('#f4ead4', 304, 288, 326, 18), ...tank(560, 290),
  ...windowAt(350, 350, 62, 88, '#7a4434', false), box('#7a4434', 496, 348, 66, 116), box('#ffd98a', 503, 355, 52, 109, { lit: true }), ...balcony(460, 464, 140, '#3f7f6a'), ...door(344, B, 84, '#3f7f6a', '#2f6354'), ...windowAt(500, 530, 74, 74, '#7a4434', true),
  // Yellow house with a small shop
  box('#efc868', 634, 360, 300, 340), box('#cf9d3e', 634, 650, 300, 50), box('#a9603a', 626, 348, 316, 18), ...windowAt(670, 400, 60, 78, '#a9603a', true), ...windowAt(830, 400, 60, 78, '#a9603a', false),
  box('#5b3a2a', 666, 540, 236, 130), ...Array.from({ length: 7 }, (_, i) => cut(i % 2 ? '#f6ead0' : '#c8412f', [[660 + i * 36, 522], [696 + i * 36, 522], [694 + i * 37, 562], [656 + i * 37, 562]])),
  ...['#e4572e', '#8fb53c', '#f3c53a', '#5b7fd6', '#e4572e', '#f6ead0'].map((c, i) => box(c, 682 + i * 35, 588, 24, 34)), box('#8a5a34', 660, 622, 248, 54),
  // Green house with a tiled roof
  box('#8dbb8a', 946, 410, 300, 290), box('#5f9160', 946, 640, 300, 60), ...tiledRoof(946, 412, 300), ...door(980, B, 84, '#3f6f9a', '#315a80'), ...windowAt(1136, 480, 70, 84, '#f4ead4', true),
  // Lilac house
  box('#b79ac4', 1258, 320, 342, 380), box('#8e6f9e', 1258, 640, 342, 60), box('#f4ead4', 1250, 308, 358, 18), ...tank(1330, 310), ...windowAt(1300, 370, 62, 84, '#5d4470', true), ...balcony(1420, 480, 140, '#c8573a'), ...windowAt(1456, 368, 62, 76, '#5d4470', false), ...door(1450, B, 84, '#c8573a', '#9c3f28'), ...windowAt(1300, 530, 74, 74, '#5d4470', true),
];
function sag(x0, y0, x1, y1, drop) { return Array.from({ length: 9 }, (_, i) => [x0 + ((x1 - x0) * i) / 8, y0 + ((y1 - y0) * i) / 8 + Math.sin((i / 8) * Math.PI) * drop]); }
function pole(x) {
  return [box('#77695c', x - 8, 190, 16, 530), box('#5f5348', x - 52, 218, 104, 10), box('#5f5348', x - 38, 250, 76, 9), ...[-46, -18, 18, 46].map((dx) => oval('#f4ead4', x + dx, 212, 7, 9)), cut('#5f5348', strip(8, [x, 300], [x + 44, 284])), oval('#ffe28a', x + 52, 290, 15, 10, { lit: true })];
}
function shirt(x, y, color) { return cut(color, [[x - 18, y], [x - 38, y + 18], [x - 28, y + 34], [x - 18, y + 26], [x - 18, y + 66], [x + 18, y + 66], [x + 18, y + 26], [x + 28, y + 34], [x + 38, y + 18], [x + 18, y]]); }
const cloth = (x, y, w, h, color, edge) => [cut(color, [[x, y], [x + w, y + 3], [x + w - 3, y + h], [x + w / 2, y + h - 7], [x + 2, y + h]]), cut(edge, strip(9, [x + 2, y + h - 12], [x + w / 2, y + h - 19], [x + w - 3, y + h - 12]))];
const crow = (x, y) => [oval('#26262e', x, y - 9, 16, 9), oval('#26262e', x + 14, y - 17, 8, 8), cut('#26262e', [[x - 12, y - 12], [x - 32, y - 4], [x - 12, y - 3]]), cut('#5f5348', [[x + 20, y - 20], [x + 32, y - 15], [x + 20, y - 13]])];
function scooter(x, base) {
  return [
    oval('#26262e', x - 52, base - 20, 20, 20), oval('#26262e', x + 54, base - 20, 20, 20), oval('#c9cdd4', x - 52, base - 20, 8, 8), oval('#c9cdd4', x + 54, base - 20, 8, 8),
    cut('#2f8f8a', [[x - 82, base - 34], [x - 70, base - 68], [x - 10, base - 70], [x + 2, base - 28], [x + 32, base - 28], [x + 38, base - 96], [x + 52, base - 96], [x + 58, base - 40], [x + 40, base - 16], [x - 30, base - 16]]),
    cut('#4a3428', [[x - 76, base - 68], [x - 70, base - 82], [x - 8, base - 80], [x - 4, base - 68]]), cut('#26262e', strip(8, [x + 28, base - 110], [x + 46, base - 98])), oval('#ffe28a', x + 56, base - 92, 8, 10, { lit: true }),
  ];
}
function tulsi(x, base) {
  return [box('#d98a5a', x - 34, base - 24, 68, 24), box('#e9a06a', x - 24, base - 66, 48, 44), box('#d98a5a', x - 31, base - 76, 62, 12), oval('#f6ead0', x, base - 44, 10, 10), ...[[-14, 92], [14, 94], [0, 112], [-6, 82], [20, 80]].map(([dx, up], i) => oval(i % 2 ? '#4f8a3f' : '#6aa64e', x + dx, base - up, 20, 17))];
}
function bench(x, base) { return [box('#8a5a34', x, base - 44, 190, 12), box('#6e4528', x + 14, base - 34, 12, 34), box('#6e4528', x + 164, base - 34, 12, 34)]; }
function bucket(x, base, color) { return [cut(color, [[x - 20, base - 40], [x + 20, base - 40], [x + 14, base], [x - 14, base]]), oval('#dfe8ea', x, base - 40, 20, 6)]; }
function cat(x, y) { return [oval('#e0913f', x, y - 16, 28, 16), oval('#e0913f', x + 26, y - 32, 14, 13), cut('#e0913f', [[x + 14, y - 38], [x + 16, y - 54], [x + 25, y - 44], [x + 34, y - 54], [x + 38, y - 36]]), cut('#c2732c', strip(8, [x - 24, y - 14], [x - 46, y - 20], [x - 50, y - 42]))]; }
function dog(x, base) {
  return [...[-24, -12, 18, 28].map((dx) => box('#b98a5a', x + dx, base - 26, 8, 26)), oval('#c99a68', x, base - 36, 36, 15), oval('#c99a68', x + 38, base - 54, 16, 13), cut('#8a5f38', [[x + 26, base - 62], [x + 24, base - 42], [x + 34, base - 52]]), oval('#2a1c14', x + 53, base - 53, 5, 4), cut('#c99a68', strip(8, [x - 32, base - 42], [x - 50, base - 64], [x - 44, base - 72]))];
}
function pot(x, y, s, leaf) { return [...[-2, -1, 0, 1, 2].map((i) => cut(i % 2 ? leaf : '#4f8a3f', [[x + i * 6 * s - 6 * s, y - 24 * s], [x + i * 20 * s, y - (74 - Math.abs(i) * 12) * s], [x + i * 6 * s + 6 * s, y - 24 * s]])), cut('#b9603a', [[x - 26 * s, y - 32 * s], [x + 26 * s, y - 32 * s], [x + 18 * s, y + 14 * s], [x - 18 * s, y + 14 * s]])]; }
const specks = (y, deep, count, seed) => { const next = random(seed); return Array.from({ length: count }, () => oval(next() > 0.5 ? '#b08a62' : '#dcc09a', 20 + next() * (TILE - 40), y + next() * deep, 5 + next() * 8, 4 + next() * 3)); };
const UP = [[34, -46], [-34, -46]], READY = [[34, 22], [-34, 22]];

const SHEETS = [
  { id: 'clouds', depth: 0.03, shapes: [...cloud(200, 170, 1), ...cloud(700, 130, 1.1), ...cloud(1130, 190, 0.9), ...cloud(1480, 120, 0.9)] },
  {
    id: 'roofs', depth: 0.1,
    shapes: [
      ...building(20, 520, 150, 230, '#d9b9a0', 2), ...building(200, 520, 130, 300, '#c5c3cf', 3), ...building(640, 520, 130, 270, '#e0c9a0', 4), ...building(800, 520, 170, 220, '#b9cbc4', 5), ...building(1010, 520, 150, 280, '#d9b9a0', 6), ...building(1200, 520, 120, 200, '#c5c3cf', 7), ...building(1440, 520, 130, 300, '#e0c9a0', 8),
      ...tank(90, 282), ...tank(880, 292), ...tank(1080, 232),
    ],
  },
  { id: 'houses', depth: 0.3, shapes: [...HOUSES, band('#a8a096', 696, 800, 2, 3)] },
  {
    id: 'lines', depth: 0.45,
    shapes: [
      ...[[228, 20], [254, 34]].flatMap(([y, drop]) => [[-40, 30], [30, 830], [830, 1640]].map(([a, b]) => cut('#3a3638', strip(6, ...sag(a, y, b, y, b - a < 100 ? 0 : drop))))),
      ...pole(30), ...pole(830), ...crow(420, 246), ...crow(470, 246), ...crow(1180, 246),
      cut('#8a7a68', strip(6, ...sag(40, 330, 822, 330, 26))), ...cloth(110, 339, 84, 110, '#d6618a', '#f3c53a'), shirt(250, 350, '#f6ead0'), shirt(336, 355, '#3f7fb0'), ...cloth(636, 347, 74, 92, '#4f9d69', '#f6ead0'), shirt(760, 338, '#e4572e'),
      cut('#8a7a68', strip(6, ...sag(838, 330, 1600, 330, 26))), shirt(930, 343, '#f3a712'), ...cloth(1000, 348, 90, 112, '#5b7fd6', '#f3c53a'), shirt(1160, 356, '#d6618a'), shirt(1246, 356, '#f6ead0'), ...cloth(1340, 348, 80, 96, '#c8412f', '#f6ead0'),
    ],
  },
  {
    id: 'lane', depth: 0.7,
    shapes: [
      band('#b5a48e', 722, 830, 3, 4),
      ...tulsi(56, 736), ...player(150, 740, 0.95, 'lime', UP, 10, 1),
      ...bench(330, 738), ...player(366, 714, 0.72, 'onion', UP, 4, 1), ...player(430, 714, 0.72, 'carrot', READY, 4, 1), ...player(492, 714, 0.7, 'tomato', UP, 4, 1),
      ...scooter(985, 742), ...player(1110, 744, 1.05, 'tomato', READY, 16), ...bucket(1180, 742, '#3f7fb0'), ...player(1260, 740, 0.95, 'pumpkin', UP, 10),
      box('#e6d3b0', 1300, 640, 230, 100), box('#a9603a', 1292, 630, 246, 14), ...cat(1390, 632), ...bucket(1570, 742, '#c8412f'),
    ],
  },
  { id: 'path', depth: 1, stitches: PATH + 74, shapes: [band('#cdb08a', PATH - 24, HEIGHT, 3, 3), band('#bd9c74', PATH + 34, HEIGHT, 5, 4), ...specks(PATH - 6, 110, 42, 5)] },
  {
    id: 'front', depth: 1.4,
    shapes: [band('#8f8578', 874, HEIGHT + 30, 2, 3), band('#a89c8c', 868, 882, 2, 3), ...pot(70, 890, 1, '#6aa64e'), ...pot(690, 892, 1.1, '#6aa64e'), ...pot(1190, 890, 1, '#7fb35a'), ...[330, 372, 980, 1016].map((x, i) => cut(i < 2 ? '#3f7fb0' : '#c8412f', ring(x, 874 + (i % 2) * 7, 22, 8, 0.2)))],
  },
];

export default {
  sky: { day: ['#83c3e4', '#fdebc4'], evening: ['#232a56', '#d98070'] },
  orb: { day: '#ffdc78', evening: '#f4efd8' },
  ground: '#8f8578',
  pace: 0,
  sheets: SHEETS,
  puppets: [
    { on: 'lane', x: 760, walk: 26, shapes: dog(0, 744) },
    { on: 'lane', x: 1420, walk: -16, shapes: player(0, 746, 1, 'carrot', READY, 12) },
  ],
  ride,
  actions: [
    { label: 'Big hit', sound: 'hit', effect: { type: 'cross', y: 250, speed: 760, shapes: [cut('#f6b9a4', strip(9, [-110, 10], [-20, 2])), cut('#f6d5c4', strip(7, [-90, -12], [-24, -8])), oval('#d6452f', 0, 0, 22, 22), cut('#f6ead0', strip(6, [-10, -17], [-3, 0], [-9, 17]))] } },
    { label: 'Cheer', sound: 'cheer', effect: { type: 'rise', colors: ['#e4572e', '#f3c53a', '#4f9d69', '#5b7fd6', '#f6ead0'], count: 34, size: [12, 8], from: 20 } },
    { label: 'Howzat', sound: 'call', effect: { type: 'hop', by: 46 } },
  ],
};
