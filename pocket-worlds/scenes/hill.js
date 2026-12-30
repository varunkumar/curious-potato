// A misty mountain road. Spud stays at the origin, and the road turns and slides below the scooter.
// A place on the road is (u, y, s): u is to the right of the lane, y is up, s is the distance along the road.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const LOOP = 108, CHUNK = 12, AHEAD = 56; // the road repeats after LOOP
const K = (Math.PI * 2) / LOOP;
const bendAt = (s) => 4 * Math.sin(K * s) + 0.6 * Math.sin(2 * K * s + 1);
const slopeAt = (s) => 4 * K * Math.cos(K * s) + 1.2 * K * Math.cos(2 * K * s + 1);
const curveAt = (s) => -4 * K * K * Math.sin(K * s) - 2.4 * K * K * Math.sin(2 * K * s + 1);

const LEFT = -1.9, RIGHT = 4.1; // the road edges
const STALL = 21, FALLS = 45, SHRINE = 72, TOWN = 96;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const near = (s, at, size) => { const d = Math.abs(((s - at + LOOP * 1.5) % LOOP) - LOOP / 2); return smooth(1 - (d - size) / 2.2); };
const wave = (s, n, p = 0) => Math.sin(K * s * n + p);
// The foot and the height of the rock cutting. It steps back for the stall and the shrine.
const foot = (s) => -2.9 - 4.1 * Math.max(near(s, STALL, 3.2), near(s, SHRINE, 2.8)) - 0.6 * near(s, FALLS, 2) + 0.18 * wave(s, 17);
const cutting = (s) => 1.45 + 0.5 * wave(s, 3, 1) + 0.3 * wave(s, 11) + 4 * near(s, FALLS, 1.6);
const leftHeight = (t, s) => cutting(s) * (0.55 * smooth(t / 0.3) + 0.45 * smooth((t - 0.25) / 0.65)) + Math.max(0, t - 0.9) * 0.46 + Math.max(0, t - 9) * 0.22 + clamp(t - 1) * 0.35 * wave(s, 5, t * 0.4);
const rightHeight = (u, s) => {
  const d = Math.max(0, u - 6.9);
  return 0.09 - 0.36 * d - 0.55 * Math.max(0, d - 13) + clamp(d / 3) * 0.5 * wave(s, 4, d * 0.3);
};

export default function create({ THREE, paint, kit }) {
  const mat = (name, color, extra) => paint.material(name, { color, ...extra });
  const world = new THREE.Group(), rider = new THREE.Group(), others = new THREE.Group(), props = new THREE.Group();
  let seed = 11;
  const rand = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + ((b - a) * seed) / 2147483647; };
  const pick = (list) => list[Math.floor(rand(0, list.length))];
  const matrix = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));

  // ---- Shapes ----
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const rbox = (w, h, d, r = 0.06) => new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
  const cube = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const ball = (r, a = 12, b = 8) => new THREE.SphereGeometry(r, a, b);
  const rod = (r1, r2, h, n = 8) => new THREE.CylinderGeometry(r1, r2, h, n);
  const ring = (r, t, a = 6, b = 16, arc) => new THREE.TorusGeometry(r, t, a, b, arc);
  const tube = (points, r, n = 8, sides = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => V(...p))), n, r, sides);
  const lathe = (points, n = 14) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), n);
  const face = (w, h) => new THREE.PlaneGeometry(w, h);
  const lump = (r, detail = 1, rough = 0.18, turns = 2) => {
    const g = new THREE.IcosahedronGeometry(r, detail);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r;
      const k = 1 + rough * Math.sin(x * 5.1 + y * 3.3) * Math.cos(z * 4.7 - y * 2.1);
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
      uv.setXY(i, uv.getX(i) * turns, uv.getY(i) * turns);
    }
    return g;
  };

  // Many parts become one mesh for each material.
  const batch = () => {
    const parts = new Map();
    const self = {
      at: new THREE.Matrix4(),
      add(material, geometry, ...place) {
        const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
        g.applyMatrix4(matrix(...place)).applyMatrix4(self.at);
        if (!parts.has(material)) parts.set(material, []);
        parts.get(material).push(g);
        return self;
      },
      build(parent) {
        for (const [material, list] of parts) kit.mesh(parent, mergeGeometries(list), material);
        return parent;
      },
    };
    return self;
  };
  const model = (make, parent = new THREE.Group()) => { const b = batch(); make(b); return b.build(parent); };

  // ---- Materials ----
  const rock = mat('rock', 0x8a7461, { map: 'rock', shine: 0.1 }), grass = mat('grass', 0x5f8238, { map: 'grass', shine: 0.05 });
  const earth = mat('earth', 0x8a5f42, { map: 'earth', shine: 0.05 }), stone = mat('stone', 0xd3cdbd, { map: 'stone', shine: 0.1 });
  const bark = mat('bark', 0x5d4a3c, { shine: 0.05 }), pale = mat('pale', 0x9c9484, { shine: 0.05 });
  const tea = [mat('tea', 0x3f7a2c, { map: 'tea', shine: 0.15 }), mat('teaYoung', 0x78b03a, { map: 'tea-young', shine: 0.15 })];
  const shola = [mat('shola', 0x295530, { map: 'shola', shine: 0.08 }), mat('sholaRed', 0x8d7a34, { map: 'shola-red', shine: 0.08 })];
  const oak = mat('oak', 0x61845b, { map: 'oak', shine: 0.08 }), fern = mat('fern', 0x6fae3c, { shine: 0.1 });
  const white = mat('white', 0xf1ede2), black = mat('black', 0x1d1d22), steel = mat('steel', 0xc3c8cf, { shine: 0.75 });
  const wood = mat('wood', 0x7a5033, { shine: 0.1 }), woodLight = mat('woodLight', 0xb07d4c, { shine: 0.15 });
  const tyre = mat('tyre', 0x1b1b20, { shine: 0.1 }), glass = mat('glass', 0x36505e, { shine: 0.85, glow: 0.4 });
  const lamp = mat('lamp', 0xfff2b8, { glow: 2.4, shine: 0.6 }), tail = mat('tail', 0xe8372c, { glow: 1.6, shine: 0.6 });
  const amber = mat('amber', 0xf49a22, { glow: 0.8, shine: 0.6 }), gold = mat('gold', 0xe9b43a, { shine: 0.7 });
  const red = mat('red', 0xc4332b), yellow = mat('yellow', 0xf2bd2c), blue = mat('blue', 0x2c6fa3), green = mat('green', 0x2f8455);
  const pink = mat('pink', 0xe4648c), tin = mat('tin', 0x9a4b34, { map: 'tin', shine: 0.3 }), planks = mat('planks', 0x5e90a0, { map: 'planks' });
  const board = (name, color) => mat(name, color, { map: name, glow: 0.35 });
  const potato = mat('potato', 0xc9985c, { shine: 0.15 });

  // ---- The land ----
  const spin = new THREE.Group(), land = new THREE.Group();
  spin.add(land);
  world.add(spin);
  const chunks = [];
  for (let i = 0; i < LOOP / CHUNK; i++) {
    const all = new THREE.Group(), left = new THREE.Group();
    all.add(left);
    land.add(all);
    chunks.push({ all, left, l: batch(), r: batch(), middle: -(i + 0.5) * CHUNK, start: i * CHUNK });
  }
  const chunkOf = (s) => chunks[Math.floor((((s % LOOP) + LOOP) % LOOP) / CHUNK)];
  const inLoop = (s) => ((s % LOOP) + LOOP) % LOOP;
  // Gives the batch of that side, ready for parts around the point (u, y, s).
  const spot = (u, y, s, turn = 0) => {
    const at = inLoop(s), c = chunkOf(at), b = u < 0 ? c.l : c.r;
    b.at.copy(matrix(bendAt(at) + u, y, -at, 0, turn - Math.atan(slopeAt(at)), 0));
    return b;
  };

  // A strip of land. `point(column, s)` gives [u, y].
  const strip = (parent, material, start, columns, step, point, tile, facets) => {
    const rows = Math.round(CHUNK / step), pos = [], uv = [], index = [];
    for (let i = 0; i <= rows; i++) {
      const s = start + i * step;
      let run = 0, last = null;
      columns.forEach((column) => {
        const [u, y] = point(column, s);
        if (last) run += Math.hypot(u - last[0], y - last[1]);
        last = [u, y];
        pos.push(bendAt(s) + u, y, -s);
        uv.push(run / tile[0], s / tile[1]);
      });
    }
    const n = columns.length;
    for (let i = 0; i < rows; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; index.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
    let g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    if (facets) g = g.toNonIndexed();
    g.computeVertexNormals();
    return kit.mesh(parent, g, material);
  };
  const leftPoint = (t, s) => {
    const rough = t < 1 ? 0.17 * Math.sin(s * 2.1 + t * 2.5) * Math.sin(s * 0.9 + t * 1.5) : 0;
    return [foot(s) - t + rough * clamp(t * 3), Math.max(0.05, leftHeight(t, s) + rough)];
  };
  const road = mat('road', 0x55565a, { map: 'road', shine: 0.2 });
  for (const { all, left, start } of chunks) {
    strip(all, road, start, [LEFT, RIGHT], 1, (u) => [u, 0], [6, 6]);
    strip(left, earth, start, [0, 0.5, 1], 1, (k, s) => [LEFT + 0.05 + (foot(s) - LEFT - 0.25) * (1 - k), 0.05 - k * 0.055], [3, 3]);
    strip(left, rock, start, [1.05, 0.85, 0.62, 0.42, 0.26, 0.12, 0], 0.6, leftPoint, [2.6, 2.6], true);
    strip(left, grass, start, [30, 22, 16, 11, 8, 5.5, 3.6, 2.2, 0.95], 1.5, leftPoint, [3, 3]);
    strip(all, earth, start, [RIGHT - 0.05, 4.3, 4.9], 2, (u) => [u, u < 4.2 ? -0.01 : 0.09], [3, 3]);
    strip(all, grass, start, [4.8, 5.8, 6.9, 8.2, 10, 12.5, 15.5, 19, 24, 31, 40], 1.5, (u, s) => [u, rightHeight(u, s)], [3, 3]);
  }

  // The parapet and the painted middle line.
  for (let s = 0.9; s < LOOP; s += 1.8) {
    spot(4.6, 0.09, s).add(stone, cube(0.34, 0.52, 1.36), 0, 0.26, 0).add(white, cube(0.46, 0.12, 1.46), 0, 0.57, 0);
    if (Math.round(s / 1.8) % 2) spot(1.1, 0, s).add(white, cube(0.12, 0.012, 1.1), 0, 0.006, 0);
  }

  // ---- Plants. Each chunk draws all plants of one kind at once. ----
  const plants = new Map();
  const plant = (key, geometry, material, u, y, s, size, turn = rand(0, 6), stretch = 1) => {
    const at = inLoop(s), c = chunkOf(at), id = `${key}|${c.start}|${u < 0}`;
    if (!plants.has(id)) plants.set(id, { geometry, material, parent: u < 0 ? c.left : c.all, list: [] });
    plants.get(id).list.push(matrix(bendAt(at) + u, y, -at, 0, turn, 0, size, size * stretch, size));
  };
  const bush = (() => {
    const g = new THREE.SphereGeometry(0.62, 6, 3, 0, Math.PI * 2, 0, Math.PI * 0.56).toNonIndexed();
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), k = 1 + 0.12 * Math.sin(x * 9 + z * 7);
      p.setXYZ(i, x * k, Math.min(0.46, p.getY(i) * 1.05) * k, z * k * 1.08);
      uv.setXY(i, uv.getX(i) * 3.5, uv.getY(i) * 1.6);
    }
    return g;
  })();
  const clear = (s, t) => near(s, FALLS, 2.6) < 0.05 && !(t < 3 && (near(s, STALL, 2) > 0.5 || near(s, SHRINE, 2) > 0.5));
  for (let row = 0; row < 7; row++) {
    for (let s = 0.4 + (row % 2) * 0.5; s < LOOP; s += 1.18) {
      const t = 1.7 + row * 1.25 + 0.15 * wave(s, 7, row);
      if (!clear(s, t) || rand() < 0.03) continue;
      const kind = rand() < 0.3 + 0.25 * wave(s, 2, row) ? 1 : 0;
      plant(`tea${kind}`, bush, tea[kind], foot(s) - t, leftHeight(t, s) - 0.08, s + rand(-0.08, 0.08), rand(0.88, 1.12));
    }
  }
  for (let row = 0; row < 5; row++) {
    for (let s = 0.6; s < LOOP; s += 1.6) {
      const u = 9 + row * 1.7 + 0.2 * wave(s, 6, row);
      const kind = rand() < 0.35 ? 1 : 0;
      plant(`tea${kind}`, bush, tea[kind], u, rightHeight(u, s) - 0.08, s, rand(1.05, 1.3));
    }
  }
  const blob = lump(1, 1, 0.2, 2.5);
  const crown = (parts) => mergeGeometries(parts.map(([x, y, z, k, flat = 0.8]) => blob.clone().applyMatrix4(matrix(x, y, z, 0, x * 3, 0, k, k * flat, k))));
  const wide = crown([[0, 3.1, 0, 1.05], [0.95, 2.65, 0.2, 0.75], [-0.85, 2.7, -0.3, 0.8], [0.1, 2.6, 0.9, 0.7], [-0.1, 2.55, -0.9, 0.7]]);
  const slim = crown([[0, 4.5, 0, 0.5, 1.5], [0.3, 3.6, 0.1, 0.62, 0.8], [-0.3, 2.9, -0.1, 0.7, 0.7]]);
  const stem = (points, r1, r2) => mergeGeometries([
    tube(points, r1, 5, 6), tube([[0, 1.5, 0], [0.4, 2, 0.1], [0.9, 2.5, 0.2]], r2, 3, 5), tube([[0, 1.3, 0], [-0.4, 1.9, -0.1], [-0.8, 2.5, -0.3]], r2, 3, 5)].map((g) => g.toNonIndexed()));
  const wideStem = stem([[0, -0.4, 0], [0.12, 0.7, 0], [-0.05, 1.6, 0.06], [0, 2.8, 0]], 0.15, 0.08);
  const slimStem = rod(0.06, 0.12, 4.6, 6).translate(0, 2.1, 0);
  const tree = (u, s, y, size) => {
    const kind = rand() < 0.22 ? 1 : 0, turn = rand(0, 6);
    plant(`crown${kind}`, wide, shola[kind], u, y, s, size, turn, rand(0.9, 1.15));
    plant('wideStem', wideStem, bark, u, y, s, size, turn);
  };
  const silver = (u, s, y, size) => { const turn = rand(0, 6); plant('slim', slim, oak, u, y, s, size, turn); plant('slimStem', slimStem, pale, u, y, s, size, turn); };
  for (let i = 0; i < 13; i++) {
    const s = 3 + i * 8.2 + rand(-1.5, 1.5), t = i % 3 ? rand(9.5, 13) : rand(3, 4);
    if (clear(s, 5)) (i % 2 ? tree : silver)(foot(s) - t, s, leftHeight(t, s), rand(0.85, 1.25));
  }
  for (const [ds, t] of [[-4.4, 1.6], [4.2, 1.8], [-3.2, 4.5], [3.6, 4.6]]) tree(foot(FALLS + ds) - t, FALLS + ds, leftHeight(t, FALLS + ds), 0.95);
  for (let i = 0; i < 12; i++) {
    const s = 5 + i * 8.9 + rand(-2, 2), u = i % 3 === 0 ? rand(9.4, 10.5) : rand(13, 19);
    (i % 4 === 1 ? silver : tree)(u, s, rightHeight(u, s) - 0.1, rand(0.9, 1.35));
  }
  const fronds = (() => {
    const pos = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), len = 0.42 + (i % 3) * 0.08;
      const p = [0, 0.4, 0.75, 1].map((k) => [k * len, Math.sin(k * 2.2) * 0.34, 0.075 * Math.sin(k * 3.1 + 0.15)]);
      const at = ([x, y, w], side) => [c * x - d * w * side, y, d * x + c * w * side];
      for (let k = 0; k < 3; k++) {
        const [a1, a2, b1, b2] = [at(p[k], -1), at(p[k], 1), at(p[k + 1], -1), at(p[k + 1], 1)];
        for (const v of [a1, a2, b1, a2, b2, b1, b1, a2, a1, b1, b2, a2]) pos.push(...v);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
    return g;
  })();
  const boulder = lump(0.4, 1, 0.35, 1), petal = new THREE.OctahedronGeometry(0.055);
  for (let i = 0; i < 46; i++) {
    const s = rand(0, LOOP), right = i % 3 === 0;
    const u = right ? rand(5.1, 6.6) : foot(s) + rand(0.1, 0.3);
    if (right || near(s, FALLS, 1.5) < 0.2) plant('fern', fronds, fern, u, 0.07, s, rand(0.8, 1.35));
  }
  for (let i = 0; i < 26; i++) {
    const s = rand(0, LOOP), t = 1.05;
    plant('fern', fronds, fern, foot(s) - t, leftHeight(t, s) - 0.03, s, rand(0.9, 1.5));
  }
  for (let i = 0; i < 20; i++) { const s = rand(0, LOOP); plant('boulder', boulder, rock, i % 2 ? rand(5.4, 6.8) : foot(s) + 0.1, 0.1, s, rand(0.35, 0.9)); }
  for (let i = 0; i < 150; i++) {
    const s = pick([8, 30, 38, 60, 84, 101]) + rand(-3, 3), right = i % 2;
    const u = right ? rand(5, 6.8) : foot(s) - rand(0.9, 1.4);
    plant(`petal${i % 3}`, petal, [pink, yellow, white][i % 3], u, right ? rand(0.15, 0.32) : leftHeight(1.1, s) + rand(0.05, 0.25), s, rand(0.7, 1.4));
  }
  for (const { geometry, material, parent, list } of plants.values()) {
    const m = new THREE.InstancedMesh(geometry, material, list.length);
    list.forEach((place, i) => m.setMatrixAt(i, place));
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
  }

  // ---- Poles, signs and stones ----
  for (let s = 6; s < LOOP; s += 18) {
    const t = 1.25, y = leftHeight(t, s), u = foot(s) - t;
    spot(u, y, s).add(pale, rod(0.06, 0.09, 4.2, 7), 0, 2, 0).add(wood, cube(1.1, 0.09, 0.09), 0, 3.8, 0).add(wood, cube(0.8, 0.08, 0.08), 0, 3.45, 0)
      .add(white, rod(0.04, 0.05, 0.13, 6), -0.45, 3.9, 0).add(white, rod(0.04, 0.05, 0.13, 6), 0.45, 3.9, 0).add(steel, rod(0.14, 0.14, 0.4, 10), 0.18, 3.05, 0.1);
    for (const side of [-0.45, 0.45]) {
      for (let k = 0; k < 6; k++) {
        const wire = (j) => { const q = s + j * 3, y2 = leftHeight(t, s + 18) ; return [bendAt(q) + foot(s) - t + (foot(s + 18) - foot(s)) * (j / 6) + side, y + (y2 - y) * (j / 6) + 3.95 - Math.sin((j / 6) * Math.PI) * 0.55, -q]; };
        const c = chunkOf(inLoop(s + k * 3 + 0.1)), shift = s + k * 3 >= LOOP ? LOOP : 0;
        c.l.at.identity();
        c.l.add(black, tube([wire(k), wire(k + 1)], 0.014, 1, 3), 0, 0, shift);
      }
    }
  }
  const post = (s, name, w, h, y = 1.75) => spot(-2.35, 0, s).add(steel, rod(0.035, 0.035, y + 0.2, 6), 0, y / 2, -0.04).add(mat('signBack', 0x8e949a), rbox(w, h, 0.04, 0.02), 0, y, 0).add(board(name, 0xf0c040), face(w * 0.97, h * 0.97), 0, y, 0.026);
  for (const s of [12, 66]) {
    const triangle = new THREE.BufferGeometry();
    triangle.setAttribute('position', new THREE.Float32BufferAttribute([-0.42, 0, 0, 0.42, 0, 0, 0, 0.78, 0], 3));
    triangle.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    triangle.setAttribute('uv', new THREE.Float32BufferAttribute([0.02, 0.1, 0.98, 0.1, 0.5, 0.97], 2));
    spot(-2.35, 0, s).add(steel, rod(0.035, 0.035, 1.6, 6), 0, 0.8, -0.03).add(board('sign-bend', 0xd3302a), triangle, 0, 1.45, 0.01);
  }
  for (const s of [32, 35, 38, 82, 85, 88]) post(s, 'chevron', 0.55, 0.55, 1.05);
  spot(-2.45, 0, TOWN).add(steel, rod(0.05, 0.05, 2.5, 6), -0.55, 1.2, -0.04).add(steel, rod(0.05, 0.05, 2.5, 6), 0.55, 1.2, -0.04).add(green, rbox(1.6, 0.82, 0.05, 0.03), 0, 2.1, 0).add(board('sign-town', 0x17633f), face(1.56, 0.78), 0, 2.1, 0.03);
  for (const s of [3, 57, 90]) {
    const top = new THREE.CylinderGeometry(0.24, 0.24, 0.2, 14, 1, false, Math.PI / 2, Math.PI).rotateX(-Math.PI / 2);
    spot(-2.2, 0, s, 0.15).add(white, cube(0.48, 0.5, 0.2), 0, 0.28, 0).add(yellow, top, 0, 0.52, 0).add(board('milestone', 0xf3efe2), face(0.46, 0.5), 0, 0.29, 0.105);
  }

  // Potato people. Each one is a lumpy body with a face, arms and a scarf.
  const person = (b, x, y, z, cloth, turn = 0, size = 1) => {
    const base = b.at.clone();
    b.at.multiply(matrix(x, y, z, 0, turn, 0, size));
    b.add(potato, lump(0.3, 2, 0.05), 0, 0.62, 0, 0, 0, 0, 0.92, 1.25, 0.88).add(cloth, lathe([[0.29, 0.22], [0.31, 0.36], [0.3, 0.56], [0.285, 0.58]], 14), 0, 0, 0);
    for (const side of [-1, 1]) {
      b.add(white, ball(0.055, 8, 6), side * 0.1, 0.76, 0.235).add(black, ball(0.03, 6, 5), side * 0.1, 0.76, 0.28);
      b.add(potato, tube([[side * 0.27, 0.56, 0], [side * 0.38, 0.46, 0.08], [side * 0.3, 0.42, 0.26]], 0.04, 5, 5)).add(potato, rod(0.045, 0.05, 0.28, 6), side * 0.11, 0.14, 0).add(black, ball(0.07, 8, 5), side * 0.11, 0.03, 0.04, 0, 0, 0, 1, 0.6, 1.5);
    }
    b.add(black, ring(0.07, 0.012, 4, 8, Math.PI), 0, 0.67, 0.27, 0, 0, Math.PI);
    b.at.copy(base);
  };

  // ---- The tea stall ----
  {
    const b = spot(-5.1, 0.05, STALL, 0.75);
    b.add(stone, rbox(3.5, 0.16, 2.2, 0.04), 0, 0.08, 0);
    b.add(planks, cube(3, 2.1, 0.08), 0, 1.2, -0.95).add(planks, cube(0.08, 2.1, 1.5), -1.5, 1.2, -0.2).add(planks, cube(0.08, 2.1, 1.5), 1.5, 1.2, -0.2);
    for (const x of [-1.5, 1.5]) b.add(wood, rod(0.05, 0.06, 2.5, 7), x, 1.3, 0.95);
    b.add(tin, cube(3.8, 0.06, 2.9), 0, 2.45, 0.15, 0.16).add(wood, cube(3.4, 0.1, 0.1), 0, 2.3, 0.95);
    for (const x of [-1.2, -0.3, 0.7, 1.4]) b.add(rock, lump(0.12, 0, 0.3), x, 2.55, 0.1 + x * 0.2);
    b.add(woodLight, rbox(2.7, 0.1, 0.62, 0.03), 0, 1, 0.5).add(planks, cube(2.6, 0.85, 0.06), 0, 0.55, 0.72);
    b.add(board('sign-chai', 0xa83424), face(2.7, 0.8), 0, 2.86, 1.42, -0.06).add(wood, rbox(2.8, 0.88, 0.06, 0.03), 0, 2.86, 1.38, -0.06);
    b.add(steel, lathe([[0.01, 0], [0.2, 0], [0.23, 0.12], [0.17, 0.27], [0.07, 0.31], [0.07, 0.36], [0.01, 0.38]]), -0.75, 1.13, 0.5).add(steel, tube([[-0.55, 1.22, 0.5], [-0.42, 1.27, 0.5], [-0.36, 1.42, 0.5]], 0.03)).add(black, ring(0.15, 0.018, 4, 10, Math.PI), -0.75, 1.42, 0.5).add(black, rod(0.2, 0.22, 0.09, 10), -0.75, 1.08, 0.5);
    for (let i = 0; i < 5; i++) b.add(mat('chai', 0xb9713a, { shine: 0.6 }), rod(0.045, 0.035, 0.12, 8), -0.15 + i * 0.13, 1.11, 0.62 - (i % 2) * 0.12);
    [[0.65, pink], [0.9, yellow], [1.15, woodLight]].forEach(([x, m]) => b.add(m, rod(0.1, 0.1, 0.26, 10), x, 1.18, 0.45).add(red, rod(0.105, 0.105, 0.05, 10), x, 1.33, 0.45));
    b.add(wood, cube(2.7, 0.05, 0.3), 0, 1.75, -0.75);
    for (let i = 0; i < 10; i++) b.add([red, blue, green, gold, white][i % 5], rbox(0.17, 0.2 + (i % 3) * 0.07, 0.15, 0.02), -1.2 + i * 0.26, 1.9 + (i % 3) * 0.03, -0.75);
    for (let i = 0; i < 15; i++) b.add(yellow, tube([[0, 0, 0], [0.05, -0.08, 0], [0.03, -0.18, 0]], 0.022, 3, 5), 1.25, 2.12 - Math.floor(i / 5) * 0.13, 0.95, 0, (i % 5) * 1.25);
    for (const [x, m] of [[-1.15, red], [-1, yellow], [-0.85, green], [-0.7, blue]]) b.add(m, cube(0.1, 0.5, 0.02), x, 1.98, 0.98);
    for (const x of [-0.4, 0.6]) b.add(black, rod(0.008, 0.008, 0.3, 4), x, 2.15, 0.85).add(lamp, ball(0.075, 10, 7), x, 1.97, 0.85);
    b.add(woodLight, rbox(1.3, 0.07, 0.3, 0.03), -0.5, 0.42, 1.55).add(wood, cube(0.08, 0.4, 0.26), -1, 0.2, 1.55).add(wood, cube(0.08, 0.4, 0.26), 0, 0.2, 1.55);
    b.add(blue, lathe([[0.01, 0], [0.18, 0], [0.24, 0.5], [0.22, 0.52]], 12), 1.75, 0.02, 0.9).add(red, rbox(0.44, 0.3, 0.34, 0.02), 1.85, 0.16, 0.2).add(yellow, rbox(0.44, 0.3, 0.34, 0.02), 1.85, 0.47, 0.22, 0, 0.2);
    person(b, 0, 0.42, 0, red);
    person(b, -0.5, 0.42, 1.6, blue, 0.4, 0.85);
    person(b, 0.75, 0.02, 1.5, yellow, 2.6, 0.95);
  }

  // ---- The shrine ----
  {
    const b = spot(-5.2, 0.05, SHRINE, 0.7);
    const cream = mat('cream', 0xf0d9a4), teal = mat('teal', 0x3aa39a);
    [[2.9, 0.18, 2.6, 0.09], [2.5, 0.18, 2.2, 0.27], [2.1, 0.14, 1.8, 0.43]].forEach(([w, h, d, y], i) => b.add(i % 2 ? red : stone, rbox(w, h, d, 0.03), 0, y, 0));
    const column = lathe([[0.13, 0], [0.13, 0.08], [0.075, 0.14], [0.07, 0.5], [0.095, 0.56], [0.07, 0.62], [0.075, 1.05], [0.14, 1.16], [0.14, 1.22]], 10);
    for (const x of [-0.78, 0.78]) for (const z of [-0.62, 0.62]) b.add(cream, column, x, 0.5, z);
    b.add(cream, cube(1.4, 1.2, 0.08), 0, 1.1, -0.66).add(mat('dim', 0x4a2a24, { glow: 0.4 }), cube(0.8, 0.95, 0.04), 0, 1, -0.6).add(gold, ring(0.4, 0.045, 5, 14, Math.PI), 0, 1.42, -0.57);
    b.add(teal, rbox(2.1, 0.14, 1.75, 0.04), 0, 1.78, 0);
    [[1.8, 0.34, 1.45, 1.98], [1.4, 0.3, 1.15, 2.28], [1.02, 0.28, 0.85, 2.56]].forEach(([w, h, d, y], i) => {
      b.add([pink, cream, teal][i], rbox(w, h, d, 0.05), 0, y, 0).add([gold, red, gold][i], cube(w + 0.12, 0.05, d + 0.12), 0, y - h / 2 + 0.02, 0);
      for (let k = 0; k < 5 - i; k++) b.add([cream, blue, pink][i], ball(0.11, 8, 6), (k - (4 - i) / 2) * 0.34, y + 0.02, d / 2, 0, 0, 0, 1, 1.3, 0.5).add(gold, new THREE.ConeGeometry(0.05, 0.12, 6), (k - (4 - i) / 2) * 0.34, y + 0.2, d / 2);
    });
    b.add(cream, lathe([[0.42, 0], [0.46, 0.14], [0.34, 0.36], [0.1, 0.48], [0.01, 0.5]], 14), 0, 2.7, 0).add(gold, lathe([[0.03, 0], [0.12, 0.1], [0.1, 0.2], [0.03, 0.26], [0.06, 0.3], [0.01, 0.44]], 10), 0, 3.18, 0);
    b.add(gold, lathe([[0.2, 0], [0.06, 0.06], [0.05, 0.5], [0.18, 0.56], [0.14, 0.6], [0.01, 0.58]], 12), 0, 0.5, -0.1).add(lamp, new THREE.ConeGeometry(0.06, 0.2, 7), 0, 1.18, -0.1);
    for (const x of [-0.45, 0.45]) b.add(gold, lathe([[0.11, 0], [0.07, 0.08], [0.05, 0.16], [0.01, 0.18]], 10), x, 1.4, 0.62).add(black, rod(0.008, 0.008, 0.2, 4), x, 1.65, 0.62);
    for (let i = 0; i <= 14; i++) b.add(i % 2 ? amber : yellow, ball(0.055, 6, 4), -0.78 + i * 0.111, 1.68 - Math.sin((i / 14) * Math.PI) * 0.26, 0.76);
    for (let i = 0; i < 6; i++) b.add(gold, rod(0.06, 0.03, 0.05, 7), -0.9 + i * 0.36, 0.4, 1.02).add(lamp, new THREE.ConeGeometry(0.022, 0.08, 5), -0.9 + i * 0.36, 0.46, 1.02);
    b.add(steel, rod(0.025, 0.035, 3.4, 6), 1.75, 1.7, 0.4).add(amber, new THREE.ConeGeometry(0.22, 0.75, 3), 1.42, 3.15, 0.4, 0, 0, Math.PI / 2, 1, 1, 0.1);
    person(b, 0.9, 0.02, 1.75, pink, 3.4, 0.9);
  }

  // ---- The waterfall and its little bridge ----
  const falls = mat('falls', 0xd8eef3, { map: 'falls', opacity: 0.93, shine: 0.6 }), foam = mat('foam', 0xf6fbfc, { opacity: 0.75 });
  const fallsChunk = chunkOf(FALLS);
  for (const [ds, width, out] of [[0, 1.5, 0.3], [-1.25, 0.45, 0.24], [1.2, 0.6, 0.2]]) {
    const pos = [], uv = [], index = [];
    for (let i = 0; i <= 12; i++) {
      const t = 1.7 * (1 - i / 12) ** 1.4 - 0.02;
      for (const side of [-1, 1]) {
        const s = FALLS + ds + side * width * (0.36 + 0.14 * (i / 12));
        const y = i === 12 ? 0.08 : leftHeight(Math.max(0.03, t), FALLS + ds) + 0.12;
        pos.push(bendAt(s) + foot(s) - t + out + 0.12, y, -s);
        uv.push((side + 1) * 0.35 * width, y / 3);
      }
      if (i) { const a = i * 2; index.push(a - 2, a - 1, a, a - 1, a + 1, a); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    kit.mesh(fallsChunk.left, g, falls).castShadow = false;
  }
  for (const [u, ds, k] of [[-3, -1.6, 1.3], [-2.7, 1.7, 1.1], [-3.3, 2.5, 1.7], [-3.2, -2.5, 1.5], [-2.45, -0.8, 0.6], [-2.5, 0.8, 0.7]]) spot(u, 0.1, FALLS + ds, ds).add(rock, boulder, 0, 0, 0, 0, 0, 0, k);
  spot(-2.6, 0.06, FALLS).add(mat('pool', 0x8fc3cc, { shine: 0.9 }), rod(1, 1, 0.03, 18), 0, 0, 0, 0, 0, 0, 0.55, 1, 1.5);
  const foams = Array.from({ length: 9 }, (_, i) => {
    const s = FALLS - 1.3 + i * 0.33;
    const m = kit.mesh(fallsChunk.left, ball(0.2, 8, 6), foam, bendAt(s) - 2.95, 0.15, -s);
    m.castShadow = false;
    return m;
  });
  for (const { l, r, left, all } of chunks) { l.build(left); r.build(all); }

  // ---- Far hills. The mist of the scene makes each layer paler. ----
  [[37, 2.6, 5, 1], [42, 6.2, 5.5, 2], [47, 10.5, 6, 3]].forEach(([radius, height, rise, n]) => {
    const pos = [], uv = [], index = [], turns = 96;
    for (let i = 0; i <= turns; i++) {
      const a = (i / turns) * Math.PI * 2;
      const peak = height + rise * (0.5 * Math.sin(a * 3 + n * 2) + 0.3 * Math.sin(a * 7 + n) + 0.14 * Math.sin(a * 17 + n * 3) + 0.07 * Math.sin(a * 31));
      [[0, peak], [-2.5, peak * 0.45 - 4], [-7, -26]].forEach(([near, y], j) => {
        const k = radius + near + (j === 1 ? Math.sin(a * 23) * 0.9 : 0);
        pos.push(Math.sin(a) * k, y, -Math.cos(a) * k);
        uv.push((i / turns) * 8, 1 - [0, 0.42, 1][j]);
      });
      if (i) for (let j = 0; j < 2; j++) { const b = i * 3 + j; index.push(b - 3, b - 2, b, b - 2, b + 1, b); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    kit.mesh(spin, g, mat(`ridge${n}`, [0x3f6b62, 0x4d7a8c, 0x6592ac][n - 1], { map: `ridge-${n}`, shine: 0 })).castShadow = false;
  });
  const mist = mat('mist', 0xffffff, { map: 'mist', opacity: 0.6, shine: 0 });
  const mists = [[16, -3, -22, 20], [26, -5, -10, 24], [10, 1.2, -36, 26], [-9, 5.5, -33, 20], [24, -3, 12, 24], [30, 2, -28, 28], [-1, 2, -40, 30], [14, -2, 26, 24]].map(([x, y, z, size], i) => {
    const m = kit.mesh(world, face(size, size * 0.32), mist, x, y, z);
    m.castShadow = m.receiveShadow = false;
    m.renderOrder = i;
    return { m, x };
  });

  // Egrets over the valley. The horn makes them climb.
  const birds = Array.from({ length: 5 }, (_, i) => {
    const g = new THREE.Group();
    kit.mesh(g, ball(0.12, 8, 6).scale(0.8, 0.7, 2.2), white);
    const wings = [-1, 1].map((side) => {
      const w = new THREE.Group();
      kit.mesh(w, ball(0.4, 6, 4).scale(1, 0.08, 0.35), white, side * 0.4, 0, 0);
      g.add(w);
      return w;
    });
    world.add(g);
    return { g, wings, i };
  });

  // ---- The scooter ----
  const paintwork = mat('scooter', 0xe2553d, { shine: 0.7 }), creamy = mat('scooterCream', 0xf6e7c8, { shine: 0.6 }), leather = mat('leather', 0x5a3626, { shine: 0.35 });
  const bike = new THREE.Group();
  rider.add(bike);
  model((b) => {
    b.add(paintwork, ball(1, 20, 14), 0, 0.5, 0.42, 0, 0, 0, 0.27, 0.27, 0.56);
    for (const x of [-1, 1]) {
      b.add(paintwork, ball(1, 18, 12), x * 0.22, 0.45, 0.46, 0, x * 0.08, 0, 0.17, 0.23, 0.44).add(steel, tube([[x * 0.36, 0.36, 0.12], [x * 0.4, 0.44, 0.46], [x * 0.32, 0.5, 0.84]], 0.014, 10, 5));
      for (let i = 0; i < 4; i++) b.add(black, cube(0.02, 0.02, 0.2), x * 0.385, 0.42 + i * 0.045, 0.5 + i * 0.01);
      b.add(amber, ball(0.045, 10, 7), x * 0.24, 0.62, 0.86).add(amber, ball(0.045, 10, 7), x * 0.27, 0.72, -0.56);
      b.add(steel, tube([[x * 0.2, 1.05, -0.5], [x * 0.34, 1.16, -0.48], [x * 0.46, 1.3, -0.46]], 0.012, 6, 5)).add(black, ball(0.1, 12, 8), x * 0.48, 1.34, -0.46, 0, 0, 0, 1, 0.85, 0.35).add(glass, new THREE.CircleGeometry(0.082, 14), x * 0.48, 1.34, -0.422, 0, 0, 0, 1, 0.85, 1);
      b.add(black, rod(0.036, 0.036, 0.2, 8), x * 0.42, 1.03, -0.42, 0, x * 0.25, Math.PI / 2).add(steel, rod(0.01, 0.01, 0.22, 5), x * 0.4, 1.01, -0.52, 0, x * 0.25, Math.PI / 2);
    }
    const shield = new THREE.Shape();
    shield.moveTo(-0.2, 0); shield.quadraticCurveTo(-0.4, 0.25, -0.36, 0.55); shield.quadraticCurveTo(-0.28, 0.72, 0, 0.72); shield.quadraticCurveTo(0.28, 0.72, 0.36, 0.55); shield.quadraticCurveTo(0.4, 0.25, 0.2, 0);
    b.add(paintwork, new THREE.ExtrudeGeometry(shield, { depth: 0.03, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2, curveSegments: 8 }), 0, 0.27, -0.44, -0.16);
    b.add(steel, tube([[-0.2, 0.27, -0.46], [-0.39, 0.5, -0.5], [-0.36, 0.82, -0.56], [0, 1, -0.6], [0.36, 0.82, -0.56], [0.39, 0.5, -0.5], [0.2, 0.27, -0.46]], 0.016, 24, 5));
    b.add(creamy, rbox(0.4, 0.2, 0.13, 0.04), 0, 0.76, -0.4).add(paintwork, rbox(0.46, 0.07, 0.62, 0.03), 0, 0.27, -0.16);
    for (const x of [-0.14, -0.05, 0.05, 0.14]) b.add(black, cube(0.03, 0.015, 0.5), x, 0.312, -0.16);
    b.add(paintwork, ball(1, 16, 10), 0, 0.4, -0.76, 0, 0, 0, 0.13, 0.19, 0.3).add(steel, ball(0.05, 8, 6), 0, 0.57, -0.86, 0, 0, 0, 0.6, 0.6, 2);
    b.add(paintwork, rod(0.05, 0.06, 0.5, 10), 0, 0.75, -0.6, 0.12).add(steel, rod(0.025, 0.025, 0.35, 6), 0.1, 0.38, -0.76).add(steel, rod(0.025, 0.025, 0.35, 6), -0.1, 0.38, -0.76);
    b.add(paintwork, ball(1, 16, 10), 0, 1.03, -0.53, 0, 0, 0, 0.2, 0.11, 0.17).add(paintwork, tube([[-0.36, 1.03, -0.43], [0, 1.04, -0.52], [0.36, 1.03, -0.43]], 0.04, 10, 8));
    b.add(steel, rod(0.105, 0.105, 0.05, 18), 0, 1.03, -0.68, Math.PI / 2).add(lamp, ball(0.09, 14, 8), 0, 1.03, -0.7, 0, 0, 0, 1, 1, 0.45).add(gold, ball(0.045, 8, 6), 0, 0.72, -0.62);
    b.add(leather, rbox(0.36, 0.11, 0.44, 0.05), 0, 0.75, 0.2).add(leather, rbox(0.33, 0.11, 0.3, 0.05), 0, 0.76, 0.58).add(creamy, tube([[-0.18, 0.72, 0.0], [-0.185, 0.73, 0.42], [-0.17, 0.73, 0.72]], 0.012)).add(creamy, tube([[0.18, 0.72, 0.0], [0.185, 0.73, 0.42], [0.17, 0.73, 0.72]], 0.012));
    // The rack at the back, with a rolled mat, a bag and a milk can.
    for (const x of [-0.17, 0, 0.17]) b.add(steel, tube([[x, 0.6, 0.78], [x, 0.76, 0.88], [x, 0.78, 1.2]], 0.014, 6, 5));
    b.add(steel, cube(0.42, 0.02, 0.02), 0, 0.78, 1.18).add(steel, cube(0.42, 0.02, 0.02), 0, 0.78, 0.92);
    b.add(blue, rod(0.1, 0.1, 0.56, 14), 0, 0.89, 0.98, 0, 0, Math.PI / 2).add(yellow, rod(0.104, 0.104, 0.05, 14), -0.16, 0.89, 0.98, 0, 0, Math.PI / 2).add(yellow, rod(0.104, 0.104, 0.05, 14), 0.16, 0.89, 0.98, 0, 0, Math.PI / 2).add(white, ring(0.06, 0.012, 4, 12), 0.283, 0.89, 0.98, 0, Math.PI / 2);
    b.add(steel, lathe([[0.01, 0], [0.12, 0], [0.13, 0.03], [0.13, 0.19], [0.08, 0.25], [0.08, 0.29], [0.1, 0.3], [0.1, 0.33], [0.01, 0.35]], 14), 0.42, 0.42, 0.78).add(black, tube([[0.3, 0.72, 0.86], [0.4, 0.8, 0.8], [0.42, 0.74, 0.78]], 0.012));
    b.add(tail, rbox(0.14, 0.09, 0.06, 0.03), 0, 0.66, 0.96).add(steel, rbox(0.17, 0.12, 0.04, 0.02), 0, 0.66, 0.94).add(black, rbox(0.34, 0.18, 0.02, 0.01), 0, 0.48, 1).add(board('plate', 0xf4f1e6), face(0.32, 0.16), 0, 0.48, 1.013);
    b.add(steel, tube([[0.15, 0.2, 0.3], [0.2, 0.17, 0.6], [0.22, 0.2, 0.98]], 0.045, 8, 8)).add(black, rod(0.03, 0.03, 0.02, 8), 0.22, 0.2, 0.99, Math.PI / 2).add(black, rbox(0.22, 0.2, 0.34, 0.05), 0, 0.24, 0.46);
    b.add(steel, tube([[-0.1, 0.24, 0.1], [-0.24, 0.14, 0.24], [-0.26, 0.12, 0.38]], 0.018)).add(steel, rod(0.006, 0.006, 0.8, 4), 0.34, 1.05, 0.86).add(amber, new THREE.ConeGeometry(0.11, 0.32, 3), 0.34, 1.36, 1.02, Math.PI / 2, 0, 0, 0.12, 1, 1);
  }, bike);
  const wheel = (parent, radius, width, x, z) => {
    const g = model((b) => {
      b.add(tyre, ring(radius - width / 2, width / 2, 8, 20), 0, 0, 0, 0, Math.PI / 2).add(steel, rod(radius * 0.52, radius * 0.52, width * 0.7, 14), 0, 0, 0, 0, 0, Math.PI / 2);
      for (let i = 0; i < 5; i++) b.add(black, cube(width * 0.76, radius * 0.22, radius * 0.14), 0, Math.cos(i * 1.257) * radius * 0.33, Math.sin(i * 1.257) * radius * 0.33, i * 1.257);
      b.add(steel, ball(radius * 0.17, 8, 5), x < 0 ? -width * 0.4 : width * 0.4, 0, 0);
    });
    g.position.set(x, radius, z);
    parent.add(g);
    return [g, radius];
  };
  const wheels = [wheel(bike, 0.25, 0.13, 0, -0.76), wheel(bike, 0.25, 0.14, 0, 0.62)];

  // ---- Bus and truck. They face -z. ----
  const roadSpin = new THREE.Group(), roadLand = new THREE.Group();
  roadSpin.add(roadLand);
  others.add(roadSpin);
  const traffic = [];
  const bus = () => {
    const g = new THREE.Group();
    const cream = mat('busCream', 0xf4ead0, { shine: 0.5 }), side = mat('bus-side', 0xf4ead0, { map: 'bus-side', shine: 0.5, glow: 0.4 });
    model((b) => {
      b.add(cream, rbox(1.9, 1.9, 5.4, 0.16), 0, 1.42, 0).add(red, rbox(1.94, 0.3, 5.44, 0.08), 0, 0.62, 0);
      for (const x of [-1, 1]) {
        b.add(side, face(5.1, 1.6), x * 0.957, 1.45, 0, 0, x * Math.PI / 2);
        b.add(lamp, ball(0.13, 12, 8), x * 0.68, 0.86, -2.7, 0, 0, 0, 1, 1, 0.4).add(steel, ring(0.14, 0.025, 5, 14), x * 0.68, 0.86, -2.72).add(amber, ball(0.07, 8, 6), x * 0.7, 1.12, -2.7).add(tail, rbox(0.2, 0.13, 0.05, 0.03), x * 0.68, 0.86, 2.72);
        b.add(black, tube([[x * 0.9, 1.95, -2.66], [x * 1.12, 1.95, -2.85], [x * 1.14, 1.7, -2.85]], 0.02)).add(black, rbox(0.16, 0.32, 0.05, 0.03), x * 1.14, 1.6, -2.85);
        b.add(steel, tube([[x * 0.8, 2.6, -2.1], [x * 0.8, 2.62, 0], [x * 0.8, 2.6, 2.3]], 0.025));
        b.add(glass, rbox(0.78, 0.72, 0.05, 0.04), x * 0.42, 1.72, -2.69, -0.03).add(black, tube([[x * 0.1, 1.38, -2.74], [x * 0.3, 1.55, -2.74], [x * 0.45, 1.86, -2.74]], 0.012));
      }
      for (let i = 0; i < 6; i++) b.add(steel, cube(1.6, 0.03, 0.03), 0, 2.6, -2.1 + i * 0.88).add(steel, cube(0.9, 0.035, 0.03), 0, 0.98 + i * 0.055, -2.72);
      b.add(yellow, rbox(1.5, 0.26, 0.08, 0.04), 0, 2.22, -2.69).add(black, rbox(1.95, 0.16, 0.14, 0.05), 0, 0.46, -2.72).add(glass, rbox(1.3, 0.6, 0.05, 0.05), 0, 1.75, 2.69);
      [[-0.35, 0.5, blue, 0.7], [0.35, 0.1, wood, 0.6], [-0.2, -0.8, green, 0.9], [0.4, -1.3, red, 0.5], [0, 1.4, woodLight, 0.8]].forEach(([x, z, m, w]) => b.add(m, rbox(w, 0.36, 0.55, 0.08), x, 2.78, z, 0, x * 0.5));
      b.add(yellow, tube([[-0.7, 2.9, -1.6], [0, 3.05, -0.4], [0.7, 2.9, 1.4]], 0.02));
      for (let i = 0; i < 9; i++) b.add(i % 2 ? amber : yellow, ball(0.06, 6, 4), -0.72 + i * 0.18, 2.02 - Math.sin((i / 8) * Math.PI) * 0.16, -2.75);
    }, g);
    for (const x of [-0.82, 0.82]) for (const z of [-1.75, 1.7]) wheels.push(wheel(g, 0.42, 0.26, x, z));
    return g;
  };
  const truck = () => {
    const g = new THREE.Group(), cab = mat('cab', 0xe2832a, { shine: 0.5 });
    model((b) => {
      b.add(black, cube(1.1, 0.16, 4.4), 0, 0.62, 0).add(cab, rbox(1.8, 1.45, 1.25, 0.14), 0, 1.45, -1.6).add(blue, rbox(1.84, 0.2, 1.3, 0.05), 0, 1.02, -1.6).add(yellow, rbox(1.9, 0.34, 0.5, 0.08), 0, 2.3, -1.85).add(glass, rbox(1.5, 0.6, 0.05, 0.05), 0, 1.72, -2.22);
      const side = mat('truck-side', 0xd9822b, { map: 'truck-side' }), back = mat('truck-back', 0xc8372d, { map: 'truck-back', glow: 0.3 });
      b.add(wood, cube(1.85, 0.1, 3), 0, 0.78, 0.62).add(wood, cube(1.82, 1.2, 0.08), 0, 1.4, -0.85).add(wood, cube(1.82, 1.36, 0.08), 0, 1.42, 2.1).add(back, face(1.78, 1.32), 0, 1.42, 2.145);
      for (const x of [-1, 1]) {
        b.add(wood, cube(0.07, 1.2, 2.96), x * 0.9, 1.4, 0.62).add(side, face(2.94, 1.16), x * 0.94, 1.4, 0.62, 0, x * Math.PI / 2).add(glass, rbox(0.04, 0.5, 0.7, 0.03), x * 0.9, 1.7, -1.65);
        b.add(tail, rbox(0.2, 0.12, 0.05, 0.03), x * 0.72, 0.66, 2.16).add(amber, rbox(0.1, 0.12, 0.05, 0.03), x * 0.54, 0.66, 2.16).add(lamp, ball(0.12, 10, 7), x * 0.62, 0.98, -2.24, 0, 0, 0, 1, 1, 0.4).add(black, cube(0.4, 0.34, 0.03), x * 0.66, 0.36, 2.02);
        for (let i = 0; i < 4; i++) b.add(yellow, cube(0.05, 1.26, 0.07), x * 0.96, 1.4, -0.8 + i * 0.95);
        for (let i = 0; i < 6; i++) b.add(i % 2 ? red : black, tube([[0, 0, 0], [0.02, -0.12, 0.02], [0, -0.24, 0]], 0.022, 3, 4), x * 0.85, 0.62, 1.4 + i * 0.1);
      }
      b.add(steel, cube(1.8, 0.1, 0.1), 0, 0.5, 2.18).add(board('plate', 0xf4f1e6), face(0.5, 0.22), 0, 0.66, 2.17);
      // Sacks of tea leaf under a rope.
      for (let i = 0; i < 12; i++) b.add(i % 4 ? mat('sack', 0xc9a873) : tea[1], rbox(0.62, 0.42, 0.74, 0.16), -0.55 + (i % 3) * 0.55, 2.02 + (i > 8 ? 0.36 : 0), -0.35 + Math.floor((i % 9) / 3) * 0.86 + (i > 8 ? 0.7 : 0), 0, i * 0.7);
      b.add(woodLight, tube([[-0.9, 1.95, 0.2], [-0.4, 2.45, 0.5], [0.4, 2.45, 0.9], [0.9, 1.95, 1.2]], 0.022));
    }, g);
    for (const x of [-0.78, 0.78]) for (const z of [-1.5, 1.35]) wheels.push(wheel(g, 0.4, 0.26, x, z));
    return g;
  };
  const drive = (g, u, s, speed, back) => { roadLand.add(g); traffic.push({ g, u, s, speed, back }); };
  drive(bus(), 2.65, 26, 3, true);
  drive(truck(), 0, 15, 0, false);

  // ---- Goats and monkeys ----
  const goatCoats = [mat('goatBrown', 0x8a5a3a), white, mat('goatDark', 0x3a322e), mat('goatTan', 0xc79a66)];
  const goat = (coat) => model((b) => {
    b.add(coat, lump(0.3, 1, 0.07), 0, 0.56, 0, 0, 0, 0, 0.72, 0.78, 1.3).add(coat, rod(0.09, 0.14, 0.36, 8), 0, 0.78, -0.4, -0.55).add(coat, ball(0.13, 10, 7), 0, 0.96, -0.54, 0.5, 0, 0, 0.8, 0.85, 1.4).add(coat, new THREE.ConeGeometry(0.04, 0.16, 5), 0, 0.78, -0.66, Math.PI).add(coat, new THREE.ConeGeometry(0.05, 0.18, 5), 0, 0.72, 0.42, 0.8);
    for (const x of [-1, 1]) {
      b.add(black, tube([[x * 0.05, 1.05, -0.48], [x * 0.09, 1.2, -0.42], [x * 0.13, 1.22, -0.28]], 0.022, 5, 5)).add(coat, ball(0.08, 7, 5), x * 0.15, 0.97, -0.46, 0, 0, x * -0.5, 1.1, 0.35, 0.6).add(black, ball(0.022, 6, 4), x * 0.09, 1, -0.6);
      for (const z of [-0.26, 0.26]) b.add(coat, rod(0.05, 0.035, 0.42, 6), x * 0.13, 0.27, z).add(black, rod(0.04, 0.045, 0.07, 6), x * 0.13, 0.035, z);
    }
    b.add(red, ring(0.12, 0.018, 4, 10), 0, 0.78, -0.4, 1.1).add(gold, ball(0.035, 6, 5), 0, 0.68, -0.52);
  });
  const goats = [[-1.55, 29, 0], [-2.2, 30.1, 1], [-1.6, 31.2, 2], [-3.7, SHRINE + 3, 3], [-1.75, 63, 1], [-2.2, 64.2, 0]].map(([u, s, coat], i) => {
    const inner = goat(goatCoats[coat]), g = new THREE.Group();
    g.add(inner);
    inner.scale.setScalar(0.85 + (i % 3) * 0.12);
    inner.rotation.y = i % 2 ? 0.7 : -0.25;
    roadLand.add(g);
    return { g, inner, u, s, i };
  });
  const fur = mat('fur', 0x8d6f4e, { shine: 0.05 }), skin = mat('skin', 0xe0a58c), belly = mat('belly', 0xcdb692);
  // A monkey that looks at the road, to its -x side.
  const monkey = () => {
    const g = new THREE.Group();
    model((b) => {
      b.at.copy(matrix(0, 0, 0, 0, -Math.PI / 2, 0));
      b.add(fur, ball(0.2, 12, 8), 0, 0.24, 0, 0, 0, 0, 0.9, 1.25, 0.85).add(belly, ball(0.15, 10, 7), 0, 0.23, 0.07, 0, 0, 0, 0.8, 1.15, 0.8).add(fur, ball(0.155, 12, 9), 0, 0.58, 0.02).add(fur, ball(0.08, 8, 5), 0, 0.71, 0, 0, 0, 0, 1.2, 0.6, 1.1);
      b.add(skin, ball(0.115, 10, 8), 0, 0.565, 0.075, 0, 0, 0, 0.95, 1, 0.8).add(skin, ball(0.06, 8, 6), 0, 0.525, 0.155);
      for (const x of [-1, 1]) {
        b.add(skin, ball(0.055, 8, 6), x * 0.155, 0.6, 0, 0, 0, 0, 0.6, 1, 0.8).add(black, ball(0.02, 6, 5), x * 0.045, 0.6, 0.165);
        b.add(fur, tube([[x * 0.15, 0.4, 0.02], [x * 0.24, 0.24, 0.1], [x * 0.13, 0.12, 0.2]], 0.042, 5, 6)).add(fur, tube([[x * 0.12, 0.1, 0], [x * 0.25, 0.2, 0.14], [x * 0.16, 0.03, 0.22]], 0.055, 5, 6)).add(skin, ball(0.045, 6, 5), x * 0.16, 0.03, 0.25, 0, 0, 0, 0.8, 0.6, 1.4);
      }
      b.add(fur, tube([[0, 0.08, -0.15], [0, 0.0, -0.34], [0.05, -0.25, -0.38], [0.12, -0.42, -0.3]], 0.026, 8, 5));
    }, g);
    return g;
  };
  const sitters = [8.1, 9.9, 26.1, 53.1, 54.9, 80.1].map((s, i) => { const g = monkey(); g.scale.setScalar(i % 3 === 1 ? 0.75 : 1.05); roadLand.add(g); return { g, s, i }; });
  // The troop that comes when Spud calls.
  const callSpin = new THREE.Group(), callLand = new THREE.Group();
  callSpin.add(callLand);
  world.add(callSpin);
  const troop = Array.from({ length: 5 }, (_, i) => { const g = monkey(); g.scale.setScalar(1.1 - (i % 3) * 0.14); callLand.add(g); return { g, i }; });

  // ---- Giant things for the miniature style ----
  const propSpin = new THREE.Group(), propLand = new THREE.Group();
  propSpin.add(propLand);
  props.add(propSpin);
  const giants = [
    [8.6, 14, (b) => b.add(white, lathe([[0.01, 0.1], [1, 0.1], [1.7, 0.35], [1.72, 0.42], [1, 0.22], [0.01, 0.2]], 32), 0, 0, 0).add(mat('cup', 0x2f8f8a, { shine: 0.8 }), lathe([[0.5, 0.2], [0.6, 0.3], [1, 0.9], [1.12, 1.7], [1.06, 1.7], [0.95, 1], [0.01, 0.4]], 32), 0, 0, 0).add(mat('chai', 0xb9713a, { shine: 0.6 }), rod(1.03, 1.03, 0.04, 28), 0, 1.5, 0).add(mat('cup', 0x2f8f8a), ring(0.42, 0.11, 8, 20), 1.3, 1.05, 0)],
    [9, 50, (b) => { for (let i = 0; i < 4; i++) b.add(woodLight, rbox(2, 0.34, 2, 0.12), 0, 0.2 + i * 0.36, 0, 0, i * 0.35); }],
    [8.8, 86, (b) => b.add(woodLight, rod(0.9, 0.9, 0.24, 24), 0, 0.15, 0).add(red, rod(0.62, 0.62, 1.5, 24), 0, 1, 0).add(woodLight, rod(0.9, 0.9, 0.24, 24), 0, 1.85, 0)],
    [-7.6, 4, (b) => b.add(yellow, rod(0.35, 0.35, 5, 6), 0, 2.6, 0, 0.1, 0, 0.25).add(woodLight, new THREE.ConeGeometry(0.35, 0.8, 6), -0.72, 5.45, 0.28, 0.1, 0, 0.25)],
    [-7.8, 56, (b) => b.add(blue, rbox(2.2, 1.1, 1.5, 0.05), 0, 0.6, 0, 0, 0.4).add(woodLight, cube(0.1, 0.1, 2), 0.4, 1.25, 0.2, 0, 0.9).add(red, ball(0.13), 1.18, 1.25, 0.82)],
  ].map(([u, s, make]) => { const g = model(make); g.position.y = u > 0 ? rightHeight(u, s) - 0.1 : leftHeight(foot(s) - u, s); propLand.add(g); return { g, u, s }; });

  // ---- Motion ----
  let now = 0, along = 0;
  const since = { horn: -99, wheelie: -99, call: -99 };
  const pulse = (name, length) => { const t = (now - since[name]) / length; return t > 0 && t < 1 ? Math.sin(t * Math.PI) : 0; };
  const place = (g, u, y, s, turn = 0) => {
    const at = inLoop(s);
    g.position.set(bendAt(at) + u, y, kit.wrap(-at, along, LOOP, AHEAD));
    g.rotation.y = turn - Math.atan(slopeAt(at));
  };
  const labels = [['Hill Chai', -5, 3.4, STALL], ['Silver Falls', -3.6, 5, FALLS], ['Old Shrine', -5.2, 3.9, SHRINE], ['Mist Top', -2.4, 2.9, TOWN]];
  const tags = labels.map(([text]) => [text, 0, 0, 0]);
  const tagPoint = new THREE.Vector3(), eye = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

  function update({ time, moved, camera }) {
    now = time;
    along = moved;
    const here = inLoop(moved), heading = Math.atan(slopeAt(here));
    for (const g of [spin, roadSpin, callSpin, propSpin]) g.rotation.y = heading;
    for (const g of [land, roadLand, callLand, propLand]) g.position.x = -bendAt(here);
    // Nothing on the hill side may stand between the camera and Spud.
    const inside = camera.x < -2.4;
    for (const { all, left, middle } of chunks) {
      const z = kit.wrap(middle, moved, LOOP, AHEAD);
      all.position.z = z - middle;
      left.visible = !(inside && Math.abs(z) < 22);
    }

    // The scooter leans into the bend. A wheelie turns it about the rear wheel.
    const lift = pulse('wheelie', 2.2) ** 0.7 * 0.62;
    rider.rotation.set(lift, 0, -curveAt(here) * 7);
    rider.position.set(0, Math.sin(lift) * 0.62, 0.62 - Math.cos(lift) * 0.62);
    for (const [w, radius] of wheels) w.rotation.x = -(moved % (Math.PI * 2 * radius)) / radius;

    for (const { g, u, s, speed, back } of traffic) {
      if (back) place(g, u, Math.sin(time * 9) * 0.012, s - speed * time, Math.PI);
      else place(g, u + Math.sin(time * 0.5) * 0.12, Math.sin(time * 11) * 0.012, moved + s + Math.sin(time * 0.35) * 1.6);
      g.rotation.z = Math.sin(time * 1.7 + s) * 0.012;
    }
    const alarm = pulse('horn', 1.6);
    for (const { g, inner, u, s, i } of goats) {
      place(g, u - alarm * 0.35, alarm * Math.abs(Math.sin(time * 13 + i)) * 0.45, s);
      inner.rotation.x = Math.max(0, Math.sin(time * 0.8 + i * 1.7)) * -0.09;
    }
    for (const { g, s, i } of sitters) place(g, 4.6, 0.72 + alarm * Math.abs(Math.sin(time * 12 + i)) * 0.3, s, Math.sin(time * 0.9 + i * 2) * 0.35);

    // The troop runs up on the parapet, keeps pace for a moment and falls back.
    const t = (now - since.call) / 7;
    callSpin.visible = t > 0 && t < 1;
    if (callSpin.visible) {
      const lead = smooth(t / 0.2) * 19 - smooth((t - 0.78) / 0.22) * 26 - 12;
      for (const { g, i } of troop) {
        const hop = Math.abs(Math.sin(time * 6 + i * 1.3));
        place(g, 4.6 + (i % 2) * 0.08, 0.72 + hop * 0.42, moved + lead + i * 1.15, 0.2 + Math.sin(time * 6 + i) * 0.2);
        g.rotation.x = (hop - 0.5) * 0.35;
      }
    }

    for (const { g, wings, i } of birds) {
      const a = time * 0.22 + i * 0.35, wide = 9 + i * 1.3;
      g.position.set(11 + Math.sin(a) * wide * 0.8, 5 + i * 0.5 + Math.sin(time * 0.6 + i) * 0.4 + alarm * 2.2, -19 + Math.cos(a) * wide);
      g.rotation.y = a - Math.PI / 2;
      wings.forEach((w, k) => { w.rotation.z = (k ? 1 : -1) * Math.sin(time * (6 + alarm * 6) + i) * 0.55; });
    }
    if (falls.map) falls.map.offset.y = (time * 1.1) % 1;
    foams.forEach((m, i) => { const k = (time * 1.3 + i * 0.37) % 1; m.scale.setScalar(0.5 + k); m.position.y = 0.1 + k * 0.4; });
    eye.set(camera.x, camera.y, camera.z);
    mists.forEach(({ m, x }, i) => {
      m.visible = !!mist.map; // with no picture it would be a flat board
      m.position.x = x + Math.sin(time * 0.12 + i * 1.9) * 3;
      m.lookAt(eye);
    });
    for (const { g, u, s } of giants) place(g, u, g.position.y, s, s);
    labels.forEach(([, u, y, s], i) => {
      tagPoint.set(bendAt(s) + u - bendAt(here), y, kit.wrap(-s, moved, LOOP, AHEAD)).applyAxisAngle(up, heading);
      tags[i].splice(1, 3, tagPoint.x, tagPoint.y, tagPoint.z);
    });
  }

  const seat = [0, 1.2, 0.2];
  return {
    world, rider, others, props, update, seat,
    wheels: [[0, -0.76], [0, 0.62]],
    lamps: [[0, 1.03, -0.75]],
    labels: tags,
    ground: { paved: true, y: 0, width: 13, length: 24 },
    base: 0x6f8d4b, // the ground under all of it, so no view shows its edge
    sky: { day: 0xc9dade, night: 0x1d2747, dayArt: 'sky-day', nightArt: 'sky-night' },
    actions: [
      { label: 'Horn', sound: 'horn', run() { since.horn = now; } },
      { label: 'Wheelie', sound: 'roar', run() { since.wheelie = now; } },
      { label: 'Call monkeys', sound: 'call', run() { since.call = now; } },
    ],
    views: {
      chase: { position: [0.75, 3.5, 5.6], target: [0.5, 1.25, -3], fov: 54 },
      side: { position: [6.3, 2.1, 0.6], target: [0, 1.05, 0.1], fov: 42 },
      // The orbit swings over the valley side, because the hill fills the other side.
      get orbit() {
        const a = Math.PI / 2 - 0.35 + Math.sin(now * 0.28 - 0.5) * 1.05;
        return { position: [Math.sin(a) * 6, 2.9, seat[2] + Math.cos(a) * 6], target: seat, fov: 45 };
      },
    },
  };
}
