// Spud on a cycle, cut or painted like the rest of a flat picture. The box is RIDER units.
import { paintShape } from './media.js';

// `hole` is the open part of a wheel, where the scene shows through.
export const RIDER = { w: 260, h: 300, wheels: [[62, 250], [198, 250]], hole: 36, ground: 290 };
const TAU = Math.PI * 2;
const SKIN = '#c98f4e', SHADE = '#b07a45', DEEP = '#8f6236', DARK = '#2d2d35', FRAME = '#d9542f';

const oval = (x, y, rx, ry, turn = 0, count = 20) => Array.from({ length: count }, (_, i) => {
  const a = (i / count) * TAU;
  const px = Math.cos(a) * rx, py = Math.sin(a) * ry;
  return [x + px * Math.cos(turn) - py * Math.sin(turn), y + px * Math.sin(turn) + py * Math.cos(turn)];
});

// A strip along a line of points, cut to one width.
const strip = (width, ...points) => {
  const side = (list, sign) => list.map(([x, y], i) => {
    const [ax, ay] = list[Math.max(0, i - 1)], [bx, by] = list[Math.min(list.length - 1, i + 1)];
    const long = Math.hypot(bx - ax, by - ay) || 1;
    return [x - ((by - ay) / long) * (width / 2) * sign, y + ((bx - ax) / long) * (width / 2) * sign];
  });
  return [...side(points, 1), ...side(points, -1).reverse()];
};

export function paintRider(ctx, { medium, on, spin, blink, eyeX, eyeY }) {
  let piece = 0;
  // Each piece keeps its seed, so its edge does not boil from frame to frame.
  const cut = (color, points, layers = on) => paintShape(ctx, { color, points }, { medium, on: layers, seed: (piece += 1) });
  // A torn or bleeding edge would close the thin gaps of a wheel.
  const clean = on.filter((id) => id !== 'torn' && id !== 'bleed');
  const [back, front] = RIDER.wheels, crank = [126, 250], seat = [104, 184], bar = [180, 168];
  const leg = (turn, color) => {
    const foot = [crank[0] + Math.cos(turn) * 20, crank[1] + Math.sin(turn) * 20];
    const knee = [(seat[0] + foot[0]) / 2 + 30, (seat[1] + foot[1]) / 2 - 10];
    cut(color, strip(12, [seat[0] + 6, seat[1] - 12], knee, foot));
    cut('#3a2a1c', oval(foot[0] + 4, foot[1], 13, 6));
  };

  leg(spin + Math.PI, DEEP); // the far leg, behind the frame
  for (const [x, y] of [back, front]) {
    for (const half of [0, Math.PI]) { // two halves, so that the middle stays open
      cut(DARK, strip(8, ...Array.from({ length: 13 }, (_, i) => [x + Math.cos(half + (i / 12) * Math.PI) * 38, y + Math.sin(half + (i / 12) * Math.PI) * 38])), clean);
    }
    for (let i = 0; i < 4; i += 1) {
      const a = spin + (i * Math.PI) / 4;
      cut('#8d93a1', strip(3, [x - Math.cos(a) * 35, y - Math.sin(a) * 35], [x + Math.cos(a) * 35, y + Math.sin(a) * 35]), clean);
    }
    cut(DARK, oval(x, y, 7, 7, 0, 10), clean);
  }
  for (const line of [[back, crank], [crank, seat], [seat, back], [crank, bar], [bar, seat], [bar, front]]) cut(FRAME, strip(9, ...line));
  cut(DARK, oval(seat[0] - 2, seat[1] - 4, 20, 6));
  cut(DARK, strip(7, bar, [bar[0] - 2, bar[1] - 22], [bar[0] + 18, bar[1] - 24]));

  cut('#6fa84a', oval(132, 62, 20, 10, -0.6, 12));
  cut(DEEP, strip(7, [114, 86], [117, 66]));
  cut(SKIN, oval(112, 132, 50, 57, -0.12, 28));
  cut(SHADE, oval(86, 116, 6, 4, 0, 8));
  cut(SHADE, oval(100, 172, 7, 4, 0, 8));
  for (const x of [114, 145]) {
    if (blink) cut(DARK, strip(5, [x - 11, 122], [x, 126], [x + 11, 122]));
    else {
      cut('#fffdf6', oval(x, 121, 13, 15));
      cut('#33204a', oval(x + eyeX * 5, 122 + eyeY * 5, 7, 8, 0, 12));
      cut('#ffffff', oval(x + eyeX * 5 + 2.5, 119 + eyeY * 5, 2.5, 2.5, 0, 8));
    }
  }
  cut('#e98a7c', oval(100, 143, 8, 5, 0, 10));
  cut('#e98a7c', oval(157, 141, 7, 5, 0, 10));
  cut('#5a2f2a', strip(4, ...Array.from({ length: 7 }, (_, i) => [120 + i * 3.5, 146 + Math.sin((i / 6) * Math.PI) * 7])));
  cut(SHADE, strip(11, [140, 166], [160, 164], [bar[0] + 2, bar[1] - 20])); // the arm to the handle
  leg(spin, SHADE);
}
