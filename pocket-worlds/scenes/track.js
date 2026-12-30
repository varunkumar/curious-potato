// The toy track. A closed curve runs through a kitchen and a living room, and the rider follows it.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const LANE = 0.82, HALF = 1.75; // the lane of Spud, half of the track width
const LOOP = { r: 3.5, x: 0, y: 0.8, z: -14.5, shift: 3.9 };
const HELIX = { r: 5, x: 16, z: 9, top: 5.6, drop: 4.5 };
const N = 1400;

export default function create({ THREE, paint, kit }) {
  const { mesh, box } = kit;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const Y = V(0, 1, 0);
  const mat = (name, color, extra) => paint.material(name, { color, ...extra });
  const world = new THREE.Group(), rider = new THREE.Group(), others = new THREE.Group(), props = new THREE.Group();
  const rounded = (p, w, h, d, m, x, y, z, r = 0.12) => mesh(p, new RoundedBoxGeometry(w, h, d, r > 0.4 ? 2 : 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m, x, y, z);
  const tube = (p, points, r, m, steps = 20, sides = 8) => mesh(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((a) => V(...a))), steps, r, sides), m);
  const turned = (p, outline, m, x = 0, y = 0, z = 0, sides = 20) => mesh(p, new THREE.LatheGeometry(outline.map(([a, b]) => new THREE.Vector2(a, b)), sides), m, x, y, z);
  const ball = (p, r, m, x, y, z, sides = 14) => mesh(p, new THREE.SphereGeometry(r, sides, Math.ceil(sides * 0.7)), m, x, y, z);
  const rod = (p, r, h, m, x, y, z, sides = 10) => mesh(p, new THREE.CylinderGeometry(r, r, h, sides), m, x, y, z);
  // One group becomes one mesh for each material, so that rich props cost few draw calls.
  function bake(source, parent) {
    source.updateMatrixWorld(true);
    const parts = new Map();
    source.traverse((o) => {
      if (!o.isMesh) return;
      const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
      for (const key of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(key)) g.deleteAttribute(key);
      g.clearGroups();
      if (!parts.has(o.material)) parts.set(o.material, []);
      parts.get(o.material).push(g);
      o.geometry.dispose();
    });
    const out = new THREE.Group();
    for (const [material, list] of parts) {
      const m = mesh(out, mergeGeometries(list), material);
      if (material.userData.opacity < 1) m.castShadow = false;
    }
    parent.add(out);
    return out;
  }
  // A prop that hides when it stands between the camera and Spud.
  const blockers = [];
  function put(x, z, r, h, build, turn = 0, parent = world) {
    const g = new THREE.Group();
    build(g);
    const out = bake(g, parent);
    out.position.set(x, 0, z);
    out.rotation.y = turn;
    blockers.push({ out, x, z, r, h });
    return out;
  }
  const still = new THREE.Group(); // low things that never block a view

  // ---- The path ----
  const way = [], ups = [];
  const point = (x, y, z, up = null) => { way.push(V(x, y, z)); ups.push(up); };
  for (const p of [[-20.5, 1.1, 8], [-20.5, 0.9, 2], [-20.5, 0.9, -4], [-19.2, 1.2, -10], [-14.6, 1.4, -14.2], [-9, 1, -14.5], [-4.5, LOOP.y, -14.5]]) point(...p);
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    point(LOOP.x + LOOP.r * Math.sin(a), LOOP.y + LOOP.r * (1 - Math.cos(a)), LOOP.z + (LOOP.shift * i) / 12, V(-Math.sin(a), Math.cos(a), 0));
  }
  for (const p of [[4.5, LOOP.y, -10.6], [9, 1.3, -11], [14, 2.9, -11.4], [18.6, 4.6, -9.6], [21, 5.5, -5.4], [21, 5.6, -1.5], [21, 5.6, 2.5]]) point(...p);
  for (let i = 0; i <= 10; i++) {
    const a = (i / 8) * Math.PI * 2;
    point(HELIX.x + HELIX.r * Math.cos(a), HELIX.top - (HELIX.drop * i) / 9.5, HELIX.z + HELIX.r * Math.sin(a));
  }
  for (const p of [[10.5, 1.3, 14.3], [6, 2.9, 14.5], [1.5, 4.9, 14.6], [-2, 5.2, 14.5], [-6, 3, 14.4], [-9.6, 1.1, 14.3], [-14.4, 1.4, 14.2], [-19, 1.6, 12.6]]) point(...p);
  const curve = new THREE.CatmullRomCurve3(way, true, 'centripetal');
  curve.arcLengthDivisions = 4000;
  const length = curve.getLength();
  // The frames: position, forward, up and right for each step along the curve.
  const at = (list, i) => list[((i % N) + N) % N];
  const pos = curve.getSpacedPoints(N).slice(0, N);
  const fwd = pos.map((p, i) => at(pos, i + 1).clone().sub(at(pos, i - 1)).normalize());
  const smooth = (list, k) => list.map((_, i) => { const s = V(0, 0, 0); for (let j = -k; j <= k; j++) s.add(at(list, i + j)); return s.divideScalar(2 * k + 1); });
  const nearest = (p) => pos.reduce((best, q, i) => (q.distanceToSquared(p) < pos[best].distanceToSquared(p) ? i : best), 0);
  const firstUp = ups.findIndex(Boolean), lastUp = ups.findLastIndex(Boolean);
  const loopIn = nearest(way[firstUp]), loopOut = nearest(way[lastUp]);
  const inLoop = (i) => i >= loopIn && i <= loopOut;
  const lean = smooth(pos.map((_, i) => {
    if (i > loopIn - 40 && i < loopOut + 40) return V(0, 0, 0);
    const c = at(fwd, i + 6).clone().sub(at(fwd, i - 6)).multiplyScalar(N / length / 12).setY(0);
    return c.multiplyScalar(2.4).clampLength(0, 0.55);
  }), 16);
  const up = pos.map((p, i) => {
    const u = inLoop(i) ? V(LOOP.x - p.x, LOOP.y + LOOP.r - p.y, 0) : Y.clone().add(lean[i]);
    return u.addScaledVector(fwd[i], -u.dot(fwd[i])).normalize();
  });
  const right = fwd.map((f, i) => f.clone().cross(up[i]));
  const heading = smooth(fwd.map((f, i) => (inLoop(i) ? V(1, 0, 0) : f.clone().setY(0).normalize())), 14);
  // Slow at the top, fast at the bottom. `clockwork` gives the step for each equal part of the lap time.
  const pace = pos.map((p) => 1 / (9.4 - p.y * 0.42));
  const total = pace.reduce((a, b) => a + b);
  const clockwork = [];
  for (let i = 0, sum = 0; i < N; i++) { while (clockwork.length < ((sum + pace[i]) / total) * N) clockwork.push(i + (clockwork.length / N * total - sum) / pace[i]); sum += pace[i]; }
  const LAP = (total / N) * length * 5; // what `moved` grows in one lap
  const stepOf = (gone) => { const t = ((((gone / LAP) % 1) + 1) % 1) * N, i = Math.floor(t), a = clockwork[i] ?? 0, b = clockwork[i + 1] ?? N; return a + (b - a) * (t - i); };
  const mix = (list, step, out) => { const i = Math.floor(step); return out.copy(at(list, i)).lerp(at(list, i + 1), step - i); };

  // ---- The track ----
  const orange = mat('track', 0xff6a13, { shine: 0.8 }), dark = mat('track-side', 0xd8480a, { shine: 0.7 }), yellow = mat('yellow', 0xffc928, { shine: 0.7 });
  const blue = mat('blue', 0x1f6fd6, { shine: 0.7 }), white = mat('white', 0xf6f3ea, { shine: 0.5 }), black = mat('black', 0x1b1b20, { shine: 0.4 });
  const bridge = [nearest(V(21, 5.6, -4)), nearest(V(21, 5.6, 4.2))];
  function strip(outline, material, from, to) {
    const p = [], n = [], uv = [], v = V(0, 0, 0);
    for (let k = 0; k + 1 < outline.length; k++) {
      const [ax, ay] = outline[k], [bx, by] = outline[k + 1], l = Math.hypot(bx - ax, by - ay);
      const nx = -(by - ay) / l, ny = (bx - ax) / l;
      for (let i = from; i < to; i += 4) {
        for (const [x, y, j] of [[ax, ay, i], [bx, by, i], [ax, ay, i + 4], [bx, by, i], [bx, by, i + 4], [ax, ay, i + 4]]) {
          p.push(...v.copy(at(pos, j)).addScaledVector(at(right, j), x).addScaledVector(at(up, j), y));
          n.push(...v.set(0, 0, 0).addScaledVector(at(right, j), nx).addScaledVector(at(up, j), ny));
          uv.push(x, j / 20);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    for (const [key, list, size] of [['position', p, 3], ['normal', n, 3], ['uv', uv, 2]]) g.setAttribute(key, new THREE.Float32BufferAttribute(list, size));
    return mesh(world, g, material);
  }
  const from = bridge[1], to = bridge[0] + N;
  strip([[-HALF, 0.3], [-HALF + 0.14, 0.36], [-HALF + 0.24, 0.3], [-HALF + 0.32, 0], [-0.1, 0], [-0.05, 0.07], [0.05, 0.07], [0.1, 0], [HALF - 0.32, 0], [HALF - 0.24, 0.3], [HALF - 0.14, 0.36], [HALF, 0.3]], orange, from, to);
  strip([[HALF, 0.3], [HALF, -0.16], [HALF - 0.3, -0.16], [HALF - 0.36, -0.07], [-HALF + 0.36, -0.07], [-HALF + 0.3, -0.16], [-HALF, -0.16], [-HALF, 0.3]], dark, from, to);
  // An object that sits on the track at one step.
  const basis = new THREE.Matrix4();
  const seatOn = (object, i, x = 0, y = 0) => {
    basis.makeBasis(at(right, i), at(up, i), at(fwd, i).clone().negate());
    object.quaternion.setFromRotationMatrix(basis);
    object.position.copy(at(pos, i)).addScaledVector(at(right, i), x).addScaledVector(at(up, i), y);
    return object;
  };
  const chevron = new THREE.Shape([[-0.42, 0], [0, 0.42], [0.42, 0], [0.42, 0.24], [0, 0.66], [-0.42, 0.24]].map(([x, y]) => new THREE.Vector2(x, y)));
  const arrow = new THREE.ShapeGeometry(chevron).rotateX(-Math.PI / 2);
  const onBridge = (i) => ((i % N) + N) % N > bridge[0] - 12 && ((i % N) + N) % N < bridge[1] + 12;
  for (let i = 0; i < N; i += 14) {
    if (onBridge(i)) continue;
    const fast = Math.abs(at(fwd, i + 10).y - at(fwd, i - 10).y) > 0.15 || lean[i].length() > 0.25;
    for (const x of [-LANE, LANE]) seatOn(mesh(still, fast ? arrow.clone() : new THREE.PlaneGeometry(0.09, 0.7).rotateX(-Math.PI / 2), fast ? yellow : white), i, x, 0.045);
  }
  for (let i = 0; i < N; i += 70) { // connectors with screws
    if (onBridge(i)) continue;
    const g = new THREE.Group();
    box(g, 3.7, 0.12, 0.7, blue, 0, -0.2, 0);
    for (const x of [-1.8, 1.8]) { box(g, 0.1, 0.42, 0.7, blue, x, 0.02, 0); for (const z of [-0.2, 0.2]) rod(g, 0.06, 0.04, white, x * 1.03, 0.04, z, 5).rotation.z = Math.PI / 2; }
    still.add(seatOn(g, i));
  }
  let hue = 0;
  for (let i = 20; i < N; i += 48) { // supports
    const p = pos[i], h = p.y - 0.25;
    if (onBridge(i) || up[i].y < 0.8 || h < 0.35 || (i > loopIn - 20 && i < loopOut + 20)) continue;
    if (pos.some((q, k) => k % 6 === 0 && q.y < p.y - 1 && Math.hypot(q.x - p.x, q.z - p.z) < 2.3)) continue;
    const m = [blue, yellow, mat('red', 0xe23b3b, { shine: 0.7 })][hue++ % 3], g = new THREE.Group();
    turned(g, [[0, 0], [0.95, 0], [0.95, 0.1], [0.6, 0.2], [0.26, 0.42], [0.2, h - 0.3], [0.45, h], [0, h]], m, 0, 0, 0, 18);
    for (let y = 1; y < h - 0.4; y += 1.2) mesh(g, new THREE.TorusGeometry(0.24, 0.05, 4, 9).rotateX(Math.PI / 2), m, 0, y, 0);
    const arm = box(g, 3.2, 0.14, 0.36, m, 0, h, 0);
    arm.quaternion.setFromRotationMatrix(basis.makeBasis(right[i], up[i], fwd[i].clone().negate()));
    g.position.set(p.x, 0, p.z);
    still.add(g);
  }
  for (const s of [-1, 1]) { // the frame that holds the loop
    const z = LOOP.z + LOOP.shift / 2 - s * 1.25; // clear of both lanes
    tube(still, [[s * 6.2, 0.1, z], [s * 5, 2.6, z], [s * (LOOP.r + 0.32), LOOP.y + LOOP.r, z]], 0.16, blue);
    turned(still, [[0, 0], [0.8, 0], [0.8, 0.12], [0.3, 0.3], [0, 0.3]], blue, s * 6.2, 0, z, 18);
  }
  const start = nearest(V(-20.5, 0.9, -4)); // the start line and its arch
  for (let a = 0; a < 10; a++) for (let b = 0; b < 3; b++) seatOn(mesh(still, new THREE.PlaneGeometry(0.284, 0.28).rotateX(-Math.PI / 2), (a + b) % 2 ? black : white), start + Math.round(b * 0.28 / length * N), (a - 4.5) * 0.284, 0.016);
  const arch = new THREE.Group();
  for (const s of [-1, 1]) { rounded(arch, 0.34, 4.6, 0.5, blue, s * 2.15, 1.3, 0); rounded(arch, 0.7, 0.24, 1.1, yellow, s * 2.15, -0.8, 0); ball(arch, 0.2, mat('lamp', 0xfff0b0, { glow: 2.2 }), s * 2.15, 3.78, 0, 12); }
  rounded(arch, 4.7, 1.2, 0.3, yellow, 0, 3.3, 0);
  for (const s of [-1, 1]) mesh(arch, new THREE.PlaneGeometry(4.4, 1.02), mat('banner', 0x17324f, { map: 'banner', glow: 0.7 }), 0, 3.3, s * 0.16).rotation.y = s < 0 ? Math.PI : 0;
  still.add(seatOn(arch, start));

  // ---- The room ----
  const flatPlane = (w, h, m, x, y, z, turn, tile = 0) => {
    const g = new THREE.PlaneGeometry(w, h);
    if (tile) g.attributes.uv.array.forEach((v, i, all) => { all[i] = v * (i % 2 ? h : w) / tile; });
    const p = mesh(still, g, m, x, y, z);
    p.rotation.set(turn === null ? -Math.PI / 2 : 0, turn ?? 0, 0);
    return p;
  };
  const wall = mat('wall', 0xe6cfa4, { map: 'paper', shine: 0.05 }), cream = mat('cream', 0xf3e9d6, { shine: 0.35 }), oak = mat('oak', 0x9c6233, { shine: 0.35 }), walnut = mat('walnut', 0x5f3a22, { shine: 0.4 });
  const steel = mat('steel', 0xb8bec8, { shine: 0.75 }), brass = mat('brass', 0xc79a45, { shine: 0.7 });
  flatPlane(40, 48, mat('floor', 0xb98350, { map: 'wood', shine: 0.5 }), -12, 0, 0, null, 14);
  flatPlane(24, 48, mat('tiles', 0xd9d6c8, { map: 'tile', shine: 0.65 }), 20, 0, 0, null, 16);
  box(still, 0.5, 0.08, 48, brass, 8, 0.02, 0);
  flatPlane(64, 30, wall, 0, 15, -24, 0, 6); flatPlane(64, 30, wall, 0, 15, 24, Math.PI, 6); flatPlane(48, 30, wall, -32, 15, 0, Math.PI / 2, 6);
  flatPlane(48, 30, mat('back-tiles', 0xe6ebe6, { map: 'splash', shine: 0.7 }), 32, 15, 0, -Math.PI / 2, 7);
  box(still, 64, 2, 0.35, cream, 0, 1, -23.8); box(still, 64, 2, 0.35, cream, 0, 1, 23.8); box(still, 0.35, 2, 48, cream, -31.8, 1, 0);
  mesh(still, new THREE.CircleGeometry(9.5, 48).rotateX(-Math.PI / 2), mat('rug', 0xa8433c, { map: 'rug', shine: 0 }), -5, 0.09, 1);
  mesh(still, new THREE.TorusGeometry(9.5, 0.12, 6, 60).rotateX(Math.PI / 2), mat('fringe', 0xe8d6b0, { shine: 0 }), -5, 0.08, 1);
  const picture = (n, x, y, z, turn) => { const g = new THREE.Group(); rounded(g, 6, 7.4, 0.4, walnut, 0, 0, 0); box(g, 5.4, 6.8, 0.1, cream, 0, 0, 0.18); mesh(g, new THREE.PlaneGeometry(4.5, 5.6), mat(`poster${n}`, 0xd99a4e, { map: `poster-${n}`, glow: 0.15 }), 0, 0, 0.25); g.position.set(x, y, z); g.rotation.y = turn; still.add(g); };
  picture(1, -31.7, 14, 3, Math.PI / 2); picture(2, -31.7, 14.5, 11, Math.PI / 2); picture(2, 16, 15, 23.7, Math.PI);

  // The window, with sun on the floor.
  const win = [-12, 11.5];
  flatPlane(19, 15, mat('garden', 0x9fd0e8, { map: 'garden', glow: 0.22, shine: 0 }), win[0], win[1], -23.95, 0);
  for (const s of [-1, 1]) { rounded(still, 0.8, 16.4, 0.8, cream, win[0] + s * 9.7, win[1], -23.7); rounded(still, 20.2, 0.8, 0.8, cream, win[0], win[1] + s * 7.8, -23.7); }
  for (const x of [-3.2, 3.2]) box(still, 0.36, 15, 0.4, cream, win[0] + x, win[1], -23.7);
  box(still, 19, 0.36, 0.4, cream, win[0], win[1] + 2.6, -23.7);
  rounded(still, 22, 0.5, 2.6, cream, win[0], 3.4, -22.9);
  rod(still, 0.16, 27, brass, win[0], 20.7, -22.8).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    ball(still, 0.45, brass, win[0] + s * 13.6, 20.7, -22.8, 12);
    const g = new THREE.PlaneGeometry(4.6, 19, 36, 4), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i); a.setXYZ(i, x * (0.72 + 0.28 * Math.abs(y + 3) / 9), y, Math.sin(x * 6.2) * 0.34 + Math.sin(x * 2.3 + y * 0.2) * 0.12); }
    g.computeVertexNormals();
    mesh(still, g, mat('curtain', 0xd9694a, { shine: 0.05 }), win[0] + s * 11.2, 11, -22.6);
    for (let i = 0; i < 7; i++) mesh(still, new THREE.TorusGeometry(0.26, 0.05, 6, 14).rotateY(Math.PI / 2), brass, win[0] + s * (9.2 + i * 0.68), 20.6, -22.8);
  }
  const sunlight = mat('sunlight', 0xffe2a0, { opacity: 0.26, glow: 0.05 });
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) {
    const s = new THREE.Shape([[0, 0], [5, 0], [7, 4.4], [2, 4.4]].map(([x, y]) => new THREE.Vector2(x, y)));
    const p = mesh(still, new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), sunlight, -21 + i * 5.6 - k * 2.2, 0.13, -10.5 + k * 5);
    p.receiveShadow = false;
  }

  // ---- Plants, books, fruit, kitchen things ----
  const green = mat('leaf', 0x3f8a42, { shine: 0.35 }), lime = mat('leaf2', 0x79b04a, { shine: 0.35 }), soil = mat('soil', 0x3b2a20, { shine: 0 }), clay = mat('pot', 0xc4683f, { shine: 0.15 });
  const leaf = (w, l, bend) => {
    const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(w, l * 0.15, w * 0.9, l * 0.7, 0, l); s.bezierCurveTo(-w * 0.9, l * 0.7, -w, l * 0.15, 0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false, curveSegments: 4 }), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) + bend * (a.getY(i) / l) ** 2 - Math.abs(a.getX(i)) * 0.25);
    g.computeVertexNormals();
    return g;
  };
  const plant = (g, size, count, reach) => {
    turned(g, [[0, 0], [size * 0.7, 0], [size, size * 1.5], [size * 1.12, size * 1.5], [size * 1.12, size * 1.8], [size * 0.95, size * 1.8], [size * 0.9, size * 1.6], [0, size * 1.6]], clay);
    mesh(g, new THREE.CircleGeometry(size * 0.93, 20).rotateX(-Math.PI / 2), soil, 0, size * 1.63, 0);
    for (let i = 0; i < count; i++) {
      const a = i * 2.4, h = size * 1.6 + reach * (0.35 + 0.65 * ((i * 7) % count) / count), out = reach * (0.22 + 0.25 * ((i * 5) % 4) / 3);
      tube(g, [[0, size * 1.5, 0], [Math.sin(a) * out * 0.4, h * 0.75, Math.cos(a) * out * 0.4], [Math.sin(a) * out, h, Math.cos(a) * out]], size * 0.05, lime, 6, 5);
      const l = mesh(g, leaf(reach * 0.17, reach * 0.48, -reach * 0.2), i % 3 ? green : lime, Math.sin(a) * out, h, Math.cos(a) * out);
      l.rotation.set(1.05, a, 0, 'YXZ');
    }
  };
  put(-27, -18.5, 3.6, 13, (g) => plant(g, 2, 17, 10));
  put(-17.5, -22.6, 1.2, 8, (g) => { g.position.y = 3.6; plant(g, 0.8, 11, 3); });
  put(-7, -22.6, 1.2, 8, (g) => { g.position.y = 3.6; plant(g, 0.95, 13, 2.6); });
  put(29, 21, 3, 11, (g) => plant(g, 1.8, 15, 8));

  const covers = [0xa8322d, 0x22577a, 0x3b7a57, 0xe0a030, 0x6a4c93].map((c, i) => mat(`cover${i}`, c, { shine: 0.3 })), pages = mat('pages', 0xf0e4c8, { map: 'pages', shine: 0 });
  const book = (g, w, t, l, n, x, y, z, turn = 0) => {
    const b = new THREE.Group();
    box(b, w, t * 0.14, l, covers[n], 0, t * 0.07, 0); box(b, w, t * 0.14, l, covers[n], 0, t * 0.93, 0);
    mesh(b, new THREE.CylinderGeometry(t / 2, t / 2, l, 12, 1, false, Math.PI, Math.PI).rotateX(Math.PI / 2).scale(0.5, 1, 1), covers[n], -w / 2, t / 2, 0);
    box(b, w * 0.94, t * 0.74, l * 0.95, pages, -w * 0.01, t / 2, 0);
    for (const k of [-0.36, 0.36]) box(b, 0.05, t * 1.01, l * 0.03, brass, -w / 2 - t * 0.2, t / 2, k * l);
    b.position.set(x, y, z); b.rotation.y = turn; g.add(b);
  };
  // The bridge of books. The top book is as high as the path.
  const deck = at(pos, Math.round((bridge[0] + bridge[1]) / 2)).y;
  put(21, 0.1, 2.4, deck - 0.4, (g) => {
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const t = (deck - 0.62) / 6; book(g, 4.4 - (i % 3) * 0.2, t, 3, (i * 2 + (s > 0 ? 1 : 0)) % 5, (i % 2) * 0.16, i * t, s * 2.75, ((i * 5) % 4 - 1.5) * 0.05); }
    book(g, 4.5, 0.6, 9.2, 1, 0, deck - 0.62, 0);
    for (const s of [-1, 1]) { rounded(g, 0.3, 0.5, 9, yellow, s * 1.95, deck + 0.16, 0); for (let i = 0; i < 9; i++) rod(g, 0.09, 0.1, white, s * 1.95, deck + 0.43, -4 + i, 8); }
  });
  put(-12.6, 8, 2, 2.4, (g) => { book(g, 3.4, 0.7, 4.4, 2, 0, 0, 0, 0.3); book(g, 3, 0.55, 4, 3, 0, 0.7, 0, -0.1); book(g, 2.6, 0.5, 3.4, 0, 0, 1.25, 0, 0.5); tube(g, [[-0.6, 1.95, 0.6], [-0.1, 1.95, -0.5], [0.5, 1.95, 0.3], [0.9, 1.95, -0.6]], 0.05, black); });

  const cereal = (n, color) => (g) => { rounded(g, 5.4, 7.7, 1.9, mat(`carton${n}`, color, { shine: 0.35 }), 0, 3.85, 0, 0.06); for (const s of [-1, 1]) mesh(g, new THREE.PlaneGeometry(5.3, 7.55), mat(`cereal${n}`, color, { map: `cereal-${n}`, shine: 0.4 }), 0, 3.85, s * 0.97).rotation.y = s < 0 ? Math.PI : 0; const flap = box(g, 5.2, 0.05, 1.4, cream, 0, 8.05, -1.2); flap.rotation.x = 0.7; };
  put(26.6, -8.2, 2.9, 8.5, cereal(1, 0xe8532e), -1.25);
  put(27.2, -1.2, 2.9, 8.5, cereal(2, 0x2b84c8), -1.75);
  put(7.6, -20.4, 2.9, 8.5, cereal(2, 0x2b84c8), 0.2);
  put(26.4, 4.6, 1.7, 8, (g) => { const m = mat('milk', 0xf4f6f8, { map: 'milk', shine: 0.4 }); box(g, 2.8, 5, 2.8, m, 0, 2.5, 0); const roof = mesh(g, new THREE.CylinderGeometry(0.02, 1.98, 1.4, 4, 1, true).rotateY(Math.PI / 4), white, 0, 5.7, 0); roof.scale.x = 1; box(g, 2.8, 0.9, 0.14, white, 0, 6.5, 0); rod(g, 0.5, 0.4, blue, 0, 5.8, 0.85).rotation.x = 0.8; }, -1.2);
  const mug = (color) => (g) => { const m = mat(`mug${color}`, color, { shine: 0.8 }); turned(g, [[0, 0.05], [1.2, 0.05], [1.35, 0.2], [1.45, 1.4], [1.5, 3], [1.42, 3.06], [1.34, 3], [1.28, 0.4], [0, 0.3]], m); mesh(g, new THREE.TorusGeometry(0.75, 0.2, 10, 24, Math.PI * 1.1).rotateZ(-Math.PI * 0.55), m, 1.4, 1.6, 0); mesh(g, new THREE.CircleGeometry(1.32, 24).rotateX(-Math.PI / 2), mat('coffee', 0x5a331a, { shine: 0.8 }), 0, 2.6, 0); mesh(g, new THREE.TorusGeometry(1.44, 0.06, 6, 28).rotateX(Math.PI / 2), white, 0, 1.2, 0); };
  put(13.4, -18.4, 1.9, 3.3, mug(0x2f8f8a), 0.6); put(25.6, 16.6, 1.9, 3.3, mug(0xd9563a), 2);
  const fruit = {
    apple: (g) => { turned(g, [[0, 0.25], [0.5, 0.02], [1.1, 0.35], [1.5, 1.3], [1.35, 2.2], [0.7, 2.62], [0.15, 2.35], [0, 2.2]], mat('apple', 0xc9281f, { shine: 0.75 })); tube(g, [[0, 2.2, 0], [0.05, 2.8, 0], [0.3, 3.2, 0]], 0.07, walnut, 6, 6); mesh(g, leaf(0.4, 1.2, 0.3), green, 0.1, 2.8, 0).rotation.set(1, 1, 0); },
    orange: (g) => { ball(g, 1.4, mat('orange', 0xf58a1f, { shine: 0.45 }), 0, 1.38, 0, 28); rod(g, 0.14, 0.08, green, 0, 2.78, 0, 6); },
    banana: (g) => { for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 8; i++) { const a = -1.1 + i * 0.28; pts.push([Math.sin(a) * 3, 0.55 + (1 - Math.cos(a)) * 2.2, k * 0.85 - 0.8 + Math.abs(a) * -0.3 * (k - 1)]); } tube(g, pts, 0.46, mat('banana', 0xf4cf3a, { shine: 0.4 }), 18, 6); ball(g, 0.42, walnut, ...pts[0], 8); ball(g, 0.42, walnut, ...pts[8], 8); } },
  };
  put(17.4, -18.6, 1.6, 3, fruit.apple); put(20.6, -19.4, 1.6, 3, fruit.orange); put(25.6, 11.8, 1.6, 3, fruit.apple, 1); put(23.4, -17.4, 1.6, 3, fruit.apple, 2);
  put(3, 19, 3, 2.4, fruit.banana, 0.3); put(12.6, 1.6, 1.6, 2.8, fruit.orange);
  put(28.6, 9.4, 1.4, 6, (g) => { turned(g, [[0, 0], [1.4, 0], [1.4, 4], [1.05, 4.6], [1.05, 5]], mat('jar', 0xd8eef0, { opacity: 0.35, shine: 0.9 })); rod(g, 1.2, 0.7, mat('red', 0xe23b3b), 0, 5.2, 0, 24); for (let i = 0; i < 34; i++) ball(g, 0.36, [yellow, blue, mat('red'), lime][i % 4], Math.sin(i * 2.4) * (0.3 + (i % 3) * 0.34), 0.4 + Math.floor(i / 7) * 0.62, Math.cos(i * 2.4) * (0.3 + (i % 3) * 0.34), 7); });

  // The kitchen side: cabinets, a cooker and a fridge.
  const mint = mat('mint', 0x5f9c93, { shine: 0.45 });
  put(30, 2, 2, 11.5, (g) => {
    box(g, 4, 9.6, 34, mint, 0, 5.5, 2); box(g, 3.6, 0.8, 34, black, 0.1, 0.4, 2); rounded(g, 4.8, 0.6, 34.4, mat('stone', 0xe4ddd0, { shine: 0.7 }), -0.2, 10.6, 2);
    for (let i = 0; i < 6; i++) { const z = -11.6 + i * 5.5; if (i === 2) continue; rounded(g, 0.25, 6.2, 5, mint, -2.05, 4.3, z); rounded(g, 0.12, 5, 3.8, mat('mint2', 0x75b0a6, { shine: 0.45 }), -2.16, 4.3, z); rounded(g, 0.25, 2, 5, mint, -2.05, 8.8, z); for (const [y, l] of [[6.6, 1.5], [8.8, 2]]) rod(g, 0.1, l, brass, -2.4, y, z, 8).rotation.x = Math.PI / 2; }
    rounded(g, 0.5, 9.4, 5.2, steel, -2.05, 5.4, -0.6); rounded(g, 0.1, 4.6, 4, black, -2.32, 4.2, -0.6); rounded(g, 0.05, 3.6, 3, mat('oven', 0xffa040, { glow: 1.5, shine: 0.6 }), -2.38, 4.2, -0.6); rod(g, 0.14, 4.2, steel, -2.7, 7.2, -0.6, 10).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) rod(g, 0.36, 0.3, black, -2.4, 8.8, -2.3 + i * 1.1, 14).rotation.z = Math.PI / 2;
    turned(g, [[0, 0], [1.6, 0], [1.75, 0.3], [1.75, 2.3], [1.9, 2.4], [0.3, 3], [0.3, 3.3], [0, 3.4]], mat('pan', 0xc0392b, { shine: 0.7 }), -0.2, 10.9, -0.6);
    turned(g, [[0, 0], [1.1, 0], [1.4, 1], [0.9, 2.4], [0.7, 2.6], [0, 2.8]], steel, 0, 10.9, 5); tube(g, [[-0.9, 13, 5], [0, 14.6, 5], [0.9, 13, 5]], 0.13, black, 12);
    for (let i = 0; i < 4; i++) turned(g, [[0, 0], [0.9 - i * 0.1, 0], [0.9 - i * 0.1, 2.4 - i * 0.3], [0, 2.4 - i * 0.3]], [cream, yellow, cream, mat('pan')][i], 0.4, 10.9, 10 + i * 2, 18);
    box(g, 1.6, 0.4, 26, oak, 1, 17, 3); rod(g, 0.1, 18, brass, 0.4, 15.4, 5, 8).rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i++) turned(g, [[0, 0], [0.75, 0], [0.8, 1.7], [0, 1.8]], covers[i % 5], 1, 17.2, -8 + i * 3.1, 14);
    for (let i = 0; i < 6; i++) { const z = -2 + i * 2.8; rod(g, 0.1, 2.4, steel, 0.3, 14, z, 8); const head = ball(g, 0.6, i % 2 ? steel : oak, 0.3, 12.6, z, 12); head.scale.set(0.35, 1, 1); }
  });
  put(28.6, -19, 3.4, 24, (g) => { const m = mat('fridge', 0xd94f3d, { shine: 0.75 }); rounded(g, 6, 15, 6.6, m, 0, 8, 0, 0.7); rounded(g, 6, 6.6, 6.6, m, 0, 19, 0, 0.7); rounded(g, 5.4, 0.8, 6, black, 0, 0.4, 0); for (const [y, h] of [[13, 3], [18, 2]]) { rounded(g, 0.3, h, 0.4, steel, -3.45, y, 2.3); } const magnet = [yellow, blue, lime, white, mat('red')]; for (let i = 0; i < 9; i++) rounded(g, 0.14, 0.7, 0.7, magnet[i % 5], -3.05, 8 + ((i * 7) % 5) * 1.1, -2 + ((i * 3) % 7) * 0.55); box(g, 0.04, 2.6, 2, cream, -3.04, 11.4, -1.2); });

  // The living room side: sofa, shelves, lamp and a low cabinet with toys.
  const cloth = mat('cloth', 0x2a8c86, { map: 'cloth', shine: 0 });
  put(-3, 21.4, 2.4, 11, (g) => {
    rounded(g, 20, 3.4, 5, cloth, 0, 2.9, 0, 0.6); rounded(g, 20, 8, 1.8, cloth, 0, 6.6, 1.9, 0.8);
    for (const s of [-1, 1]) { rounded(g, 2.2, 6.4, 5.2, cloth, s * 10, 4, 0, 0.9); for (const z of [-1.9, 1.9]) turned(g, [[0, 0], [0.2, 0], [0.36, 1.4], [0, 1.4]], walnut, s * 9.6, 0, z, 12); }
    for (let i = 0; i < 3; i++) { rounded(g, 5.9, 1.4, 4.4, cloth, -6 + i * 6, 5, -0.4, 0.5); rounded(g, 5.7, 4.2, 1.4, cloth, -6 + i * 6, 7.6, 0.9, 0.6).rotation.x = 0.14; }
    [[-7, mat('pillow1', 0xe8a33d, { shine: 0 }), 0.3], [-4, mat('pillow2', 0xd9694a, { shine: 0 }), -0.25], [7, mat('pillow1'), -0.35]].forEach(([x, m, r]) => { const p = ball(g, 1.9, m, x, 7.3, -0.6, 18); p.scale.set(1, 1, 0.38); p.rotation.set(0.25, 0, r); });
  });
  const shelf = (g) => {
    const spines = mat('spines', 0x7a4a3a, { map: 'spines', shine: 0.2 });
    for (const s of [-1, 1]) box(g, 0.5, 21, 3, walnut, s * 5.8, 10.5, 0);
    box(g, 11.6, 21, 0.2, oak, 0, 10.5, -1.4);
    for (let i = 0; i < 6; i++) { box(g, 11.6, 0.4, 3, walnut, 0, 0.4 + i * 4.1, 0); if (i < 5) { const w = i % 2 ? 6.4 : 8; box(g, w, 3.1, 1.9, spines, i % 2 ? 2.2 : -1.4, 2.15 + i * 4.1, 0.1); } }
    turned(g, [[0, 0], [0.7, 0], [1, 1], [0.35, 2], [0.5, 2.6], [0.3, 2.6]], mint, -3.6, 4.7, 0.3); ball(g, 1.1, blue, -3.6, 14.4, 0.3); turned(g, [[0, 0], [0.8, 0], [0.1, 0.4], [0.1, 1]], brass, -3.6, 12.9, 0.3); rounded(g, 1.8, 1.8, 1.8, yellow, 4, 1.5, 0.3);
  };
  put(-22, 22.3, 5.6, 21, shelf, Math.PI);
  put(17.4, -22.6, 5.6, 21, shelf);
  put(11.4, 21, 1.8, 18, (g) => { turned(g, [[0, 0], [2, 0], [2, 0.2], [0.3, 0.5], [0.16, 1], [0.16, 14]], brass); mesh(g, new THREE.CylinderGeometry(1.7, 3, 3.6, 28, 1, true), mat('shade', 0xffe3ae, { glow: 1.3, shine: 0 }), 0, 14.6, 0); mesh(g, new THREE.TorusGeometry(3, 0.09, 6, 30).rotateX(Math.PI / 2), brass, 0, 12.8, 0); ball(g, 0.7, mat('lamp'), 0, 13.8, 0, 12); });
  put(-29.8, 6, 2, 6, (g) => {
    rounded(g, 4, 4, 18, oak, 0, 3.2, 0, 0.15); for (const z of [-8, 8]) for (const x of [-1.4, 1.4]) turned(g, [[0, 0], [0.18, 0], [0.32, 1.3], [0, 1.3]], walnut, x, 0, z, 10);
    for (let i = 0; i < 3; i++) { rounded(g, 0.2, 3.2, 5.6, walnut, 2.02, 3.2, -5.9 + i * 5.9); ball(g, 0.24, brass, 2.3, 3.2, -5.9 + i * 5.9, 10); }
    // a radio, a toy robot and a globe
    rounded(g, 2, 3.2, 5, mat('radio', 0xd94f3d, { shine: 0.6 }), 0, 6.8, -5.6, 0.5); rod(g, 1.05, 0.1, cream, 1.02, 6.8, -6.7, 24).rotation.z = Math.PI / 2; for (let i = 0; i < 5; i++) box(g, 0.08, 0.12, 1.7, black, 1.04, 5.9 + i * 0.4, -4.4); tube(g, [[0, 8.3, -3.6], [0, 11, -2.6]], 0.05, steel, 4, 6);
    rounded(g, 1.6, 2, 2, steel, 0, 7.2, 0.4); rounded(g, 1.4, 1.3, 1.6, mint, 0, 9, 0.4); for (const s of [-1, 1]) { ball(g, 0.24, mat('lamp'), 0.7, 9.1, 0.4 + s * 0.4, 10); rounded(g, 0.6, 1.8, 0.5, mint, 0, 7.2, 0.4 + s * 1.35); rounded(g, 0.9, 1, 0.7, black, 0, 5.7, 0.4 + s * 0.5); } tube(g, [[0, 9.6, 0.4], [0, 10.4, 0.4]], 0.05, black, 3, 6); ball(g, 0.16, mat('red'), 0, 10.4, 0.4, 8);
    ball(g, 1.7, mat('globe', 0x3a8fc4, { shine: 0.6 }), 0, 8.2, 5.8, 24); mesh(g, new THREE.TorusGeometry(1.95, 0.09, 6, 30), brass, 0, 8.2, 5.8); turned(g, [[0, 0], [1.1, 0], [0.2, 0.5], [0.15, 1.2]], brass, 0, 5.2, 5.8, 18); [[0.9, 0.9, 1], [0.7, -0.6, 0.8], [1, 0.1, -1]].forEach(([x, y, z]) => { ball(g, 0.75, green, x, 8.2 + y, 5.8 + z * 0.8, 10); });
  });

  // Toys on the floor.
  const toyColors = [mat('red'), blue, yellow, mat('toygreen', 0x37a34a, { shine: 0.7 }), white];
  const brick = (g, a, b, n, x, y, z, turn = 0) => { const k = new THREE.Group(); rounded(k, a * 0.8, 0.95, b * 0.8, toyColors[n], 0, 0.48, 0, 0.05); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) mesh(k, new THREE.CylinderGeometry(0.25, 0.25, 0.2, 8), toyColors[n], (i - (a - 1) / 2) * 0.8, 1.04, (j - (b - 1) / 2) * 0.8); k.position.set(x, y, z); k.rotation.y = turn; g.add(k); };
  put(10.6, -4.6, 2, 3, (g) => { brick(g, 4, 2, 0, 0, 0, 0); brick(g, 2, 2, 2, 0.8, 0.95, 0); brick(g, 2, 2, 1, 2.8, 0, 1.6, 0.5); brick(g, 3, 2, 3, -2.6, 0, 1, 1); brick(g, 2, 2, 4, -0.4, 0, 2.8, 0.2); }, 0.3);
  put(-26, -9.6, 2.4, 6, (g) => { for (let i = 0; i < 5; i++) { brick(g, 4, 2, i % 5, 0, i * 0.95, 0, i % 2 ? Math.PI / 2 : 0); } brick(g, 2, 2, 0, 0, 4.75, 0); brick(g, 4, 2, 1, 2.6, 0, 2.2, 0.8); brick(g, 2, 2, 3, -2, 0, 2.6, 0.2); });
  put(-26.6, 16.4, 2.2, 6, (g) => { [[0, 0, 0, 0.2], [2.3, 0, 0.3, -0.2], [1.1, 1.9, 0.1, 0.1]].forEach(([x, y, z, r], i) => { const k = rounded(g, 1.9, 1.9, 1.9, cream, x, y + 0.95, z); k.rotation.y = r; const face = new THREE.Group(); for (const q of [0, 1, 2, 3]) { const d = mesh(face, i ? new THREE.TorusGeometry(0.45, 0.13, 8, i === 1 ? 4 : 20) : new THREE.TorusGeometry(0.45, 0.13, 8, 3), toyColors[(i + q) % 4], Math.sin(q * Math.PI / 2) * 0.93, 0, Math.cos(q * Math.PI / 2) * 0.93); d.rotation.y = q * Math.PI / 2; } face.position.copy(k.position); face.rotation.y = r; g.add(face); }); });
  put(-13.6, -19.6, 1.7, 3.4, (g) => { ball(g, 1.7, mat('red'), 0, 1.7, 0, 22); mesh(g, new THREE.TorusGeometry(1.68, 0.16, 6, 24), white, 0, 1.7, 0).rotation.x = 0.7; mesh(g, new THREE.TorusGeometry(1.68, 0.16, 6, 24), yellow, 0, 1.7, 0).rotation.x = -0.7; });
  for (let i = 0; i < 9; i++) { // crayons
    const c = new THREE.Group(); rod(c, 0.2, 2.6, toyColors[i % 5], 0, 0, 0, 12); mesh(c, new THREE.ConeGeometry(0.18, 0.5, 12), toyColors[i % 5], 0, 1.55, 0); rod(c, 0.21, 0.12, black, 0, 0.9, 0, 12);
    c.position.set([4, 6.4, 5.6, -10, -23.6, 2.6, 7, -15, 9][i], 0.24, [8.6, 6.4, 1.6, -7.6, 1, -6.6, -1.6, 0.6, 9.6][i]); c.rotation.set(Math.PI / 2, 0, i * 1.7); still.add(c);
  }
  for (let i = 0; i < 26; i++) { const r = mesh(still, new THREE.TorusGeometry(0.34, 0.15, 5, 10).rotateX(Math.PI / 2), [yellow, mat('red'), lime, orange][i % 4], 24.4 + ((i * 37) % 17) * 0.13, 0.16, -5.4 + ((i * 53) % 29) * 0.16 - 1.4); r.castShadow = false; }
  bake(still, world);

  // Giant things, close to the track, for the miniature style.
  put(-27, -1.6, 1.8, 3.3, mug(0x7a5bc2), 1.2, props); put(-7.6, 18.4, 1.6, 3, fruit.apple, 0, props);
  put(-25.8, 10.4, 2, 9, (g) => { rod(g, 0.42, 8.4, yellow, 0, 4.4, 0, 6); mesh(g, new THREE.ConeGeometry(0.42, 1.2, 6), cream, 0, 9.2, 0); mesh(g, new THREE.ConeGeometry(0.14, 0.4, 6), black, 0, 9.65, 0); rod(g, 0.44, 0.7, mat('red'), 0, 0.35, 0, 12); turned(g, [[0, 0], [1.5, 0], [1.5, 3.4], [1.35, 3.4], [1.3, 0.3]], mint); }, 0, props);

  // The cat. It lies on the rug and its head follows the car.
  const cat = new THREE.Group(), fur = mat('fur', 0xd98f45, { map: 'fur', shine: 0 }), pale = mat('pale', 0xf5e2c4, { shine: 0 }), pink = mat('pink', 0xe58a86, { shine: 0.2 });
  const lying = new THREE.Group();
  for (const [r, x, y, z, a, b, c] of [[2.1, 0, 1.75, 0, 1.75, 0.92, 1], [1.7, -2.1, 1.55, 0, 1, 0.95, 1.12], [1.5, 2.3, 1.75, 0, 1, 1.05, 0.95]]) ball(lying, r, fur, x, y, z, 18).scale.set(a, b, c);
  ball(lying, 1.15, pale, 3, 1.3, 0, 18);
  for (const s of [-1, 1]) { const paw = tube(lying, [[2.2, 0.6, s * 0.9], [3.6, 0.42, s * 0.85], [4.6, 0.4, s * 0.6]], 0.42, fur, 6, 8); paw.scale.y = 1; ball(lying, 0.52, pale, 4.7, 0.45, s * 0.6, 12); ball(lying, 1, fur, -2.3, 0.9, s * 1.5, 16).scale.set(1.5, 0.9, 0.7); ball(lying, 0.45, pale, -0.9, 0.4, s * 1.9, 12).scale.x = 1.7; }
  bake(lying, cat);
  const headParts = new THREE.Group();
  ball(headParts, 1.35, fur, 0, 0, 0, 20).scale.set(0.95, 0.9, 1.08);
  for (const s of [-1, 1]) {
    const ear = mesh(headParts, new THREE.ConeGeometry(0.52, 1.1, 14), fur, -0.1, 1.25, s * 0.8); ear.rotation.x = s * 0.3; ear.scale.x = 0.5;
    const inner = mesh(headParts, new THREE.ConeGeometry(0.32, 0.75, 12), pink, 0.1, 1.2, s * 0.79); inner.rotation.x = s * 0.3; inner.scale.x = 0.4;
    ball(headParts, 0.3, mat('cat-eye', 0x9fd04a, { shine: 0.9, glow: 0.8 }), 1.02, 0.22, s * 0.52, 14); ball(headParts, 0.19, black, 1.18, 0.22, s * 0.54, 12).scale.set(0.8, 1.2, 0.5);
    ball(headParts, 0.42, pale, 1.05, -0.36, s * 0.28, 14);
    for (let i = 0; i < 3; i++) tube(headParts, [[1.2, -0.3 + i * 0.1, s * 0.5], [1.25, -0.35 + i * 0.22, s * 1.9]], 0.018, white, 3, 4);
  }
  ball(headParts, 0.16, pink, 1.42, -0.12, 0, 10).scale.set(0.7, 0.8, 1.2);
  const catHead = bake(headParts, cat);
  catHead.position.set(3, 3.6, 0);
  const tail = [];
  for (let i = 0; i < 9; i++) tail.push(ball(cat, 0.42 - i * 0.012, i > 6 ? pale : fur, 0, 0, 0, 9));
  cat.position.set(-6.5, 0.1, 2.6); cat.rotation.y = 0.35;
  world.add(cat);
  blockers.push({ out: cat, x: -6.5, z: 2.6, r: 3.4, h: 5.6 });

  // Dust in the sunlight.
  const dust = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.035), mat('dust', 0xfff2cc, { glow: 0.6 }), 70), spot = new THREE.Matrix4();
  dust.frustumCulled = false;
  world.add(dust);

  // ---- The cars ----
  function car(color, trim, fine = false) {
    const cut = (n) => (fine ? n : Math.ceil(n * 0.5)); // the rivals have fewer triangles
    const paintwork = mat(`car${color}`, color, { shine: 0.88 }), stripe = mat(`trim${trim}`, trim, { shine: 0.7 });
    const glass = mat('glass', 0xa8d8ee, { opacity: 0.42, shine: 0.95 }), chrome = mat('chrome', 0xdfe4ea, { shine: 0.85 }), trimBlack = mat('trim-black', 0x202027, { shine: 0.5 });
    const g = new THREE.Group();
    const side = (lift, bottom) => {
      const s = new THREE.Shape();
      s.moveTo(-1.2, 0.24);
      if (bottom) { s.lineTo(-1.15, 0.24); s.absarc(-0.8, 0.26, 0.36, Math.PI, 0, true); s.lineTo(0.46, 0.2); s.absarc(0.82, 0.26, 0.36, Math.PI, 0, true); }
      s.lineTo(1.32, 0.2);
      s.bezierCurveTo(1.46 + lift, 0.28, 1.42 + lift, 0.42 + lift, 1.2, 0.5 + lift);
      s.bezierCurveTo(0.9, 0.62 + lift, 0.7, 0.66 + lift, 0.48, 0.68 + lift);
      s.bezierCurveTo(0.2, 0.7 + lift, -0.2, 0.66 + lift, -0.5, 0.74 + lift);
      s.bezierCurveTo(-0.8, 0.84 + lift, -1.1, 0.8 + lift, -1.26 - lift, 0.72 + lift);
      s.bezierCurveTo(-1.36 - lift, 0.6, -1.32, 0.4, -1.2, 0.24);
      return s;
    };
    const slab = (shape, w, bevel, x, m) => { const e = new THREE.ExtrudeGeometry(shape, { depth: w - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: cut(2), curveSegments: cut(8) }).translate(0, 0, bevel - w / 2).rotateY(Math.PI / 2); return mesh(g, e, m, x, 0, 0); };
    slab(side(0, true), 1.12, 0.08, 0, paintwork);
    for (const x of [-0.17, 0.17]) slab(side(0.088, false), 0.17, 0, x, stripe);
    for (const s of [-1, 1]) {
      for (const z of [-0.82, 0.8]) { const f = ball(g, 0.46, paintwork, s * 0.5, 0.42, z, cut(18)); f.scale.set(0.42, 0.88, 1.12); }
      rounded(g, 0.12, 0.12, 1.1, trimBlack, s * 0.62, 0.22, 0); // sills
      const lampHousing = ball(g, 0.15, chrome, s * 0.4, 0.47, -1.24, cut(14)); lampHousing.scale.z = 0.7;
      ball(g, 0.115, mat('lamp'), s * 0.4, 0.475, -1.31, cut(12));
      rounded(g, 0.32, 0.1, 0.06, mat('tail', 0xff3a30, { glow: 1.8 }), s * 0.38, 0.64, 1.35, 0.03);
      rod(g, 0.07, 0.2, chrome, s * 0.24, 0.3, 1.36, cut(12)).rotation.x = Math.PI / 2;
      rounded(g, 0.05, 0.3, 0.12, trimBlack, s * 0.42, 0.95, 1.12); // spoiler struts
      rounded(g, 0.05, 0.24, 0.42, stripe, s * 0.7, 1.12, 1.18, 0.03);
      const mirror = ball(g, 0.1, paintwork, s * 0.68, 0.84, -0.42, cut(10)); mirror.scale.z = 0.6;
      tube(g, [[s * 0.5, 0.7, -0.45], [s * 0.66, 0.82, -0.42]], 0.02, trimBlack, 1, 4);
      tube(g, [[s * 0.52, 0.68, -0.52], [s * 0.44, 1.04, -0.32]], 0.025, chrome, 2, 4);
      if (fine) { const disc = mesh(g, new THREE.CircleGeometry(0.19, 24), mat('badge', 0xffffff, { map: 'badge', shine: 0.6 }), s * 0.632, 0.5, 0); disc.rotation.y = s * Math.PI / 2; }
      if (fine) for (let i = 0; i < 3; i++) box(g, 0.02, 0.035, 0.22, trimBlack, s * 0.57, 0.5 + i * 0.06, 0.36);
    }
    const wing = rounded(g, 1.4, 0.05, 0.36, paintwork, 0, 1.12, 1.18, 0.02); wing.rotation.x = 0.16;
    rounded(g, 1.16, 0.05, 0.2, trimBlack, 0, 0.17, -1.3, 0.02); rounded(g, 0.5, 0.12, 0.06, trimBlack, 0, 0.32, -1.4, 0.03); rounded(g, 0.8, 0.12, 0.06, trimBlack, 0, 0.32, 1.33, 0.03);
    const tub = rod(g, 0.44, 0.06, trimBlack, 0, 0.7, 0.05, cut(28)); tub.scale.z = 1.25; // cockpit
    mesh(g, new THREE.TorusGeometry(0.45, 0.04, cut(8), cut(32)).rotateX(Math.PI / 2).scale(1, 1, 1.25), chrome, 0, 0.72, 0.05);
    const screen = mesh(g, new THREE.CylinderGeometry(0.44, 0.56, 0.4, cut(20), 1, true, Math.PI * 0.68, Math.PI * 0.64), glass, 0, 0.88, 0); screen.castShadow = false;
    const wheel = (x, z) => {
      const w = new THREE.Group();
      mesh(w, new THREE.LatheGeometry([[0.17, -0.12], [0.26, -0.13], [0.3, -0.08], [0.3, 0.08], [0.26, 0.13], [0.17, 0.12]].map(([a, b]) => new THREE.Vector2(a, b)), cut(24)).rotateZ(Math.PI / 2), mat('tyre', 0x17171c, { shine: 0.15 }));
      for (const s of fine ? [-1, 1] : [Math.sign(x)]) { mesh(w, new THREE.TorusGeometry(0.19, 0.025, cut(6), cut(22)).rotateY(Math.PI / 2), chrome, s * 0.115, 0, 0); rod(w, 0.05, 0.05, stripe, s * 0.12, 0, 0, 6).rotation.z = Math.PI / 2; for (let i = 0; i < 5; i++) { const spoke = box(w, 0.035, 0.17, 0.05, chrome, s * 0.11, Math.cos(i * 1.2566) * 0.1, Math.sin(i * 1.2566) * 0.1); spoke.rotation.x = i * 1.2566; } }
      rod(w, 0.17, 0.14, trimBlack, 0, 0, 0, cut(18)).rotation.z = Math.PI / 2;
      return [w, x, z];
    };
    return { g, wheels: [[-0.55, -0.82], [0.55, -0.82], [-0.55, 0.8], [0.55, 0.8]].map(([x, z]) => wheel(x, z)) };
  }
  const mine = car(0xd81e2c, 0xfff6e0, true);
  const body = bake(mine.g, rider);
  const wheels = mine.wheels.map(([w, x, z]) => { const m = bake(w, rider); m.position.set(x, 0.3, z); return m; });
  const flames = new THREE.Group();
  for (const s of [-1, 1]) for (const [r, l, m] of [[0.13, 0.9, mat('flame', 0xff8a1f, { glow: 2.4, opacity: 0.8 })], [0.07, 0.55, mat('flame2', 0xfff3b0, { glow: 3 })]]) mesh(flames, new THREE.ConeGeometry(r, l, 12).rotateX(Math.PI / 2), m, s * 0.24, 0.3, 1.45 + l / 2).castShadow = false;
  const rings = new THREE.Group();
  for (let i = 0; i < 3; i++) mesh(rings, new THREE.TorusGeometry(0.4, 0.025, 6, 28), mat('sound', 0xffe27a, { glow: 1.6 }), 0, 0.6, -1.6).castShadow = false;
  rider.add(flames, rings);
  // The rivals keep to the other lane.
  const rivals = [[0x1f6fd6, 0xffd23a, 5.2], [0x37a34a, 0xffffff, 12], [0xf2b01e, 0x202027, 48], [0x7a4bc4, 0x9ff0e0, 86]].map(([color, trim, gap]) => {
    const made = car(color, trim), all = new THREE.Group();
    all.add(made.g);
    for (const [w, x, z] of made.wheels) { w.position.set(x, 0.3, z); all.add(w); }
    ball(all, 0.36, mat(`car${color}`), 0, 1.12, 0.12, 12); ball(all, 0.3, black, 0, 1.12, -0.02, 10).scale.set(0.95, 0.5, 1); ball(all, 0.3, mat(`trim${trim}`), 0, 0.8, 0.12, 8);
    const out = bake(all, others);
    out.matrixAutoUpdate = false;
    return { out, gap };
  });

  // ---- Motion ----
  let extra = 0, boost = 0, hop = 0, horn = 0;
  const p = V(0, 0, 0), u = V(0, 0, 0), f = V(0, 0, 0), r = V(0, 0, 0), h = V(0, 0, 0), q = V(0, 0, 0), eye = V(0, 0, 0);
  const seat = [0, 1.12, 0.1];
  const pose = (step, lane, height, target, pitch = 0) => {
    mix(pos, step, p); mix(up, step, u); mix(fwd, step, f).normalize();
    r.crossVectors(f, u).normalize(); u.crossVectors(r, f);
    p.addScaledVector(r, lane).addScaledVector(u, height + 0.16 * THREE.MathUtils.smoothstep(step, loopIn - 12, loopIn + 12) * (1 - THREE.MathUtils.smoothstep(step, loopOut - 12, loopOut + 12)));
    if (pitch) { f.applyAxisAngle(r, pitch); u.applyAxisAngle(r, pitch); }
    target.makeBasis(r, u, f.negate()).setPosition(p);
  };
  // The studio reads these views on each frame, so the camera can rise on a drop and step back for the loop.
  const views = {
    chase: { position: [0, 3.1, 5.6], target: [0, 1, -2], fov: 55 },
    side: { position: [7.2, 2.3, -0.2], target: [0, 1, -0.2], fov: 44 },
    low: { position: [0.7, 0.75, -4], target: [0, 1.1, 0], fov: 60 },
  };
  const loopEye = V(-3.2, 6.4, 0.4), loopLook = V(0, 4.2, LOOP.z + 1.9), toRider = new THREE.Quaternion();
  const heightAt = (step, ahead) => mix(pos, step + (ahead / length) * N, q).y;
  let sprite = null;
  rider.matrixAutoUpdate = false;

  function update({ time, dt, moved, camera }) {
    boost = Math.max(0, boost - dt); hop = Math.max(0, hop - dt); horn = Math.max(0, horn - dt);
    extra += dt * 5 * Math.min(1, boost * 2);
    const step = stepOf(moved + extra + LAP * 0.02);
    const air = hop ? Math.sin((1 - hop / 0.9) * Math.PI) : 0;
    // `matrix` holds the true pose. `position` and `quaternion` hold a level frame for the cameras, so a loop does not turn them.
    pose(step, LANE, air * 1.5, rider.matrix, hop ? Math.sin((1 - hop / 0.9) * Math.PI * 2) * 0.3 : 0);
    rider.position.copy(p).addScaledVector(u, air * -1.2);
    mix(heading, step, h);
    rider.quaternion.setFromAxisAngle(Y, Math.atan2(-h.x, -h.z));
    rider.matrixWorldNeedsUpdate = true;
    toRider.copy(rider.quaternion).invert();

    // The cameras.
    const edge = 45, near = THREE.MathUtils.smoothstep(step, loopIn - edge, loopIn - 4) * (1 - THREE.MathUtils.smoothstep(step, loopOut + 4, loopOut + edge));
    const behind = heightAt(step, -5.6) - rider.position.y, ahead = heightAt(step, 4) - rider.position.y;
    const loopPart = near > 0;
    const blend = (view, position, target) => {
      eye.copy(loopEye).sub(rider.position).applyQuaternion(toRider);
      view.position = eye.toArray().map((v, i) => position[i] + (v - position[i]) * near);
      eye.copy(loopLook).lerp(rider.position, 0.35).sub(rider.position).applyQuaternion(toRider);
      view.target = eye.toArray().map((v, i) => target[i] + (v - target[i]) * near);
    };
    blend(views.chase, [0, 3.1 + (loopPart ? 0 : Math.max(0, behind) * 0.8), 5.6], [0, 1 + (loopPart ? 0 : ahead * 0.35), -2]);
    blend(views.low, [0.7, 0.75 + (loopPart ? 0 : ahead), -4], [0, 1.1, 0]);

    // Spud is a flat picture. Turn it with the car when the car is upside down.
    sprite ??= rider.getObjectByProperty('isSprite', true);
    q.setFromMatrixColumn(rider.matrix, 1).applyQuaternion(toRider);
    f.set(seat[0], seat[1], seat[2]).sub(camera).normalize();
    r.crossVectors(f, Y).normalize();
    u.crossVectors(r, f);
    const sideways = -q.dot(r), upright = q.dot(u);
    if (sprite) sprite.material.rotation = Math.atan2(sideways, upright) * THREE.MathUtils.smoothstep(Math.hypot(sideways, upright), 0.25, 0.7);

    // Hide what stands between the camera and the car.
    eye.copy(camera).applyQuaternion(rider.quaternion).add(rider.position);
    for (const b of blockers) {
      b.out.visible = true;
      for (let k = 0; k <= 8 && b.out.visible; k++) {
        const t = k / 10;
        if (Math.hypot(eye.x + (rider.position.x - eye.x) * t - b.x, eye.z + (rider.position.z - eye.z) * t - b.z) < b.r && eye.y + (rider.position.y + 1 - eye.y) * t < b.h) b.out.visible = false;
      }
    }

    for (const w of wheels) w.rotation.x = -((step / N) * length) / 0.3;
    body.rotation.x = boost ? 0.035 : 0;
    flames.visible = boost > 0;
    flames.scale.set(1, 1, 0.8 + 0.3 * Math.sin(time * 47));
    rings.visible = horn > 0;
    rings.children.forEach((ring, i) => { const t = (1 - horn / 0.9 + i / 3) % 1; ring.scale.setScalar(0.4 + t * 1.8); ring.position.z = -1.5 - t * 1.6; });
    for (const { out, gap } of rivals) pose(stepOf(moved + LAP * 0.02 + gap + Math.sin(time * 0.5 + gap) * 1.2), -LANE, horn ? Math.abs(Math.sin(horn * 10)) * 0.2 : 0, out.matrix);

    // The cat looks at the car. A horn or a boost lifts its tail.
    q.copy(rider.position).sub(cat.position).applyAxisAngle(Y, -cat.rotation.y);
    catHead.rotation.y = THREE.MathUtils.clamp(Math.atan2(-q.z, q.x), -1.2, 1.2);
    catHead.rotation.z = 0.06 * Math.sin(time * 1.3);
    tail.forEach((part, i) => { const a = 2.6 + i * 0.2 + Math.sin(time * 1.6 - i * 0.35) * 0.12 * i * 0.5; part.position.set(-3.4 + Math.cos(a) * i * 0.42, 0.5 + (horn || boost ? i * 0.3 : i * 0.03), Math.sin(a) * i * 0.42); });
    for (let i = 0; i < 70; i++) dust.setMatrixAt(i, spot.makeTranslation(-24 + ((i * 7.3) % 26) + Math.sin(time * 0.3 + i) * 0.6, 0.8 + ((i * 3.7 + time * 0.12) % 9), -19 + ((i * 5.1) % 22) + Math.cos(time * 0.25 + i * 2) * 0.6));
    dust.instanceMatrix.needsUpdate = true;
  }

  return {
    world, rider, others, props, update, seat, views,
    wheels: [[-0.55, 0.8], [0.55, 0.8]],
    lamps: [[-0.4, 0.47, -1.35], [0.4, 0.47, -1.35]],
    labels: [['Start', -20.5, 5.6, -4], ['Big Loop', 0, 8.9, -12.6], ['Book Bridge', 21, 7.2, 0], ['Cat Rug', -6.5, 5.4, 2.6]],
    ground: null,
    base: 0xc7975f, // the ground under all of it, so no view shows its edge
    sky: { day: 0xf0dcbc, night: 0x1d1830 },
    actions: [
      { label: 'Boost', sound: 'roar', run: () => { boost = 1.8; } },
      { label: 'Jump', sound: 'whistle', run: () => { hop ||= 0.9; } },
      { label: 'Horn', sound: 'horn', run: () => { horn = 0.9; } },
    ],
  };
}
