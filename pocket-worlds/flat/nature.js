// Animals, trees and soft shapes that flat scenes share.
import { cut, oval, random, ring, strip } from './kit.js';

// A closed shape with soft corners through the points.
export function curve(color, points, more) {
  const n = points.length, out = [];
  for (let i = 0; i < n; i += 1) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => points[(i + k + n) % n]);
    for (let step = 0; step < 4; step += 1) {
      const t = step / 4;
      out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
    }
  }
  return cut(color, out, more);
}
// Shapes drawn around (0, 0), moved to a place. `way` -1 makes them look left.
export const put = (shapes, x, y, s = 1, way = 1) => shapes.map((shape) => ({ ...shape, points: shape.points.map(([px, py]) => [x + px * s * way, y + py * s]) }));

// The animals look right and stand on y = 0.
export function elephant({ tusk = true } = {}) {
  const skin = '#7d7a80', far = '#5f5c64', fold = '#6b6870';
  const leg = (color, x) => cut(color, [[x - 20, -100], [x + 20, -100], [x + 15, -40], [x + 19, 0], [x - 18, 0], [x - 15, -40]]);
  return [
    cut(far, strip(7, [-114, -148], [-134, -108], [-130, -72])), oval('#3d3a40', -130, -64, 6, 12),
    leg(far, -62), leg(far, 40),
    leg(skin, -92), leg(skin, 68),
    curve(skin, [[-120, -130], [-106, -172], [-52, -200], [10, -204], [64, -186], [92, -140], [84, -92], [40, -70], [-30, -66], [-92, -78], [-118, -100]]),
    ...[-92, 68].flatMap((x) => [-9, 1, 11].map((dx) => oval('#d9d0c4', x + dx, -4, 4, 4))),
    curve(skin, [[146, -178], [162, -132], [162, -86], [160, -50], [170, -28], [186, -30], [186, -14], [164, -8], [146, -28], [140, -70], [136, -104], [118, -122]]),
    curve(skin, [[70, -184], [86, -212], [114, -218], [138, -202], [152, -170], [148, -138], [128, -114], [100, -110], [78, -130]]),
    ...(tusk ? [cut('#fff6e0', [[130, -118], [140, -128], [160, -106], [184, -106], [160, -92]])] : []),
    curve(fold, [[74, -188], [102, -182], [112, -152], [100, -124], [84, -104], [72, -130], [64, -162]]),
    oval('#241f22', 128, -166, 4, 5),
  ];
}
export function deer({ antlers = true } = {}) {
  const coat = '#b8703a', far = '#8f5229';
  const leg = (color, x, bend) => cut(color, strip(8, [x, -66], [x + bend, -34], [x + 1, 0]));
  return [
    leg(far, -36, -8), leg(far, 26, 2), leg(coat, -48, -9), leg(coat, 38, 1),
    cut('#f8efdf', [[-54, -90], [-70, -74], [-64, -58], [-52, -70]]),
    curve(coat, [[-60, -76], [-50, -96], [-10, -93], [30, -98], [48, -84], [42, -62], [10, -54], [-30, -56], [-54, -60]]),
    curve('#f1dcc0', [[-28, -60], [10, -60], [34, -66], [10, -52], [-16, -52]]),
    cut(coat, [[20, -94], [44, -128], [62, -124], [56, -100], [46, -70]]),
    ...[[-44, -84], [-30, -74], [-22, -87], [-8, -76], [2, -87], [14, -76], [24, -88]].map(([x, y]) => oval('#fbf0dc', x, y, 4, 3.5)),
    ...(antlers ? [strip(6, [50, -134], [34, -160], [46, -194]), strip(6, [36, -158], [20, -174]), strip(6, [56, -134], [60, -164], [78, -190]), strip(6, [60, -160], [74, -168])].map((p) => cut('#6b4a30', p)) : []),
    cut(far, [[48, -134], [30, -148], [36, -130]]),
    curve(coat, [[44, -132], [56, -140], [72, -132], [90, -120], [86, -112], [62, -112], [48, -118]]),
    oval('#2a1a12', 64, -127, 4, 4), oval('#2a1a12', 88, -117, 5, 4),
  ];
}
export function tiger() {
  const coat = '#e8892b', far = '#b9651c', dark = '#2b1c16', pale = '#fff1dc';
  return [
    cut(coat, strip(11, [-78, -76], [-108, -58], [-134, -62], [-146, -92])), cut(dark, strip(12, [-141, -78], [-147, -96])), cut(dark, strip(12, [-118, -60], [-126, -60])),
    cut(far, [[-62, -60], [-32, -56], [-34, -24], [-24, 0], [-46, 0], [-52, -24]]), cut(far, [[18, -56], [44, -56], [34, -12], [40, 0], [16, 0], [18, -20]]),
    curve(coat, [[-86, -68], [-70, -90], [-22, -84], [30, -94], [64, -88], [74, -62], [58, -40], [0, -36], [-48, -40], [-80, -46]]),
    curve(pale, [[-36, -44], [0, -42], [50, -46], [30, -34], [-16, -33]]),
    cut(coat, [[-88, -66], [-46, -62], [-54, -32], [-62, -14], [-50, 0], [-76, 0], [-78, -24], [-86, -42]]),
    cut(coat, [[36, -62], [70, -62], [64, -14], [76, 0], [48, 0], [46, -20]]),
    ...[-68, -50, -30, -10, 10, 30, 50].map((x, i) => cut(dark, [[x - 5, -86 - (i > 3 ? 4 : 0)], [x + 5, -87 - (i > 3 ? 4 : 0)], [x + 3, -52 - (i % 2) * 8]])),
    ...[-72, 56].flatMap((x) => [cut(dark, strip(6, [x - 10, -34], [x + 8, -30])), cut(dark, strip(6, [x - 8, -20], [x + 6, -17]))]),
    oval(dark, 76, -116, 10, 10), oval(dark, 100, -116, 9, 9), oval(pale, 77, -114, 5, 5),
    curve(coat, [[64, -104], [82, -116], [102, -112], [116, -96], [120, -78], [104, -64], [82, -64], [66, -80]]),
    oval(pale, 84, -72, 11, 9), oval(pale, 108, -75, 13, 10), oval(pale, 101, -99, 7, 5), cut(dark, [[112, -88], [124, -86], [118, -78]]),
    oval(dark, 102, -93, 4, 4),
    cut(dark, strip(6, [72, -98], [82, -92])), cut(dark, strip(6, [72, -84], [82, -82])), cut(dark, strip(6, [88, -112], [90, -103])),
  ];
}
// The tail is a fan, or a long train on the ground.
export function peacock(fan) {
  const shapes = [];
  const eye = (x, y) => shapes.push(oval('#d9a52f', x, y, 8, 8), oval('#1d4fa0', x, y, 5, 5));
  if (fan) {
    const edge = Array.from({ length: 15 }, (_, i) => Math.PI * (1.02 + (i * 0.96) / 14));
    shapes.push(cut('#1f7a55', [[0, -14], ...edge.flatMap((a) => [[Math.cos(a - 0.05) * 96, -24 + Math.sin(a - 0.05) * 96], [Math.cos(a + 0.1) * 84, -24 + Math.sin(a + 0.1) * 84]])]));
    shapes.push(cut('#3aa06a', [[0, -14], ...edge.map((a) => [Math.cos(a) * 58, -24 + Math.sin(a) * 58])]));
    for (let i = 0; i < 11; i += 1) eye(Math.cos(Math.PI * (1.06 + i * 0.088)) * 76, -24 + Math.sin(Math.PI * (1.06 + i * 0.088)) * 76);
    for (let i = 0; i < 6; i += 1) eye(Math.cos(Math.PI * (1.12 + i * 0.152)) * 46, -24 + Math.sin(Math.PI * (1.12 + i * 0.152)) * 46);
  } else {
    shapes.push(curve('#1f7a55', [[4, -48], [-50, -42], [-120, -16], [-146, 0], [-90, -2], [-10, -20]]));
    for (const [x, y] of [[-44, -30], [-70, -22], [-94, -14], [-118, -7]]) eye(x, y);
  }
  for (const x of [-4, 8]) shapes.push(cut('#6d5a44', strip(6, [x, -16], [x + 2, 0])));
  shapes.push(
    curve('#1f55b5', [[-20, -34], [0, -46], [14, -66], [14, -88], [26, -90], [28, -66], [26, -38], [12, -16], [-10, -16]]),
    oval('#1f55b5', 22, -92, 10, 9), cut('#e9dfc8', [[30, -95], [44, -89], [30, -87]]), oval('#ffffff', 25, -93, 4, 3.5),
  );
  for (const dx of [-8, 0, 8]) shapes.push(oval('#2f78d0', 19 + dx, -113 + Math.abs(dx) * 0.3, 4, 4));
  return shapes;
}
// A bonnet macaque, sitting or on the run.
export function monkey(run) {
  const coat = '#8c7355', far = '#6a553d', skin = '#dfae8a';
  const face = (x, y) => [
    oval(far, x - 10, y, 5, 6), oval(coat, x, y, 15, 14), oval(far, x - 1, y - 11, 11, 6), oval(skin, x + 7, y + 2, 9, 10), oval(skin, x + 14, y + 6, 6, 5), oval('#221814', x + 9, y - 1, 3, 3.5),
  ];
  if (run) {
    return [
      cut(coat, strip(7, [-34, -42], [-56, -62], [-52, -92], [-70, -104])),
      cut(far, strip(9, [-26, -32], [-44, -16], [-56, 0])), cut(far, strip(8, [22, -34], [20, -16], [8, -2])),
      curve(coat, [[-40, -38], [-26, -52], [4, -48], [30, -54], [38, -40], [26, -28], [-10, -28], [-32, -24]]),
      cut(coat, strip(10, [-30, -34], [-16, -18], [-26, 0], [-16, 0])), cut(coat, strip(9, [28, -38], [42, -20], [54, -2])),
      ...face(42, -58),
    ];
  }
  return [
    cut(coat, strip(7, [-18, -5], [-44, -8], [-54, -28], [-46, -50])),
    curve(coat, [[-22, 0], [-27, -24], [-14, -52], [6, -60], [18, -44], [14, -16], [18, 0]]), oval('#cdb694', 10, -34, 8, 16),
    oval(far, 2, -11, 17, 11), cut(far, strip(8, [4, -3], [26, -3])), cut(coat, strip(9, [4, -48], [22, -28], [22, -6])),
    ...face(10, -70),
  ];
}
// A parakeet or an egret in the air.
export function flyer(body, wing, beak, legs) {
  return [
    cut(legs ?? body, strip(6, [-14, 0], [-42, 2])),
    cut(wing, [[2, -4], [-22, -36], [-8, -40], [16, -8]]),
    curve(body, [[-24, 0], [-4, -9], [20, -9], [32, -4], [18, 6], [-6, 7]]), cut(beak, [[29, -8], [44, -3], [29, 1]]),
    cut(wing, [[12, -5], [-8, 30], [-22, 32], [-8, 0]]),
  ];
}
export function tree(x, base, s, seed, [dark, mid, light], trunk = '#6b4a34') {
  const next = random(seed);
  const shapes = [cut(trunk, [[x - 17 * s, base], [x - 8 * s, base - 60 * s], [x - 9 * s, base - 170 * s], [x + 9 * s, base - 170 * s], [x + 9 * s, base - 60 * s], [x + 19 * s, base]]),
    cut(trunk, strip(9 * s, [x, base - 110 * s], [x - 44 * s, base - 168 * s])), cut(trunk, strip(8 * s, [x, base - 124 * s], [x + 46 * s, base - 176 * s]))];
  for (const [color, lift, wide] of [[dark, 180, 1], [mid, 206, 0.86], [light, 234, 0.6]]) {
    for (let i = -1; i <= 1; i += 1) {
      const cx = x + i * 52 * s * wide, cy = base - (lift - Math.abs(i) * 18) * s, r = (44 + next() * 12) * s * (0.5 + wide / 2);
      shapes.push(cut(color, ring(0, 0, r * 1.25, r * 0.82, 0, 16).map(([px, py]) => { const k = 0.9 + next() * 0.2; return [cx + px * k, cy + py * k]; })));
    }
  }
  return shapes;
}
export function grass(x, y, s, color, blades = 4) {
  return Array.from({ length: blades * 2 + 1 }, (_, k) => k - blades).map((i) => cut(color, [[x + i * 8 * s - 5 * s, y], [x + i * 15 * s, y - (62 - Math.abs(i) * 9) * s], [x + i * 8 * s + 5 * s, y]]));
}
export const rock = (x, y, s, color = '#8d8578') => [
  curve(color, [[x - 42 * s, y], [x - 36 * s, y - 26 * s], [x - 8 * s, y - 42 * s], [x + 28 * s, y - 30 * s], [x + 44 * s, y]]),
  curve('#aaa294', [[x - 24 * s, y - 24 * s], [x - 6 * s, y - 36 * s], [x + 16 * s, y - 28 * s], [x - 4 * s, y - 22 * s]]),
];
