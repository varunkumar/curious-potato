// The patterns of Yarn Planet. A pattern is plain data, so tests can use it.
// A round has `n` stitches, radius `r` and height `y` in its part. A part with `attach` grows from
// round `round` of part `to`: `yaw` is the angle around that round, `tilt` the angle of the new axis from
// the axis of the parent (0 is up, PI/2 is outward, PI is down), and `out` (0 to 1, default 1) is how far
// from the axis of the parent the new part starts (1 is the rim, 0 is the axis).

const TAU = Math.PI * 2;

// Rounds from a list of stitch counts. A stitch is about `size` wide, so the radius follows the count.
function rounds(counts, size = 1) {
  return counts.map((n, i) => ({ n, r: (n * size) / TAU, y: i * 0.85 * size }));
}
const part = (id, color, counts, size = 1, attach) => ({ id, color, rounds: rounds(counts, size), ...(attach && { attach }) });
const on = (to, round, yaw, tilt, out = 1) => ({ to, round, yaw, tilt, out });

// Stitch counts of a round ball: `max` stitches at the widest round, over `count` rounds, with a smooth curve.
function ball(max, count) {
  const counts = Array.from({ length: count }, (_, i) => Math.max(6, 2 * Math.round((max * Math.sin((Math.PI * (i + 0.5)) / count)) / 2)));
  for (let i = 1; i < count; i++) counts[i] = Math.min(counts[i], counts[i - 1] * 2); // a round has at most double the stitches of the one before
  for (let i = count - 2; i >= 0; i--) counts[i] = Math.min(counts[i], counts[i + 1] * 2);
  return counts;
}
const BALL = ball(30, 11);
const SMALL = [4, 6, 4];

export const PATTERNS = [
  {
    id: 'strawberry',
    name: 'Strawberry',
    icon: '<path d="M12 21c-5-2-7-7-6-10 1-2 4-3 6-3s5 1 6 3c1 3-1 8-6 10zM9 8c1-2 2-3 3-3s2 1 3 3M10 12v.01M14 12v.01M12 16v.01"/>',
    parts: [
      part('body', '#e23d4c', [6, 10, 14, 18, 22, 26, 30, 30, 28, 24, 18, 12]),
      part('leaf', '#3f9d4a', [6, 9, 12, 9, 6], 1, on('body', 11, 0, 0, 0)),
      ...[0, 1, 2, 3, 4].map((i) => part(`seed${i}`, '#ffe9a8', SMALL, 0.5, on('body', 5 + (i % 3), i * 1.3, Math.PI / 2))),
    ],
  },
  {
    id: 'mushroom',
    name: 'Mushroom',
    icon: '<path d="M4 12a8 7 0 0 1 16 0zM9 12v7h6v-7M9 8v.01M14 7v.01"/>',
    parts: [
      part('stem', '#f3e6cf', [6, 8, 10, 10, 10, 10, 10, 10, 10, 10]),
      part('cap', '#d9433f', [8, 14, 20, 26, 32, 36, 36], 1, on('stem', 9, 0, Math.PI, 0)),
      ...[0, 1, 2].map((i) => part(`dot${i}`, '#fff6e6', SMALL, 0.6, on('cap', 3 + i, i * 2.1, Math.PI / 2))),
    ],
  },
  {
    id: 'carrot',
    name: 'Carrot',
    icon: '<path d="M8 8c4-1 8 1 8 1s-3 8-8 12c-2-4-2-9 0-13zM12 8c0-3 1-4 2-5M12 8c-1-2-3-3-5-3"/>',
    parts: [
      part('root', '#f08a24', [6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 24, 24]),
      ...[0, 1, 2].map((i) => part(`top${i}`, '#4aa84e', [6, 8, 10, 8, 6], 0.9, on('root', 11, i * 2.1, 0.35, 0.4))),
    ],
  },
  {
    id: 'cupcake',
    name: 'Cupcake',
    icon: '<path d="M6 12h12l-1.500 8h-9zM6 12c-1-4 2-6 4-6 1-2 5-2 6 0 2 0 3 3 2 6M12 4v-.01"/>',
    parts: [
      part('cup', '#e8a0bd', [6, 12, 18, 24, 28, 32, 34]),
      part('frosting', '#fff1d6', [8, 14, 20, 26, 30, 28, 22, 16, 10, 6], 1, on('cup', 6, 0, 0, 0)),
      part('cherry', '#d6203a', [6, 8, 6], 0.8, on('frosting', 9, 0, 0, 0)),
    ],
  },
  {
    id: 'pumpkin',
    name: 'Pumpkin',
    icon: '<path d="M12 7c-6-2-9 2-9 6s3 7 9 7 9-3 9-7-3-8-9-6zM12 7V4M12 7c-2 3-2 9 0 13"/>',
    parts: [
      part('body', '#f28b2c', ball(42, 12)),
      part('stem', '#5a9a3c', [6, 8, 8, 8], 1, on('body', 11, 0, 0, 0)),
    ],
  },
  {
    id: 'bunny',
    name: 'Bunny',
    icon: '<path d="M8 10c-2-5-1-8 1-8s2 4 1 7M16 10c2-5 1-8-1-8s-2 4-1 7M6 15a6 5 0 0 1 12 0c0 4-3 6-6 6s-6-2-6-6z"/>',
    parts: [
      part('body', '#f4efe6', [6, 12, 18, 24, 26, 26, 24, 20, 16]),
      part('head', '#f4efe6', [6, 12, 18, 24, 24, 18, 12, 6], 1, on('body', 8, 0, 0, 0)),
      part('earL', '#f4c9d2', [6, 8, 10, 10, 10, 8, 6], 0.8, on('head', 6, 1.2, 0.25, 0.6)),
      part('earR', '#f4c9d2', [6, 8, 10, 10, 10, 8, 6], 0.8, on('head', 6, -1.2, 0.25, 0.6)),
      part('tail', '#ffffff', [6, 10, 6], 0.9, on('body', 2, Math.PI, Math.PI / 2)),
    ],
  },
  {
    id: 'doll',
    name: 'Doll',
    icon: '<circle cx="12" cy="6" r="3.500"/><path d="M12 9.500 7 20h10zM7 12l-3 4M17 12l3 4"/>',
    parts: [
      part('dress', '#e0607e', [6, 12, 18, 22, 24, 22, 20, 18, 16]),
      part('head', '#f2c9a0', [6, 12, 18, 24, 24, 18, 12, 6], 1, on('dress', 8, 0, 0, 0)),
      part('hair', '#6b3b1f', [6, 12, 18, 24, 26], 1.05, on('head', 7, 0, Math.PI, 0)),
      part('armL', '#f2c9a0', [6, 8, 8, 8, 8, 6], 0.8, on('dress', 7, Math.PI / 2, 2.4)),
      part('armR', '#f2c9a0', [6, 8, 8, 8, 8, 6], 0.8, on('dress', 7, -Math.PI / 2, 2.4)),
    ],
  },
  {
    id: 'keychain',
    name: 'Keychain ball',
    icon: '<circle cx="12" cy="14" r="6"/><path d="M12 8V4M9.500 4h5"/>',
    parts: [
      part('ball', '#4aa3df', BALL),
      part('loop', '#f2c14e', [6, 6, 6, 6, 6, 6, 6, 6, 6, 6], 0.5, on('ball', BALL.length - 1, 0, 0.3, 0)),
    ],
  },
  {
    id: 'heart',
    name: 'Heart',
    icon: '<path d="M12 20C4 14 3 9 5.500 6.500 8 4 11 5 12 8c1-3 4-4 6.500-1.500S20 14 12 20z"/>',
    parts: [
      part('tip', '#e8365d', [6, 10, 14, 18, 22, 26, 30]),
      part('lobeL', '#e8365d', [6, 12, 16, 18, 18, 16, 12, 6], 1, on('tip', 6, 0, 0.5, 0.85)),
      part('lobeR', '#e8365d', [6, 12, 16, 18, 18, 16, 12, 6], 1, on('tip', 6, Math.PI, 0.5, 0.85)),
    ],
  },
];

const COLOR = /^#[0-9a-f]{6}$/i;

// A list of problems. It is empty when the pattern is valid.
export function validatePattern(pattern) {
  const problems = [];
  const seen = new Map();
  for (const [index, p] of pattern.parts.entries()) {
    const tag = `${pattern.id}/${p.id}`;
    if (!COLOR.test(p.color)) problems.push(`${tag}: color must be #rrggbb`);
    if (!p.rounds.length) problems.push(`${tag}: no rounds`);
    for (const [i, round] of p.rounds.entries()) {
      const before = p.rounds[i - 1]?.n;
      if (i === 0 && !(round.n >= 4 && round.n <= 8)) problems.push(`${tag}: first round must have 4 to 8 stitches`);
      if (i > 0 && (round.n > before * 2 || round.n < Math.ceil(before / 2))) problems.push(`${tag}: round ${i} changes too much`);
      if (!(round.r > 0) || !Number.isFinite(round.y)) problems.push(`${tag}: round ${i} has a bad size`);
    }
    const a = p.attach;
    if (index === 0 && a) problems.push(`${tag}: the root part cannot attach`);
    if (index > 0 && !a) problems.push(`${tag}: part must attach to a parent`);
    if (a) {
      const parent = seen.get(a.to);
      if (!parent) problems.push(`${tag}: attach.to must be an earlier part`);
      else if (!Number.isInteger(a.round) || a.round < 0 || a.round >= parent.rounds.length) problems.push(`${tag}: attach.round is out of range`);
      if (!Number.isFinite(a.yaw) || !Number.isFinite(a.tilt)) problems.push(`${tag}: yaw and tilt must be numbers`);
      if (a.out !== undefined && !(a.out >= 0 && a.out <= 1)) problems.push(`${tag}: attach.out must be 0 to 1`);
    }
    seen.set(p.id, p);
  }
  return problems;
}
