// Cut shapes for flat scenes. The units are those of a picture 900 high.
import { random } from './media.js';

export { random };
export const TILE = 1600; // the picture repeats each tile, if a scene gives no other
export const HEIGHT = 900;
export const PATH = 760; // the line that the ride stands on
const TAU = Math.PI * 2;

export const cut = (color, points, more) => ({ color, points, ...more });
export const box = (color, x, y, w, h, more) => cut(color, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], more);
export const ring = (x, y, rx, ry, turn = 0, count = 20) => Array.from({ length: count }, (_, i) => {
  const px = Math.cos((i / count) * TAU) * rx, py = Math.sin((i / count) * TAU) * ry;
  return [x + px * Math.cos(turn) - py * Math.sin(turn), y + px * Math.sin(turn) + py * Math.cos(turn)];
});
export const oval = (color, x, y, rx, ry, more) => cut(color, ring(x, y, rx, ry, 0, 14), more);
// A strip along a line of points, cut to one width.
export const strip = (width, ...points) => {
  const side = (sign) => points.map(([x, y], i) => {
    const [ax, ay] = points[Math.max(0, i - 1)], [bx, by] = points[Math.min(points.length - 1, i + 1)];
    const long = Math.hypot(bx - ax, by - ay) || 1;
    return [x - ((by - ay) / long) * (width / 2) * sign, y + ((bx - ax) / long) * (width / 2) * sign];
  });
  return [...side(1), ...side(-1).reverse()];
};
// A strip of land or water. Whole `turns` make the wave on its top repeat with the tile.
export function band(color, top, bottom, wave, turns, more, tile = TILE) {
  const points = Array.from({ length: 41 }, (_, i) => {
    const x = -40 + (i * (tile + 80)) / 40;
    return [x, top + Math.sin((x / tile) * TAU * turns) * wave];
  });
  points.push([tile + 40, bottom], [-40, bottom]);
  return cut(color, points, more);
}
export function cloud(x, y, s, color = '#fdf8ef') {
  return [oval(color, x - 40 * s, y + 8 * s, 40 * s, 22 * s), oval(color, x + 40 * s, y + 10 * s, 46 * s, 20 * s), oval(color, x, y, 48 * s, 32 * s)];
}
export function building(x, base, w, h, color, seed, roof = '#9a5b43') {
  const next = random(seed);
  const shapes = [box(color, x, base - h, w, h), box(roof, x - 5, base - h - 10, w + 10, 12)];
  for (let row = 0; row < Math.floor((h - 20) / 30); row += 1) {
    for (let col = 0; col < Math.floor((w - 12) / 26); col += 1) {
      shapes.push(box('#5d6f86', x + 12 + col * 26, base - h + 14 + row * 30, 12, 16, { lit: next() > 0.5 }));
    }
  }
  return shapes;
}
export function palm(x, base, s, seed) {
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
export function person(x, base, s, shirt, legs, skin = '#a8673f') {
  return [
    cut(legs, [[x - 13 * s, base], [x - 9 * s, base - 44 * s], [x + 9 * s, base - 44 * s], [x + 13 * s, base], [x + 5 * s, base], [x, base - 30 * s], [x - 5 * s, base]]),
    cut(shirt, [[x - 14 * s, base - 42 * s], [x - 11 * s, base - 82 * s], [x + 11 * s, base - 82 * s], [x + 14 * s, base - 42 * s]]),
    oval(skin, x, base - 96 * s, 12 * s, 13 * s),
    oval('#2a1c14', x, base - 104 * s, 13 * s, 8 * s),
  ];
}
