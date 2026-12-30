// A forest safari. The jeep stays near the origin and follows a winding track. The forest moves past it.
// The animals of South India come from `animals/`. This file gives each one a place and something to do.
import * as MESHER from 'three';
import { animal, animate, flock, loop, stroll } from '../animals/index.js';
import { C, skin } from '../animals/mesh.js';

const LONG = 96, AHEAD = 72, SEGMENT = 24; // the forest repeats after LONG
const TAU = Math.PI * 2;
const V = (x, y, z) => new MESHER.Vector3(x, y, z);
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const random = (seed) => (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };

// The middle of the track, and the way that it points.
const path = (z) => 2.1 * Math.sin((TAU * z) / LONG) + 0.95 * Math.sin((2 * TAU * z) / LONG + 1);
const bend = (z) => (TAU / LONG) * (2.1 * Math.cos((TAU * z) / LONG) + 1.9 * Math.cos((2 * TAU * z) / LONG + 1));

const POND = { z: -30, off: -8.8, rx: 4.7, rz: 5.6 };
POND.x = path(POND.z) + POND.off;
const pondAt = (x, z) => { const dz = ((((z - POND.z + LONG / 2) % LONG) + LONG) % LONG) - LONG / 2; return Math.hypot((x - POND.x) / POND.rx, dz / POND.rz); };
function height(x, z) {
  const off = Math.abs(x - path(z)), a = (TAU * z) / LONG;
  const soft = 0.45 + 0.3 * Math.sin(3 * a + x * 0.32) + 0.25 * Math.sin(5 * a - x * 0.55 + 2);
  return (smooth(2.8, 9, off) * soft * 1.1 + smooth(12, 32, off) * (3.5 + 2 * Math.sin(2 * a + x * 0.1))) * smooth(1.2, 2, pondAt(x, z));
}

// ---- Shapes ----
function shape(position, normal, uv) {
  const g = new MESHER.BufferGeometry();
  for (const [name, data, size] of [['position', position, 3], ['normal', normal, 3], ['uv', uv, 2]]) g.setAttribute(name, new MESHER.Float32BufferAttribute(data, size));
  return g;
}
// A round limb through points. `radii` has one size for each point.
function tube(points, radii, sides = 6, steps = 2, turns = 1) {
  const list = points.map((p) => V(...p)), line = new MESHER.CatmullRomCurve3(list), rows = (points.length - 1) * steps;
  const position = [], normal = [], uv = [], index = [];
  const x = V(), y = V(), ref = V(0.31, 0.2, 0.93).normalize();
  let far = 0, last = list[0];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, c = line.getPoint(t), dir = line.getTangent(t), q = t * (radii.length - 1), r = mix(radii[Math.floor(q)], radii[Math.ceil(q)], q % 1);
    x.crossVectors(ref, dir).normalize(); y.crossVectors(dir, x);
    far += c.distanceTo(last); last = c;
    for (let s = 0; s <= sides; s++) {
      const a = (s / sides) * TAU, n = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a));
      normal.push(n.x, n.y, n.z); position.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); uv.push((s / sides) * turns, far * 0.5);
      if (i < rows && s < sides) { const k = i * (sides + 1) + s, m = k + sides + 1; index.push(k, k + 1, m, k + 1, m + 1, m); }
    }
  }
  return shape(position, normal, uv).setIndex(index);
}
function lump(rx, ry, rz, seed, rough = 0.18, w = 8, h = 6) {
  const r = random(seed), g = new MESHER.SphereGeometry(1, w, h), p = g.attributes.position, a = r(6), b = r(6);
  for (let i = 0; i < p.count; i++) {
    const v = V().fromBufferAttribute(p, i), s = 1 + rough * (Math.sin(v.x * 3.1 + a) + Math.sin(v.y * 4.3 + b) + Math.sin(v.z * 3.7 + a * b));
    p.setXYZ(i, v.x * rx * s, v.y * ry * s, v.z * rz * s);
  }
  g.computeVertexNormals();
  return g;
}
const egg = (x, y, z, rx, ry = rx, rz = rx, w = rx + ry + rz < 0.16 ? 5 : 8, h = w === 5 ? 4 : 6) => new MESHER.SphereGeometry(1, w, h).scale(rx, ry, rz).translate(x, y, z);
const block = (w, h, d, x, y, z) => new MESHER.BoxGeometry(w, h, d).translate(x, y, z);

// Joins shapes into one. `shade` gives the grey level of a point, so dark folds and pale tops are in the mesh.
const plain = (p, n) => 0.8 + 0.2 * n.y;
function join(list, shade = plain) {
  const out = { position: [], normal: [], uv: [], color: [] }, p = V(), n = V();
  for (const item of list) {
    const g = item.index ? item.toNonIndexed() : item;
    for (let i = 0; i < g.attributes.position.count; i++) {
      p.fromBufferAttribute(g.attributes.position, i); n.fromBufferAttribute(g.attributes.normal, i);
      out.position.push(p.x, p.y, p.z); out.normal.push(n.x, n.y, n.z);
      out.uv.push(g.attributes.uv.getX(i), g.attributes.uv.getY(i));
      const s = shade(p, n); out.color.push(s, s, s);
    }
  }
  const g = shape(out.position, out.normal, out.uv);
  g.setAttribute('color', new MESHER.Float32BufferAttribute(out.color, 3));
  return g;
}
export default function create({ THREE, paint, kit }) {
  const { wrap } = kit;
  const world = new THREE.Group(), rider = new THREE.Group(), others = new THREE.Group(), props = new THREE.Group();
  const mat = (name, color, extra) => { const m = paint.material(name, { color, shine: 0.1, ...extra }); m.vertexColors = true; return m; };
  const mesh = (parent, g, m, x = 0, y = 0, z = 0) => kit.mesh(parent, g.attributes.color ? g : join([g]), m, x, y, z);
  const flat = (m) => { m.castShadow = false; return m; };
  const cut = (m) => { m.alphaTest = 0.5; m.side = THREE.DoubleSide; return m; };
  const place = (z, moved) => wrap(z, moved, LONG, AHEAD);
  const M = {
    ground: mat('ground', 0x8d7f45, { map: 'ground' }), track: cut(mat('track', 0xa5532d, { map: 'track' })), mud: mat('mud', 0x7a4a2c, { shine: 0.45 }),
    bark: mat('bark', 0x86705a, { map: 'bark' }), leaf: mat('leaf', 0x5f7630, { map: 'leaves' }), dry: mat('dry', 0xa08a3a, { map: 'dryleaves' }), bloom: mat('bloom', 0xdd5f16, { map: 'bloom' }),
    gold: mat('grass', 0xcfb260), green: mat('grass2', 0x7f9140), rock: mat('rock', 0x8f857a), mound: mat('mound', 0xa4552f), bamboo: mat('bamboo', 0x9aa548, { shine: 0.4 }),
    dark: mat('dark', 0x17110e, { shine: 0.7 }), ivory: mat('ivory', 0xf0e4c6, { shine: 0.5 }), white: mat('white', 0xf6f3ea), wood: mat('wood', 0x8a6238),
  };

  // ---- Ground and track, in four parts ----
  const segments = [];
  const r = random(41);
  const offs = [-34, -27, -21, -16, -13.5, -12, -10.5, -9, -7.5, -6, -4.5, -3, 0, 3, 4.5, 6, 7.5, 9, 12, 16, 21, 27, 34];
  const land = (columns, z0, rows, y, uvs, hole) => {
    const position = [], normal = [], uv = [], p = [];
    for (let j = 0; j <= rows; j++) for (const off of columns) { const z = z0 + (j * SEGMENT) / rows, x = path(z) + off; p.push([x, height(x, z) + y, z - z0, off]); }
    const w = columns.length;
    for (let j = 0; j < rows; j++) for (let i = 0; i < w - 1; i++) {
      const q = [j * w + i, (j + 1) * w + i, (j + 1) * w + i + 1, j * w + i + 1];
      const mx = (p[q[0]][0] + p[q[2]][0]) / 2, mz = z0 + (p[q[0]][2] + p[q[2]][2]) / 2;
      if (hole && pondAt(mx, mz) < 1.02) continue;
      for (const c of [0, 1, 2, 0, 2, 3]) {
        const [x, h, z, off] = p[q[c]], e = 0.3;
        const n = V(height(x - e, z0 + z) - height(x + e, z0 + z), 2 * e, height(x, z0 + z - e) - height(x, z0 + z + e)).normalize();
        position.push(x, h, z); normal.push(n.x, n.y, n.z); uv.push(...uvs(x, z, off));
      }
    }
    return shape(position, normal, uv);
  };
  const blades = (count, tall, spread, seed) => {
    const q = random(seed), position = [], normal = [];
    for (let i = 0; i < count; i++) {
      const a = q(TAU), b = q(TAU), h = tall * q(0.55, 1), w = 0.035 + tall * 0.02, x = Math.cos(b) * q(spread), z = Math.sin(b) * q(spread), lean = q(0.1, 0.42) * h;
      position.push(x - Math.sin(a) * w, 0, z + Math.cos(a) * w, x + Math.sin(a) * w, 0, z - Math.cos(a) * w, x + Math.cos(a) * lean, h, z + Math.sin(a) * lean);
      if (i % 2) for (let c = 0; c < 3; c++) { const s = position.length - 9 + c; [position[s], position[s + 3]] = [position[s + 3], position[s]]; }
      for (let c = 0; c < 3; c++) normal.push(Math.cos(a) * 0.35, 0.93, Math.sin(a) * 0.35);
    }
    return join([shape(position, normal, new Array(count * 6).fill(0))], (p) => 0.5 + 0.65 * clamp(p.y / tall));
  };
  const tuft = [blades(15, 0.95, 0.24, 3), blades(14, 0.62, 0.26, 9)];
  const spot = new THREE.Object3D(), tint = new THREE.Color();
  const pebble = join([lump(1, 0.6, 0.8, 5, 0.12, 5, 3)]);
  for (let k = 0; k < 4; k++) {
    const g = new THREE.Group(), z0 = k * SEGMENT - AHEAD;
    flat(mesh(g, join([land(offs, z0, 16, 0, (x, z) => [x / 8, -z / 8], true)], (p, n) => 0.55 + 0.45 * n.y), M.ground));
    flat(mesh(g, join([land([-2.5, 0, 2.5], z0, 16, 0.025, (x, z, off) => [off / 5 + 0.5, -z / 12])], () => 1), M.track));
    const scatter = (geometry, material, count, at) => {
      const many = new THREE.InstancedMesh(geometry, material, count);
      for (let i = 0; i < count; i++) {
        const { off, size, shade = r(0.78, 1.12), up = 1 } = at(i), z = r(SEGMENT), x = path(z0 + z) + off;
        spot.position.set(x, height(x, z0 + z), z); spot.rotation.set(0, r(TAU), 0);
        spot.scale.set(size, size * up, size).multiplyScalar(pondAt(x, z0 + z) < 1.22 ? 0.001 : 1);
        spot.updateMatrix(); many.setMatrixAt(i, spot.matrix); many.setColorAt(i, tint.setScalar(shade));
      }
      many.castShadow = many.receiveShadow = true;
      many.computeBoundingSphere();
      g.add(many);
    };
    const side = () => (r() < 0.5 ? -1 : 1);
    scatter(tuft[0], M.gold, 150, (i) => ({ off: side() * (i < 72 ? r(2.5, 4.6) : r(4, 15)), size: r(0.6, 1.15) }));
    scatter(tuft[1], M.green, 100, (i) => (i < 22 ? { off: r(-0.3, 0.3), size: r(0.2, 0.34) } : { off: side() * (i < 75 ? r(2.2, 4) : r(4, 14)), size: r(0.6, 1.2) }));
    scatter(pebble, M.rock, 26, () => ({ off: side() * r(1.9, 6), size: r(0.05, 0.22) }));
    world.add(g);
    segments.push([g, z0]);
  }

  // ---- Plants: one instanced mesh for each kind ----
  const kinds = [], trunks = []; // trunks: what can hide an animal from the binoculars
  // items: [off, z, size, turn]. Each frame moves them with the track.
  const forest = (parts, items, tall = false) => {
    if (tall) for (const [off, z] of items) trunks.push([path(z) + off, z]);
    for (const [geometry, material] of parts) {
      const many = new THREE.InstancedMesh(geometry, material, items.length);
      many.castShadow = many.receiveShadow = true;
      many.frustumCulled = false;
      world.add(many);
      kinds.push([many, items.map(([off, z, size, turn = r(TAU), y = 0]) => {
        const x = path(z) + off;
        spot.position.set(x, height(x, z) + y - 0.05, 0); spot.rotation.set(0, turn, 0); spot.scale.setScalar(size); spot.updateMatrix();
        return { matrix: spot.matrix.clone(), z, side: Math.sign(off), shade: r(0.82, 1.12) };
      })]);
    }
  };
  // A ball of leaves: a dark lump inside, and loose leaves that break its edge.
  const clump = (x, y, z, size, count, seed) => {
    const q = random(seed), position = [], normal = [], uv = [];
    for (let i = 0; i < count; i++) {
      const n = V(q(-1, 1), q(-0.55, 1), q(-1, 1)).normalize(), t = V(q(-1, 1), q(-1, 1), q(-1, 1)).cross(n).normalize(), b = V().crossVectors(n, t);
      const c = n.clone().multiplyScalar(size * q(0.86, 1.12)); c.y *= 0.78;
      const l = size * q(0.3, 0.46), w = l * 0.42, u = q(), v = q();
      const at = (s, k, up) => c.clone().addScaledVector(t, s).addScaledVector(b, k).addScaledVector(n, up);
      const [e, f, g, h] = [at(-l, 0, 0), at(0, -w, l * 0.25), at(l, 0, -l * 0.1), at(0, w, l * 0.25)];
      for (const [o, du, dv] of [[e, 0, 0], [f, 0.1, 0], [g, 0.1, 0.1], [e, 0, 0], [g, 0.1, 0.1], [h, 0, 0.1]]) { position.push(o.x + x, o.y + y, o.z + z); normal.push(n.x, n.y, n.z); uv.push(u + du, v + dv); }
    }
    return [lump(size * 0.95, size * 0.74, size * 0.95, seed + 1, 0.09, 7, 4).translate(x, y, z), shape(position, normal, uv)];
  };
  const tree = (seed, tall, balls, wide, girth = 0.2, count = 19) => {
    const q = random(seed), wood = [], leaves = [], lean = q(-0.4, 0.4);
    wood.push(tube([[0, -0.2, 0], [0.04, 0.5, 0], [lean * 0.5, tall * 0.45, q(-0.2, 0.2)], [lean, tall, 0]], [girth * 1.9, girth * 1.05, girth * 0.8, girth * 0.35], 7, 2, 2));
    for (let i = 0; i < balls; i++) {
      const a = (i / balls) * TAU + q(0.7), d = i ? wide * q(0.6, 1) : 0, from = tall * q(0.42, 0.72), y = tall * (i ? q(0.8, 1.12) : 1.22), x = lean + Math.cos(a) * d, z = Math.sin(a) * d;
      if (i) wood.push(tube([[lean * 0.6, from, 0], [mix(lean, x, 0.55), mix(from, y, 0.4), z * 0.55], [x, y, z]], [girth * 0.55, girth * 0.35, girth * 0.12], 4, 2));
      leaves.push(...clump(x, y, z, wide * q(0.5, 0.72), count, seed * 7 + i));
    }
    return [join(wood), join(leaves, (p, n) => 0.78 + 0.26 * n.y + 0.2 * clamp((p.y - tall * 0.8) / tall * 2))];
  };
  const dead = () => {
    const wood = [tube([[0, -0.2, 0], [0.1, 1.2, 0], [-0.15, 2.6, 0.1], [0.2, 4.4, 0]], [0.34, 0.2, 0.15, 0.03], 7, 2)];
    for (const [y, x, z, u] of [[1.7, 1.1, 0.3, 3], [2.3, -1.2, -0.2, 3.6], [2.9, 0.8, -0.7, 4.2], [3.2, -0.6, 0.7, 4.3]]) wood.push(tube([[0, y, 0], [x * 0.6, mix(y, u, 0.4), z * 0.6], [x, u, z], [x * 1.35, u + 0.5, z * 1.2]], [0.1, 0.07, 0.045, 0.012], 4, 1));
    return join(wood);
  };
  const sal = tree(11, 4.6, 5, 1.5), teak = tree(23, 3.7, 6, 1.7, 0.24), palash = tree(37, 3.2, 6, 1.5, 0.2), fig = tree(53, 4.2, 8, 2.5, 0.42, 22);
  forest([[sal[0], M.bark], [sal[1], M.leaf]], [[-6.4, -20, 1.1], [7.6, -11, 1.15], [-15, -38, 1.5], [9.5, -34, 1.2], [6.6, -45, 1], [-7.4, -50, 1.15], [-9, 5, 1.2], [9.5, 14, 1.2]], true);
  forest([[teak[0], M.bark], [teak[1], M.dry]], [[-7.2, -4, 1.1], [10.5, -4, 1.3], [-12, -12, 1.4], [12, -22, 1.4], [-11, -56, 1.4], [7, -68, 1.1], [-7, 17, 1.05]], true);
  forest([[palash[0], M.bark], [palash[1], M.bloom]], [[6.3, -26, 1.1], [-6.3, -43, 1.1], [-9.5, -66, 1.3], [7.2, 6, 1.05]], true);
  forest([[fig[0], M.bark], [fig[1], M.leaf]], [[-15.5, -24, 1.4], [13, -52, 1.3], [-14, 11, 1.2]], true);
  // Small simple trees fill the forest far from the track.
  const wild = (seed) => [join([tube([[0, -0.3, 0], [0.1, 1.6, 0], [0, 3.4, 0.1]], [0.2, 0.13, 0.08], 4, 1)]), join([...clump(0, 3.7, 0, 1.35, 12, seed), ...clump(0.8, 3, 0.4, 0.9, 8, seed + 5)], (p, n) => 0.72 + 0.25 * n.y)];
  const rows = (first, count) => Array.from({ length: count }, (_, i) => [(i % 2 ? 1 : -1) * r(14.5, 29), -AHEAD + ((i + first) * LONG) / count, r(1, 1.7)]);
  const [w1, w2] = [wild(301), wild(333)];
  forest([[w1[0], M.bark], [w1[1], M.leaf]], rows(0, 20));
  forest([[w2[0], M.bark], [w2[1], M.dry]], rows(0.5, 14));
  forest([[dead(), M.bark]], [[-5.6, -12, 1, 0.4], [5.6, -55, 0.95], [-5.4, -70, 0.9]], true);
  const cane = () => {
    const q = random(77), poles = [], leaves = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + q(0.5), d = q(0.5, 1.5), h = q(3.6, 5.4), at = (t) => [Math.cos(a) * (0.25 + d * t * t), h * (t - 0.12 * t * t), Math.sin(a) * (0.25 + d * t * t)];
      poles.push(tube([at(0), at(0.5), at(1)], [0.06, 0.05, 0.015], 4, 2));
      for (const t of [0.55, 0.75, 0.95]) leaves.push(clump(...at(t), 0.5, 7, i * 9 + t * 100 + 3)[1]);
    }
    return [join(poles), join(leaves, (p, n) => 0.75 + 0.25 * n.y)];
  };
  const [poles, tips] = cane();
  forest([[poles, M.bamboo], [tips, M.leaf]], [[-5.8, 1, 1], [7.4, -17, 1.1], [-6.5, -62, 1.1], [6.2, -37, 0.95], [8.6, -61, 1.1]], true);
  const bush = join(clump(0, 0.35, 0, 0.6, 22, 91).concat(clump(0.5, 0.25, 0.2, 0.4, 14, 95)), (p, n) => 0.6 + 0.25 * n.y + 0.25 * clamp(p.y));
  forest([[bush, M.leaf]], [[-4.6, -8, 1], [4.8, -14, 1.1], [-6, -17, 1.2], [5.2, -31, 1], [8, -28, 1.5], [-5, -47, 1], [4.9, -48, 1.1], [-4.8, -65, 1.2], [5, -1, 1], [-5, 10, 1.1], [5.4, 18, 1.2]]);
  forest([[bush, M.dry]], [[4.4, -22, 0.7], [-4.2, -41, 0.7], [6, -7, 0.9], [-5.6, -54, 0.9], [4.6, -64, 0.8], [-4.4, 4, 0.7]]);
  const mound = join([skin([C('', [0, 0, 0], [0.05, 1.5, 0], 0.42, 0.1), C('', [0.35, 0, 0.1], [0.42, 0.95, 0.12], 0.3, 0.08), C('', [-0.3, 0, 0.15], [-0.36, 1.15, 0.1], 0.28, 0.07), C('', [0, 0, -0.35], [-0.08, 0.8, -0.42], 0.3, 0.08), C('', [0.1, 0, 0.4], [0.14, 0.6, 0.45], 0.26, 0.08)], 0.2, 0.1)], (p, n) => 0.75 + 0.2 * n.y + 0.12 * Math.sin(p.y * 17 + p.x * 6));
  forest([[mound, M.mound]], [[3.9, -10, 0.95], [-4.4, -52, 1.15], [4.8, -41, 1.2], [-4.3, -2, 0.8], [5, 12, 1]]);
  const stones = join([lump(0.75, 0.5, 0.6, 3), lump(0.45, 0.32, 0.4, 8).translate(0.75, -0.05, 0.3), lump(0.3, 0.22, 0.3, 12).translate(-0.6, -0.08, 0.5)], (p, n) => 0.65 + 0.35 * n.y);
  forest([[stones, M.rock]], [[-3.9, -14, 0.8], [9.5, -26, 1.3], [-4.6, -34, 0.9], [-12, -45, 2], [4, -58, 0.9], [9, -44, 2], [-3.9, 7, 0.8], [4, 3, 0.6]]);
  const log = [join([tube([[-1.5, 0.22, 0], [0, 0.26, 0.1], [1.5, 0.2, -0.05]], [0.26, 0.23, 0.18], 8, 2, 2), tube([[0.3, 0.3, 0.1], [0.5, 0.7, 0.3], [0.45, 1, 0.45]], [0.09, 0.06, 0.02], 5, 1)]), join([egg(-1.5, 0.22, 0, 0.03, 0.25, 0.25, 10, 6), ...[-0.8, -0.5, 0.7].map((x) => egg(x, 0.3, 0.27, 0.13, 0.03, 0.1))])];
  forest([[log[0], M.bark], [log[1], M.ivory]], [[4.4, -4.5, 1, 1.2], [-4.6, -24, 0.9, 1.4], [4.7, -36, 1.1, 1.9], [-4.8, -59, 1, 0.5]]);

  // Misty hills stay around the jeep. The fog makes each row paler.
  const far = new THREE.Group();
  [[31, 5.5, 0x55683a, 1], [40, 10, 0x4f6a52, 4], [49, 16, 0x57707a, 7]].forEach(([radius, tall, color, seed], row) => {
    const position = [], normal = [], n = 72;
    const at = (i, t) => { const a = (i / n) * TAU, h = tall * (0.55 + 0.27 * Math.sin(a * 3 + seed) + 0.18 * Math.sin(a * 7 + seed * 2)) + 0.35 * Math.sin(i * 2.4 + seed); const d = radius + t * 5; return [Math.cos(a) * d, t ? h : -3, Math.sin(a) * d]; };
    for (let i = 0; i < n; i++) for (const [q, t] of [[i, 0], [i, 1], [i + 1, 1], [i, 0], [i + 1, 1], [i + 1, 0]]) { const p = at(q, t); position.push(...p); const v = V(-p[0], radius * 0.7, -p[2]).normalize(); normal.push(v.x, v.y, v.z); }
    const m = flat(mesh(far, join([shape(position, normal, new Array(n * 12).fill(0))], (p) => 0.75 + 0.03 * p.y), mat(`hill${row}`, color)));
    m.receiveShadow = false;
  });
  world.add(far);

  // ---- The waterhole. Upside-down copies under the clear water make the reflection. ----
  const pond = new THREE.Group(), under = new THREE.Group();
  const shore = [], sn = [];
  const rim = (i, t) => { const a = (i / 40) * TAU, s = mix(0.84 + 0.05 * Math.sin(a * 5) + 0.04 * Math.sin(a * 3 + 1), 1.42, t); return [Math.cos(a) * POND.rx * s, t ? -0.02 : -0.13, Math.sin(a) * POND.rz * s]; };
  const middle = (i) => { const p = rim(i, 0.4); p[1] = 0.1; return p; };
  for (let i = 0; i < 40; i++) for (const [a, b] of [[(q) => rim(q, 0), middle], [middle, (q) => rim(q, 1)]]) for (const p of [a(i), b(i + 1), b(i), a(i), a(i + 1), b(i + 1)]) { shore.push(...p); sn.push(0, 1, 0); }
  flat(mesh(pond, join([shape(shore, sn, new Array((shore.length / 3) * 2).fill(0))], (p) => (p.y < 0 ? 0.6 : 1)), M.mud));
  const water = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(POND.rx * 1.02, 1, POND.rz * 1.02);
  const surface = flat(mesh(pond, join([water], () => 1), mat('water', 0x6d8a83, { map: 'water', opacity: 0.5, shine: 0.9 }), 0, -0.05, 0));
  surface.receiveShadow = false;
  under.scale.y = -1; under.position.y = -0.1;
  for (const [part, m] of [[sal[0], M.bark], [sal[1], M.leaf]]) for (const [x, z] of [[-5.9, -4], [-6.2, 3]]) flat(mesh(under, part, m, x, 0, z));
  pond.add(under);
  pond.position.x = POND.x;
  const pads = [];
  for (let i = 0; i < 16; i++) { const a = r(TAU), d = r(0.35, 0.72), size = r(0.14, 0.3); pads.push(new THREE.CircleGeometry(size, 9, 0.3, 5.6).rotateX(-Math.PI / 2).rotateY(r(6)).translate(Math.cos(a) * d * POND.rx, -0.03, Math.sin(a) * d * POND.rz)); }
  flat(mesh(pond, join(pads), M.green));
  world.add(pond);

  // A wooden watch tower, and a park sign.
  const fixed = [];
  const stand = (parent, g, off, z, turn = 0) => { g.position.x = path(z) + off; g.position.y = height(g.position.x, z); g.rotation.y = turn; parent.add(g); fixed.push([g, z, Math.sign(off)]); return g; };
  const tower = new THREE.Group(), beams = [];
  for (const x of [-1, 1]) for (const z of [-1, 1]) beams.push(tube([[x * 1.15, -0.2, z * 1.15], [x * 0.85, 4.6, z * 0.85]], [0.09, 0.07], 5, 1));
  for (const s of [-1, 1]) beams.push(tube([[-1.1, 0.4, s * 1.1], [0.95, 2.8, s * 0.95]], [0.05, 0.05], 4, 1), tube([[s * 1.1, 0.4, 1.1], [s * 0.95, 2.8, -0.95]], [0.05, 0.05], 4, 1), block(2.1, 0.07, 0.07, 0, 3.7, s), block(0.07, 0.07, 2.1, s, 3.7, 0), tube([[1.25 + s * 0.02, 0, s * 0.22], [1, 3, s * 0.22]], [0.04, 0.04], 4, 1));
  for (let i = 0; i < 7; i++) beams.push(block(0.28, 0.07, 2.2, i * 0.31 - 0.93, 3, 0), block(0.05, 0.05, 0.5, 1.24 - i * 0.035, 0.35 + i * 0.4, 0));
  mesh(tower, join(beams), M.wood);
  mesh(tower, join([new THREE.ConeGeometry(1.9, 1.1, 4, 1).rotateY(Math.PI / 4).translate(0, 5.05, 0), new THREE.ConeGeometry(1.4, 0.9, 4, 1).rotateY(Math.PI / 4).translate(0, 5.4, 0)]), M.gold);
  stand(world, tower, 8.4, -72);
  const badge = mat('badge', 0x2f5a36, { map: 'badge' });
  const post = new THREE.Group();
  mesh(post, join([block(0.12, 1.5, 0.12, -0.5, 0.7, 0), block(0.12, 1.5, 0.12, 0.5, 0.7, 0), block(1.3, 0.9, 0.07, 0, 1.25, 0), block(1.5, 0.07, 0.26, 0, 1.76, 0)]), M.wood);
  mesh(post, new THREE.PlaneGeometry(0.76, 0.76), badge, 0, 1.25, 0.045);
  stand(world, post, 3.3, -16, -0.25);

  // ---- Animals. Each one looks along +z. ----
  const animals = [];
  const both = (make) => [-1, 1].flatMap((s) => make(s));
  // `turn` 0 looks back at the jeep that comes near. Extras: y, graze, call (what wakes it), pose, and way: [rx, rz, speed] of a round walk.
  const settle = (kind, off, z, turn, size, { y, way, phase = r(9), parent = others, ...extra } = {}) => {
    const a = animal(paint, kind), x = path(z) + off;
    a.mesh.position.set(x, y ?? height(x, z), 0); a.mesh.rotation.y = turn; a.mesh.scale.setScalar(size);
    parent.add(a.mesh);
    animals.push(Object.assign(a, { x, z, turn, phase, fixedY: y, side: Math.sign(off), home: parent, way: way && loop(way[0], way[1]), pace: way?.[2] }, extra));
    return a;
  };
  const nearPond = (dx) => POND.off + dx;
  settle('elephant', nearPond(-4.4), -34, 1.15, 1.05, { y: 0 });
  settle('elephant', 7.5, -21.6, 0, 1, { way: [1.6, 2.4, 0.55] });
  settle('calf', nearPond(1.6), -37.4, 0.75, 0.5, { y: 0.02 });
  { // the first elephant again, upside down in the water
    const copy = new THREE.Group();
    copy.scale.y = -1; copy.position.set(POND.x, -0.1, 0);
    const twin = settle('elephant', 0, -34, 1.15, 1.05, { parent: copy, phase: animals[0].phase, still: true });
    twin.mesh.position.set(-4.4, 0, -4); twin.mesh.castShadow = false; twin.far(true);
    others.add(copy); fixed.push([copy, POND.z, -1]);
  }
  settle('stag', 4.3, -7.5, -0.9, 1.05);
  settle('chital', 5.7, -9.5, -2.1, 0.95, { graze: 1 });
  settle('chital', 3.9, -46, -1.3, 0.95, { graze: 1 });
  settle('chital', 5.9, -44.6, -0.6, 0.9);
  settle('sambar', -4.3, 13, 1.2, 1.35);
  settle('tiger', -3.7, -55.8, 0, 1.25, { way: [0.95, 2, 0.6], look: 0.45 });
  settle('gaur', 5.6, -63, -0.95, 1.05, { graze: 0.3 });
  settle('gaur', 7.6, -65.5, -1.9, 0.92, { graze: 1 });
  settle('bear', 3.3, -41.2, 1.37, 1.05, { graze: 0.9 });
  const pack = loop(0.85, 2);
  for (const lag of [0, 2.7, 5.6]) Object.assign(settle('dhole', -3.5, -20.3, 0, 1.15, { way: [1, 1, 0.8], phase: 3 }), { way: (d) => pack(d - lag), twitch: lag * 5 });
  settle('mugger', nearPond(3.7), -25.6, 2.2, 1.2, { y: 0.02 });
  settle('peacock', -3.5, -10, 0.9, 1.05);
  settle('dancer', 3.7, -51, -0.45, 1.05);
  settle('peahen', 3.1, -53, 2.6, 0.95);
  settle('egret', nearPond(2.2), -33.5, 1.4, 1, { y: -0.12 });
  settle('stork', nearPond(-0.8), -26.4, 0.6, 1.15, { y: -0.12 });
  settle('stork', nearPond(-1.9), -27.6, 1.7, 1.1, { y: -0.12 });
  settle('hornbill', -4.47, -12.15, 0.8, 1.1, { y: height(path(-12) - 4.47, -12) + 2.96 }); // on the dead tree
  // A big tree with a bough over the grass. The leopard rests there, and langurs sit on a second one.
  const perch = join([tube([[0, -0.3, 0], [0, 1.2, 0.1], [-0.1, 2.8, 0], [-0.3, 5, 0.2]], [0.75, 0.42, 0.38, 0.2], 9, 2, 3), tube([[0, 2.2, 0], [0.9, 2.75, 0], [2, 2.85, 0], [3.2, 3.2, 0.1]], [0.26, 0.2, 0.16, 0.05], 7, 2), tube([[-0.1, 3, 0], [-1, 3.9, 0.3], [-1.7, 4.8, 0.4]], [0.2, 0.14, 0.05], 5, 2)]);
  const crown = join([...clump(-0.3, 5.6, 0.2, 1.5, 34, 201), ...clump(-1.8, 5, 0.5, 1.2, 26, 207), ...clump(1.2, 5.5, -0.6, 1.2, 26, 213), ...clump(3.3, 3.75, -0.2, 0.75, 18, 219)], (p, n) => 0.8 + 0.28 * n.y);
  forest([[perch, M.bark], [crown, M.leaf]], [[-6.6, -17, 1, 0], [6.7, -31, 0.95, Math.PI]], true);
  const bough = (off, z, d, y) => { const x = path(z) + off; return { y: height(x, z) - 0.05 + y, d }; };
  settle('leopard', -5.1, -17, Math.PI / 2, 1.05, { y: bough(-6.6, -17, 0, 2.42).y, look: 0.6, tail: [-0.8, -0.35, 0.1, 0.4], rest: { fL: [-0.1, 0.34, 0.25], fR: [0.2, 0.34, 0.1], hL: [0.25, 0.36, -0.15], hR: [0.1, 0.36, 0.1] } });
  for (const [d, y, turn] of [[1.2, 2.76, -0.5], [2.1, 2.81, 0.2]]) settle('langur', 6.7 - d, -31, turn, 1.15, { y: bough(6.7, -31, 0, y).y });
  settle('macaque', 3.6, -27, -0.8, 1.1);
  settle('macaque', 4.2, -27.5, -1.5, 0.75);
  settle('macaque', -3.9, 7, 0.7, 1.1, { y: height(path(7) - 3.9, 7) + 0.35 });

  // Butterflies are flat wings. A change of height makes them flap.
  const wings = (span, deep, material, count) => {
    const p = [], n = [];
    for (const s of [-1, 1]) for (const [x, y, z] of [[0, 0, -deep], [0, 0, deep], [s * span * 0.5, 0.22 * span, -deep * 0.4], [0, 0, deep], [s * span * 0.5, 0.22 * span, deep * 0.7], [s * span * 0.5, 0.22 * span, -deep * 0.4], [s * span * 0.5, 0.22 * span, -deep * 0.4], [s * span * 0.5, 0.22 * span, deep * 0.7], [s * span, 0.1 * span, deep * 0.9]]) { p.push(x, y, z); n.push(0, 1, 0); }
    const g = join([shape(p, n, new Array(36).fill(0)), egg(0, 0, 0, deep * 0.45, deep * 0.4, deep * 1.7, 6, 5)]);
    const many = new THREE.InstancedMesh(g, material, count);
    many.frustumCulled = false;
    others.add(many);
    return many;
  };
  const doubled = (m) => { m.side = THREE.DoubleSide; return m; };
  const flies = wings(0.1, 0.05, doubled(mat('fly', 0xf2a026)), 14);
  const egrets = flock(paint, others, 'egret', 6), parrots = flock(paint, others, 'parakeet', 7), hornbills = flock(paint, others, 'hornbill', 2);

  // ---- The jeep. It faces -z. ----
  const olive = mat('olive', 0x5d6b3a, { shine: 0.55 }), trim = mat('trim', 0x2a2c26, { shine: 0.4 }), steel = mat('steel', 0xb9bbb2, { shine: 0.75 }), hidey = mat('seat', 0x9a5f34, { shine: 0.35 }), tyre = mat('tyre', 0x1c1b1a);
  const lamp = mat('lamp', 0xfff2b8, { glow: 2.4, shine: 0.8 }), tail = mat('tail', 0xe03a2c, { glow: 1.6 }), sand = mat('sand', 0xd8c391, { shine: 0.4 });
  // A side view (z, y) that becomes a plate with a width.
  const plate = (points, width, x) => {
    const s = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
    return new THREE.ExtrudeGeometry(s, { depth: width, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2, curveSegments: 8 }).rotateY(-Math.PI / 2).translate(x + width / 2, 0, 0);
  };
  const arch = (z, y, size) => Array.from({ length: 9 }, (_, i) => { const a = Math.PI - (i / 8) * Math.PI; return [z + Math.cos(a) * size, y + Math.sin(a) * size]; });
  const body = [plate([[-1.5, 0.52], [-1.52, 0.9], [-1.42, 0.98], [-0.5, 1.06], [-0.5, 0.5]], 1.0, 0), block(1.42, 0.08, 2.0, 0, 0.5, 0.5), plate([[1.44, 0.46], [1.5, 0.46], [1.5, 1.08], [1.44, 1.08]], 1.44, 0)];
  for (const s of [-1, 1]) {
    body.push(plate([[-0.52, 0.46], [-0.52, 1.06], [-0.32, 1.06], [-0.18, 0.8], [0.32, 0.8], [0.46, 1.1], [1.5, 1.1], [1.5, 0.52], ...arch(1.0, 0.42, 0.46).reverse(), [0.5, 0.46]], 0.05, s * 0.73));
    body.push(plate([...arch(-1.05, 0.42, 0.52), ...arch(-1.05, 0.42, 0.45).reverse()], 0.36, s * 0.7), plate([[-0.6, 0.46], [-0.6, 0.5], [0.5, 0.5], [0.5, 0.46]], 0.2, s * 0.82), plate([...arch(1.0, 0.42, 0.5), ...arch(1.0, 0.42, 0.45).reverse()], 0.14, s * 0.79));
  }
  mesh(rider, join(body), olive);
  const bars = [];
  for (const s of [-1, 1]) {
    bars.push(tube([[s * 0.66, 1.06, -0.5], [s * 0.62, 1.5, -0.42]], [0.03, 0.03], 6, 1), tube([[s * 0.34, 0.45, -1.62], [s * 0.34, 0.95, -1.68], [s * 0.3, 1.02, -1.6]], [0.035, 0.035, 0.035], 6, 2), tube([[s * 0.68, 1.1, 0.5], [s * 0.67, 1.45, 0.56], [s * 0.68, 1.42, 1.3], [s * 0.68, 1.1, 1.44]], [0.03, 0.03], 6, 2));
    bars.push(tube([[s * 0.8, 1.08, -0.42], [s * 0.93, 1.2, -0.46]], [0.015, 0.015], 4, 1), egg(s * 0.95, 1.25, -0.46, 0.08, 0.1, 0.025));
  }
  bars.push(tube([[-0.62, 1.5, -0.42], [0.62, 1.5, -0.42]], [0.03, 0.03], 6, 1), block(1.66, 0.14, 0.1, 0, 0.5, -1.62), block(1.5, 0.12, 0.08, 0, 0.5, 1.58), tube([[-0.36, 0.94, -1.68], [0.36, 0.94, -1.68]], [0.03, 0.03], 6, 1), block(0.84, 0.34, 0.03, 0, 0.75, -1.53), tube([[0.55, 1.0, -0.7], [0.58, 2.3, -0.62]], [0.012, 0.005], 4, 1));
  bars.push(new THREE.TorusGeometry(0.17, 0.022, 6, 16).rotateX(-1.1).translate(0, 1.16, -0.62));
  mesh(rider, join(bars), trim);
  const shiny = [...Array(6)].map((_, i) => block(0.05, 0.28, 0.02, i * 0.12 - 0.3, 0.75, -1.555));
  for (const s of [-1, 1]) shiny.push(new THREE.TorusGeometry(0.115, 0.02, 6, 16).translate(s * 0.52, 0.78, -1.55), block(0.12, 0.03, 0.05, s * 0.4, 1.06, -0.85));
  mesh(rider, join(shiny), steel);
  mesh(rider, join([egg(-0.52, 0.78, -1.53, 0.1, 0.1, 0.05), egg(0.52, 0.78, -1.53, 0.1, 0.1, 0.05), egg(-0.24, 1.08, -1.6, 0.07, 0.07, 0.04), egg(0.24, 1.08, -1.6, 0.07, 0.07, 0.04)]), lamp);
  mesh(rider, join(both((s) => [block(0.1, 0.14, 0.03, s * 0.62, 0.86, 1.53)])), tail);
  const round = (w, h, d, x, y, z) => egg(x, y, z, w, h, d, 10, 6);
  mesh(rider, join([round(0.52, 0.12, 0.34, 0, 0.72, 0.02), round(0.5, 0.3, 0.09, 0, 0.95, 0.36), round(0.62, 0.1, 0.26, 0, 0.98, 1.0), round(0.62, 0.22, 0.07, 0, 1.18, 1.27)]), hidey);
  // Load: a jerry can, a rolled mat, a rope, a box and a hat of a guest.
  mesh(rider, join([tube([[-0.5, 1.08, -1.0], [0.1, 1.09, -1.0]], [0.075, 0.075], 8, 1), egg(-0.5, 1.08, -1, 0.02, 0.07, 0.07), egg(0.1, 1.09, -1, 0.02, 0.07, 0.07), round(0.17, 0.02, 0.17, 0.35, 1.09, 0.95), round(0.09, 0.09, 0.09, 0.35, 1.13, 0.95), block(0.34, 0.2, 0.26, -0.36, 1.15, 0.92)]), sand);
  mesh(rider, join([block(0.14, 0.38, 0.28, 0.84, 0.78, 0.18), block(0.05, 0.05, 0.12, 0.84, 1.0, 0.18)]), mat('can', 0xb8432c, { shine: 0.5 }));
  for (const s of [-1, 1]) flat(mesh(rider, new THREE.CircleGeometry(0.15, 24).rotateY((s * Math.PI) / 2), badge, s * 0.785, 0.93, 0.68));
  mesh(rider, new THREE.PlaneGeometry(0.98, 0.36), mat('screen', 0xcfe0dc, { opacity: 0.22, shine: 0.9 }), 0, 1.28, -0.46).castShadow = false;
  const tread = [new THREE.TorusGeometry(0.29, 0.125, 8, 22).rotateY(Math.PI / 2)], rims = [new THREE.CylinderGeometry(0.19, 0.19, 0.2, 14).rotateZ(Math.PI / 2), egg(0, 0, 0, 0.13, 0.07, 0.07)];
  for (let i = 0; i < 16; i++) tread.push(block(0.23, 0.05, 0.05, 0, 0.405, 0).rotateX((i / 16) * TAU));
  for (let i = 0; i < 5; i++) rims.push(block(0.22, 0.07, 0.04, 0, 0.12, 0).rotateX((i / 5) * TAU));
  const [rubber, disc] = [join(tread), join(rims)];
  const spots = [[-0.72, -1.05], [0.72, -1.05], [-0.72, 1.0], [0.72, 1.0]];
  const wheels = spots.map(([x, z]) => { const w = mesh(rider, rubber, tyre, x, 0.42, z); mesh(w, disc, sand); return w; });
  const spare = mesh(rider, rubber, tyre, 0.3, 0.86, 1.66);
  spare.rotation.y = Math.PI / 2; spare.scale.setScalar(0.85); mesh(spare, disc, sand);

  // ---- Giant objects for the miniature style ----
  const glass = new THREE.Group();
  mesh(glass, new THREE.LatheGeometry([[0, 0], [0.75, 0], [0.8, 0.3], [0.72, 0.7], [1.0, 2.4], [0.93, 2.4], [0.66, 0.7], [0, 0.6]].map(([x, y]) => new THREE.Vector2(x, y)), 28), mat('glass', 0xd9ecea, { opacity: 0.4, shine: 0.9 }));
  mesh(glass, new THREE.CylinderGeometry(0.88, 0.66, 1.3, 24), mat('tea', 0xb06a2e, { shine: 0.6 }), 0, 1.35, 0);
  stand(props, glass, -4.6, -13);
  const pencil = new THREE.Group();
  mesh(pencil, join([new THREE.CylinderGeometry(0.24, 0.24, 4.4, 6)]), mat('pencil', 0xe2b13a, { shine: 0.5 })); mesh(pencil, join([new THREE.ConeGeometry(0.24, 0.7, 6).translate(0, 2.55, 0)]), M.ivory); mesh(pencil, egg(0, 2.85, 0, 0.07, 0.12, 0.07), M.dark);
  pencil.rotation.set(Math.PI / 2, 0, 0.5);
  const lying = new THREE.Group(); lying.add(pencil); pencil.position.y = 0.3;
  stand(props, lying, 4.9, -5, 0.3);
  const matches = new THREE.Group();
  mesh(matches, join([block(2.2, 0.7, 1.4, 0, 0.4, 0)]), mat('box', 0xc23b2e)); mesh(matches, new THREE.PlaneGeometry(1.2, 1.2).rotateX(-Math.PI / 2), badge, 0, 0.76, 0);
  stand(props, matches, 4.8, -26, -0.5);

  // ---- Actions ----
  let now = 0, still = false, scope = false, aim = null;
  const pressed = { call: -99, roar: -99, trumpet: -99 }, held = {};
  const press = (key) => { pressed[key] = now; held[key] = !held[key]; };
  // 0 to 1 and back to 0. With reduced motion the pose changes at once, and a second press puts it back.
  const level = (key, hold) => (still ? Number(!!held[key]) : smooth(0, 0.5, now - pressed[key]) * (1 - smooth(hold, hold + 0.8, now - pressed[key])));
  const views = {};
  const usual = {
    chase: { position: [0.5, 3.15, 6], target: [0, 1.3, -3], fov: 52 },
    side: { position: [6.6, 2.1, -0.6], target: [0, 1.3, -0.5], fov: 44 },
    low: { position: [1.9, 0.75, -4.4], target: [0, 1.25, 0], fov: 56 },
  };
  Object.assign(views, usual);
  const labels = [['Tiger', 0, 0, 0], ['Elephant herd', 0, 0, 0], ['Leopard', 0, 0, 0], ['Waterhole', 0, 0, 0]];
  const seen = { Tiger: 'tiger', 'Elephant herd': 'elephant', Leopard: 'leopard' };
  // Binoculars: the camera finds an animal and stays on it until it is behind the jeep.
  // True when a trunk stands on the line from the jeep to the animal.
  const blocked = (a, moved) => {
    const x0 = rider.position.x, dx = a.mesh.position.x - x0, dz = a.mesh.position.z, long = dx * dx + dz * dz;
    return a.kind !== 'leopard' && trunks.some(([x, z]) => {
      const tx = x - x0, tz = place(z, moved), t = (tx * dx + tz * dz) / long;
      return t > 0.05 && t < 0.93 && Math.hypot(tx - dx * t, tz - dz * t) < 1;
    });
  };
  const nearest = (lo, hi, wantLeft, moved) => animals.filter((a) => !blocked(a, moved) && !a.still && !['egret', 'stork'].includes(a.kind) && a.at.z > lo && a.at.z < hi && (!wantLeft || a.at.x < -1)).sort((a, b) => b.at.z - a.at.z)[0];
  let chosen = {};
  function look(key, lo, hi, position, wantLeft, rest, dt, moved) {
    const old = chosen[key];
    const before = aim[key];
    if (!old || old.at.z > hi || old.at.z < lo - 2 || blocked(old, moved)) chosen[key] = nearest(lo, hi, wantLeft, moved);
    const a = chosen[key], goal = a?.at ?? V(...rest), far = goal.distanceTo(V(...position));
    const view = (aim[key] ??= { at: goal.clone(), slide: V(), fov: 20 });
    // The view slides to a new animal, and then it stays on it without a delay.
    if (before && a !== old) view.slide.copy(view.at).sub(goal);
    view.slide.multiplyScalar(still ? 0 : Math.exp(-dt * 3));
    view.at.copy(goal).add(view.slide);
    const fit = a ? clamp((((a.kind === 'mugger' ? 7 : 2.6) * a.tall * a.mesh.scale.x) / far) * (180 / Math.PI), 9, 34) : 24; // a small bird fills the view like an elephant
    view.fov = mix(fit, view.fov, still ? 0 : Math.exp(-dt * 3));
    views[key] = { position, target: view.at.toArray(), fov: view.fov };
  }

  function update({ time, dt = 0, moved, camera }) {
    now = time; still = dt === 0;
    const here = -moved, x = path(here), heading = Math.atan(bend(here));
    rider.position.x = x; rider.rotation.y = heading;
    far.position.x = x;
    const hidden = (side) => side && Math.abs(camera.x) > 3.5 && Math.sign(camera.x) === side;
    for (const [g, z] of segments) { const at = place(z + SEGMENT / 2, moved); g.position.z = at - SEGMENT / 2; g.visible = at < 14 + SEGMENT / 2; }
    const back = camera.z > 4 && Math.abs(camera.x) < 3 ? camera.z + 4 : 17; // what is behind the camera is not drawn
    for (const [many, items] of kinds) {
      let n = 0; // only the plants between the fog and the back of the jeep
      for (const { matrix, z, side, shade } of items) { const at = place(z, moved); if (at < -52 || at > back || hidden(side)) continue; matrix.elements[14] = at; many.setColorAt(n, tint.setScalar(shade)); many.setMatrixAt(n++, matrix); }
      many.count = n;
      if (many.instanceColor) many.instanceColor.needsUpdate = true;
      many.instanceMatrix.needsUpdate = true;
    }
    for (const [g, z, side] of fixed) { g.position.z = place(z, moved); g.visible = !hidden(side); }
    pond.position.z = place(POND.z, moved);
    surface.position.y = -0.05 + Math.sin(time * 0.8) * 0.006;
    for (const w of wheels) w.rotation.x = -moved / 0.42;

    const call = level('call', 4), roar = level('roar', 2.4), trumpet = level('trumpet', 3), alert = Math.max(call, roar);
    for (const a of animals) {
      const { mesh: g, kind } = a, t = time + a.phase, { dist, walk } = a.way ? stroll(t, a.pace) : { dist: 0, walk: 0 };
      let { x: gx, z, turn: way } = a;
      if (a.way) { const p = a.way(dist); gx += p.x; z += p.z; way = p.turn; g.rotation.y = way; g.position.x = gx; g.position.y = height(gx, z); }
      const gz = place(z, moved);
      if (!a.still) { g.position.z = gz; a.far(gz < -3 - 3.5 * a.tall * g.scale.x && !(scope && Object.values(chosen).includes(a))); }
      a.at ??= V();
      a.at.set((gx - x) * Math.cos(heading) - gz * Math.sin(heading), g.position.y + a.tall * g.scale.x * 0.62, (gx - x) * Math.sin(heading) + gz * Math.cos(heading));
      if (!a.show(!hidden(a.side) && gz > -46 && gz < 14, a.home)) continue;
      const toJeep = Math.atan2(x - gx, -gz) - way, yaw = clamp(Math.atan2(Math.sin(toJeep), Math.cos(toJeep)), -1.15, 1.15);
      const wake = kind === 'tiger' ? roar : a.bone.trunk1 ? trumpet : call;
      animate(a, { t: t + (a.twitch ?? 0), walk, dist, yaw, look: Math.max(a.look ?? 0, alert), graze: a.graze ?? 0, call: wake });
    }

    for (let i = 0; i < 6; i++) { const row = Math.ceil(i / 2) * (i % 2 ? 1 : -1), a = time * 0.16; egrets.fly(i, x + Math.sin(a) * 9 + row * 1.1, 8 + Math.sin(a * 2) + Math.abs(row) * 0.1, -20 + Math.cos(a) * 5 + Math.abs(row) * 0.9, Math.atan2(Math.cos(a) * 9, -Math.sin(a) * 5), { time, bank: 0.18, size: 1.25 }); }
    for (let i = 0; i < 2; i++) { const t = ((time * 0.035 + i * 0.05) % 1) * 2 - 1; hornbills.fly(i, x + t * 30, 6.6 + i * 0.9 + Math.sin(time * 0.6 + i) * 0.4, -24 - i * 2.5, Math.PI / 2 + 0.15, { time, amp: 0.1 + 0.4 * smooth(-0.2, 0.5, Math.sin(time * 0.9 + i)), size: 1.4 }); }
    // Parakeets cross the track. A roar sends all of them up at once.
    const flown = still ? roar : clamp((now - pressed.roar) / 3);
    for (let i = 0; i < 7; i++) {
      const s = (i * 0.37) % 1, burst = flown > 0 && flown < 1, a = i * 2.4;
      if (burst) parrots.fly(i, x + Math.cos(a) * (1 + flown * 9), 1.4 + s + flown * 7, -9 + Math.sin(a) * (1 + flown * 6), Math.atan2(Math.cos(a), Math.sin(a)), { time, pitch: -0.5, size: 1.5 });
      else { const t = ((time * 0.09 + s * 0.12 + (i % 2) * 0.5) % 1) * 2 - 1, d = i % 2 ? 1 : -1; parrots.fly(i, x + t * 22 * d, 4.2 + s * 1.4 + Math.sin(time * 2 + i) * 0.2, -13 - s * 4, (d * Math.PI) / 2, { time, size: 1.35 }); }
    }
    const flutter = (many, i, px, py, pz, turn, flap, size = 1) => { spot.position.set(px, py, pz); spot.rotation.set(0, turn, 0); spot.scale.set(size, size * flap * 2, size); spot.updateMatrix(); many.setMatrixAt(i, spot.matrix); };
    for (let i = 0; i < 14; i++) { const z = place(i * 6.9 - 60, moved), off = (i % 2 ? 1 : -1) * (2.7 + (i % 5) * 0.3); flutter(flies, i, path(z - moved) + off + Math.sin(time * 1.1 + i) * 0.4, 0.95 + Math.sin(time * 1.9 + i * 2) * 0.25, z + Math.cos(time * 0.9 + i) * 0.4, time + i, Math.sin(time * 15 + i), 1.2); }
    flies.instanceMatrix.needsUpdate = true;
    for (const birds of [egrets, parrots, hornbills]) birds.done();

    for (const label of labels) {
      const a = animals.find((b) => b.kind === seen[label[0]]);
      if (a) { label[1] = a.mesh.position.x; label[2] = a.mesh.position.y + (a.tall + 0.3) * a.mesh.scale.x; label[3] = a.mesh.position.z; } else { label[1] = POND.x; label[2] = 0.4; label[3] = pond.position.z; }
    }
    if (scope) {
      look('chase', -26, -5, [0.2, 2.35, -1.8], false, [-3, 1, -16], dt, moved);
      look('side', -11, 5, [-1.1, 2.2, -0.3], true, [-9, 1, -3], dt, moved);
    }
  }

  return {
    world, rider, others, props, update, views, labels,
    seat: [0, 1.32, 0.02],
    wheels: spots,
    lamps: [[-0.52, 0.78, -1.6], [0.52, 0.78, -1.6]],
    ground: { y: 0.04, width: 9, length: 48 },
    base: 0xb39a58, // the ground under all of it, so no view shows its edge
    sky: { day: 0xe6d3a6, night: 0x26304e, dayArt: 'sky-day', nightArt: 'sky-night' },
    actions: [
      { label: 'Animal call', sound: 'call', run: () => press('call') },
      { label: 'Binoculars', run: () => { scope = !scope; aim = {}; chosen = {}; if (!scope) Object.assign(views, usual); } },
      { label: 'Tiger roar', sound: 'roar', run: () => press('roar') },
      { label: 'Elephant', sound: 'trumpet', run: () => press('trumpet') },
    ],
  };
}
