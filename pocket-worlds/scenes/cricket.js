// Gully cricket. The lane stands still. One ball is one loop: run up, bounce, shot, chase, throw.
// Every place is a function of the loop time `p`, so the ball and the players always agree.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const RUN = 1.7, PITCH = 2.15, HIT = 2.5, LOOP = 6.6; // seconds in one loop
const CONTACT = [0.2, 0.5, -0.6];
// Where the ball ends, how high it goes, and the fielder who gets it (-1: the kids, -2: the keeper).
const SHOTS = [
  { end: [3, 0.08, -8.6], high: 1.5, who: 0 },
  { end: [1.5, 0.08, -18], high: 4.6, who: 2 },
  { end: [-2.9, 0.08, -8.4], high: 2.4, who: 1 },
  { end: [-0.9, 0.08, 2.2], high: 0, who: -2 }, // bowled
  { end: [-4.7, 4.5, -8.4], high: 3.4, who: -1 }, // six
];
const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const part = (p, from, to) => clamp((p - from) / (to - from));

export default function create({ THREE, paint, kit, sfx = () => {} }) {
  const mat = (name, color, extra) => paint.material(name, { color, ...extra });
  const world = new THREE.Group(), rider = new THREE.Group(), others = new THREE.Group(), props = new THREE.Group();
  let seed = 11;
  const rand = (lo = 0, hi = 1) => { seed = (seed * 16807) % 2147483647; return lo + (seed / 2147483647) * (hi - lo); };

  // Geometry helpers. `put` adds a turned part. `flatten` joins all parts that share a material into one mesh.
  const put = (g, geometry, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const o = kit.mesh(g, geometry, m, x, y, z);
    o.rotation.set(rx, ry, rz);
    return o;
  };
  const cube = (g, w, h, d, m, x, y, z, rx, ry, rz) => put(g, new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz);
  const cyl = (g, r1, r2, h, m, x, y, z, rx, ry, rz, n = 7) => put(g, new THREE.CylinderGeometry(r1, r2, h, n < 5 ? 3 : n, 1, n < 5), m, x, y, z, rx, ry, rz);
  const orb = (g, r, m, x, y, z, n = 8) => put(g, n < 7 ? new THREE.IcosahedronGeometry(r) : new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), m, x, y, z);
  const spin = (g, points, m, x, y, z, n = 14) => put(g, new THREE.LatheGeometry(points.map(([a, b]) => new THREE.Vector2(a, b)), n), m, x, y, z);
  const tube = (g, points, r, m, n = 14, k = 5) => put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q))), n, r, k > 5 ? k : 4), m);
  const ring = (g, r, t, m, x, y, z, rx = 0, ry = 0, arc = 6.2832, n = 14) => put(g, new THREE.TorusGeometry(r, t, t < 0.015 ? 3 : 4, n, arc), m, x, y, z, rx, ry);
  const group = (parent, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); return g; };
  function flatten(g) {
    g.updateMatrixWorld(true);
    const back = g.matrixWorld.clone().invert(), sets = new Map();
    g.traverse((o) => {
      if (!o.isMesh) return;
      const flat = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      flat.applyMatrix4(back.clone().multiply(o.matrixWorld));
      sets.set(o.material, [...(sets.get(o.material) ?? []), flat]);
      o.geometry.dispose();
    });
    g.clear();
    for (const [m, list] of sets) {
      kit.mesh(g, mergeGeometries(list), m);
      for (const one of list) one.dispose();
    }
    return g;
  }

  const wood = mat('wood', 0x7a4b2c), dark = mat('dark', 0x2a2622), iron = mat('iron', 0x3f5a63, { shine: 0.45 }), steel = mat('steel', 0xb7bdc2, { shine: 0.65 });
  const cement = mat('cement', 0xa9a193), stone = mat('stone', 0x8b8274), cream = mat('cream', 0xf1e4c6), white = mat('white', 0xf7f4ec, { shine: 0.4 });
  const brick = mat('brick', 0xb05a3f, { map: 'brick' }), clay = mat('clay', 0xb8603a), tile = mat('tile', 0xb5532f), leaf = mat('leaf', 0x4f8f3a), leafDark = mat('leafDark', 0x2f6630);
  const red = mat('red', 0xc9382f), blue = mat('blue', 0x2f6fb5, { shine: 0.5 }), gold = mat('gold', 0xf0a92e), pink = mat('pink', 0xe0457b), black = mat('black', 0x1a1a1e, { shine: 0.5 });
  const lit = mat('lit', 0x4b6672, { glow: 0, shine: 0.75 }), warm = mat('warm', 0xd9b56c, { glow: 1.3, shine: 0.6 }), bulb = mat('bulb', 0xfff0b8, { glow: 2.4 });
  const chalk = mat('chalk', 0xf6f3e8), doorArt = mat('door', 0x2d6f86, { map: 'door' });
  const trims = [cream, mat('trim2', 0x7c3b2c), mat('trim3', 0x2c6672), mat('trim4', 0xe7c25a)];
  const walls = [0xe0a94a, 0x4fa7a0, 0xd9869a, 0x8fb3d9].map((c, i) => mat(`wall${i}`, c, { map: `wall-${i + 1}` }));

  // --- Parts of a house. The front is the plane z = 0 and faces +z.
  function plant(g, x, y, z, k = 1, flower = null) {
    spin(g, [[0, 0], [0.11, 0], [0.13, 0.04], [0.17, 0.24], [0.2, 0.26], [0.19, 0.3], [0.13, 0.29], [0, 0.26]].map(([a, b]) => [a * k, b * k]), clay, x, y, z, 10);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, lean = rand(0.25, 0.95), long = rand(0.3, 0.5) * k;
      const blade = put(g, new THREE.OctahedronGeometry(1), i % 3 ? leaf : leafDark, x + Math.sin(a) * Math.sin(lean) * long * 0.6, y + 0.28 * k + Math.cos(lean) * long * 0.6, z + Math.cos(a) * Math.sin(lean) * long * 0.6);
      blade.scale.set(0.075 * k, long * 0.6, 0.02 * k);
      blade.rotation.set(lean, a, 0, 'YXZ');
      if (flower && i % 3 === 0) orb(g, 0.05 * k, flower, x + Math.sin(a) * Math.sin(lean) * long * 1.1, y + 0.28 * k + Math.cos(lean) * long * 1.15, z + Math.cos(a) * Math.sin(lean) * long * 1.1, 6);
    }
  }
  function window_(g, x, y, w, h, trim, { night = false, shut = 0.5, shade = true } = {}) {
    cube(g, w, h, 0.04, dark, x, y, 0.0);
    for (const s of [-1, 1]) cube(g, w / 2 - 0.06, h - 0.1, 0.03, night ? warm : lit, x + s * w / 4, y, 0.025);
    for (const s of [-1, 1]) cube(g, 0.09, h + 0.18, 0.14, trim, x + s * (w / 2 + 0.045), y, 0.05);
    cube(g, w + 0.18, 0.09, 0.14, trim, x, y + h / 2 + 0.045, 0.05);
    cube(g, w + 0.36, 0.08, 0.26, trim, x, y - h / 2 - 0.04, 0.1);
    cube(g, 0.05, h, 0.07, trim, x, y, 0.04);
    for (let i = 1; i < 6; i++) cyl(g, 0.012, 0.012, h, iron, x - w / 2 + (w * i) / 6, y, 0.13, 0, 0, 0, 4);
    for (const s of [-0.28, 0, 0.28]) cube(g, w, 0.025, 0.02, iron, x, y + s * h, 0.13);
    if (shade) { cube(g, w + 0.6, 0.08, 0.55, cement, x, y + h / 2 + 0.2, 0.26, 0.1); cube(g, w + 0.6, 0.12, 0.04, trim, x, y + h / 2 + 0.17, 0.54, 0.1); }
    if (shut) for (const s of [-1, 1]) {
      const wing = group(g, x + s * (w / 2 + 0.07), y, 0.12, s * (1.25 - shut));
      cube(wing, w / 2, h, 0.04, trims[2], s * w / 4, 0, 0);
      for (let i = 0; i < 4; i++) cube(wing, w / 2 - 0.1, 0.03, 0.03, iron, s * w / 4, h * (i / 4 - 0.38), 0.03, 0.5);
    }
  }
  function entry(g, x, w, trim, y = 0.42) {
    for (const [d, h] of [[1, 0.14], [0.74, 0.28], [0.48, 0.42]]) cube(g, w + 0.9 - (1 - d) * 0.5, h, d, cement, x, h / 2, d / 2);
    cube(g, w, 2, 0.05, doorArt, x, y + 1, 0.03);
    for (const s of [-1, 1]) cube(g, 0.13, 2.1, 0.16, wood, x + s * (w / 2 + 0.06), y + 1.05, 0.08);
    cube(g, w + 0.38, 0.15, 0.18, wood, x, y + 2.1, 0.09);
    // Marigold and mango leaves over the door.
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, sag = Math.sin(t * Math.PI * 3) ** 2 * 0.14;
      orb(g, 0.05, i % 2 ? gold : mat('orange', 0xe8752a), x + (t - 0.5) * (w + 0.2), y + 2.02 - sag, 0.2, 6);
      if (i % 2) put(g, new THREE.OctahedronGeometry(1), leafDark, x + (t - 0.5) * (w + 0.2), y + 1.88 - sag, 0.2).scale.set(0.035, 0.1, 0.015);
    }
    cube(g, w + 1, 0.09, 0.8, cement, x, y + 2.36, 0.38, 0.08);
    for (let i = 0; i < 9; i++) cyl(g, 0.09, 0.09, 0.95, tile, x + (i / 8 - 0.5) * (w + 0.9), y + 2.52, 0.42, 1.3, 0, 0, 5);
    orb(g, 0.08, bulb, x + w / 2 + 0.35, y + 1.9, 0.18);
    for (const s of [-0.12, 0.04]) { cube(g, 0.1, 0.03, 0.24, s > 0 ? blue : red, x + s + w / 2 + 0.1, 0.44, 0.34, 0, 0.3 * s); }
  }
  function balcony(g, x, y, w, trim) {
    cube(g, w, 0.14, 0.95, cement, x, y, 0.47);
    for (const s of [-1, 0, 1]) cube(g, 0.12, 0.3, 0.7, trim, x + s * (w / 2 - 0.2), y - 0.2, 0.35, -0.35);
    cube(g, w, 0.07, 0.08, trim, x, y + 0.92, 0.9);
    cube(g, w, 0.04, 0.04, iron, x, y + 0.2, 0.9);
    const n = Math.round(w / 0.19);
    for (let i = 0; i <= n; i++) cyl(g, 0.014, 0.014, 0.8, iron, x - w / 2 + (w * i) / n, y + 0.5, 0.9, 0, 0, 0, 4);
    for (let i = 0; i < n / 2; i++) ring(g, 0.075, 0.012, iron, x - w / 2 + (w * (i + 0.5)) / (n / 2), y + 0.55, 0.9, 0, 0, 6.2832, 7);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) cyl(g, 0.014, 0.014, 0.8, iron, x + s * w / 2, y + 0.5, i * 0.19 + 0.06, 0, 0, 0, 4);
    plant(g, x - w / 2 + 0.3, y + 0.06, 0.6, 1, pink);
    plant(g, x + w / 2 - 0.35, y + 0.06, 0.6, 0.9, gold);
    cube(g, 0.75, 0.7, 0.05, mat('saree2', 0x2a7f6f, { map: 'saree-2' }), x + 0.1, y + 0.6, 0.96);
  }
  function tank(g, x, y, z, m = black) {
    for (const [a, b] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) cube(g, 0.12, 0.4, 0.12, brick, x + a, y + 0.2, z + b);
    spin(g, [[0, 0], [0.6, 0], [0.62, 0.15], [0.58, 0.2], [0.62, 0.28], [0.62, 0.5], [0.58, 0.55], [0.62, 0.62], [0.62, 0.85], [0.45, 1.05], [0.2, 1.1], [0.2, 1.18], [0, 1.18]], m, x, y + 0.4, z, 18);
  }
  function house(side, z, w, h, n, { floors = 2, door = 0, terrace = false, porch = true, parent } = {}) {
    const g = group(parent ?? sides[side], side * 4.2, 0, z, -side * Math.PI / 2);
    const trim = trims[n % 4];
    cube(g, w, h, 3.4, walls[n], 0, h / 2, -1.7);
    cube(g, w + 0.16, 0.16, 3.6, trim, 0, h - 0.02, -1.7);
    if (terrace) {
      cube(g, w, 0.55, 0.14, brick, 0, h + 0.3, -0.07);
      cube(g, w + 0.1, 0.08, 0.24, cement, 0, h + 0.6, -0.07);
    } else for (let i = 0; i < w / 0.55; i++) spin(g, [[0.05, 0], [0.09, 0.1], [0.05, 0.46]], trim, -w / 2 + 0.3 + i * 0.55, h + 0.05, -0.1, 5);
    if (!terrace) cube(g, w + 0.05, 0.08, 0.2, trim, 0, h + 0.53, -0.1);
    if (porch) entry(g, door, 1.1, trim);
    const free = [-w / 2 + 1, w / 2 - 1].filter((x) => !porch || Math.abs(x - door) > 1.2);
    for (const x of free) window_(g, x, 1.75, 0.95, 1.15, trim, { night: rand() > 0.4 });
    for (let i = 1; i < floors; i++) for (const x of [-w / 2 + 1.05, w / 2 - 1.05]) window_(g, x, 1.55 + i * 2.6, 1.05, 1.25, trim, { night: rand() > 0.35, shut: rand(0.1, 0.9), shade: i > 1 || rand() > 0.3 });
    // Pipe, meter box and wires.
    cyl(g, 0.055, 0.055, h, mat('pipe', 0xc7b79c), w / 2 - 0.16, h / 2, 0.09);
    for (let i = 0; i < h; i += 1.1) cyl(g, 0.075, 0.075, 0.09, iron, w / 2 - 0.16, 0.5 + i, 0.09);
    cube(g, 0.28, 0.36, 0.14, mat('meter', 0x8b9296), -w / 2 + 0.28, 1.5, 0.07);
    tube(g, [[-w / 2 + 0.28, 1.7, 0.04], [-w / 2 + 0.24, 2.4, 0.04], [-w / 2 + 0.4, 2.8, 0.05], [-w / 2 + 0.3, h, 0.04]], 0.014, dark, 10, 4);
    return g;
  }
  function wall(side, z, w, art, coping = cement) {
    const g = group(sides[side], side * 4.2, 0, z, -side * Math.PI / 2);
    cube(g, w, 2.1, 0.24, brick, 0, 1.05, -0.13);
    put(g, new THREE.PlaneGeometry(w, 2.1), art, 0, 1.05, 0.0);
    cube(g, w + 0.05, 0.12, 0.42, coping, 0, 2.14, -0.12);
    for (const s of [-1, 1]) { cube(g, 0.4, 2.45, 0.44, cream, s * w / 2, 1.22, -0.1); cube(g, 0.52, 0.12, 0.56, coping, s * w / 2, 2.5, -0.1); orb(g, 0.17, coping, s * w / 2, 2.7, -0.1); }
    return g;
  }
  function tree(g, x, z, h, size, seedColor) {
    tube(g, [[x, 0, z], [x + 0.12, h * 0.35, z + 0.08], [x - 0.12, h * 0.7, z], [x, h, z]], 0.21, wood, 10, 8);
    spin(g, [[0.5, 0], [0.32, 0.15], [0.23, 0.5], [0.18, 0.9]], wood, x, 0, z, 8);
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4, r = k ? size * 0.62 : 0, cx = x + Math.sin(a) * r, cz = z + Math.cos(a) * r, cy = h + (k ? rand(-0.35, 0.5) : 0.7) * size * 0.7;
      if (k) tube(g, [[x, h * 0.72, z], [(x + cx) / 2, h * 0.9, (z + cz) / 2], [cx, cy, cz]], 0.07, wood, 5, 5);
      put(g, new THREE.IcosahedronGeometry(size * 0.42, 1), leafDark, cx, cy, cz);
      for (let i = 0; i < 32; i++) {
        const u = rand(-0.8, 1), t = rand(0, 6.283), q = Math.sqrt(1 - u * u), d = size * rand(0.42, 0.58);
        const o = put(g, new THREE.OctahedronGeometry(1), i % 9 === 0 ? seedColor : i % 3 ? leaf : leafDark, cx + Math.cos(t) * q * d, cy + u * d, cz + Math.sin(t) * q * d, rand(0, 3), rand(0, 3), rand(0, 3));
        o.scale.set(0.16, 0.25, 0.02);
      }
    }
  }
  function palm(g, x, z, h) {
    tube(g, [[x, 0, z], [x + 0.5, h * 0.4, z], [x + 0.6, h * 0.75, z], [x + 0.3, h, z]], 0.16, wood, 8, 6);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698, frond = group(g, x + 0.3, h, z, a);
      const arch = (d) => 0.1 + Math.sin(d * 1.5) * 0.7 - d * d * 0.22;
      tube(frond, [0, 0.9, 1.8, 2.7].map((d) => [0, arch(d), d]), 0.035, leaf, 5, 4);
      for (let k = 0; k < 8; k++) for (const s of [-1, 1]) {
        const d = 0.3 + k * 0.32, long = 0.5 - Math.abs(k - 2.5) * 0.05;
        const o = put(frond, new THREE.OctahedronGeometry(1), k % 2 ? leaf : leafDark, s * long * 0.8, arch(d) - 0.16, d + 0.12, 0.2, -s * 0.5, -s * 0.45);
        o.scale.set(long, 0.03, 0.15);
      }
    }
    for (let i = 0; i < 4; i++) orb(g, 0.16, gold, x + 0.3 + Math.sin(i * 1.6) * 0.22, h - 0.15, z + Math.cos(i * 1.6) * 0.22, 7);
  }

  // --- The lane. Each side goes away when the camera stands behind it.
  const sides = { [-1]: group(world), 1: group(world), 0: group(world) };
  const lane = put(sides[0], new THREE.PlaneGeometry(8.4, 36).rotateX(-Math.PI / 2), mat('lane', 0xb79a78, { map: 'lane' }), 0, 0, -4);
  put(sides[0], new THREE.PlaneGeometry(50, 70).rotateX(-Math.PI / 2), mat('earth', 0x9c8566), 0, -0.03, -8);
  lane.receiveShadow = true;
  for (const s of [-1, 1]) {
    cube(sides[s], 0.5, 0.16, 36, cement, s * 4, 0.08, -4);
    for (let i = 0; i < 24; i++) cube(sides[s], rand(0.38, 0.46), 0.05, 1.3, i % 3 ? stone : cement, s * 3.62, 0.02, -21 + i * 1.5, 0, rand(-0.03, 0.03));
  }

  house(-1, 9.6, 6.6, 5.6, 2, { door: 0.2 });
  house(-1, -8.4, 6, 3.4, 0, { floors: 1, door: -1, terrace: true });
  house(-1, -15.6, 7.4, 6.4, 1, { door: 1 });
  house(1, 9.8, 7.4, 6, 3, { door: -0.6 });
  const near = house(1, 1.6, 6.6, 5.8, 1, { door: 0.3 });
  balcony(near, 0, 3, 3, trims[1]);
  const pinkHouse = house(1, -12.4, 6.6, 5.6, 2, { door: 0.6 });
  balcony(pinkHouse, 0, 3.1, 2.8, trims[3]);
  house(1, -18.8, 5.2, 4.6, 0, { door: 0 });
  wall(-1, 4.85, 2.7, brick, clay);
  wall(-1, -0.95, 8.7, mat('mural1', 0xefe0bd, { map: 'mural-1' }), clay);
  wall(1, -5.4, 6.4, mat('mural2', 0x3f86a8, { map: 'mural-2' }), cream);
  tree(sides[-1], -5.9, -1.6, 3.7, 1.9, gold);
  tree(sides[1], 5.9, -5.8, 3.5, 1.7, pink);
  tree(sides[-1], -6.4, 4, 3.2, 1.4, leaf);
  // Set-back houses above the garden walls.
  house(-1, 1, 6, 5.4, 3, { parent: group(sides[-1], -4.4, 0, 0), porch: false });
  house(1, -5.6, 5, 4.6, 0, { parent: group(sides[1], 4.6, 0, 0), porch: false });
  // The two ends of the lane.
  for (const [x, z, turn, n, h] of [[-2.4, -22.4, 0, 3, 5.2], [3, -23, 0, 2, 6.8], [-2.6, 14.4, Math.PI, 1, 4.8], [2.9, 14.4, Math.PI, 0, 6]]) {
    const end = group(world, x, 0, z, turn);
    const h1 = house(0, 0, 5.4, h, n, { parent: end, door: 0 });
    if (n === 3) balcony(h1, 0, 3, 2.6, trims[1]);
    sides[0].add(end);
    end.updateMatrixWorld();
  }
  palm(sides[0], -5.6, -27, 9); palm(sides[0], 0.2, -28, 10.4); palm(sides[0], 5, -27, 8.4); palm(sides[0], -1.4, 20, 8.6);
  for (let i = 0; i < 9; i++) {
    const x = -16 + i * 4, h = 6 + ((i * 5) % 4) * 1.3;
    cube(sides[0], 3.6, h, 3, walls[i % 4], x, h / 2, -33);
    if (i % 2) tank(sides[0], x, h, -32.6, i % 4 === 1 ? black : blue);
  }
  tank(sides[-1], -6.6, 3.45, -10, black);
  tank(sides[1], 6, 5.8, 2.6, blue);
  tank(sides[1], 6, 5.6, -13, black);

  // Electric poles and cables.
  for (const [x, z, s] of [[-3.7, -11.9, -1], [3.75, -1.9, 1], [-3.7, 5.8, -1]]) {
    cyl(sides[s], 0.08, 0.12, 6.6, cement, x, 3.3, z);
    for (const y of [5.7, 6.2]) { cube(sides[s], 1.1, 0.08, 0.08, iron, x, y, z); for (const a of [-0.45, 0, 0.45]) cyl(sides[s], 0.03, 0.05, 0.13, white, x + a, y + 0.1, z); }
    cube(sides[s], 0.34, 0.5, 0.26, mat('meter', 0x8b9296), x, 2.6, z + 0.16);
    ring(sides[s], 0.24, 0.02, dark, x, 4.9, z + 0.1); ring(sides[s], 0.19, 0.02, dark, x + 0.04, 4.85, z + 0.12);
    cyl(sides[s], 0.03, 0.03, 0.8, iron, x - s * 0.4, 5.1, z, 0, 0, 1.4);
    orb(sides[s], 0.13, bulb, x - s * 0.8, 5.08, z);
  }
  const wires = [[[-3.7, 6.3, -11.9], [3.75, 6.3, -1.9]], [[-3.3, 5.8, -11.9], [4.1, 5.8, -1.9]], [[3.75, 6.3, -1.9], [-3.7, 6.3, 5.8]], [[3.4, 5.8, -1.9], [-3.4, 5.8, 5.8]], [[-3.7, 5.8, -11.9], [4.2, 4.9, -14]], [[3.75, 5.8, -1.9], [4.3, 5, -13]], [[-3.7, 6.3, -11.9], [-2, 5.2, -22]], [[-3.7, 5.7, 5.8], [-4.2, 4.4, -6]]];
  for (const [a, b] of wires) tube(sides[0], [0, 0.25, 0.5, 0.75, 1].map((t) => [mix(a[0], b[0], t), mix(a[1], b[1], t) - Math.sin(t * Math.PI) * 0.55, mix(a[2], b[2], t)]), 0.016, dark, 14, 4);

  // --- Clutter along the walls.
  function scooter(g) {
    const body = mat('scooter', 0x2f9aa0, { shine: 0.7 });
    for (const z of [-0.62, 0.6]) { ring(g, 0.2, 0.075, black, 0, 0.27, z, 0, Math.PI / 2); cyl(g, 0.12, 0.12, 0.1, steel, 0, 0.27, z, 0, 0, Math.PI / 2); }
    const tail = orb(g, 0.36, body, 0, 0.6, 0.48, 14); tail.scale.set(0.72, 0.78, 1.25);
    for (const s of [-1, 1]) orb(g, 0.2, body, s * 0.2, 0.48, 0.5, 10).scale.set(0.6, 0.9, 1.4);
    cube(g, 0.36, 0.06, 0.62, body, 0, 0.32, -0.08);
    const shield = new THREE.Shape(); shield.moveTo(-0.2, 0); shield.quadraticCurveTo(-0.34, 0.45, -0.17, 0.78); shield.lineTo(0.17, 0.78); shield.quadraticCurveTo(0.34, 0.45, 0.2, 0); shield.closePath();
    put(g, new THREE.ExtrudeGeometry(shield, { depth: 0.05, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1, curveSegments: 6 }), body, 0, 0.32, -0.4, -0.18);
    cyl(g, 0.035, 0.035, 0.95, steel, 0, 0.72, -0.5, 0.22);
    orb(g, 0.15, body, 0, 1.18, -0.42, 12).scale.set(1.1, 0.8, 1); orb(g, 0.09, bulb, 0, 1.18, -0.54);
    cyl(g, 0.025, 0.025, 0.72, steel, 0, 1.24, -0.36, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) { cyl(g, 0.035, 0.035, 0.14, black, s * 0.32, 1.24, -0.36, 0, 0, Math.PI / 2); cyl(g, 0.01, 0.01, 0.25, steel, s * 0.25, 1.36, -0.36); orb(g, 0.07, lit, s * 0.28, 1.5, -0.36, 8).scale.z = 0.3; }
    orb(g, 0.3, wood, 0, 0.92, 0.42, 12).scale.set(0.62, 0.3, 1.35);
    orb(g, 0.17, body, 0, 0.42, -0.62, 10).scale.set(0.7, 0.8, 1.5);
    orb(g, 0.05, red, 0, 0.72, 0.94, 8);
  }
  function bicycle(g) {
    for (const z of [-0.55, 0.55]) { ring(g, 0.34, 0.025, black, 0, 0.36, z, 0, Math.PI / 2, 6.2832, 24); for (let i = 0; i < 6; i++) cyl(g, 0.005, 0.005, 0.66, steel, 0, 0.36, z, (i * Math.PI) / 6, 0, 0, 3); }
    const bar = (a, b, m = red) => tube(g, [a, b], 0.02, m, 1, 6);
    bar([0, 0.36, 0.55], [0, 0.36, 0.1]); bar([0, 0.36, 0.1], [0, 0.86, 0.25]); bar([0, 0.36, 0.55], [0, 0.8, 0.23]); bar([0, 0.82, 0.24], [0, 0.82, -0.36]); bar([0, 0.36, 0.1], [0, 0.78, -0.36]); bar([0, 0.36, -0.55], [0, 1, -0.32]);
    tube(g, [[-0.26, 0.98, -0.12], [-0.2, 1.03, -0.32], [0.2, 1.03, -0.32], [0.26, 0.98, -0.12]], 0.018, steel, 8, 5);
    orb(g, 0.13, black, 0, 0.92, 0.27, 8).scale.set(0.8, 0.4, 1.2); cube(g, 0.2, 0.02, 0.42, steel, 0, 0.74, 0.6);
  }
  const drum = (g, m, x, z, k = 1) => { spin(g, [[0, 0.02], [0.3, 0], [0.33, 0.05], [0.33, 0.28], [0.36, 0.31], [0.33, 0.34], [0.33, 0.6], [0.36, 0.63], [0.33, 0.66], [0.33, 0.92], [0.35, 0.95], [0.3, 0.96], [0.29, 0.86], [0, 0.86]].map(([a, b]) => [a * k, b * k]), m, x, 0, z, 18); };
  const pot = (g, m, x, y, z, k = 1) => spin(g, [[0, 0], [0.12, 0.01], [0.25, 0.14], [0.26, 0.24], [0.13, 0.38], [0.11, 0.42], [0.16, 0.47], [0.13, 0.47], [0.08, 0.42], [0, 0.36]].map(([a, b]) => [a * k, b * k]), m, x, y, z, 14);
  const parked = group(sides[-1], -3.05, 0, -4.4, 0.35); scooter(parked); parked.rotation.z = -0.1;
  const cycle = group(sides[1], 3.55, 0, -5.2, -0.1); bicycle(cycle); cycle.rotation.z = -0.16;
  drum(sides[1], blue, 3.4, -8.1); drum(sides[1], mat('drum2', 0xd9772f, { shine: 0.4 }), 3.3, -2.9, 0.8); drum(sides[-1], blue, -3.45, 2.9);
  pot(sides[1], steel, 3.45, 0.84, -8.1, 0.9); pot(sides[-1], steel, -3.3, 0, 3.6); pot(sides[-1], clay, -3.55, 0.05, -6.1, 1.2); pot(sides[-1], clay, -3.1, 0, -6.35, 0.9);
  for (const [x, z, k, c] of [[-3.75, -0.4, 1.3, pink], [-3.7, 0.4, 1, gold], [-3.75, 1.2, 1.4, null], [3.7, -3.7, 1.2, pink], [3.75, -6.6, 1.3, gold], [-3.6, -12.8, 1.2, pink], [3.6, -10.4, 1.3, null], [3.65, 4.2, 1.2, gold], [-3.7, 6.8, 1.2, pink], [-1.2, -21, 1.4, gold], [0.6, -21.2, 1.3, pink], [-0.2, 13.4, 1.3, gold], [0.6, 13.3, 1.1, pink]]) plant(sides[Math.abs(x) > 3 ? Math.sign(x) : 0], x, Math.abs(x) > 3 ? 0.14 : 0, z, k, c);
  // Tulsi stand, plastic chair, crates, bricks and a bucket.
  cube(sides[-1], 0.6, 0.12, 0.6, red, -3.5, 0.2, -10.6); cube(sides[-1], 0.42, 0.7, 0.42, gold, -3.5, 0.56, -10.6); cube(sides[-1], 0.58, 0.1, 0.58, red, -3.5, 0.95, -10.6); plant(sides[-1], -3.5, 0.9, -10.6, 1.1);
  const chair = group(sides[1], 3.2, 0, 3.1, -1.9), plastic = mat('chair', 0xc23a36, { shine: 0.55 });
  cube(chair, 0.46, 0.05, 0.44, plastic, 0, 0.44, 0); cube(chair, 0.46, 0.5, 0.05, plastic, 0, 0.75, -0.24, -0.18);
  for (const a of [-0.2, 0.2]) { for (const b of [-0.19, 0.19]) cyl(chair, 0.025, 0.03, 0.44, plastic, a, 0.22, b); cube(chair, 0.05, 0.04, 0.42, plastic, a * 1.15, 0.66, 0); }
  for (let i = 0; i < 14; i++) cube(sides[1], 0.24, 0.1, 0.12, brick, 3.35 + (i % 3) * 0.26 - 0.2, 0.06 + Math.floor(i / 6) * 0.11, -0.9 + Math.floor((i % 6) / 3) * 0.15, 0, rand(-0.25, 0.25));
  spin(sides[-1], [[0, 0], [0.15, 0], [0.2, 0.34], [0.22, 0.35], [0.18, 0.34], [0.14, 0.05], [0, 0.05]], red, -2.95, 0, 3.2, 14);
  // A cat on the garden wall.
  const cat = group(sides[-1], -4.2, 2.2, 0.9, 1.2), fur = mat('fur', 0xd08a45);
  orb(cat, 0.2, fur, 0, 0.17, 0, 10).scale.set(0.8, 0.9, 1.4); orb(cat, 0.13, fur, 0, 0.4, 0.24, 10);
  for (const s of [-1, 1]) { put(cat, new THREE.ConeGeometry(0.05, 0.1, 5), fur, s * 0.07, 0.53, 0.24); orb(cat, 0.02, black, s * 0.05, 0.43, 0.36, 5); }
  tube(cat, [[0, 0.12, -0.25], [0.12, 0, -0.38], [0.2, -0.25, -0.34], [0.14, -0.42, -0.3]], 0.03, fur, 8, 5);
  // Crows on a cable.
  for (const [x, z, y] of [[-0.9, -8.1, 5.83], [-0.5, -7.6, 5.8], [1.2, -5.3, 5.86]]) { orb(sides[0], 0.12, black, x, y, z, 8).scale.set(0.8, 0.9, 1.5); orb(sides[0], 0.075, black, x, y + 0.13, z + 0.14, 7); put(sides[0], new THREE.ConeGeometry(0.025, 0.1, 5), dark, x, y + 0.13, z + 0.25, Math.PI / 2); }

  // The pitch: chalk creases, worn stumps drawn with bricks at the bowler's end.
  const line = (w, d, x, z, turn = 0) => { const o = cube(sides[0], w, 0.012, d, chalk, x, 0.008, z, 0, turn); o.castShadow = false; };
  for (const [z, s] of [[-0.75, 1], [-9, -1]]) { line(2.5, 0.06, 0.25, z, 0.01); line(2.1, 0.05, 0.25, z + s * 1.25, -0.01); for (const x of [-0.65, 1.15]) line(0.05, 1.3, x, z + s * 0.6); }
  for (let i = 0; i < 6; i++) cube(sides[0], 0.44, 0.13, 0.2, brick, 0.25 + rand(-0.02, 0.02), 0.07 + i * 0.135, -10.2, 0, rand(-0.12, 0.12));
  for (const s of [-1, 0, 1]) sides[s] = flatten(sides[s]);

  // Spud's brick stumps. The top bricks fall when he is bowled.
  const stumps = group(world, 0.25, 0, 0.75);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) cube(stumps, 0.235, 0.14, 0.2, brick, s * 0.122 + rand(-0.012, 0.012), 0.07 + i * 0.145, 0, 0, rand(-0.09, 0.09));
  flatten(stumps);
  const loose = [-1, 0, 1].map((s) => cube(stumps, 0.23, 0.135, 0.19, brick, s ? s * 0.122 : 0.01, s ? 0.65 : 0.795, 0, 0, s * 0.1));

  // --- Clothes lines over the lane.
  const washing = [];
  const shirt = () => { const s = new THREE.Shape(); [[-0.14, 0], [-0.4, -0.12], [-0.5, -0.36], [-0.36, -0.42], [-0.28, -0.3], [-0.29, -0.85], [0.29, -0.85], [0.28, -0.3], [0.36, -0.42], [0.5, -0.36], [0.4, -0.12], [0.14, 0], [0, -0.09]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false }); };
  const cloth = (w, h) => { const g = new THREE.BoxGeometry(w, h, 0.02, 14, 5, 1).translate(0, -h / 2, 0), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) + Math.sin(a.getX(i) * 9) * 0.05 * (0.4 - a.getY(i) / h)); g.computeVertexNormals(); return g; };
  const hang = (z, y, list) => {
    const at = (x) => y - 0.3 * (1 - (x / 4.2) ** 2);
    put(world, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-4.2, -2, 0, 2, 4.2].map((x) => new THREE.Vector3(x, at(x), z))), 16, 0.014, 4), white);
    for (const [x, geometry, m] of list) { const o = put(world, geometry, m, x, at(x) + 0.02, z); washing.push([o, x]); }
  };
  const sarees = [mat('saree1', 0xc2264f, { map: 'saree-1' }), mat('saree2', 0x2a7f6f, { map: 'saree-2' }), mat('saree3', 0xe9e4d6, { map: 'saree-3' })];
  hang(-12.9, 4.9, [[-2.7, cloth(1.5, 1.5), sarees[0]], [-1.2, shirt(), white], [0, shirt(), gold], [1.5, cloth(1.4, 1.2), sarees[2]], [2.9, shirt(), blue]]);
  hang(-18.6, 5.3, [[-2, shirt(), red], [-0.6, cloth(1.5, 1.4), sarees[1]], [1.2, shirt(), white], [2.4, cloth(1, 1), sarees[0]]]);

  // --- The players. Each one is a vegetable that faces +z, with legs and arms that swing.
  const BODIES = {
    chili: { color: 0xd1331f, shape: [[0, 0], [0.12, 0.05], [0.2, 0.25], [0.26, 0.6], [0.28, 0.85], [0.23, 1.02], [0.1, 1.08], [0, 1.08]], face: 0.76, top: 1.06, cap: 'stalk' },
    tomato: { color: 0xd8402c, shape: [[0, 0], [0.2, 0.02], [0.36, 0.15], [0.43, 0.36], [0.38, 0.58], [0.22, 0.72], [0.08, 0.7], [0, 0.68]], face: 0.42, top: 0.7, cap: 'star' },
    onion: { color: 0x9c3b6b, shape: [[0, 0], [0.2, 0.03], [0.37, 0.2], [0.41, 0.38], [0.3, 0.6], [0.13, 0.74], [0.06, 0.92], [0.03, 1.02], [0, 1.02]], face: 0.4, top: 0.95, cap: 'shoots' },
    brinjal: { color: 0x55306f, shape: [[0, 0], [0.22, 0.02], [0.36, 0.18], [0.37, 0.4], [0.27, 0.68], [0.2, 0.88], [0.1, 0.98], [0, 0.98]], face: 0.52, top: 0.95, cap: 'star' },
    capsicum: { color: 0x3f9640, shape: [[0, 0], [0.2, 0], [0.34, 0.12], [0.4, 0.42], [0.36, 0.62], [0.2, 0.7], [0.08, 0.64], [0, 0.64]], face: 0.4, top: 0.66, cap: 'stalk', lobes: 4 },
    radish: { color: 0xf2ead8, shape: [[0, 0], [0.08, 0.04], [0.2, 0.25], [0.3, 0.6], [0.3, 0.85], [0.2, 1.02], [0.08, 1.06], [0, 1.06]], face: 0.72, top: 1.02, cap: 'shoots' },
    lemon: { color: 0xf0c932, shape: [[0, 0], [0.08, 0.04], [0.26, 0.16], [0.33, 0.35], [0.26, 0.54], [0.09, 0.66], [0, 0.69]], face: 0.38, top: 0.67, cap: 'star' },
    carrot: { color: 0xea7a25, shape: [[0, 0], [0.09, 0.05], [0.18, 0.3], [0.25, 0.62], [0.24, 0.78], [0.12, 0.86], [0, 0.86]], face: 0.6, top: 0.84, cap: 'shoots' },
  };
  const eyeball = mat('eyeball', 0xffffff, { shine: 0.7 });
  function player(parent, kind, { size = 1, band = red, hat = null, stands = true } = {}) {
    const b = BODIES[kind], skin = mat(`skin-${kind}`, b.color, { shine: 0.55 });
    const root = group(parent), lean = group(root, 0, 0.32, 0), torso = group(lean);
    root.scale.setScalar(size);
    const shell = spin(torso, b.shape, skin, 0, 0, 0, 16).geometry;
    if (b.lobes) { const a = shell.attributes.position; for (let i = 0; i < a.count; i++) { const k = 1 + 0.09 * Math.cos(Math.atan2(a.getZ(i), a.getX(i)) * b.lobes); a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * k); } shell.computeVertexNormals(); }
    const wide = (y) => { for (let i = 1; i < b.shape.length; i++) if (b.shape[i][1] >= y) return mix(b.shape[i - 1][0], b.shape[i][0], (y - b.shape[i - 1][1]) / (b.shape[i][1] - b.shape[i - 1][1])); return 0.1; };
    const r = wide(b.face);
    for (const s of [-1, 1]) {
      const x = s * r * 0.4, z = r * 0.86;
      orb(torso, 0.085, eyeball, x, b.face, z, 9).scale.z = 0.7; orb(torso, 0.045, black, x + 0.008, b.face, z + 0.05, 7);
      cube(torso, 0.13, 0.028, 0.03, dark, x, b.face + 0.125, z + 0.02, 0, s * 0.3, s * -0.2);
    }
    put(torso, new THREE.TorusGeometry(r * 0.32, 0.016, 5, 10, Math.PI), dark, 0, b.face - 0.1, wide(b.face - 0.16) * 0.97, 0.15, 0, Math.PI);
    if (b.cap === 'star') { for (let i = 0; i < 6; i++) { const a = i * 1.047; const o = put(torso, new THREE.OctahedronGeometry(1), leaf, Math.sin(a) * 0.13, b.top + 0.01, Math.cos(a) * 0.13, 0.35, a, 0); o.rotation.order = 'YXZ'; o.scale.set(0.055, 0.02, 0.16); } tube(torso, [[0, b.top, 0], [0.02, b.top + 0.1, 0], [0.07, b.top + 0.17, 0]], 0.03, leafDark, 4, 6); }
    if (b.cap === 'stalk') { spin(torso, [[0.2, 0], [0.16, 0.05], [0.05, 0.08], [0.04, 0.2], [0, 0.21]], leaf, 0, b.top - 0.03, 0, 10); }
    if (b.cap === 'shoots') for (let i = 0; i < 7; i++) { const a = i * 0.9; const o = put(torso, new THREE.OctahedronGeometry(1), i % 2 ? leaf : leafDark, Math.sin(a) * 0.07, b.top + 0.16, Math.cos(a) * 0.07, 0.4, a, 0); o.rotation.order = 'YXZ'; o.scale.set(0.045, 0.24, 0.02); }
    const hb = b.face + 0.2;
    if (band && !hat) ring(torso, wide(hb) + 0.005, 0.035, band, 0, hb, 0, Math.PI / 2);
    if (hat) { spin(torso, [[wide(hb) + 0.17, 0], [wide(hb) + 0.17, 0.025], [wide(hb) + 0.02, 0.05], [wide(hb), 0.17], [wide(hb) * 0.7, 0.26], [0, 0.28]], hat, 0, hb - 0.03, 0, 18); }
    flatten(torso);
    const shoulder = b.face - 0.16, out = wide(shoulder);
    const arms = [-1, 1].map((s) => {
      const arm = group(lean, s * (out + 0.02), shoulder, 0);
      cyl(arm, 0.05, 0.04, 0.34, skin, 0, -0.17, 0); orb(arm, 0.075, skin, 0, -0.38, 0, 8); orb(arm, 0.055, skin, 0, 0, 0, 7);
      arm.userData.side = s;
      return flatten(arm);
    });
    const legs = (stands ? [-1, 1] : []).map((s) => {
      const leg = group(root, s * 0.13, 0.4, 0);
      cyl(leg, 0.06, 0.05, 0.34, skin, 0, -0.17, 0); cyl(leg, 0.062, 0.062, 0.08, white, 0, -0.27, 0);
      orb(leg, 0.095, band ?? blue, 0, -0.34, 0.05, 9).scale.set(0.85, 0.65, 1.45);
      return flatten(leg);
    });
    return { root, lean, arms, legs, walk: 0, size, at: null };
  }
  const bowler = player(world, 'chili', { band: gold, size: 1.02 });
  const umpire = player(world, 'radish', { hat: cream, band: black, size: 1.05 });
  const team = [
    { ...player(others, 'tomato', { band: blue }), home: [2.7, -5.2] },
    { ...player(others, 'onion', { band: gold }), home: [-2.5, -10.6] },
    { ...player(others, 'brinjal', { hat: white, band: red }), home: [2.1, -14.6] },
  ];
  const keeper = player(others, 'capsicum', { hat: red, band: gold, size: 0.92 });
  const kids = [['lemon', -9.9, 0.95], ['carrot', -9, 1], ['tomato', -7.7, 0.8], ['lemon', -6.7, 0.85]].map(([kind, z, size], i) => {
    const kid = player(world, kind, { size, stands: false, band: [red, blue, gold, pink][i] });
    kid.root.position.set(-4.75, 3.42, z);
    kid.root.rotation.y = 1.15;
    return kid;
  });

  // --- Spud's gear: legs with pads, arms and the bat. He faces -z.
  const stance = group(rider, -0.36, 0, 0);
  const pad = mat('pad', 0xf3eddc);
  const potato = mat('potato', 0xb98149);
  for (const [x, z] of [[-0.17, -0.12], [0.15, 0.1]]) {
    cyl(stance, 0.07, 0.07, 0.4, potato, x, 0.24, z);
    for (const a of [-0.075, 0, 0.075]) put(stance, new THREE.CapsuleGeometry(0.045, 0.3, 3, 8), pad, x + a, 0.27, z - 0.08);
    for (const y of [0.17, 0.35]) ring(stance, 0.1, 0.018, blue, x, y, z, Math.PI / 2);
    orb(stance, 0.11, white, x, 0.07, z - 0.06, 10).scale.set(0.85, 0.65, 1.5);
  }
  flatten(stance);
  const swing = group(rider, 0.02, 0.88, -0.2); // the hands: the bat turns around them
  const bat = group(swing);
  const blade = new THREE.Shape(); blade.moveTo(-0.115, -0.24); blade.lineTo(-0.045, -0.16); blade.lineTo(0.045, -0.16); blade.lineTo(0.115, -0.24); blade.lineTo(0.12, -0.82); blade.quadraticCurveTo(0.1, -0.9, 0, -0.9); blade.quadraticCurveTo(-0.1, -0.9, -0.12, -0.82); blade.closePath();
  const face = new THREE.ExtrudeGeometry(blade, { depth: 0.05, bevelSize: 0.012, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 5 }).translate(0, 0, -0.03);
  const uv = face.attributes.uv, spot = face.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, spot.getX(i) / 0.27 + 0.5, (spot.getY(i) + 0.92) / 0.78);
  put(bat, face, mat('bat', 0xd2a86c, { map: 'bat' }));
  put(bat, new THREE.ConeGeometry(0.05, 0.62, 4), mat('bat', 0xd2a86c), 0, -0.52, 0.035);
  cyl(bat, 0.03, 0.034, 0.34, black, 0, -0.02, 0); for (let i = 0; i < 7; i++) ring(bat, 0.034, 0.008, red, 0, -0.14 + i * 0.04, 0, Math.PI / 2, 0, 6.2832, 8);
  for (const y of [0.05, -0.09]) { orb(bat, 0.085, pad, 0, y, 0, 9).scale.set(1.1, 0.8, 1.1); for (let i = 0; i < 3; i++) orb(bat, 0.035, blue, -0.04 + i * 0.04, y, -0.08, 6); }
  flatten(bat);
  const sleeves = [[-0.72, 0.74, -0.12], [-0.06, 0.72, 0.06]].map((from) => ({ from: new THREE.Vector3(...from), mesh: put(rider, new THREE.CylinderGeometry(0.05, 0.065, 1, 8), potato) }));

  // --- The ball, its trail and dust.
  const ball = put(world, new THREE.SphereGeometry(0.1, 16, 12), mat('ball', 0xd8262a, { shine: 0.5, glow: 0.8 }));
  const TRAIL = 16, DUST = 9;
  const many = (geometry, m, n) => { const o = new THREE.InstancedMesh(geometry, m, n); o.frustumCulled = false; world.add(o); return o; };
  const trail = many(new THREE.SphereGeometry(0.09, 8, 6), mat('trail', 0xffb25a, { opacity: 0.42, glow: 1.6 }), TRAIL);
  const dust = many(new THREE.IcosahedronGeometry(0.12, 1), mat('dust', 0xdcc8a4, { opacity: 0.4 }), DUST);
  const spotAt = new THREE.Matrix4();

  // --- Giant household things.
  const matchbox = group(props, -2.7, 0.4, -6.2, 0.5); cube(matchbox, 2, 0.75, 1.3, gold, 0, 0, 0); cube(matchbox, 2.02, 0.5, 0.9, red, 0, 0.14, 0); cube(matchbox, 1.8, 0.6, 1.15, cream, 0.5, 0, 0);
  for (let i = 0; i < 4; i++) { cyl(matchbox, 0.05, 0.05, 1.7, cream, -0.1 + i * 0.1, 0.42, -0.5 + i * 0.27, 0, 0, 1.52); orb(matchbox, 0.1, red, 0.76 + i * 0.1, 0.46, -0.5 + i * 0.27, 8); }
  const spool = group(props, 2.9, 0, -10.8); cyl(spool, 0.8, 0.8, 0.2, wood, 0, 0.1, 0, 0, 0, 0, 24); cyl(spool, 0.8, 0.8, 0.2, wood, 0, 1.7, 0, 0, 0, 0, 24); cyl(spool, 0.6, 0.6, 1.4, blue, 0, 0.9, 0, 0, 0, 0, 24); for (let i = 0; i < 9; i++) ring(spool, 0.61, 0.05, blue, 0, 0.3 + i * 0.15, 0, Math.PI / 2, 0, 6.2832, 16);
  const pencil = group(props, 2.6, 0.2, -3.4, 0.25); cyl(pencil, 0.2, 0.2, 3.6, gold, 0, 0, 0, Math.PI / 2, 0, 0, 6); put(pencil, new THREE.ConeGeometry(0.2, 0.5, 6), cream, 0, 0, -2.05, -Math.PI / 2); put(pencil, new THREE.ConeGeometry(0.07, 0.18, 6), black, 0, 0, -2.22, -Math.PI / 2); cyl(pencil, 0.21, 0.21, 0.3, steel, 0, 0, 1.9, Math.PI / 2); cyl(pencil, 0.2, 0.2, 0.25, pink, 0, 0, 2.15, Math.PI / 2);
  for (const g of [matchbox, spool, pencil]) flatten(g);

  // --- The play.
  const bowlerAt = (p) => (p < RUN ? [mix(0.95, 0.55, p / RUN), mix(-15.4, -8.7, (p / RUN) ** 1.25)] : p < 2.5 ? [mix(0.55, 0.75, part(p, RUN, 2.5)), mix(-8.7, -7.3, ease((p - RUN) / 0.8))] : [mix(0.75, 0.95, ease((p - 3.4) / 2.9)), mix(-7.3, -15.4, ease((p - 3.4) / 2.9))]);
  const from = [0, 0, 0];
  function ballAt(p, shot, out) {
    const [bx, bz] = bowlerAt(Math.max(0, p));
    const set = (x, y, z) => { out[0] = x; out[1] = y; out[2] = z; return out; };
    if (p < RUN) { const up = part(p, RUN - 0.25, RUN); return set(bx + 0.32, mix(0.75, 1.75, up), bz + mix(0.1, 0.25, up)); }
    const bounce = [0.3, 0.1, -2.9];
    if (p < PITCH) { const t = part(p, RUN, PITCH); return set(mix(0.87, bounce[0], t), mix(1.75, 0.1, t ** 1.5), mix(-8.45, bounce[2], t)); }
    if (p < HIT) { const t = part(p, PITCH, HIT); return set(mix(bounce[0], CONTACT[0], t), mix(0.1, CONTACT[1], Math.sin(t * 1.57)), mix(bounce[2], CONTACT[2], t)); }
    const { end, high, who } = shot, back = 4.9;
    if (p < back) {
      if (who === -2) { const t = part(p, HIT, HIT + 0.2); if (t < 1) return set(CONTACT[0], mix(0.5, 0.6, t), mix(CONTACT[2], 0.7, t)); const q = part(p, HIT + 0.2, 3.7); return set(mix(CONTACT[0], end[0], q), 0.1 + Math.abs(Math.cos(q * 6)) * 0.5 * (1 - q) + part(p, 4.4, 4.7) * 0.8, mix(0.7, end[2], q)); }
      const air = who === -1 ? 1 : 0.62, t = part(p, HIT, 4.3), along = 1 - (1 - t) ** 1.7;
      const y = t < air ? mix(CONTACT[1], end[1], t / air) + Math.sin((t / air) * Math.PI) * high : end[1] + Math.abs(Math.sin(((t - air) / (1 - air)) * Math.PI * 2)) * high * 0.16 * (1 - t) / (1 - air);
      const held = who === -1 ? 0 : part(p, 4.4, 4.7) * 0.8;
      return set(mix(CONTACT[0], end[0], along), y + held, mix(CONTACT[2], end[2], along));
    }
    const t = part(p, back, 5.8), [x, z] = [bx + 0.3, bz + 0.1];
    return set(mix(end[0], x, t), mix(end[1] + 0.8, 0.8, t) + Math.sin(t * Math.PI) * 1.9, mix(end[2], z, t));
  }

  // Moves a player to a place. The legs follow the distance, and the player turns to where it goes.
  function step(one, x, z, faceX, faceZ, dt, { crouch = 0, arms = 0, hop = 0 } = {}) {
    const first = !one.at;
    one.at ??= { x, z, turn: Math.atan2(faceX - x, faceZ - z), arms };
    const k = first ? 1 : 1 - Math.exp(-dt * 11), at = one.at;
    const dx = (x - at.x) * k, dz = (z - at.z) * k, gone = Math.hypot(dx, dz), pace = dt > 0 ? gone / dt : 0;
    at.x += dx; at.z += dz; one.walk += gone * 4.2;
    const want = pace > 1 ? Math.atan2(dx, dz) : Math.atan2(faceX - at.x, faceZ - at.z);
    at.turn += Math.atan2(Math.sin(want - at.turn), Math.cos(want - at.turn)) * k;
    at.arms += (arms - at.arms) * k;
    const stride = Math.min(1, pace / 3), cycle = Math.sin(one.walk);
    one.root.position.set(at.x, Math.abs(cycle) * 0.09 * stride + hop - crouch * 0.12, at.z);
    one.root.rotation.y = at.turn;
    one.lean.rotation.x = stride * 0.2 + crouch * 0.35;
    one.legs.forEach((leg, i) => { leg.rotation.x = (i ? 1 : -1) * cycle * 0.95 * stride - crouch * 0.3; });
    one.arms.forEach((arm, i) => {
      const s = arm.userData.side;
      arm.rotation.set(mix((i ? -1 : 1) * cycle * 1.1 * stride - crouch * 0.9, -2.8, at.arms), 0, s * mix(0.45, 0.3, at.arms));
    });
  }

  let clock = null, shift = 0.35, last = 0, cheer = -9, shout = -9;
  const here = [0, 0, 0], hands = new THREE.Vector3(), gap = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const pose = (p, bowled) => { // the angle of the bat: 0 hangs down, minus is behind Spud
    if (p < RUN - 0.1) return -0.32 + Math.max(0, Math.sin(p * 9)) * 0.13;
    if (p < HIT - 0.16) return mix(-0.32, -2.35, ease((p - RUN + 0.1) / 0.5));
    if (p < HIT + 0.3) return mix(-2.35, bowled ? 1.5 : 2.5, part(p, HIT - 0.16, HIT + 0.3) ** 0.8);
    return mix(bowled ? 1.5 : 2.5, -0.32, ease((p - 3.7) / 0.7));
  };

  function update({ time, camera }) {
    const dt = clock === null ? 0 : Math.max(0, time - clock);
    clock = time;
    const total = time + shift, p = total % LOOP, shot = SHOTS[Math.floor(total / LOOP) % SHOTS.length];
    const before = last;
    last = p;
    for (const s of [-1, 1]) sides[s].visible = !(Math.abs(camera.x) > 3 && Math.sign(camera.x) === s);
    const terrace = sides[-1].visible;
    for (const kid of kids) kid.root.visible = terrace;
    for (const [o, x] of washing) o.rotation.set(Math.sin(time * 1.5 + x) * 0.13, 0, Math.sin(time * 1.1 + x * 2) * 0.025);

    const bowled = shot.who === -2, six = shot.who === -1;
    const glad = (time >= cheer && time - cheer < 2.4) || (six && p > 3.6 && p < 5.2);
    const appeal = (time >= shout && time - shout < 2) || (bowled && p > 2.8 && p < 4.5);
    const hop = (n) => (glad || appeal ? Math.abs(Math.sin(time * 7 + n)) * 0.24 : 0);
    // The sounds come at the moment that the picture shows them. A jump in time makes no sound.
    const at = (name, t) => { if (before < t && p >= t && p - before < 0.5) sfx(name); };
    at('steps', 0.1);
    at('bounce', PITCH);
    at(bowled ? 'wicket' : 'bat', HIT);
    if (bowled) at('appeal', 2.8);
    else if (six) at('cheer', 3.6);
    else at('catch', 4.4);
    ballAt(p, shot, here);
    ball.position.fromArray(here);
    ball.rotation.set(-time * 9, time * 2, 0);
    ball.visible = !(six && p > 4.3 && p < 4.9);
    const fast = (p > RUN && p < 4.2) || (p > 4.9 && p < 5.8);
    for (let i = 0; i < TRAIL; i++) {
      const q = p - (i + 1) * 0.022, k = fast && q > RUN && !(p > 4.9 && q < 4.9) ? 1 - i / TRAIL : 0;
      ballAt(q, shot, from);
      trail.setMatrixAt(i, spotAt.makeScale(k, k, k).setPosition(from[0], from[1], from[2]));
    }
    trail.instanceMatrix.needsUpdate = true;
    const since = p < HIT ? p - PITCH : p - HIT, home = p < HIT ? [0.3, 0.05, -2.9] : CONTACT;
    for (let i = 0; i < DUST; i++) {
      const t = since / 0.55, k = t > 0 && t < 1 ? Math.sin(t * Math.PI) * (0.5 + (i % 3) * 0.3) : 0, a = i * 2.4;
      dust.setMatrixAt(i, spotAt.makeScale(k, k, k).setPosition(home[0] + Math.sin(a) * t * 0.45, home[1] + t * (0.12 + (i % 4) * 0.09), home[2] + Math.cos(a) * t * 0.45));
    }
    dust.instanceMatrix.needsUpdate = true;

    const fall = bowled ? ease((p - HIT - 0.18) / 0.5) * (1 - ease((p - 5.6) / 0.6)) : 0;
    loose.forEach((o, i) => {
      const s = i - 1;
      o.position.set((s ? s * 0.122 : 0.01) + s * fall * 0.4, mix(s ? 0.65 : 0.795, 0.08, fall * fall) + Math.sin(fall * Math.PI) * 0.35, fall * (0.5 + i * 0.16));
      o.rotation.set(fall * (3.1 + i), s * 0.1 + fall * s, fall * s * 0.6);
    });

    const [bx, bz] = bowlerAt(p);
    step(bowler, bx, bz, p > 3 && !appeal ? here[0] : 0, p > 3 && !appeal ? here[2] : 0, dt, { arms: glad || appeal ? 1 : 0, hop: Math.max(hop(0), p > 1.4 && p < 1.75 ? Math.sin(part(p, 1.4, 1.75) * Math.PI) * 0.28 : 0) });
    if (p > 1.35 && p < 2.15) { // the arm goes over
      bowler.arms[1].rotation.set(mix(0.5, 5.4, part(p, 1.35, 2.05)), 0, 0.12);
      bowler.arms[0].rotation.set(mix(-2.6, 0.7, part(p, 1.45, 1.95)), 0, -0.15);
    }
    step(umpire, -1.15, -10.6, 0, 0, dt);
    if (appeal || glad) umpire.arms[1].rotation.set(-3, 0, 0.1);
    if (glad) umpire.arms[0].rotation.set(-3, 0, -0.1);
    team.forEach((one, i) => {
      const goes = shot.who === i, t = goes ? ease((p - HIT - 0.15) / 1.55) * (1 - ease((p - 5) / 1.3)) : 0;
      const x = mix(one.home[0], shot.end[0] + (goes ? 0.25 : 0), t), z = mix(one.home[1], shot.end[2] - (goes ? 0.3 : 0), t);
      const stoop = goes && p > 4 && p < 4.6 ? 1.3 : p > 1 && p < HIT ? 0.7 : 0;
      step(one, x, z, here[0], here[2], dt, { crouch: stoop, arms: glad || appeal || (goes && p > 4.75 && p < 5.1) ? 1 : 0, hop: hop(i * 1.3) });
    });
    step(keeper, -0.95, 2.35, bowled ? here[0] : 0.2, bowled ? here[2] - 0.6 : -4, dt, { crouch: p < 3 ? 1 : 0.2, arms: appeal ? 1 : 0, hop: appeal ? hop(2) : 0 });
    kids.forEach((kid, i) => {
      const joy = glad ? 1 : p > HIT && p < 4 ? 0.5 : 0;
      kid.root.position.y = 3.42 + Math.abs(Math.sin(time * (3 + joy * 5) + i * 1.7)) * (0.04 + joy * 0.2);
      kid.root.rotation.z = Math.sin(time * 2 + i) * 0.05;
      kid.arms.forEach((arm, k) => { arm.rotation.set(i % 2 || joy ? -2.7 : -1.3, 0, (k ? 1 : -1) * (0.35 + Math.sin(time * (4 + joy * 6) + i * 2 + k) * 0.25)); });
    });

    const happy = glad && !(p > RUN - 0.1 && p < HIT + 0.4);
    const angle = happy ? 2.9 + Math.sin(time * 9) * 0.2 : pose(p, bowled), high = clamp((Math.abs(angle) - 0.4) / 2);
    swing.position.set(mix(0.02, -0.02, high), mix(0.88, 1, high), mix(-0.22, angle < 0 ? 0.1 : -0.42, high));
    swing.rotation.set(angle, 0, mix(0.1, angle < 0 ? 0.35 : -0.5, high));
    for (const { from: start, mesh: sleeve } of sleeves) {
      hands.copy(swing.position);
      gap.copy(hands).sub(start);
      sleeve.position.copy(start).addScaledVector(gap, 0.5);
      sleeve.scale.y = gap.length();
      sleeve.quaternion.setFromUnitVectors(UP, gap.normalize());
    }
  }

  return {
    world, rider, others, props, update,
    seat: [-0.36, 0.86, 0],
    wheels: [[-0.55, -0.1], [-0.2, 0.1]],
    lamps: [],
    labels: [['Boundary', 0.4, 0.3, -20], ['Kids\' stand', -4.4, 4.7, -8], ['Bowler\'s end', 0.25, 1, -10], ['Crease', 1.3, 0.2, -0.75]],
    ground: { y: 0, width: 7.2, length: 34, pace: 0 },
    base: 0xcdae81, // the ground under all of it, so no view shows its edge
    sky: { day: 0xe9d3ae, night: 0x2a2850, dayArt: 'sky-day', nightArt: 'sky-night' },
    actions: [
      // The ball jumps to just before the bat, so that the shot and the sound come together.
      { label: 'Swing', sound: 'hit', run() { shift += (HIT - 0.12 - last + LOOP) % LOOP; } },
      { label: 'Cheer', sound: 'cheer', run() { cheer = clock ?? 0; } },
      { label: 'Howzat', sound: 'call', run() { shout = clock ?? 0; } },
    ],
    views: {
      chase: { position: [0.95, 2.35, 4.5], target: [0, 0.85, -3], fov: 50 },
      side: { position: [6.2, 1.8, -1.1], target: [0, 0.95, -1], fov: 46 },
      low: { position: [1.25, 0.35, -3], target: [-0.15, 0.95, 0], fov: 56 },
      top: { position: [0, 13, -1.8], target: [0, 0, -2.6], fov: 46 },
      iso: { position: [6.7, 7.85, -9], target: [-0.3, 0.8, -2], fov: 30 },
    },
  };
}
