// Chennai's Marina beach on an evening. The bicycle stays at the origin and the beach moves past it.
// The sea is at -x. The shops, the beach road and the city are at +x.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { knee } from '../legs.js';

const LENGTH = 54, AHEAD = 37; // the beach repeats after 54. New things start behind the headland.
const TILE = 6; // the sand and water pictures repeat after 6
const SEA = -0.14; // the water level. The sand is at 0.

export default function create({ THREE, paint, kit }) {
  const { PI, sin, cos, abs, sign, max, min, floor } = Math;
  const TAU = PI * 2;
  const mat = (name, color, extra) => paint.material(name, { color, ...extra });
  const world = new THREE.Group(), rider = new THREE.Group(), others = new THREE.Group(), props = new THREE.Group();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (v, lo = 0, hi = 1) => min(hi, max(lo, v));
  const smooth = (v) => { const k = clamp(v); return k * k * (3 - 2 * k); };
  let seed = 23;
  const rnd = (lo = 0, hi = 1) => { seed = (seed * 16807) % 2147483647; return lo + (hi - lo) * (seed / 2147483647); };

  const M = {
    spudLeg: mat('spud-leg', 0xc48a52, { shine: 0.1 }),
    track: mat('track', 0x7d5f3d, { shine: 0.02 }),
    sand: mat('sand', 0xdcb880, { map: 'sand', shine: 0.03 }),
    wet: mat('wet', 0x80603f, { opacity: 0.6, shine: 0.82 }),
    water: mat('water', 0x33808a, { map: 'water', shine: 0.72 }),
    foam: mat('foam', 0xffffff, { map: 'foam', opacity: 0.96, shine: 0.1 }),
    drop: mat('drop', 0xf2fbfa, { shine: 0.8 }),
    road: mat('road', 0x5d5c60, { map: 'road', shine: 0.15 }),
    pave: mat('pave', 0xead9bb, { map: 'wall', shine: 0.1 }),
    wood: mat('wood', 0x96683f, { map: 'wood', shine: 0.2 }),
    umb1: mat('umb1', 0xd93a33, { map: 'umb-1', glow: 0.12 }),
    umb2: mat('umb2', 0x1f7fc2, { map: 'umb-2', glow: 0.12 }),
    umb3: mat('umb3', 0xf58b2a, { map: 'umb-3', glow: 0.18 }),
    panel1: mat('panel1', 0x1c7a8c, { map: 'panel-1', glow: 0.15 }),
    panel2: mat('panel2', 0x2f7d4a, { map: 'panel-2', glow: 0.15 }),
    panel3: mat('panel3', 0xf0b429, { map: 'panel-3', glow: 0.15 }),
    front1: mat('front1', 0xe8c9a0, { map: 'front-1', glow: 0.4 }),
    front2: mat('front2', 0xc4695a, { map: 'front-2', glow: 0.4 }),
    front3: mat('front3', 0xc3d2d6, { map: 'front-3', glow: 0.4 }),
    front4: mat('front4', 0xecdcbc, { map: 'front-4', glow: 0.4 }),
    saree1: mat('saree1', 0xb3205c, { map: 'saree-1' }),
    saree2: mat('saree2', 0x157a6e, { map: 'saree-2' }),
    saree3: mat('saree3', 0xe08a1c, { map: 'saree-3' }),
    bark: mat('bark', 0x8d7a66, { map: 'bark', shine: 0.08 }),
    sundal: mat('sundal', 0xe6bf74, { map: 'sundal', shine: 0.3 }),
    leafA: mat('leafA', 0x3f7f33, { shine: 0.3 }),
    leafB: mat('leafB', 0x74a03c, { shine: 0.3 }),
    leafDark: mat('leafDark', 0x2c5a34, { shine: 0.1 }),
    red: mat('red', 0xcf3a30, { shine: 0.35 }),
    lightRed: mat('lightRed', 0xc8322b, { shine: 0.2, glow: 0.15 }),
    lightWhite: mat('lightWhite', 0xfaf3e6, { shine: 0.2, glow: 0.15 }),
    white: mat('white', 0xf7f2e4, { shine: 0.25 }),
    yellow: mat('yellow', 0xf4bb2c, { shine: 0.35 }),
    blue: mat('blue', 0x2a6fb5, { shine: 0.35 }),
    teal: mat('teal', 0x1f8f88, { shine: 0.35 }),
    pink: mat('pink', 0xe8608f, { shine: 0.35 }),
    navy: mat('navy', 0x35435f, { shine: 0.12 }),
    khaki: mat('khaki', 0x9c8660, { shine: 0.12 }),
    skinA: mat('skinA', 0x9a6240, { shine: 0.3 }),
    skinB: mat('skinB', 0x7a4a30, { shine: 0.3 }),
    hair: mat('hair', 0x1b1513, { shine: 0.45 }),
    ash: mat('ash', 0x77726d, { shine: 0.1 }),
    horse: mat('horse', 0x7b4727, { shine: 0.45 }),
    dog: mat('dog', 0xc08a4c, { shine: 0.15 }),
    steel: mat('steel', 0xc9ced2, { shine: 0.85 }),
    black: mat('black', 0x1d1e23, { shine: 0.5 }),
    fry: mat('fry', 0xd8912f, { shine: 0.4 }),
    paper: mat('paper', 0xefe6cf, { shine: 0.05 }),
    coal: mat('coal', 0xff6a1e, { glow: 2.6 }),
    lamp: mat('lamp', 0xffe2a0, { glow: 2.6 }),
    glass: mat('glass', 0xd9f0f2, { opacity: 0.28, shine: 0.9 }),
    smoke: mat('smoke', 0xf4ece2, { opacity: 0.2, shine: 0 }),
    rock: mat('rock', 0x756a62, { shine: 0.15 }),
  };

  // ---- Shapes ----
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  // Small shapes get few sides. Only the bicycle, near the camera, is `fine`.
  let fine = false;
  const C = (top, bottom, h, n = 8, open = false) => { const r = max(top, bottom); return new THREE.CylinderGeometry(top, bottom, h, fine ? n : min(n, r < 0.035 ? 3 : r < 0.09 ? 5 : r < 0.2 ? 8 : 12), 1, open || (!fine && r < 0.035)); };
  const S = (r, w = 8, h = 6) => (fine || r > 0.5 ? new THREE.SphereGeometry(r, w, h) : r < 0.075 ? new THREE.OctahedronGeometry(r * 1.15, 0) : w < 10 && r < 0.2 ? new THREE.SphereGeometry(r, 6, 4) : new THREE.SphereGeometry(r, min(w, 8), min(h, 5)));
  const T = (r, t, n = 18, m = 5) => new THREE.TorusGeometry(r, t, fine ? m : t < 0.05 ? 3 : 4, fine ? n : min(n, r < 0.1 ? 6 : r < 0.3 ? 9 : 12));
  const lathe = (points, n = 12) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), fine ? n : min(n, 8));
  const tube = (points, r0, r1 = r0, seg = 7, n = 5) => {
    if (!fine) { seg = min(seg, 8); n = max(r0, r1) < 0.05 ? 3 : min(n, 6); }
    const curve = new THREE.CatmullRomCurve3(points.map((p) => V(...p)));
    const g = new THREE.TubeGeometry(curve, seg, 1, n);
    const at = g.attributes.position, c = V(), v = V();
    for (let i = 0; i <= seg; i++) {
      curve.getPointAt(i / seg, c);
      for (let j = 0; j <= n; j++) {
        const k = i * (n + 1) + j;
        v.fromBufferAttribute(at, k).sub(c).multiplyScalar(r0 + (r1 - r0) * (i / seg)).add(c);
        at.setXYZ(k, v.x, v.y, v.z);
      }
    }
    return g;
  };
  const bar = (a, b, r, n = 4) => { // a straight rod between two points
    const from = V(...a), way = V(...b).sub(from), g = C(r, r, way.length(), n);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), way.clone().normalize()));
    const mid = from.addScaledVector(way, 0.5);
    return g.translate(mid.x, mid.y, mid.z);
  };
  const sheet = (nu, nv, at, su = 1, sv = 1) => {
    const g = new THREE.PlaneGeometry(1, 1, nu, nv);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i), v = 1 - uv.getY(i);
      p.setXYZ(i, ...at(u, v));
      uv.setXY(i, u * su, v * sv);
    }
    g.computeVertexNormals();
    return g;
  };
  const flip = (g) => {
    const index = g.index.array;
    for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]];
    g.computeVertexNormals();
    return g;
  };
  const twoSides = (make) => [make(), flip(make())];
  const triangles = (list) => { // leaves and flags: seen from both sides, with light from above
    const both = list.flatMap(([a, b, c]) => [[a, b, c], [a, c, b]]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(both.flat(2), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(both.length * 6), 2));
    g.computeVertexNormals();
    for (let i = 0, n = g.attributes.normal; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.4, 0.85, n.getZ(i) * 0.4);
    return g;
  };

  // Puts many small shapes together. Each material becomes one mesh. `frame` moves all the next shapes.
  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), euler = new THREE.Euler();
  const pose = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? V(...s) : V(s, s, s));
  function build() {
    const bins = new Map();
    const b = { frame: null, put, parts, into };
    function put(m, geometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
      for (const one of Array.isArray(geometry) ? geometry : [geometry]) {
        const g = one.index ? one.toNonIndexed() : one.clone();
        g.applyMatrix4(pose(x, y, z, rx, ry, rz, s));
        if (b.frame) g.applyMatrix4(b.frame);
        if (!bins.has(m)) bins.set(m, []);
        bins.get(m).push(g);
      }
    }
    function parts() { return [...bins].map(([m, list]) => [m, mergeGeometries(list)]); }
    function into(parent = new THREE.Group()) { for (const [m, g] of parts()) kit.mesh(parent, g, m).castShadow = !m.transparent; return parent; }
    return b;
  }

  // ---- Things that move with the beach ----
  let gone = 0, now = 0, surge = 0;
  const wrap = (z) => kit.wrap(z, gone, LENGTH, AHEAD);
  const items = [], flocks = [];
  const add = (object, x, z, side = 0, ry = 0, parent = world) => { object.position.x = x; object.rotation.y = ry; parent.add(object); items.push([object, z, side]); return object; };
  // New things grow behind the headland and shrink far behind the rider.
  const grow = (z) => smooth((z + AHEAD) / 2.5) * smooth((LENGTH - AHEAD - z) / 1.5);
  const instanced = (parent, m, g, count, shadow = true) => {
    const copy = new THREE.InstancedMesh(g, m, count);
    copy.castShadow = shadow && !m.transparent;
    copy.receiveShadow = true;
    copy.frustumCulled = false;
    parent.add(copy);
    return copy;
  };
  function flock(parts, list, { sway = 0, parent = world, shadow = true } = {}) {
    flocks.push({ meshes: parts.map(([m, g]) => instanced(parent, m, g, list.length, shadow)), list, sway });
  }

  // ---- Sand, wet sand, promenade and road ----
  const floorAt = (x) => (x > -2.9 ? 0 : max(-0.39, (x + 2.9) * 0.15));
  const strips = []; // these jump back after each picture
  const strip = (m, xs, y, tile = TILE) => {
    const g = new THREE.PlaneGeometry(1, 1, xs.length - 1, 4);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = xs[i % xs.length], z = -78 + floor(i / xs.length) * 36;
      p.setXYZ(i, x, y(x), z);
      g.attributes.uv.setXY(i, x / tile, -z / tile);
    }
    g.computeVertexNormals();
    const mesh = kit.mesh(world, g, m);
    mesh.castShadow = false;
    strips.push([mesh, tile]);
  };
  strip(M.sand, [-6.5, -4.5, -3.6, -2.9, -1, 2, 6, 11.4], floorAt);
  strip(M.pave, [11.4, 11.41, 14.4], (x) => (x > 11.4 ? 0.16 : -0.1), 3);
  strip(M.road, [14.4, 26.4], () => 0.03, 12);
  strip(M.pave, [26.4, 26.41, 30], (x) => (x > 26.4 ? 0.16 : 0), 3);
  strip(M.sand, [30, 60], () => 0.01);

  const NZ = 30;
  const zAt = (i) => { const k = (i / NZ) * 2 - 1; return -8 + 26 * k + 42 * k ** 3; };
  const ribbon = (m, cols) => { // a strip along the shore that changes in each frame
    const mesh = kit.mesh(world, new THREE.PlaneGeometry(1, 1, cols, NZ).rotateX(-PI / 2), m);
    mesh.castShadow = false;
    mesh.frustumCulled = false;
    return mesh;
  };
  const shoreLine = (z) => 0.16 * sin((z * TAU) / 9) + 0.12 * sin((z * TAU) / 5.4 + 1);
  const wetMesh = ribbon(M.wet, 2);

  // ---- The sea ----
  const XS = [-34, -28, -24.5, -21, -18.4, -16.2, -14, -12.4, -11.2, -10.2, -9.5, -8.8, -8.2, -7.6, -7, -6.4, -5.8, -5.2, -4.6, -4, -3.4, -2.9];
  const seaMesh = kit.mesh(world, new THREE.PlaneGeometry(1, 1, XS.length - 1, NZ), M.water);
  seaMesh.castShadow = false;
  seaMesh.frustumCulled = false;
  const sp = seaMesh.geometry.attributes.position, suv = seaMesh.geometry.attributes.uv;
  const far = kit.mesh(world, new THREE.PlaneGeometry(180, 300).rotateX(-PI / 2), M.water, -124, SEA - 0.02, 0);
  far.castShadow = false;
  for (let i = 0; i < 4; i++) far.geometry.attributes.uv.setXY(i, far.geometry.attributes.position.getX(i) / 9, -far.geometry.attributes.position.getZ(i) / 9);
  const K = TAU / 6.2, W = 1.15;
  const bend = (z) => 0.55 * sin((z * TAU) / 27) + 0.3 * sin((z * TAU) / 13.5 + 1.3); // no wave is a straight line
  const phase = (x, z, t) => K * x - W * t + bend(z);
  const swell = (x) => (x < -7.4 ? 0.1 + 0.34 * smooth((x + 21) / 13) : 0.44 * smooth((-3.7 - x) / 3.4)) * smooth((x + 34) / 8);
  const seaAt = (x, z, t) => {
    const crest = (0.5 + 0.5 * sin(phase(x, z, t))) ** 2.4;
    return SEA + swell(x) * (1 + surge * 0.8) * (1.5 * crest - 0.36) + 0.025 * sin(x * 1.9 + z * 1.3 + t * 1.7) * smooth((-4 - x) / 2);
  };
  // Foam rides on the crests. It gets wider near the sand.
  const breakers = [0, 1, 2].map(() => ribbon(M.foam, 3));
  const wash = ribbon(M.foam, 3);
  function moveSea(time) {
    const shift = gone % TILE;
    for (let i = 0; i < sp.count; i++) {
      const x = XS[i % XS.length], z = zAt(floor(i / XS.length));
      sp.setXYZ(i, x, x < -2.95 ? seaAt(x, z - gone, time) : -0.3, z);
      suv.setXY(i, x / TILE, -(z - shift) / TILE);
    }
    sp.needsUpdate = suv.needsUpdate = true;
    seaMesh.geometry.computeVertexNormals();
    far.position.z = gone % 9;
    const first = floor((K * -4.2 - W * time - PI / 2) / TAU); // the crest nearest to the sand
    breakers.forEach((mesh, n) => {
      const p = mesh.geometry.attributes.position, uv = mesh.geometry.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const c = i % 4, z = zAt(floor(i / 4)), w = z - gone;
        const x0 = (PI / 2 + (first - n) * TAU + W * time - bend(w)) / K;
        const ragged = 0.6 + 0.4 * sin(w * 0.9 + n * 2) * sin(w * 0.37 + n);
        const wide = smooth((x0 + 13.5) / 5.5) * ragged * (1.6 + surge) * smooth((-3.2 - x0) / 0.9 + 0.35);
        const x = min(-3.25, x0 + 0.42 * min(1, wide) - wide * (1 - c / 3) * 1.25);
        p.setXYZ(i, x, max(seaAt(x, w, time), floorAt(x)) + 0.035 + (c === 2 ? 0.09 * wide : 0), z);
        uv.setXY(i, 0.02 + (c / 3) * 0.96, -w / 4 + n * 0.3);
      }
      p.needsUpdate = uv.needsUpdate = true;
    });
    // The last thin water runs up the sand and goes back.
    const p = wash.geometry.attributes.position, uv = wash.geometry.attributes.uv, q = wetMesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const c = i % 4, z = zAt(floor(i / 4)), w = z - gone;
      const edge = -3.05 + 0.5 * sin(W * time - bend(w) + 0.6) + shoreLine(w) + surge * 1.75;
      const x = -4.9 + (edge + 4.9) * (c / 3);
      p.setXYZ(i, x, max(floorAt(x), SEA) + 0.022, z);
      uv.setXY(i, (c / 3) * 0.99, -w / 5);
    }
    for (let i = 0; i < q.count; i++) {
      const c = i % 3, z = zAt(floor(i / 3));
      const x = [-5, -3, -2.2 + shoreLine(z - gone) + surge * 1.4][c];
      q.setXYZ(i, x, floorAt(x) + 0.012, z);
    }
    p.needsUpdate = uv.needsUpdate = q.needsUpdate = true;
  }

  // ---- Headland, lighthouse and skyline: far things that do not move ----
  const farAway = build();
  const block = (m, x, z, w, h, d) => {
    farAway.put(m, B(w, h, d), x, h / 2, z);
    farAway.put(M.white, B(w + 0.3, 0.25, d + 0.3), x, h + 0.1, z);
    if (rnd() < 0.6) farAway.put(M.ash, C(0.5, 0.5, 0.8, 6), x + w * 0.2, h + 0.6, z);
    if (rnd() < 0.35) farAway.put(M.ash, C(0.04, 0.07, 2.2, 4), x - w * 0.25, h + 1.2, z);
  };
  const fronts = [M.front3, M.front1, M.front4, M.front2];
  for (const end of [-1, 1]) {
    let x = 5;
    for (let i = 0; x < 36; i++) { const w = rnd(2.8, 4.4); block(fronts[i % 4], x + w / 2, end * 41, w, [4.6, 6.2, 3.6, 7.4, 5][i % 5], 3); x += w + rnd(0.2, 1.1); }
    x = end < 0 ? 0 : 40; // the far row stands only in front
    for (let i = 0; x < 40; i++) { const w = rnd(2.6, 3.8); block(fronts[(i * 2) % 3], x + w / 2, end * 48, w, [6.5, 8.5, 9, 13, 8.4][i % 5], 3); x += w + rnd(0.3, 1.6); }
    for (let i = 0; i < 15; i++) farAway.put(i % 3 ? M.leafDark : M.leafA, new THREE.IcosahedronGeometry(rnd(0.9, 1.6), 0), -1 + i * 2.3 + rnd(-0.4, 0.4), rnd(0.8, 1.7), end * rnd(37.6, 39), rnd(0, 3), rnd(0, 3), 0, [1.2, 0.85, 1]);
    // A bar of black rocks goes out into the sea.
    for (let i = 0; i < (end < 0 ? 17 : 9); i++) farAway.put(i % 3 ? M.rock : M.ash, new THREE.DodecahedronGeometry(rnd(0.55, 1)), 1 - i * 0.66 + rnd(-0.3, 0.3), rnd(-0.1, 0.3), end * (36.8 + rnd(-0.8, 0.8)), rnd(0, 3), rnd(0, 3));
  }
  // The lighthouse: red and white bands, a gallery and a glass room.
  {
    const x = 2.2, z = -33, H = 10, N = 9, wide = (k) => 1.25 - 0.5 * k;
    farAway.put(M.white, B(4.8, 1.3, 3.6), x, 0.65, z);
    farAway.put(M.lightRed, B(5.1, 0.18, 3.9), x, 1.36, z);
    for (let i = 0; i < 4; i++) farAway.put(M.navy, B(0.5, 0.6, 0.1), x - 1.5 + i, 0.7, z + 1.82);
    for (let i = 0; i < N; i++) farAway.put(i % 2 ? M.lightWhite : M.lightRed, C(wide((i + 1) / N), wide(i / N), H / N, 16), x, 1.4 + (i + 0.5) * (H / N), z);
    for (let i = 1; i < 8; i += 2) farAway.put(M.navy, B(0.22, 0.42, 0.1), x, 1.4 + (i + 0.5) * (H / N), z + wide((i + 0.5) / N) - 0.01);
    const top = 1.4 + H;
    farAway.put(M.lightWhite, C(1.2, 0.76, 0.35, 16), x, top + 0.1, z);
    farAway.put(M.lightRed, T(1.17, 0.05, 20, 4), x, top + 0.8, z, PI / 2);
    for (let i = 0; i < 12; i++) farAway.put(M.lightRed, C(0.03, 0.03, 0.55, 4), x + cos((i / 12) * TAU) * 1.17, top + 0.52, z + sin((i / 12) * TAU) * 1.17);
    farAway.put(M.lamp, C(0.42, 0.42, 0.85, 10), x, top + 0.75, z);
    for (let i = 0; i < 8; i++) farAway.put(M.black, C(0.035, 0.035, 0.95, 4), x + cos((i / 8) * TAU) * 0.62, top + 0.75, z + sin((i / 8) * TAU) * 0.62);
    farAway.put(M.lightRed, lathe([[0.8, 0], [0.6, 0.32], [0.22, 0.56], [0.06, 0.64], [0.03, 1.2], [0, 1.2]], 14), x, top + 1.2, z);
  }
  farAway.into(world).traverse((o) => { if (o.isMesh) o.castShadow = false; });

  // ---- Beach road: buildings, trees, palms, lamp posts and a low wall ----
  const city = (list) => {
    const b = build();
    for (const [m, z, w, h] of list) {
      b.put(m, B(7, h, w), 35, h / 2, z);
      b.put(M.white, B(7.4, 0.3, w + 0.4), 35, h, z);
      b.put(M.white, B(1.6, 0.18, w * 0.8), 31.1, 1.9, z);
      for (let i = 0; i < 4; i++) b.put(M.white, C(0.13, 0.16, 1.9, 7), 30.5, 0.95, z - w * 0.36 + i * w * 0.24);
    }
    return b.into();
  };
  add(city([[M.front2, -6, 9, 7], [M.front3, 3, 6.5, 14], [M.front4, 10, 6, 6]]), 0, -12);
  add(city([[M.front1, -7, 7, 9], [M.front4, 1, 7.5, 6.4], [M.front3, 9, 6, 12]]), 0, 14);
  const places = (n, x0, x1, make = () => ({})) => Array.from({ length: n }, (_, i) => ({ x: rnd(x0, x1), y: 0, z: -AHEAD + ((i + rnd(0.1, 0.8)) / n) * LENGTH, ry: rnd(0, TAU), s: rnd(0.85, 1.2), side: 1, ...make(i) }));
  const tree = build();
  tree.put(M.bark, tube([[0, 0, 0], [0.1, 1.1, 0], [0, 2.3, 0.1]], 0.24, 0.14, 5, 7));
  for (let i = 0; i < 4; i++) { const a = i * 1.6; tree.put(M.bark, tube([[0, 1.5, 0], [cos(a) * 0.6, 2.2, sin(a) * 0.6], [cos(a) * 1.2, 2.8, sin(a) * 1.2]], 0.1, 0.04, 2, 3)); }
  for (let i = 0; i < 6; i++) { const a = i * 1.26, r = i ? 1.15 : 0; tree.put(i % 3 === 1 ? M.leafDark : M.leafA, new THREE.IcosahedronGeometry(rnd(0.75, 1.05), i % 3 ? 0 : 1), cos(a) * r, 3 + (i % 3) * 0.35, sin(a) * r, a, a, 0, [1.15, 0.75, 1.15]); }
  flock(tree.parts(), places(6, 28, 29, () => ({ s: rnd(1, 1.4) })));

  function frond(length, droop, lift) {
    const at = (t) => [length * t * (1 - 0.12 * t), lift * t - droop * t * t, 0], list = [], N = 7;
    for (let i = 1; i < N; i++) {
      const t = i / N, a = at(t), b = at(t + 0.12), reach = 0.6 * sin(PI * min(1, t * 0.86 + 0.12)) + 0.1;
      for (const s of [-1, 1]) list.push([a, b, [a[0] + reach * 0.55, a[1] - reach * (0.35 + 0.35 * t), s * reach * 0.85]]);
    }
    return triangles(list);
  }
  const palm = build();
  palm.put(M.bark, tube([[0, -0.2, 0], [0.05, 1.7, 0.05], [0.4, 3.6, 0], [0.9, 5.2, 0]], 0.17, 0.09, 8, 7));
  for (let i = 0; i < 10; i++) palm.put(i % 3 === 1 ? M.leafB : M.leafA, frond(2 + rnd(-0.2, 0.2), [1, 1.5, 2][i % 3], [1.15, 0.6, 0.05][i % 3]), 0.9, 5.2, 0, 0, (i / 10) * TAU);
  for (let i = 0; i < 5; i++) palm.put(M.leafB, S(0.13, 6, 5), 0.9 + cos(i * 1.25) * 0.17, 5, sin(i * 1.25) * 0.17);
  flock(palm.parts(), places(5, 11.9, 13.2), { sway: 0.014 });

  const post = build();
  post.put(M.black, lathe([[0.16, 0], [0.12, 0.3], [0.05, 0.5], [0.04, 3.6]], 5));
  for (const s of [-1, 1]) { post.put(M.black, tube([[0, 3.3, 0], [s * 0.35, 3.75, 0], [s * 0.7, 3.6, 0]], 0.03, 0.025, 6, 4)); post.put(M.lamp, S(0.14, 9, 7), s * 0.7, 3.46, 0); }
  flock(post.parts(), Array.from({ length: 7 }, (_, i) => ({ x: 11.8, y: 0.15, z: i * (LENGTH / 7) - 34, ry: 0, s: 1.1, side: 1 })));
  const wallPart = build();
  wallPart.put(M.pave, B(0.24, 0.42, 3.5), 0, 0.21, 0);
  wallPart.put(M.lightRed, B(0.32, 0.08, 3.5), 0, 0.46, 0);
  wallPart.put(M.pave, B(0.38, 0.62, 0.38), 0, 0.31, 1.9);
  flock(wallPart.parts(), Array.from({ length: 13 }, (_, i) => ({ x: 11.3, y: 0, z: i * (LENGTH / 13) - 36, ry: 0, s: 1, side: 1 })));

  // ---- People, horses, dogs and crows: small parts on moving joints ----
  // All parts face -z. The start of each part is its joint.
  const PART = {}, X = M.white; // the actor gives the real material
  const part = (name, make) => { const b = build(); make(b.put); PART[name] = b.parts()[0][1]; };
  part('head', (p) => { p(X, C(0.05, 0.06, 0.12, 5, true), 0, 0.03, 0); p(X, S(0.115, 10, 6), 0, 0.17, 0, 0, 0, 0, [0.88, 1.16, 1]); p(X, S(0.022, 5, 4), 0, 0.16, -0.115, 0, 0, 0, [0.9, 1.3, 1]); for (const s of [-1, 1]) p(X, S(0.028, 5, 4), s * 0.1, 0.165, 0.01, 0, 0, 0, [0.5, 1.2, 1]); });
  const cap = (p) => { p(X, S(0.121, 10, 4), 0, 0.205, 0.022, 0, 0, 0, [0.92, 1.02, 1]); for (const s of [-1, 1]) { p(X, S(0.017, 5, 4), s * 0.042, 0.182, -0.1); } };
  part('hairMan', (p) => { cap(p); p(X, B(0.05, 0.01, 0.012), 0, 0.128, -0.108); });
  part('hairWoman', (p) => { cap(p); p(X, tube([[0, 0.16, 0.1], [0, 0.02, 0.13], [0, -0.22, 0.13]], 0.05, 0.02, 5, 5)); });
  part('flowers', (p) => { for (let i = 0; i < 7; i++) p(X, S(0.022, 4, 3), sin((i - 3) * 0.45) * 0.09, 0.15 - abs(i - 3) * 0.008, 0.125 - abs(i - 3) * 0.008); });
  const BODY = [[0.12, -0.05], [0.145, 0.04], [0.13, 0.2], [0.175, 0.43], [0.15, 0.52], [0.04, 0.57]];
  part('torso', (p) => { p(X, lathe(BODY, 8), 0, 0, 0, 0, 0, 0, [1, 1, 0.66]); for (const s of [-1, 1]) p(X, S(0.055, 6, 4), s * 0.17, 0.465, 0); });
  part('arm', (p) => p(X, C(0.042, 0.035, 0.28, 5, true), 0, -0.14, 0));
  part('sleeve', (p) => p(X, C(0.056, 0.062, 0.18, 6, true), 0, -0.08, 0));
  part('hand', (p) => { p(X, C(0.036, 0.026, 0.25, 5, true), 0, -0.12, 0); p(X, S(0.036, 6, 4), 0, -0.27, 0, 0, 0, 0, [0.7, 1.3, 1]); });
  part('legUp', (p) => p(X, C(0.085, 0.062, 0.41, 6, true), 0, -0.2, 0));
  part('legLow', (p) => p(X, C(0.06, 0.056, 0.35, 6, true), 0, -0.17, 0));
  part('shin', (p) => { p(X, C(0.048, 0.032, 0.36, 5, true), 0, -0.18, 0); p(X, S(0.05, 6, 4), 0, -0.36, -0.045, 0, 0, 0, [0.8, 0.55, 1.9]); });
  const pleats = (r0, r1, y0, y1) => sheet(12, 2, (u, v) => { const a = u * TAU, r = (r0 + (r1 - r0) * v ** 0.7) * (1 + 0.07 * v * sin(a * 7)); return [sin(a) * r, y0 + (y1 - y0) * v, cos(a) * r * 0.78]; });
  part('skirt', (p) => p(X, pleats(0.135, 0.2, 0.06, -0.75)));
  part('saree', (p) => { // the end of the saree goes over the left shoulder
    p(X, pleats(0.135, 0.2, 0.06, -0.75));
    const line = new THREE.CatmullRomCurve3([[0.12, 0.04, -0.09], [0.02, 0.3, -0.135], [-0.12, 0.535, -0.06], [-0.13, 0.54, 0.06], [-0.1, 0.25, 0.14], [-0.08, -0.35, 0.18]].map((q) => V(...q)));
    p(X, twoSides(() => sheet(1, 7, (u, v) => { const q = line.getPoint(v); return [q.x + (u - 0.5) * 0.17, q.y + (u - 0.5) * -0.05, q.z]; })));
  });
  part('towel', (p) => p(X, tube([[-0.1, 0.18, -0.13], [-0.11, 0.54, -0.04], [-0.11, 0.54, 0.06], [-0.1, 0.2, 0.13]], 0.035, 0.03, 8, 5)));
  part('bat', (p) => { p(X, C(0.016, 0.016, 0.26, 6), 0, -0.36, 0); p(X, B(0.1, 0.46, 0.04), 0, -0.7, 0); });
  part('mangoTray', (p) => { p(X, lathe([[0, 0], [0.3, 0.01], [0.33, 0.07], [0.31, 0.07], [0.28, 0.025], [0, 0.02]], 12), 0, 0.1, -0.42); for (const s of [-1, 1]) p(X, tube([[s * 0.27, 0.16, -0.4], [s * 0.16, 0.45, -0.17], [s * 0.1, 0.57, 0]], 0.012, 0.012, 5, 3)); });
  part('mangoCut', (p) => { for (let i = 0; i < 15; i++) { const a = i * 2.4, k = 0.06 + (i / 15) * 0.19; p(X, new THREE.OctahedronGeometry(0.05, 0), cos(a) * k, 0.155 + (15 - i) * 0.004, -0.42 + sin(a) * k, 0, -a, 0.35, [1.9, 0.45, 0.75]); } });
  part('mangoGreen', (p) => { for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.5; p(X, S(0.076, 6, 5), cos(a) * 0.235, 0.16, -0.42 + sin(a) * 0.235, 0, -a, 0, [0.7, 0.75, 1]); } });
  part('chilli', (p) => { for (let i = 0; i < 16; i++) { const a = i * 2.4 + 0.2, k = 0.05 + (i / 16) * 0.18; p(X, new THREE.OctahedronGeometry(0.014, 0), cos(a) * k, 0.185 + (16 - i) * 0.003, -0.42 + sin(a) * k); } p(X, C(0.01, 0.06, 0.06, 8), 0, 0.23, -0.42); });
  part('fan', (p) => { p(X, S(0.17, 10, 6), 0, -0.52, 0, 0, 0, 0, [1, 1, 0.09]); p(X, C(0.014, 0.014, 0.3, 5), 0, -0.34, 0); });
  for (const k of [0, 1, 2]) part(`balloons${k}`, (p) => { for (let i = k; i < 12; i += 3) p(X, S(0.15, 9, 7), 0.32 + cos(i * 2.4) * 0.27, 1.15 + i * 0.075, sin(i * 2.4) * 0.27 - 0.2, 0, 0, 0, [1, 1.2, 1]); });
  part('strings', (p) => { p(X, bar([0.32, 0.1, -0.2], [0.32, 1.6, -0.2], 0.012, 4)); for (let i = 0; i < 12; i++) p(X, bar([0.32, 0.6, -0.2], [0.32 + cos(i * 2.4) * 0.27, 1 + i * 0.075, sin(i * 2.4) * 0.27 - 0.2], 0.004, 3)); });
  // Horse and dog.
  part('horseBody', (p) => {
    p(X, S(0.27, 12, 9), 0, 0.02, 0.02, 0, 0, 0, [0.82, 0.92, 1.95]);
    p(X, S(0.25, 10, 8), 0, 0.06, 0.34, 0, 0, 0, [0.9, 1.02, 1]);
    p(X, S(0.23, 10, 8), 0, 0.03, -0.36, 0, 0, 0, [0.88, 1.1, 1]);
    p(X, tube([[0, 0.02, -0.42], [0, 0.34, -0.62], [0, 0.6, -0.72]], 0.19, 0.095, 6, 8), 0, 0, 0, 0, 0, 0, [0.72, 1, 1]);
    p(X, tube([[0, 0.66, -0.66], [0, 0.6, -0.86], [0, 0.45, -1.06]], 0.105, 0.06, 5, 8), 0, 0, 0, 0, 0, 0, [0.85, 1, 1]);
    p(X, S(0.066, 7, 5), 0, 0.445, -1.06);
    for (const s of [-1, 1]) p(X, C(0.004, 0.034, 0.13, 5), s * 0.055, 0.78, -0.66, 0.1, 0, -s * 0.15);
  });
  part('mane', (p) => {
    for (let i = 0; i < 9; i++) { const k = i / 8; p(X, S(0.07, 5, 4), 0.01, 0.2 + k * 0.52, -0.38 - k * 0.24, -0.5, 0, 0, [0.4, 1, 1]); }
    p(X, tube([[0, 0.17, 0.55], [0, 0.12, 0.72], [0, -0.2, 0.78], [0, -0.45, 0.74]], 0.05, 0.03, 7, 5));
    for (const s of [-1, 1]) p(X, S(0.02, 5, 4), s * 0.075, 0.63, -0.8);
  });
  part('saddle', (p) => { p(X, twoSides(() => sheet(12, 4, (u, v) => { const a = (1 - u) * PI * 1.12 - 0.19; return [cos(a) * 0.255, 0.06 + sin(a) * 0.25, -0.22 + v * 0.46]; }))); p(X, S(0.13, 8, 5), 0, 0.31, 0.02, 0, 0, 0, [1, 0.4, 1.3]); });
  part('hoofUp', (p) => p(X, tube([[0, 0.05, 0], [0, -0.2, 0.01], [0, -0.42, 0]], 0.1, 0.048, 4, 6)));
  part('hoofLow', (p) => { p(X, C(0.042, 0.032, 0.36, 6), 0, -0.18, 0); p(X, C(0.04, 0.06, 0.1, 7), 0, -0.4, -0.01); });
  part('dogBody', (p) => {
    p(X, S(0.25, 10, 8), 0, 0, 0.05, 0, 0, 0, [0.72, 0.8, 2]);
    p(X, S(0.24, 9, 7), 0, 0, -0.34, 0, 0, 0, [0.76, 1.05, 1]);
    p(X, tube([[0, 0.05, -0.45], [0, 0.32, -0.62]], 0.17, 0.13, 3, 7), 0, 0, 0, 0, 0, 0, [0.8, 1, 1]);
    p(X, S(0.17, 9, 7), 0, 0.42, -0.68);
    p(X, C(0.05, 0.1, 0.25, 7), 0, 0.37, -0.88, -PI / 2);
    for (const s of [-1, 1]) p(X, C(0.005, 0.07, 0.2, 5), s * 0.11, 0.6, -0.63, 0, 0, -s * 0.25);
    p(X, tube([[0, 0.1, 0.5], [0, 0.32, 0.72], [0, 0.55, 0.66], [0, 0.55, 0.5]], 0.055, 0.035, 8, 5));
  });
  part('dogFace', (p) => { p(X, S(0.045, 6, 5), 0, 0.41, -1.01); for (const s of [-1, 1]) p(X, S(0.026, 5, 4), s * 0.075, 0.48, -0.82); });
  // Crow.
  part('crowBody', (p) => {
    p(X, S(0.075, 8, 6), 0, 0.13, 0, 0.3, 0, 0, [0.85, 0.9, 1.7]);
    p(X, S(0.048, 7, 5), 0, 0.215, -0.115);
    p(X, C(0.003, 0.02, 0.09, 5), 0, 0.21, -0.19, -PI / 2);
    p(X, B(0.06, 0.012, 0.15), 0, 0.09, 0.17, 0.3);
    for (const s of [-1, 1]) p(X, C(0.006, 0.006, 0.08, 3), s * 0.03, 0.04, 0);
  });
  part('crowNeck', (p) => p(X, S(0.055, 7, 5), 0, 0.175, -0.075, 0, 0, 0, [0.95, 1.1, 0.9]));
  for (const s of [-1, 1]) part(s < 0 ? 'wingL' : 'wingR', (p) => p(X, triangles([[[0, 0, -0.07], [0, 0, 0.1], [s * 0.22, 0.02, -0.05]], [[s * 0.22, 0.02, -0.05], [0, 0, 0.1], [s * 0.2, 0.01, 0.12]], [[s * 0.22, 0.02, -0.05], [s * 0.2, 0.01, 0.12], [s * 0.42, 0, 0.08]]])));

  const JOINTS = ['root', 'body', 'head', 'upL', 'upR', 'lowL', 'lowR', 'legL', 'legR', 'kneeL', 'kneeR', 'backL', 'backR', 'hockL', 'hockR'];
  const joint = Object.fromEntries(JOINTS.map((name) => [name, new THREE.Matrix4()]));
  const local = new THREE.Matrix4(), UNIT = V(1, 1, 1), at = V(), size = V(1, 1, 1);
  const link = (name, parent, x, y, z, rx = 0, ry = 0, rz = 0) => joint[name].multiplyMatrices(joint[parent], local.compose(at.set(x, y, z), turn.setFromEuler(euler.set(rx, ry, rz, 'YXZ')), UNIT));
  const RIG = {
    human(p) {
      const a = sin(p.walk) * p.stride, hip = p.sit ? 0.46 : 0.78 - abs(sin(p.walk)) * 0.05 * p.stride;
      link('body', 'root', 0, hip, 0, -p.lean);
      link('head', 'body', 0, 0.54, 0, p.nod, p.look);
      link('upL', 'body', -0.19, 0.47, 0, p.armL ?? -a * 0.8, 0, -(p.outL ?? 0.12));
      link('upR', 'body', 0.19, 0.47, 0, p.armR ?? a * 0.8, 0, p.outR ?? 0.12);
      link('lowL', 'upL', 0, -0.27, 0, p.elbowL);
      link('lowR', 'upR', 0, -0.27, 0, p.elbowR);
      link('legL', 'root', -0.08, hip, 0, p.sit ? 1.3 : a, 0, p.sit ? -p.apart : 0);
      link('legR', 'root', 0.08, hip, 0, p.sit ? 1.3 : -a, 0, p.sit ? p.apart : 0);
      link('kneeL', 'legL', 0, -0.4, 0, p.sit ? -1.35 : -max(0, -cos(p.walk)) * p.stride * 1.3);
      link('kneeR', 'legR', 0, -0.4, 0, p.sit ? -1.35 : -max(0, cos(p.walk)) * p.stride * 1.3);
    },
    beast(p) {
      const k = p.stride, w = p.walk;
      link('body', 'root', 0, 0.94 + (k > 0 ? 0.02 * sin(w * 2) : 0), 0, p.lean);
      const leg = (up, low, x, z, turned, bendy) => { link(up, 'root', x, 0.88, z, sin(turned) * k); link(low, up, 0, -0.42, 0, bendy * max(0, cos(turned)) * k * 1.4); };
      leg('legL', 'kneeL', -0.13, -0.38, w, -1);
      leg('legR', 'kneeR', 0.13, -0.38, w + PI, -1);
      leg('backL', 'hockL', -0.13, 0.38, w + 1.5 * PI, -0.8);
      leg('backR', 'hockR', 0.13, 0.38, w + PI / 2, -0.8);
    },
    crow(p) {
      link('body', 'root', 0, 0, 0, p.nod);
      link('upR', 'body', 0.04, 0.15, -0.01, 0, 0, p.flap);
      link('upL', 'body', -0.04, 0.15, -0.01, 0, 0, -p.flap);
    },
  };
  // A troupe has one instanced mesh for each part and material, for all its actors.
  function troupe(parent) {
    const actors = [], bins = new Map(), p = {};
    const cast = (rig, parts, z, side, act) => actors.push({ rig, z, side, act, parts: parts.map(([name, m, on]) => {
      const key = `${name}/${m.uuid}`;
      if (!bins.has(key)) bins.set(key, { name, m, count: 0 });
      return [bins.get(key), bins.get(key).count++, on];
    }) });
    const ready = () => { for (const bin of bins.values()) bin.mesh = instanced(parent, bin.m, PART[bin.name], bin.count); };
    const update = (time) => {
      for (const actor of actors) {
        Object.assign(p, { x: 0, y: 0, dz: 0, ry: 0, s: 1, walk: 0, stride: 0, lean: 0, nod: 0, look: 0, armL: null, armR: null, outL: null, outR: null, elbowL: 0.25, elbowR: 0.25, sit: false, apart: 0.1, flap: 0, free: false });
        actor.act(p, time);
        const z = p.free ? p.dz : wrap(actor.z + p.dz);
        const s = p.s * (p.free ? 1 : grow(z));
        joint.root.compose(at.set(p.x, p.y, z), turn.setFromEuler(euler.set(0, p.ry, 0, 'YXZ')), size.set(s, s, s));
        RIG[actor.rig](p);
        for (const [bin, i, on] of actor.parts) bin.mesh.setMatrixAt(i, joint[on]);
      }
      for (const bin of bins.values()) bin.mesh.instanceMatrix.needsUpdate = true;
    };
    return { cast, ready, update };
  }
  const arms = (skin, sleeve) => [['arm', skin, 'upL'], ['arm', skin, 'upR'], ['hand', skin, 'lowL'], ['hand', skin, 'lowR'], ['sleeve', sleeve, 'upL'], ['sleeve', sleeve, 'upR']];
  const top = (skin, shirt, hair = 'hairMan') => [['head', skin, 'head'], [hair, M.hair, 'head'], ['torso', shirt, 'body'], ...arms(skin, shirt), ['shin', skin, 'kneeL'], ['shin', skin, 'kneeR']];
  const kid = (skin, shirt, legs, extra = []) => [...top(skin, shirt), ['legUp', legs, 'legL'], ['legUp', legs, 'legR'], ...extra];
  const man = (skin, shirt, legs, extra = []) => [...kid(skin, shirt, legs), ['legLow', legs, 'kneeL'], ['legLow', legs, 'kneeR'], ...extra];
  const elder = (skin, shirt, extra = []) => [...top(skin, shirt), ['skirt', M.white, 'body'], ...extra];
  const woman = (skin, blouse, saree, extra = []) => [...top(skin, blouse, 'hairWoman'), ['flowers', M.white, 'head'], ['saree', saree, 'body'], ...extra];
  const four = (name, m, joints) => joints.map((j) => [name, m, j]);
  const UPPER = ['legL', 'legR', 'backL', 'backR'], LOWER = ['kneeL', 'kneeR', 'hockL', 'hockR'];
  const horse = (cloth) => [['horseBody', M.horse, 'body'], ['mane', M.hair, 'body'], ['saddle', cloth, 'body'], ...four('hoofUp', M.horse, UPPER), ...four('hoofLow', M.hair, LOWER)];
  const dogParts = [['dogBody', M.dog, 'body'], ['dogFace', M.hair, 'body'], ...four('hoofUp', M.dog, UPPER), ...four('hoofLow', M.dog, LOWER)];
  const crowParts = [['crowBody', M.black, 'body'], ['crowNeck', M.ash, 'body'], ['wingL', M.black, 'upL'], ['wingR', M.black, 'upR']];
  const staff = troupe(world), crowd = troupe(others);
  let bellAt = -99; // people near the bicycle look and wave after the bell
  const greet = (p, time, z) => {
    const t = time - bellAt;
    if (t < 0 || t > 3.2 || abs(wrap(z) + 5) > 13) return;
    p.armR = 2.7; p.outR = 0.35 + 0.25 * sin(time * 9); p.elbowR = 0.3;
    p.y += abs(sin(t * 6)) * 0.09 * max(0, 1 - t / 1.6);
  };

  // ---- Snack carts ----
  const ring = (b, m, r, t, x, y, z, rx = 0, ry = 0) => b.put(m, T(r, t, 20, 5), x, y, z, rx, ry);
  const spokes = (b, m, r, x, y, z, n = 6) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU; b.put(m, bar([x, y, z], [x, y + cos(a) * r, z + sin(a) * r], fine ? 0.008 : 0.011, 3)); } };
  const canopy = (r, drop, n = 16) => [
    sheet(n, 3, (u, v) => { const a = u * TAU, scallop = v === 1 ? 0.05 * abs(sin(a * 8)) : 0; return [sin(a) * r * v, -drop * v ** 1.6 + scallop, cos(a) * r * v]; }),
    flip(sheet(n, 1, (u, v) => { const a = u * TAU; return [sin(a) * r * v, -drop * v ** 1.6 - 0.01, cos(a) * r * v]; })),
  ];
  function umbrella(b, m, x, z, high, r, tilt = 0) {
    b.put(M.steel, C(0.03, 0.03, high, 6), x, high / 2, z);
    b.put(m, canopy(r, r * 0.36), x, high, z, 0, 0, tilt);
    b.put(M.yellow, S(0.05, 6, 5), x, high + 0.03, z);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; b.put(M.lamp, S(0.04, 5, 4), x + sin(a) * r * 0.96, high - r * 0.36 - 0.06 + sin(a) * r * tilt, z + cos(a) * r * 0.96); }
  }
  const gasLamp = (b, x, y, z) => { b.put(M.steel, C(0.07, 0.08, 0.1, 9), x, y, z); b.put(M.lamp, C(0.055, 0.055, 0.17, 9), x, y + 0.14, z); b.put(M.steel, C(0.02, 0.09, 0.07, 9), x, y + 0.26, z); };
  // The long side of a cart is along z. The seller stands at +x.
  function cart(b, panel, umb, goods, high = 2.5) {
    for (const x of [-0.5, 0.5]) for (const z of [-0.62, 0.62]) {
      ring(b, M.black, 0.27, 0.035, x, 0.3, z, 0, PI / 2);
      spokes(b, M.steel, 0.26, x, 0.3, z);
      b.put(M.red, C(0.05, 0.05, 0.1, 7), x, 0.3, z, 0, 0, PI / 2);
    }
    b.put(M.wood, B(0.9, 0.08, 1.9), 0, 0.5, 0);
    b.put(panel, B(0.92, 0.46, 1.96), 0, 0.77, 0);
    b.put(M.wood, B(1.08, 0.06, 2.12), 0, 1.02, 0);
    for (const s of [-1, 1]) b.put(M.wood, tube([[s * 0.36, 0.95, 1], [s * 0.36, 1, 1.35], [s * 0.36, 0.96, 1.55]], 0.03, 0.03, 4, 5));
    umbrella(b, umb, 0.28, 0, high, 1, 0.08);
    gasLamp(b, -0.32, 1.1, 0.86);
    goods(b);
  }
  const heap = (b, m, r, x, y, z) => b.put(m, lathe([[r, 0], [r * 0.8, r * 0.3], [r * 0.4, r * 0.55], [0, r * 0.62]], 14), x, y, z);
  const bowl = (b, m, r, x, y, z) => b.put(m, [lathe([[r * 0.6, 0], [r * 0.95, r * 0.28], [r * 1.06, r * 0.36]], 16), flip(lathe([[0, r * 0.05], [r * 0.6, r * 0.06], [r * 0.98, r * 0.36]], 16))], x, y, z);
  const cone = (b, x, y, z) => { b.put(M.paper, C(0.055, 0.006, 0.17, 8, true), x, y + 0.085, z); b.put(M.sundal, S(0.05, 7, 4), x, y + 0.17, z); };
  const jar = (b, m, x, y, z) => { b.put(m, C(0.075, 0.075, 0.18, 9), x, y + 0.09, z); b.put(M.glass, C(0.085, 0.085, 0.24, 9), x, y + 0.12, z); b.put(M.red, C(0.09, 0.09, 0.04, 9), x, y + 0.26, z); };
  const sundalGoods = (b) => {
    bowl(b, M.steel, 0.36, -0.1, 1.05, 0.25); heap(b, M.sundal, 0.35, -0.1, 1.15, 0.25);
    bowl(b, M.steel, 0.27, -0.12, 1.05, -0.42); heap(b, M.sundal, 0.26, -0.12, 1.12, -0.42);
    for (let i = 0; i < 5; i++) cone(b, -0.42, 1.05, -0.75 + i * 0.13);
    [M.yellow, M.leafA, M.red].forEach((m, i) => jar(b, m, 0.32, 1.05, -0.8 + i * 0.2));
    for (let i = 0; i < 7; i++) b.put(i % 2 ? M.leafB : M.yellow, S(0.05, 6, 5), 0.3 + rnd(-0.1, 0.1), 1.09, 0.65 + rnd(-0.12, 0.12));
  };
  const bajjiGoods = (b) => {
    b.put(M.black, C(0.24, 0.2, 0.16, 12), 0.1, 1.12, -0.45);
    b.put(M.coal, C(0.25, 0.25, 0.03, 12), 0.1, 1.2, -0.45);
    bowl(b, M.black, 0.38, 0.1, 1.22, -0.45);
    b.put(M.fry, C(0.34, 0.34, 0.015, 16), 0.1, 1.32, -0.45);
    for (let i = 0; i < 9; i++) b.put(M.yellow, S(0.055, 7, 5), 0.1 + cos(i * 2.4) * 0.22, 1.34, -0.45 + sin(i * 2.4) * 0.22, 0, i, 0, [0.7, 0.6, 1.7]);
    b.put(M.steel, B(0.62, 0.04, 0.7), -0.08, 1.07, 0.35);
    for (let i = 0; i < 22; i++) b.put(i % 4 ? M.fry : M.yellow, S(0.06, 6, 5), -0.08 + rnd(-0.24, 0.24), 1.12 + floor(i / 10) * 0.06, 0.35 + rnd(-0.28, 0.28) * (1 - floor(i / 10) * 0.25), 0, rnd(0, 3), 0, [0.75, 0.6, 1.8]);
    b.put(M.glass, B(0.7, 0.42, 0.8), -0.08, 1.28, 0.35);
    for (let i = 0; i < 9; i++) b.put(M.leafB, C(0.018, 0.004, 0.16, 5), -0.56, 0.96 - (i % 2) * 0.05, -0.8 + i * 0.12); // green chillies on a string
  };
  // The hand-pushed cart of a corn roaster. It has two big wheels, push handles, a tray of hot coals and corn in husks.
  const cobShape = lathe([[0, -0.16], [0.04, -0.12], [0.05, 0], [0.04, 0.11], [0, 0.17]], 8);
  const cob = (b, x, y, z, ry = 0) => {
    b.put(M.yellow, cobShape, x, y, z, 0, ry, PI / 2);
    b.put(M.black, B(0.07, 0.012, 0.03), x - 0.02 * cos(ry), y + 0.047, z + 0.02 * sin(ry), 0, ry); // burnt grains
  };
  const husk = (b, x, y, z, lean = 0) => { // green leaves round the corn, with a yellow end and brown silk
    b.put(M.leafB, C(0.045, 0.062, 0.24, 5), x + 0.05, y, z, 0, lean, PI / 2);
    b.put(M.yellow, S(0.05, 6, 5), x - 0.09, y, z, 0, 0, 0, [1.6, 1, 1]);
    b.put(M.fry, new THREE.OctahedronGeometry(0.035), x - 0.18, y, z, 0, 0, 0, [1.4, 0.7, 0.7]);
    b.put(M.leafA, triangles([[[x + 0.02, y + 0.03, z - 0.04], [x + 0.02, y + 0.03, z + 0.04], [x - 0.12, y + 0.12, z + 0.02]]]));
  };
  function cornCart(b, umb) {
    for (const x of [-0.56, 0.56]) { ring(b, M.black, 0.42, 0.035, x, 0.44, 0.1, 0, PI / 2); ring(b, M.red, 0.37, 0.025, x, 0.44, 0.1, 0, PI / 2); spokes(b, M.red, 0.4, x, 0.44, 0.1, 8); b.put(M.steel, C(0.07, 0.07, 0.12, 9), x, 0.44, 0.1, 0, 0, PI / 2); }
    b.put(M.steel, bar([-0.56, 0.44, 0.1], [0.56, 0.44, 0.1], 0.036, 6));
    for (const x of [-0.36, 0.36]) b.put(M.wood, bar([x, 0.6, -0.8], [x, 0, -0.86], 0.036, 6)); // the front legs
    // A deck of planks, painted sides and two long push handles.
    b.put(M.wood, B(0.96, 0.07, 1.9), 0, 0.64, 0);
    for (const x of [-0.47, 0.47]) b.put(M.panel3, B(0.04, 0.24, 1.86), x, 0.79, 0);
    for (const z of [-0.93, 0.93]) b.put(M.panel3, B(0.96, 0.24, 0.04), 0, 0.79, z);
    for (const x of [-0.38, 0.38]) { b.put(M.wood, tube([[x, 0.62, 0.6], [x, 0.7, 1.1], [x, 0.94, 1.5], [x, 0.97, 1.75]], 0.036, 0.03, 8, 6)); b.put(M.red, C(0.042, 0.042, 0.18, 8), x, 0.97, 1.72, PI / 2); }
    b.put(M.wood, bar([-0.38, 0.93, 1.48], [0.38, 0.93, 1.48], 0.038, 6));
    // The tray of coals, a wire grill and corn on it.
    b.put(M.black, B(0.86, 0.05, 1), 0, 0.93, -0.38);
    for (const x of [-0.43, 0.43]) b.put(M.black, B(0.04, 0.14, 1), x, 1, -0.38);
    for (const z of [-0.88, 0.12]) b.put(M.black, B(0.9, 0.14, 0.04), 0, 1, z);
    b.put(M.coal, B(0.8, 0.02, 0.92), 0, 0.965, -0.38);
    for (let i = 0; i < 30; i++) b.put(i % 5 < 3 ? M.coal : i % 5 === 3 ? M.black : M.ash, new THREE.OctahedronGeometry(rnd(0.05, 0.08)), rnd(-0.37, 0.37), rnd(0.98, 1.02), -0.38 + rnd(-0.43, 0.43), i, i);
    for (let i = 0; i < 6; i++) b.put(M.steel, bar([-0.43, 1.08, -0.8 + i * 0.17], [0.43, 1.08, -0.8 + i * 0.17], 0.008, 3));
    for (let i = 0; i < 6; i++) cob(b, i % 2 ? 0.17 : -0.2, 1.13, -0.76 + i * 0.13, rnd(-0.25, 0.25));
    // A pile of corn in husks, a bowl with chilli and lemon, and roasted corn on a plate.
    for (let row = 0; row < 4; row++) for (let i = 0; i < 6 - row; i++) husk(b, -0.2 + (row % 2) * 0.05, 0.75 + row * 0.1, 0.24 + (i + row * 0.5) * 0.118, rnd(-0.1, 0.1));
    for (let row = 0; row < 2; row++) for (let i = 0; i < 5 - row; i++) husk(b, 0.27, 0.75 + row * 0.1, 0.28 + (i + row * 0.5) * 0.125);
    bowl(b, M.steel, 0.1, 0.3, 0.94, 0.42); heap(b, M.red, 0.085, 0.3, 0.965, 0.42);
    bowl(b, M.steel, 0.1, 0.3, 0.94, 0.66); for (let i = 0; i < 3; i++) b.put(M.yellow, S(0.045, 6, 5), 0.3 + cos(i * 2.1) * 0.04, 1, 0.66 + sin(i * 2.1) * 0.04);
    // A lamp on a post, and an umbrella on the carts that stay.
    if (umb) umbrella(b, umb, 0.3, 0.16, 2.5, 1);
    else { b.put(M.wood, C(0.024, 0.028, 1.05, 6), -0.42, 1.2, 0.9); b.put(M.steel, bar([-0.42, 1.68, 0.9], [-0.42, 1.68, 0.68], 0.014, 5)); gasLamp(b, -0.42, 1.36, 0.68); }
    if (umb) gasLamp(b, -0.4, 0.96, 0.98);
  }
  const caneGoods = (b) => { // a press with two big wheels, sugar cane and glasses of juice
    for (const x of [-0.24, 0.24]) b.put(M.leafA, B(0.07, 0.75, 0.5), x, 1.42, -0.4);
    for (const y of [1.3, 1.52]) b.put(M.steel, C(0.09, 0.09, 0.44, 12), 0, y, -0.4, 0, 0, PI / 2);
    b.put(M.leafA, B(0.56, 0.08, 0.54), 0, 1.82, -0.4);
    ring(b, M.red, 0.36, 0.04, -0.36, 1.45, -0.4, 0, PI / 2);
    for (let i = 0; i < 5; i++) { const a = i * 1.257; b.put(M.red, bar([-0.36, 1.45, -0.4], [-0.36, 1.45 + cos(a) * 0.36, -0.4 + sin(a) * 0.36], 0.022, 5)); }
    b.put(M.leafB, bar([0, 1.41, -1.1], [0, 1.41, 0.1], 0.03, 6));
    for (let i = 0; i < 16; i++) { const x = 0.1 + (i % 4) * 0.075, z = 0.72 + floor(i / 4) * 0.075; b.put(i % 3 ? M.leafB : M.khaki, bar([x, 1.02, z], [x + rnd(-0.12, 0.12), rnd(2, 2.25), z + rnd(-0.02, 0.2)], 0.03, 6)); }
    for (let i = 0; i < 6; i++) { b.put(M.leafB, C(0.04, 0.032, 0.13, 8), -0.36 + (i % 2) * 0.13, 1.13, 0.12 + floor(i / 2) * 0.15); b.put(M.glass, C(0.05, 0.04, 0.18, 8), -0.36 + (i % 2) * 0.13, 1.15, 0.12 + floor(i / 2) * 0.15); }
  };
  const CARTS = [[-31, 3.9, M.panel1, M.umb1, sundalGoods], [-22, 3.9, M.panel2, M.umb2, bajjiGoods], [-12.5, 3.7, M.panel3, M.umb1, null], [1.4, 3.9, M.panel1, M.umb2, caneGoods], [12.5, 3.7, M.panel3, M.umb2, null]];
  const cooks = [M.red, M.blue, M.khaki, M.teal, M.white];
  // The seller of roasted corn moves a woven fan over the coals.
  const fans = (p, t, i) => { p.armR = 0.95 + 0.12 * sin(t * 11 + i); p.outR = 0.1; p.elbowR = 0.55 + 0.45 * sin(t * 11 + i); p.armL = 0.75; p.elbowL = 0.65 + 0.2 * sin(t * 1.7 + i); p.lean = 0.12; p.nod = -0.3; };
  CARTS.forEach(([z, x, , , goods], i) => {
    const skin = i % 2 ? M.skinA : M.skinB;
    staff.cast('human', elder(skin, cooks[i], [['towel', M.red, 'body'], ...(goods ? [] : [['fan', M.paper, 'lowR']])]), goods ? z - 0.1 : z - 0.35, 1, (p, t) => {
      p.x = x + 0.98; p.ry = PI / 2 + 0.25; p.s = 1.02;
      p.armR = 0.9 + 0.25 * sin(t * 3 + i); p.elbowR = 0.7 + 0.3 * sin(t * 3 + i + 1); p.armL = 0.7; p.elbowL = 0.8; p.nod = -0.2; p.look = 0.3 * sin(t * 0.6 + i);
      if (!goods) fans(p, t, i);
    });
    // Buyers wait at the end of the cart, away from the track.
    crowd.cast('human', i % 2 ? man(skin, M.yellow, M.navy) : woman(M.skinA, M.yellow, [M.saree1, M.saree2][(i / 2) % 2]), z + 1.75, 1, (p, t) => { p.x = x - 0.35; p.ry = -0.5 + 0.1 * sin(t * 0.5 + i); p.armR = 0.7; p.elbowR = 1.1 + 0.4 * max(0, sin(t * 1.3 + i)); greet(p, t, z); });
    if (i % 2 === 0) crowd.cast('human', kid(M.skinB, [M.pink, M.teal][i % 2], M.navy), z + 2.1, 1, (p, t) => { p.x = x + 0.25; p.s = 0.68; p.ry = 0.2; p.armL = 1.4; p.elbowL = 0.5; p.y = 0.05 * abs(sin(t * 3 + i)); greet(p, t, z); });
  });
  // One more corn cart stands near the water. It has a lamp and no umbrella, so it does not cover the view.
  const LOW = [-2.15, -24];
  { const b = build(); b.frame = pose(0, 0, 0, 0, 0.12); cornCart(b, null); add(b.into(), LOW[0], LOW[1], -1); }
  staff.cast('human', man(M.skinB, M.teal, M.navy, [['towel', M.red, 'body'], ['fan', M.paper, 'lowR']]), LOW[1] - 1.3, -1, (p, t) => { p.x = LOW[0] + 0.1; p.ry = PI; fans(p, t, 2); });
  // Smoke and sparks from the coals and the hot oil.
  const smokeAt = [[3.65, 1.2, -12.9], [4, 1.45, -22.45], [LOW[0], 1.2, LOW[1] - 0.4], [3.65, 1.2, 12.1]];
  const sparks = instanced(world, M.coal, new THREE.OctahedronGeometry(0.016), 24, false);
  const smoke = instanced(world, M.smoke, S(0.16, 7, 5), 16, false);

  // An ice cream tricycle.
  const iceCream = (b) => {
    for (const [x, z] of [[-0.42, -0.45], [0.42, -0.45], [0, 0.95]]) { ring(b, M.black, 0.27, 0.035, x, 0.3, z, 0, PI / 2); spokes(b, M.steel, 0.26, x, 0.3, z); }
    b.put(M.pink, B(0.78, 0.5, 1.1), 0, 0.66, -0.35);
    b.put(M.white, B(0.82, 0.12, 1.14), 0, 0.5, -0.35);
    b.put(M.white, B(0.84, 0.06, 1.16), 0, 0.94, -0.35);
    for (const z of [-0.62, -0.1]) b.put(M.steel, C(0.16, 0.16, 0.06, 14), 0, 1, z);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { b.put(M.fry, C(0.07, 0.005, 0.2, 8), s * 0.4, 0.68, -0.7 + i * 0.35, 0, 0, 0, [0.4, 1, 1]); b.put([M.white, M.yellow, M.leafB][i], S(0.085, 8, 6), s * 0.4, 0.81, -0.7 + i * 0.35, 0, 0, 0, [0.4, 1, 1]); }
    b.put(M.blue, [bar([0, 0.6, 0.2], [0, 0.45, 0.75], 0.03, 6), bar([0, 0.45, 0.75], [0, 0.95, 0.7], 0.03, 6), bar([0, 0.45, 0.75], [0, 0.3, 0.95], 0.025, 6)]);
    b.put(M.black, S(0.14, 10, 6), 0, 0.98, 0.72, 0, 0, 0, [0.9, 0.4, 1.2]);
    b.put(M.steel, bar([-0.34, 1.05, 0.25], [0.34, 1.05, 0.25], 0.018, 6));
    umbrella(b, M.umb3, 0, -0.3, 2.5, 0.9);
    // A very big cone tells people what is for sale.
    b.put(M.fry, C(0.16, 0.01, 0.42, 12), 0, 1.22, -0.88);
    b.put(M.pink, S(0.17, 12, 8), 0, 1.48, -0.88); b.put(M.white, S(0.13, 12, 8), 0, 1.66, -0.88); b.put(M.red, S(0.045, 7, 5), 0, 1.8, -0.88);
  };
  {
    staff.cast('human', man(M.skinB, M.white, M.navy), -15.7, 1, (p, t) => { p.x = 4.2; p.ry = 0.5; p.armR = 1 + 0.3 * sin(t * 2); p.elbowR = 0.6; p.armL = 0.8; p.look = -0.6; });
    crowd.cast('human', kid(M.skinA, M.yellow, M.blue), -18.1, 1, (p, t) => { p.x = 3.3; p.s = 0.7; p.ry = 2.9; p.armR = 1.3; p.elbowR = 1 + 0.3 * sin(t * 2); greet(p, t, -18.1); });
  }

  // The balloon board: players shoot with a toy gun. The board stands in the row of shops.
  const balloonBoard = (b) => {
    const colors = [M.red, M.yellow, M.blue, M.pink, M.leafB];
    b.put(M.paper, B(0.05, 1.2, 1.7), 0, 1.15, 0);
    for (const z of [-0.88, 0.88]) { b.put(M.wood, bar([0, 0, z], [0, 1.85, z], 0.04, 6)); b.put(M.wood, bar([-0.6, 0, z], [0, 1.5, z], 0.03, 5)); }
    for (const y of [0.55, 1.77]) b.put(M.red, B(0.09, 0.08, 1.84), 0, y, 0);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) if ((r * 7 + c * 3) % 11) b.put(colors[(r + c) % 5], S(0.095, 8, 6), 0.09, 0.72 + r * 0.22, -0.7 + c * 0.235, 0, 0, 0, [0.8, 1.15, 1]);
    for (let i = 0; i < 7; i++) b.put(M.lamp, S(0.04, 5, 4), 0.06, 1.87, -0.8 + i * 0.27);
    b.put(M.umb3, twoSides(() => sheet(3, 6, (u, v) => [-0.4 + u * 0.75, 2.02 - 0.14 * u, -0.95 + v * 1.9])));
  };
  {
    staff.cast('human', elder(M.skinB, M.khaki), -20.4, 1, (p, t) => { p.x = 7; p.ry = 1.2; p.armR = 1.2 + 0.2 * sin(t); p.outR = 0.4; });
    crowd.cast('human', kid(M.skinA, M.blue, M.khaki, [['bat', M.black, 'lowR']]), -21.9, 1, (p) => { p.x = 5.7; p.s = 0.85; p.ry = -PI / 2; p.armR = 1.45; p.elbowR = 0.1; p.outR = -0.1; p.armL = 1.3; p.outL = -0.5; p.elbowL = 0.3; });
  }

  // ---- Small giant wheel that a man turns by hand ----
  const HUB = 2.15, REACH = 1.55;
  const wheelStand = build(), wheelTurn = build();
  for (const z of [-0.42, 0.42]) {
    for (const x of [-1, 1]) wheelStand.put(M.blue, bar([x * 1.05, 0, z * 1.5], [0, HUB, z], 0.05, 6));
    wheelStand.put(M.blue, bar([-0.75, 0.66, z * 1.35], [0.75, 0.66, z * 1.35], 0.035, 5));
  }
  wheelStand.put(M.blue, C(0.06, 0.06, 1.05, 8), 0, HUB, 0, PI / 2);
  for (const z of [-0.3, 0.3]) {
    ring(wheelTurn, M.red, REACH, 0.035, 0, 0, z);
    ring(wheelTurn, M.yellow, REACH * 0.62, 0.025, 0, 0, z);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; wheelTurn.put(i % 2 ? M.yellow : M.red, bar([0, 0, z], [cos(a) * REACH, sin(a) * REACH, z], 0.028, 5)); }
    for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; wheelTurn.put(M.lamp, S(0.035, 5, 4), cos(a) * REACH, sin(a) * REACH, z * 1.15); }
  }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; wheelTurn.put(M.red, C(0.025, 0.025, 0.66, 5), cos(a) * REACH, sin(a) * REACH, 0, PI / 2); }
  const bigWheel = wheelStand.into(), wheelSpin = wheelTurn.into();
  wheelSpin.position.y = HUB;
  bigWheel.add(wheelSpin);
  const cabin = build();
  cabin.put(M.pink, B(0.5, 0.24, 0.46), 0, -0.52, 0);
  cabin.put(M.white, B(0.54, 0.05, 0.5), 0, -0.39, 0);
  cabin.put(M.umb3, C(0.02, 0.4, 0.17, 8), 0, 0.02, 0);
  for (const x of [-0.23, 0.23]) cabin.put(M.white, bar([x, -0.4, 0], [x * 0.9, -0.02, 0], 0.014, 4));
  for (const x of [-0.12, 0.12]) { cabin.put(M.skinA, S(0.075, 8, 6), x, -0.2, 0); cabin.put(M.hair, S(0.079, 8, 5), x, -0.175, 0.012); cabin.put(M.white, C(0.06, 0.08, 0.14, 7), x, -0.33, 0); }
  const cabins = cabin.parts().map(([m, g]) => instanced(bigWheel, m, g, 6));
  add(bigWheel, 7.7, -3.4, 1, 0.35);
  staff.cast('human', man(M.skinB, M.white, M.navy), -2.2, 1, (p, t) => { p.x = 9.1; p.ry = 1.2; p.lean = 0.12; p.armL = 1.6 + 0.7 * sin(t * 1.6); p.armR = 1.6 - 0.7 * sin(t * 1.6); });

  // ---- Merry-go-round ----
  const ringStand = build(), ringTurn = build();
  ringStand.put(M.blue, C(0.75, 0.85, 0.16, 16), 0, 0.08, 0);
  ringStand.put(M.blue, C(0.06, 0.08, 2.5, 8), 0, 1.25, 0);
  ringTurn.put(M.umb3, canopy(1.75, 0.55, 16), 0, 2.75, 0);
  ringTurn.put(M.yellow, lathe([[0.08, 0], [0.13, 0.08], [0.04, 0.2], [0, 0.4]], 9), 0, 2.72, 0);
  ring(ringTurn, M.red, 1.5, 0.035, 0, 2.18, 0, PI / 2);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; ringTurn.put(M.lamp, S(0.045, 5, 4), cos(a) * 1.7, 2.14, sin(a) * 1.7); }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU, coat = [M.white, M.pink, M.yellow][i % 3];
    ringTurn.frame = pose(cos(a) * 1.42, 0.8 + (i % 2) * 0.14, sin(a) * 1.42, 0, -a, 0);
    ringTurn.put(M.yellow, C(0.02, 0.02, 1.7, 5), 0, 0.55, 0);
    ringTurn.put(coat, S(0.15, 9, 7), 0, 0, 0, 0, 0, 0, [0.8, 0.9, 1.9]);
    ringTurn.put(coat, tube([[0, 0.03, -0.2], [0, 0.22, -0.32], [0, 0.32, -0.36]], 0.1, 0.06, 4, 6));
    ringTurn.put(coat, tube([[0, 0.34, -0.32], [0, 0.24, -0.52]], 0.065, 0.04, 2, 6));
    for (const x of [-0.07, 0.07]) { ringTurn.put(coat, tube([[x, -0.05, -0.2], [x, -0.18, -0.36], [x, -0.34, -0.28]], 0.035, 0.022, 4, 4)); ringTurn.put(coat, tube([[x, -0.05, 0.2], [x, -0.2, 0.32], [x, -0.34, 0.4]], 0.04, 0.022, 4, 4)); }
    ringTurn.put(M.red, S(0.13, 8, 5), 0, 0.09, 0.02, 0, 0, 0, [1, 0.5, 1.1]);
    ringTurn.put(M.hair, tube([[0, 0.05, 0.28], [0, 0, 0.4], [0, -0.18, 0.4]], 0.045, 0.02, 4, 4));
    if (i % 2 === 0) { ringTurn.put(M.red, C(0.06, 0.09, 0.24, 7), 0, 0.24, 0.03); ringTurn.put(M.skinA, S(0.08, 8, 6), 0, 0.44, 0.02); ringTurn.put(M.hair, S(0.084, 8, 5), 0, 0.465, 0.035); }
  }
  ringTurn.frame = null;
  const merry = ringStand.into(), merrySpin = ringTurn.into();
  merry.add(merrySpin);
  add(merry, 8.1, 6.2, 1);
  [[5.9, 5.2, -1.2], [6.2, 8, -0.7]].forEach(([x, z, ry], i) => crowd.cast('human', i ? man(M.skinB, M.blue, M.khaki) : woman(M.skinA, M.pink, M.saree3), z, 1, (p, t) => { p.x = x; p.ry = ry; p.armR = 0.4 + 0.3 * sin(t + i); greet(p, t, z); }));

  // ---- Shops: one row at the promenade, behind the carts and out of the way of the camera. The open side is at -x. ----
  function shop(b, umb, panel, goods) {
    for (const x of [-0.75, 0.8]) for (const z of [-1.1, 1.1]) b.put(M.wood, C(0.04, 0.045, x < 0 ? 1.85 : 2.35, 5), x, x < 0 ? 0.92 : 1.17, z);
    b.put(umb, twoSides(() => sheet(4, 8, (u, v) => [-1.35 + u * 2.35, 1.74 + u * 0.62 - 0.1 * sin(u * PI), -1.3 + v * 2.6])));
    b.put(umb, twoSides(() => sheet(18, 1, (u, v) => [-1.35 - v * 0.02, 1.74 - v * (0.13 + 0.06 * abs(sin(u * PI * 9))), -1.3 + u * 2.6]))); // the edge of the cloth
    b.put(panel, B(0.7, 0.78, 2.2), -0.4, 0.39, 0);
    b.put(M.wood, B(0.82, 0.05, 2.3), -0.4, 0.8, 0);
    b.put(M.teal, B(0.06, 1.9, 2.2), 0.8, 1.05, 0);
    b.put(M.teal, B(1.5, 1.9, 0.05), 0.05, 0.95, -1.12);
    for (const y of [1.2, 1.6]) b.put(M.wood, B(0.3, 0.04, 2.1), 0.64, y, 0);
    for (let i = 0; i < 8; i++) b.put(M.lamp, S(0.045, 5, 4), -1.37, 1.6, -1.2 + i * 0.34);
    goods(b);
    return b;
  }
  const toys = (b) => { // balls, windmills, dolls and balloons
    const c = [M.red, M.yellow, M.blue, M.pink, M.leafB];
    for (let i = 0; i < 9; i++) b.put(c[i % 5], S(0.13, 9, 7), -0.55 + (i % 2) * 0.28, 0.95, -0.95 + i * 0.23);
    for (let i = 0; i < 14; i++) b.put(c[(i * 2) % 5], i % 2 ? S(0.11, 7, 6) : C(0.02, 0.1, 0.24, 7), 0.62, (i < 7 ? 1.22 : 1.62) + 0.1, -0.9 + (i % 7) * 0.3);
    for (let i = 0; i < 12; i++) b.put(c[(i * 3) % 5], S(0.15, 9, 7), -1.25 - (i % 3) * 0.1, 1.5 - (i % 3) * 0.24, (i < 6 ? -1.25 : 1.15) + (i % 2) * 0.16, 0, 0, 0, [1, 1.2, 1]);
    for (let i = 0; i < 4; i++) { // paper windmills on sticks
      const z = -0.7 + i * 0.45;
      b.put(M.wood, C(0.01, 0.01, 0.6, 4), -0.72, 1.1, z);
      for (let k = 0; k < 4; k++) b.put(c[(i + k) % 5], triangles([[[0, 0, 0], [0, 0.19, 0], [0, 0.13, 0.13]]]), -0.74, 1.4, z, (k * PI) / 2);
    }
  };
  const balls = (b) => { for (let i = 0; i < 9; i++) b.put([M.red, M.yellow, M.blue][i % 3], S(0.14, 7, 5), -0.55 + (i % 2) * 0.28, 0.95, -0.95 + i * 0.23); };
  const snacks = (b) => { // murukku rings in piles, jars and packets
    const coil = (x, y, z, r, lean = 0) => { b.put(M.fry, T(r, 0.026, 16, 5), x, y, z, PI / 2 + lean); b.put(M.fry, T(r * 0.58, 0.024, 12, 5), x, y, z, PI / 2 + lean); b.put(M.fry, S(0.035, 6, 4), x, y, z); };
    for (let i = 0; i < 4; i++) { const z = -0.85 + i * 0.4; b.put(M.steel, C(0.2, 0.17, 0.04, 14), -0.55, 0.85, z); for (let k = 0; k < 4; k++) coil(-0.55 + rnd(-0.02, 0.02), 0.9 + k * 0.05, z, 0.14); }
    for (let i = 0; i < 6; i++) { b.put(M.wood, bar([-1.32, 1.72, -0.95 + i * 0.38], [-1.32, 1.42, -0.95 + i * 0.38], 0.006, 3)); coil(-1.32, 1.28, -0.95 + i * 0.38, 0.13, PI / 2); }
    for (let i = 0; i < 7; i++) jar(b, [M.fry, M.yellow, M.red, M.leafB][i % 4], 0.62, i < 4 ? 1.22 : 1.62, -0.8 + (i % 4) * 0.45);
    bowl(b, M.steel, 0.24, -0.45, 0.83, 0.85); heap(b, M.sundal, 0.23, -0.45, 0.9, 0.85);
  };
  const shellsShop = (b) => { // sea shells, and garlands of shells
    const shell = lathe([[0, 0], [0.1, 0.03], [0.12, 0.08], [0.075, 0.13], [0.085, 0.16], [0.045, 0.21], [0.05, 0.23], [0, 0.32]], 9);
    for (let i = 0; i < 10; i++) b.put([M.paper, M.pink, M.fry][i % 3], shell, -0.6 + (i % 2) * 0.35, 0.92, -0.95 + i * 0.21, 0, i, 1.2, rnd(0.8, 1.2));
    for (let i = 0; i < 9; i++) for (let k = 0; k < 6; k++) b.put([M.white, M.pink, M.paper][(i + k) % 3], S(0.035, 5, 4), -1.33, 1.55 - k * 0.075, -1.1 + i * 0.27);
    for (let i = 0; i < 5; i++) b.put([M.pink, M.white, M.fry][i % 3], shell, 0.62, 1.22 + (i % 2) * 0.4, -0.8 + i * 0.4, 0, i, 0, 0.9);
  };
  const nearShops = [[-26.6, M.umb1, M.panel2, toys, M.yellow], [-17.2, M.umb2, M.panel3, snacks, M.white], [-8.2, M.umb3, M.panel1, shellsShop, M.blue]];
  nearShops.forEach(([z, umb, panel, goods, shirt], i) => {
    staff.cast('human', i === 1 ? woman(M.skinB, M.red, M.saree2) : elder(M.skinA, shirt), z, 1, (p, t) => { p.x = 7.95; p.ry = PI / 2 + 0.3; p.look = 0.4 * sin(t * 0.7 + i); p.armR = 0.8 + 0.3 * sin(t * 1.4 + i); p.elbowR = 0.7; });
    crowd.cast('human', i % 2 ? man(M.skinB, M.pink, M.khaki) : woman(M.skinB, M.yellow, M.saree1), z + 0.4, 1, (p, t) => { p.x = 6.1; p.ry = -1.4 + 0.12 * sin(t * 0.8 + i); p.armR = 1; p.elbowR = 0.5; greet(p, t, z); });
  });
  // A cart and the shop next to it are one model, for fewer draw calls.
  for (let i = 0; i < CARTS.length; i++) {
    const b = build(), [z, x, panel, umb, goods] = CARTS[i];
    b.frame = pose(x, 0, 0, 0, -0.12);
    if (goods) cart(b, panel, umb, goods); else cornCart(b, umb);
    if (i < 3) { const [zs, cloth, front, things] = nearShops[i]; b.frame = pose(7.8, 0, zs - z, 0, -0.2); shop(b, cloth, front, things); }
    if (i === 1) { b.frame = pose(7.6, 0, 0, 0, PI); balloonBoard(b); b.frame = pose(3.8, 0, 5.2, 0, -0.1); iceCream(b); }
    add(b.into(), 0, z, 1);
  }
  flock(shop(build(), M.umb2, M.panel2, balls).parts(), [-31, -13].map((z) => ({ x: 8, y: 0, z, ry: 0, s: 1.05, side: 1 })));

  // ---- Families sit on mats and look at the sea ----
  const mat1 = build();
  mat1.put(M.saree3, B(1.15, 0.03, 1.5), 0, 0.02, 0);
  mat1.put(M.steel, C(0.09, 0.08, 0.2, 9), 0.36, 0.13, 0.5);
  for (let i = 0; i < 3; i++) mat1.put(M.paper, C(0.05, 0.01, 0.13, 6), 0.3, 0.09, -0.1 + i * 0.14, 0, 0, 1.2);
  const MATS = [[-1.75, -27.8], [-1.8, -6.4]];
  flock(mat1.parts(), MATS.map(([x, z], i) => ({ x, y: 0, z, ry: 0.2 - i * 0.2, s: 1, side: -1 })), { shadow: false });
  MATS.forEach(([x, z], i) => [-0.38, 0.3].forEach((dz, k) => staff.cast('human', k ? woman(M.skinA, M.red, M.saree2) : kid(M.skinB, M.blue, M.navy), z + dz, -1, (p, t) => {
    p.x = x + 0.05; p.y = -0.3; p.ry = PI / 2 + (k ? 0.3 : -0.25); p.sit = true; p.apart = 0.3; p.lean = -0.1; p.look = 0.35 * sin(t * 0.7 + i * 2 + k); p.armR = 1; p.elbowR = 0.9 + 0.5 * max(0, sin(t * 1.4 + i + k * 2)); p.armL = 0.5; p.elbowL = 0.4;
  })));

  // ---- Small things on the sand ----
  const ball = build();
  for (let i = 0; i < 6; i++) ball.put([M.red, M.white, M.yellow, M.white, M.blue, M.white][i], new THREE.SphereGeometry(0.2, 3, 8, (i / 6) * TAU, TAU / 6), 0, 0.2, 0);
  flock(ball.parts(), [[-1.7, -30], [2.1, -28.6], [2, -10], [-1.5, 1.4], [2, 9.8]].map(([x, z]) => ({ x, y: 0, z, ry: rnd(0, 6), s: rnd(0.8, 1.1), side: sign(x) })));
  const shells = build();
  for (let i = 0; i < 6; i++) shells.put(M.white, S(0.035, 6, 4), rnd(-0.6, 0.6), 0.012, rnd(-0.6, 0.6), 0, rnd(0, 3), 0, [1, 0.5, 1.4]);
  flock(shells.parts(), places(9, -2.6, -1.1, () => ({ side: 0 })), { shadow: false });
  const castle = build();
  castle.put(M.sand, C(0.5, 0.62, 0.16, 14), 0, 0.08, 0);
  for (const [x, z, h] of [[0, 0, 0.42], [-0.3, -0.25, 0.27], [0.3, -0.25, 0.27], [-0.3, 0.25, 0.27], [0.3, 0.25, 0.27]]) { castle.put(M.sand, C(0.1, 0.13, h, 6), x, 0.15 + h / 2, z); castle.put(M.sand, C(0.01, 0.12, 0.13, 6), x, 0.21 + h, z); }
  castle.put(M.red, triangles([[[0, 0.98, 0], [0, 0.82, 0], [0.17, 0.9, 0]]]));
  castle.put(M.red, C(0.008, 0.008, 0.3, 4), 0, 0.84, 0);
  castle.put(M.red, C(0.13, 0.09, 0.2, 10), 0.85, 0.1, 0.2);
  flock(castle.parts(), [[-1.65, -1.2], [-1.6, -33]].map(([x, z]) => ({ x, y: 0, z, ry: 0.5, s: 0.95, side: -1 })));

  // ---- The crowd ----
  const stroll = (parts, z, x, speed, { s = 1, off = 0, more } = {}) => { // speed is positive to -z
    crowd.cast('human', parts, z, sign(x), (p, t) => {
      p.x = x; p.y = floorAt(x); p.dz = -speed * t; p.ry = speed > 0 ? 0 : PI; p.s = s;
      p.walk = (abs(speed) * t * 3.4) / s + off; p.stride = clamp(abs(speed) * 0.8, 0.35, 0.75);
      more?.(p, t); greet(p, t, z + p.dz);
    });
  };
  // A family at the edge of the water.
  stroll(woman(M.skinA, M.red, M.saree2), -9, -3, -0.55);
  stroll(kid(M.skinA, M.yellow, M.navy), -9.1, -2.6, -0.55, { s: 0.66, off: 1, more: (p) => { p.armR = 1.1; p.outR = 0.6; } });
  stroll(woman(M.skinB, M.yellow, M.saree1), 2.1, -3.5, 0.6, { off: 1.4 });
  stroll(woman(M.skinA, M.teal, M.saree3), -28, 1.75, -0.5);
  stroll(man(M.skinA, M.white, M.navy), -28.2, 2.2, -0.5, { off: 2 });
  stroll(elder(M.skinB, M.yellow, [['towel', M.red, 'body']]), -16, 1.9, 0.5);
  // The balloon seller.
  stroll(man(M.skinB, M.blue, M.navy, [['strings', M.white, 'body'], ['balloons0', M.pink, 'body'], ['balloons1', M.yellow, 'body'], ['balloons2', M.red, 'body']]), -19, 1.95, -0.42, { more: (p) => { p.armR = 0.9; p.elbowR = 0.6; p.outR = 0.3; } });
  // Sellers walk with a tray of cut mango with chilli powder.
  const mango = [['mangoTray', M.steel, 'body'], ['mangoCut', M.yellow, 'body'], ['mangoGreen', M.leafB, 'body'], ['chilli', M.red, 'body']];
  const holds = (p) => { p.armL = p.armR = 0.55; p.outL = p.outR = 0.2; p.elbowL = p.elbowR = 0.95; };
  stroll(elder(M.skinB, M.blue, mango), -13, 1.6, -0.45, { more: holds });
  stroll(woman(M.skinA, M.teal, M.saree1, mango), 9, -1.35, 0.55, { more: holds });
  stroll(man(M.skinA, M.white, M.khaki, mango), -34, -1.4, -0.5, { more: holds });
  // Children run in and out of the surf.
  [[-9, M.pink, 0], [-9.8, M.blue, 1.6], [-1, M.yellow, 3.2], [0, M.teal, 1], [-18.6, M.pink, 2.4]].forEach(([z, shirt, off], i) => crowd.cast('human', kid(i % 2 ? M.skinA : M.skinB, shirt, i % 2 ? M.khaki : M.navy), z, -1, (p, t) => {
    const w = W * t + 0.2 + off * 0.12, out = cos(w);
    p.x = -3.3 + 0.8 * sin(w); p.y = floorAt(p.x) + 0.08 * abs(sin(t * 9 + off)); p.ry = out > 0 ? -PI / 2 : PI / 2; p.s = 0.72 + (i % 3) * 0.05;
    p.walk = t * 9 + off; p.stride = 0.75 * min(1, abs(out) * 2); p.armL = 2.2 + 0.5 * sin(t * 7 + off); p.armR = 2.2 - 0.5 * sin(t * 7 + off); p.outL = p.outR = 0.5;
  }));
  // Horse rides: one in the thin water, behind the side camera, and two on the sand.
  [[-24, 0.95, M.saree1, M.yellow, -6.7], [-2, -0.8, M.saree3, M.blue, 5.5], [-32, -0.6, M.saree2, M.red, 2.5]].forEach(([z, speed, cloth, shirt, x], i) => {
    const side = sign(x), trot = (p, t) => { p.x = x; p.y = max(floorAt(x), -0.12); p.dz = -speed * t; p.ry = speed > 0 ? 0 : PI; };
    crowd.cast('beast', horse(cloth), z, side, (p, t) => { trot(p, t); p.walk = t * 4.4; p.stride = 0.42; p.s = 1.15; });
    crowd.cast('human', kid(M.skinA, shirt, M.navy), z, side, (p, t) => { trot(p, t); p.s = 0.85; p.y += 1.02 + 0.025 * sin(t * 8.8); p.sit = true; p.apart = 0.55; p.armL = p.armR = 0.7; p.elbowL = p.elbowR = 0.7; });
    crowd.cast('human', man(M.skinB, i % 2 ? M.teal : M.white, M.khaki), z, side, (p, t) => { trot(p, t); p.x += x < 0 ? -0.55 : 0.55; p.dz -= sign(speed) * 0.95; p.walk = t * 3.6; p.stride = 0.5; if ((speed > 0) === (x > 0)) { p.armL = 0.7; p.outL = 0.5; } else { p.armR = 0.7; p.outR = 0.5; } });
  });
  // Cricket on the hard sand: the ball leaves the hand, meets the bat and flies to a fielder.
  const play = (t) => ((t % 4.2) + 4.2) % 4.2;
  const PX = -1.95, PZ = 11;
  crowd.cast('human', man(M.skinA, M.white, M.navy, [['bat', M.wood, 'lowR']]), PZ - 2.5, -1, (p, t) => {
    const k = play(t), hit = smooth((k - 1.55) / 0.25) - smooth((k - 2.6) / 0.6);
    p.x = PX + 0.25; p.ry = PI + 0.9 - hit * 0.8; p.lean = 0.2; p.armR = 0.35 + hit * 1.9; p.armL = 0.5 + hit * 1.7; p.outL = -0.35; p.elbowR = 0.2; p.elbowL = 0.4;
  });
  crowd.cast('human', kid(M.skinB, M.yellow, M.navy), PZ + 2.5, -1, (p, t) => {
    const k = play(t), run = smooth(k), back = smooth((k - 2.6) / 1.4);
    p.x = PX - 0.25; p.dz = 1 - run + back; p.walk = k * 9; p.stride = (k < 1 || k > 2.6) ? 0.7 : 0.1; p.armR = k < 1.4 ? -1 + smooth((k - 0.7) / 0.6) * 5.2 : 0.4; p.elbowR = 0.05;
  });
  [[-1.35, -1, M.red, 1.4], [-1.5, 1.6, M.teal, -1.5]].forEach(([x, z, shirt, ry], i) => crowd.cast('human', kid(i ? M.skinA : M.skinB, shirt, M.khaki), PZ + z, -1, (p, t) => { p.x = PX + x; p.y = floorAt(p.x); p.s = 0.88; p.ry = ry + PI; p.lean = 0.35; p.armL = p.armR = 0.8 + (i ? 1.6 * smooth((play(t) - 2.2) / 0.4) * (play(t) < 3.4 ? 1 : 0) : 0); p.elbowL = p.elbowR = 0.5; }));
  const stumps = build();
  for (const z of [-3, 3]) for (let i = -1; i <= 1; i++) stumps.put(M.wood, C(0.022, 0.022, 0.72, 6), i * 0.11, 0.34, z);
  const pitch = stumps.into();
  const cricketBall = kit.mesh(pitch, S(0.065, 8, 6), M.red);
  add(pitch, PX, PZ, -1, 0, others);
  // Children make a sandcastle.
  [[-1.2, -0.7, M.pink, 0.5], [-2.3, -0.8, M.yellow, -0.6]].forEach(([x, z, shirt, ry], i) => crowd.cast('human', kid(M.skinB, shirt, M.khaki), z, -1, (p, t) => { p.x = x; p.y = -0.22; p.s = 0.72; p.ry = ry; p.sit = true; p.apart = 0.4; p.lean = 0.35; p.nod = -0.2; p.armL = 1 + 0.2 * sin(t * 3 + i); p.armR = 1 - 0.3 * sin(t * 4 + i); p.elbowL = p.elbowR = 0.3; }));
  // A dog runs along the sand.
  crowd.cast('beast', dogParts, -4.4, -1, (p, t) => { p.x = -1.3 + 0.15 * sin(t * 0.6); p.dz = -1.05 * t; p.s = 0.46; p.walk = t * 9; p.stride = 0.55; });
  // Crows walk on the sand and fly in circles.
  for (let i = 0; i < 7; i++) {
    const x = i % 3 === 1 ? rnd(1.2, 1.7) : rnd(-1.6, -1), z = -33 + i * 7.2;
    staff.cast('crow', crowParts.slice(0, 2), z, 0, (p, t) => { const k = t * 0.8 + i * 2.1; p.x = x + 0.12 * sin(k); p.y = sin(k) > 0 ? max(0, sin(k * 5)) * 0.05 : 0; p.ry = i * 2 + 0.6 * sin(k * 0.7); p.nod = -0.5 * max(0, sin(t * 2.2 + i * 1.3)); p.flap = -1.25; p.s = 1.25; });
  }
  for (let i = 0; i < 6; i++) crowd.cast('crow', crowParts, 0, 0, (p, t) => {
    const a = t * (0.34 + (i % 3) * 0.05) + i * 0.9, r = 5 + (i % 4) * 1.5;
    p.free = true; p.x = -3 + cos(a) * r; p.dz = -17 + sin(a) * r; p.y = 4.4 + (i % 5) * 0.75 + 0.3 * sin(t + i); p.ry = PI - a; p.flap = 0.1 + 0.65 * sin(t * 10 + i * 2); p.s = 1.7;
  });
  staff.ready();
  crowd.ready();

  // Cars and auto rickshaws on the beach road.
  const cars = [];
  const vehicle = (m, x, z, speed, auto) => {
    const b = build(), l = auto ? 1.05 : 1.75, w = auto ? 0.6 : 0.78;
    b.put(m, B(w * 2, 0.55, l * 2), 0, 0.62, 0);
    b.put(m, sheet(12, 4, (u, v) => { const a = (1 - u) * PI; return [cos(a) * w * 0.94, 0.88 + abs(sin(a)) ** 0.5 * (auto ? 0.85 : 0.6), (-0.62 + v * 1.4) * l * (auto ? 1.1 : 0.85)]; }));
    b.put(M.black, B(w * 1.8, auto ? 0.6 : 0.4, l * (auto ? 1.3 : 1.05)), 0, 1.1, 0.14);
    for (const s of [-1, 1]) for (const k of [-0.62, 0.62]) b.put(M.black, C(0.31, 0.31, 0.2, 12), s * (auto && k < 0 ? 0 : w * 0.95), 0.31, k * l, 0, 0, PI / 2);
    for (const s of [-1, 1]) b.put(M.lamp, S(0.1, 7, 5), s * w * 0.65, 0.68, -l);
    const g = b.into();
    g.rotation.y = speed > 0 ? 0 : PI;
    others.add(g);
    cars.push([g, x, z, speed]);
  };
  vehicle(M.white, 17.5, -30, -2.4); vehicle(M.yellow, 17.5, -8, -2.4, true); vehicle(M.red, 23.3, -16, 2.2); vehicle(M.blue, 17.5, 10, -2.4);

  // ---- Balloons that people let go ----
  const FREE = 24; // a third of them for each color
  const freeBalloon = build();
  freeBalloon.put(M.white, S(0.24, 12, 9), 0, 0, 0, 0, 0, 0, [1, 1.2, 1]);
  freeBalloon.put(M.white, C(0.01, 0.045, 0.06, 6), 0, -0.3, 0);
  const cord = tube([[0, -0.3, 0], [0.05, -0.6, 0.02], [-0.04, -0.95, 0], [0.02, -1.3, 0]], 0.009, 0.009, 4, 3);
  const released = [M.red, M.yellow, M.pink].map((m) => instanced(world, m, freeBalloon.parts()[0][1], FREE / 3));
  const cords = instanced(world, M.white, cord, FREE, false);
  const AWAY = Array.from({ length: FREE }, (_, i) => ({ x: rnd(-3.4, 3.6), z: rnd(-18, 1), late: rnd(0, 1.4), fast: rnd(0.9, 1.4), s: rnd(0.8, 1.15), off: i * 1.3 }));
  let balloonsAt = -99, balloonsGone = 0;
  function flyBalloons(time) {
    AWAY.forEach((o, i) => {
      const t = time - balloonsAt - o.late, on = t > 0 && t < 10;
      const y = on ? 1.1 + o.fast * t * smooth(t / 1.2) : 0, s = on ? o.s * smooth(t / 0.4) * (1 - smooth((t - 8.6) / 1.4)) : 0;
      matrix.compose(at.set(on ? o.x - 0.22 * t + 0.25 * sin(t * 1.1 + o.off) : 0, y, on ? o.z + (gone - balloonsGone) * 0.15 : 0), turn.setFromEuler(euler.set(0.1 * sin(t + o.off), 0, 0.14 * sin(t * 1.3 + o.off), 'YXZ')), size.setScalar(s));
      released[i % 3].setMatrixAt(floor(i / 3), matrix);
      cords.setMatrixAt(i, matrix);
    });
    for (const mesh of [...released, cords]) mesh.instanceMatrix.needsUpdate = true;
  }

  // ---- The bicycle of the sundal seller ----
  const R = 0.38, FRONT = -0.78, BACK = 0.6;
  fine = true;
  const wheelShape = build();
  ring(wheelShape, M.black, R - 0.03, 0.034, 0, 0, 0, 0, PI / 2);
  ring(wheelShape, M.steel, R - 0.07, 0.014, 0, 0, 0, 0, PI / 2);
  spokes(wheelShape, M.steel, R - 0.07, 0, 0, 0, 16);
  wheelShape.put(M.steel, C(0.035, 0.035, 0.12, 8), 0, 0, 0, 0, 0, PI / 2);
  const wheels = [FRONT, BACK].map((z) => { const g = wheelShape.into(); g.position.set(0, R, z); rider.add(g); return g; });
  const bike = build();
  const HEAD = [0, 0.95, -0.55], CRANK = [0, 0.36, 0.02], SADDLE = [0, 0.82, 0.2];
  for (const [a, b, r] of [[HEAD, SADDLE, 0.026], [[0, 0.82, -0.58], CRANK, 0.028], [CRANK, SADDLE, 0.026], [SADDLE, [0.07, R, BACK], 0.016], [SADDLE, [-0.07, R, BACK], 0.016], [CRANK, [0.07, R, BACK], 0.018], [CRANK, [-0.07, R, BACK], 0.018], [[0, 1.08, -0.5], [0, 0.78, -0.6], 0.032], [[0.05, 0.78, -0.6], [0.06, R, FRONT], 0.018], [[-0.05, 0.78, -0.6], [-0.06, R, FRONT], 0.018]]) bike.put(M.leafDark, bar(a, b, r, 8));
  bike.put(M.steel, tube([[-0.36, 1.1, -0.28], [-0.3, 1.13, -0.46], [0, 1.12, -0.54], [0.3, 1.13, -0.46], [0.36, 1.1, -0.28]], 0.017, 0.017, 14, 6));
  for (const s of [-1, 1]) bike.put(M.red, C(0.027, 0.027, 0.14, 8), s * 0.355, 1.1, -0.3, PI / 2);
  bike.put(M.steel, S(0.045, 9, 6), 0.2, 1.17, -0.5); // the bell
  bike.put(M.black, S(0.17, 12, 7), 0, 0.86, 0.2, 0, 0, 0, [0.9, 0.35, 1.2]);
  for (const z of [FRONT, BACK]) bike.put(M.leafDark, twoSides(() => sheet(12, 1, (u, v) => { const a = 0.35 + u * 2.3; return [(v - 0.5) * 0.09, R + sin(a) * 0.42, z - cos(a) * 0.42 * (z < 0 ? 1 : -1)]; })));
  // The front basket has paper cones and a lamp.
  bike.put(M.wood, [C(0.2, 0.15, 0.24, 14, true), C(0.15, 0.15, 0.02, 14)], 0, 1.0, -0.82);
  ring(bike, M.wood, 0.2, 0.018, 0, 1.12, -0.82, PI / 2);
  for (let i = 0; i < 5; i++) cone(bike, cos(i * 1.26) * 0.1, 1.03, -0.82 + sin(i * 1.26) * 0.1);
  bike.put(M.steel, C(0.06, 0.05, 0.08, 9), 0, 0.9, -1.04, PI / 2);
  bike.put(M.lamp, S(0.052, 9, 6), 0, 0.9, -1.08);
  // The carrier has the big steel pot of sundal, two side cans and a string of flowers.
  bike.put(M.steel, B(0.34, 0.025, 0.62), 0, 0.83, 0.74);
  for (const s of [-1, 1]) bike.put(M.steel, bar([s * 0.15, 0.82, 0.92], [s * 0.07, R, BACK], 0.013, 5));
  bike.put(M.steel, lathe([[0, 0], [0.24, 0.01], [0.32, 0.1], [0.33, 0.24], [0.36, 0.27], [0.3, 0.27], [0.28, 0.2]], 20), 0, 0.845, 0.82);
  heap(bike, M.sundal, 0.3, 0, 1.06, 0.82);
  for (const s of [-1, 1]) { bike.put(M.red, C(0.12, 0.12, 0.3, 12), s * 0.27, 0.62, 0.72); bike.put(M.steel, C(0.125, 0.125, 0.03, 12), s * 0.27, 0.78, 0.72); bike.put(M.yellow, C(0.123, 0.123, 0.05, 12), s * 0.27, 0.62, 0.72); }
  for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; bike.put(i % 3 ? M.yellow : M.red, S(0.032, 5, 4), cos(a) * 0.345, 1.06 - 0.03 * abs(sin(a * 4)), 0.82 + sin(a) * 0.345); }
  bike.put(M.steel, C(0.012, 0.012, 0.85, 5), 0.3, 1.3, 1.08);
  bike.put(M.red, triangles([[[0.3, 1.72, 1.08], [0.3, 1.5, 1.08], [0.66, 1.6, 1.12]]]));
  bike.into(rider);
  const crankShape = build();
  ring(crankShape, M.steel, 0.09, 0.012, 0.05, 0, 0, 0, PI / 2);
  for (const s of [-1, 1]) { crankShape.put(M.steel, bar([s * 0.08, 0, 0], [s * 0.09, s * 0.17, 0], 0.012, 5)); crankShape.put(M.black, B(0.1, 0.025, 0.07), s * 0.14, s * 0.17, 0); }
  const crank = crankShape.into();
  crank.name = 'crank';
  crank.position.set(...CRANK);
  rider.add(crank);

  // Spud's legs. The feet stay on the two pedals, and the knees follow.
  const THIGH = 0.45, SHIN = 0.45, UP = V(0, 1, 0);
  const limb = (r0, r1) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 1, 8), M.spudLeg); m.castShadow = true; rider.add(m); return m; };
  const span = (mesh, a, b) => {
    const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    mesh.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    mesh.scale.set(1, d.length(), 1);
    mesh.quaternion.setFromUnitVectors(UP, d.normalize());
  };
  const legs = [-1, 1].map((s) => {
    const foot = new THREE.Mesh(B(0.11, 0.06, 0.17), M.red);
    foot.name = s < 0 ? 'foot-left' : 'foot-right';
    rider.add(foot);
    return { s, foot, thigh: limb(0.065, 0.05), shin: limb(0.05, 0.035) };
  });
  const pedal = (angle) => {
    for (const { s, foot, thigh, shin } of legs) {
      const at = [s * 0.14, CRANK[1] + s * 0.17 * cos(angle) + 0.035, CRANK[2] + s * 0.17 * sin(angle)];
      const hip = [s * 0.12, 1.08, 0.18], bend = knee(hip, at, THIGH, SHIN);
      foot.position.set(...at);
      span(thigh, hip, bend);
      span(shin, bend, at);
    }
  };
  pedal(0);

  // Two thin tyre tracks in the sand behind the cycle. They move back with the ground.
  const STEP = 0.14, MARKS = 90;
  const tracks = instanced(world, M.track, new THREE.BoxGeometry(0.06, 0.004, 0.1), MARKS * 2, false);
  tracks.name = 'tracks';
  const roll = (moved) => {
    for (let i = 0; i < MARKS * 2; i++) {
      const side = i % 2 ? 1 : -1, k = floor(i / 2), z = BACK + 0.12 + k * STEP + (moved % STEP), ground = z - moved;
      const fade = 1 - (k / MARKS) ** 2;
      matrix.compose(at.set(side * 0.05 * sin(ground * 1.7), 0.022, z), turn.setFromEuler(euler.set(0, side * 0.08 * cos(ground * 1.7), 0)), size.set(fade, 1, 1));
      tracks.setMatrixAt(i, matrix);
    }
    tracks.instanceMatrix.needsUpdate = true;
  };

  fine = false;

  // ---- Drops of a big wave ----
  const drops = instanced(world, M.drop, new THREE.IcosahedronGeometry(0.04, 0), 28, false);
  const DROPS = Array.from({ length: 28 }, () => [rnd(-4.4, -2), rnd(-12, 4), rnd(0.4, 1.7), rnd(2, 4.6), rnd(-0.6, 0.6), rnd(0.6, 1.6), rnd(0, 0.5)]);
  let waveAt = -99, waveGone = 0;

  // ---- Giant beach things for the miniature style ----
  const giant = (make, x, z, ry = 0) => { const b = build(); make(b); add(b.into(), x, z, sign(x), ry, props); };
  giant((b) => { // a bucket and a spade
    b.put(M.red, [C(0.95, 0.68, 1.7, 22, true), flip(C(0.9, 0.64, 1.7, 22, true)), C(0.68, 0.68, 0.05, 22)], 0, 0.85, 0);
    ring(b, M.yellow, 0.95, 0.07, 0, 1.7, 0, PI / 2);
    b.put(M.white, tube([[-0.95, 1.7, 0], [-0.7, 2.5, 0], [0, 2.8, 0], [0.7, 2.5, 0], [0.95, 1.7, 0]], 0.05, 0.05, 16, 6));
    b.put(M.blue, C(0.09, 0.09, 2.2, 9), 1.6, 1.5, 0.3, 0, 0, 0.2);
    b.put(M.blue, B(0.75, 0.9, 0.08), 1.82, 0.35, 0.3, 0, 0, 0.2);
  }, 2.9, -15);
  giant((b) => b.put(M.umb3, S(1.15, 18, 12), 0, 1.1, 0, 0.4), -4.2, -12);
  giant((b) => { // slippers
    for (const x of [-0.6, 0.6]) { b.put(M.blue, S(0.5, 14, 6), x, 0.12, 0, 0, 0, 0, [0.95, 0.22, 2.3]); for (const s of [-1, 1]) b.put(M.white, tube([[x, 0.2, -0.6], [x + s * 0.25, 0.45, -0.2], [x + s * 0.42, 0.18, 0.3]], 0.05, 0.05, 8, 6)); }
  }, 2.6, 9.5, 0.4);

  // ---- Motion ----
  function update({ time, moved }) {
    now = time;
    gone = moved;
        const age = time - waveAt;
    surge = age >= 0 && age < 4.5 ? smooth(age / 1.3) * (1 - smooth((age - 1.7) / 2.8)) : 0;
    for (const [mesh, tile] of strips) mesh.position.z = moved % tile;
    moveSea(time);
    for (const [object, z, side] of items) {
      const z0 = wrap(z), s = grow(z0);
      object.position.z = z0;
      object.scale.setScalar(max(0.001, s));
      object.visible = s > 0.01;
    }
    for (const { meshes, list, sway } of flocks) {
      list.forEach((o, i) => {
        const z = wrap(o.z), s = o.s * grow(z);
        matrix.compose(at.set(o.x, o.y, z), turn.setFromEuler(euler.set(0, o.ry, sway * sin(time * 1.3 + o.z), 'YXZ')), size.set(s, s, s));
        for (const mesh of meshes) mesh.setMatrixAt(i, matrix);
      });
      for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
    }
    staff.update(time);
    crowd.update(time);
    for (const [g, x, z, speed] of cars) {
      const z0 = wrap(z - speed * time);
      g.position.set(x, 0.03, z0);
      g.scale.setScalar(max(0.001, 1.1 * grow(z0)));
    }
    // The two rides.
    wheelSpin.rotation.z = -time * 0.55;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU - time * 0.55;
      matrix.compose(at.set(cos(a) * REACH, HUB + sin(a) * REACH, 0), turn.setFromEuler(euler.set(0, 0, 0.09 * sin(time * 1.7 + i))), size.set(1, 1, 1));
      for (const mesh of cabins) mesh.setMatrixAt(i, matrix);
    }
    for (const mesh of cabins) mesh.instanceMatrix.needsUpdate = true;
    merrySpin.rotation.y = time * 0.7;
    // The cricket ball: in the hand, one bounce, then away from the bat.
    const k = play(time);
    if (k < 1.25) cricketBall.position.set(-0.1, 1.2, 3 - 0.6 * k);
    else if (k < 1.65) { const f = (k - 1.25) / 0.4; cricketBall.position.set(0, max(0.08, abs(1.5 * (1 - f * 1.5))), 2.3 - 4.6 * f); }
    else { const f = min(1, (k - 1.65) / 0.9); cricketBall.position.set(-1.5 * f, 0.6 + 4 * f * (1 - f) + 0.5 * f, -2.3 + 3.7 * f); }
    for (let i = 0; i < 16; i++) {
      const [x, y, z] = smokeAt[i % 4], f = (time * 0.35 + i / 16) % 1, z0 = wrap(z), s = (0.4 + f * 1.9) * grow(z0) * (1 - f ** 3);
      matrix.compose(at.set(x + 0.35 * f + 0.1 * sin(f * 9 + i), y + f * 1.7, z0), turn.identity(), size.set(s, s, s));
      smoke.setMatrixAt(i, matrix);
    }
    for (let i = 0; i < 24; i++) {
      const [x, y, z] = smokeAt[[0, 2, 3][i % 3]], f = (time * 0.7 + i * 0.137) % 1, z0 = wrap(z), s = grow(z0) * (1 - f);
      matrix.compose(at.set(x + 0.3 * sin(i * 2.4) + 0.12 * sin(f * 7 + i), y - 0.15 + f * 0.9, z0 + 0.35 * cos(i * 1.7)), turn.identity(), size.set(s, s, s));
      sparks.setMatrixAt(i, matrix);
    }
    sparks.instanceMatrix.needsUpdate = true;
    smoke.instanceMatrix.needsUpdate = true;
    flyBalloons(time);

    // The big wave.
    DROPS.forEach(([x, z, vx, vy, vz, s, late], i) => {
      const t = age - 0.7 - late, y = vy * t - 4.9 * t * t, on = t > 0 && t < 2 && y > -0.1;
      matrix.compose(at.set(on ? x + vx * t : 0, on ? y : 0, on ? z + vz * t + gone - waveGone : 0), turn.identity(), size.setScalar(on ? s : 0));
      drops.setMatrixAt(i, matrix);
    });
    drops.instanceMatrix.needsUpdate = true;

    // The bicycle rolls and leans a little.
    for (const wheel of wheels) wheel.rotation.x = -(moved / R) % TAU;
    crank.rotation.x = (-moved * 0.9) % TAU;
    pedal(crank.rotation.x);
    roll(moved);
    rider.rotation.z = 0.022 * sin(time * 2.1);
    rider.rotation.y = 0.02 * sin(time * 1.05);
    rider.position.y = 0.008 * sin(moved * 2.7);
  }

  return {
    world, rider, others, props, update,
    seat: [0, 1.36, 0.1],
    wheels: [[0, FRONT], [0, BACK]],
    lamps: [[0, 0.9, -1.1]],
    labels: [['Bay of Bengal', -7, 0.8, -9], ['Lighthouse', 2.2, 8.6, -33], ['Beach Shops', 7.4, 3, -17], ['Roasted Corn', 3.7, 2.7, -12.5]],
    ground: { y: 0.018, width: 5, length: 60 },
    base: 0xd2b07c,
    sky: { day: 0xf6cfaa, night: 0x3a3158, dayArt: 'sky-day', nightArt: 'sky-night' },
    actions: [
      { label: 'Big wave', sound: 'splash', run() { waveAt = now; waveGone = gone; } },
      { label: 'Cycle bell', sound: 'horn', run() { bellAt = now; } },
      { label: 'Release balloons', sound: 'cheer', run() { balloonsAt = now; balloonsGone = gone; } },
    ],
    views: {
      chase: { position: [0.1, 3.1, 5.8], target: [0.15, 1.3, -3], fov: 60 },
      side: { position: [-5.9, 2.15, -0.2], target: [0, 1.2, -0.2], fov: 56 },
      low: { position: [1.2, 0.42, -4.1], target: [-0.2, 1.3, 0], fov: 60 },
    },
  };
}
