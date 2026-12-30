// Life for the animals: they walk with real leg joints, breathe, look around, feed and move their ears and tails.
import { TAU, clamp, mix, smooth } from './mesh.js';

const LEGS = [['h', 'L', 0], ['f', 'L', 0.25], ['h', 'R', 0.5], ['f', 'R', 0.75]]; // the order of the feet in a walk
const wave = (t, a, b) => Math.sin(t * a) * 0.6 + Math.sin(t * b + 1.3) * 0.4; // does not look like a clock
const now_and_then = (t, every, long) => { const s = (((t % every) + every) % every) / long; return s < 1 ? Math.sin(s * Math.PI) : 0; };
const turn = (bone, x, y = 0, z = 0) => bone?.rotation.set(x, y, z);

// A walk that stops and starts again. It gives the way that the animal went, and how fast it goes (0 to 1).
export function stroll(time, speed, every = 14) {
  const w = TAU / every, a = time * w;
  return { dist: speed * (time - (0.95 * Math.sin(a)) / w), walk: smooth(0.12, 0.6, 1 - 0.95 * Math.cos(a)) };
}

// s: { t, walk, dist, yaw, look, graze, call }. `yaw` is the way to the person who comes near, `look` is how much the animal looks there.
// call: 0 to 1, a roar, a trumpet or a call.
export function animate(a, { t, walk = 0, dist = 0, yaw = 0, look = 0, graze = 0, call = 0 }) {
  const { bone: b, motion: m, key } = a;
  const breath = Math.sin(t * 1.7);
  if (b.ribs) b.ribs.scale.set(1 + 0.014 * breath, 1 + 0.01 * breath, 1);
  const idle = wave(t, 0.43, 0.71) * 0.4 * (1 - look), side = mix(idle, yaw, look);
  if (m.bird) return moveBird(a, { t, walk, dist, side, look, call });

  const cycle = dist / (m.stride ?? 1), phase = (offset) => (((cycle + offset) % 1) + 1) % 1;
  if (!m.sits) {
    for (const [f, s, offset] of LEGS) {
      const p = phase(offset), swing = p > 0.62 ? (p - 0.62) / 0.38 : 0; // on the ground for 62% of the step
      const reach = p > 0.62 ? mix(1, -1, swing * swing * (3 - 2 * swing)) : mix(-1, 1, p / 0.62), up = Math.sin(swing * Math.PI) * walk * m.bend, go = reach * m.swing * walk;
      const rest = a.rest?.[f + s] ?? [0, 0, 0];
      turn(b[`${f}u${s}`], rest[0] + go - up * 0.25, 0, rest[1] * (s === 'L' ? 1 : -1));
      if (f === 'f') { turn(b[`fl${s}`], rest[2] - up * 0.55 - Math.max(0, go) * 0.2); turn(b[`fc${s}`], up * 1.5); turn(b[`ft${s}`], up * 0.5 - go * 0.6); }
      else { turn(b[`hl${s}`], rest[2] + up * 1.0); turn(b[`hc${s}`], -up * 0.75); turn(b[`ht${s}`], up * 0.9 - go * 0.6); }
    }
    b.body.position.y = b.body.userData.rest + Math.sin(cycle * TAU * 2) * (m.bob ?? 0.01) * walk;
    turn(b.body, 0, Math.sin(cycle * TAU) * 0.03 * walk, Math.sin(cycle * TAU) * (m.roll ?? 0.025) * walk);
  }
  const feed = graze * (1 - look), [g1, g2, g3] = m.graze ?? [0, 0, 0], bite = Math.sin(t * 2.4) * 0.05 * feed, nod = Math.sin(cycle * TAU * 2) * 0.04 * walk + Math.sin(t * 0.8) * 0.02;
  if (b.neck2) { turn(b.neck1, g1 * feed + nod, side * 0.35 * (1 - feed * 0.6)); turn(b.neck2, g2 * feed, side * 0.35 * (1 - feed * 0.6)); turn(b.head, g3 * feed + bite - nod, side * 0.3); } else { turn(b.neck1, nod, side * 0.45); turn(b.head, (key === 'macaque' || key === 'langur' ? 0.12 * wave(t, 0.9, 1.7) : 0), side * 0.55, 0.12 * wave(t, 0.37, 0.6) * (m.sits && !m.bask ? 1 : 0.3)); }
  turn(b.jaw, m.bask ? 0.05 + 0.3 * clamp(wave(t, 0.25, 0.4) * 2) : Math.max(0, Math.sin(t * 6)) * 0.07 * feed);
  if (key === 'tiger' || key === 'leopard') { b.jaw.rotation.x = 0.62 * call; b.head.rotation.x -= 0.28 * call; b.neck1.rotation.x -= 0.1 * call; }
  // Ears flick on their own. The ears of an elephant fan all the time.
  if (b.earL) for (const [ear, s, d] of [[b.earL, 1, 0], [b.earR, -1, 2.7]]) {
    if (b.trunk1) ear.rotation.y = s * (0.16 + 0.24 * Math.sin(t * 1.5 + d * 0.1) - 0.55 * call);
    else ear.rotation.set(0, -s * 0.2 * look, s * 0.35 * now_and_then(t + d, 4.7, 0.35) * Math.sin(t * 30));
  }
  if (b.trunk1) for (let i = 1; i <= 5; i++) {
    const lift = [-1.0, -0.75, -0.35, -0.1, 0.1][i - 1] * call, eat = [0.1, 0.15, 0.25, 0.5, 0.8][i - 1] * now_and_then(t, 9, 5); // the trunk curls to the mouth
    turn(b[`trunk${i}`], lift + eat + 0.05 * i * Math.sin(t * 0.8 - i * 0.6) * (1 - call), 0, 0.045 * i * Math.sin(t * 0.55 - i * 0.5) * (1 - call));
  }
  if (b.trunk1) b.head.rotation.x -= 0.3 * call;
  const tail = (m.bask ? 0.04 : 0.16) + 0.25 * now_and_then(t + 1, 6.5, 2.2);
  for (let i = 1; b[`tail${i}`]; i++) turn(b[`tail${i}`], a.tail?.[i - 1] ?? 0, m.bask ? 0.05 * Math.sin(t * 0.4 - i) : 0, m.bask ? 0 : tail * 0.7 * Math.sin(t * 2.3 - i * 0.8));
}

function moveBird(a, { t, walk, dist, side, look, call }) {
  const { bone: b, motion: m } = a, cycle = dist / m.stride, n = m.neck;
  for (const [s, offset] of [['L', 0], ['R', 0.5]]) {
    if (!b[`lu${s}`]) continue;
    const p = (((cycle + offset) % 1) + 1) % 1, swing = p > 0.6 ? (p - 0.6) / 0.4 : 0, up = Math.sin(swing * Math.PI) * walk, go = (p > 0.6 ? mix(1, -1, swing) : mix(-1, 1, p / 0.6)) * m.swing * walk;
    turn(b[`lu${s}`], go - up * 0.7); turn(b[`ll${s}`], up * 1.3); turn(b[`lt${s}`], up * 0.8 - go);
  }
  // Fishing birds stand still and then strike. Peafowl peck. Ducks put the head in the water.
  const quiet = 1 - Math.max(walk, look, call), dip = quiet * (m.fishes ? now_and_then(t, 11, 1.6) ** 3 : m.pecks || m.hops ? now_and_then(t, 7, 2.6) * (0.75 + 0.25 * Math.sin(t * 9)) : m.swims ? now_and_then(t, 13, 3.2) : 0);
  const bob = Math.sin(cycle * TAU * 2) * walk;
  for (let i = 1; i <= n; i++) turn(b[`neck${i}`], (dip * (m.swims ? 1.9 : m.fishes ? 1.5 : 2.0)) / n + (i === 1 ? 0.18 : i === n ? -0.18 : 0) * bob + (m.fishes ? 0.05 * Math.sin(t * 0.6 + i * 1.4) : 0), (side * 0.5) / n);
  turn(b.head, dip * 0.35 - 0.3 * call, side * 0.5 + 0.25 * now_and_then(t + 2, 5, 0.9), m.hops ? 0.2 * now_and_then(t, 3.7, 0.8) : 0);
  turn(b.jaw, 0.25 * call);
  turn(b.body, m.swims ? 0.02 * Math.sin(t * 1.6) + dip * 0.12 : dip * (m.fishes || m.swims ? 0.2 : 0.35), 0, m.swims ? 0.035 * Math.sin(t * 1.25) : 0);
  if (m.swims || m.hops) b.body.position.y = b.body.userData.rest + (m.swims ? 0.008 * Math.sin(t * 1.9) : Math.abs(Math.sin(cycle * TAU)) * 0.03 * walk);
  // The open train shakes in short waves.
  if (m.fan) turn(b.tail, 0.06 * Math.sin(t * 0.7), 0.1 * Math.sin(t * 0.5), 0.012 * Math.sin(t * 34) * (0.4 + now_and_then(t, 6, 3)));
  else turn(b.tail, 0, (m.swims ? 0.3 * now_and_then(t, 4.3, 0.8) * Math.sin(t * 26) : 0.04 * Math.sin(t * 0.7)), 0);
}

// A round way on the ground. `at(dist)` gives the place and the turn of an animal that walks there.
export function loop(rx, rz) {
  const n = 48, points = Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * TAU) * rx, Math.sin((i / n) * TAU) * rz]), sums = [0];
  for (let i = 1; i <= n; i++) sums.push(sums[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return (dist) => {
    const all = sums[n], d = ((dist % all) + all) % all, i = Math.max(1, sums.findIndex((s) => s > d)), t = (d - sums[i - 1]) / (sums[i] - sums[i - 1]), a = ((i - 1 + t) / n) * TAU;
    return { x: mix(points[i - 1][0], points[i][0], t), z: mix(points[i - 1][1], points[i][1], t), turn: Math.atan2(-Math.sin(a) * rx, Math.cos(a) * rz) };
  };
}
