// Spud, cut or painted like the rest of a flat picture, on the ride of the scene.
import { paintShape } from './media.js';
import { ring as oval, strip } from './kit.js';

const SKIN = '#c98f4e', SHADE = '#b07a45', DEEP = '#8f6236', DARK = '#2d2d35';

// Spud's body and face. The box of the head is about 100 by 130 around (x, y) at size 1.
export function head(cut, x, y, s, { blink, eyeX, eyeY }) {
  const at = (dx, dy) => [x + dx * s, y + dy * s];
  const disc = (dx, dy, rx, ry, turn = 0, count = 20) => oval(...at(dx, dy), rx * s, ry * s, turn, count);
  cut('#6fa84a', disc(20, -70, 20, 10, -0.6, 12));
  cut(DEEP, strip(7 * s, at(2, -46), at(5, -66)));
  cut(SKIN, disc(0, 0, 50, 57, -0.12, 28));
  cut(SHADE, disc(-26, -16, 6, 4, 0, 8));
  cut(SHADE, disc(-12, 40, 7, 4, 0, 8));
  for (const dx of [2, 33]) {
    if (blink) cut(DARK, strip(5 * s, at(dx - 11, -10), at(dx, -6), at(dx + 11, -10)));
    else {
      cut('#fffdf6', disc(dx, -11, 13, 15));
      cut('#33204a', disc(dx + eyeX * 5, -10 + eyeY * 5, 7, 8, 0, 12));
      cut('#ffffff', disc(dx + eyeX * 5 + 2.5, -13 + eyeY * 5, 2.5, 2.5, 0, 8));
    }
  }
  cut('#e98a7c', disc(-12, 11, 8, 5, 0, 10));
  cut('#e98a7c', disc(45, 9, 7, 5, 0, 10));
  cut('#5a2f2a', strip(4 * s, ...Array.from({ length: 7 }, (_, i) => at(8 + i * 3.5, 14 + Math.sin((i / 6) * Math.PI) * 7))));
}

// A spoked wheel. The middle stays open, and no torn or bleeding edge closes its thin gaps.
export function wheel(cut, x, y, r, spin) {
  const clean = { clean: true };
  for (const half of [0, Math.PI]) {
    cut('#2d2d35', strip(r * 0.19, ...Array.from({ length: 13 }, (_, i) => [x + Math.cos(half + (i / 12) * Math.PI) * r * 0.9, y + Math.sin(half + (i / 12) * Math.PI) * r * 0.9])), clean);
  }
  for (let i = 0; i < 4; i += 1) {
    const a = spin + (i * Math.PI) / 4;
    cut('#8d93a1', strip(3, [x - Math.cos(a) * r * 0.83, y - Math.sin(a) * r * 0.83], [x + Math.cos(a) * r * 0.83, y + Math.sin(a) * r * 0.83]), clean);
  }
  cut('#2d2d35', oval(x, y, r / 6, r / 6, 0, 10), clean);
}

export function paintRider(ctx, ride, { medium, on, ...frame }) {
  let piece = 0;
  const clean = on.filter((id) => id !== 'torn' && id !== 'bleed');
  // Each piece keeps its seed, so its edge does not boil from frame to frame.
  // The pieces are painted in each frame, so their shadows have no blur.
  const cut = (color, points, more) => paintShape(ctx, { color, points }, { medium, on: more?.clean ? clean : on, seed: (piece += 1), soft: false });
  ride.paint(cut, frame);
}
