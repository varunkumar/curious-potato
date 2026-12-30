// The birds of South India. All of them look along +z and use one picture, `birds`: 16 tiles of feathers and colors.
// A bird on the ground is a skinned body. A bird in the air is a flock: instanced bodies and two-part wings.
import * as THREE from 'three';
import { E, C, both, tube, ball, leaf, body, mix, clamp, random, shape, within, V } from './mesh.js';

const TILES = ['white', 'black', 'blue', 'scale', 'barred', 'stork', 'chestnut', 'brown', 'hornbill', 'green', 'pink', 'cream', 'eye', 'streak', 'dots', 'bottle'];
const tile = (name) => { const i = TILES.indexOf(name), u = (i % 4) / 4, v = 0.75 - Math.floor(i / 4) / 4; return [u + 0.006, v + 0.006, u + 0.244, v + 0.244]; };
export const DOTS = ['black', 'white', 'yellow', 'orange', 'pink', 'red', 'amber', 'slate', 'blue', 'green', 'chestnut', 'cream', 'brown', 'teal', 'grey', 'pale'];
const dot = (i) => [0.5 + 0.03125 + (i % 4) * 0.0625, 0.25 - 0.03125 - Math.floor(i / 4) * 0.0625];
const D = (name) => DOTS.indexOf(name);
const paint = (name) => (TILES.includes(name) ? tile(name) : D(name));

const blade = (t) => Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.2)) ** 0.5; // a wing feather
const spoon = (t) => 0.42 + 0.58 * Math.exp(-(((t - 0.87) / 0.13) ** 2)) * (t > 0.985 ? 0.5 : 1); // a train feather: thin, with a wide eye near the tip
const chain = (points) => Object.fromEntries(points.map((p, i) => [`neck${i + 1}`, [i ? `neck${i}` : 'body', ...p]]));

// o.trunk: [rump, breast, radius at the rump, radius at the breast]. o.neck: points from the breast to the head.
const stand = (o) => () => {
  const [rump, breast, r0, r1] = o.trunk, neck = o.neck, top = neck[neck.length - 1], [hx, hy, hz] = o.head, legs = o.legs, low = Math.min(rump[1] - r0, breast[1] - r1), box = [rump[2] - r0, low, top[2] + 0.1, top[1] + hy];
  const hip = legs && [legs.x, mix(rump[1], breast[1], 0.5) - r1 * 0.5, legs.z], hock = legs && [legs.x, legs.hock[0], legs.hock[1]], foot = legs && [legs.x, legs.r * 1.2, legs.z + (legs.foot ?? 0.02)];
  const where = (list) => list.map(([x, y, z]) => [x, y, z]);
  return {
    soft: o.soft ?? r1 * 0.5, gleam: D('white'), dot,
    wrap: ([, y, z], n, bone) => within(tile(/^(neck|head)/.test(bone) ? (bone === 'head' || bone === `neck${neck.length - 1}` ? o.tones[2] ?? o.tones[1] : o.tones[1]) : o.tones[0]), (z - box[0]) / (box[2] - box[0]), (y - box[1]) / (box[3] - box[1])),
    bones: { body: [null, 0, breast[1], mix(rump[2], breast[2], 0.5)], ribs: ['body', 0, breast[1], breast[2]], ...chain(neck.slice(0, -1)), head: [`neck${neck.length - 1}`, ...top], jaw: ['head', ...top], tail: ['body', ...rump], ...(legs ? Object.fromEntries(both((s, side) => [[`lu${side}`, ['body', s * hip[0], hip[1], hip[2]]], [`ll${side}`, [`lu${side}`, s * hock[0], hock[1], hock[2]]], [`lt${side}`, [`ll${side}`, s * foot[0], foot[1], foot[2]]]])) : {}) },
    parts: [C('body', rump, breast, r0, r1), E('ribs', 0, breast[1] + (o.keel ?? 0), breast[2], r1 * 0.95, r1 * 1.05, r1 * 1.15), ...neck.slice(0, -1).map((p, i) => C(`neck${i + 1}`, p, neck[i + 1], o.neckR[i], o.neckR[i + 1], o.neckR[i + 1] * 0.8)), E('head', top[0], top[1], top[2] + hz * 0.25, hx, hy, hz, hy * 0.6),
      ...(legs?.thigh ? both((s, side) => [C(`lu${side}`, [s * hip[0], hip[1], hip[2]], [s * hock[0], mix(hip[1], hock[1], 0.6), mix(hip[2], hock[2], 0.6)], legs.thigh, legs.r * 1.3)]) : [])],
    regions: [{ cell: o.cell, hi: [9, neck[1][1], 9] }, { cell: o.cell * 0.55, lo: [-9, neck[1][1] - o.cell * 0.4, neck[1][2] - 0.25] }],
    eyes: both((s) => [{ at: [s * hx, top[1] + hy * 0.25, top[2] + hz * 0.65], r: o.eye[0], iris: D(o.eye[1]), pupil: 0.6, rim: o.eye[2] ?? 0.6 }]),
    extras: [
      ...o.bill.map(({ points, radii, wide = 0.8, color, bone = 'head', sides = 6, tint = 1 }) => ({ g: tube(points.map(([y, z]) => [0, top[1] + y, top[2] + z]), radii, sides, 2, wide), bone, paint: D(color), tint })),
      // Each folded wing is three layers of long feathers on the side of the body.
      ...both((s) => (o.wing ?? []).map(({ from, to, wide, tone, tint = 1, out = 0.9, rows = 5 }) => ({ g: leaf([s * from[0], from[1], from[2]], [s * (to[0] - from[0]), to[1] - from[1], to[2] - from[2]], [s, 1 - out, 0.05], wide, { cup: -0.42, rows, outline: blade }), bone: 'body', paint: paint(tone), tint: (p, n, u, v) => tint * (0.8 + 0.16 * clamp(n[1] + 0.4) + 0.08 * Math.sin(v * 38)) }))),
      ...(o.tail ?? []).map(({ to, wide, tone, tint = 1, out = blade, rows = 3, bend = 0, col = 3, at = rump, face = [0, 1, 0] }) => ({ g: leaf(at, to, face, wide, { cup: 0.15, rows, outline: out, bend, col }), bone: 'tail', paint: paint(tone), tint })),
      ...(legs ? both((s, side) => [
        { g: tube(where([[s * hip[0], hip[1] + legs.r, hip[2]], [s * hock[0], hock[1], hock[2]]]), [legs.r * 1.15, legs.r], 5, 1), bone: `lu${side}`, paint: D(legs.color), tint: 0.9 },
        { g: ball(s * hock[0], hock[1], hock[2], legs.r * 1.35, legs.r * 1.5, legs.r * 1.35, 5, 4), bone: `ll${side}`, paint: D(legs.color), tint: 0.8 },
        { g: tube(where([[s * hock[0], hock[1], hock[2]], [s * foot[0], foot[1], foot[2]]]), [legs.r, legs.r * 0.9], 5, 1), bone: `ll${side}`, paint: D(legs.color) },
        ...[-0.5, 0, 0.5, Math.PI].map((a, i) => ({ g: tube([[s * foot[0], foot[1], foot[2]], [s * foot[0] + Math.sin(a) * legs.toe * 0.55, legs.r * 1.1, foot[2] + Math.cos(a) * legs.toe * (i === 3 ? 0.3 : 0.55)], [s * foot[0] + Math.sin(a) * legs.toe, legs.r * 0.4, foot[2] + Math.cos(a) * legs.toe * (i === 3 ? 0.5 : 1)]], [legs.r * 0.8, legs.r * 0.65, legs.r * 0.2], 4, 1), bone: `lt${side}`, paint: D(legs.toes ?? legs.color), tint: 0.9 })),
      ]) : []),
      ...(o.more ?? []),
    ],
    motion: { bird: true, stride: legs ? legs.hock[0] * 2.2 : 1, swing: 0.4, neck: neck.length - 1, ...o.motion },
  };
};

const EGRET = {
  trunk: [[0, 0.5, -0.2], [0, 0.575, 0.03], 0.045, 0.085], keel: -0.01, neck: [[0, 0.6, 0.09], [0, 0.66, 0.19], [0, 0.76, 0.17], [0, 0.86, 0.13], [0, 0.95, 0.17]], neckR: [0.055, 0.034, 0.026, 0.024, 0.026], head: [0.025, 0.026, 0.045], cell: 0.036, tones: ['white', 'white'], eye: [0.0085, 'pale', 0.75],
  bill: [{ points: [[0.002, 0.04], [0, 0.11], [-0.008, 0.18]], radii: [0.016, 0.01, 0.001], color: 'yellow' }],
  wing: [{ from: [0.05, 0.62, 0.07], to: [0.045, 0.49, -0.27], wide: 0.075, tone: 'white' }, { from: [0.055, 0.645, 0.05], to: [0.045, 0.56, -0.17], wide: 0.055, tone: 'white', out: 0.75 }],
  tail: [-1, 0, 1].map((i) => ({ to: [i * 0.03, -0.05, -0.13], wide: 0.022, tone: 'white', tint: 0.92 })),
  legs: { x: 0.035, z: -0.03, hock: [0.25, -0.055], r: 0.0085, thigh: 0.035, color: 'black', toe: 0.085 }, more: [-2, -1, 0, 1, 2].map((i) => ({ g: leaf([i * 0.012, 0.62, -0.06], [i * 0.02, -0.12, -0.34 + Math.abs(i) * 0.03], [0, 1, 0.3], 0.008, { rows: 2, col: 3 }), bone: 'body', paint: D('white') })), motion: { fishes: true },
};
const STORK = {
  ...EGRET, trunk: [[0, 0.56, -0.2], [0, 0.65, 0.04], 0.07, 0.115], neck: [[0, 0.68, 0.12], [0, 0.76, 0.21], [0, 0.88, 0.2], [0, 0.98, 0.22]], neckR: [0.075, 0.048, 0.04, 0.036], head: [0.034, 0.036, 0.05], cell: 0.045, tones: ['white', 'white', 'white'], eye: [0.009, 'amber', 0.7],
  bill: [{ points: [[0.004, 0.035], [-0.012, 0.13], [-0.06, 0.25]], radii: [0.028, 0.019, 0.008], color: 'yellow', tint: 0.95 }, { points: [[0.012, -0.035], [0.008, 0.02], [-0.002, 0.075]], radii: [0.025, 0.04, 0.024], wide: 0.96, color: 'orange' }],
  wing: [{ from: [0.075, 0.68, 0.09], to: [0.05, 0.55, -0.34], wide: 0.105, tone: 'stork' }, { from: [0.05, 0.71, -0.05], to: [0.045, 0.58, -0.38], wide: 0.055, tone: 'pink', out: 0.6 }], tail: [-1, 0, 1].map((i) => ({ to: [i * 0.04, -0.06, -0.18], wide: 0.035, tone: 'black' })),
  legs: { x: 0.045, z: -0.03, hock: [0.29, -0.06], r: 0.0105, thigh: 0.045, color: 'pink', toe: 0.1 }, more: [],
};
const HERON = { ...EGRET, trunk: [[0, 0.24, -0.13], [0, 0.29, 0.03], 0.035, 0.07], neck: [[0, 0.31, 0.07], [0, 0.35, 0.13], [0, 0.42, 0.11], [0, 0.46, 0.14]], neckR: [0.05, 0.038, 0.027, 0.024], head: [0.023, 0.023, 0.042], cell: 0.025, tones: ['brown', 'streak'], eye: [0.0075, 'yellow', 0.7],
  bill: [{ points: [[0, 0.035], [-0.002, 0.08], [-0.006, 0.12]], radii: [0.012, 0.009, 0.001], color: 'grey' }], wing: [{ from: [0.045, 0.33, 0.05], to: [0.035, 0.24, -0.19], wide: 0.06, tone: 'brown' }], tail: [], legs: { x: 0.028, z: -0.02, hock: [0.11, -0.04], r: 0.0065, thigh: 0.025, color: 'yellow', toe: 0.055 }, more: [] };
const CORMORANT = { ...HERON, trunk: [[0, 0.17, -0.13], [0, 0.27, 0.03], 0.04, 0.075], neck: [[0, 0.31, 0.05], [0, 0.4, 0.08], [0, 0.47, 0.05], [0, 0.52, 0.08]], neckR: [0.055, 0.032, 0.026, 0.024], tones: ['black', 'black'], eye: [0.006, 'teal', 0.9], bill: [{ points: [[0.002, 0.03], [0, 0.07], [-0.012, 0.09]], radii: [0.011, 0.007, 0.003], color: 'brown' }],
  wing: [{ from: [0.05, 0.31, 0.04], to: [0.04, 0.16, -0.17], wide: 0.065, tone: 'black' }], tail: [-1, 0, 1].map((i) => ({ to: [i * 0.03, -0.12, -0.12], wide: 0.02, tone: 'black' })), legs: { x: 0.035, z: 0, hock: [0.07, -0.02], r: 0.009, thigh: 0.03, color: 'black', toe: 0.06 }, motion: {} };
// Sizes of a small bird that sits: myna, kingfisher.
const MYNA = {
  trunk: [[0, 0.115, -0.055], [0, 0.145, 0.015], 0.024, 0.038], neck: [[0, 0.165, 0.03], [0, 0.185, 0.04], [0, 0.2, 0.045]], neckR: [0.03, 0.024, 0.022], head: [0.021, 0.021, 0.027], cell: 0.021, tones: ['brown', 'black'], eye: [0.0055, 'amber', 1],
  bill: [{ points: [[0, 0.022], [-0.001, 0.036], [-0.004, 0.05]], radii: [0.0085, 0.006, 0.001], color: 'yellow', sides: 5 }], wing: [{ from: [0.026, 0.165, 0.025], to: [0.02, 0.105, -0.1], wide: 0.032, tone: 'brown', tint: 0.8, rows: 3 }, { from: [0.037, 0.128, -0.015], to: [0.027, 0.108, -0.075], wide: 0.009, tone: 'white', rows: 2 }],
  tail: [-1, 1].map((i) => ({ to: [i * 0.012, -0.045, -0.085], wide: 0.013, tone: 'black' })), legs: { x: 0.018, z: 0, hock: [0.05, -0.012], r: 0.0035, thigh: 0.015, color: 'yellow', toe: 0.03 },
  more: both((s) => [{ g: ball(s * 0.0165, 0.2, 0.052, 0.007, 0.006, 0.012, 5, 4), bone: 'head', paint: D('yellow') }]), motion: { hops: true },
};
const KINGFISHER = { ...MYNA, cell: 0.016, trunk: [[0, 0.055, -0.05], [0, 0.085, 0.01], 0.022, 0.038], neck: [[0, 0.105, 0.02], [0, 0.125, 0.028], [0, 0.142, 0.032]], neckR: [0.034, 0.029, 0.027], head: [0.026, 0.026, 0.032], tones: ['chestnut', 'cream', 'chestnut'], eye: [0.006, 'brown', 0.8], bill: [{ points: [[0, 0.025], [-0.002, 0.06], [-0.006, 0.098]], radii: [0.012, 0.009, 0.001], color: 'red', sides: 5 }], wing: [{ from: [0.028, 0.107, 0.015], to: [0.018, 0.047, -0.08], wide: 0.034, tone: 'blue', rows: 3 }, { from: [0.036, 0.107, 0.015], to: [0.03, 0.08, -0.03], wide: 0.014, tone: 'chestnut', rows: 2 }], tail: [-1, 1].map((i) => ({ to: [i * 0.008, -0.045, -0.07], wide: 0.011, tone: 'blue' })), legs: { x: 0.014, z: 0, hock: [0.03, 0], r: 0.0035, color: 'red', toe: 0.018 }, more: [], motion: {} };
// The brown ducks of the Kerala canals. They swim, so they have no legs, and y = 0 is the water.
const DUCK = (tones, drake) => ({
  trunk: [[0, 0.085, -0.17], [0, 0.07, 0.07], 0.075, 0.105], soft: 0.06, neck: [[0, 0.11, 0.13], [0, 0.21, 0.165], [0, 0.29, 0.155], [0, 0.345, 0.175]], neckR: [0.07, 0.04, 0.034, 0.036], head: [0.035, 0.038, 0.052], cell: 0.054, tones, eye: [0.0085, 'brown', 0.6],
  bill: [{ points: [[-0.004, 0.045], [-0.014, 0.09], [-0.014, 0.13]], radii: [0.021, 0.0155, 0.011], wide: 1.45, color: drake ? 'yellow' : 'orange', tint: 0.95 }, { points: [[-0.02, 0.05], [-0.025, 0.12]], radii: [0.012, 0.007], wide: 1.5, color: 'orange', bone: 'jaw', tint: 0.7 }],
  wing: [{ from: [0.085, 0.13, 0.1], to: [0.05, 0.14, -0.27], wide: 0.075, tone: tones[0], out: 0.75 }, { from: [0.1, 0.15, 0.04], to: [0.075, 0.13, -0.17], wide: 0.04, tone: tones[0], out: 0.65, tint: 1.08 }, { from: [0.102, 0.12, -0.03], to: [0.09, 0.115, -0.13], wide: 0.022, tone: drake ? 'teal' : tones[0], rows: 2 }],
  tail: [-2, -1, 0, 1, 2].map((i) => ({ at: [0, 0.12, -0.2], to: [i * 0.03, 0.05, -0.13], wide: 0.022, tone: tones[0], tint: 0.85 })), motion: { swims: true },
});
const HORNBILL = {
  trunk: [[0, 0.16, -0.2], [0, 0.32, 0.03], 0.07, 0.115], neck: [[0, 0.4, 0.07], [0, 0.5, 0.1], [0, 0.58, 0.12]], neckR: [0.09, 0.066, 0.058], head: [0.05, 0.055, 0.07], cell: 0.048, tones: ['black', 'cream', 'cream'], eye: [0.0125, 'red', 0.2],
  bill: [{ points: [[0.02, 0.05], [0.015, 0.17], [-0.075, 0.33]], radii: [0.05, 0.036, 0.004], wide: 0.62, color: 'yellow', sides: 8 }, { points: [[-0.02, 0.05], [-0.018, 0.17], [-0.08, 0.31]], radii: [0.036, 0.026, 0.003], wide: 0.6, color: 'yellow', bone: 'jaw', tint: 0.85 }, { points: [[0.05, -0.05], [0.076, 0.04], [0.062, 0.16]], radii: [0.03, 0.045, 0.02], wide: 1.05, color: 'orange', sides: 8 }],
  wing: [{ from: [0.09, 0.39, 0.07], to: [0.05, 0.13, -0.27], wide: 0.105, tone: 'hornbill' }], tail: [-2, -1, 0, 1, 2].map((i) => ({ to: [i * 0.035, -0.4, -0.22], wide: 0.036, tone: 'white', out: (t) => 0.9 - 0.3 * t * t })).concat([-1.5, 0, 1.5].map((i) => ({ at: [i * 0.03, -0.09, -0.32], to: [i * 0.012, -0.075, -0.042], wide: 0.052, tone: 'black', out: () => 1, rows: 1 }))),
  legs: { x: 0.05, z: 0, hock: [0.09, -0.03], r: 0.014, thigh: 0.05, color: 'slate', toe: 0.07 }, more: [{ g: ball(0, 0.585, 0.165, 0.053, 0.042, 0.03, 8, 5), bone: 'head', paint: D('black'), tint: 0.25 }], motion: {},
};
const PEACOCK = (o) => {
  const r = random(o.open ? 31 : 17), feather = (at, to, face, wide, bend, tint) => ({ g: leaf(at, to, face, wide, { cup: 0.1, rows: 6, col: 3, outline: spoon, bend, flat: true }), bone: 'tail', paint: tile('eye'), tint });
  const train = [];
  if (o.open) for (const [count, long, z] of [[21, 1.42, -0.24], [19, 1.17, -0.2], [15, 0.92, -0.16], [11, 0.66, -0.13]]) for (let i = 0; i < count; i++) { const a = ((i / (count - 1)) * 2 - 1) * 1.62 + r(-0.03, 0.03); train.push(feather([Math.sin(a) * 0.06, 0.56 + Math.cos(a) * 0.05, z], [Math.sin(a) * long, Math.cos(a) * long, -0.12 * long], [0, 0.1, 1], 0.08 + long * 0.034, 0.14, r(0.88, 1.05))); }
  else if (!o.hen) for (let i = 0; i < 34; i++) { const s = (i % 7) / 3 - 1, q = Math.floor(i / 7) / 4, long = mix(0.55, 1.45, q) * r(0.93, 1.05); train.push(feather([s * 0.05, 0.62 - q * 0.05 - Math.abs(s) * 0.02, -0.12 - q * 0.05], [s * mix(0.1, 0.22, q), -mix(0.2, 0.5, q) - Math.abs(s) * 0.07, -long], [s * 0.5, 1, 0], 0.1, -0.05, r(0.85, 1.08))); }
  return {
    trunk: [[0, 0.53, -0.17], [0, 0.55, 0.05], 0.085, 0.125], neck: [[0, 0.61, 0.12], [0, 0.72, 0.19], [0, 0.85, 0.185], [0, 0.96, 0.2]], neckR: [0.085, 0.05, 0.036, 0.034], head: [0.032, 0.034, 0.05], cell: 0.044, tones: o.hen ? ['brown', 'bottle', 'brown'] : ['scale', 'blue', 'blue'], eye: [0.0095, 'brown', 0.9],
    bill: [{ points: [[0, 0.045], [0, 0.07], [-0.01, 0.1]], radii: [0.013, 0.009, 0.002], color: 'grey', sides: 5 }],
    wing: [{ from: [0.09, 0.63, 0.06], to: [0.06, 0.52, -0.3], wide: 0.085, tone: o.hen ? 'brown' : 'barred' }, { from: [0.1, 0.55, 0.02], to: [0.055, 0.47, -0.32], wide: 0.04, tone: o.hen ? 'brown' : 'chestnut', out: 0.95 }],
    tail: [-2, -1, 0, 1, 2].map((i) => ({ to: o.open ? [i * 0.16, 0.5, -0.12] : [i * 0.04, -0.03, -0.36], face: o.open ? [0, 0.1, 1] : [0, 1, 0], wide: o.open ? 0.1 : 0.04, tone: 'brown', tint: 0.8 })),
    legs: { x: 0.06, z: 0.0, hock: [0.24, -0.05], r: 0.0115, thigh: 0.055, color: 'grey', toe: 0.08 },
    more: [...train, ...both((s) => [{ g: ball(s * 0.029, 0.975, 0.23, 0.007, 0.006, 0.022, 5, 4), bone: 'head', paint: D('white') }, { g: ball(s * 0.03, 0.947, 0.222, 0.008, 0.01, 0.014, 5, 4), bone: 'head', paint: D('white') }]),
      ...[-2, -1, 0, 1, 2].flatMap((i) => [{ g: tube([[0, 0.99, 0.19], [i * 0.014, 1.07, 0.165 + i * 0.012]], [0.003, 0.002], 3, 1), bone: 'head', paint: D('black') }, { g: ball(i * 0.015, 1.08, 0.163 + i * 0.012, 0.007, 0.014, 0.012, 5, 4), bone: 'head', paint: D(o.hen ? 'brown' : 'teal') }])],
    motion: { pecks: !o.open, fan: o.open },
  };
};
export const BIRDS = {
  egret: stand(EGRET), stork: stand(STORK), heron: stand(HERON), cormorant: stand(CORMORANT), myna: stand(MYNA), kingfisher: stand(KINGFISHER), hornbill: stand(HORNBILL),
  duck: stand(DUCK(['streak', 'brown'], false)), drake: stand(DUCK(['streak', 'bottle', 'bottle'], true)), goose: stand(DUCK(['white', 'white'], false)),
  peacock: stand(PEACOCK({})), dancer: stand(PEACOCK({ open: true })), peahen: stand(PEACOCK({ hen: true })),
};
export const bird = (kind, low) => body(`bird-${kind}`, BIRDS[kind], low);

// ---- Birds in the air ----
// long: body length. span: half of the wings. wing/tip/tail: tones. legs: they go past the tail.
const AIR = {
  egret: { long: 0.5, r: 0.065, span: 0.72, chord: 0.24, tones: ['white', 'white', 'white', 'white'], neck: 'fold', bill: [0.13, 'yellow'], legs: 'black', beat: 7, amp: 0.55 },
  stork: { long: 0.62, r: 0.09, span: 0.95, chord: 0.31, tones: ['white', 'stork', 'black', 'black'], neck: 'long', bill: [0.22, 'yellow'], head: 'orange', legs: 'pink', beat: 4.5, amp: 0.45 },
  parakeet: { long: 0.2, r: 0.034, span: 0.25, chord: 0.085, tones: ['green', 'green', 'slate', 'teal'], bill: [0.025, 'red'], tail: 0.22, beat: 22, amp: 0.75 },
  myna: { long: 0.17, r: 0.034, span: 0.22, chord: 0.085, tones: ['brown', 'brown', 'black', 'black'], head: 'black', patch: true, bill: [0.028, 'yellow'], tail: 0.08, beat: 17, amp: 0.8 },
  kite: { long: 0.4, r: 0.055, span: 0.66, chord: 0.2, tones: ['chestnut', 'chestnut', 'black', 'chestnut'], head: 'white', bill: [0.04, 'grey'], tail: 0.2, beat: 3, amp: 0.12 },
  hornbill: { long: 0.75, r: 0.1, span: 0.85, chord: 0.34, tones: ['black', 'hornbill', 'black', 'white'], head: 'cream', neck: 'long', bill: [0.27, 'yellow'], tail: 0.4, beat: 4.5, amp: 0.5 },
};
function join(list) {
  const out = [[], [], [], []], p = V(), n = V();
  for (const [geometry, tone, tint = 1] of list) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry, { position: P, normal: N, uv: U } = g.attributes, how = paint(tone);
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i);
      out[0].push(p.x, p.y, p.z); out[1].push(n.x, n.y, n.z); out[2].push(...(typeof how === 'number' ? dot(how) : within(how, U.getX(i), U.getY(i))));
      const s = tint * (0.9 + 0.1 * n.y); out[3].push(s, s, s);
    }
  }
  const g = shape(...out.slice(0, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(out[3], 3));
  return g;
}
const aloft = new Map();
function air(kind) {
  if (aloft.has(kind)) return aloft.get(kind);
  const o = AIR[kind], l = o.long / 2, [main, wing, tip, tail] = o.tones, hot = o.head ?? main, list = [], tall = o.r;
  list.push([tube([[0, 0, -l], [0, 0, -l * 0.55], [0, -tall * 0.1, l * 0.2], [0, 0, l * 0.75]], [tall * 0.25, tall * 0.7, tall, tall * 0.6], 6, 1), main]);
  const front = o.neck === 'long' ? l * 1.75 : l;
  if (o.neck === 'fold') list.push([tube([[0, 0.01, l * 0.55], [0, -tall * 0.75, l * 0.98], [0, tall * 0.3, l * 0.85], [0, tall * 0.35, l * 1.15]], [tall * 0.7, tall * 0.5, tall * 0.42, tall * 0.4], 5, 1), main]);
  if (o.neck === 'long') list.push([tube([[0, 0, l * 0.6], [0, -tall * 0.1, l * 1.2], [0, 0, l * 1.75]], [tall * 0.65, tall * 0.42, tall * 0.4], 5, 1), hot === 'orange' ? main : hot]);
  const head = [0, o.neck === 'fold' ? tall * 0.35 : 0.08 * tall, o.neck ? front + (o.neck === 'fold' ? l * 0.2 : 0) : l * 0.92], hr = tall * (o.neck ? 0.5 : 0.72);
  list.push([ball(...head, hr, hr, hr * 1.4, 6, 4), hot], [tube([[0, head[1], head[2] + hr], [0, head[1] - hr * 0.1, head[2] + hr + o.bill[0] * 0.6], [0, head[1] - hr * 0.6, head[2] + hr + o.bill[0]]], [hr * 0.55, hr * 0.4, 0.001], 4, 1), o.bill[1]]);
  if (kind === 'hornbill') list.push([ball(0, head[1] + hr * 1.05, head[2] + hr * 1.1, hr * 0.6, hr * 0.5, hr * 1.7, 6, 4), 'orange']);
  for (const s of [-1, 1]) list.push([ball(s * hr * 0.85, head[1] + hr * 0.25, head[2] + hr * 0.7, hr * 0.2, hr * 0.2, hr * 0.2, 3, 2), 'black', 0.3]);
  const t = o.tail ?? o.long * 0.28;
  for (const a of [-1, -0.33, 0.33, 1]) list.push([leaf([0, 0, -l * 0.85], [a * t * (kind === 'parakeet' ? 0.08 : 0.3), 0, -t * (kind === 'parakeet' ? 1.1 - Math.abs(a) * 0.5 : 1)], [0, 1, 0], t * 0.17 + tall * 0.12, { flat: true, cup: 0.1, rows: 2, col: 3, outline: (q) => 0.55 + 0.45 * Math.sin(q * 2.2) }), tail]);
  if (kind === 'hornbill') list.push([new THREE.BoxGeometry(t * 0.62, 0.012, t * 0.2).translate(0, 0, -l * 0.85 - t * 0.72), 'black', 0.4]);
  if (o.legs) for (const s of [-1, 1]) list.push([tube([[s * tall * 0.3, -tall * 0.3, -l * 0.7], [s * tall * 0.25, -tall * 0.2, -l - t - o.long * 0.35]], [tall * 0.11, tall * 0.09], 4, 1), o.legs], [leaf([s * tall * 0.25, -tall * 0.2, -l - t - o.long * 0.35], [0, 0, -tall * 1.1], [0, 1, 0], tall * 0.18, { rows: 1, col: 3 }), o.legs]);
  const inner = o.span * 0.45, c = o.chord, wings = [-1, 1].map((s) => {
    // The arm: a curved plate with a round front edge. The rear edge has the ends of the feathers.
    const arm = [];
    for (let i = 0; i < 4; i++) { const x = tall * 0.35 + ((inner - tall * 0.35) * (i + 0.5)) / 4; arm.push([leaf([s * x, 0.012, c * 0.42], [s * inner * 0.03, -0.02, -c * (0.98 - i * 0.02)], [0, 1, 0], inner * 0.185, { flat: true, cup: 0.12, rows: 2, col: 3, bend: -0.05, outline: (q) => (q > 0.9 ? 0.75 : 1) }), wing, 0.92 + (i % 2) * 0.08]); }
    arm.push([tube([[0, 0, c * 0.36], [s * inner * 0.5, 0.012, c * 0.46], [s * inner * 1.02, 0, c * 0.44]], [c * 0.12, c * 0.085, c * 0.055], 4, 1), wing === 'stork' ? 'white' : wing]);
    // The hand: long feathers that open like fingers.
    const hand = [], reach = o.span - inner;
    for (let i = 0; i < 6; i++) { const a = mix(1.5, 0.1, (i / 5) ** 0.85), long = mix(c * 0.92, reach, (i / 5) ** 0.7) * (i === 5 ? 0.93 : 1); hand.push([leaf([s * reach * 0.03 * i, 0.004 * i * o.span, c * (0.2 + 0.035 * i)], [s * Math.cos(a) * long, 0.02 * i * o.span, -Math.sin(a) * long], [0, 1, 0], c * 0.19, { flat: true, cup: 0.12, rows: 2, col: 3, bend: 0.06, outline: (q) => 1 - 0.55 * q ** 3 }), i && !(o.patch && i < 4) ? tip : wing, 0.9 + (i % 2) * 0.1]); }
    if (o.patch) hand.push([leaf([s * reach * 0.05, 0.012, c * 0.12], [s * reach * 0.5, 0.01, -c * 0.12], [0, 1, 0], c * 0.12, { flat: true, rows: 2, col: 3 }), 'white']);
    hand.push([tube([[0, 0, c * 0.43], [s * reach * 0.22, 0, c * 0.4], [s * reach * 0.4, 0, c * 0.28]], [c * 0.055, c * 0.05, c * 0.01], 4, 1), wing === 'stork' ? 'white' : wing]);
    return [s, inner, join(arm), join(hand)];
  });
  const made = { o, body: join(list), wings };
  aloft.set(kind, made);
  return made;
}
// `fly(i, x, y, z, turn, { time, size, bank, pitch, amp, beat })` puts bird `i`. Call `done()` after the last one.
export function flock(parent, kind, material, count, shadow = true) {
  const { o, body: trunk, wings } = air(kind), copy = (g) => { const m = new THREE.InstancedMesh(g, material, count); m.frustumCulled = false; m.castShadow = shadow; parent.add(m); return m; };
  const torso = copy(trunk), sides = wings.map(([s, inner, arm, hand]) => [s, inner, copy(arm), copy(hand)]);
  const at = new THREE.Matrix4(), part = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), where = V(), scale = V();
  return {
    fly(i, x, y, z, turn, { time = 0, size = 1, bank = 0, pitch = 0, amp = o.amp, beat = o.beat } = {}) {
      const a = time * beat + i * 1.7, lift = Math.sin(a) * amp; // the wing beats, and the hand follows late
      at.compose(where.set(x, y - Math.sin(a - 0.5) * amp * o.r * 0.7 * size, z), q.setFromEuler(e.set(pitch, turn, bank)), scale.setScalar(size));
      torso.setMatrixAt(i, at);
      for (const [s, inner, arm, hand] of sides) {
        part.makeRotationZ(s * (0.1 + lift)).setPosition(0, o.r * 0.45, o.long * 0.1).premultiply(at);
        arm.setMatrixAt(i, part);
        const fold = new THREE.Matrix4().makeRotationZ(s * (-0.06 + Math.sin(a - 1.15) * amp * 0.85)).setPosition(s * inner, 0, 0).premultiply(part);
        hand.setMatrixAt(i, fold);
      }
    },
    done() { for (const m of [torso, ...sides.flatMap((w) => w.slice(2))]) m.instanceMatrix.needsUpdate = true; },
  };
}
