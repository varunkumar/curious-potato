// Tools that make animal bodies. A distance function joins the muscles, and a small mesher makes one smooth skin.
// Each body is one skinned mesh with one material: the coat picture also has the face and the small colors.
import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
export const random = (seed) => (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };

// ---- Parts ----
// E is an egg and C is a limb. `k` is how softly the part joins the parts before it.
export const E = (bone, x, y, z, rx, ry, rz, k) => ({ bone, k, egg: true, x, y, z, rx, ry, rz, lo: [x - rx, y - ry, z - rz], hi: [x + rx, y + ry, z + rz] });
export const C = (bone, a, b, ra, rb = ra, k) => ({ bone, k, a, d: b.map((v, i) => v - a[i]), ra, rb, lo: a.map((v, i) => Math.min(v - ra, b[i] - rb)), hi: a.map((v, i) => Math.max(v + ra, b[i] + rb)) });
export const both = (make) => [[1, 'L'], [-1, 'R']].flatMap(([s, side]) => make(s, side));

function one(p, x, y, z) {
  if (p.egg) {
    const a = (x - p.x) / p.rx, b = (y - p.y) / p.ry, c = (z - p.z) / p.rz;
    const l = Math.sqrt(a * a + b * b + c * c), u = a / p.rx, v = b / p.ry, w = c / p.rz, g = Math.sqrt(u * u + v * v + w * w);
    return g < 1e-6 ? -Math.min(p.rx, p.ry, p.rz) : (l * (l - 1)) / g;
  }
  const [bx, by, bz] = p.d, px = x - p.a[0], py = y - p.a[1], pz = z - p.a[2];
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)), u = px - bx * t, v = py - by * t, w = pz - bz * t;
  return Math.sqrt(u * u + v * v + w * w) - mix(p.ra, p.rb, t);
}
const distance = (parts, soft) => (x, y, z) => {
  let d = 9;
  for (const p of parts) {
    const e = one(p, x, y, z), k = p.k ?? soft, h = Math.max(k - Math.abs(d - e), 0) / k;
    d = Math.min(d, e) - h * h * k * 0.25;
  }
  return d;
};
function slope(f, p, e) {
  const d = f(...p), g = [f(p[0] + e, p[1], p[2]) - d, f(p[0], p[1] + e, p[2]) - d, f(p[0], p[1], p[2] + e) - d], l = Math.hypot(...g) || 1;
  return [d, g.map((v) => v / l)];
}

// Surface nets inside one box: a point in each cell that the surface cuts, moved onto the true surface.
// Two boxes with different cells meet without a seam, because the points of both are on the same surface.
function net(all, soft, { cell, lo: from = [-9, -9, -9], hi: to = [9, 9, 9] }) {
  const near = all.filter((p) => p.lo.every((v, i) => v < to[i] + 0.15) && p.hi.every((v, i) => v > from[i] - 0.15));
  if (!near.length) return [];
  const f = distance(near, soft), o = [], n = [];
  for (let i = 0; i < 3; i++) {
    const lo = Math.max(from[i] - cell * 1.5, Math.min(...near.map((p) => p.lo[i])) - cell * 1.7), hi = Math.min(to[i] + cell * 1.5, Math.max(...near.map((p) => p.hi[i])) + cell * 1.7);
    o[i] = lo; n[i] = Math.max(3, Math.ceil((hi - lo) / cell) + 1);
  }
  const at = (i, j, l) => i + n[0] * (j + n[1] * l), values = new Float32Array(n[0] * n[1] * n[2]);
  for (let l = 0; l < n[2]; l++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) values[at(i, j, l)] = f(o[0] + i * cell, o[1] + j * cell, o[2] + l * cell);
  const cells = new Map(), out = [];
  for (let l = 0; l < n[2] - 1; l++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let x = 0, y = 0, z = 0, count = 0;
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) {
      if (a & bit) continue;
      const b = a | bit, va = values[at(i + (a & 1), j + ((a >> 1) & 1), l + (a >> 2))], vb = values[at(i + (b & 1), j + ((b >> 1) & 1), l + (b >> 2))];
      if (va < 0 === vb < 0) continue;
      const t = va / (va - vb);
      x += mix(a & 1, b & 1, t); y += mix((a >> 1) & 1, (b >> 1) & 1, t); z += mix(a >> 2, b >> 2, t); count++;
    }
    if (!count) continue;
    let p = [o[0] + (i + x / count) * cell, o[1] + (j + y / count) * cell, o[2] + (l + z / count) * cell], [d, g] = slope(f, p, cell * 0.1);
    p = p.map((v, q) => v - g[q] * clamp(d, -cell / 2, cell / 2));
    [d, g] = slope(f, p, cell * 0.1);
    cells.set(at(i, j, l), { p, n: g, w: weigh(near, p) });
  }
  const quad = (q, flip) => { if (q.every(Boolean)) for (const c of flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) out.push(q[c]); };
  for (let l = 1; l < n[2] - 1; l++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const inside = values[at(i, j, l)] < 0, c = (a, b, d) => cells.get(at(i - a, j - b, l - d));
    if (inside !== values[at(i + 1, j, l)] < 0) quad([c(0, 1, 1), c(0, 0, 1), c(0, 0, 0), c(0, 1, 0)], !inside);
    if (inside !== values[at(i, j + 1, l)] < 0) quad([c(1, 0, 1), c(1, 0, 0), c(0, 0, 0), c(0, 0, 1)], !inside);
    if (inside !== values[at(i, j, l + 1)] < 0) quad([c(1, 1, 0), c(0, 1, 0), c(0, 0, 0), c(1, 0, 0)], !inside);
  }
  return out;
}
// How much each bone moves a point: the nearest parts win, so the joints bend softly.
function weigh(parts, p) {
  const by = new Map(), ds = parts.map((q) => one(q, ...p)), low = Math.min(...ds);
  parts.forEach((q, i) => { const size = q.egg ? Math.min(q.rx, q.ry, q.rz) : q.ra, w = Math.exp(-(ds[i] - low) / (0.004 + 0.25 * Math.min(size, 0.4))); if (w > 0.06) by.set(q.bone, Math.max(by.get(q.bone) ?? 0, w)); });
  const top = [...by].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((s, [, w]) => s + w, 0);
  return top.map(([bone, w]) => [bone, w / sum]);
}

// ---- Shapes that the skin does not have: horns, ears, feathers ----
let detail = 1; // how round the small shapes are
export function shape(position, normal, uv) {
  const g = new THREE.BufferGeometry();
  for (const [name, data, size] of [['position', position, 3], ['normal', normal, 3], ['uv', uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
  return g;
}
// A round limb through points. `along` goes from 0 to 1, so a chain of bones can bend it.
export function tube(points, radii, sides = 6, steps = 2, wide = 1) {
  sides = Math.max(3, Math.round(sides * detail)); steps = Math.max(1, Math.round(steps * detail - 0.2));
  const line = new THREE.CatmullRomCurve3(points.map((p) => V(...p))), rows = (points.length - 1) * steps, position = [], normal = [], uv = [], index = [], along = [];
  const x = V(), y = V(), ref = V(0.99, 0.1, 0.05).normalize();
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, c = line.getPoint(t), dir = line.getTangent(t), q = t * (radii.length - 1), r = mix(radii[Math.floor(q)], radii[Math.ceil(q)], q % 1);
    y.crossVectors(dir, ref).normalize(); x.crossVectors(y, dir);
    for (let s = 0; s <= sides; s++) {
      const a = (s / sides) * TAU, n = x.clone().multiplyScalar(Math.cos(a) * wide).addScaledVector(y, Math.sin(a));
      position.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); n.normalize(); normal.push(n.x, n.y, n.z); uv.push(s / sides, t); along.push(t);
      if (i < rows && s < sides) { const k = i * (sides + 1) + s, m = k + sides + 1; index.push(k, k + 1, m, k + 1, m + 1, m); }
    }
  }
  const g = shape(position, normal, uv).setIndex(index);
  g.setAttribute('along', new THREE.Float32BufferAttribute(along, 1));
  return g;
}
export const ball = (x, y, z, rx, ry = rx, rz = rx, w = 7, h = 5) => new THREE.SphereGeometry(1, Math.max(3, Math.round(w * detail)), Math.max(2, Math.round(h * detail))).scale(rx, ry, rz).translate(x, y, z);
// A thin leaf with a hollow side: ears and feathers. It starts at `at` and goes along `to`. `face` is the way that the hollow side looks.
// `flat` makes one side only, for a material that shows both.
export function leaf(at, to, face, wide, { cup = 0.25, rows = 5, outline = (t) => Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.14)) ** 0.7, thick = 0.12, bend = 0, col = 5, flat = false } = {}) {
  rows = Math.max(1, Math.round(rows * detail)); if (detail < 0.6) col = 3;
  const o = V(...at), dir = V(...to), f = V(...face).normalize(), l = dir.length(), across = V().crossVectors(dir, f).normalize();
  f.crossVectors(across, dir).normalize();
  const position = [], normal = [], uv = [], index = [];
  for (const back of flat ? [0] : [0, 1]) for (let i = 0; i <= rows; i++) for (let j = 0; j < col; j++) {
    const t = i / rows, s = (j / (col - 1)) * 2 - 1, w = wide * outline(t), depth = cup * wide * (s * s - 1) * outline(t) + bend * l * t * t - back * thick * wide * (1 - s * s) * outline(t);
    const p = o.clone().addScaledVector(dir, t).addScaledVector(across, s * w).addScaledVector(f, depth), n = f.clone().addScaledVector(across, -s * cup * 1.6).normalize().multiplyScalar(back ? -1 : 1);
    position.push(p.x, p.y, p.z); normal.push(n.x, n.y, n.z); uv.push(j / (col - 1), t);
    if (i < rows && j < col - 1) { const k = back * (rows + 1) * col + i * col + j, m = k + col; index.push(...(back ? [k, m, k + 1, k + 1, m, m + 1] : [k, k + 1, m, k + 1, m + 1, m])); }
  }
  return shape(position, normal, uv).setIndex(index);
}

// One plain smooth shape without bones.
export function skin(parts, cell, soft) {
  const list = net(parts, soft, { cell });
  return shape(list.flatMap((v) => v.p), list.flatMap((v) => v.n), list.flatMap(() => [0, 0]));
}

// ---- The body ----
// The coat picture: the side view is above, the front of the face is below on the left, and 8 colors are below on the right.
const SIDE = [0, 0.3125, 1, 1], FACE = [0.004, 0.004, 0.308, 0.308];
export const swatch = (i) => [0.36 + 0.08 * (i % 8), 0.05];
export const within = ([u0, v0, u1, v1], s, t) => [mix(u0, u1, clamp(s, 0.004, 0.996)), mix(v0, v1, clamp(t, 0.004, 0.996))];
// The side view follows the round back and belly, so the marks do not smear there.
const sideUV = ({ side: [z0, z1, y0, y1], mid, lean = 0.5 }) => ([x, y, z]) => within(SIDE, (z - z0) / (z1 - z0), (y - lean * Math.abs(x) * clamp((y - mid) / (0.18 * (y1 - y0)), -1, 1) - y0) / (y1 - y0));

const built = new Map();
// `key` names the body: the second scene that asks for it gets the same shape.
export function body(key, define, low = false) {
  const name = low ? `${key}~` : key;
  if (!built.has(name)) { detail = low ? 0.5 : 0.8; built.set(name, { key, ...assemble(define(), low) }); detail = 1; }
  return built.get(name);
}
// `wrap(p, n, bone)` gives another place in the picture. The birds use it.
// `low` makes a body with fewer triangles for an animal that is far away. The bones are the same.
function assemble(def, low) {
  const { soft = 0.08, regions, eyes = [], extras = [], face, shade = () => 1, fur = [], dot = swatch } = def;
  // Large cells cannot hold a thin leg, so no limb is thinner than the cells allow.
  const least = (low ? 1.12 : 0.7) * Math.min(1, ...regions.map((r) => (r.thin ? r.cell : 1))) * (regions.some((r) => r.thin) ? 1 : 0);
  const parts = def.parts.map((p) => (p.egg ? p : { ...p, ra: Math.max(p.ra, least), rb: Math.max(p.rb, least) }));
  const names = Object.keys(def.bones), out = { position: [], normal: [], uv: [], color: [], skinIndex: [], skinWeight: [] };
  const f = distance(parts, soft), side = def.wrap ?? sideUV(def);
  const push = (p, n, uv, s, w) => {
    out.position.push(...p); out.normal.push(...n); out.uv.push(...uv); out.color.push(s, s, s);
    for (let i = 0; i < 4; i++) { out.skinIndex.push(w[i] ? names.indexOf(w[i][0]) : 0); out.skinWeight.push(w[i]?.[1] ?? 0); }
  };
  const sockets = eyes.map((eye) => {
    let p = [...eye.at], n;
    for (let i = 0; i < 6; i++) { const [d, g] = slope(f, p, 0.002); n = g; p = p.map((v, q) => v - g[q] * d); }
    return { ...eye, p, n };
  });
  const dark = (p) => sockets.reduce((s, e) => s * mix(e.rim ?? 0.3, 1, smooth(e.r * 1.05, e.r * 2, Math.hypot(p[0] - e.p[0], p[1] - e.p[1], p[2] - e.p[2]))), 1);
  const skin = regions.flatMap((r) => net(parts, soft, { ...r, cell: r.cell * (r.thin ? (low ? def.far?.[0] ?? 1.75 : 1) : (def.coarse ?? 1) * (low ? def.far?.[1] ?? 2.3 : 1.3)) }));
  const frontal = face && (([x, y]) => within(FACE, Math.abs(x) / face.x, (y - face.y[0]) / (face.y[1] - face.y[0])));
  const tone = (v) => (0.86 + 0.14 * v.n[1]) * dark(v.p) * shade(v.p, v.n);
  for (let i = 0; i < skin.length; i += 3) {
    const tri = skin.slice(i, i + 3), mid = (key, q) => (tri[0][key][q] + tri[1][key][q] + tri[2][key][q]) / 3;
    const uv = face && mid('p', 2) > face.z && mid('p', 1) > face.y[0] && mid('n', 2) > (face.turn ?? 0.4) ? frontal : side;
    for (const v of tri) push(v.p, v.n, uv(v.p, v.n, tri[0].w[0][0]), tone(v), v.w);
  }
  // Loose hair: thin blades that lie along the skin and break its smooth edge.
  for (const { where, count, long, wide = long * 0.22, flow = [0, -0.75, -0.6], lift = 0.3, seed = 5 } of fur) {
    const r = random(seed * 997), pool = [];
    for (let i = 0; i < skin.length; i += 3) if (where(skin[i].p, skin[i].n)) pool.push(i);
    for (let i = 0; i < count * (low ? 0.25 : 0.8) && pool.length; i++) {
      const v = skin[pool[Math.floor(r(pool.length))] + Math.floor(r(3))], n = V(...v.n), l = long * r(0.6, 1.2), dir = V(...flow).add(V(r(-0.3, 0.3), r(-0.2, 0.2), r(-0.3, 0.3)));
      dir.addScaledVector(n, -dir.dot(n)).normalize().addScaledVector(n, lift);
      const across = V().crossVectors(dir, n).normalize().multiplyScalar(wide), o = V(...v.p).addScaledVector(n, -long * 0.08), tip = o.clone().addScaledVector(dir, l), s = tone(v), uv = side(v.p, v.n, v.w[0][0]);
      for (const [q, m] of [[o.clone().sub(across), 0.92], [tip, 1.08], [o.clone().add(across), 0.92]].reverse()) push([q.x, q.y, q.z], v.n, uv, s * m, v.w);
    }
  }
  const add = (geometry, { bone, chain, paint, tint = 1 }) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry, { position: P, normal: N, uv: U, along } = g.attributes;
    for (let i = 0; i < P.count; i++) {
      const p = [P.getX(i), P.getY(i), P.getZ(i)], n = [N.getX(i), N.getY(i), N.getZ(i)];
      let w = [[bone, 1]];
      if (chain) { const t = along.getX(i) * chain.length - 0.5, k = clamp(Math.floor(t), 0, chain.length - 1), m = clamp(t - k), next = Math.min(k + 1, chain.length - 1); w = next === k ? [[chain[k], 1]] : [[chain[k], 1 - m], [chain[next], m]]; }
      const uv = paint === undefined ? side(p, n, w[0][0]) : typeof paint === 'number' ? dot(paint) : within(paint, U.getX(i), U.getY(i));
      push(p, n, uv, typeof tint === 'function' ? tint(p, n, U.getX(i), U.getY(i)) : tint, w);
    }
  };
  if (!low) for (const { p, n, r, bone = 'head', iris = 1, pupil = 0.62, slit = 1 } of sockets) {
    const at = (far, up, z, s, a, b, t = s) => ball(p[0] + n[0] * r * far, p[1] + n[1] * r * far + r * up, p[2] + n[2] * r * far + r * z, r * s, r * t, r * s, a, b);
    add(at(-0.35, 0, 0, 1, 7, 5), { bone, paint: iris, tint: 0.75 });
    add(at(0.18, 0, 0, pupil, 6, 4, pupil * slit), { bone, paint: iris, tint: 0.03 });
    add(at(0.62, 0.32, 0.22, 0.2, 4, 3), { bone, paint: def.gleam ?? 2 });
  }
  for (const { g, fine, ...how } of extras) if (!low || !fine) add(g, how);
  const geometry = shape(out.position, out.normal, out.uv);
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(out.color, 3));
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(out.skinIndex, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(out.skinWeight, 4));
  geometry.computeBoundingSphere();
  geometry.computeBoundingBox();
  return { geometry, bones: def.bones, motion: def.motion ?? {}, tall: geometry.boundingBox.max.y };
}

// Puts one animal in the scene. `bone` has its joints by name.
export function spawn(made, material) {
  const mesh = new THREE.SkinnedMesh(made.geometry, material), bone = {}, list = [];
  for (const [name, [parent, x, y, z]] of Object.entries(made.bones)) {
    const b = new THREE.Bone(), from = parent ? made.bones[parent].slice(1) : [0, 0, 0];
    b.position.set(x - from[0], y - from[1], z - from[2]);
    (parent ? bone[parent] : mesh).add(b);
    b.userData.rest = b.position.y;
    bone[name] = b; list.push(b);
  }
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(list));
  mesh.boundingSphere = made.geometry.boundingSphere.clone(); // a moving limb must not hide the animal
  mesh.boundingSphere.radius *= 1.3;
  mesh.castShadow = mesh.receiveShadow = true;
  return { mesh, bone, motion: made.motion, key: made.key, tall: made.tall };
}
