// A South Indian forest safari as flat sheets.
import { band, box, cloud, cut, HEIGHT, oval, PATH, random, strip } from '../kit.js';
import { head, wheel } from '../spud.js';
import { curve, put, elephant, deer, tiger, peacock, monkey, flyer, tree, grass, rock } from '../nature.js';

function bamboo(x, base, s, seed) {
  const next = random(seed), shapes = [];
  for (let i = -3; i <= 3; i += 1) {
    const tip = [x + i * 34 * s, base - (210 + next() * 70) * s];
    shapes.push(cut(i % 2 ? '#7f9a3c' : '#9ab04c', strip(7 * s + 1, [x + i * 7 * s, base], [x + i * 12 * s, base - 120 * s], tip)));
    for (let k = 0; k < 3; k += 1) {
      const y = tip[1] + k * 36 * s, lx = tip[0] - i * k * 5 * s;
      shapes.push(cut(k % 2 ? '#5d8a36' : '#74a043', [[lx, y], [lx - 34 * s, y + 12 * s], [lx - 6 * s, y + 9 * s], [lx + 30 * s, y + 18 * s], [lx + 6 * s, y - 2 * s]]));
    }
  }
  return shapes;
}
function tower(x, base) {
  const wood = '#7a5433';
  return [
    ...[[-46, -34], [46, 34]].map(([a, b]) => cut(wood, strip(9, [x + a, base], [x + b, base - 190]))),
    cut(wood, strip(6, [x - 42, base - 40], [x + 36, base - 130])), cut(wood, strip(6, [x + 42, base - 40], [x - 36, base - 130])),
    box('#4a3626', x - 36, base - 232, 72, 44), box('#a87545', x - 48, base - 196, 96, 26), box(wood, x - 44, base - 236, 8, 44), box(wood, x + 36, base - 236, 8, 44),
    cut('#c79a58', [[x - 66, base - 230], [x - 20, base - 276], [x + 20, base - 276], [x + 66, base - 230]], { tape: true }),
  ];
}
const bough = (x, y, reach) => [cut('#6b4a34', strip(13, [x, y + 26], [x + reach * 0.4, y + 2], [x + reach, y - 6])), oval('#57904a', x + reach, y - 8, 24, 12)];
const termites = (x, y, s) => [curve('#b0623a', [[x - 40 * s, y], [x - 26 * s, y - 50 * s], [x - 12 * s, y - 96 * s], [x + 2 * s, y - 70 * s], [x + 14 * s, y - 84 * s], [x + 26 * s, y - 36 * s], [x + 42 * s, y]])];
const log = (x, y) => [
  cut('#6a4a30', strip(38, [x - 100, y - 18], [x + 100, y - 22])), cut('#835f3f', strip(9, [x - 92, y - 28], [x + 84, y - 32])),
  oval('#d0a672', x + 100, y - 22, 13, 20), oval('#a87a4a', x + 100, y - 22, 7, 11), cut('#6a4a30', strip(13, [x - 30, y - 30], [x - 52, y - 66])), oval('#7fae4a', x - 48, y - 40, 26, 9),
];

const DEEP = ['#2f5b34', '#3f7540', '#57904a'], WARM = ['#4b6b2c', '#678a35', '#8aa845'];
const SHEETS = [
  { id: 'clouds', depth: 0.02, shapes: [...cloud(250, 190, 1, '#fff1d6'), ...cloud(760, 130, 0.8, '#fff1d6'), ...cloud(1260, 200, 1.1, '#fff1d6')] },
  { id: 'hills', depth: 0.05, shapes: [band('#b9cdbb', 350, 700, 34, 2), band('#cfdcc4', 430, 700, 12, 3), band('#8fb39a', 440, 700, 26, 3), band('#bdd1b4', 496, 700, 8, 4)] },
  {
    id: 'forest', depth: 0.14,
    shapes: [
      ...Array.from({ length: 13 }, (_, i) => tree(70 + i * 122, 590 + (i % 3) * 6, 0.62 + (i % 4) * 0.08, 31 + i, i % 2 ? ['#55805a', '#6a946a', '#82a878'] : ['#4a7552', '#5f8a62', '#789f70'], '#6d6350')).flat(),
      band('#8fa861', 572, 760, 6, 3),
    ],
  },
  {
    id: 'glade', depth: 0.32,
    shapes: [
      ...tower(1480, 622), ...bamboo(930, 622, 0.95, 3),
      band('#a9b45c', 606, 840, 8, 2),
      curve('#7c9050', [[30, 668], [120, 636], [330, 630], [480, 640], [540, 672], [420, 700], [160, 702]]),
      curve('#6fb3bd', [[52, 668], [130, 644], [330, 638], [470, 648], [516, 672], [410, 692], [170, 694]]),
      curve('#a5d6d6', [[120, 660], [230, 652], [330, 660], [220, 666]]), curve('#a5d6d6', [[300, 680], [380, 674], [450, 678], [380, 685]]),
      ...put(elephant(), 180, 668, 0.95), ...put(elephant({ tusk: false }), 440, 664, 0.52, -1),
      ...put(deer(), 650, 668, 0.85, -1), ...put(deer({ antlers: false }), 770, 676, 0.72), ...put(deer({ antlers: false }), 1480, 676, 0.72, -1),
      ...put(elephant(), 1190, 668, 0.82, -1),
      ...grass(590, 690, 0.7, '#8a9a3e'), ...grass(1120, 694, 0.7, '#8a9a3e'), ...termites(860, 680, 0.7),
    ],
  },
  {
    id: 'trees', depth: 0.62,
    shapes: [
      band('#8c9c42', 704, 840, 6, 3),
      ...tree(110, 724, 1.75, 5, DEEP), ...bough(110, 540, 150), ...put(monkey(), 214, 530, 0.95),
      ...put(peacock(true), 360, 726, 1.05), ...put(peacock(false), 560, 728, 0.9),
      ...rock(720, 726, 1.3), ...put(monkey(), 716, 676, 0.85),
      ...bamboo(905, 728, 1.25, 9), ...put(tiger(), 1240, 730, 1.15, -1), ...grass(1130, 738, 1, '#a9a445'), ...grass(1010, 740, 0.7, '#a9a445'),
      ...tree(1480, 728, 1.55, 6, WARM), ...bough(1480, 566, -160), ...put(monkey(), 1356, 556, 0.95, -1), ...put(monkey(), 1412, 562, 0.6, -1), ...termites(1030, 730, 1), ...grass(460, 740, 0.7, '#a9a445'), ...grass(260, 740, 0.9, '#7d9138'),
    ],
  },
  {
    id: 'path', depth: 1,
    shapes: [
      band('#7d8c3a', PATH - 30, HEIGHT, 4, 5), band('#c98f58', PATH - 14, HEIGHT, 3, 4), band('#b57c48', PATH + 16, 800, 3, 4), band('#d29c66', PATH + 32, HEIGHT, 3, 3), band('#b57c48', PATH + 72, 858, 3, 5), band('#8f9a42', 850, HEIGHT, 6, 7),
      ...Array.from({ length: 16 }, (_, i) => oval(i % 2 ? '#9c6a3e' : '#e2b583', 50 + i * 99, PATH + 46 + (i % 3) * 12, 8 + (i % 4) * 2, 5)),
    ],
  },
  {
    id: 'front', depth: 1.5,
    shapes: [
      band('#5f7a30', 886, HEIGHT + 30, 8, 4),
      ...grass(120, 905, 1.3, '#6f8c34'), ...log(420, 900), ...grass(330, 908, 0.9, '#88a040'), ...grass(760, 905, 1.2, '#58752c'), ...rock(960, 902, 1.2), ...grass(1030, 908, 1, '#88a040'), ...grass(1380, 905, 1.4, '#6f8c34'),
    ],
  },
];

const PUPPETS = [
  { on: 'glade', x: 640, walk: 45, shapes: put(deer({ antlers: false }), 0, 690, 0.75) },
  { on: 'glade', x: 540, walk: 45, shapes: put(deer(), 0, 696, 0.85) },
  { on: 'trees', x: 1560, walk: 24, shapes: put(peacock(false), 0, 742, 0.95) },
  { on: 'forest', x: 300, walk: 60, shapes: [...put(flyer('#4fae3c', '#3a8f34', '#d8402f'), 0, 300, 0.7), ...put(flyer('#4fae3c', '#3a8f34', '#d8402f'), 60, 330, 0.7)] },
];

const jeep = {
  w: 400, h: 310, anchor: 190, ground: 298, track: 312,
  holes: [[88, 256, 34], [312, 256, 34]],
  paint(cut, frame) {
    const BODY = '#55743c', DARK = '#3b5429', METAL = '#2d2d35';
    const sway = Math.sin(frame.clock * 5) * 1.5;
    const put = (color, points) => cut(color, points.map(([x, y]) => [x, y + sway]));
    put(METAL, oval('', 22, 194, 15, 34).points); // the spare wheel
    put('#7a5a3c', box('', 52, 142, 40, 46).points); put('#c9b07a', strip(20, [44, 136], [98, 136])); // the load
    put(METAL, strip(9, [112, 186], [112, 76], [122, 68], [136, 68]));
    put('#8a5a36', box('', 128, 128, 20, 62).points); // the seat
    put('#a58a55', [[152, 196], [158, 150], [226, 150], [232, 196]]); // the ranger shirt
    head((c, p, m) => put(c, p, m), 192, 104, 0.95, frame);
    put('#a98548', oval('', 190, 60, 66, 11).points);
    put('#bd9a5a', [[152, 58], [158, 26], [176, 18], [192, 24], [210, 18], [224, 28], [230, 58]]);
    put('#5a3c26', [[152, 58], [154, 46], [228, 46], [230, 58]]);
    put(METAL, strip(8, [254, 184], [272, 104]));
    put('#cfe6e8', [[262, 176], [266, 176], [279, 112], [274, 112]]);
    put(METAL, strip(8, [250, 182], [236, 146])); // the steering wheel
    put('#b07a45', strip(12, [206, 164], [228, 168], [240, 156]));
    put(BODY, [[30, 180], [150, 180], [162, 200], [232, 200], [246, 178], [352, 182], [372, 194], [374, 244], [30, 244]]);
    put('#6c8d4c', [[246, 178], [352, 182], [372, 194], [250, 194]]);
    put(DARK, [[30, 226], [374, 226], [374, 244], [30, 244]]);
    put('#e9dfc2', [[34, 206], [150, 206], [156, 216], [34, 216]]);
    for (const x of [88, 312]) cut(DARK, [[x - 56, 246], [x - 46, 212], [x - 24, 200], [x + 24, 200], [x + 46, 212], [x + 56, 246], [x + 42, 246], [x + 34, 222], [x - 34, 222], [x - 42, 246]]);
    put('#ffe9a0', oval('', 370, 206, 9, 12).points);
    put(METAL, strip(11, [366, 242], [392, 242]));
    for (const x of [88, 312]) wheel(cut, x, 256, 42, frame.spin);
  },
};

const PARROT = ['#4fae3c', '#3a8f34', '#d8402f'];
export default {
  sky: { day: ['#8fc7d8', '#ffe2a6'], evening: ['#221f4a', '#d0705a'] },
  orb: { day: '#ffcb5c', evening: '#f6edd0' },
  ground: '#5f7a30',
  sheets: SHEETS,
  puppets: PUPPETS,
  ride: jeep,
  actions: [
    { label: 'Animal call', sound: 'call', effect: { type: 'cross', y: 250, speed: 330, shapes: [[0, 0], [70, -34], [84, 40], [150, 0], [-60, 46], [-80, -30]].flatMap(([x, y]) => put(flyer(...PARROT), x, y, 0.9)) } },
    { label: 'Tiger roar', sound: 'roar', effect: { type: 'hop', by: 46 } },
    { label: 'Elephant', sound: 'trumpet', effect: { type: 'cross', y: 716, speed: 240, shapes: put(elephant({ tusk: false }), 0, 0, 0.62) } },
  ],
};
