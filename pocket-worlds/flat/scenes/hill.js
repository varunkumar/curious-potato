// A road through tea hills as flat sheets.
import { band, box, building, cloud, cut, HEIGHT, oval, PATH, person, strip, TILE } from '../kit.js';
import { head, wheel } from '../spud.js';
import { curve, flyer, grass, monkey, put, rock, tree } from '../nature.js';

// Rows of tea follow the land, each row a little lower.
const slope = (top, wave, turns, rows, gap, [light, dark]) => Array.from({ length: rows }, (_, i) => band(i % 2 ? dark : light, top + i * gap, 860, wave * (1 - i / (rows * 1.6)), turns));
function bushes(y, r, colors, seed) {
  return Array.from({ length: Math.round(TILE / (r * 1.7)) }, (_, i) => oval(colors[(i * seed) % colors.length], (i + 0.5) * r * 1.7, y + Math.sin(i * 0.5) * 4, r, r * 0.66));
}
const silverOak = (x, base, s) => [
  box('#8a7a68', x - 5 * s, base - 190 * s, 10 * s, 190 * s),
  ...[[0, 30], [-7, 62], [6, 94], [-3, 128]].map(([dx, up], i) => cut(i % 2 ? '#4f8257' : '#3d6d4a', [[x + (dx - 44 + i * 6) * s, base - (58 + up) * s], [x + (dx - 22) * s, base - (102 + up) * s], [x + dx * s, base - (128 + up) * s], [x + (dx + 22) * s, base - (100 + up) * s], [x + (dx + 44 - i * 6) * s, base - (62 + up) * s], [x + dx * s, base - (74 + up) * s]])),
];
const picker = (x, base, s, saree, scarf) => [
  ...person(x, base, s, saree, saree), oval(scarf, x, base - 104 * s, 14 * s, 11 * s),
  cut('#c08a4a', [[x - 34 * s, base - 88 * s], [x - 12 * s, base - 88 * s], [x - 14 * s, base - 44 * s], [x - 30 * s, base - 44 * s]]), oval('#7fb548', x - 23 * s, base - 89 * s, 13 * s, 7 * s),
];
function bus() {
  const shapes = [box('#2f6fa8', -165, -150, 330, 122, { tape: true }), box('#f4e6c2', -165, -98, 330, 20), box('#244f78', -158, -162, 316, 14), box('#c8412f', -165, -44, 330, 14)];
  for (let i = 0; i < 6; i += 1) shapes.push(box('#cfe6ea', -108 + i * 44, -140, 34, 36, { lit: true }), ...(i % 2 ? [oval('#8a5636', -91 + i * 44, -114, 9, 10), oval('#2a1c14', -91 + i * 44, -121, 9, 5)] : []));
  shapes.push(box('#cfe6ea', -162, -140, 38, 48), oval('#ffe9a0', -161, -58, 7, 9, { lit: true }));
  for (const [x, c, w] of [[-90, '#b8763c', 60], [-20, '#c8412f', 46], [40, '#4f9d69', 64]]) shapes.push(box(c, x, -186, w, 26));
  for (const x of [-100, 104]) shapes.push(oval('#26262c', x, -26, 27, 27), oval('#b9bcc4', x, -26, 11, 11));
  return shapes;
}
// A tea stall with a tin roof, a kettle and glasses.
function teaStall(x, base) {
  return [
    box('#5b4030', x - 92, base - 130, 184, 130), box('#7c5a3e', x - 92, base - 130, 9, 130), box('#7c5a3e', x + 84, base - 130, 9, 130),
    cut('#c9573c', [[x - 116, base - 122], [x - 98, base - 168], [x + 98, base - 168], [x + 116, base - 122]], { tape: true }),
    ...[-72, -36, 0, 36, 72].map((d) => cut('#a8432d', strip(7, [x + d, base - 166], [x + d * 1.16, base - 124]))),
    ...[-50, -28, -6].map((d, i) => cut(['#f3c13c', '#e88a3a', '#d8d04a'][i], [[x + d - 9, base - 120], [x + d + 9, base - 120], [x + d + 7, base - 94], [x + d - 7, base - 94]])),
    ...person(x + 24, base, 1.02, '#e8e2d0', '#4b4f5c'), oval('#ffdf8a', x + 64, base - 106, 8, 10, { lit: true }),
    box('#b9814a', x - 102, base - 56, 204, 56), box('#d8a266', x - 108, base - 62, 216, 12),
    oval('#b9bec6', x - 62, base - 76, 20, 16), cut('#b9bec6', strip(7, [x - 46, base - 76], [x - 32, base - 90])), oval('#6f747d', x - 62, base - 92, 8, 5),
    ...[0, 18, 56, 74].map((d) => box('#a5622c', x + d, base - 78, 10, 16)),
  ];
}
// A little wayside shrine of white stone, with a bell and lamps.
const shrine = (x, base) => [
  box('#b9ad9b', x - 66, base - 18, 132, 18), box('#f3ead6', x - 50, base - 92, 100, 76), cut('#4a3430', [[x - 20, base - 18], [x - 20, base - 64], [x, base - 80], [x + 20, base - 64], [x + 20, base - 18]]),
  oval('#ffcf5a', x, base - 32, 8, 11, { lit: true }), box('#d9825a', x - 60, base - 104, 120, 14),
  cut('#f3ead6', [[x - 44, base - 104], [x - 28, base - 134], [x + 28, base - 134], [x + 44, base - 104]]), box('#5b9fb0', x - 32, base - 142, 64, 10), curve('#e3b04a', [[x - 24, base - 142], [x - 20, base - 166], [x, base - 176], [x + 20, base - 166], [x + 24, base - 142]]), box('#c98a2a', x - 4, base - 194, 8, 22),
  ...[-40, -24, -8, 8, 24, 40].map((d, i) => oval(i % 2 ? '#f59a23' : '#f2c230', x + d, base - 86 + (40 - Math.abs(d)) * 0.16, 7, 7)),
];
const falls = (x, top, base) => [
  curve('#6f6a66', [[x - 92, base], [x - 84, top + 60], [x - 40, top - 8], [x + 44, top - 12], [x + 82, top + 50], [x + 98, base]]), curve('#8b857e', [[x - 74, base - 20], [x - 62, top + 70], [x - 36, top + 30], [x - 34, base - 10]]),
  cut('#dff1f4', [[x - 20, top - 8], [x + 20, top - 10], [x + 24, top + 60], [x + 38, base], [x - 34, base], [x - 20, top + 70]]), cut('#a9d5df', strip(7, [x - 4, top + 8], [x - 8, top + 80], [x - 14, base - 8])), cut('#a9d5df', strip(7, [x + 12, top + 34], [x + 16, base - 20])),
  ...[-34, -10, 16, 38].map((d) => oval('#f6fcfc', x + d, base - 2, 20, 11)),
];
const goat = (coat) => [
  ...[-22, -14, 14, 22].map((x) => cut('#4a3a30', strip(7, [x, -30], [x, 0]))),
  curve(coat, [[-34, -40], [-26, -54], [10, -54], [28, -56], [32, -36], [18, -24], [-22, -24]]), cut(coat, strip(8, [-30, -50], [-40, -60])),
  cut(coat, [[16, -50], [30, -74], [42, -70], [34, -38]]), curve(coat, [[28, -78], [42, -82], [58, -68], [52, -62], [36, -64]]), cut('#4a3a30', strip(6, [34, -78], [24, -94])), cut('#4a3a30', [[32, -74], [18, -70], [30, -66]]), oval('#1d1612', 42, -73, 3.5, 3.5),
];
const fern = (x, y, s, color) => [-3, -2, -1, 0, 1, 2, 3].map((i) => {
  const tip = [x + i * 30 * s, y - (84 - Math.abs(i) * 15) * s], mid = [x + i * 11 * s, y - (54 - Math.abs(i) * 4) * s];
  return cut(color, [[x - 3 * s, y], [mid[0] - 9 * s, mid[1]], tip, [mid[0] + 9 * s, mid[1] + 4 * s], [x + 3 * s, y]]);
});
const milestone = (x, y) => [curve('#f4efe2', [[x - 24, y], [x - 24, y - 50], [x - 14, y - 70], [x + 14, y - 70], [x + 24, y - 50], [x + 24, y]]), curve('#f0b62e', [[x - 24, y - 44], [x - 14, y - 70], [x + 14, y - 70], [x + 24, y - 44], [x, y - 42]]), box('#3b3b42', x - 11, y - 30, 22, 7)];

const TEA = ['#7fb24a', '#5c9440'], NEAR = ['#6fa843', '#4b8236'];
const SHEETS = [
  { id: 'clouds', depth: 0.02, shapes: [...cloud(190, 180, 1), ...cloud(700, 140, 0.8), ...cloud(1180, 210, 1)] },
  { id: 'peaks', depth: 0.04, shapes: [band('#a9c3df', 300, 760, 46, 2), band('#8eafd2', 366, 760, 38, 3), band('#dbe8ef', 430, 760, 10, 2)] },
  { id: 'ridges', depth: 0.08, shapes: [band('#6f97bd', 424, 760, 36, 2), band('#cfe0e8', 486, 760, 9, 3), band('#5b8b99', 482, 760, 26, 3), band('#c6dcd9', 530, 760, 7, 4)] },
  {
    id: 'bends', depth: 0.18,
    shapes: [
      ...slope(474, 26, 2, 11, 17, TEA),
      cut('#77757c', strip(18, [20, 660], [290, 620], [350, 600], [330, 582], [130, 566], [90, 550], [120, 534], [270, 516], [290, 502], [200, 488])), cut('#77757c', strip(18, [800, 660], [1080, 620], [1150, 600], [1120, 582], [920, 566], [880, 550], [910, 534], [1060, 516], [1080, 502], [1000, 488])),
      box('#c8412f', 190, 546, 44, 24), box('#f4e6c2', 194, 550, 36, 8), oval('#26262c', 200, 571, 5, 5), oval('#26262c', 224, 571, 5, 5),
      ...building(480, 590, 74, 50, '#f0dfc0', 2, '#b5533a'), ...building(566, 598, 60, 62, '#e7b08a', 3, '#8c4a38'), ...building(1290, 600, 120, 54, '#f3ead6', 4, '#4c7d6a'),
      ...[40, 400, 680, 1180, 1480].flatMap((x, i) => silverOak(x, 590 + (i % 2) * 8, 0.5)),
    ],
  },
  {
    id: 'tea', depth: 0.38,
    shapes: [
      ...falls(700, 430, 650), ...silverOak(1210, 650, 1.1), ...silverOak(120, 652, 1.15), ...silverOak(560, 648, 0.95),
      ...slope(622, 9, 2, 2, 20, NEAR), ...bushes(638, 26, ['#77ae48', '#68a040', '#85ba52'], 3),
      ...picker(300, 672, 0.78, '#d2447a', '#f4d35e'), ...picker(390, 676, 0.8, '#e88a3a', '#f4ede0'), ...picker(1010, 674, 0.78, '#3b7fb6', '#e4572e'), ...picker(1380, 676, 0.8, '#b45fb0', '#f4d35e'),
      ...bushes(672, 30, ['#5f9a3c', '#6ca644', '#528a36'], 2), ...bushes(704, 34, ['#4b8334', '#588f3a', '#437a30'], 5),
    ],
  },
  {
    id: 'verge', depth: 0.66,
    shapes: [
      band('#5d8a3c', 712, 860, 4, 3), ...teaStall(330, 738), ...person(192, 738, 1, '#3f7f8f', '#4a3d5c'), ...shrine(1010, 736),
      ...tree(690, 738, 1.25, 8, ['#2d5f45', '#3f7a52', '#5a9560']), ...rock(560, 738, 0.9), ...rock(1210, 738, 1.3), ...put(monkey(), 1204, 688, 0.85, -1),
      ...silverOak(1440, 738, 1.55), ...fern(1310, 742, 0.8, '#4d8a3c'), ...fern(850, 742, 0.7, '#4d8a3c'),
    ],
  },
  {
    id: 'path', depth: 1,
    shapes: [
      // The parapet: white stones with gaps, and a black band on each.
      ...Array.from({ length: 10 }, (_, i) => [box('#efe7d6', 20 + i * 160, 700, 116, 42), box('#b9ad98', 16 + i * 160, 694, 124, 11), box('#3b3b42', 62 + i * 160, 706, 30, 36)]).flat(),
      band('#8a7a62', 734, 790, 0, 1), band('#6d6c75', 746, HEIGHT, 0, 1), band('#7d7c86', 752, HEIGHT, 2, 2),
      ...Array.from({ length: 10 }, (_, i) => box('#f6efdc', 30 + i * 160, 806, 86, 10)), band('#9a865f', 864, HEIGHT, 4, 6),
    ],
  },
  { id: 'front', depth: 1.5, shapes: [band('#47722f', 884, HEIGHT + 30, 8, 5), ...fern(110, 904, 1.2, '#5d9440'), ...milestone(430, 900), ...fern(520, 906, 0.8, '#3f7030'), ...grass(840, 904, 1, '#6fa043'), ...fern(1120, 904, 1.3, '#5d9440'), ...rock(1390, 904, 1.1)] },
];
const PUPPETS = [
  { on: 'path', x: 1900, walk: -120, shapes: put(bus(), 0, 756, 1) },
  { on: 'path', x: 200, walk: 100, shapes: [...put(goat('#f1e7d6'), 0, 752, 1), ...put(goat('#8a5a3c'), 74, 756, 0.9)] },
  { on: 'ridges', x: 420, walk: 26, shapes: [[0, 0], [60, 24], [-50, 30]].flatMap(([x, y]) => put(flyer('#ffffff', '#eef3f5', '#e9a93a'), x, 320 + y, 0.6)) },
  { on: 'tea', x: 880, walk: 12, shapes: picker(0, 700, 0.82, '#4f9d69', '#f4d35e') },
];

const scooter = {
  w: 290, h: 310, anchor: 140, ground: 298, track: 226,
  holes: [[66, 266, 26], [226, 266, 26]],
  paint(cut, frame) {
    const BODY = '#2fa39a', LIGHT = '#f6ead0', DARK = '#2d2d35', SHADE = '#b07a45';
    const sway = Math.sin(frame.clock * 9);
    const on = (color, points) => cut(color, points.map(([x, y]) => [x, y + sway]));
    for (const x of [66, 226]) wheel(cut, x, 266, 32, frame.spin);
    on('#b8763c', box('', 8, 176, 42, 36).points); on('#7a4a2a', strip(6, [28, 176], [28, 212])); // the bag on the rack
    on('#8d93a1', strip(7, [6, 214], [60, 214]));
    on(DARK, strip(10, [226, 262], [204, 164], [196, 142]));
    on(BODY, strip(18, [88, 250], [184, 250], [202, 232])); // the floor
    on('#8f6236', strip(13, [112, 192], [158, 200], [156, 236]));
    on(BODY, curve('', [[20, 236], [26, 212], [60, 198], [118, 200], [136, 216], [132, 254], [104, 262], [98, 240], [66, 226], [34, 242]]).points);
    on(LIGHT, curve('', [[44, 218], [70, 208], [112, 210], [122, 224], [100, 228], [70, 218]]).points);
    on(DARK, curve('', [[40, 200], [60, 190], [120, 190], [134, 200], [118, 208], [54, 208]]).points);
    on('#c8412f', oval('', 20, 230, 8, 9).points);
    head((c, p) => on(c, p), 112, 134, 1, frame);
    on('#d8432f', curve('', [[60, 112], [64, 86], [86, 70], [116, 66], [144, 76], [160, 96], [162, 106], [112, 104]]).points); // the helmet
    on('#f6ead0', strip(8, [68, 92], [110, 84], [154, 92])); on('#5a3c26', strip(6, [64, 110], [68, 146], [84, 178]));
    on(SHADE, strip(14, [122, 192], [172, 198], [168, 240])); on('#3a2a1c', oval('', 176, 242, 16, 7).points);
    on(BODY, curve('', [[190, 156], [206, 152], [220, 186], [222, 226], [206, 250], [188, 250], [204, 222], [200, 186]]).points);
    on(BODY, [[192, 250], [204, 228], [232, 226], [254, 238], [262, 256], [240, 244], [216, 244]]);
    on(LIGHT, strip(7, [208, 168], [212, 218]));
    on(DARK, strip(8, [204, 144], [178, 138])); on(BODY, curve('', [[186, 142], [204, 126], [222, 136], [220, 156], [200, 160]]).points); on('#ffe9a0', oval('', 220, 144, 7, 11).points);
    on(DARK, strip(6, [192, 136], [180, 104])); on('#cfe6ea', oval('', 180, 100, 11, 9).points);
    on(SHADE, strip(12, [140, 172], [162, 164], [182, 140]));
  },
};

export default {
  sky: { day: ['#8cc3e8', '#f5ead2'], evening: ['#1d2654', '#b9709a'] },
  orb: { day: '#ffdc7a', evening: '#f4efd8' },
  ground: '#47722f',
  sheets: SHEETS,
  puppets: PUPPETS,
  ride: scooter,
  actions: [
    { label: 'Horn', sound: 'horn', effect: { type: 'ring', at: [232, 144] } },
    { label: 'Wheelie', sound: 'roar', effect: { type: 'hop', by: 64 } },
    { label: 'Call monkeys', sound: 'call', effect: { type: 'cross', y: 738, speed: 300, shapes: [[0, 0, 1], [-130, 4, 0.85], [-250, 0, 0.95], [-340, 6, 0.6]].flatMap(([x, y, s]) => put(monkey(true), x, y, s)) } },
  ],
};
