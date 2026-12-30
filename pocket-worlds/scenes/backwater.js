// A Kerala backwater. The canoe stays at the origin and the canal moves past it.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { animal, animate, flock as air, loop, stroll } from '../animals/index.js';

const LENGTH = 60, AHEAD = 42; // the canal repeats after 60. New things start behind the tree line.
const PACE = 0.5; // a canoe is slower than the other vehicles

export default function create({ THREE, paint, kit, sfx = () => {} }) {
  const { PI, sin, cos, abs, sign, max, min, hypot } = Math;
  const mat = (name, color, extra) => paint.material(name, { color, ...extra });
  const world = new THREE.Group(), rider = new THREE.Group(), others = new THREE.Group(), props = new THREE.Group();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  let seed = 11;
  const rnd = (lo = 0, hi = 1) => { seed = (seed * 16807) % 2147483647; return lo + (hi - lo) * (seed / 2147483647); };

  const M = {
    water: mat('water', 0x2f7f78, { map: 'water', shine: 0.56 }),
    foam: mat('foam', 0xeafff6, { opacity: 0.42 }),
    drop: mat('drop', 0xdff6f2, { shine: 0.9 }),
    grass: mat('grass', 0x6f9a3c, { map: 'grass', shine: 0.05 }),
    paddy: mat('paddy', 0x8dc04a, { map: 'paddy', shine: 0.3 }),
    mud: mat('mud', 0x6e4a30, { shine: 0.35 }),
    wall: mat('wall', 0x9a7458, { map: 'stone', shine: 0.3 }),
    land: mat('land', 0x7fa34a, { shine: 0 }),
    bark: mat('bark', 0x8d7a62, { map: 'bark', shine: 0.1 }),
    leafA: mat('leafA', 0x3f8a2c, { shine: 0.4 }),
    leafB: mat('leafB', 0x7fb23a, { shine: 0.4 }),
    leafDry: mat('leafDry', 0xb0853f, { shine: 0.1 }),
    leafDark: mat('leafDark', 0x24592c, { shine: 0.2 }),
    nut: mat('nut', 0xd98a2b, { shine: 0.5 }),
    nutGreen: mat('nutGreen', 0x7d9a34, { shine: 0.5 }),
    tiles: mat('tiles', 0xc05c38, { map: 'tiles', shine: 0.15 }),
    front1: mat('front1', 0xf1e6cf, { map: 'front-1', glow: 0.42 }),
    front2: mat('front2', 0x8fc4c0, { map: 'front-2', glow: 0.42 }),
    front3: mat('front3', 0xeab564, { map: 'front-3', glow: 0.42 }),
    lime: mat('lime', 0xf1e6cf, { shine: 0.1 }),
    thatch: mat('thatch', 0xb08a4e, { map: 'thatch', shine: 0.02 }),
    weave: mat('weave', 0xc79f5e, { map: 'weave', shine: 0.15 }),
    wood: mat('wood', 0x8a5530, { map: 'wood', shine: 0.4 }),
    tar: mat('tar', 0x2c211c, { shine: 0.55 }),
    pole: mat('pole', 0x9a7a4a, { shine: 0.2 }),
    stone: mat('stone', 0x9c8c76, { map: 'stone', shine: 0.15 }),
    brass: mat('brass', 0xe2ac3c, { shine: 0.75 }),
    red: mat('red', 0xc93f33, { shine: 0.3 }),
    teal: mat('teal', 0x1f8a80, { shine: 0.3 }),
    pink: mat('pink', 0xf07fa8, { shine: 0.35 }),
    yellow: mat('yellow', 0xf6c22f, { shine: 0.35 }),
    white: mat('white', 0xfaf6ea, { shine: 0.25 }),
    dark: mat('dark', 0x231b1a, { shine: 0.4 }),
    awning: mat('awning', 0xc93f33, { map: 'awning' }),
    lamp: mat('lamp', 0xffdf8a, { glow: 2.4 }),
    net: mat('net', 0xe9dcb8, { opacity: 0.3 }),
    skin: mat('skin', 0xc48a4e, { shine: 0.3 }),
    ridge: mat('ridge', 0x3a6a34, { shine: 0 }),
    hillA: mat('hillA', 0x4c8468, { shine: 0 }),
    hillB: mat('hillB', 0x7aa9a4, { shine: 0 }),
  };

  // ---- Shapes ----
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const C = (top, bottom, h, n = 6) => new THREE.CylinderGeometry(top, bottom, h, n);
  const S = (r, w = 6, h = 5) => new THREE.SphereGeometry(r, w, h);
  const lathe = (points, n = 11) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), n);
  const tube = (points, r0, r1 = r0, seg = 7, n = 4) => {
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
  // A surface from a function of u and v, seen from one side.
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
  const triangles = (list, up) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(2), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(list.length * 6), 2));
    g.computeVertexNormals();
    // Leaves take light from above on both sides.
    if (up) for (let i = 0, n = g.attributes.normal; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.4, 0.85, n.getZ(i) * 0.4);
    return g;
  };
  const bothSides = (list) => list.flatMap(([a, b, c]) => [[a, b, c], [a, c, b]]);

  // Puts many small shapes together. Each material becomes one mesh.
  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), euler = new THREE.Euler();
  function build() {
    const bins = new Map();
    const put = (m, geometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => {
      const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
      const size = Array.isArray(s) ? V(...s) : V(s, s, s);
      g.applyMatrix4(matrix.compose(V(x, y, z), turn.setFromEuler(euler.set(rx, ry, rz, 'YXZ')), size));
      if (!bins.has(m)) bins.set(m, []);
      bins.get(m).push(g);
    };
    const parts = () => [...bins].map(([m, list]) => [m, mergeGeometries(list)]);
    const into = (parent = new THREE.Group()) => { for (const [m, g] of parts()) kit.mesh(parent, g, m).castShadow = !m.transparent; return parent; };
    return { put, parts, into };
  }

  // ---- Things that move with the canal ----
  let gone = 0, now = 0;
  const wrap = (z) => kit.wrap(z, gone, LENGTH, AHEAD);
  const items = [], flocks = [];
  const add = (object, x, z, side = 0, parent = world) => { object.position.x = x; parent.add(object); items.push([object, z, side]); return object; };
  // Copies of one model. `list` has { x, y, z, ry, s, side }. `float` and `sway` add small motion.
  function flock(parts, list, { float = 0, sway = 0, parent = world, shadow = true } = {}) {
    const meshes = parts.map(([m, g]) => {
      const copy = new THREE.InstancedMesh(g, m, list.length);
      copy.castShadow = shadow;
      copy.receiveShadow = true;
      copy.frustumCulled = false;
      parent.add(copy);
      return copy;
    });
    flocks.push({ meshes, list, float, sway });
  }
  const wave = (n, z, a) => sin((z * n * 2 * PI) / LENGTH + a);
  const shore = (side, z) => side * (side < 0 ? 4 + 0.32 * wave(3, z, 1) + 0.16 * wave(8, z, 2) : 4.2 + 0.34 * wave(4, z, 0) + 0.16 * wave(9, z, 4));
  const ground = (side, x, z) => {
    const d = (x - shore(side, z)) * side;
    if (d < 0.5) return -0.5 + max(0, d + 0.3) * 1.12;
    return 0.396 + 0.1 * (1 - Math.exp(-(d - 0.5))) + 0.05 * wave(6, z, x * 0.7) * min(1, d - 0.5);
  };

  // ---- Water ----
  const waterMesh = kit.mesh(world, new THREE.PlaneGeometry(13, 70, 16, 80).rotateX(-PI / 2), M.water, 0.1, -0.06, 0);
  waterMesh.castShadow = false;
  waterMesh.frustumCulled = false;
  const wp = waterMesh.geometry.attributes.position, wn = waterMesh.geometry.attributes.normal, wuv = waterMesh.geometry.attributes.uv;
  for (let i = 0; i < wp.count; i++) {
    wp.setZ(i, wp.getZ(i) - 16);
    wuv.setXY(i, wp.getX(i) / 6, -wp.getZ(i) / 6);
  }
  const WAVES = [[0.024, 0.9, 0.7, 1.3], [0.014, -0.8, 2.1, 1.7], [0.009, 3.2, -1.6, 2.3], [0.006, 2.2, 4.4, -2.9]];
  function ripple(time) {
    const shift = gone % 6;
    waterMesh.position.z = shift;
    for (let i = 0; i < wp.count; i++) {
      const x = wp.getX(i), z = wp.getZ(i) + shift - gone;
      let y = 0, dx = 0, dz = 0;
      for (const [a, kx, kz, w] of WAVES) {
        const at = kx * x + kz * z + w * time;
        y += a * sin(at);
        dx += a * kx * cos(at);
        dz += a * kz * cos(at);
      }
      wp.setY(i, y);
      const l = hypot(dx * 2.6, 1, dz * 2.6);
      wn.setXYZ(i, (-dx * 2.6) / l, 1 / l, (-dz * 2.6) / l);
    }
    wp.needsUpdate = wn.needsUpdate = true;
  }

  // ---- Banks, paddy fields and distance ----
  const STEPS = [-0.3, 0, 0.25, 0.5, 0.9, 1.6, 2.8, 4.6, 7.4, 26];
  for (const side of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const strip = (from, to) => {
        const n = to - from;
        const g = sheet(n, 14, (u, v) => {
          const z = v * 12 - 6, zw = k * 12 + z;
          const x = shore(side, zw) + side * STEPS[from + Math.round((side > 0 ? u : 1 - u) * n)];
          return [x, ground(side, x, zw), z];
        });
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) / 3, p.getZ(i) / 3);
        return g;
      };
      const bank = build();
      const wall = strip(0, 3), at = wall.attributes.position;
      for (let i = 0; i < at.count; i++) wall.attributes.uv.setXY(i, at.getZ(i) / 3, at.getY(i) / 1.7);
      bank.put(M.wall, wall);
      bank.put(M.grass, strip(3, STEPS.length - 1));
      for (let f = 0; f < 6; f++) {
        const x = side * (13 + (f % 3) * 6), z = f < 3 ? -3 : 3;
        const panel = new THREE.PlaneGeometry(5.5, 5.4).rotateX(-PI / 2);
        for (let i = 0; i < 4; i++) panel.attributes.uv.setXY(i, panel.attributes.uv.getX(i) * 2, panel.attributes.uv.getY(i) * 2);
        bank.put((f + k) % 4 === 3 ? M.water : M.paddy, panel, x, 0.58, z);
      }
      add(bank.into(), 0, k * 12);
    }
    kit.mesh(world, new THREE.PlaneGeometry(40, 120).rotateX(-PI / 2), M.land, side * 45, 0.3, 0).castShadow = false;
  }
  kit.mesh(world, new THREE.PlaneGeometry(130, 40).rotateX(-PI / 2), M.land, 0, 0.2, -62).castShadow = false;
  const band = (r, m, height) => {
    const g = sheet(150, 1, (u, v) => { const a = u * 2 * PI; return [sin(a) * r, v < 0.5 ? height(a) : -1, -cos(a) * r]; });
    const mesh = kit.mesh(world, g, m);
    mesh.castShadow = mesh.receiveShadow = false;
  };
  band(41, M.ridge, (a) => 2.4 + 0.7 * sin(a * 7) + 0.6 * abs(sin(a * 31)) + 0.5 * abs(sin(a * 53 + 1)));
  band(45, M.hillA, (a) => 5 + 1.8 * sin(a * 5 + 1) + 1.1 * sin(a * 11 + 2) + 0.3 * sin(a * 29));
  band(49, M.hillB, (a) => 8.4 + 2.6 * sin(a * 4 + 3.4) + 1.4 * sin(a * 9) + 0.4 * sin(a * 23));

  // ---- Coconut palms ----
  function frond(length, droop, lift) {
    const at = (t) => [length * t * (1 - 0.12 * t), lift * t - droop * t * t, 0];
    const list = [], N = 9;
    for (let i = 1; i < N; i++) {
      const t = i / N, a = at(t), b = at(t + 0.09);
      const reach = 0.62 * sin(PI * min(1, t * 0.86 + 0.12)) + 0.1; // the leaflets are wider, so fewer fill the frond
      for (const s of [-1, 1]) list.push([a, b, [a[0] + reach * 0.55, a[1] - reach * (0.35 + 0.35 * t), s * reach * 0.85]]);
    }
    for (let i = 0; i < 5; i++) {
      const a = at(i / 5), b = at((i + 1) / 5), w = 0.035 * (1 - i / 6);
      list.push([[a[0], a[1], -w], [a[0], a[1], w], b]);
    }
    return triangles(bothSides(list), true);
  }
  function palm(lean, height, fronds) {
    const p = build();
    const top = [lean, height, 0];
    p.put(M.bark, tube([[0, -0.2, 0], [lean * 0.1, height * 0.3, 0.05], [lean * 0.42, height * 0.66, 0], top], 0.17, 0.09, 9, 7));
    p.put(M.bark, C(0.16, 0.3, 0.4, 7), 0, 0, 0);
    for (let i = 0; i < fronds; i++) {
      const low = i % 3, a = (i / fronds) * 2 * PI + rnd(-0.15, 0.15);
      p.put(i % 7 === 5 ? M.leafDry : low === 1 ? M.leafB : M.leafA, frond(2.1 + rnd(-0.2, 0.25), [1, 1.5, 2][low], [1.15, 0.6, 0.05][low]), ...top, 0, a, 0);
    }
    for (let i = 0; i < 5; i++) p.put(i % 3 ? M.nutGreen : M.nut, S(0.13, 5, 4), lean + cos(i * 1.26) * 0.17, height - 0.16 - (i % 2) * 0.1, sin(i * 1.26) * 0.17);
    return p.parts();
  }
  const palms = [[], []];
  for (let i = 0; i < 22; i++) {
    const side = i % 2 ? 1 : -1, z = i * 2.7 - 41 + rnd(-0.5, 0.5), back = i % 4 > 1 ? rnd(3.6, 6) : rnd(0.8, 1.5);
    const x = shore(side, z) + side * back;
    palms[(i >> 1) % 2].push({ x, y: 0.4, z, ry: (side > 0 ? PI : 0) + rnd(-0.7, 0.7), s: rnd(0.85, 1.15), side });
  }
  [[1.7, 5.4, 12], [0.7, 6.3, 11]].forEach((shape, i) => flock(palm(...shape), palms[i], { sway: 0.014 }));

  // ---- Banana plants, bushes, reeds, grass, lilies and lotus ----
  const spots = (n, lo, hi, make = () => ({})) => Array.from({ length: n }, (_, i) => {
    const side = rnd() < 0.5 ? -1 : 1, z = -42 + ((i + rnd(0, 0.8)) / n) * LENGTH;
    const x = shore(side, z) + side * rnd(lo, hi);
    return { x, y: max(-0.1, ground(side, x, z) - 0.04), z, ry: rnd(0, 6.3), s: rnd(0.7, 1.25), side, ...make(i) };
  });
  const banana = build();
  banana.put(M.nutGreen, C(0.09, 0.14, 1.1, 7), 0, 0.55, 0);
  for (let i = 0; i < 7; i++) {
    const wide = (t) => 0.21 * sin(PI * min(1, t * 0.9 + 0.08)), at = (t, s) => [1.35 * t, 1.1 * t - 1.35 * t * t + (s ? 0.05 : 0), s * wide(t)];
    const list = [];
    for (let k = 0; k < 5; k++) for (const s of [-1, 1]) list.push([at(k / 5, 0), at((k + 1) / 5, 0), at(k / 5, s)], [at((k + 1) / 5, 0), at((k + 1) / 5, s), at(k / 5, s)]);
    banana.put(i % 2 ? M.leafB : M.leafA, triangles(bothSides(list), true), 0, 1.05, 0, 0, i * 0.92, 0);
  }
  banana.put(M.yellow, S(0.13, 5, 4), 0.22, 0.85, 0, 0, 0, 0, [0.8, 1.7, 0.8]);
  flock(banana.parts(), spots(9, 1.2, 3.6), { sway: 0.03 });

  const bush = (flower) => {
    const b = build();
    for (let i = 0; i < 3; i++) b.put(i % 2 ? M.leafDark : M.leafA, new THREE.IcosahedronGeometry(rnd(0.32, 0.44), 1), rnd(-0.35, 0.35), rnd(0.15, 0.45), rnd(-0.35, 0.35), rnd(0, 3), rnd(0, 3));
    for (let i = 0; i < 9; i++) { const a = rnd(0, 6.3), y = rnd(0.25, 0.7), r = 0.62 - y * 0.35; b.put(flower, new THREE.OctahedronGeometry(0.065), cos(a) * r, y, sin(a) * r); }
    return b.parts();
  };
  flock(bush(M.red), spots(10, 0.7, 3));
  flock(bush(M.yellow), spots(9, 0.7, 4));

  const blades = (n, h, w, spread) => {
    const list = [];
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 6.3), r = rnd(0, spread), x = cos(a) * r, z = sin(a) * r, k = h * rnd(0.6, 1.1), b = a + 1.2;
      list.push([[x - cos(b) * w, 0, z - sin(b) * w], [x + cos(b) * w, 0, z + sin(b) * w], [x + cos(a) * k * 0.28, k, z + sin(a) * k * 0.28]]);
    }
    return triangles(bothSides(list), true);
  };
  const reed = build();
  reed.put(M.leafB, blades(12, 0.95, 0.025, 0.22));
  reed.put(M.leafA, blades(8, 0.75, 0.03, 0.26));
  for (let i = 0; i < 4; i++) { const x = rnd(-0.16, 0.16), z = rnd(-0.16, 0.16); reed.put(M.pole, C(0.01, 0.012, 1, 3), x, 0.5, z); reed.put(M.mud, C(0.03, 0.03, 0.2, 3), x, 1.02, z); }
  flock(reed.parts(), spots(26, -0.35, 0.12), { sway: 0.05, shadow: false });
  flock([[M.leafB, blades(14, 0.32, 0.018, 0.2)]], spots(66, 0.45, 3), { sway: 0.05, shadow: false });

  const pad = build();
  const disc = (r) => new THREE.CircleGeometry(r, 9, 0.25, 5.8).rotateX(-PI / 2);
  [[0, 0, 0.27], [0.42, 0.18, 0.2], [-0.2, 0.42, 0.22], [0.25, -0.4, 0.17]].forEach(([x, z, r], i) => {
    pad.put(i % 2 ? M.leafB : M.leafA, disc(r), x, 0.015 + i * 0.004, z, 0, i * 2);
  });
  const lotus = build();
  for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 7; i++) {
    const open = [1.15, 0.75, 0.35][ring], l = 0.2 - ring * 0.02, w = 0.05, tip = [sin(open) * l, cos(open) * l, 0], mid = [sin(open) * l * 0.62, cos(open) * l * 0.42, 0];
    const petal = [[[0, 0, 0], [mid[0], mid[1], -w], [mid[0], mid[1], w]], [[mid[0], mid[1], -w], tip, [mid[0], mid[1], w]]];
    lotus.put(ring === 2 ? M.white : M.pink, triangles(bothSides(petal), true), 0, 0.06, 0, 0, i * 0.9 + ring * 0.4);
  }
  lotus.put(M.yellow, S(0.04, 6, 4), 0, 0.12, 0);
  lotus.put(M.leafB, disc(0.24), 0.16, 0.012, 0.1);
  flock(pad.parts(), spots(38, -1.5, -0.35, () => ({ y: -0.035 })), { float: 1, shadow: false });
  flock(lotus.parts(), spots(20, -1.45, -0.4, () => ({ y: -0.03, s: rnd(0.9, 1.5) })), { float: 1, shadow: false });

  // ---- Boats ----
  // A hull along z, open at the top. `rise` lifts both ends.
  function hull(L, W, H, rise, k = 1, floor = -1, fine = false) {
    return sheet(fine ? 26 : 18, fine ? 10 : 7, (u, v) => {
      const t = u * 2 - 1, a = (v - 0.5) * PI;
      const half = W * max(0.015, 1 - abs(t) ** 2.6) ** 0.8 * k, lift = rise * abs(t) ** 3.2;
      const depth = (H + 0.14) * (1 - 0.45 * abs(t) ** 4) * k;
      return [half * sign(sin(a)) * abs(sin(a)) ** 0.75, max(floor, H + lift - depth * cos(a) ** 0.7), t * L * (k < 1 ? 0.985 : 1)];
    }, 3, 1);
  }
  const rim = (L, W, H, rise, side) => tube(Array.from({ length: 13 }, (_, i) => {
    const t = (i / 12) * 2 - 1;
    return [side * W * max(0.015, 1 - abs(t) ** 2.6) ** 0.8, H + rise * abs(t) ** 3.2, t * L];
  }), 0.032, 0.032, 16, 4);
  function canoe(b, L = 2.3, W = 0.52, H = 0.36, rise = 0.42, fine = false) {
    b.put(M.wood, hull(L, W, H, rise, 1, -1, fine));
    b.put(M.wood, flip(hull(L, W, H, rise, 0.93, 0.09, fine)));
    for (const s of [-1, 1]) {
      b.put(M.tar, rim(L, W + 0.01, H, rise, s));
      b.put(M.tar, tube([[0, H + rise * 0.72, s * L * 0.95], [0, H + rise + 0.02, s * L * 1.01], [0, H + rise + 0.24, s * (L + 0.14)], [0, H + rise + 0.36, s * (L + 0.05)]], 0.07, 0.03, 6, 6));
      b.put(M.brass, C(0.075, 0.08, 0.05, 8), 0, H + rise + 0.1, s * (L + 0.06), s * 0.5);
      b.put(M.brass, S(0.05, 8, 6), 0, H + rise + 0.37, s * (L + 0.04));
    }
    for (const t of [-0.62, -0.3, 0.12, 0.5]) b.put(M.wood, B(W * 1.8 * (1 - abs(t) ** 2.6) ** 0.8, 0.045, 0.2), 0, H - 0.05, t * L);
  }
  const basket = (b, x, y, z, fill, r = 0.2) => {
    b.put(M.weave, lathe([[0, 0], [r * 0.75, 0], [r, r * 0.9], [r * 1.05, r * 0.95], [r * 0.9, r * 0.85], [0, r * 0.7]], 12), x, y, z);
    for (let i = 0; i < 7; i++) b.put(fill, S(r * 0.34, 7, 5), x + cos(i * 1.05) * r * 0.5 * (i < 6), y + r * (i < 6 ? 0.9 : 1.2), z + sin(i * 1.05) * r * 0.5 * (i < 6));
  };
  // The people here are potatoes too. They look to -z.
  function folk(b, x, y, z, ry, cloth, hat = true, s = 1) {
    const put = (m, g, px, py, pz, rx = 0, rz = 0, k = 1) => {
      const c = cos(ry), d = sin(ry), size = Array.isArray(k) ? k.map((v) => v * s) : k * s;
      b.put(m, g, x + (px * c + pz * d) * s, y + py * s, z + (pz * c - px * d) * s, rx, ry, rz, size);
    };
    put(M.skin, S(0.3, 10, 7), 0, 0.5, 0, 0, 0, [0.95, 1.25, 0.88]);
    put(cloth, lathe([[0.2, 0], [0.27, 0.1], [0.3, 0.32], [0.29, 0.42], [0.2, 0.44]], 12), 0, 0.02, 0);
    for (const e of [-1, 1]) {
      put(M.white, S(0.06, 7, 5), e * 0.1, 0.62, -0.23);
      put(M.dark, S(0.034, 6, 4), e * 0.1, 0.62, -0.275);
      put(M.skin, tube([[e * 0.26, 0.55, 0], [e * 0.4, 0.42, -0.1], [e * 0.34, 0.4, -0.3]], 0.05, 0.04, 5, 5), 0, 0, 0);
    }
    if (hat) put(M.weave, C(0.02, 0.42, 0.2, 14), 0, 0.93, 0);
    else put(M.white, new THREE.TorusGeometry(0.2, 0.06, 6, 12).rotateX(PI / 2), 0, 0.8, 0);
  }
  const lantern = (b, x, y, z) => {
    b.put(M.brass, C(0.03, 0.07, 0.05, 8), x, y + 0.11, z);
    b.put(M.lamp, S(0.065, 8, 6), x, y + 0.04, z, 0, 0, 0, [1, 1.2, 1]);
    b.put(M.brass, C(0.06, 0.05, 0.03, 8), x, y - 0.04, z);
  };

  // A houseboat with a thatched body.
  function houseboat() {
    const b = build();
    b.put(M.tar, hull(3.7, 0.92, 0.42, 0.75));
    b.put(M.wood, flip(hull(3.7, 0.92, 0.42, 0.75, 0.94, 0.3)));
    for (const s of [-1, 1]) b.put(M.wood, rim(3.7, 0.94, 0.42, 0.75, s));
    for (const s of [-1, 1]) b.put(M.tar, tube([[0, 1.02, s * 3.55], [0, 1.4, s * 3.9], [0, 1.8, s * 3.85], [0, 1.9, s * 3.65]], 0.11, 0.05, 8, 6));
    const vault = (z0, z1, w, h, y, bulge = 0) => {
      const at = (k) => (u, v) => { const a = (1 - u) * PI, m = 1 + bulge * sin(v * PI * 3) ** 2; return [cos(a) * w * k * m, y + sin(a) ** 0.75 * h * k * m, z0 + (z1 - z0) * v]; };
      b.put(M.thatch, sheet(12, 9, at(1), 2, 2));
      b.put(M.weave, flip(sheet(12, 4, at(0.95), 4, 4)));
      for (const z of [z0, z1]) b.put(M.pole, tube(Array.from({ length: 9 }, (_, i) => [cos((i / 8) * PI) * w, y + sin((i / 8) * PI) ** 0.75 * h, z]), 0.045, 0.045, 14, 5));
    };
    vault(-0.7, 2.7, 0.93, 0.95, 0.98, 0.05);
    vault(-2.4, -0.8, 0.98, 0.72, 1.42);
    for (const s of [-1, 1]) {
      b.put(M.weave, B(0.05, 0.62, 3.3), s * 0.86, 0.72, 1);
      for (const z of [-0.1, 1, 2.1]) {
        b.put(M.dark, B(0.03, 0.34, 0.6), s * 0.885, 0.82, z);
        b.put(M.lamp, B(0.032, 0.26, 0.5), s * 0.888, 0.82, z);
        for (const k of [-0.15, 0, 0.15]) b.put(M.wood, B(0.04, 0.34, 0.03), s * 0.9, 0.82, z + k);
        b.put(M.red, B(0.03, 0.09, 0.64), s * 0.905, 1.02, z);
      }
      for (const z of [-2.35, -1.6, -0.85]) b.put(M.pole, C(0.035, 0.035, 1.05, 6), s * 0.84, 0.92, z);
      b.put(M.wood, B(0.05, 0.05, 1.6), s * 0.84, 0.72, -1.6);
      for (let i = 0; i < 7; i++) b.put(M.wood, B(0.03, 0.3, 0.03), s * 0.84, 0.56, -2.3 + i * 0.23);
    }
    b.put(M.weave, B(1.7, 0.95, 0.05), 0, 0.9, -0.68);
    b.put(M.weave, B(1.7, 1.1, 0.05), 0, 0.95, 2.66);
    b.put(M.dark, B(0.5, 0.75, 0.06), 0, 0.75, -0.7);
    folk(b, 0.25, 0.4, -1.75, 0.5, M.teal, false, 0.9);
    basket(b, -0.45, 0.42, -1.2, M.nutGreen);
    basket(b, 0.2, 0.62, -2.75, M.nut, 0.16);
    for (const x of [-0.5, 0.5]) lantern(b, x, 1.6, -2.42);
    return b.into();
  }
  add(houseboat(), -2.95, -14, -1).rotation.y = 0.05;

  // ---- Huts, steps, a tea stall and a footbridge ----
  function hut(n, { stall = false } = {}) {
    const b = build(), front = M[`front${n}`];
    b.put(M.stone, B(2.9, 0.4, 3.9), 0, 0.1, 0);
    b.put(M.stone, B(0.4, 0.2, 1), 1.6, 0, 0);
    b.put(M.lime, B(1.9, 1.5, 3.3), -0.4, 1.05, 0);
    b.put(front, new THREE.PlaneGeometry(3.3, 1.5).rotateY(PI / 2), 0.56, 1.05, 0);
    for (const s of [-1, 1]) b.put(front, new THREE.PlaneGeometry(1.9, 1.5).rotateY(s > 0 ? 0 : PI), -0.4, 1.05, s * 1.66);
    // The roof: two slopes that hang over the porch, a ridge and wooden gables.
    const slope = (s) => sheet(6, 8, (u, v) => { const d = s > 0 ? u : 1 - u; return [-0.2 + s * d * 1.75, 2.62 - d * 1.12 + 0.1 * d * d, (0.5 - v) * -4.3]; }, 2, 2.4);
    for (const s of [-1, 1]) {
      const top = slope(s), uv = top.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), s > 0 ? -uv.getX(i) : uv.getX(i));
      b.put(M.tiles, top);
      b.put(M.wood, flip(slope(s)), 0, -0.05, 0);
      b.put(M.wood, B(0.05, 0.12, 4.3), -0.2 + s * 1.74, 1.55, 0);
      b.put(M.wood, triangles([[[-1.4, 1.8, s * 1.7], [1, 1.8, s * 1.7], [-0.2, 2.56, s * 1.7]].sort((p, q) => s * (p[0] - q[0]) || 0)]));
      b.put(M.wood, triangles(bothSides([[[-1.4, 1.8, s * 1.7], [1, 1.8, s * 1.7], [-0.2, 2.56, s * 1.7]]])));
    }
    b.put(M.red, tube([[-0.2, 2.65, -2.2], [-0.2, 2.63, 0], [-0.2, 2.65, 2.2]], 0.08, 0.08, 4, 6));
    for (const s of [-1, 1]) b.put(M.wood, tube([[-0.2, 2.6, s * 2.1], [-0.2, 2.78, s * 2.25], [-0.2, 3, s * 2.2]], 0.06, 0.015, 5, 5));
    for (const z of [-1.75, -0.6, 0.6, 1.75]) {
      b.put(M.wood, C(0.055, 0.065, 1.3, 8), 1.32, 0.95, z);
      b.put(M.stone, B(0.18, 0.12, 0.18), 1.32, 0.35, z);
    }
    lantern(b, 1.25, 1.35, 0);
    // Pots and plants on the porch.
    const pot = (x, z, m, r) => b.put(m, lathe([[0, 0], [r * 0.7, 0], [r, r * 0.8], [r * 0.55, r * 1.5], [r * 0.75, r * 1.75]], 10), x, 0.3, z);
    pot(0.95, -1.5, M.red, 0.15); pot(1.05, -1.15, M.brass, 0.12); pot(0.95, 1.45, M.red, 0.17);
    b.put(M.leafB, blades(12, 0.45, 0.03, 0.08), 0.95, 0.55, 1.45);
    if (stall) {
      const cloth = sheet(6, 2, (u, v) => [1.4 + v * 0.8, 1.6 - v * 0.4 - 0.05 * sin(u * PI), 1.6 - u * 3.2], 2, 1);
      b.put(M.awning, flip(cloth));
      b.put(M.awning, sheet(6, 2, (u, v) => [1.4 + v * 0.8, 1.58 - v * 0.4 - 0.05 * sin(u * PI), 1.6 - u * 3.2], 2, 1));
      b.put(M.wood, B(0.5, 0.7, 2.2), 1.75, 0.6, 0);
      for (let i = 0; i < 6; i++) b.put([M.teal, M.brass, M.yellow][i % 3], C(0.06, 0.07, 0.2, 8), 1.75, 1.05, -0.9 + i * 0.22);
      for (let i = 0; i < 9; i++) b.put(M.yellow, S(0.06, 6, 4), 1.95 + (i % 2) * 0.05, 1.12 - Math.floor(i / 3) * 0.09, 0.6 + (i % 3) * 0.08);
      folk(b, 1.1, 0.35, 0.3, -PI / 2, M.white, false);
    } else {
      // A clothes line.
      for (const z of [2.3, 4.1]) b.put(M.pole, C(0.03, 0.04, 1.5, 5), 1.1, 0.7, z);
      b.put(M.white, tube([[1.1, 1.4, 2.3], [1.1, 1.3, 3.2], [1.1, 1.4, 4.1]], 0.01, 0.01, 6, 3));
      [M.teal, M.pink, M.yellow].forEach((m, i) => b.put(m, B(0.02, 0.5 + (i % 2) * 0.15, 0.4), 1.1, 1.05, 2.7 + i * 0.5, 0, 0, 0.05));
    }
    return b.into();
  }
  const place = (object, side, z, back) => { object.rotation.y = side < 0 ? 0 : PI; return add(object, shore(side, z) + side * back, z, side); };
  for (const [side, z, n, back, options] of [[-1, -31, 1, 2.6], [-1, -4, 2, 2.7], [-1, 11, 3, 2.7], [1, -23, 3, 2.6], [1, -11, 1, 2.5, { stall: true }], [1, 9, 2, 2.6]]) place(hut(n, options), side, z, back).position.y = 0.32;

  function ghat() {
    const b = build();
    for (let i = 0; i < 6; i++) b.put(M.stone, B(0.34, 0.5, 2.6 + (5 - i) * 0.12), 0.9 - i * 0.32, -0.32 + i * 0.13, 0);
    for (const z of [-1.65, 1.65]) {
      b.put(M.stone, B(1.5, 0.75, 0.3), 0.2, 0.1, z);
      b.put(M.stone, B(0.4, 1, 0.4), 0.85, 0.1, z);
      b.put(M.stone, C(0.02, 0.28, 0.25, 4), 0.85, 0.72, z, 0, PI / 4);
    }
    // A stone lamp, water pots and a woman with washing.
    b.put(M.stone, lathe([[0.2, 0], [0.2, 0.08], [0.07, 0.14], [0.06, 0.6], [0.18, 0.68], [0.18, 0.74], [0, 0.72]], 10), -0.7, 0.4, -1);
    b.put(M.lamp, S(0.05, 6, 5), -0.7, 1.18, -1, 0, 0, 0, [0.8, 1.5, 0.8]);
    for (const [x, y, z] of [[-0.1, 0.33, -0.7], [-0.1, 0.33, -0.42]]) b.put(M.brass, lathe([[0, 0], [0.09, 0.01], [0.14, 0.11], [0.06, 0.2], [0.1, 0.25]], 10), x, y, z);
    folk(b, 0.18, 0.2, 0.5, -PI / 2, M.pink, false, 0.95);
    b.put(M.teal, S(0.14, 7, 5), 0.5, 0.12, 0.95, 0, 0, 0, [1.2, 0.6, 1]);
    return b.into();
  }
  place(ghat(), -1, -23, -0.2);
  place(ghat(), 1, -3.4, -0.2);

  const bridge = build();
  const deck = (x) => 3.5 + 1.25 * cos((x / 5.6) * (PI / 2));
  for (let i = 0; i < 26; i++) { const x = -5.6 + (i + 0.5) * 0.43; bridge.put(M.wood, B(0.4, 0.07, 1.1), x, deck(x), 0, 0, 0, -Math.atan(sin((x / 5.6) * (PI / 2)) * 0.35)); }
  for (const z of [-0.55, 0.55]) {
    const line = (up) => Array.from({ length: 9 }, (_, i) => { const x = -5.6 + i * 1.4; return [x, deck(x) + up, z]; });
    bridge.put(M.tar, tube(line(-0.12), 0.07, 0.07, 20, 5));
    bridge.put(M.pole, tube(line(0.62), 0.035, 0.035, 20, 5));
    bridge.put(M.pole, tube(line(0.34), 0.025, 0.025, 20, 4));
    for (let i = 0; i <= 10; i++) { const x = -5.6 + i * 1.12; bridge.put(M.pole, C(0.03, 0.035, 0.7, 5), x, deck(x) + 0.3, z); }
    for (const x of [-3.7, 3.7, -5.4, 5.4]) bridge.put(M.pole, C(0.08, 0.11, deck(x) + 0.6, 7), x, deck(x) / 2 - 0.3, z);
  }
  for (const s of [-1, 1]) {
    bridge.put(M.pole, C(0.04, 0.04, 2.6, 5), s * 3.7, 1.8, 0, 0.42);
    for (let i = 0; i < 9; i++) bridge.put(M.wood, B(0.42, 0.06, 1), s * (5.75 + i * 0.32), 3.3 - i * 0.36, 0);
    for (const z of [-0.5, 0.5]) bridge.put(M.tar, tube([[s * 5.6, 3.4, z], [s * 7, 1.86, z], [s * 8.5, 0.2, z]], 0.06, 0.06, 4, 5));
  }
  folk(bridge, 1.1, deck(1.1) + 0.03, 0.1, 0.3, M.yellow, true, 0.95);
  folk(bridge, -1.3, deck(1.3) + 0.03, 0, -0.5, M.teal, false, 0.85);
  for (let i = 0; i < 12; i++) { const x = -3.6 + i * 0.65; bridge.put([M.red, M.yellow, M.white, M.teal][i % 4], triangles(bothSides([[[x, 0, 0.6], [x + 0.36, 0, 0.6], [x + 0.18, -0.36, 0.6]]])), 0, deck(x) - 0.12, 0); }
  const bridgeItem = add(bridge.into(), 0, -18.5);

  // ---- Chinese fishing nets ----
  const nets = [];
  function fishingNet(side, z) {
    const base = build(), arm = build();
    for (const x of [-0.5, 0.5]) for (const k of [-0.7, 0.7]) base.put(M.pole, C(0.05, 0.06, 1.5, 6), x, 0.1, k);
    for (let i = 0; i < 9; i++) base.put(M.wood, B(1.5, 0.05, 0.17), 0, 0.8, -0.76 + i * 0.19);
    for (const k of [-0.6, 0.6]) base.put(M.pole, tube([[-0.5, 0.8, k], [-0.1, 1.9, k * 0.5], [0, 2.6, 0]], 0.05, 0.04, 6, 6));
    folk(base, -0.3, 0.83, 0.35, -PI / 2, M.red, true, 0.9);
    basket(base, 0.35, 0.83, -0.5, M.white, 0.17);
    // The arm turns at the top of the stand. +x is over the water. Four bent bamboo poles hang a square net.
    const N = 14, R = 1.35, apex = [2.5, 1.05, 0];
    const net = (u, v) => [apex[0] + (u - 0.5) * 2 * R, -1.3 - 0.5 * sin(u * PI) * sin(v * PI), (v - 0.5) * 2 * R];
    for (const k of [-0.13, 0.13]) arm.put(M.pole, tube([[-1.9, -0.7, k], [0, 0, k], [1.4, 0.75, k * 0.6], apex], 0.075, 0.045, 14, 6));
    arm.put(M.pole, tube([[0, 0, 0], [0.5, 1.5, 0], apex], 0.04, 0.025, 8, 5));
    arm.put(M.tar, tube([[0.5, 1.5, 0], [-1.9, -0.7, 0]], 0.012, 0.012, 3, 3));
    for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const end = net(u, v);
      arm.put(M.pole, tube([apex, [apex[0] + (end[0] - apex[0]) * 0.6, apex[1] - 0.35, end[2] * 0.6], [end[0], end[1] + 0.55, end[2]], end], 0.045, 0.018, 12, 5));
    }
    for (let i = 0; i <= N; i++) for (const cross of [0, 1]) {
      const list = Array.from({ length: 9 }, (_, k) => (cross ? net(i / N, k / 8) : net(k / 8, i / N)));
      const rim = i === 0 || i === N;
      arm.put(rim ? M.tar : M.white, tube(list, rim ? 0.022 : 0.006, rim ? 0.022 : 0.006, 8, 3));
    }
    for (let i = 0; i < 5; i++) {
      const x = -1.9 + i * 0.22, z = (i % 2 ? 1 : -1) * 0.18, long = 0.55 + i * 0.16, y = -0.7 + i * 0.09;
      arm.put(M.tar, C(0.01, 0.01, long, 3), x, y - long / 2, z);
      arm.put(M.stone, S(0.15, 7, 5), x, y - long - 0.1, z, 0, 0, 0, [1, 0.8, 1]);
    }
    const g = base.into(), pivot = arm.into();
    pivot.position.y = 2.1;
    pivot.scale.setScalar(0.7); // the poles stay clear of the camera
    g.add(pivot);
    nets.push([pivot, z]);
    place(g, side, z, 0.05);
  }
  fishingNet(1, -31);
  fishingNet(1, 3.4);
  fishingNet(-1, 3.6);

  // Mooring posts and a tied canoe.
  const tied = build();
  canoe(tied, 1.7, 0.4, 0.3, 0.3);
  basket(tied, 0, 0.14, 0.4, M.nut);
  tied.put(M.pole, C(0.05, 0.06, 1.7, 6), 0.55, 0.4, -1.5);
  add(tied.into(), 3.2, -15.5, 1).rotation.y = -0.12;

  // ---- Birds ----
  // Waders at the shore: they stand still, strike at fish and take slow steps.
  const birdlife = [];
  const settle = (kind, parent, x, y, z, turn, size, extra = {}) => {
    const a = animal(paint, kind);
    a.mesh.position.set(x, y, z); a.mesh.rotation.y = turn; a.mesh.scale.setScalar(size);
    parent.add(a.mesh);
    birdlife.push(Object.assign(a, { home: parent, x, z, phase: rnd(0, 20) }, extra));
    return a;
  };
  spots(7, -0.22, 0.7, () => ({ s: rnd(0.95, 1.2) })).forEach(({ x, y, z, ry, s, side }, i) => {
    const kind = ['egret', 'heron', 'egret', 'cormorant', 'egret'][i % 5], g = new THREE.Group();
    settle(kind, g, 0, y, 0, ry, kind === 'cormorant' ? s * 1.15 : s, i % 3 || kind === 'cormorant' ? {} : { way: loop(0.22, 0.9), pace: 0.12 });
    add(g, x, z, side);
  });
  { // a kingfisher on the bow of the tied canoe
    const g = new THREE.Group();
    settle('kingfisher', g, 0, 0.62, 0, -0.9, 1.5);
    add(g, 3.2 + 0.18, -17.05, 1);
  }
  const cruise = air(paint, others, 'egret', 5), kites = air(paint, others, 'kite', 2);
  const called = new THREE.Group();
  world.add(called);
  const answer = air(paint, called, 'egret', 9);

  // ---- Other boats and ducks ----
  const traffic = []; // [group, z, speed, x]
  const sail = (group, x, z, speed) => { others.add(group); group.position.x = x; traffic.push([group, z, speed, x]); };
  const ferry = (cloth, cargo) => {
    const b = build();
    canoe(b, 2, 0.46, 0.32, 0.36);
    folk(b, 0, 0.14, 1, 0, cloth);
    basket(b, 0, 0.14, -0.3, cargo, 0.26);
    basket(b, 0, 0.14, -0.95, cargo, 0.2);
    b.put(M.pole, C(0.022, 0.028, 2.6, 6), 0.42, 0.9, 0.7, 0.28);
    return b.into();
  };
  const facing = (g) => { g.rotation.y = PI; return g; };
  sail(ferry(M.teal, M.nut), -1.9, -7.5, 0.7);
  sail(facing(ferry(M.red, M.nutGreen)), 2.05, -13, -0.7);
  sail(ferry(M.yellow, M.red), -1.9, 9, 0.7);
  sail(facing(houseboat()), 2.3, -34, -0.7);
  // Brown Kuttanad ducks. The first one leads, and each one drifts a little on its own.
  const family = (n) => { const g = new THREE.Group(); for (let i = 0; i < n; i++) settle(i % 4 === 0 ? 'drake' : i === 3 ? 'goose' : 'duck', g, ((i % 3) - 1) * 0.46, 0.0, i * 0.5, PI, i ? 1.05 : 1.2, { drift: 0.09 }); return g; };
  add(family(4), 1.75, -7.2);
  sail(family(3), 1.5, 5, 0.25);

  // ---- Spud's canoe ----
  const boat = build();
  canoe(boat, 2.3, 0.52, 0.36, 0.42, true);
  // A brass band and a painted eye on each side of the bow.
  for (const s of [-1, 1]) {
    boat.put(M.white, S(0.075, 9, 6), s * 0.31, 0.43, -1.78, 0, s * 0.42, 0, [0.35, 0.9, 1.4]);
    boat.put(M.dark, S(0.036, 7, 5), s * 0.335, 0.43, -1.79, 0, s * 0.42, 0, [0.5, 1, 1]);
    boat.put(M.red, tube([[s * 0.5, 0.31, -0.95], [s * 0.545, 0.27, 0], [s * 0.5, 0.31, 0.95]], 0.02, 0.02, 8, 4));
  }
  boat.put(M.weave, B(0.62, 0.03, 0.55), 0, 0.35, 0.02);
  basket(boat, 0.02, 0.16, -0.62, M.nut, 0.25);
  basket(boat, 0, 0.18, -1.12, M.nutGreen, 0.2);
  for (let i = 0; i < 10; i++) boat.put(M.yellow, tube([[0, 0, 0], [0.05, 0.05, 0], [0.06, 0.13, 0]], 0.028, 0.012, 4, 5), 0.02, 0.24 + (i % 2) * 0.08, 0.95, 0, i * 0.63, 0, 1.3);
  boat.put(M.white, new THREE.TorusGeometry(0.13, 0.03, 6, 16).rotateX(PI / 2), 0, 0.3, 1.35);
  boat.put(M.white, new THREE.TorusGeometry(0.11, 0.03, 6, 16).rotateX(PI / 2), 0.01, 0.35, 1.35);
  boat.put(M.pole, tube([[0, 0.3, -1.6], [0, 1, -1.62], [0, 1.22, -1.72], [0, 1.2, -1.86]], 0.025, 0.018, 9, 5));
  lantern(boat, 0, 1.06, -1.87);
  boat.into(rider);
  const paddle = new THREE.Group();
  const oar = build();
  oar.put(M.pole, C(0.026, 0.03, 1.35, 8), 0, -0.35, 0);
  oar.put(M.pole, C(0.03, 0.03, 0.2, 8), 0, 0.33, 0, 0, 0, PI / 2);
  oar.put(M.wood, S(0.17, 10, 8), 0, -1.12, 0, 0, 0, 0, [0.75, 1.7, 0.16]);
  oar.put(M.red, S(0.172, 10, 8), 0, -1.29, 0, 0, 0, 0, [0.6, 0.72, 0.17]);
  oar.into(paddle);
  rider.add(paddle);

  // The wake, the rings of each stroke, and the drops of a splash.
  const wake = kit.mesh(world, new THREE.BufferGeometry(), M.foam);
  const lines = [];
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) {
    const at = (j, w) => { const t = j / 9; return [s * (0.16 + k * 0.1 + t * (1.5 - k * 0.3)) + s * w * 0.055 * (1 - t), 0.03, -1.9 + k * 0.9 + t * 4.4]; };
    const [a, b, c, d] = [at(i, 0), at(i + 1, 0), at(i, 1), at(i + 1, 1)];
    lines.push([a, b, c], [b, d, c]);
  }
  wake.geometry = triangles(lines, true);
  wake.castShadow = false;
  const ringShape = new THREE.RingGeometry(0.82, 1, 28).rotateX(-PI / 2);
  const rings = Array.from({ length: 6 }, () => Object.assign(kit.mesh(world, ringShape, M.foam), { castShadow: false, visible: false }));
  const drops = Array.from({ length: 24 }, () => ({ mesh: kit.mesh(world, S(0.05, 5, 4), M.drop), from: V(), go: V() }));
  for (const d of drops) d.mesh.visible = false;
  let ringAt = 0, splashAt = -9, callAt = -99, burst = 0, extra = 0, stroke = 0, lastDip = 0;
  const born = rings.map(() => [-9, 0, 0, 0]);
  const ring = (x, z) => { born[ringAt++ % rings.length] = [now, x, z, gone]; };
  function splash() {
    splashAt = now;
    for (const d of drops) {
      const a = rnd(0, 6.3), r = rnd(0.4, 1.5);
      d.from.set(0.95 + cos(a) * 0.12, 0.05, -0.5 + sin(a) * 0.12);
      d.go.set(cos(a) * r + 0.3, rnd(2.2, 4.4), sin(a) * r);
      d.mesh.scale.setScalar(rnd(0.6, 1.5));
    }
    ring(0.95, -0.5);
    ring(1.05, -0.4);
  }

  // ---- Bath time: giant things for the miniature style ----
  const giant = (make, x, z, turned = 0) => { const b = build(); make(b); add(b.into(), x, z, sign(x), props).rotation.y = turned; };
  giant((b) => { // a rubber duck
    b.put(M.yellow, S(1, 24, 16), 0, 0.7, 0, 0, 0, 0, [1, 0.85, 1.25]);
    b.put(M.yellow, C(0.05, 0.5, 0.9, 14), 0, 1.15, 1.2, 0.9);
    b.put(M.yellow, S(0.66, 22, 14), 0, 1.95, -0.6);
    b.put(M.nut, S(0.3, 14, 10), 0, 1.85, -1.25, 0, 0, 0, [1.1, 0.4, 1]);
    for (const s of [-1, 1]) { b.put(M.dark, S(0.1, 10, 8), s * 0.34, 2.1, -1.13); b.put(M.yellow, S(0.55, 14, 10), s * 0.85, 0.85, 0.2, 0, 0, 0, [0.4, 0.7, 1.3]); }
  }, -3.6, -9, -0.6);
  giant((b) => { // soap on a dish
    b.put(M.teal, lathe([[0, 0], [1.1, 0], [1.4, 0.4], [1.3, 0.42], [1, 0.15], [0, 0.15]], 30), 0, 0.3, 0);
    b.put(M.pink, S(1, 22, 14), 0, 0.75, 0, 0, 0, 0, [1, 0.36, 0.7]);
    for (let i = 0; i < 9; i++) b.put(M.white, S(rnd(0.12, 0.3), 10, 8), rnd(-0.8, 0.8), rnd(0.9, 1.15), rnd(-0.4, 0.4));
  }, 4.6, -16);
  giant((b) => { // a cup with toothbrushes
    b.put(M.white, lathe([[0, 0], [0.8, 0], [0.95, 2], [0.88, 2], [0.75, 0.1], [0, 0.1]], 28), 0, 0.3, 0);
    [[M.red, 0.25], [M.teal, -0.3]].forEach(([m, lean]) => { b.put(m, C(0.09, 0.12, 3.8, 10), lean, 2.4, 0, 0, 0, -lean); b.put(M.white, B(0.3, 0.7, 0.35), lean * 3.4 + 0.1, 4, 0, 0, 0, -lean); });
  }, -5.4, -22);
  giant((b) => { // a paper boat
    const p = [[0, 0, -1.7], [0, 0, 1.7], [0.75, 0.9, 0], [-0.75, 0.9, 0], [0, 1.1, -1.9], [0, 1.1, 1.9], [0, 1.9, 0]];
    b.put(M.white, triangles(bothSides([[p[0], p[1], p[2]], [p[0], p[1], p[3]], [p[0], p[2], p[4]], [p[1], p[2], p[5]], [p[0], p[3], p[4]], [p[1], p[3], p[5]], [[0, 0.5, -1], [0, 0.5, 1], p[6]]])));
  }, 3, 4, 0.4);

  // ---- Motion ----
  const spin = new THREE.Quaternion(), tilt = new THREE.Quaternion(), UP = V(0, 1, 0), IN = V(0, 0, 1), spot = V(), size = V();
  const small = new Set([M.brass, M.dark, M.yellow, M.teal, M.pink, M.leafB]);
  // Small parts are too small to see far away.
  const simplify = (object) => {
    const far = object.position.z < -13;
    if (object.userData.far === far) return;
    object.userData.far = far;
    for (const part of object.children) if (small.has(part.material)) part.visible = !far;
  };
  function update({ time, dt, moved, camera }) {
    now = time;
    burst = max(0, burst - dt * 0.6);
    extra += dt * burst * 4;
    stroke += dt * (2.5 + burst * 5);
    gone = moved * PACE + extra;
    ripple(time);
    // `camera` hides what stands between it and the canoe.
    const blocked = (side, z) => side && abs(camera.x) > 3.4 && sign(camera.x) === side && abs(z - camera.z * 0.5) < 13;
    for (const [object, z, side] of items) {
      object.position.z = wrap(z);
      object.visible = !blocked(side, object.position.z);
      simplify(object);
    }
    if (camera.y > 3.8 && abs(bridgeItem.position.z) < 11) bridgeItem.visible = false;
    const rear = camera.z > 4 && abs(camera.x) < 3 ? camera.z + 4 : 13;
    for (const { meshes, list, float, sway } of flocks) {
      let n = 0;
      list.forEach((o) => {
        const z = wrap(o.z), s = o.s;
        if (z > rear || (blocked(o.side, z) && !float)) return; // behind the camera, or in front of the canoe
        spin.setFromAxisAngle(UP, o.ry);
        if (sway) spin.multiply(tilt.setFromAxisAngle(IN, sin(time * 1.3 + o.z) * sway));
        spot.set(o.x, o.y + (float ? 0.02 * sin(0.7 * o.z + 1.3 * time) : 0), z);
        matrix.compose(spot, spin, size.set(s, s, s));
        for (const mesh of meshes) mesh.setMatrixAt(n, matrix);
        n++;
      });
      for (const mesh of meshes) { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; }
    }
    for (const [group, z, speed, x] of traffic) {
      group.position.set(x + sin(time * 0.4 + z) * 0.08, 0.015 * sin(time * 1.4 + z), wrap(z - speed * time));
      group.visible = !blocked(sign(x), group.position.z);
      simplify(group);
      group.rotation.z = 0.02 * sin(time * 1.2 + z);
    }
    for (const [pivot, z] of nets) pivot.rotation.z = -0.1 + 0.16 * sin(time * 0.45 + z);

    // One stroke: the blade goes back in the water and comes forward in the air.
    const dip = sin(stroke), back = -cos(stroke);
    paddle.position.set(0.55, 1.12 + max(0, -dip) * 0.28, -0.3 + back * 0.12);
    paddle.rotation.set(-back * 0.55, 0, 0.3 + max(0, -dip) * 0.35);
    if (dip > 0 && lastDip <= 0) { ring(0.95, -0.9); sfx('stroke'); }
    lastDip = dip;
    rider.position.y = 0.012 * sin(time * 1.5);
    rider.rotation.z = 0.02 * sin(time * 1.5) + 0.018 * dip;
    rider.rotation.x = 0.01 * sin(time * 1.1);

    rings.forEach((mesh, i) => {
      const [start, x, z, from] = born[i], age = (time - start) / 1.8;
      mesh.visible = age >= 0 && age < 1;
      mesh.position.set(x, 0.028, z + gone - from);
      mesh.scale.set(0.1 + age * 0.75, 1, 0.1 + age * 0.75);
    });
    const t = time - splashAt;
    for (const { mesh, from, go } of drops) {
      const y = from.y + go.y * t - 4.9 * t * t;
      mesh.visible = t >= 0 && t < 2 && y > -0.02;
      if (mesh.visible) mesh.position.set(from.x + go.x * t, y, from.z + go.z * t);
    }

    for (const a of birdlife) {
      const t = time + a.phase, z = a.home.position.z, { dist, walk } = a.way ? stroll(t, a.pace, 17) : { dist: 0, walk: 0 };
      if (!a.show(a.home.visible && z > -36 && z < 12, a.home)) continue;
      a.far(z < -2.5 - 2.5 * a.tall);
      if (a.way) { const p = a.way(dist); a.mesh.position.x = a.x + p.x; a.mesh.position.z = a.z + p.z; a.mesh.rotation.y = p.turn; }
      if (a.drift) { a.mesh.position.x = a.x + sin(t * 0.5) * a.drift; a.mesh.position.z = a.z + sin(t * 0.37 + 1) * a.drift * 1.6; a.mesh.rotation.y = PI - cos(t * 0.5) * 0.28; }
      animate(a, { t, walk, dist });
    }
    for (let i = 0; i < 5; i++) {
      const row = Math.ceil(i / 2), s = i % 2 ? 1 : -1, way = ((time * 1.5 + 10) % 60) - 30;
      cruise.fly(i, way * 0.35 + s * row * 0.95, 6.4 + 0.2 * sin(time + i), -16 - way * 0.3 + row * 0.8, PI - 0.86, { time, size: 1.15 });
    }
    cruise.done();
    for (let i = 0; i < 2; i++) { const a = time * 0.28 + i * 2.5; kites.fly(i, (i ? 6 : -6) + sin(a) * 4, 7.6 + i * 1.2, -15 + cos(a) * 4, Math.atan2(cos(a), -sin(a)), { time, bank: 0.35, size: 1.35, amp: 0.05 + 0.3 * max(0, sin(time * 0.5 + i * 2) - 0.7) }); }
    kites.done();
    // The called birds come from the trees, circle the canoe and fly away.
    const c = time - callAt;
    called.visible = c >= 0 && c < 8;
    if (called.visible) {
      for (let i = 0; i < 9; i++) {
        const near = sin((c / 8) * PI) ** 0.6, a = c * 1.1 + i * 0.7, r = 2.6 + (1 - near) * 16 + (i % 3) * 0.5;
        answer.fly(i, cos(a) * r, 2.7 + (i % 4) * 0.45 + (1 - near) * 5, -3.4 + sin(a) * r, Math.atan2(-sin(a), cos(a)), { time, bank: -0.3, pitch: -0.1, size: 0.95 });
      }
      answer.done();
    }
  }

  return {
    world, rider, others, props, update,
    seat: [0, 0.9, 0.05],
    wheels: [[-0.4, -1.5], [0.4, -1.5], [0.95, -0.4]],
    lamps: [[0, 1.05, -1.95]],
    labels: [['Coconut Canal', -4.6, 3.4, -9], ['Lotus Bend', 2.2, 0.4, -5], ['Net Point', 4.2, 3.4, -13], ['Paddy Fields', -5, 2.4, 1]],
    ground: { y: 0.01, width: 8.2, length: 60 },
    base: 0x63aca3, // the ground under all of it, so no view shows its edge
    sky: { day: 0xcfe2da, night: 0x2a2f55, dayArt: 'sky-day', nightArt: 'sky-night' },
    actions: [
      { label: 'Paddle', sound: 'splash', run() { burst = 1; } },
      { label: 'Call birds', sound: 'call', run() { callAt = now; } },
      { label: 'Splash', sound: 'splash', run: splash },
    ],
    views: {
      chase: { position: [0.5, 3.1, 5.4], target: [0, 1, -2.2], fov: 54 },
      side: { position: [6.3, 1.7, -0.3], target: [0, 1.15, -0.3], fov: 56 },
      low: { position: [1.5, 0.42, -4.2], target: [0, 1.1, 0], fov: 58 },
    },
  };
}
