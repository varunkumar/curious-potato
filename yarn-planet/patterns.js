import { plush } from './plush.js';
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

const patterns = [
  {
    id: 'strawberry',
    name: 'Strawberry',
    icon: '<path d="M12 21c-5-2-7-7-6-10 1-2 4-3 6-3s5 1 6 3c1 3-1 8-6 10zM9 8c1-2 2-3 3-3s2 1 3 3M10 12v.01M14 12v.01M12 16v.01"/>',
    parts: [
      part('body', '#e23d4c', [6, 10, 14, 18, 22, 26, 30, 30, 28, 24, 18, 12]),
      part('stem', '#438733', [6, 9, 6, 4], 0.65, on('body', 11, 0, 0, 0)),
      ...[0, 1, 2, 3, 4].map((i) => part(`leaf${i}`, '#58a53b', [6, 8, 7, 5, 3], 0.69, on('stem', 1, i * TAU / 5, 1.98))),
      ...Array.from({ length: 12 }, (_, i) => part(`seed${i}`, '#ffe9a8', [4, 5, 5, 4], 0.3, on('body', 3 + 2 * (i % 3), i * 2.4, Math.PI / 2, 0.92))),
    ],
  },
  {
    id: 'mushroom',
    name: 'Mushroom',
    icon: '<path d="M4 12a8 7 0 0 1 16 0zM9 12v7h6v-7M9 8v.01M14 7v.01"/>',
    parts: [
      part('stem', '#f3e6cf', [6, 10, 12, 12, 11, 11, 11, 10, 9, 8, 6, 4]),
      part('cap', '#d9433f', [6, 12, 23, 30, 34, 36, 34], 1, on('stem', 11, 0, Math.PI, 0)),
      ...[0, 1, 2].map((i) => part(`dot${i}`, '#fff6e6', SMALL, 0.48, on('cap', 2 + i, i * 2.1, 1.98, 0.96))),
    ],
  },
  {
    id: 'carrot',
    name: 'Carrot',
    icon: '<path d="M8 8c4-1 8 1 8 1s-3 8-8 12c-2-4-2-9 0-13zM12 8c0-3 1-4 2-5M12 8c-1-2-3-3-5-3"/>',
    parts: [
      part('root', '#f08a24', [6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 24, 21, 14, 7]),
      ...[0, 1, 2].map((i) => part(`top${i}`, '#4aa84e', [6, 8, 10, 8, 5, 3], 0.9, on('root', 12, i * 2.1, 0.35, 0.4))),
    ],
  },
  {
    id: 'cupcake',
    name: 'Cupcake',
    icon: '<path d="M6 12h12l-1.500 8h-9zM6 12c-1-4 2-6 4-6 1-2 5-2 6 0 2 0 3 3 2 6M12 4v-.01"/>',
    parts: [
      {
        id: 'cup', color: '#e8a0bd',
        rounds: rounds([6, 12, 23, 25, 27, 29, 31, 33]).map((r, i) => ({ ...r, y: i < 2 ? i * 0.1 : r.y - 1.5 })),
      },
      part('frosting', '#fff1d6', [8, 16, 27, 36, 37, 35, 30, 24, 16, 8], 1, on('cup', 4, 0, 0, 0)),
      part('cherry', '#d6203a', [6, 9, 10, 8, 4], 0.74, on('frosting', 9, 0, 0, 0)),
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
    parts: plush('bunny'),
  },
  {
    id: 'doll',
    name: 'Doll',
    icon: '<circle cx="12" cy="6" r="3.500"/><path d="M12 9.500 7 20h10zM7 12l-3 4M17 12l3 4"/>',
    parts: plush('doll'),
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
      {
        id: 'tip', color: '#e8365d', depth: 0.48,
        rounds: [0.32, 0.82, 1.36, 1.91, 2.48, 3.04, 3.58, 4.05, 4.48, 4.83, 5.1, 5.29, 5.4, 5.34, 5.01, 4.43, 3.34, 2.1, 1.1, 0.52]
          .map((r, i) => ({ r, y: Math.min(i, 13) * 0.44 + Math.max(0, i - 13) * 0.21, n: Math.max(5, Math.round(8 * r)) })),
      },
      ...[0, Math.PI].map((yaw, i) => ({
        id: i ? 'lobeR' : 'lobeL', color: '#e8365d', depth: 0.85,
        attach: on('tip', 9, yaw, 0, 0.55),
        rounds: Array.from({ length: 16 }, (_, j) => {
          const a = Math.PI * (j + 0.5) / 16;
          const r = 2.88 * Math.sin(a);
          return { r, y: 2.94 * (1 - Math.cos(a)), n: Math.max(5, Math.round(9 * r)) };
        }),
      })),
    ],
  },
  ...[
    ['tiger', 'T37', 'M5 9C0 2 7 2 9 6h6c2-4 9-4 4 3a8 7 0 1 1-14 0M12 6v4M5 12l3 1m11-1-3 1m-6 3h4l-2 2z'],
    ['unicorn', 'Unicorn', 'M10 9l2-8 2 8 5-3-1 6a7 7 0 1 1-12 0L5 6zM9 17h6'],
    ['dragon', 'Dragon', 'M4 20l4-8-3-7 6 3 6-5-1 6 5 5-3 3-6-1-1 4M14 11h.1'],
    ['owl', 'Owl', 'M4 4l5 2h6l5-2v10a8 7 0 0 1-16 0zM8 10h1m6 0h1m-6 4 2 2 2-2'],
    ['penguin', 'Penguin', 'M5 15C5 0 19 0 19 15a7 6 0 0 1-14 0M6 13h12M10 9l2 1 2-1'],
    ['santa', 'Santa', 'M4 10l9-8 6 8H4zm1 3q7 17 14 0M10 14h4'],
  ].map(([id, name, path]) => ({ id, name, icon: `<path d="${path}"/>`, parts: plush(id) })),
];

// Sample the surface at the yarn gauge. Keep the original rows for small details.
export const PATTERNS = patterns.map((pattern) => {
  const joins = new Map();
  const parts = pattern.parts.map((part) => {
    const source = part.rounds;
    const last = source.length - 1;
    const coarse = !part.center && source.some((r, i) => i && r.y - source[i - 1].y >= 0.6);
    const detail = part.bead || last < 3;
    const rows = detail ? last : Math.round(last * (coarse ? 3.1 : 1.55));
    const density = detail ? 1 : coarse ? 2.48 : 1.8;
    joins.set(part.id, (i) => last ? Math.round(i * rows / last) : 0);
    const attach = part.attach && { ...part.attach, round: joins.get(part.attach.to)(part.attach.round) };
    const rounds = [];
    for (let i = 0; i <= rows; i++) {
      const t = rows ? i * last / rows : 0;
      const lo = source[Math.floor(t)];
      const hi = source[Math.ceil(t)];
      const colorRow = source[Math.round(t)];
      const mix = (a, b) => a + (b - a) * (t % 1);
      const n = Math.min(i ? 2 * rounds[i - 1].n : 8, Math.round(mix(lo.n, hi.n) * density));
      const colors = colorRow.colors && Array.from({ length: n }, (_, j) => colorRow.colors[Math.round(j * colorRow.n / n) % colorRow.n]);
      rounds.push({ n, r: mix(lo.r, hi.r), y: mix(lo.y, hi.y), color: colorRow.color, colors });
    }
    return { ...part, attach, rounds };
  });
  return { ...pattern, parts };
});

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
