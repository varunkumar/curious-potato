// A country railway as flat sheets. Spud drives a little steam engine with a tender and a coach.
import { band, box, cloud, cut, HEIGHT, oval, palm, PATH, person, random, ring, strip, TILE } from '../kit.js';
import { head } from '../spud.js';

const DARK = '#25262c', CREAM = '#f3e6c4', BRASS = '#dda433', GREEN = '#17694f', RED = '#b92e22', MAROON = '#84242f', WHITE = '#f8f3e6';
const line = (color, width, ...points) => cut(color, strip(width, ...points));

// Peaks that meet at the edges of the tile.
function peaks(color, base, tops, snow) {
  const step = TILE / tops.length, shapes = [];
  tops.forEach((h, i) => {
    const x = i * step;
    shapes.push(cut(color, [[x - step * 0.3, base], [x + step * 0.2, base - h * 0.55], [x + step * 0.38, base - h * 0.72], [x + step * 0.52, base - h], [x + step * 0.7, base - h * 0.68], [x + step * 0.86, base - h * 0.5], [x + step * 1.3, base]]));
    if (snow) shapes.push(cut(snow, [[x + step * 0.39, base - h * 0.76], [x + step * 0.52, base - h], [x + step * 0.67, base - h * 0.74], [x + step * 0.56, base - h * 0.8], [x + step * 0.5, base - h * 0.72]]));
  });
  return [...shapes, band(color, base - 26, base + 200, 0, 1)];
}
function tree(x, base, s, color = '#4b8a42', light = '#6aa84e') {
  return [cut('#7a5a3e', [[x - 9 * s, base], [x - 5 * s, base - 70 * s], [x + 5 * s, base - 70 * s], [x + 9 * s, base]]), oval(color, x - 30 * s, base - 84 * s, 36 * s, 28 * s), oval(color, x + 32 * s, base - 82 * s, 36 * s, 27 * s), oval(color, x, base - 108 * s, 42 * s, 36 * s), oval(light, x - 10 * s, base - 116 * s, 24 * s, 16 * s)];
}
function hut(x, base, wall, roof) {
  return [
    box(wall, x - 52, base - 64, 104, 64), cut(roof, [[x - 72, base - 56], [x - 38, base - 112], [x + 38, base - 112], [x + 72, base - 56]], { tape: true }), line('#8f6a3a', 6, [x - 58, base - 76], [x + 58, base - 76]),
    box('#6d4c36', x - 12, base - 44, 25, 44), box('#ffd98a', x + 26, base - 46, 17, 18, { lit: true }), box('#ffd98a', x - 42, base - 46, 17, 18, { lit: true }),
  ];
}
function windpump(x, base) {
  const shapes = [line('#7d8790', 7, [x - 30, base], [x - 6, base - 190]), line('#7d8790', 7, [x + 30, base], [x + 6, base - 190]), ...[40, 90, 140].map((d) => line('#7d8790', 6, [x - 25 + d * 0.13, base - d], [x + 25 - d * 0.13, base - d]))];
  for (let i = 0; i < 10; i += 1) { const a = i * 0.628; shapes.push(cut(i % 2 ? '#dfe4e6' : '#c05a3a', [[x + Math.cos(a) * 9, base - 198 + Math.sin(a) * 9], [x + Math.cos(a - 0.2) * 46, base - 198 + Math.sin(a - 0.2) * 46], [x + Math.cos(a + 0.2) * 46, base - 198 + Math.sin(a + 0.2) * 46]])); }
  return [...shapes, oval(DARK, x, base - 198, 8, 8)];
}
function station(x, base) {
  const shapes = [
    box('#a99a88', x - 250, base - 26, 500, 26), box('#f4efe0', x - 250, base - 30, 500, 8), box('#e9c98c', x - 150, base - 150, 300, 124), box('#b5623c', x - 150, base - 52, 300, 24),
    cut('#b35333', [[x - 176, base - 144], [x - 130, base - 206], [x + 130, base - 206], [x + 176, base - 144]], { tape: true }), line('#934026', 6, [x - 154, base - 166], [x + 154, base - 166]), line('#934026', 6, [x - 140, base - 186], [x + 140, base - 186]),
    box('#8d4a30', x + 78, base - 232, 24, 36), oval(WHITE, x, base - 174, 21, 21, { lit: true }), line(DARK, 6, [x, base - 174], [x, base - 188]), line(DARK, 6, [x, base - 174], [x + 10, base - 170]),
  ];
  for (const d of [-112, -44, 44, 112]) shapes.push(cut('#2f6f78', [[x + d - 19, base - 30], [x + d - 19, base - 104], [x + d, base - 120], [x + d + 19, base - 104], [x + d + 19, base - 30]]), box('#ffd98a', x + d - 12, base - 100, 24, 38, { lit: true }));
  // the yellow board has a potato in place of a name
  shapes.push(box(DARK, x - 232, base - 104, 8, 80), box(DARK, x - 176, base - 104, 8, 80), box('#f3c61d', x - 244, base - 116, 90, 44), oval('#b07a45', x - 199, base - 94, 20, 13), ...person(x + 186, base - 28, 0.85, '#d9416a', '#3b3f4d'), ...person(x + 220, base - 28, 0.7, '#2f7fb8', '#5a4468'), box('#8a5a38', x - 30, base - 52, 64, 9), box('#8a5a38', x - 24, base - 46, 8, 20), box('#8a5a38', x + 20, base - 46, 8, 20));
  return shapes;
}
// An arched stone bridge over the river, for the cart road.
function bridge(x, base) {
  const stone = '#a8957f', shapes = [cut('#4f9fb0', [[x - 190, base + 50], [x - 150, base - 34], [x + 150, base - 34], [x + 190, base + 50]])];
  for (const [d, w] of [[-60, 70], [64, 90], [10, 60]]) shapes.push(box('#a7dbe0', x + d - w / 2, base - 20 + w * 0.3, w, 7));
  for (const d of [-150, -50, 50, 150]) shapes.push(box(stone, x + d - 15, base - 78, 30, 88));
  for (const d of [-100, 0, 100]) shapes.push(cut(stone, [[x + d - 52, base - 92], [x + d + 52, base - 92], [x + d + 52, base - 34], [x + d + 34, base - 34], [x + d + 22, base - 60], [x + d, base - 70], [x + d - 22, base - 60], [x + d - 34, base - 34], [x + d - 52, base - 34]]));
  shapes.push(box('#c4b299', x - 186, base - 102, 372, 14));
  for (let i = 0; i < 9; i += 1) shapes.push(box('#8f7d69', x - 176 + i * 42, base - 114, 20, 14));
  return shapes;
}
function cow(x, base, coat = '#efe4cf', mark = '#b98a62') {
  return [
    line(mark, 6, [x - 50, base - 64], [x - 60, base - 30]), ...[-40, -25, 22, 36].map((a) => box(coat, x + a, base - 32, 9, 32)),
    cut(coat, [[x - 52, base - 66], [x + 8, base - 68], [x + 20, base - 82], [x + 36, base - 70], [x + 46, base - 42], [x + 32, base - 26], [x - 42, base - 26], [x - 54, base - 42]]), oval(mark, x - 20, base - 52, 16, 11),
    cut(coat, [[x + 34, base - 70], [x + 48, base - 84], [x + 64, base - 82], [x + 80, base - 58], [x + 72, base - 50], [x + 44, base - 54]]), oval('#e2a796', x + 74, base - 56, 8, 7), oval(DARK, x + 60, base - 71, 4, 4), line('#3a322c', 6, [x + 51, base - 82], [x + 46, base - 98], [x + 54, base - 104]),
  ];
}
const egret = (x, base) => [line('#3a322c', 6, [x, base], [x, base - 18]), oval(WHITE, x, base - 24, 15, 9), line(WHITE, 7, [x + 10, base - 26], [x + 17, base - 44], [x + 24, base - 46]), cut('#e8a02c', [[x + 23, base - 50], [x + 38, base - 45], [x + 23, base - 42]])];
const flying = (x, y, s, up) => [oval(WHITE, x, y, 20 * s, 8 * s), line(WHITE, 7 * s, [x + 14 * s, y - 1], [x + 30 * s, y - 8 * s]), cut('#e8a02c', [[x + 29 * s, y - 12 * s], [x + 44 * s, y - 7 * s], [x + 29 * s, y - 4 * s]]), cut('#e6e2da', [[x - 10 * s, y - 2], [x - 20 * s, y - up * 36 * s], [x + 9 * s, y - 2]]), line('#3a322c', 6 * s, [x - 16 * s, y + 2], [x - 36 * s, y + 5 * s])];
function pole(x, base) {
  return [box('#6b4f3c', x - 7, base - 400, 14, 400), box('#6b4f3c', x - 44, base - 384, 88, 10), box('#6b4f3c', x - 34, base - 350, 68, 10), ...[-38, 32].map((d) => box(WHITE, x + d, base - 394, 8, 12)), ...[-28, 22].map((d) => box(WHITE, x + d, base - 360, 8, 12))];
}
const wire = (x1, x2, y, sag) => line('#54504c', 6, ...Array.from({ length: 9 }, (_, i) => [x1 + ((x2 - x1) * i) / 8, y + Math.sin((i / 8) * Math.PI) * sag]));
function signal(x, base) {
  return [box('#d8dade', x - 6, base - 270, 12, 270), box(DARK, x - 14, base - 16, 28, 16), cut(RED, [[x - 4, base - 262], [x + 66, base - 282], [x + 70, base - 264], [x, base - 242]]), cut(WHITE, [[x + 42, base - 275], [x + 53, base - 278], [x + 57, base - 260], [x + 46, base - 257]]), oval('#ffd98a', x - 14, base - 246, 10, 10, { lit: true })];
}
const scatter = (y, high, count, seed, colors, size) => { const next = random(seed); return Array.from({ length: count }, () => oval(colors[Math.floor(next() * colors.length)], 20 + next() * (TILE - 40), y + next() * high, size + next() * 3, size + next() * 2)); };
const paddy = (y, color, gap) => Array.from({ length: Math.round(TILE / gap) }, (_, i) => cut(color, [[i * gap + 6, y + 18], [i * gap + 4, y], [i * gap + gap / 2, y + 12], [i * gap + gap - 6, y - 2], [i * gap + gap - 8, y + 18]]));
function tuft(x, y, s, color, bloom) {
  return [...[-2, -1, 0, 1, 2].map((i) => cut(color, [[x + i * 8 * s - 6 * s, y], [x + i * 20 * s, y - (58 - Math.abs(i) * 12) * s], [x + i * 8 * s + 6 * s, y]])), ...(bloom ? [oval(bloom, x - 20 * s, y - 48 * s, 9 * s, 8 * s), oval(bloom, x + 20 * s, y - 50 * s, 9 * s, 8 * s), oval(bloom, x, y - 62 * s, 9 * s, 8 * s)] : [])];
}

const SHEETS = [
  { id: 'clouds', depth: 0.02, shapes: [...cloud(190, 210, 1.3), ...cloud(620, 140, 0.9), ...cloud(1000, 230, 1.1), ...cloud(1400, 160, 1)] },
  { id: 'mountains', depth: 0.05, shapes: peaks('#8fa9c9', 560, [260, 330, 240, 310, 280], '#eef2f4') },
  { id: 'hills', depth: 0.1, shapes: [...peaks('#6f9a8c', 590, [150, 200, 130, 190, 160, 140, 180]), band('#8db46a', 548, 720, 14, 4), ...[70, 260, 330, 610, 820, 905, 1180, 1420, 1490].flatMap((x, i) => tree(x, 562 + (i % 3) * 5, 0.42, '#5a8f58', '#76a866'))] },
  {
    id: 'village', depth: 0.24,
    shapes: [
      band('#a7bd5c', 604, 760, 6, 3), ...bridge(690, 626), ...hut(130, 616, '#e6cfa6', '#b08d4e'), ...hut(286, 622, '#86b8bd', '#b35333'), ...palm(210, 618, 0.95, 5), ...tree(420, 620, 1),
      ...windpump(970, 618), ...hut(1110, 618, '#e8a578', '#b08d4e'), ...palm(1210, 622, 1.05, 8), ...palm(1260, 620, 0.85, 9), ...hut(1370, 620, '#e6cfa6', '#b35333'), ...tree(1510, 620, 1.1),
    ],
  },
  {
    id: 'fields', depth: 0.42,
    shapes: [
      band('#7fb04a', 652, 800, 5, 2), ...paddy(660, '#5f9a3c', 40), band('#e9c12c', 686, 800, 4, 3), ...scatter(688, 18, 50, 5, ['#fbe06a', '#c99a1c', '#7fa03c'], 6),
      ...station(1120, 690), ...tree(330, 676, 1.25, '#3f7f3c', '#5f9f48'), ...person(470, 690, 0.8, '#f08a24', '#3b3f4d'), ...person(520, 692, 0.75, '#d9416a', '#5a4468'), ...cow(700, 694), ...egret(790, 696),
    ],
  },
  {
    id: 'poles', depth: 0.68,
    shapes: [band('#8aa84c', 716, 820, 3, 3), wire(0, 340, 330, 30), wire(340, 1140, 330, 54), wire(1140, TILE, 330, 30), wire(0, 340, 364, 34), wire(340, 1140, 364, 60), wire(1140, TILE, 364, 34), ...pole(340, 728), ...pole(1140, 728), ...signal(760, 728), ...[60, 210, 520, 900, 1010, 1320, 1500].flatMap((x, i) => tuft(x, 732, 0.8, i % 2 ? '#5f8a34' : '#6f9c3e', i % 2 ? '#f6e07a' : '#e0567a'))],
  },
  {
    id: 'path', depth: 1,
    shapes: [
      band('#a2957f', PATH + 6, HEIGHT, 3, 5), ...scatter(PATH + 26, 74, 70, 3, ['#8a7f70', '#c0b39c', '#756b5f'], 6),
      ...Array.from({ length: 20 }, (_, i) => box('#6b4a36', i * 80 + 16, PATH + 10, 46, 17)), box('#6a5f5c', 0, PATH, TILE, 12), box('#d5dade', 0, PATH - 2, TILE, 7),
    ],
  },
  { id: 'front', depth: 1.5, shapes: [band('#6f9440', 872, HEIGHT + 30, 6, 4), ...[90, 300, 470, 720, 930, 1130, 1330, 1510].flatMap((x, i) => tuft(x, 898, 1 + (i % 3) * 0.2, ['#4f7f32', '#5f9038', '#3f6e2c'][i % 3], [undefined, '#f0c21c', '#e0567a', WHITE][i % 4]))] },
];

// The engine is at the front. The coach goes out of the view on a phone.
const engine = {
  w: 920, h: 350, anchor: 690, ground: 338,
  paint(put, pose) {
    const { spin, clock } = pose, clean = { clean: true };
    const rect = (color, x, y, w, h, more) => put(color, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], more);
    const wheel = (x, r, color = RED) => {
      const y = 338 - r;
      put(DARK, ring(x, y, r, r)); put(color, ring(x, y, r * 0.8, r * 0.8));
      for (let i = 0; i < 3; i += 1) { const a = spin + (i * Math.PI) / 3; put(DARK, strip(r > 25 ? 6 : 5, [x - Math.cos(a) * r * 0.8, y - Math.sin(a) * r * 0.8], [x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8]), clean); }
      put(BRASS, ring(x, y, r * 0.24, r * 0.24, 0, 10));
    };
    // smoke goes back from the funnel
    for (let i = 0; i < 7; i += 1) { const t = (clock * 0.32 + i / 7) % 1, r = (9 + t * 22) * (t > 0.85 ? (1 - t) / 0.15 : 1); if (r > 2) put(i % 2 ? '#f4f0ea' : '#dcd8d6', ring(838 - t * 300, 112 - Math.sqrt(t) * 70, r * 1.2, r, 0, 14), clean); }
    // the coach
    for (const x of [400, 578]) rect(DARK, x, 290, 30, 10);
    rect(MAROON, 24, 152, 384, 142, { tape: true }); rect(CREAM, 24, 176, 384, 62); rect(BRASS, 24, 256, 384, 7);
    put('#8d9296', [[12, 154], [26, 132], [404, 132], [420, 154]]);
    for (let i = 0; i < 5; i += 1) {
      const x = 42 + i * 74, up = Math.sin(clock * 3 + i * 2) * 2;
      rect('#4b3a44', x, 180, 54, 54);
      if (i !== 3) { put(['#2f7fb8', '#f08a24', '#d9416a', '', '#3f9a5a'][i], [[x + 10, 234], [x + 14, 216 + up], [x + 40, 216 + up], [x + 44, 234]]); put('#c98f4e', ring(x + 27, 206 + up, 15, 17)); put(DARK, ring(x + 25, 203 + up, 3, 4, 0, 8), clean); put(DARK, ring(x + 34, 203 + up, 3, 4, 0, 8), clean); }
      else rect('#ffe0a0', x + 6, 186, 42, 48);
    }
    for (const x of [82, 136, 300, 354]) wheel(x, 22, '#8d9296');
    // the tender, with coal
    put(DARK, [[432, 206], [452, 184], [480, 190], [506, 176], [532, 188], [560, 182], [578, 206]]);
    for (const [x, y] of [[462, 194], [500, 186], [544, 192]]) put('#484a54', ring(x, y, 11, 8, 0, 7));
    put(GREEN, [[424, 202], [584, 202], [580, 292], [430, 292]], { tape: true }); rect(BRASS, 428, 214, 152, 7); rect(BRASS, 430, 272, 150, 7);
    put(CREAM, ring(504, 246, 19, 17)); put('#b07a45', ring(504, 246, 12, 9, -0.3));
    for (const x of [466, 544]) wheel(x, 25);
    // the cab, open at the side
    rect('#35282c', 606, 104, 104, 176); rect('#f0883a', 690, 206, 18, 26);
    head(put, 654, 170, 0.82, pose);
    put('#2f5f9a', [[618, 128], [622, 112], [650, 106], [682, 114], [688, 130]]); put(DARK, [[650, 126], [700, 130], [698, 138], [650, 134]]); // a driver's cap
    put('#b07a45', strip(11, [676, 208], [694, 204], [706, 192]));
    put(GREEN, [[596, 218], [716, 218], [716, 292], [596, 292]], { tape: true }); rect(BRASS, 604, 228, 104, 6); rect(BRASS, 604, 276, 104, 6);
    put(RED, ring(656, 254, 15, 15)); put(BRASS, ring(656, 254, 7, 7, 0, 10));
    rect(GREEN, 598, 96, 13, 126); rect(GREEN, 704, 96, 12, 126);
    put(RED, [[582, 98], [596, 82], [716, 82], [732, 98]]);
    // the boiler, its bands, the domes and the funnel
    rect(DARK, 590, 288, 300, 15);
    put(GREEN, [[714, 180], [864, 180], [872, 196], [872, 262], [864, 276], [714, 276]], { tape: true });
    put(DARK, [[842, 176], [872, 178], [884, 196], [884, 260], [872, 280], [842, 280]]);
    for (const x of [738, 786, 832]) rect(BRASS, x, 178, 7, 100);
    put(BRASS, [[748, 182], [750, 160], [766, 148], [782, 160], [784, 182]]); put(BRASS, [[798, 182], [800, 168], [812, 160], [822, 168], [824, 182]]);
    put(DARK, [[844, 180], [848, 138], [838, 122], [876, 122], [866, 138], [870, 180]]); rect(RED, 836, 114, 42, 11);
    put(BRASS, strip(8, [730, 182], [730, 158])); put(BRASS, ring(730, 154, 8, 6, 0, 10)); // the whistle
    rect(BRASS, 880, 176, 18, 24); put('#fff0b8', ring(897, 188, 8, 11, 0, 12));
    rect(RED, 880, 274, 14, 30); put('#8d9296', [[882, 300], [894, 300], [916, 332], [872, 332]]);
    for (const x of [646, 736]) wheel(x, 36);
    for (const x of [810, 858]) wheel(x, 20);
    // the rod goes round with the pins of the wheels
    const px = Math.cos(spin) * 17, py = 302 + Math.sin(spin) * 17;
    rect('#8d9296', 786, 284, 50, 24);
    put('#d5dade', strip(8, [736 + px, py], [800, 296])); put('#d5dade', strip(10, [646 + px, py], [736 + px, py]));
    for (const x of [646, 736]) put(BRASS, ring(x + px, py, 7, 7, 0, 10));
  },
};

export default {
  sky: { day: ['#6fb7e2', '#fbeccb'], evening: ['#1c2450', '#d07a62'] },
  orb: { day: '#ffdb78', evening: '#f4efd8' },
  ground: '#6f9440',
  sheets: SHEETS,
  puppets: [
    { on: 'fields', x: 260, walk: 9, shapes: cow(0, 698) },
    { on: 'fields', x: 900, walk: 12, shapes: cow(0, 700, '#4b4440', '#6b5f58') },
    { on: 'fields', x: 1420, walk: -14, shapes: person(0, 696, 0.85, '#2f7fb8', '#3b3f4d') },
    { on: 'hills', x: 500, walk: 26, shapes: [...flying(0, 330, 0.7, 1), ...flying(-60, 356, 0.6, -0.6), ...flying(-70, 310, 0.6, 1)] },
  ],
  ride: engine,
  pace: 1.3,
  actions: [
    { label: 'Whistle', sound: 'whistle', effect: { type: 'ring', at: [736, 146] } },
    { label: 'Steam burst', sound: 'splash', effect: { type: 'rise', colors: ['#ffffff', '#f0ece6', '#dcd8d6'], count: 22, size: [26, 21], from: 10 } },
    { label: 'Wave', sound: 'cheer', effect: { type: 'cross', y: 300, speed: 300, shapes: [...flying(0, 0, 1.2, 1), ...flying(-90, 40, 1.1, -0.6), ...flying(-100, -44, 1.1, 1), ...flying(-190, 74, 1, 1), ...flying(-200, -80, 1, -0.6)] } },
  ],
};
