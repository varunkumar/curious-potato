// A tour of Chennai's cricket ground with no match on. The chase camera is the eyes of a visitor.
// The bowl is a ring of 12 parts of 30 degrees, with its middle at the origin. Angle 0 is -z.
// One unit is about 1.7 m, so a person is 1 unit tall. Each repeated thing is one InstancedMesh.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PARTS = 12, TURN = (Math.PI * 2) / PARTS, HALF = 0.222; // HALF: half the angle of one stand
const ENTRY = 0, PAVILION = 6, CLIMB = 8; // the stand with the tunnel, the glass one, and the one that the tour climbs
const EYE = 0.88, ROPE = 16.4, WALL = 36.2; // WALL: the outer wall with the main gate
const RUN = 0.42, RISE = 0.3; // one row of seats: about 36 degrees
const AISLES = [-0.077, 0.077], AISLE = 0.019; // the angle of each aisle, and half its width
const NEAR = 320; // seats near the eye that show all their parts
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const wrapped = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export default function create({ THREE, paint, kit }) {
  const mat = (name, color, extra) => paint.material(name, { color, ...extra });
  const world = new THREE.Group(), rider = new THREE.Group(), others = new THREE.Group(), props = new THREE.Group();
  let seed = 23;
  const rand = (lo = 0, hi = 1) => { seed = (seed * 16807) % 2147483647; return lo + (seed / 2147483647) * (hi - lo); };
  const pick = (list) => list[Math.floor(rand(0, list.length - 0.001))];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const UP = V(0, 1, 0);

  // --- Geometry helpers.
  const put = (g, geometry, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = kit.mesh(g, geometry, m, x, y, z); o.rotation.set(rx, ry, rz); return o; };
  const cube = (g, w, h, d, m, x, y, z, rx, ry, rz) => put(g, new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz);
  const cyl = (g, r1, r2, h, m, x, y, z, rx, ry, rz, n = 8) => put(g, new THREE.CylinderGeometry(r1, r2, h, n), m, x, y, z, rx, ry, rz);
  const orb = (g, r, m, x, y, z, n = 8) => put(g, new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), m, x, y, z);
  const group = (parent, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); return g; };
  const lathe = (points, n) => new THREE.LatheGeometry(points.map(([a, b]) => new THREE.Vector2(a, b)), n);
  const join = (list) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));
  function flatten(g) {
    g.updateMatrixWorld(true);
    const back = g.matrixWorld.clone().invert(), sets = new Map();
    g.traverse((o) => { if (o.isMesh) sets.set(o.material, [...(sets.get(o.material) ?? []), o.geometry.clone().applyMatrix4(back.clone().multiply(o.matrixWorld))]); });
    g.clear();
    for (const [m, list] of sets) kit.mesh(g, join(list), m);
    return g;
  }
  const raw = (positions, uvs) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.computeVertexNormals();
    return g;
  };
  // A place on the ring.
  const at = (a, r, y = 0) => V(Math.sin(a) * r, y, -Math.cos(a) * r);
  // Turns lines of [radius, height] around the ring. A line that goes up or out faces the middle and the sky.
  // With a0 above a1 it faces away from the middle.
  function sweep(lines, a0, a1, n, u = 1) {
    const p = [], t = [];
    for (const line of lines) for (let k = 1; k < line.length; k++) for (let i = 0; i < n; i++) {
      const u0 = i / n, u1 = (i + 1) / n, b0 = mix(a0, a1, u0), b1 = mix(a0, a1, u1), [r0, y0] = line[k - 1], [r1, y1] = line[k];
      for (const [b, r, y, uu, v] of [[b0, r0, y0, u0, 0], [b1, r0, y0, u1, 0], [b1, r1, y1, u1, 1], [b0, r0, y0, u0, 0], [b1, r1, y1, u1, 1], [b0, r1, y1, u0, 1]]) { p.push(Math.sin(b) * r, y, -Math.cos(b) * r); t.push(uu * u, v); }
    }
    return raw(p, t);
  }
  const mapped = (g, size) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / size, p.getZ(i) / size); return g; };
  const still = (o) => { o.castShadow = false; return o; };
  const spot = new THREE.Matrix4(), turnTo = new THREE.Quaternion(), one = V(1, 1, 1);
  function many(parent, geometry, m, matrices, { shadow = false, colors = null, moves = false } = {}) {
    const o = new THREE.InstancedMesh(geometry, m, matrices.length);
    matrices.forEach((x, i) => o.setMatrixAt(i, x));
    o.castShadow = o.receiveShadow = shadow;
    o.frustumCulled = !moves;
    if (colors) tint(o, colors);
    parent.add(o);
    return o;
  }
  const place = (v, ry = 0, scale = one) => new THREE.Matrix4().compose(v, new THREE.Quaternion().setFromAxisAngle(UP, ry), scale);
  const around = (list) => list.map((k) => place(V(0, 0, 0), -k * TURN));

  // Instance colors must go away when the scene shows no paint. `probe` is white only when it does.
  const probe = mat('probe', 0xffffff), tinted = [], plain = new THREE.Color(0xffffff);
  let coloured = true;
  function tint(mesh, colors) {
    const list = colors.map((c) => (c.isColor ? c : new THREE.Color(c)));
    tinted.push([mesh, list]);
    list.forEach((c, i) => mesh.setColorAt(i, c));
  }
  function recolour() {
    const now = probe.color.r > 0.99;
    if (now === coloured) return false;
    coloured = now;
    for (const [mesh, list] of tinted) { list.forEach((c, i) => mesh.setColorAt(i, now ? c : plain)); mesh.instanceColor.needsUpdate = true; }
    return true;
  }

  const cloth = mat('cloth', 0xffffff), white = mat('white', 0xf7f5ee, { shine: 0.4 }), steel = mat('steel', 0xe3e8eb, { shine: 0.55, glow: 0.12 }), dark = mat('dark', 0x33363b), black = mat('black', 0x17171a, { shine: 0.4 });
  const concrete = mat('concrete', 0xd9d5ca, { map: 'concrete', glow: 0.12 }), tread = mat('tread', 0xa39e92, { glow: 0.08 }), riser = mat('riser', 0x817c72, { glow: 0.06 }), aisle = mat('aisle', 0xd8d3c6, { glow: 0.1 });
  const yellow = mat('yellow', 0xffcf14, { glow: 0.1 }), blue = mat('blue', 0x1c4fa3), red = mat('red', 0xc9302a), wood = mat('wood', 0xb98a56), lampOn = mat('lampOn', 0xfff3cf, { glow: 1.6 });
  const paving = mat('paving', 0xbfb19a, { map: 'paving' }), seatMat = mat('seat', 0xffffff, { shine: 0.45, glow: 0.12 });
  seatMat.side = THREE.DoubleSide; // a far seat is two thin sheets

  // --- The ground.
  still(put(world, mapped(new THREE.CircleGeometry(18.1, 72).rotateX(-Math.PI / 2), 5), mat('grass', 0x55903a, { map: 'grass', glow: 0.12, shine: 0.08 })));
  still(put(world, mapped(sweep([[[17.95, -0.01], [WALL + 6, -0.01]]], 0, Math.PI * 2, 60), 1.7), paving));
  still(put(world, sweep([[[WALL + 6, -0.02], [66, -0.02]]], 0, Math.PI * 2, 60), mat('road', 0x6f6c69)));
  still(put(world, new THREE.PlaneGeometry(3, 13.4).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), mat('pitch', 0xcdb27e, { map: 'pitch', glow: 0.1, shine: 0.05 }), 0, 0.018, 0));
  const chalk = [];
  const line = (w, d, x, z) => chalk.push(new THREE.PlaneGeometry(d, w).rotateX(-Math.PI / 2).translate(z, 0.034, x));
  for (const s of [-1, 1]) { line(2.6, 0.06, 0, s * 4); line(2.1, 0.05, 0, s * 5.2); for (const x of [-0.9, 0.9]) line(0.05, 1.5, x, s * 4.7); }
  still(put(world, join(chalk), white));

  // All thin steel: rails, masts, cables, frames and tower legs are one mesh.
  const bars = [];
  const bar = (from, to, r) => { const d = to.clone().sub(from), long = d.length(); bars.push(new THREE.Matrix4().compose(from.clone().addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), V(r, long, r))); };

  // The tour opens the rope and the boards in three places: the tunnel and the two aisles that it climbs.
  const OPEN = [[ENTRY * TURN, 0.088], ...AISLES.map((a) => [CLIMB * TURN + a, 0.03])];
  const closed = (a, more = 0) => OPEN.every(([b, w]) => Math.abs(wrapped(a - b)) > w + more);
  const cushions = Array.from({ length: 92 }, (_, i) => (i / 92) * Math.PI * 2).filter((a) => closed(a, 0.03));
  many(world, new THREE.CylinderGeometry(0.11, 0.13, 1.1, 5, 1, true).rotateZ(Math.PI / 2), cloth, cushions.map((a) => place(at(a, ROPE, 0.1), -a)), { colors: cushions.map((_, i) => (i % 4 === 3 ? 0x1c4fa3 : i % 2 ? 0xffffff : 0xffcf14)) });
  const boards = [], boardTops = [];
  OPEN.forEach(([a, w], i) => {
    const [b, v] = OPEN[i + 1] ?? [Math.PI * 2, OPEN[0][1]], from = a + w, to = b - v, n = Math.ceil((to - from) * 9);
    boards.push(sweep([[[17.8, 0], [17.9, 0.62]]], from, to, n, ((to - from) / (Math.PI * 2)) * 7));
    boardTops.push(sweep([[[17.9, 0.62], [18.08, 0.6]]], from, to, n), sweep([[[18.08, 0], [18.08, 0.6]]], to, from, n));
  });
  still(put(world, join(boards), mat('boards', 0xffd21a, { map: 'boards', glow: 0.6, shine: 0.4 })));
  still(put(world, join(boardTops), dark));

  // The pitch is roped off. Two covers and a roller stand beside it.
  const ropeAt = [[-7.6, -2.5], [-3.8, -2.5], [0, -2.5], [3.8, -2.5], [7.6, -2.5], [7.6, 2.5], [3.8, 2.5], [0, 2.5], [-3.8, 2.5], [-7.6, 2.5]];
  ropeAt.forEach(([x, z], i) => {
    const [nx, nz] = ropeAt[(i + 1) % ropeAt.length], sag = V((x + nx) / 2, 0.42, (z + nz) / 2);
    bar(V(x, 0, z), V(x, 0.62, z), 0.03);
    bar(V(x, 0.58, z), sag, 0.014); bar(sag, V(nx, 0.58, nz), 0.014);
  });
  const care = group(world);
  for (const z of [-3.6, 3.6]) { cyl(care, 0.3, 0.3, 4.4, blue, z * 0.5, 0.3, z, 0, 0, Math.PI / 2, 14); cyl(care, 0.31, 0.31, 0.12, yellow, z * 0.5 + 1.5, 0.3, z, 0, 0, Math.PI / 2, 14); }
  cyl(care, 0.42, 0.42, 1, mat('iron', 0x5d6a5a, { shine: 0.5 }), 9.4, 0.42, 1.2, Math.PI / 2, 0, 0, 18);
  for (const s of [-1, 1]) cube(care, 1.2, 0.05, 0.05, yellow, 9.9, 0.62, 1.2 + s * 0.55, 0, 0, 0.4);
  cube(care, 0.05, 0.05, 1.15, yellow, 10.45, 0.86, 1.2);
  flatten(care);

  // --- The stands. Each row has the radius and the height of its floor.
  const rowsOf = (r, y, n) => Array.from({ length: n }, (_, i) => ({ r: r + i * RUN, y: y + i * RISE }));
  const LOW = rowsOf(19.3, 1.2, 11), HIGH = rowsOf(23.8, 6.1, 12), PLOW = rowsOf(19.3, 1.2, 7), PHIGH = rowsOf(24.6, 8.1, 7), TALL = rowsOf(19.3, 1.2, 23);
  const all = Array.from({ length: PARTS }, (_, i) => i), CUT = 1.45, DOOR = 2.5; // half the width, and the height, of the tunnel
  const tiersOf = (k) => (k === PAVILION ? [PLOW, PHIGH] : k === CLIMB ? [TALL] : [LOW, HIGH]);
  // The parts of a row that have a floor. The tunnel takes the middle of the low rows.
  const spans = (cut, r, y) => (cut && y < DOOR + 0.3 ? [[-HALF, -CUT / r], [CUT / r, HALF]] : [[-HALF, HALF]]);
  const over = (cut, y, line_, n, u, away) => spans(cut, line_[0][0], y).map(([a, b]) => sweep([line_], away ? b : a, away ? a : b, Math.max(1, Math.round((n * (b - a)) / HALF / 2)), (u * (b - a)) / HALF / 2));
  const side = (outline, a, back, u = 5) => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(outline.map(([r, y]) => new THREE.Vector2(r, y))));
    if (back) { const i = g.index.array; for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]]; g.computeVertexNormals(); }
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / u, uv.getY(i) / 4);
    return g.rotateY(Math.PI / 2 - a);
  };
  function stand(list, tiers, walls, outline, top, cut = false) {
    const spots = around(list), rows = tiers.flat();
    many(world, join(tiers.flatMap((t) => t.slice(1).flatMap(({ r, y }, i) => over(cut, y - RISE, [[r, t[i].y], [r, y]], 4, 5)))), riser, spots);
    many(world, join(rows.flatMap(({ r, y }) => over(cut, y, [[r, y], [r + RUN, y]], 4, 1))), tread, spots);
    // Two steps for each row, as in a real stand.
    many(world, join(AISLES.flatMap((a) => rows.map(({ r, y }) => sweep([[[r - RUN / 2, y - RISE], [r - RUN / 2, y - RISE / 2], [r - 0.06, y - RISE / 2], [r - 0.06, y + 0.012], [r + RUN / 2, y + 0.012]]], a - AISLE * 0.8, a + AISLE * 0.8, 1)))), aisle, spots);
    many(world, join([...walls.flatMap((w) => over(cut, w[0][1], w, 5, 3)), side(outline, -HALF, false), side(outline, HALF, true), side(outline, -HALF + 0.004, true), side(outline, HALF - 0.004, false)]), concrete, spots);
    many(world, join([...over(cut, 0, [[29.4, 0], [29.4, cut ? DOOR + 0.1 : top]], 5, 1, true), ...(cut ? [sweep([[[29.4, DOOR + 0.1], [29.4, top]]], HALF, -HALF, 5)] : [])]), mat('facade', 0xddd8cb, { map: 'facade', glow: 0.4 }), spots);
  }
  const FRONT = [[19, 0], [19, 1.62], [19.12, 1.62], [19.12, 1.2], [19.3, 1.2]];
  const TWO = [FRONT, [[24.3, 5.3], [23.4, 5.3]], [[23.4, 5.3], [23.4, 6.5], [23.52, 6.5], [23.52, 6.1], [23.8, 6.1]], [[28.84, 9.4], [28.84, 10.4], [29.4, 10.4]]];
  const twoSide = [[19, 0], [19, 1.7], [23.9, 4.9], [24.3, 5.3], [23.4, 5.3], [23.4, 6.6], [28.9, 10.5], [29.4, 10.5], [29.4, 0]];
  const plainOnes = all.filter((k) => ![ENTRY, PAVILION, CLIMB].includes(k));
  stand(plainOnes, [LOW, HIGH], TWO, twoSide, 10.4);
  stand([ENTRY], [LOW, HIGH], TWO, twoSide, 10.4, true);
  stand([PAVILION], [PLOW, PHIGH], [FRONT, [[22.24, 3], [22.24, 3.5]], [[22.6, 5.25], [21.9, 5.25], [21.9, 5.6], [22.6, 5.6]], [[22.6, 7.4], [21.9, 7.4], [21.9, 7.75], [24.2, 7.75], [24.2, 8.5], [24.32, 8.5], [24.32, 8.1], [24.6, 8.1]], [[27.54, 9.9], [27.54, 10.7], [29.4, 10.7]]],
    [[19, 0], [19, 1.7], [22.3, 3.9], [21.9, 5.2], [21.9, 7.8], [24.2, 8.6], [27.6, 11], [29.4, 11], [29.4, 0]], 10.7);
  stand([CLIMB], [TALL], [[[28.96, 7.8], [28.96, 8.7], [29.4, 8.7]]], [[19, 0], [19, 1.7], [28.6, 8.4], [28.9, 8.8], [29.4, 8.8], [29.4, 0]], 8.7);
  many(world, sweep([[[23.92, 4.2], [24.25, 4.2], [24.25, 5.4]]], -HALF, HALF, 4, 6), mat('concourse', 0x4a4740, { glow: 0.3 }), around([ENTRY, ...plainOnes]));
  const pav = around([PAVILION]);
  many(world, sweep([[[22.6, 3.5], [22.6, 5.3]], [[22.6, 5.6], [22.6, 7.45]]], -HALF, HALF, 6, 5), mat('glass', 0x6b8d99, { map: 'glass', glow: 1, shine: 0.7 }), pav);

  // The front wall of the climb stand has a door for each aisle, with steps from the grass.
  const climb = group(world, 0, 0, 0, -CLIMB * TURN), doors = [-HALF, ...AISLES.flatMap((a) => [a - AISLE, a + AISLE]), HALF];
  for (let i = 0; i < 6; i += 2) put(climb, sweep([FRONT], doors[i], doors[i + 1], 2, 1), concrete);
  for (const a of AISLES) for (let i = 0; i < 6; i++) { const r = 18.12 + i * 0.2, v = at(a, (r + 19.32) / 2, 0.1 + i * 0.1); cube(climb, 0.78, 0.2 * (i + 1), 19.32 - r, i % 2 ? concrete : aisle, v.x, v.y, v.z, 0, -a); }
  put(climb, join(AISLES.flatMap((a) => TALL.map(({ r, y }) => sweep([[[r - 0.21, y - 0.142], [r - 0.17, y - 0.142]], [[r - 0.058, y + 0.02], [r - 0.018, y + 0.02]]], a - AISLE * 0.8, a + AISLE * 0.8, 1)))), yellow); // step edges
  flatten(climb);
  const C = CLIMB * TURN;
  for (const a of AISLES) for (const s of [-1, 1]) {
    const b = C + a + s * AISLE * 0.95;
    bar(at(b, 18.1, 0.6), at(b, 19.3, 1.85), 0.022); bar(at(b, 18.1, 0), at(b, 18.1, 0.6), 0.022);
    for (let i = 0; i < 6; i++) { const r = 19.6 + i * 1.5, y = 1.2 + ((r - 19.3) / RUN) * RISE; if (s < 0) { bar(at(b, r, y), at(b, r, y + 0.62), 0.02); bar(at(b, r, y + 0.62), at(b, r + 0.95, y + 0.62 + (0.95 / RUN) * RISE), 0.022); bar(at(b, r + 0.95, y + 0.6), at(b, r + 0.95, y + 1.3), 0.02); } }
  }

  // --- The tunnel under the entry stand, straight along -z.
  const deep = -(19 + 29.4) / 2, long = 29.4 - 21.4, tunnel = group(world, 0, 0, deep), tunnelWall = mat('tunnel', 0xcfcabd, { map: 'tunnel', glow: 0.35 });
  const mid = -(29.4 + 21.4) / 2 - deep, first = LOW.find(({ y }) => y >= DOOR + 0.3);
  for (const s of [-1, 1]) {
    put(tunnel, new THREE.PlaneGeometry(long, DOOR), tunnelWall, s * 1.305, DOOR / 2, mid, 0, -s * Math.PI / 2);
    cube(tunnel, 0.1, 0.1, long, steel, s * 1.2, 0.72, mid);
    for (let i = 0; i < 4; i++) cube(tunnel, 0.1, 0.05, 0.05, steel, s * 1.27, 0.72, mid - 3 + i * 2);
    // The open part, between the low rows.
    const cheek = new THREE.ExtrudeGeometry(new THREE.Shape([[18.95, 0], [18.95, 1.75], [first.r, first.y + 0.55], [first.r, 0]].map(([r, y]) => new THREE.Vector2(r, y))), { depth: 0.14, bevelEnabled: false }).translate(0, 0, s > 0 ? 1.32 : -1.46).rotateY(Math.PI / 2);
    put(tunnel, cheek, mat('cheek', 0xe4dfd2, { glow: 0.12 }), 0, 0, -deep);
    bar(V(s * 1.39, 1.95, -18.95), V(s * 1.39, first.y + 0.75, -first.r), 0.025);
  }
  cube(tunnel, 2.64, 0.12, long, mat('ceiling', 0x8d8a82, { glow: 0.2 }), 0, DOOR + 0.06, mid);
  still(put(tunnel, new THREE.PlaneGeometry(2.64, 16).rotateX(-Math.PI / 2), mat('tunnelFloor', 0x8e8b86, { shine: 0.5 }), 0, 0.012, mid));
  for (const s of [-1, 1]) still(put(tunnel, new THREE.PlaneGeometry(0.09, 16).rotateX(-Math.PI / 2), yellow, s * 0.95, 0.02, mid));
  for (let i = 0; i < 5; i++) { cube(tunnel, 1.1, 0.05, 0.16, lampOn, 0, DOOR - 0.03, mid - 3.2 + i * 1.6); cube(tunnel, 1.2, 0.03, 0.26, steel, 0, DOOR - 0.005, mid - 3.2 + i * 1.6); }
  cube(tunnel, 2.95, 1.1, 0.14, concrete, 0, DOOR + 0.55, -first.r - deep);
  flatten(tunnel);
  const wayGeo = new THREE.PlaneGeometry(1.7, 0.42);
  put(world, wayGeo, mat('way', 0xffd21a, { map: 'way', glow: 0.9 }), 0, 2.16, -27.6, 0, Math.PI);
  for (const s of [-1, 1]) bar(V(s * 0.7, 2.36, -27.59), V(s * 0.7, 2.5, -27.59), 0.015);

  // Gate signs: outside on each stand, over its front rail and on the lintel of the tunnel. The picture has 12 cells.
  const cell = (k, w, v, ry) => { const g = new THREE.PlaneGeometry(w, w / 2), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, ((k % 4) + uv.getX(i)) / 4, (2 - Math.floor(k / 4) + uv.getY(i)) / 3); return g.rotateY(ry).translate(v.x, v.y, v.z); };
  put(world, join([...all.map((k) => cell(k, 1.7, at(k * TURN, 29.5, 3.3), Math.PI - k * TURN)), ...all.filter((k) => k !== ENTRY && k !== PAVILION).map((k) => cell(k, 0.95, at(k * TURN, 18.96, 0.98), -k * TURN)), cell(ENTRY, 1.5, V(0, 3.05, -first.r + 0.09), 0)]), mat('gates', 0x15408f, { map: 'gates', glow: 0.5 }));

  // --- The seats. A far seat is two sheets. The seats near the eye get a curved shell, a pan and a bracket.
  const seatSpots = [], seatColors = [], seatAt = [];
  for (const k of all) for (const [tier, rows] of tiersOf(k).entries()) rows.forEach(({ r, y }, row) => {
    if (k === CLIMB && row > rows.length - 3) return; // a walkway at the top
    const n = Math.floor(((HALF * 2 - 0.015) * r) / 0.325), dim = 1 - 0.3 * clamp((y - 5) / 5); // darker below the roof
    for (let i = 0; i < n; i++) {
      const b = ((i + 0.5) / n - 0.5) * (HALF * 2 - 0.015);
      if (AISLES.some((x) => Math.abs(b - x) < AISLE + 0.006) || (k === ENTRY && y < DOOR + 0.3 && Math.abs(b) * r < CUT + 0.2)) continue;
      const a = k * TURN + b, wave = (row + Math.round(Math.abs(b) * 46) + tier * 3) % 9;
      seatSpots.push(place(at(a, r + 0.23, y), -a));
      seatAt.push(at(a, r + 0.23, y));
      seatColors.push(new THREE.Color(wave < 2 ? 0x1f58b8 : wave === 2 ? 0xf3efe2 : 0xf7c313).multiplyScalar(dim * rand(0.9, 1.04)));
    }
  });
  const sheets = join([new THREE.PlaneGeometry(0.26, 0.25).rotateX(-0.14).translate(0, 0.31, -0.09), new THREE.PlaneGeometry(0.26, 0.2).rotateX(-Math.PI / 2 + 0.05).translate(0, 0.17, 0.02)]);
  many(world, sheets, seatMat, seatSpots, { colors: seatColors });
  const shell = (() => {
    const back = new THREE.BoxGeometry(0.29, 0.28, 0.03, 3, 1, 1), p = back.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setX(i, x * (y > 0.1 ? 0.86 : 1)); p.setZ(i, p.getZ(i) + x * x * 2.2 - (y > 0 ? y * 0.2 : 0)); }
    back.computeVertexNormals();
    const pan = new THREE.BoxGeometry(0.28, 0.035, 0.23), q = pan.attributes.position;
    for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + Math.abs(q.getX(i)) * 0.12 - (q.getZ(i) > 0.1 ? 0.018 : 0));
    pan.computeVertexNormals();
    return join([back.translate(0, 0.32, -0.1), pan.translate(0, 0.17, 0.02), new THREE.BoxGeometry(0.05, 0.17, 0.05).translate(0, 0.08, -0.07)]);
  })();
  const closeSeats = many(world, shell, seatMat, seatSpots.slice(0, NEAR), { shadow: true, moves: true });
  closeSeats.setColorAt(0, plain);
  const lastEye = V(0, -99, 0);
  function dress(eye, force) {
    if (!force && lastEye.distanceToSquared(eye) < 0.2) return;
    lastEye.copy(eye);
    const near = [];
    for (let i = 0; i < seatAt.length; i++) { const d = seatAt[i].distanceToSquared(eye); if (d < 42) near.push([d, i]); }
    near.sort((a, b) => a[0] - b[0]);
    const n = closeSeats.count = Math.min(NEAR, near.length);
    for (let i = 0; i < n; i++) { closeSeats.setMatrixAt(i, seatSpots[near[i][1]]); closeSeats.setColorAt(i, coloured ? seatColors[near[i][1]] : plain); }
    closeSeats.instanceMatrix.needsUpdate = closeSeats.instanceColor.needsUpdate = true;
  }

  // --- Tensile roofs: four pointed cones over each stand, each with its own round, scalloped rim.
  // Two slim masts stick up from them. The light comes through the cloth.
  const CONES = 4, WIDE = HALF / CONES, PEAK = [28.6, 16.4], EDGE = 12.8;
  const cone = (() => {
    const p = [], uv = [], index = [], N = 16, rings = [0.045, 0.2, 0.5, 1];
    for (const t of rings) for (let i = 0; i <= N; i++) {
      const f = (i / N) * Math.PI * 2, c = Math.cos(f), s = Math.sin(f);
      const k = i % 2 ? 1 - 0.09 * t : 1; // the cloth pulls in between the cables
      const v = at(c * k * t * WIDE * 1.04, PEAK[0] - s * k * t * 3.9, mix(EDGE + (i % 2) * 0.22 * t, PEAK[1], (1 - t) ** 1.7));
      p.push(v.x, v.y, v.z); uv.push((i / N) * 4, 1 - t);
    }
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) { const q = j * (N + 1) + i, w = q + N + 1; index.push(q, w, q + 1, q + 1, w, w + 1); }
    const flip = () => index.flatMap((_, i) => (i % 3 ? [] : [index[i], index[i + 2], index[i + 1]]));
    const g = raw(p, uv);
    g.setIndex(index);
    g.computeVertexNormals();
    if (g.attributes.normal.getY(20) < 0) { g.setIndex(flip()); g.computeVertexNormals(); }
    // The same normals on both faces: seen from below, the cloth is as light as from above.
    g.setIndex([...index, ...flip()]);
    return g;
  })();
  const peaks = all.flatMap((k) => Array.from({ length: CONES }, (_, i) => k * TURN + (i * 2 - CONES + 1) * WIDE));
  many(world, cone, mat('membrane', 0xf6f6f2, { map: 'membrane', glow: 0.16, shine: 0.2 }), peaks.map((a) => place(V(0, 0, 0), -a)));
  for (const a of peaks) bar(at(a, 30, 8), at(a, PEAK[0], PEAK[1]), 0.09); // the post under each peak
  for (const k of all) {
    for (const s of [-1, 1]) {
      const a = k * TURN + s * WIDE, tip = at(a, PEAK[0], PEAK[1] + 2.4); // the two masts
      bar(at(a, PEAK[0], PEAK[1]), tip, 0.07);
      bar(tip, at(k * TURN + s * HALF, 24.8, EDGE), 0.022);
      bar(tip, at(k * TURN, 24.8, EDGE), 0.022);
      if (Math.abs(wrapped(a)) > 0.05) bar(tip, at(a, 33.6, 0), 0.03); // no cable in front of the tunnel
      const b = k * TURN + s * HALF, foot = at(b, 29.2, 8.6);
      bar(foot, at(b, 24.8, EDGE), 0.09); bar(foot, at(b, 31, EDGE), 0.09);
    }
  }
  // Front rails, with a gap at the tunnel and at the doors of the climb stand.
  for (const k of all) for (const [r, y] of [[19.06, 1.86], ...(k === CLIMB ? [] : [k === PAVILION ? [21.95, 6.3] : [23.46, 6.78]])]) {
    const cuts = r > 20 ? [-HALF, 0, HALF] : k === CLIMB ? doors : k === ENTRY ? [-HALF, -CUT / r, CUT / r, HALF] : [-HALF, 0, 0, HALF];
    for (let i = 0; i < cuts.length - 1; i += r > 20 ? 1 : 2) for (let j = 0; j < 3; j++) { const a = k * TURN + mix(cuts[i], cuts[i + 1], j / 3), b = k * TURN + mix(cuts[i], cuts[i + 1], (j + 1) / 3); bar(at(a, r, y), at(b, r, y), 0.025); bar(at(a, r, y - 0.26), at(a, r, y), 0.02); }
  }

  // --- Floodlight towers behind six of the gaps.
  const lampAt = [], heads = [], TOWERS = [0.5, 2.5, 4.5, 6.5, 8.5, 10.5].map((k) => k * TURN);
  for (const a of TOWERS) {
    const foot = at(a, 33), high = 20.5;
    const corner = (i, y) => { const w = mix(1.1, 0.42, y / high), t = i * (Math.PI / 2) + Math.PI / 4 - a; return V(foot.x + Math.cos(t) * w, y, foot.z + Math.sin(t) * w); };
    for (let i = 0; i < 4; i++) { bar(corner(i, 0), corner(i, high), 0.1); for (let y = 0; y < 7; y++) bar(corner(i, (y * high) / 7), corner(i + 1, ((y + 1) * high) / 7), 0.045); }
    const face = new THREE.Matrix4().compose(at(a, 32.6, 22.3), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, -a, 0, 'YXZ')), one);
    heads.push(face);
    for (let i = 0; i < 10; i++) for (let j = 0; j < 7; j++) lampAt.push(face.clone().multiply(new THREE.Matrix4().makeTranslation((i - 4.5) * 0.54, (j - 3) * 0.6, 0.17)));
  }
  many(world, new THREE.BoxGeometry(5.7, 4.5, 0.25), dark, heads);
  many(world, new THREE.PlaneGeometry(0.4, 0.4), mat('lamp', 0xfffbe8, { glow: 3, shine: 0.8 }), lampAt);

  // --- Two big screens over gaps, sight screens at both ends of the pitch, and two dugouts.
  for (const a of [TURN * 3.5, TURN * 9.5]) {
    const board = group(world); board.position.copy(at(a, 23.2, 9.1)); board.rotation.y = -a;
    cube(board, 5.7, 3.4, 0.5, dark, 0, 0, -0.27);
    put(board, new THREE.PlaneGeometry(5.3, 2.98), mat('screen', 0x17479b, { map: 'screen', glow: 1.1, shine: 0.6 }), 0, 0, 0.01);
    for (const s of [-1, 1]) { cube(board, 0.12, 3.5, 0.62, steel, s * 2.85, 0, -0.25); cyl(board, 0.13, 0.17, 7.6, steel, s * 0.5, -5.4, -0.5); cube(board, 5.8, 0.12, 0.62, steel, 0, s * 1.72, -0.25); }
    flatten(board);
  }
  for (const a of [Math.PI / 2, -Math.PI / 2]) {
    const s = group(world); s.position.copy(at(a, 17.3)); s.rotation.y = -a;
    for (let i = 0; i < 7; i++) cube(s, 4.2, 0.29, 0.07, white, 0, 0.45 + i * 0.31, 0);
    for (const x of [-1.9, 0, 1.9]) { cube(s, 0.1, 2.4, 0.1, steel, x, 1.2, -0.1); cyl(s, 0.16, 0.16, 0.09, black, x, 0.16, 0.08, Math.PI / 2, 0, 0, 10); }
    flatten(s);
  }
  for (const a of [Math.PI - 0.3, Math.PI + 0.3]) {
    const g = group(world); g.position.copy(at(a, 17.15)); g.rotation.y = -a;
    cube(g, 4.3, 0.08, 1.1, concrete, 0, 0.04, 0);
    for (let i = 0; i < 9; i++) { cube(g, 0.38, 0.07, 0.36, blue, (i - 4) * 0.45, 0.36, -0.1); cube(g, 0.38, 0.42, 0.06, blue, (i - 4) * 0.45, 0.6, -0.3, -0.15); }
    cube(g, 4.1, 0.05, 0.05, steel, 0, 0.3, -0.1);
    for (const x of [-2.1, 0, 2.1]) { cube(g, 0.07, 1.6, 0.07, steel, x, 0.8, -0.5); cube(g, 0.07, 0.07, 1.3, steel, x, 1.62, 0.1, 0.12); }
    cube(g, 4.3, 0.1, 0.07, yellow, 0, 1.55, 0.72);
    flatten(g);
    still(put(g, new THREE.BoxGeometry(4.3, 0.04, 1.3), mat('shield', 0xcfe6ee, { opacity: 0.45, shine: 0.8 }), 0, 1.67, 0.1, 0.12));
  }

  // --- Outside: the main gate, the wall, booths, trees and the city.
  const gate = group(world, 0, 0, -WALL), iron = mat('gateIron', 0x2c4f7c, { shine: 0.5 });
  for (const s of [-1, 1]) {
    cube(gate, 1.1, 4.4, 1.1, concrete, s * 2.9, 2.2, 0); cube(gate, 1.3, 0.22, 1.3, yellow, s * 2.9, 4.5, 0); cube(gate, 1.24, 0.5, 1.24, blue, s * 2.9, 0.25, 0);
    // The iron gate stands open against the inside.
    const leaf = group(gate, s * 2.3, 0, 0.55, s * 0.12);
    for (let i = 0; i < 10; i++) cyl(leaf, 0.022, 0.022, 2.4, iron, 0, 1.3, 0.1 + i * 0.21, 0, 0, 0, 5);
    for (const y of [0.15, 1.2, 2.45]) cube(leaf, 0.06, 0.08, 2.1, iron, 0, y, 1.05);
    // Ticket booths, with a window that faces the road.
    const booth = group(gate, s * 5.2, 0, -0.5);
    cube(booth, 2.5, 2.3, 1.7, mat('booth', 0xf0c43a), 0, 1.15, 0); cube(booth, 2.9, 0.14, 2.3, white, 0, 2.38, -0.15); cube(booth, 2.52, 0.4, 1.72, blue, 0, 0.2, 0);
    for (const x of [-0.6, 0.6]) { cube(booth, 0.8, 0.8, 0.06, dark, x, 1.35, -0.86); cube(booth, 0.95, 0.06, 0.35, wood, x, 0.92, -0.98); for (let i = 0; i < 4; i++) cube(booth, 0.03, 0.8, 0.03, steel, x - 0.3 + i * 0.2, 1.35, -0.9); }
    // Turnstiles on both sides of the open lane, and queue rails.
    for (const x of [1.15, 1.95]) { cube(gate, 0.24, 0.75, 0.8, steel, s * x, 0.38, 3); cube(gate, 0.26, 0.06, 0.82, blue, s * x, 0.78, 3); }
    for (let i = 0; i < 3; i++) cyl(gate, 0.02, 0.02, 0.5, steel, s * 1.55, 0.6 - Math.abs(i - 1) * 0.12, 3 + (i - 1) * 0.12, 0, 0, Math.PI / 2, 5);
    for (let i = 0; i < 4; i++) { bar(V(s * 1.7, 0, -WALL - 1.2 - i * 1.2), V(s * 1.7, 0.6, -WALL - 1.2 - i * 1.2), 0.025); if (i) for (const y of [0.3, 0.58]) bar(V(s * 1.7, y, -WALL - i * 1.2), V(s * 1.7, y, -WALL - 1.2 - i * 1.2), 0.018); }
  }
  cube(gate, 7, 0.9, 0.5, blue, 0, 4, 0); cube(gate, 7.2, 0.12, 0.7, white, 0, 4.5, 0);
  flatten(gate);
  for (const [z, turn] of [[-0.27, Math.PI], [0.27, 0]]) still(put(world, new THREE.PlaneGeometry(5.1, 0.8), mat('arch', 0x15408f, { map: 'arch', glow: 0.7 }), 0, 4, -WALL + z, 0, turn));
  // A small roof of the same cloth over the gate.
  for (const s of [-1, 1]) { const g = new THREE.ConeGeometry(2.1, 1.5, 4, 1, true).rotateY(Math.PI / 4); still(put(world, g, white, s * 1.55, 5.7, -WALL)); bar(V(s * 1.55, 4.5, -WALL), V(s * 1.55, 6.8, -WALL), 0.05); }
  const from = 6.6 / WALL, to = Math.PI * 2 - from;
  still(put(world, join([sweep([[[WALL, 0], [WALL, 1.5], [WALL + 0.2, 1.5]]], from, to, 56, 34), sweep([[[WALL + 0.2, 0], [WALL + 0.2, 1.5]]], to, from, 56, 34)]), concrete));
  for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1, a = s * (from + Math.floor(i / 2) * 0.016); bar(at(a, WALL + 0.1, 1.5), at(a, WALL + 0.1, 2.2), 0.02); if (i > 1) bar(at(a, WALL + 0.1, 2.1), at(a - s * 0.016, WALL + 0.1, 2.1), 0.018); }

  // City blocks. The road before the gate stays free.
  const blocks = Array.from({ length: 46 }, (_, i) => { const a = ((i + rand(-0.3, 0.3)) / 46) * Math.PI * 2, free = Math.abs(wrapped(a)) < 0.34, h = rand(6, 13); return place(at(a, free ? rand(58, 62) : rand(47, 53), h / 2), -a, V(rand(4, 7), h, 4)); });
  many(world, new THREE.BoxGeometry(1, 1, 1), mat('city', 0xe2d9c8, { map: 'city', glow: 0.5 }), blocks, { colors: blocks.map(() => pick([0xffffff, 0xf3d9b8, 0xd5e3ea, 0xf0c9b4, 0xe8e6c8])) });
  const crowns = [], greens = [];
  for (let i = 0; i < 30; i++) {
    const a = ((i + 0.5 + rand(-0.3, 0.3)) / 30) * Math.PI * 2, close = Math.abs(wrapped(a)) < 0.5, foot = at(a, close ? rand(39.6, 41) : rand(38.5, 43)), h = rand(2.8, 4);
    bar(foot, V(foot.x, h, foot.z), 0.15);
    for (let j = 0; j < (close ? 5 : 2); j++) { crowns.push(place(V(foot.x + rand(-0.9, 0.9), h + rand(-0.2, 1), foot.z + rand(-0.9, 0.9)), rand(0, 6), V(rand(0.9, 1.6), rand(0.7, 1.2), rand(0.9, 1.6)))); greens.push(pick([0x4b7f37, 0x5d9440, 0x3d6d33])); }
  }
  many(world, new THREE.IcosahedronGeometry(1, 0), cloth, crowns, { colors: greens });
  // Palms beside the gate.
  const fronds = [];
  for (const [x, z] of [[-7.6, -39.4], [7.8, -39.8], [-5.2, -33.4], [5.4, -33.2]]) {
    const h = rand(5, 6.4); bar(V(x, 0, z), V(x + 0.3, h, z), 0.13);
    for (let i = 0; i < 9; i++) { const a = i * 0.698, m = new THREE.Matrix4().compose(V(x + 0.3 + Math.sin(a) * 0.95, h - 0.12, z + Math.cos(a) * 0.95), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, a, 0, 'YXZ')), V(0.24, 0.05, 1.15)); fronds.push(m); }
  }
  many(world, new THREE.OctahedronGeometry(1), mat('leaf', 0x4b7f37), fronds);
  // Two yellow auto rickshaws wait on the road.
  for (const [x, z, turn] of [[-5.6, -44.6, 1.3], [6.4, -45.6, -1.9]]) {
    const g = group(world, x, 0, z, turn);
    cube(g, 0.85, 0.5, 1.5, yellow, 0, 0.5, 0); cube(g, 0.6, 0.55, 0.4, yellow, 0, 0.5, -0.9, 0.3); cube(g, 0.9, 0.12, 1.45, yellow, 0, 1.3, 0.02); cube(g, 0.84, 0.55, 0.05, black, 0, 1, 0.72); cube(g, 0.7, 0.42, 0.03, mat('pane', 0xa9c8d4, { shine: 0.8 }), 0, 1.02, -0.72, 0.25); cube(g, 0.75, 0.2, 0.45, dark, 0, 0.8, 0.35);
    for (const s of [-1, 1]) { cube(g, 0.05, 0.6, 0.05, black, s * 0.38, 1, -0.6); cyl(g, 0.2, 0.2, 0.12, black, s * 0.38, 0.2, 0.5, 0, 0, Math.PI / 2, 12); }
    cyl(g, 0.2, 0.2, 0.12, black, 0, 0.2, -0.95, 0, 0, Math.PI / 2, 12); orb(g, 0.08, lampOn, 0, 0.62, -1.12, 8);
    flatten(g);
  }
  many(world, new THREE.CylinderGeometry(1, 1, 1, 3, 1, true), steel, bars);

  // --- A few visitors in the seats, with flags. This layer can be off.
  const guests = seatAt.map((v, i) => i).filter((i) => rand() < 0.0095 && seatAt[i].distanceTo(at(C, 24, 4)) > 9);
  const sit = guests.map((i) => seatSpots[i].clone());
  const TORSO = join([new THREE.CapsuleGeometry(0.1, 0.18, 1, 6).scale(1.2, 1, 0.8).translate(0, 0.36, 0.02), ...[-1, 1].map((s) => new THREE.CapsuleGeometry(0.03, 0.2, 1, 4).rotateX(-0.9).translate(s * 0.13, 0.36, 0.1))]);
  const HEAD = new THREE.SphereGeometry(0.085, 7, 5).translate(0, 0.66, 0.03);
  const LOWER = join([new THREE.SphereGeometry(0.093, 6, 3, 0, 6.2832, 0, 1.7).rotateX(-0.6).translate(0, 0.67, 0.02), ...[-1, 1].flatMap((s) => [new THREE.BoxGeometry(0.09, 0.08, 0.26).translate(s * 0.06, 0.22, 0.14), new THREE.BoxGeometry(0.08, 0.2, 0.08).translate(s * 0.06, 0.1, 0.26)])]);
  const guestMeshes = [
    many(others, TORSO, cloth, sit, { moves: true, colors: guests.map(() => pick([0xffcf14, 0xffcf14, 0xffdd4a, 0xf4f1e6, 0x2a62ba, 0xc9553a])) }),
    many(others, HEAD, cloth, sit, { moves: true, colors: guests.map(() => pick([0x8a5535, 0xa56a43, 0x6f4229, 0xb97d52])) }),
    many(others, LOWER, mat('lower', 0x25232a), sit, { moves: true }),
  ];
  const flagCloth = (() => {
    const g = new THREE.PlaneGeometry(0.8, 0.5, 4, 1).translate(0.41, 1.2, 0), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 7) * 0.07);
    g.computeVertexNormals();
    const back = g.clone(), i = back.index.array;
    for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]];
    return join([g, back]);
  })();
  const flags = guests.filter((_, i) => i % 5 === 0).map((i) => ({ v: seatAt[i].clone().add(V(0, 0.3, 0)), a: Math.atan2(seatAt[i].x, -seatAt[i].z), phase: rand(0, 6.28) }));
  const flagMeshes = [[flagCloth, cloth, flags.map((_, i) => [0xffcf14, 0x1c4fa3, 0xffffff][i % 3])], [new THREE.CylinderGeometry(0.015, 0.015, 1.45, 3, 1, true).translate(0, 0.72, 0), white, null]].map(([g, m, colors]) => many(others, g, m, flags.map((f) => place(f.v, -f.a)), { moves: true, colors }));

  // --- Giant household things.
  const matchbox = group(props, -5.6, 0.4, -7.6, 0.5); cube(matchbox, 2, 0.75, 1.3, yellow, 0, 0, 0); cube(matchbox, 2.02, 0.5, 0.9, red, 0, 0.14, 0); cube(matchbox, 1.8, 0.6, 1.15, white, 0.5, 0, 0);
  const cup = group(props, 7, 0, 7); put(cup, lathe([[0, 0], [0.8, 0], [1, 0.3], [1.15, 1.7], [1.2, 1.75], [1.08, 1.72], [0.9, 0.3], [0, 0.2]], 24), steel); put(cup, new THREE.CircleGeometry(1.03, 24).rotateX(-Math.PI / 2), wood, 0, 1.4, 0);
  for (const g of [matchbox, cup]) flatten(g);

  // --- Spud, the visitor: legs that walk, a yellow cap and a pass on a ribbon. Only the outside cameras show him.
  const legs = [-1, 1].map((s) => { const g = group(rider, s * 0.16, 0.3, 0); cyl(g, 0.065, 0.06, 0.26, blue, 0, -0.1, 0); orb(g, 0.1, white, 0, -0.23, -0.05, 9).scale.set(0.85, 0.6, 1.5); return flatten(g); });
  const cap = group(rider, 0, 0, 0);
  put(cap, new THREE.SphereGeometry(0.4, 18, 6, 0, 6.2832, 0, 1.2), yellow, 0, 0.98, 0); put(cap, new THREE.CylinderGeometry(0.28, 0.3, 0.03, 16), blue, 0, 1.12, -0.28, -0.12);
  put(cap, new THREE.TorusGeometry(0.4, 0.014, 4, 22), blue, 0, 0.64, 0, Math.PI / 2 - 0.35); cube(cap, 0.17, 0.22, 0.02, white, 0, 0.42, -0.5); cube(cap, 0.17, 0.07, 0.024, red, 0, 0.5, -0.5);
  flatten(cap);

  // --- The path of the tour: [angle in degrees, radius, height of the floor, name of a stop].
  const deg = Math.PI / 180, up = (r) => 1.2 + ((r - 19.3) / RUN) * RISE, A = (C + AISLES[0]) / deg, B = (C + AISLES[1]) / deg, TOP = 28.45;
  const round = (a0, a1, n, r) => Array.from({ length: n }, (_, i) => [mix(a0, a1, i / (n - 1)), r, 0]);
  const stops = [
    [0, 43.5, 0, 'gate'], [0, 40, 0], [0, 36, 0], [0, 33, 0], [0, 29, 0], [0, 25, 0], [0, 21, 0], [0, 17.5, 0], [2, 13, 0], [6, 8.6, 0, 'middle'], [24, 9.4, 0], [40, 12.4, 0],
    ...round(56, 104, 4, 15.1), [112, 15.1, 0, 'lights'], ...round(126, 220, 7, 15.1), [A - 3, 15.7, 0], [A, 17, 0], [A, 18.1, 0.05], [A, 19.35, up(19.35)], [A, 22.4, up(22.4)], [A, 25.4, up(25.4)], [A, TOP - 0.5, up(TOP - 0.5)],
    [A + 1.3, TOP + 0.12, 7.72], [C / deg, TOP + 0.12, 7.72, 'top'], [B - 1.3, TOP + 0.12, 7.72], [B, TOP - 0.5, up(TOP - 0.5)], [B, 25.4, up(25.4)], [B, 22.4, up(22.4)], [B, 19.35, up(19.35)], [B, 18.1, 0.05], [B, 17, 0], [B + 3, 15.7, 0],
    ...round(256, 336, 6, 14.9), [350, 14.6, 0], [358, 16, 0], [360, 18.2, 0], [360, 21.5, 0], [360, 26, 0], [360, 31, 0], [360, 36, 0], [360.6, 41, 0], [362.6, 44.6, 0], [361.5, 47, 0], [358.8, 46.6, 0],
  ];
  const curve = new THREE.CatmullRomCurve3(stops.map(([a, r, y]) => at(a * deg, r, y)), true, 'centripetal');
  const FINE = 20, lengths = curve.getLengths(stops.length * FINE), LONG = lengths.at(-1);
  // Equal steps along the path, so that a walk has one speed.
  const DOTS = 1400, dots = Array.from({ length: DOTS }, (_, i) => {
    const d = (i / DOTS) * LONG; let k = lengths.findIndex((v) => v > d); if (k < 1) k = 1;
    return curve.getPoint((k - 1 + (d - lengths[k - 1]) / (lengths[k] - lengths[k - 1])) / (stops.length * FINE));
  });
  const walkAt = (d, out) => { const f = (((d / LONG) % 1) + 1) % 1 * DOTS, i = Math.floor(f); return out.lerpVectors(dots[i % DOTS], dots[(i + 1) % DOTS], f - i); };
  // The timetable. A stop holds the feet and moves the eyes: `gaze(t)` gives [turn, pitch] for t from 0 to 1.
  const swell = (t) => Math.sin(ease(t) * Math.PI);
  const tower = at(TOWERS[2], 32.6, 21.6);
  const GAZE = {
    gate: [4, (t) => [0, swell(t) * 0.16]],
    middle: [20, (t) => [-ease(t) * Math.PI * 2, 0.15 * swell(t) + 0.05 * Math.sin(t * 19) * swell(t)]],
    lights: [7, null], // looks up at a tower
    top: [20, (t) => [-Math.PI / 2 * ease(t * 7) * ease((1 - t) * 7) + Math.sin(clamp((t - 0.14) / 0.72) * Math.PI * 2) * 0.95, -0.17 * ease(t * 6) * ease((1 - t) * 6) + 0.24 * Math.max(0, Math.sin((t - 0.2) * 9)) * swell(t)]],
  };
  const paceAt = (d, a = walkAt(d, V(0, 0, 0))) => (a.y > 0.02 ? 1.15 : Math.hypot(a.x, a.z) > 18.5 ? 1.9 : 2.3);
  const plan = [], begins = {};
  let day = 0, walked = 0;
  const walkTo = (d) => { while (walked < d - 1e-6) { const step = Math.min(1, d - walked), long_ = step / paceAt(walked + step / 2); plan.push({ t: day, long: long_, d: walked, step }); day += long_; walked += step; } };
  stops.forEach(([, , , name], i) => { if (!name) return; walkTo(lengths[i * FINE]); begins[name] = day; plan.push({ t: day, long: GAZE[name][0], d: walked, step: 0, name }); day += GAZE[name][0]; });
  walkTo(LONG);

  let shift = 0, clock = 0, pitch = 0;
  const foot = V(0, 0, 0), ahead = V(0, 0, 0), behind = V(0, 0, 0), swayTo = new THREE.Euler(0, 0, 0, 'YXZ');
  function tour(time) {
    const t = (((time + shift) % day) + day) % day;
    let i = plan.length - 1; while (i && plan[i].t > t) i--;
    const now = plan[i], part = clamp((t - now.t) / now.long), d = now.d + now.step * part;
    walkAt(d, foot); walkAt(d + 2, ahead); walkAt(d - 1, behind); // a wide window makes slow turns
    const dx = ahead.x - behind.x, dz = ahead.z - behind.z, slope = Math.atan2(ahead.y - behind.y, Math.hypot(dx, dz));
    let yaw = Math.atan2(-dx, -dz), tilt = slope * (slope > 0 ? 0.45 : 0.25) + 0.03;
    // On the lap the eyes drift from the near seats to the middle.
    const r = Math.hypot(foot.x, foot.z), lap = ease((r - 13) / 1.5) * ease((16.6 - r) / 1.5) * (foot.y > 0.02 ? 0 : 1);
    if (now.name === 'lights') {
      const w = ease(part * 4) * ease((1 - part) * 4), want = Math.atan2(-(tower.x - foot.x), -(tower.z - foot.z));
      yaw += -0.12 * lap + wrapped(want - yaw + 0.12 * lap) * w;
      tilt = mix(tilt, Math.atan2(tower.y - foot.y - EYE, Math.hypot(tower.x - foot.x, tower.z - foot.z)) - 0.12, w);
    } else {
      yaw -= 0.12 * lap;
      if (now.name) { const [turn, lean] = GAZE[now.name][1](part); yaw += turn; tilt += lean; }
    }
    const bob = now.name ? 0 : Math.abs(Math.sin(d * 3.6)) * 0.022;
    pitch = tilt;
    rider.position.set(foot.x, foot.y + bob, foot.z);
    rider.rotation.set(0, yaw, 0);
  }

  function update({ time, first = true }) {
    clock = time;
    const fresh = recolour();
    if (first) tour(time);
    else { // the outside cameras need free space: Spud walks inside the rope
      const a = time * 0.11 + 0.5, step = Math.sin(time * 7);
      rider.position.copy(at(a, 10.6)).setY(Math.abs(step) * 0.03);
      rider.rotation.set(0, Math.atan2(-Math.cos(a), -Math.sin(a)), 0);
      legs.forEach((leg, i) => { leg.rotation.x = (i ? 1 : -1) * step * 0.6; });
    }
    dress(rider.position, fresh);
    if (!others.visible) return;
    guests.forEach((i, n) => { spot.copy(seatSpots[i]); spot.elements[4] = Math.sin(time * 1.3 + n) * 0.05; for (const o of guestMeshes) o.setMatrixAt(n, spot); });
    flags.forEach((f, n) => { swayTo.set(0.15, -f.a + Math.sin(time * 1.6 + f.phase) * 0.5, Math.sin(time * 2.4 + f.phase) * 0.35); spot.compose(f.v, turnTo.setFromEuler(swayTo), one); for (const o of flagMeshes) o.setMatrixAt(n, spot); });
    for (const o of [...guestMeshes, ...flagMeshes]) o.instanceMatrix.needsUpdate = true;
  }
  const go = (name) => () => { shift = begins[name] - clock; };

  return {
    world, rider, others, props, update,
    seat: [0, 0.72, 0],
    wheels: [],
    lamps: [],
    labels: [['Main gate', 0, 5, -36], ['Glass pavilion', 0, 6.5, 22.6], ['Tensile roofs', 14, 14.5, -24], ['Roped-off pitch', 0, 0.8, 0]],
    ground: { y: 0.05, width: 24, length: 24, pace: 0 },
    base: 0x8d867a,
    fog: [42, 98], // the far stands are part of the view
    sky: { day: 0xd6dcdc, night: 0x2c2a52, dayArt: 'sky-day', nightArt: 'sky-night' },
    // Each button jumps to a stop of the tour.
    actions: [{ label: 'Gate', run: go('gate') }, { label: 'Middle', run: go('middle') }, { label: 'Lights', run: go('lights') }, { label: 'Top row', run: go('top') }],
    views: {
      get chase() { return { first: true, position: [0, EYE, 0], target: [0, EYE + Math.sin(pitch), -Math.cos(pitch)], fov: 60 }; },
      side: { position: [6.2, 1.5, -0.6], target: [0, 1.9, 0], fov: 54 },
      low: { position: [1.5, 0.35, -3.4], target: [0, 1.4, 0], fov: 60 },
      top: { position: [0, 20, 5], target: [0, 0, -2], fov: 58 },
      iso: { position: [11, 13, -7], target: [-1.5, 1.5, 0], fov: 30, half: 9 },
      // A slow turn that looks a little up, so that the whole ring passes by.
      get orbit() { const t = clock * 0.3 + 0.6; return { position: [Math.sin(t) * 5.6, 1.7, -Math.cos(t) * 5.6], target: [0, 1.9, 0], fov: 54 }; },
    },
  };
}
