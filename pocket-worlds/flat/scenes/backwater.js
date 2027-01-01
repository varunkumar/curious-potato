// A Kerala backwater as flat sheets. Spud rows a wooden canoe.
import { band, box, cloud, cut, HEIGHT, oval, palm, PATH, person, random, strip, TILE } from '../kit.js';
import { head } from '../spud.js';
import { curve, flyer, grass, put } from '../nature.js';

// The birds look right and stand on y = 0.
const egret = () => [
  ...[-4, 8].map((x) => cut('#4a4038', strip(6, [x, -34], [x + 2, 0]))),
  curve('#ffffff', [[-36, -36], [-14, -54], [12, -58], [22, -46], [10, -34], [-16, -32]]), curve('#dfe8ea', [[-34, -36], [-10, -48], [8, -46], [-8, -36]]),
  cut('#ffffff', strip(8, [12, -50], [26, -66], [16, -82], [24, -96])), oval('#ffffff', 27, -98, 9, 7), cut('#eaa52e', [[33, -102], [58, -95], [33, -93]]), oval('#1f1a18', 29, -99, 3, 3),
];
const duck = () => [
  curve('#8a5c38', [[-36, -18], [-24, -14], [0, -22], [20, -16], [22, -2], [0, 4], [-24, 2]]), curve('#5f3d25', [[-26, -12], [-4, -17], [8, -9], [-10, -3]]),
  cut('#8a5c38', [[10, -14], [14, -32], [26, -32], [22, -8]]), oval('#4d3524', 21, -36, 10, 9), cut('#e8a13a', [[29, -40], [44, -33], [29, -30]]), oval('#ffffff', 24, -38, 3, 3),
];
const kingfisher = () => [
  cut('#2277b5', [[-12, -14], [-34, 4], [-26, 8], [-4, -6]]), curve('#2f93cf', [[-14, -16], [0, -34], [14, -28], [12, -6], [-2, 0]]), curve('#d8772f', [[4, -26], [15, -24], [12, -4], [2, -2]]), oval('#8a4a2c', 10, -36, 12, 10), cut('#d8402f', [[18, -42], [44, -34], [18, -30]]), oval('#ffffff', 12, -30, 5, 4), oval('#1f1a18', 14, -39, 3, 3),
];
// A tiled hut with a porch, a door and a window.
function hut(x, base, s, wall, seed) {
  const at = (pts) => pts.map(([dx, dy]) => [x + dx * s, base + dy * s]);
  return [
    cut('#a79a86', at([[-96, 0], [-92, -14], [92, -14], [96, 0]])), cut(wall, at([[-80, -12], [-80, -86], [80, -86], [80, -12]])),
    cut('#6a4128', at([[-16, -12], [-16, -70], [14, -70], [14, -12]])), ...[-62, 32].map((d) => cut('#39535c', at([[d, -36], [d, -66], [d + 28, -66], [d + 28, -36]]), { lit: d < 0 || seed % 2 > 0 })),
    cut('#c25b3a', at([[-112, -76], [-66, -134], [66, -134], [112, -76]]), { tape: true }),
    ...[-62, -32, 0, 32, 62].map((d) => cut('#9c4229', strip(6 * s, ...at([[d * 0.9, -132], [d * 1.45, -79]])))), cut('#8a3a26', strip(9 * s, ...at([[-70, -134], [70, -134]]))),
    ...[-94, 94].map((d) => cut('#8a6242', strip(7 * s, ...at([[d, -14], [d, -78]])))),
    oval('#b5683c', x + 54 * s, base - 20 * s, 9 * s, 9 * s), oval('#4f9a45', x + 54 * s, base - 36 * s, 14 * s, 11 * s),
  ];
}
const banana = (x, base, s) => [
  cut('#8fa253', strip(13 * s, [x, base], [x + 3 * s, base - 78 * s])),
  ...[[-64, -84], [-44, -134], [4, -156], [50, -132], [68, -78]].map(([dx, dy], i) => cut(i % 2 ? '#7cba4b' : '#5da341', [[x, base - 72 * s], [x + (dx * 0.5 - 13) * s, base + (dy * 0.85 - 16) * s], [x + dx * s, base + dy * s], [x + (dx * 0.55 + 13) * s, base + (dy * 0.72 - 4) * s]])),
  oval('#7a2f4a', x + 20 * s, base - 54 * s, 7 * s, 12 * s),
];
// A rice boat with a house of bamboo mats and thatch.
function houseboat(x, base) {
  const at = (pts) => pts.map(([dx, dy]) => [x + dx, base + dy]);
  const roof = '#c99a55', rib = '#99692f';
  return [
    box('#5d4028', x - 176, base - 92, 330, 64), box('#e8cf9a', x - 128, base - 90, 252, 56),
    ...[-112, -58, -4, 50].map((d) => box('#4a3a2c', x + d, base - 82, 36, 32, { lit: true })), ...[-112, -58, -4, 50].map((d) => box('#b4473a', x + d, base - 82, 10, 32)),
    curve(roof, at([[-200, -84], [-186, -116], [-130, -146], [-40, -158], [60, -156], [140, -140], [184, -110], [192, -84], [100, -90], [-100, -90]]), { tape: true }),
    ...[-140, -84, -28, 28, 84, 136].map((d) => cut(rib, strip(7, ...at([[d * 1.02, -88], [d, -116], [d * 0.9, -146 + Math.abs(d) * 0.06]])))),
    curve('#e0b873', at([[-44, -150], [-24, -178], [30, -178], [50, -150], [0, -144]])), box('#4a3a2c', x - 16, base - 168, 36, 14, { lit: true }),
    ...person(x + 172, base - 22, 0.72, '#f4ede0', '#e8e2d0'), cut('#8a6242', strip(6, ...at([[186, -76], [214, 20]]))),
    curve('#4a2f20', at([[-250, -58], [-216, -34], [-120, -28], [120, -28], [214, -36], [254, -66], [232, -14], [180, 8], [-170, 8], [-228, -12]])), cut('#c98f3c', strip(6, ...at([[-212, -24], [-120, -17], [120, -17], [212, -25]]))),
  ];
}
// A cantilever fishing net: bent bamboo arms hold a wide net over the water.
function net(x, base) {
  const wood = '#6d4b2f', cord = '#e9dfc6', hub = [x + 96, base - 196];
  const rim = [[x + 22, base - 74], [x + 74, base - 52], [x + 180, base - 58], [x + 228, base - 88]];
  const low = [[x + 84, base - 24], [x + 154, base - 28]];
  return [
    cut(wood, strip(10, [x - 84, base + 4], [x - 46, base - 92])), cut(wood, strip(10, [x - 10, base + 4], [x - 46, base - 92])), cut(wood, strip(11, [x - 130, base - 46], [x - 46, base - 92], hub)),
    ...[0, 1, 2].map((i) => oval('#8d8578', x - 128 + i * 15, base - 34 + i * 2, 9, 11)),
    ...rim.map((p) => cut(wood, strip(7, hub, [(hub[0] + p[0]) / 2 + (p[0] - hub[0]) * 0.25, (hub[1] + p[1]) / 2 - 22], p))),
    cut(cord, strip(6, rim[0], low[0], low[1], rim[3])), cut(cord, strip(6, rim[0], rim[1], rim[2], rim[3])),
    ...[[rim[1], low[0]], [rim[2], low[1]], [rim[1], low[1]], [rim[2], low[0]]].map((line) => cut(cord, strip(6, ...line))),
  ];
}
function bridge(x, base) {
  const wood = '#8a6242', top = (d) => base - 92 + (d / 130) ** 2 * 48;
  const at = (lift) => Array.from({ length: 9 }, (_, i) => [x - 140 + i * 35, top(-140 + i * 35) - lift]);
  return [...[-112, -40, 40, 112].map((d) => box('#6a4a32', x + d - 5, top(d), 10, base + 14 - top(d))), ...[-136, -68, 0, 68, 136].map((d) => cut(wood, strip(7, [x + d, top(d)], [x + d, top(d) - 46]))), cut('#a87a4e', strip(14, ...at(0))), cut(wood, strip(7, ...at(44))),
    ...person(x - 26, base - 94, 0.72, '#d2447a', '#8a2f58')];
}
const canoe = (x, y, s, shirt) => put([...person(-40, -18, 0.8, shirt, '#e8e2d0'), cut('#8a6242', strip(6, [-64, -96], [-14, 6])), ...[0, 1, 2, 3].map((i) => oval(i % 2 ? '#7a9a3a' : '#5d8a36', 20 + i * 22, -30, 15, 13)),
  curve('#6a432a', [[-140, -44], [-104, -22], [0, -18], [100, -22], [140, -48], [116, -2], [70, 10], [-76, 10], [-118, -2]])], x, y, s);
const ripples = (y, tall, count, seed, color) => {
  const next = random(seed);
  return Array.from({ length: count }, () => { const x = 60 + next() * (TILE - 120), w = 34 + next() * 50, at = y + next() * tall; return curve(color, [[x - w, at], [x, at - 5], [x + w, at], [x, at + 5]]); });
};
const lily = (x, y, s, flower) => [
  cut('#4d9a4a', [[x, y], ...Array.from({ length: 13 }, (_, i) => { const a = -0.25 + (i / 12) * 5.7; return [x + Math.cos(a) * 42 * s, y + Math.sin(a) * 15 * s]; })]),
  ...(flower ? [[-20, -14], [20, -14], [-11, -28], [11, -28], [0, -34]].map(([dx, dy], i) => cut(i > 1 ? '#f7a8c4' : '#e66f9c', [[x - 7 * s, y - 2 * s], [x + (dx - 7) * s, y + dy * 0.7 * s], [x + dx * s, y + dy * s], [x + (dx + 7) * s, y + dy * 0.7 * s], [x + 7 * s, y - 2 * s]])) : []),
];
const reeds = (x, y, s) => [...grass(x, y, 1.3 * s, '#5b8f3c', 3), ...[-22, 4, 28].flatMap((d, i) => [cut('#6f9a45', strip(6, [x + d * 0.5 * s, y], [x + d * s, y - (96 + i * 12) * s])), oval('#7a4a2a', x + d * s, y - (104 + i * 12) * s, 7 * s, 17 * s)])];

const SHEETS = [
  { id: 'clouds', depth: 0.02, shapes: [...cloud(210, 180, 1.1), ...cloud(760, 140, 0.8), ...cloud(1270, 200, 1)] },
  { id: 'hills', depth: 0.05, shapes: [band('#a8c9cf', 400, 700, 26, 2), band('#86b3b0', 446, 700, 20, 3), band('#d6e6d4', 490, 700, 5, 2)] },
  {
    id: 'paddy', depth: 0.11,
    shapes: [...['#cfd968', '#a3c653', '#c2d45f', '#8fbb4a', '#b4cf58'].map((c, i) => band(c, 498 + i * 15, 700, 4, 2 + (i % 2))),
      ...Array.from({ length: 12 }, (_, i) => palm(60 + i * 133, 520 + (i % 3) * 14, 0.4 + (i % 3) * 0.05, 40 + i)).flat()],
  },
  {
    id: 'village', depth: 0.24,
    shapes: [
      ...[70, 330, 420, 690, 950, 1240, 1330, 1540].flatMap((x, i) => palm(x, 604, 1.15 + (i % 3) * 0.17, 60 + i)),
      band('#5f9a45', 590, 700, 6, 3),
      ...hut(200, 606, 1, '#f3e3c0', 1), ...banana(325, 608, 0.75), ...hut(560, 606, 0.92, '#9fd0c4', 2), ...banana(815, 608, 0.85), ...hut(1100, 606, 1.05, '#f0c48a', 3), ...banana(1440, 608, 0.9), ...hut(1480, 606, 0.8, '#f3e3c0', 5),
      ...person(390, 612, 0.68, '#d2447a', '#a8325e'), ...person(900, 612, 0.68, '#3b7fb6', '#f0e8d6'),
      band('#8a6a48', 618, 700, 4, 3), ...[0, 1, 2].map((i) => box(i % 2 ? '#a59a8a' : '#c2b7a4', 690 - i * 10, 606 + i * 10, 90 + i * 20, 11)),
    ],
  },
  { id: 'canal', depth: 0.3, shapes: [band('#8ccfc9', 634, 820, 3, 5), ...ripples(648, 40, 16, 4, '#c4e9e2'), ...bridge(1230, 650)] },
  { id: 'boats', depth: 0.44, wave: true, shapes: [...houseboat(300, 694), ...canoe(1410, 700, 0.95, '#e88a3a'), ...net(960, 696), band('#5fb5b5', 690, 860, 4, 6), ...ripples(704, 24, 14, 8, '#a6ddd7')] },
  {
    id: 'path', depth: 1,
    shapes: [band('#46a0a6', 728, HEIGHT, 5, 6), ...ripples(740, 12, 9, 12, '#8fd0cd'), ...[180, 1380].flatMap((x) => [box('#6a4a32', x - 8, 656, 16, 110), box('#50362a', x - 11, 650, 22, 10)]), ...put(kingfisher(), 180, 652, 1.1), ...put(egret(), 1380, 652, 1)],
  },
  { id: 'ripples', depth: 1.08, wave: true, shapes: [band('#3590a0', 752, HEIGHT + 120, 6, 8), ...ripples(778, 60, 22, 20, '#74c3c6'), ...lily(260, 806, 0.9, true), ...lily(340, 824, 0.8), ...lily(900, 804, 0.8), ...lily(1290, 812, 0.95, true), ...lily(1370, 832, 0.8)] },
  { id: 'front', depth: 1.5, shapes: [band('#27768a', 868, HEIGHT + 30, 7, 5), ...reeds(90, 905, 1.1), ...lily(330, 880, 1.3, true), ...lily(440, 894, 1.1), ...reeds(760, 908, 0.8), ...lily(1010, 882, 1.3, true), ...reeds(1360, 905, 1.2), ...lily(1230, 892, 1.1)] },
];
const PUPPETS = [
  { on: 'canal', x: 640, walk: 14, shapes: [[0, 0, 0.8], [-58, 5, 0.7], [-108, 0, 0.7], [-160, 6, 0.65]].flatMap(([x, y, s]) => put(duck(), x, 678 + y, s)) },
  { on: 'ripples', x: 980, walk: -18, shapes: [[0, 0, 1], [80, 8, 0.9]].flatMap(([x, y, s]) => put(duck(), x, 796 + y, s, -1)) },
  { on: 'paddy', x: 300, walk: 30, shapes: [[0, 0], [54, 22], [-52, 24]].flatMap(([x, y]) => put(flyer('#ffffff', '#eef3f5', '#e9a93a', '#5a4c40'), x, 330 + y, 0.7)) },
  { on: 'village', x: 1300, walk: 16, shapes: person(0, 616, 0.72, '#f3a712', '#f0e8d6') },
];

const rowing = {
  w: 476, h: 320, anchor: 210, ground: 286,
  holes: [],
  paint(cut, frame) {
    const SHADE = '#b07a45', WOOD = '#8a5230', DEEP = '#5f3820';
    const t = frame.clock * 2.4, dip = Math.sin(t) * 3;
    const on = (color, points) => cut(color, points.map(([x, y]) => [x, y + dip]));
    const hand = [296 + Math.cos(t) * 16, 168 + Math.sin(t) * 9], low = [hand[0] + 34 - Math.cos(t) * 24, 292 + Math.sin(t) * 18];
    on(DEEP, curve('', [[20, 198], [60, 218], [210, 226], [360, 216], [436, 186], [380, 244], [60, 244]]).points); // the far side
    on('#c9a05a', [[66, 232], [74, 190], [136, 190], [142, 232]]); on('#a87d3c', strip(7, [72, 206], [138, 206])); // a basket of coconuts
    for (const [x, y, c] of [[88, 184, '#6f9a3c'], [120, 184, '#8a5a34'], [104, 168, '#7fae48']]) on(c, oval('', x, y, 19, 17).points);
    for (const [x, y, c] of [[316, 218, '#6f9a3c'], [346, 214, '#7fae48']]) on(c, oval('', x, y, 18, 16).points);
    on('#f4ede0', curve('', [[154, 232], [160, 176], [206, 184], [252, 176], [258, 232]]).points); // a white mundu
    on('#8f6236', strip(12, [236, 168], [262, 172], [hand[0] + 2, hand[1] - 22]));
    head((c, p) => on(c, p), 204, 132, 1, frame);
    on('#e4572e', strip(13, [162, 184], [204, 196], [248, 182]));
    on('#d9a866', strip(9, [hand[0] - 10, hand[1] - 62], low)); // the paddle
    on('#c58f4c', curve('', [[low[0] - 12, low[1] - 22], [low[0] + 8, low[1] - 24], [low[0] + 18, low[1] + 14], [low[0] + 2, low[1] + 20]]).points);
    on(SHADE, strip(13, [222, 186], [246, 194], [hand[0] + 4, hand[1] + 14]));
    on(WOOD, curve('', [[14, 170], [30, 204], [90, 226], [210, 232], [340, 226], [424, 196], [452, 156], [440, 220], [392, 268], [320, 290], [110, 290], [46, 266], [20, 216]]).points);
    on('#a86a40', strip(8, [28, 212], [92, 236], [210, 242], [342, 236], [426, 206]));
    on(DEEP, strip(6, [62, 262], [210, 268], [376, 260]));
    on('#e0ae45', strip(10, [404, 214], [420, 246])); on('#e0ae45', strip(10, [50, 226], [40, 252]));
  },
};

export default {
  sky: { day: ['#86c8e4', '#fdeecb'], evening: ['#1b2850', '#d27a68'] },
  orb: { day: '#ffd877', evening: '#f4efd8' },
  ground: '#27768a',
  pace: 0.55,
  sheets: SHEETS,
  puppets: PUPPETS,
  ride: rowing,
  actions: [
    { label: 'Paddle', sound: 'splash', effect: { type: 'hop', by: 20 } },
    { label: 'Call birds', sound: 'call', effect: { type: 'cross', y: 250, speed: 260, shapes: [[0, 0], [-80, 36], [-84, -36], [-160, 66], [-166, -60]].flatMap(([x, y]) => put(flyer('#ffffff', '#e6eef0', '#e9a93a', '#5a4c40'), x, y, 1.1)) } },
    { label: 'Splash', sound: 'splash', effect: { type: 'surge', sheet: 'ripples', by: 46 } },
  ],
};
