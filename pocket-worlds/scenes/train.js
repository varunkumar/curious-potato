// The country train. The engine stays at the origin and the land moves past it in pieces of 10 units.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { animal, animate, flock, loop, stroll } from '../animals/index.js';

const LENGTH = 120, AHEAD = 62, SLEEPER = 0.75;

export default function create({ THREE, paint, kit }) {
  const { mesh, box } = kit;
  const G = () => new THREE.Group();
  const world = G(), rider = G(), others = G(), props = G();
  let seed = 7;
  const rnd = (lo = 0, hi = 1) => { seed = (seed * 16807) % 2147483647; return lo + (seed / 2147483647) * (hi - lo); };
  const mats = {};
  const def = (name, color, extra) => { mats[name] = paint.material(name, { color, ...extra }); };
  const M = (name) => mats[name];
  for (const [name, color] of [['grass', 0x7c9a45], ['gravel', 0x8a7f74], ['dirt', 0xb58a5c], ['paddy', 0x6c9a4a], ['leaf', 0x3f6e2c], ['rock', 0x6f8a76],
    ['stone', 0x97897a], ['tile', 0xb35333], ['thatch', 0xb08d4e], ['wood', 0x6d4c36], ['wall-1', 0xe6cfa6], ['wall-2', 0x86b8bd], ['wall-3', 0xe8a578]]) def(name, color, { map: name, shine: 0.08, glow: name.startsWith('wall') ? 0.35 : 0 });
  def('water', 0x3f7f86, { map: 'water', shine: 0.88 });
  def('coach', 0x7c1f2b, { map: 'coach', shine: 0.6, glow: 0.12 });
  def('board', 0xf3c61d, { map: 'board', glow: 0.8 });
  for (const [name, color, shine] of [['green', 0x17604a, 0.72], ['black', 0x202126, 0.5], ['red', 0xb8281f, 0.6], ['steel', 0xb9c0c8, 0.8], ['brass', 0xd9a02f, 0.82], ['copper', 0xb8683a, 0.8],
    ['maroon', 0x7c1f2b, 0.6], ['cream', 0xf0e0ba, 0.4], ['roof', 0x8d9296, 0.35], ['iron', 0x8a4234, 0.35], ['coal', 0x17171a, 0.55], ['reed', 0x6b8f34, 0.1], ['rice', 0x7fb63f, 0.1],
    ['mustard', 0xf0c21c, 0.1], ['palm', 0x4f8a35, 0.25], ['bark', 0x7a6048, 0.05], ['spud', 0xc99a5b, 0.2], ['white', 0xf4efe4, 0.2], 
    ['horn', 0x3a322c, 0.3], ['cloth0', 0xd9416a, 0.1], ['cloth1', 0xf08a24, 0.1], ['cloth2', 0x2f7fb8, 0.1], ['cloth3', 0x3f9a5a, 0.1], ['clay', 0xb4613a, 0.2]]) def(name, color, { shine });
  def('lamp', 0xfff0b8, { glow: 2.4, shine: 0.6 });
  def('inside', 0xffd28a, { glow: 1.1 });
  def('smoke', 0xf2f0ec, { opacity: 0.36, shine: 0 });

  // One mesh for each material: many details, few draw calls.
  function bake(group) {
    group.position.set(0, 0, 0);
    group.updateMatrixWorld(true);
    const sets = new Map();
    group.traverse((o) => {
      if (!o.isMesh) return;
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      sets.set(o.material, [...(sets.get(o.material) ?? []), g]);
      o.geometry.dispose();
    });
    group.clear();
    for (const [material, list] of sets) {
      mesh(group, mergeGeometries(list), material);
      for (const g of list) g.dispose();
    }
    return group;
  }
  const at = (parent, x, y, z, turn = 0, size = 1) => { const g = G(); g.position.set(x, y, z); g.rotation.y = turn; g.scale.setScalar(size); parent.add(g); return g; };
  const tile = (geometry, u, v) => { const uv = geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v); return geometry; };
  const cyl = (p, r1, r2, h, m, x, y, z, n = 12) => mesh(p, new THREE.CylinderGeometry(r1, r2, h, n), M(m), x, y, z);
  const ball = (p, r, m, x, y, z, sx = 1, sy = 1, sz = 1, n = 10) => { const o = mesh(p, new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), M(m), x, y, z); o.scale.set(sx, sy, sz); return o; };
  const b = (p, w, h, d, m, x, y, z) => box(p, w, h, d, M(m), x, y, z);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const Y = V(0, 1, 0);
  function bar(p, from, to, r, m, n = 5) { // a rod between two points
    const a = V(...from), d = V(...to).sub(a);
    const o = mesh(p, new THREE.CylinderGeometry(r, r, d.length(), n, 1, r < 0.06), M(m));
    o.position.copy(a).addScaledVector(d, 0.5);
    o.quaternion.setFromUnitVectors(Y, d.normalize());
    return o;
  }
  const tube = (p, points, r, m, steps = 8, n = 5) => mesh(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((q) => V(...q))), steps, r, n), M(m));
  const lathe = (p, points, m, x, y, z, n = 24) => mesh(p, new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), n), M(m), x, y, z);
  const extrude = (p, points, depth, m, x, y, z) => mesh(p, new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([a, c]) => new THREE.Vector2(a, c))), { depth, bevelEnabled: false }), M(m), x, y, z);

  // Nature
  function blob(p, r, m, x, y, z, flat = 0.75) {
    const g = new THREE.IcosahedronGeometry(r, 1);
    const a = g.attributes.position, k = rnd(0, 9);
    for (let i = 0; i < a.count; i++) {
      const s = 1 + 0.16 * Math.sin(a.getX(i) / r * 5 + k) * Math.cos(a.getZ(i) / r * 6 + k) + 0.07 * Math.sin(a.getY(i) / r * 11 + k);
      a.setXYZ(i, a.getX(i) * s, a.getY(i) * s * flat, a.getZ(i) * s);
    }
    g.computeVertexNormals();
    return mesh(p, tile(g, 3 * r + 1, 2 * r + 1), M(m), x, y, z);
  }
  function tree(p, x, z, size = 1) {
    const g = at(p, x, 0, z, rnd(0, 6), size);
    tube(g, [[0, -0.1, 0], [0.08, 0.8, 0.05], [-0.05, 1.6, 0]], 0.15, 'bark', 4, 6);
    for (const s of [-1, 1]) bar(g, [0, 1.2, 0], [s * 0.6, 2, s * 0.2], 0.07, 'bark');
    for (const [a, c, d, r] of [[0, 2.7, 0, 0.95], [0.75, 2.2, 0.2, 0.7], [-0.7, 2.25, -0.2, 0.75], [0.1, 2.1, -0.75, 0.65], [-0.1, 2.15, 0.7, 0.65]]) blob(g, r, 'leaf', a, c, d);
  }
  function banyan(p, x, z, size = 1) {
    const g = at(p, x, 0, z, rnd(0, 6), size);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9, r = 0.35;
      tube(g, [[Math.cos(a) * 0.85, -0.05, Math.sin(a) * 0.85], [Math.cos(a) * r, 0.5, Math.sin(a) * r], [Math.cos(a + 0.7) * 0.25, 1.6, Math.sin(a + 0.7) * 0.25], [Math.cos(a) * 1.6, 2.9, Math.sin(a) * 1.6]], 0.2, 'bark', 7, 6);
    }
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.9 + (i % 4) * 0.42; bar(g, [Math.cos(a) * r, 2.7, Math.sin(a) * r], [Math.cos(a) * r * 1.03, i % 3 ? rnd(0.7, 1.6) : 0, Math.sin(a) * r * 1.03], i % 3 ? 0.018 : 0.05, 'bark', 4); }
    for (let i = 0; i < 9; i++) { const a = i * 0.785; blob(g, i ? rnd(0.95, 1.3) : 1.6, 'leaf', i ? Math.cos(a) * 1.75 : 0, i ? rnd(2.8, 3.3) : 3.8, i ? Math.sin(a) * 1.75 : 0, 0.62); }
  }
  function frond(length, drop) { // leaf with a row of leaflets on each side
    const points = [], normals = [], uvs = [];
    const spine = (t) => [t * length, 0.45 * Math.sin(t * 2.2) * length * 0.5 - drop * t * t, 0];
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) {
      const t = i / 8 + 0.06, w = length * 0.3 * Math.sin(Math.min(1, t + 0.12) * Math.PI * 0.86 + 0.2);
      const [x1, y1] = spine(t), [x2, y2] = spine(t + 0.115);
      const tri = [[x1, y1, 0], [x2, y2, 0], [x2 + 0.12, y2 - w * 0.55, s * w]];
      for (const face of [tri, [tri[0], tri[2], tri[1]]]) for (const q of face) { points.push(...q); normals.push(0, 0.9, s * 0.4); uvs.push(0, 0); }
    }
    const g = new THREE.BufferGeometry();
    for (const [key, list, n] of [['position', points, 3], ['normal', normals, 3], ['uv', uvs, 2]]) g.setAttribute(key, new THREE.Float32BufferAttribute(list, n));
    return g;
  }
  function palm(p, x, z, size = 1) {
    const g = at(p, x, 0, z, rnd(0, 6), size), lean = rnd(0.2, 0.9);
    tube(g, [[0, -0.1, 0], [lean * 0.25, 1.3, 0], [lean * 0.6, 2.6, 0], [lean, 3.7, 0]], 0.085, 'bark', 6, 6);
    for (let i = 0; i < 9; i++) mesh(g, frond(rnd(1.3, 1.7), i % 2 ? 1.3 : 0.6), M('palm'), lean, 3.7, 0).rotation.y = i * 0.7 + rnd(0, 0.2);
    for (let i = 0; i < 4; i++) ball(g, 0.1, 'clay', lean + Math.cos(i * 1.6) * 0.13, 3.58, Math.sin(i * 1.6) * 0.13, 1, 1, 1, 4);
  }
  function tufts(p, n, x1, x2, z1, z2, m = 'reed', h = 0.3, y = 0) {
    for (let i = 0; i < n; i++) {
      const x = rnd(x1, x2), z = rnd(z1, z2);
      for (let k = 0; k < 2; k++) {
        const o = mesh(p, new THREE.ConeGeometry(0.035 + h * 0.03, h * rnd(0.7, 1.2), 3, 1, true), M(m), x + rnd(-0.08, 0.08), y + h / 2, z + rnd(-0.08, 0.08));
        o.rotation.set(rnd(-0.4, 0.4), 0, rnd(-0.4, 0.4));
      }
    }
  }
  const bush = (p, x, z, r = 0.5) => { blob(p, r, 'leaf', x, r * 0.5, z); blob(p, r * 0.7, 'leaf', x + r * 0.8, r * 0.35, z + r * 0.3); };
  const rocks = (p, x, y, z, n = 3) => { for (let i = 0; i < n; i++) { const o = mesh(p, new THREE.DodecahedronGeometry(rnd(0.15, 0.4)), M('stone'), x + rnd(-0.8, 0.8), y, z + rnd(-0.8, 0.8)); o.scale.y = 0.7; o.rotation.y = rnd(0, 6); } };
  function field(p, x, z, w, d, crop = 'rice') {
    if (crop === 'rice') mesh(p, tile(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), w / 4, d / 4), M('paddy'), x, 0.03, z);
    for (const s of [-1, 1]) { b(p, w + 0.3, 0.16, 0.22, 'dirt', x, 0.06, z + s * d / 2); b(p, 0.22, 0.16, d, 'dirt', x + s * w / 2, 0.06, z); }
    tufts(p, Math.round(w * d * (crop === 'rice' ? 0.75 : 1.3)), x - w / 2 + 0.3, x + w / 2 - 0.3, z - d / 2 + 0.3, z + d / 2 - 0.3, crop, crop === 'rice' ? 0.34 : 0.45);
  }

  // Village life. The people are potatoes too.
  function potato(p, x, y, z, turn = 0, cloth = 0, size = 1) {
    const g = at(p, x, y, z, turn, size);
    ball(g, 0.3, 'spud', 0, 0.42, 0, 0.88, 1.2, 0.85, 9);
    lathe(g, [[0.2, 0.03], [0.3, 0.14], [0.31, 0.38], [0.26, 0.42]], `cloth${cloth}`, 0, 0, 0, 9);
    for (const s of [-1, 1]) {
      ball(g, 0.05, 'white', s * 0.1, 0.56, -0.23, 1, 1.2, 0.6, 5);
      ball(g, 0.025, 'horn', s * 0.1, 0.56, -0.265, 1, 1.2, 0.6, 4);
      bar(g, [s * 0.24, 0.42, 0], [s * 0.4, s > 0 ? 0.68 : 0.24, -0.08], 0.03, 'spud');
    }
    if (cloth % 2) mesh(g, new THREE.TorusGeometry(0.15, 0.07, 4, 9).rotateX(Math.PI / 2), M('white'), 0, 0.74, 0);
    return g;
  }
  function house(p, x, z, turn, n, thatch, size = 1) {
    const g = at(p, x, 0, z, turn, size), roof = thatch ? 'thatch' : 'tile';
    b(g, 3.1, 0.2, 2.6, 'stone', 0, 0.08, 0);
    b(g, 2.6, 1.6, 2, `wall-${n}`, 0, 0.95, 0);
    extrude(g, [[-1, 0], [1, 0], [0, 0.85]], 2.6, `cloth1`, -1.3, 1.75, 0).rotation.y = Math.PI / 2;
    for (const s of [-1, 1]) {
      const o = mesh(g, tile(new THREE.BoxGeometry(3.2, thatch ? 0.18 : 0.09, 1.65), 2, 1), M(roof), 0, 2.08, s * 0.66);
      o.rotation.x = s * 0.7;
      cyl(g, 0.05, 0.06, 1.4, 'wood', s * 1.25, 0.85, 1.35, 6);
    }
    bar(g, [-1.62, 2.62, 0], [1.62, 2.62, 0], 0.09, roof, 6);
    for (let i = 0; i < 3; i++) lathe(g, [[0.05, 0], [0.16, 0.08], [0.17, 0.18], [0.08, 0.28], [0.11, 0.33]], 'clay', 1.55 + (i % 2) * 0.3, i === 2 ? 0.3 : 0, 0.9 - i * 0.15, 8);
  }
  function haystack(p, x, z, size = 1) {
    const g = at(p, x, 0, z, 0, size);
    lathe(g, [[0.75, 0], [0.95, 0.4], [0.85, 0.9], [0.45, 1.4], [0.05, 1.75]], 'thatch', 0, 0, 0, 14);
    bar(g, [0, 1.6, 0], [0, 2, 0], 0.03, 'wood');
  }
  const rotors = [];
  function windpump(p, x, z, size) { // steel wind pump: lattice tower, many blades
    const g = at(p, x, 0, z, 0, size), foot = 0.9, top = 0.14, h = 5;
    const leg = (sx, sz, t) => { const r = foot + (top - foot) * t; return [sx * r, h * t, sz * r]; };
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    corners.forEach((c, i) => {
      const d = corners[(i + 1) % 4];
      bar(g, leg(...c, 0), leg(...c, 1), 0.045, 'steel');
      for (let k = 0; k < 4; k++) { bar(g, leg(...c, k / 4), leg(...d, (k + 1) / 4), 0.02, 'steel', 4); bar(g, leg(...c, (k + 1) / 4), leg(...d, (k + 1) / 4), 0.025, 'steel', 4); }
    });
    b(g, 0.03, 0.55, 0.8, 'red', 0, 5.2, -1.1);
    bar(g, [0, 5.2, -0.9], [0, 5.2, 0.4], 0.05, 'steel');
    lathe(g, [[1, 0], [1.05, 0.5], [0.95, 0.5], [0.95, 0.35], [0, 0.35]], 'stone', 1.9, 0, 0, 16);
    const rotor = G();
    for (let i = 0; i < 14; i++) {
      const blade = at(rotor, 0, 0, 0); blade.rotation.z = i * Math.PI / 7;
      b(blade, 0.3, 0.8, 0.02, i % 7 ? 'white' : 'red', 0, 0.85, 0).rotation.y = 0.5;
    }
    for (const r of [0.5, 1.1]) mesh(rotor, new THREE.TorusGeometry(r, 0.02, 4, 24), M('steel'));
    bake(rotor); rotor.position.set(x, 5.2 * size, z + 0.45 * size); rotor.scale.setScalar(size);
    rotors.push(rotor);
    return rotor;
  }

  // The land, in pieces: [all, near left, near right]. The near ones hide when the camera is on their side.
  const items = [];
  const put = (parent, object, z, side = 0) => { parent.add(object); items.push([object, z, side]); return object; };
  function piece(z, build, river) {
    const mid = G(), left = G(), right = G(), long = river ? 3 : 10, starts = river ? [-8.5, 8.5] : [0];
    for (const c of starts) {
      mesh(mid, tile(new THREE.PlaneGeometry(130, long).rotateX(-Math.PI / 2), 22, long / 6), M('grass'), 0, 0, c);
      mesh(mid, tile(new THREE.PlaneGeometry(1.7, long).rotateX(-Math.PI / 2), 1, long / 2), M('dirt'), -8.2, 0.02, c);
      const bed = extrude(mid, [[-1.7, 0], [1.7, 0], [1.15, 0.13], [-1.15, 0.13]], long, 'gravel', 0, 0, c - long / 2);
      tile(bed.geometry, 0.8, 0.8);
    }
    for (const c of river ? [-5, 5] : [0]) { // telegraph poles and wires
      const low = river ? -1.8 : 0;
      cyl(left, 0.06, 0.09, 4.7 - low, 'wood', -3.3, (4.7 + low) / 2, c, 8);
      for (const y of [4.45, 4.05]) {
        b(left, 1.1, 0.07, 0.07, 'wood', -3.3, y, c);
        for (const dx of [-0.48, 0.48]) {
          cyl(left, 0.03, 0.045, 0.11, 'white', -3.3 + dx, y + 0.08, c, 6);
          tube(left, [0, 0.25, 0.5, 0.75, 1].map((t) => [-3.3 + dx, y + 0.13 - Math.sin(t * Math.PI) * 0.45, c - t * 10]), 0.012, 'black', 5, 3);
        }
      }
    }
    const turning = build(mid, left, right);
    if (!river) for (const [g, s] of [[left, -1], [right, 1]]) { tufts(mid, 9, s > 0 ? 1.9 : -7, s > 0 ? 8 : -1.9, -5, 5); tufts(mid, 5, s > 0 ? 2.2 : -6.5, s > 0 ? 6.5 : -2.2, -5, 5, s > 0 ? 'mustard' : 'white', 0.2); if (rnd() > 0.4) rocks(g, s * rnd(2.4, 5), 0.05, rnd(-4, 4)); }
    [mid, left, right].forEach((g, i) => put(world, bake(g), z, [0, -1, 1][i]));
    if (turning) put(world, turning, z + turning.position.z);
  }

  const paddies = (p, side) => { field(p, side * 14, -2.4, 6.4, 4.6); field(p, side * 14, 2.5, 6.4, 4.6); field(p, side * 21, 0, 6.6, 9.4); };
  const L = [];
  L[0] = (m, l, r) => { // village
    house(m, -11.4, -2.5, Math.PI / 2, 1, false); house(m, -12, 2.4, Math.PI / 2 - 0.2, 2, true); house(m, -16.5, 0, Math.PI / 2, 3, false, 1.2); house(m, -17, -5, 1.2, 1, true);
    palm(m, -14, 0.4); palm(m, -10, 4.7, 1.1); tree(m, -20, 3, 1.4); potato(m, -9.7, 0, 0.2, -1.6, 0); potato(m, -9.8, 0, 1, -1, 1, 0.75);
    for (const [i, x] of [0, 1, 2, 3].entries()) { const o = b(m, 0.5, 0.6, 0.02, `cloth${i}`, -14.6 + x * 0.62, 1.1, 4.4); o.rotation.x = 0.1; }
    bar(m, [-15, 1.42, 4.4], [-12.3, 1.42, 4.4], 0.012, 'white', 3); for (const x of [-15, -12.3]) bar(m, [x, 0, 4.4], [x, 1.5, 4.4], 0.04, 'wood');
    paddies(m, 1); palm(m, 10.7, 1); bush(r, 5, 2); palm(r, 7.4, -3, 0.9);
  };
  L[1] = (m, l, r) => { paddies(m, -1); paddies(m, 1); palm(m, -17.6, 0, 1.2); palm(m, -10.4, -4.6, 1.05); palm(m, 17.5, 3); bush(l, -5.6, -2, 0.45); bush(r, 4.6, -3, 0.5); tree(m, 27, 0, 1.5); tree(m, -27, 1, 1.6); };
  L[2] = (m, l, r) => { // station on the left
    mesh(l, tile(new THREE.BoxGeometry(3, 0.5, 13), 1.5, 6), M('stone'), -2.95, 0.25, 0); b(l, 0.16, 0.05, 13, 'white', -1.55, 0.52, 0);
    const g = at(l, -5.6, 0.1, 0, Math.PI / 2, 1);
    b(g, 6, 2.1, 2, 'wall-1', 0, 1.05, 0);
    for (const s of [-1, 1]) { const o = mesh(g, tile(new THREE.BoxGeometry(6.8, 0.1, 1.75), 5, 1.4), M('tile'), 0, 2.5, s * 0.72); o.rotation.x = s * 0.62; }
    extrude(g, [[-1, 0], [1, 0], [0, 0.72]], 6, 'cream', -3, 2.1, 0).rotation.y = Math.PI / 2;
    for (const z of [-4.6, -2.3, 2.3, 4.6]) { cyl(l, 0.05, 0.07, 1.9, 'green', -3.9, 1.45, z, 8); bar(l, [-3.9, 2, z], [-3.2, 2.4, z], 0.035, 'green'); }
    const shade = mesh(l, tile(new THREE.BoxGeometry(2, 0.07, 10.4), 1, 6), M('tile'), -3.75, 2.48, 0); shade.rotation.z = -0.16;
    for (let i = 0; i < 26; i++) b(l, 0.03, 0.2, 0.3, i % 2 ? 'cream' : 'green', -2.78, 2.2, -5 + i * 0.4);
    for (const z of [-5.9, 5.9]) { for (const d of [-0.75, 0.75]) cyl(l, 0.05, 0.05, 1.7, 'black', -3.6, 1.3, z + d, 6); mesh(l, new THREE.PlaneGeometry(2, 0.75).rotateY(Math.PI / 2), M('board'), -3.52, 1.75, z); b(l, 0.06, 0.8, 2.06, 'black', -3.57, 1.75, z); }
    for (const z of [-1.6, 1.6]) { b(l, 0.45, 0.06, 1.3, 'wood', -3.7, 0.9, z); b(l, 0.05, 0.4, 1.3, 'wood', -3.93, 1.15, z); for (const d of [-0.5, 0.5]) b(l, 0.4, 0.4, 0.05, 'black', -3.7, 0.7, z + d); }
    potato(l, -2.6, 0.5, -0.7, -1.57, 0); potato(l, -2.9, 0.5, 0.3, -1.4, 1); potato(l, -2.5, 0.5, 3, -1.8, 2, 0.8); potato(l, -3.65, 0.93, -1.7, -1.57, 3, 0.85);
    b(l, 0.4, 0.35, 0.55, 'cloth2', -2.4, 0.68, 1.2); b(l, 0.35, 0.25, 0.45, 'wood', -2.4, 0.98, 1.2); ball(l, 0.09, 'lamp', -2.95, 2.15, 0);
    cyl(l, 0.04, 0.06, 2.6, 'black', -2, 1.8, -4, 6); ball(l, 0.14, 'lamp', -2, 3.15, -4);
    tree(m, -12, -2, 1.3); banyan(m, -15, 3); field(m, 14, 0, 7, 9, 'mustard'); tree(m, 20, -2, 1.4); bush(r, 4.4, 1);
  };
  L[3] = (m, l, r) => { banyan(m, -12.5, 0, 1.25); lathe(m, [[0.7, 0], [0.75, 0.7], [0.6, 0.7], [0.6, 0.3], [0, 0.3]], 'stone', -10.2, 0, 3.4, 16); potato(m, -10.2, 0, 2.2, 2.6, 2); haystack(m, 14, 3); haystack(m, 16, 1.6, 1.2); tree(m, 13, -3); palm(r, 6, 2.6); bush(l, -5, 3); return windpump(m, 18, -2, 1.15); };
  L[4] = (m, l, r) => { paddies(m, -1); paddies(m, 1); palm(m, -10.5, 0); palm(m, -10.9, 1.4, 1.25); palm(r, 6.5, 0, 1.1); palm(m, 17.6, -4, 1.2); tree(m, -26, 0, 1.7); };
  L[6] = (m, l, r) => { palm(m, -10.6, -3, 1.2); palm(m, -12, -1); house(m, 14.4, 0, -Math.PI / 2, 2, false, 1.1); house(m, 15, 4.4, -1.3, 3, true); house(m, 19.5, -2, -1.8, 1, true, 1.2); potato(m, 12.3, 0, 1.6, 1.5, 3); tree(m, 12.6, -4, 1.1); palm(r, 5.4, 2); field(m, -17, 1, 8, 7); bush(l, -5.4, 0); };
  L[7] = (m, l, r) => { field(m, -14, 0, 7, 9, 'mustard'); field(m, 14, -1, 7, 7, 'mustard'); tree(m, 20, 3, 1.5); bush(r, 5, -1); haystack(m, 11, 4.4, 0.8); return windpump(m, -20, -1, 1.2); };
  L[8] = (m, l, r) => { paddies(m, -1); paddies(m, 1); palm(m, 10.4, -2, 1.1); palm(m, -10.6, 3.5); tree(r, 6.6, 3, 0.8); tree(m, -26, -3, 1.5); };
  L[9] = (m, l, r) => { banyan(m, 14.5, 0, 1.2); for (const z of [-3, 0, 3]) { tree(m, -11.5, z, rnd(0.8, 1.1)); tree(m, -15, z + 1.4, rnd(1, 1.3)); } potato(m, 11.5, 0, 1.4, 1.2, 1); bush(l, -5.2, 2); bush(r, 4.8, 3); };
  L[10] = (m, l, r) => { house(m, -11.6, 0, Math.PI / 2, 3, true, 1.1); haystack(m, -11, 3.7); haystack(m, -13, 4.2, 0.8); palm(m, -14.5, -3, 1.2); field(m, -19, 0, 7, 8); paddies(m, 1); palm(r, 7, -1); bush(l, -5.6, -3); };
  const river = (m, l, r) => {
    mesh(m, tile(new THREE.PlaneGeometry(130, 13.4).rotateX(-Math.PI / 2), 13, 1.5), M('water'), 0, -0.36, 0).castShadow = false;
    for (const s of [-1, 1]) {
      const bank = mesh(m, tile(new THREE.PlaneGeometry(130, 2.6).rotateX(-Math.PI / 2 - s * 0.9), 50, 1), M('dirt'), 0, -1.01, s * 6.22);
      bank.receiveShadow = true;
      b(m, 3, 1.9, 1, 'stone', 0, -0.98, s * 6.9);
      for (let i = 0; i < 9; i++) rocks(m, rnd(-24, 24), -1.35, s * 5.4, 2);
      tufts(m, 34, -22, -2.4, s * 5 - 0.5, s * 5 + 0.5, 'reed', 0.8, -1.5); tufts(m, 26, 2.4, 20, s * 5 - 0.5, s * 5 + 0.5, 'reed', 0.8, -1.5);
      palm(m, -11, s * 8.5, 1.1); palm(m, s * 13, s * 8.8, 1.2); tree(m, 16, -s * 9, 1.2); bush(l, -4.8, s * 8.6);
      b(m, 0.16, 0.3, 14.6, 'iron', s * 0.6, -0.06, 0); // girders below the rails
      const near = s < 0 ? l : r, X = s * 1.55;
      const top = (i) => 0.5 + 1.75 * Math.sin((i / 8) * Math.PI) ** 0.6 * (i % 8 ? 1 : 0);
      const pz = (i) => -7.2 + i * 1.8;
      b(near, 0.2, 0.24, 14.6, 'iron', X, 0.1, 0);
      for (let i = 0; i < 8; i++) {
        bar(near, [X, top(i), pz(i)], [X, top(i + 1), pz(i + 1)], 0.1, 'iron', 6);
        bar(near, i < 4 ? [X, top(i), pz(i)] : [X, 0.1, pz(i)], i < 4 ? [X, 0.1, pz(i + 1)] : [X, top(i + 1), pz(i + 1)], 0.045, 'iron', 4);
        b(near, 0.12, top(i), 0.14, 'iron', X, top(i) / 2, pz(i));
        b(near, 0.26, 0.34, 0.4, 'iron', X, top(i), pz(i));
        for (let k = 0; k < 3; k++) b(near, 0.03, 0.05, 0.05, 'steel', X + s * 0.14, top(i) + 0.08, pz(i) - 0.12 + k * 0.12);
      }
    }
    for (let i = 0; i < 9; i++) b(m, 3.1, 0.14, 0.14, 'iron', 0, -0.12, -7.2 + i * 1.8);
    const pier = at(m, 0, 0, 0); extrude(pier, [[-1.7, -2], [1.7, -2], [1.4, -0.25], [-1.4, -0.25]], 1, 'stone', 0, 0, -0.5);
    // The old stone bridge of the cart road.
    const arch = new THREE.Shape([[-7.4, -1.9], [-7.4, 0.02], [7.4, 0.02], [7.4, -1.9]].map(([x, y]) => new THREE.Vector2(x, y)));
    for (const c of [-4.6, 0, 4.6]) arch.holes.push(new THREE.Path().absarc(c, -1.85, 1.6, 0, Math.PI));
    const old = mesh(m, tile(new THREE.ExtrudeGeometry(arch, { depth: 2, bevelEnabled: false, curveSegments: 8 }), 0.5, 0.5), M('stone'), -9.2, 0, 0); old.rotation.y = Math.PI / 2;
    b(m, 1.7, 0.04, 14.6, 'dirt', -8.2, 0.02, 0);
    for (const x of [-9.1, -7.3]) for (let i = 0; i < 9; i++) b(m, 0.16, 0.3, 1.5, 'stone', x, 0.15, -6.6 + i * 1.65);
    const boat = at(m, 6.5, -1.42, -1.5, 0.9);
    ball(boat, 0.5, 'wood', 0, 0.06, 0, 0.62, 0.42, 2.6, 12); ball(boat, 0.42, 'horn', 0, 0.2, 0, 0.62, 0.2, 2.5, 12); potato(boat, 0, 0.2, 0.3, 0, 1, 0.9); bar(boat, [0.35, 0.8, 0.2], [1.3, 1.5, -0.6], 0.02, 'wood');
  };
  for (let i = 0; i < 11; i++) if (L[i]) piece((i < 3 ? i : i < 5 ? i + 2 : i + 1) * -10, L[i]);
  piece(-35, river, true);

  // Rails and sleepers stay. The sleepers only step back and forth by one gap.
  for (const x of [-0.6, 0.6]) { b(world, 0.09, 0.05, LENGTH, 'steel', x, 0.3, -2).castShadow = false; b(world, 0.05, 0.1, LENGTH, 'iron', x, 0.23, -2); b(world, 0.16, 0.03, LENGTH, 'iron', x, 0.19, -2); }
  const many = (parent, geometry, m, n) => { const o = new THREE.InstancedMesh(geometry, M(m) ?? m, n); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const matrix = new THREE.Matrix4(), spin = new THREE.Quaternion(), euler = new THREE.Euler(), scale = V(1, 1, 1), spot = V(0, 0, 0);
  const place = (o, i, x, y, z, s = 1, rx = 0, ry = 0, rz = 0) => o.setMatrixAt(i, matrix.compose(spot.set(x, y, z), spin.setFromEuler(euler.set(rx, ry, rz)), scale.setScalar(s)));
  const ties = G(); world.add(ties);
  const count = LENGTH / SLEEPER, wood = many(ties, new THREE.BoxGeometry(2, 0.12, 0.3), 'wood', count), chairs = many(ties, new THREE.PlaneGeometry(0.26, 0.16).rotateX(-Math.PI / 2), 'black', count * 2);
  for (let i = 0; i < count; i++) { const z = i * SLEEPER - AHEAD; place(wood, i, 0, 0.12, z, 1, 0, Math.sin(i * 7) * 0.03); place(chairs, i * 2, -0.6, 0.2, z); place(chairs, i * 2 + 1, 0.6, 0.2, z); }

  // Hills far away. They leave a pass for the track.
  function ridge(r1, r2, height, m, bumps, k) {
    const g = new THREE.PlaneGeometry(1, 1, 110, 7), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const u = a.getX(i) + 0.5, v = 0.5 - a.getY(i), t = u * Math.PI * 2, r = r1 + (r2 - r1) * v;
      const x = Math.sin(t) * r, z = -Math.cos(t) * r;
      const wave = 0.5 + 0.24 * Math.sin(t * bumps + k) + 0.16 * Math.sin(t * bumps * 2 + k * 3) + 0.12 * Math.sin(t * bumps * 5 + v * 4) + 0.06 * Math.sin(t * bumps * 11 + v * 9);
      a.setXYZ(i, x, Math.sin(Math.min(1, v * 1.15) * Math.PI * 0.62) * height * wave * (0.12 + 0.88 * THREE.MathUtils.smoothstep(Math.abs(x), 3, 20)) - 0.2, z);
    }
    g.computeVertexNormals();
    const o = mesh(world, tile(g, 16, 2), M(m));
    o.castShadow = false;
    if (g.attributes.normal.getY(400) < 0) { const q = g.index.array; for (let i = 0; i < q.length; i += 3) [q[i], q[i + 1]] = [q[i + 1], q[i]]; g.computeVertexNormals(); }
  }
  ridge(33, 41, 5, 'leaf', 5, 1);
  ridge(38, 52, 21, 'rock', 4, 2);

  // The engine
  const engine = G();
  const boiler = lathe(engine, [[0, 0], [0.58, 0], [0.58, 0.9], [0.53, 1], [0.53, 2.35]], 'green', 0, 1.35, -0.75, 32); boiler.rotation.x = -Math.PI / 2;
  const smokebox = lathe(engine, [[0.53, 2.35], [0.59, 2.36], [0.59, 3.15], [0.55, 3.22], [0.44, 3.24], [0.42, 3.3], [0.2, 3.38], [0, 3.4]], 'black', 0, 1.35, -0.75, 32); smokebox.rotation.x = -Math.PI / 2;
  for (const z of [-1.2, -1.8, -2.3, -2.8]) mesh(engine, new THREE.TorusGeometry(z > -1.6 ? 0.585 : 0.535, 0.022, 5, 24), M('brass'), 0, 1.35, z);
  mesh(engine, new THREE.TorusGeometry(0.43, 0.025, 6, 28), M('steel'), 0, 1.35, -4.0);
  for (let i = 0; i < 10; i++) ball(engine, 0.028, 'steel', Math.cos(i * 0.628) * 0.51, 1.35 + Math.sin(i * 0.628) * 0.51, -3.97, 1, 1, 1, 5);
  bar(engine, [0, 1.35, -4.2], [0.16, 1.24, -4.2], 0.02, 'brass'); ball(engine, 0.05, 'brass', 0, 1.35, -4.18);
  lathe(engine, [[0.24, 0], [0.17, 0.12], [0.15, 0.6], [0.2, 0.72], [0.27, 0.86], [0.25, 0.92], [0.17, 0.92], [0.15, 0.7]], 'black', 0, 1.88, -3.5, 24);
  mesh(engine, new THREE.TorusGeometry(0.255, 0.03, 8, 24).rotateX(Math.PI / 2), M('brass'), 0, 2.74, -3.5);
  lathe(engine, [[0.27, 0], [0.22, 0.08], [0.22, 0.28], [0.17, 0.4], [0.07, 0.46], [0, 0.47]], 'brass', 0, 1.83, -2.05, 24);
  lathe(engine, [[0.2, 0], [0.17, 0.06], [0.17, 0.2], [0.1, 0.28], [0, 0.3]], 'green', 0, 1.84, -2.75, 20);
  cyl(engine, 0.035, 0.035, 0.28, 'brass', 0.22, 2.02, -1.1, 10); cyl(engine, 0.055, 0.055, 0.12, 'brass', 0.22, 2.2, -1.1, 10); // whistle
  lathe(engine, [[0.13, 0], [0.12, 0.1], [0.07, 0.19], [0, 0.21]], 'brass', -0.2, 1.98, -1.35, 16); // bell
  for (const s of [-1, 1]) {
    tube(engine, [[s * 0.52, 1.62, -0.75], [s * 0.6, 1.62, -1.6], [s * 0.6, 1.62, -3], [s * 0.57, 1.5, -3.6]], 0.02, 'brass', 10, 6);
    tube(engine, [[s * 0.4, 1.7, -2.2], [s * 0.62, 1.4, -2.4], [s * 0.66, 1, -3], [s * 0.7, 0.8, -3.4]], 0.035, 'copper', 12, 6);
    b(engine, 0.34, 0.05, 3.5, 'black', s * 0.68, 1.02, -2.45); b(engine, 0.03, 0.09, 3.5, 'red', s * 0.86, 1.0, -2.45);
    const c = cyl(engine, 0.19, 0.19, 0.62, 'green', s * 0.78, 0.62, -3.65, 18); c.rotation.x = Math.PI / 2;
    for (const z of [-3.33, -3.97]) { const e = cyl(engine, 0.21, 0.21, 0.05, 'brass', s * 0.78, 0.62, z, 18); e.rotation.x = Math.PI / 2; }
    for (const y of [0.52, 0.72]) b(engine, 0.05, 0.035, 0.75, 'steel', s * 0.78, y, -2.98);
    b(engine, 0.1, 0.2, 4.4, 'red', s * 0.4, 0.72, -1.9);
    b(engine, 0.07, 0.72, 1.35, 'green', s * 0.74, 1.32, 0.15); b(engine, 0.09, 0.05, 1.4, 'brass', s * 0.74, 1.7, 0.15); b(engine, 0.015, 0.4, 0.9, 'cream', s * 0.78, 1.32, 0.15); b(engine, 0.02, 0.32, 0.82, 'green', s * 0.783, 1.32, 0.15);
    for (const y of [0.5, 0.75]) b(engine, 0.22, 0.04, 0.4, 'black', s * 0.76, y, 0.65);
    bar(engine, [s * 0.74, 0.95, 0.88], [s * 0.74, 2, 0.88], 0.022, 'brass');
    const buffer = cyl(engine, 0.14, 0.09, 0.22, 'steel', s * 0.48, 0.74, -4.42, 14); buffer.rotation.x = -Math.PI / 2;
    mesh(engine, new THREE.TorusGeometry(0.17, 0.025, 6, 18), M('brass'), s * 0.36, 1.86, -0.72);
  }
  b(engine, 1.5, 0.1, 1.7, 'wood', 0, 0.93, 0.1); b(engine, 1.5, 0.85, 0.07, 'green', 0, 1.4, -0.72); b(engine, 1.5, 0.05, 0.1, 'brass', 0, 1.84, -0.72);
  for (const [x, y, r] of [[0.3, 1.62, 0.09], [-0.28, 1.6, 0.08], [0, 1.68, 0.1]]) { const o = cyl(engine, r, r, 0.04, 'brass', x, y, -0.65, 14); o.rotation.x = Math.PI / 2; const f = cyl(engine, r * 0.8, r * 0.8, 0.05, 'white', x, y, -0.645, 14); f.rotation.x = Math.PI / 2; }
  cyl(engine, 0.3, 0.34, 0.45, 'maroon', 0, 1.18, 0.1, 16); // stool
  b(engine, 1.5, 0.24, 0.12, 'red', 0, 0.74, -4.26);
  extrude(engine, [[-0.7, 0], [0.7, 0], [0.55, 0.35], [-0.55, 0.35]], 0.05, 'red', 0, 0.3, -4.5).rotation.x = 0.35;
  for (let i = -3; i <= 3; i++) bar(engine, [i * 0.1, 0.66, -4.32], [i * 0.21, 0.32, -4.62], 0.028, 'steel');
  const lampCase = cyl(engine, 0.17, 0.17, 0.2, 'brass', 0, 2.07, -3.98, 18); lampCase.rotation.x = Math.PI / 2; ball(engine, 0.14, 'lamp', 0, 2.07, -4.08, 1, 1, 0.4, 14);
  // Tender with coal
  b(engine, 1.4, 0.12, 1.5, 'black', 0, 0.72, 1.85); for (const s of [-1, 1]) { b(engine, 0.07, 0.6, 1.5, 'green', s * 0.68, 1.05, 1.85); b(engine, 0.09, 0.05, 1.54, 'brass', s * 0.68, 1.36, 1.85); b(engine, 1.4, 0.6, 0.07, 'green', 0, 1.05, 1.85 + s * 0.72); }
  b(engine, 1.3, 0.4, 1.4, 'coal', 0, 1, 1.85);
  for (let i = 0; i < 44; i++) { const o = mesh(engine, new THREE.DodecahedronGeometry(rnd(0.08, 0.17)), M('coal'), rnd(-0.52, 0.52), 1.24 + rnd(0, 0.16), 1.85 + rnd(-0.55, 0.55)); o.rotation.set(rnd(0, 3), rnd(0, 3), 0); }

  const passengers = [];
  function coach(z, tone) { // open windows, seats and passengers
    const long = 4, w = 0.76;
    b(engine, 1.5, 0.12, long, 'black', 0, 0.72, z); b(engine, 1.42, 0.05, long - 0.1, 'wood', 0, 0.8, z);
    for (const s of [-1, 1]) {
      mesh(engine, new THREE.BoxGeometry(0.06, 0.66, long), M('coach'), s * w, 1.1, z);
      b(engine, 0.09, 0.05, long + 0.04, 'brass', s * w, 1.45, z); b(engine, 0.07, 0.16, long, 'cream', s * w, 2.08, z);
      for (let i = 0; i <= 6; i++) b(engine, 0.07, 0.6, i % 6 ? 0.09 : 0.2, 'cream', s * w, 1.74, z - long / 2 + (i * long) / 6 + (i === 0 ? 0.1 : i === 6 ? -0.1 : 0));
      for (let i = 0; i < 6; i++) b(engine, 0.03, 0.025, 0.58, 'steel', s * w, 1.62, z - long / 2 + 0.33 + (i * long) / 6);
      b(engine, 1.5, 1.4, 0.06, 'maroon', 0, 1.46, z + s * (long / 2 - 0.02));
      mesh(engine, new THREE.CylinderGeometry(0.09, 0.09, 0.2, 10).rotateX(Math.PI / 2), M('steel'), s * 0.45, 0.72, z + long / 2 + 0.08);
      b(engine, 0.12, 0.18, 1.1, 'black', s * 0.6, 0.5, z + 1.2); b(engine, 0.12, 0.18, 1.1, 'black', s * 0.6, 0.5, z - 1.2);
      b(engine, 0.5, 0.2, 0.7, 'black', s * 0.35, 0.55, z);
    }
    b(engine, 0.05, 0.9, 2.6, 'inside', 0, 1.5, z);
    const arc = [];
    for (let i = 0; i <= 12; i++) { const a = Math.PI * (i / 12); arc.push([Math.cos(a) * 0.88, Math.sin(a) * 0.3]); }
    extrude(engine, arc, long + 0.24, 'roof', 0, 2.14, z - long / 2 - 0.12);
    for (let i = 0; i < 4; i++) { cyl(engine, 0.09, 0.09, 0.1, 'black', 0, 2.47, z - 1.5 + i, 10); cyl(engine, 0.13, 0.13, 0.03, 'steel', 0, 2.54, z - 1.5 + i, 10); }
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) if ((i + tone + (s > 0 ? 1 : 0)) % 3) {
      const g = potato(G(), 0, 0, 0, 0, (i + tone) % 4, 0.8), holder = G();
      holder.add(g); bake(holder);
      holder.position.set(s * 0.56, 1.12, z - long / 2 + 0.33 + (i * long) / 6); holder.rotation.y = -s * 1.4;
      passengers.push([holder, i + z]);
    }
  }
  coach(4.85, 0); coach(9.15, 1);
  rider.add(bake(engine));
  // All passengers of one kind move together: fewer meshes.
  const crowd = [G(), G()];
  passengers.forEach(([holder], i) => crowd[i % 2].add(holder));
  for (const g of crowd) rider.add(bake(g));

  // Wheels and rods
  const axles = [];
  function axle(z, r, spokes) {
    const g = G();
    for (const s of [-1, 1]) {
      mesh(g, new THREE.TorusGeometry(r - 0.045, 0.05, r > 0.4 ? 7 : 4, r > 0.4 ? 24 : 14).rotateY(Math.PI / 2), M('steel'), s * 0.6, 0, 0);
      const hub = cyl(g, 0.09, 0.09, 0.14, 'red', s * 0.62, 0, 0, 12); hub.rotation.z = Math.PI / 2;
      for (let i = 0; i < spokes; i++) { const a = (i / spokes) * Math.PI * 2; bar(g, [s * 0.6, 0, 0], [s * 0.6, Math.cos(a) * (r - 0.05), Math.sin(a) * (r - 0.05)], 0.024, 'red', 4); }
      if (r > 0.4) { const a = s > 0 ? 0 : Math.PI / 2; bar(g, [s * 0.66, 0.18 * Math.sin(a), 0.18 * Math.cos(a)], [s * 0.8, 0.18 * Math.sin(a), 0.18 * Math.cos(a)], 0.045, 'steel', 8); }
    }
    bar(g, [-0.6, 0, 0], [0.6, 0, 0], 0.04, 'black');
    bake(g); g.position.set(0, 0.325 + r, z); return g;
  }
  for (const z of [-0.75, -1.7, -2.65]) { const g = axle(z, 0.44, 12); rider.add(g); axles.push(g); }
  const SMALL = [-3.75, 1.4, 2.3, 3.35, 3.95, 5.75, 6.35, 7.65, 8.25, 10.05, 10.65];
  const small = axle(0, 0.24, 6).children.map((o) => many(rider, o.geometry, o.material, SMALL.length));
  const rods = [-1, 1].map((s) => {
    const side = G(); b(side, 0.045, 0.09, 1.95, 'steel', s * 0.76, 0, 0); for (const z of [-0.95, 0, 0.95]) { const o = cyl(side, 0.075, 0.075, 0.07, 'steel', s * 0.76, 0, z, 12); o.rotation.z = Math.PI / 2; }
    rider.add(bake(side));
    const main = b(rider, 0.04, 0.07, 1.1, 'steel', s * 0.83, 0, 0), cross = b(rider, 0.12, 0.17, 0.16, 'steel', s * 0.78, 0.62, 0), piston = b(rider, 0.045, 0.045, 0.6, 'steel', s * 0.78, 0.62, 0);
    return { s, side, main, cross, piston };
  });

  // Smoke and steam: each puff is a function of the time.
  const puff = (detail) => { const g = new THREE.IcosahedronGeometry(0.3, detail), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const k = 1 + 0.14 * Math.sin(a.getX(i) * 17) * Math.cos(a.getY(i) * 15 + a.getZ(i) * 12); a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k); } return g; };
  const smoke = many(rider, puff(2), 'smoke', 14), steam = many(rider, puff(1), 'smoke', 14);
  smoke.castShadow = steam.castShadow = false;
  let clock = 0, burst = -9, whistle = -9, waving = -9;

  // Others
  // Zebu cattle, buffaloes and birds in the fields. `way`: [rx, rz, speed] of a slow round walk.
  const herd = [];
  const settle = (kind, x, z, turn, size, { look, way, y = 0, parent, ...extra } = {}) => {
    const a = animal(paint, kind, look), g = parent ?? G();
    a.mesh.position.set(parent ? x : 0, y, parent ? z : 0); a.mesh.rotation.y = turn; a.mesh.scale.setScalar(size);
    g.add(a.mesh);
    if (!parent) { g.position.x = x; put(others, g, z, Math.sign(x)); }
    herd.push(Object.assign(a, { group: g, phase: rnd(0, 20), way: way && loop(way[0], way[1]), pace: way?.[2] }, extra));
    return a;
  };
  settle('zebu', -5.6, -6, 1, 1, { look: 'zebu-red', graze: 1 });
  settle('zebu', -7.2, -3.4, 2.4, 0.95);
  settle('buffalo', 5, -52, -0.8, 1, { graze: 1 });
  settle('zebu', 6.6, -49.4, 0.6, 0.9, { look: 'zebu-red' });
  settle('buffalo', 5.4, -71, 2, 1.02);
  settle('zebu', -5.6, -86, -1, 1, { graze: 1 });
  settle('buffalo', -6.8, -89, 0.4, 0.95, { graze: 0.4 });
  // Egrets follow the cattle and catch insects. Mynas look for food, and one sits on a buffalo.
  settle('egret', -5.2, -4.2, 0.4, 0.62, { way: [0.7, 0.5, 0.16] });
  settle('egret', 5.9, -53.6, 1, 0.62, { way: [0.5, 0.8, 0.16] });
  settle('egret', -4.6, -87.4, 1, 0.62);
  for (const [x, z] of [[-4.2, -7.4], [-4.6, -7.9], [4.4, -50.4]]) settle('myna', x, z, rnd(0, 6), 1.15, { way: [0.4, 0.3, 0.12] });
  settle('myna', 5.36, -71.1, 1, 1.15, { y: 1.19 });
  settle('peacock', 5.6, -20, -0.7, 1);
  const cart = G(), cartWheels = [];
  bar(cart, [-0.85, 1.16, -2.24], [0.85, 1.16, -2.24], 0.05, 'wood', 6); bar(cart, [0, 0.8, 0], [0, 1.16, -2.24], 0.05, 'wood', 6);
  for (const s of [-1, 1]) for (const d of [-0.17, 0.17]) bar(cart, [s * 0.45 + d, 1.16, -2.24], [s * 0.45 + d, 0.86, -2.24], 0.018, 'wood', 4);
  b(cart, 1.1, 0.08, 1.9, 'wood', 0, 0.8, 0.7);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) bar(cart, [s * 0.55, 0.8, -0.1 + i * 0.32], [s * 0.66, 1.3, -0.1 + i * 0.32], 0.025, 'wood', 4);
  for (let i = 0; i < 7; i++) blob(cart, 0.4, 'thatch', rnd(-0.3, 0.3), 1.1 + (i % 3) * 0.2, 0.5 + rnd(0, 0.9));
  potato(cart, 0, 0.85, -0.05, 0, 1, 0.9);
  others.add(bake(cart));
  for (const s of [-1, 1]) settle('zebu', s * 0.45, -1.75, Math.PI, 0.9, { parent: cart, pulls: 0.9 });
  for (const s of [-1, 1]) {
    const w = G(); mesh(w, new THREE.TorusGeometry(0.55, 0.05, 6, 24).rotateY(Math.PI / 2), M('wood'));
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6; bar(w, [0, Math.cos(a) * 0.54, Math.sin(a) * 0.54], [0, -Math.cos(a) * 0.54, -Math.sin(a) * 0.54], 0.03, 'wood', 4); }
    bake(w); w.position.set(s * 0.72, 0.6, 0.7); cart.add(w); cartWheels.push(w);
  }
  const BIRDS = 7, egrets = flock(paint, others, 'egret', BIRDS), kites = flock(paint, others, 'kite', 2);

  // Giant things for the miniature style
  const prop = (g, x, z) => { bake(g); g.position.x = x; put(props, g, z, Math.sign(x)); };
  const spool = G(); cyl(spool, 1, 1, 0.25, 'wood', 0, 0.15, 0, 28); cyl(spool, 1, 1, 0.25, 'wood', 0, 2.2, 0, 28); for (let i = 0; i < 13; i++) mesh(spool, new THREE.TorusGeometry(0.72, 0.09, 5, 18).rotateX(Math.PI / 2), M('cloth0'), 0, 0.36 + i * 0.14, 0); cyl(spool, 0.7, 0.7, 1.9, 'cloth0', 0, 1.2, 0, 20); prop(spool, 5.2, -8);
  const cup = G(); lathe(cup, [[0.5, 0], [0.62, 0.06], [0.75, 0.8], [1, 1.9], [0.94, 1.9], [0.8, 1.5], [0, 1.5]], 'steel', 0, 0.1, 0, 32); lathe(cup, [[0, 0], [1.4, 0.02], [1.6, 0.3], [1.5, 0.3], [1.3, 0.1]], 'steel', 0, 0, 0, 32); prop(cup, -5.4, -52);
  const pencil = G(); const stick = cyl(pencil, 0.3, 0.3, 6, 'mustard', 0, 0.3, 0, 6); stick.rotation.x = Math.PI / 2; const tip = cyl(pencil, 0.05, 0.3, 0.8, 'cream', 0, 0.3, -3.4, 6); tip.rotation.x = -Math.PI / 2; const end = cyl(pencil, 0.31, 0.31, 0.5, 'cloth0', 0, 0.3, 3.2, 12); end.rotation.x = Math.PI / 2; prop(pencil, 4.6, -66);

  const ease = (t) => Math.max(0, 1 - t);
  function update({ time, moved, camera }) {
    clock = time;
    for (const [object, z, side] of items) {
      object.position.z = kit.wrap(z, moved, LENGTH, AHEAD);
      object.visible = object.position.z > -52 && object.position.z < 28 && (!side || Math.abs(camera.x) < 2.8 || Math.sign(camera.x) !== side);
    }
    ties.position.z = moved % SLEEPER;
    if (M('water').map) M('water').map.offset.set(time * 0.03, 0);
    rotors.forEach((r, i) => { r.rotation.z = -time * (1.3 + i * 0.3); });

    const turn = moved / 0.44;
    for (const g of axles) g.rotation.x = -turn;
    for (const o of small) { SMALL.forEach((z, i) => place(o, i, 0, 0.565, z, 1, -moved / 0.24)); o.instanceMatrix.needsUpdate = true; }
    for (const { s, side, main, cross, piston } of rods) {
      const a = (s > 0 ? 0 : Math.PI / 2) + turn, y = 0.765 + 0.18 * Math.sin(a), z = 0.18 * Math.cos(a); // the pin turns with the wheel
      side.position.set(0, y, -1.7 + z);
      const head = -2.98 + z * 0.95;
      cross.position.z = head; piston.position.z = head - 0.35;
      const from = -1.7 + z, dz = head - from, dy = 0.62 - y;
      main.position.set(s * 0.83, (y + 0.62) / 2, (from + head) / 2);
      main.rotation.x = Math.atan2(-dy, dz) + Math.PI; main.scale.z = Math.hypot(dy, dz) / 1.1;
    }

    const loud = 1 + 0.6 * ease((time - burst) / 2.5);
    for (let i = 0; i < 14; i++) {
      const age = (time * 0.42 + i / 14) % 1;
      place(smoke, i, -age * age * 3.4 + Math.sin(i * 5) * 0.25 * age, 2.85 + age * 3.1, -3.5 + age * 2.2, (0.45 + age * 2.6) * loud * Math.min(1, (1 - age) * 3), i, i * 2 + time * 0.3);
    }
    smoke.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 14; i++) {
      const jet = i < 10, age = (time - (jet ? burst : whistle)) / (jet ? 1.8 : 1.1) - (jet ? (i >> 1) * 0.09 : (i - 10) * 0.1), on = age > 0 && age < 1, s = i % 2 ? 1 : -1;
      if (jet) place(steam, i, s * (0.9 + age * 2.2), 0.55 + age * 0.9, -3.8 + age * 2.4, on ? (0.4 + age * 2.4) * Math.min(1, (1 - age) * 3) : 0, i, i);
      else place(steam, i, 0.22 + age * 0.4, 2.3 + age * 1.5, -1.1 + age * 0.4, on ? (0.25 + age) * Math.min(1, (1 - age) * 3) : 0, i, i);
    }
    steam.instanceMatrix.needsUpdate = true;

    const wave = ease((time - waving) / 3);
    crowd.forEach((g, i) => { g.position.y = Math.abs(Math.sin(time * 9 + i * 1.6)) * 0.14 * wave + Math.sin(time * 3 + i) * 0.01; });

    cart.position.set(-8.2, 0.03 + Math.abs(Math.sin(time * 4)) * 0.02, kit.wrap(-12 - time * 0.9, moved, LENGTH, AHEAD));
    for (const w of cartWheels) w.rotation.x = -time * 0.9 / 0.55;
    for (const a of herd) {
      const t = time + a.phase, { dist, walk } = a.pulls ? { dist: time * a.pulls / 0.9, walk: 1 } : a.way ? stroll(t, a.pace, 9) : { dist: 0, walk: 0 };
      if (a.way) { const p = a.way(dist); a.mesh.position.x = p.x; a.mesh.position.z = p.z; a.mesh.rotation.y = p.turn; }
      const z = a.group.position.z;
      if (!a.show(z > -44 && z < 14 && a.group.visible, a.group)) continue;
      a.far(z < -3 - 3.5 * a.tall);
      animate(a, { t, walk, dist, graze: a.graze ?? 0 });
    }
    const line = kit.wrap(-20 - time * 6.5, moved, LENGTH, AHEAD);
    for (let i = 0; i < BIRDS; i++) {
      const arm = Math.ceil(i / 2) * (i % 2 ? 1 : -1);
      egrets.fly(i, -5 + arm * 1.05 + Math.sin(time * 0.4) * 1.5, 5.6 + Math.sin(time + i) * 0.25, line + Math.abs(arm) * 0.95, Math.PI, { time, size: 1.15 });
    }
    for (let i = 0; i < 2; i++) { const a = time * 0.3 + i * 2.6; kites.fly(i, (i ? 9 : -9) + Math.sin(a) * 4, 8.5 + i + Math.sin(time * 0.5 + i) * 0.4, -20 + Math.cos(a) * 4, Math.atan2(Math.cos(a), -Math.sin(a)), { time, bank: 0.35, size: 1.4, amp: 0.05 + 0.3 * Math.max(0, Math.sin(time * 0.5 + i * 2) - 0.7) }); }
    egrets.done(); kites.done();
  }

  return {
    world, rider, others, props, update,
    seat: [0, 1.9, 0.1],
    wheels: [[-0.7, -3.75], [0.7, -3.75], [-0.7, -0.75], [0.7, -0.75]],
    lamps: [[0, 2.07, -4.15]],
    labels: [['Aloo Junction', -5, 3.4, -9], ['Old Bridge Road', -8.2, 0.8, -4], ['Paddy fields', 13, 0.6, -12], ['Blue Hills', -16, 8, -36]],
    ground: null,
    base: 0x7c9a48, // the ground under all of it, so no view shows its edge
    sky: { day: 0xb9d4e0, night: 0x141a33, dayArt: 'sky-day', nightArt: 'sky-night' },
    views: {
      chase: { position: [1.9, 5.1, 6.2], target: [-0.2, 1.3, -4], fov: 50 },
      side: { position: [11, 3, -1.6], target: [0, 1.5, -1.5], fov: 42 },
      low: { position: [3.7, 0.7, -3.9], target: [0, 1.75, -0.9], fov: 58 },
      top: { position: [0, 14, -0.6], target: [0, 0, -1.8], fov: 42 },
      iso: { position: [7, 9.5, -10.5], target: [-0.5, 1, -1.8], fov: 30 },
    },
    actions: [
      { label: 'Whistle', sound: 'whistle', run() { whistle = clock; } },
      { label: 'Steam burst', sound: 'splash', run() { burst = clock; } },
      { label: 'Wave', sound: 'cheer', run() { waving = clock; } },
    ],
  };
}
