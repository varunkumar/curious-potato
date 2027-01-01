// A temple street in the south of India. Spud walks to the temple. He stays at the origin and the street moves past it.
// The tower (gopuram) keeps its distance. New houses come out from behind the temple wall.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const BLOCK = 24, PACE = 0.34; // the length of the street that repeats, and the speed of a walk
const WALL = -22, PI = Math.PI;

export default function create({ THREE, paint, kit }) {
  const { mesh, box, wrap } = kit;
  const mat = (name, color, extra) => paint.material(name, { color, ...extra });
  const art = (name, color, extra) => mat(name, color, { map: name, ...extra });
  const group = (parent, x = 0, y = 0, z = 0, turn = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = turn;
    parent?.add(g);
    return g;
  };
  const world = group(), rider = group(), others = group(), props = group();

  // ---- Shapes. `rough` is true while the street is built: it repeats, so it gets fewer triangles.
  let rough = false;
  const few = (n, most) => (rough ? Math.min(n, most) : n);
  const tile = (g, u, v) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v); return g; };
  const block = (p, w, h, d, m, x, y, z, u = 1, v = 1) => mesh(p, tile(new THREE.BoxGeometry(w, h, d), u, v), m, x, y, z);
  const rod = (p, r, h, m, x, y, z, sides = 6, top = r, open = true) => mesh(p, new THREE.CylinderGeometry(top, r, h, few(sides, 5), 1, open), m, x, y, z);
  const ball = (p, r, m, x, y, z, a = 8, b = 6) => mesh(p, new THREE.SphereGeometry(r, few(a, 6), few(b, 4)), m, x, y, z);
  const ring = (p, r, thick, m, x, y, z, a = 4, b = 12, arc) => mesh(p, new THREE.TorusGeometry(r, thick, few(a, 3), few(b, 7), arc), m, x, y, z);
  const lathe = (p, points, m, x, y, z, sides = 8) => mesh(p, new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), few(sides, 6)), m, x, y, z);
  const curve = (points) => new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q)));
  const tube = (p, points, r, m, steps = 8, sides = 4) => mesh(p, new THREE.TubeGeometry(curve(points), few(steps, 5), r, few(sides, 3)), m);
  const flat = (p, w, d, m, x, y, z, u = 1, v = 1) => mesh(p, tile(new THREE.PlaneGeometry(w, d), u, v).rotateX(-PI / 2), m, x, y, z);
  const face = (p, w, h, m, x, y, z, turn = 0) => { const f = mesh(p, new THREE.PlaneGeometry(w, h), m, x, y, z); f.rotation.y = turn; return f; };
  const extrude = (p, draw, depth, m, x, y, z, steps = 6) => {
    const shape = new THREE.Shape();
    draw(shape);
    return mesh(p, new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: steps }), m, x, y, z);
  };
  // A body from rings along a line: [x, y, z, half width, half height]. The rings stand across z, or lie flat when `down`.
  function loft(p, rings, m, sides = 10, down = false) {
    sides = few(sides, 7);
    const g = new THREE.CylinderGeometry(1, 1, 1, sides, rings.length - 1);
    const at = g.attributes.position;
    rings.forEach(([x, y, z, w, h], r) => {
      for (let i = 0; i <= sides; i++) {
        const a = (i / sides) * PI * 2, c = Math.cos(a), s = Math.sin(a);
        at.setXYZ(r * (sides + 1) + i, x + s * w, down ? y : y + c * h, down ? z + c * h : z);
      }
    });
    for (let i = rings.length * (sides + 1); i < at.count; i++) { // the two ends close to a point
      const [x, y, z] = i - rings.length * (sides + 1) < sides * 2 + 1 ? rings[0] : rings.at(-1);
      at.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    return mesh(p, g, m);
  }
  // A leaf that bends, seen from both sides.
  function leaf(p, length, width, m, x, y, z, turn, lift, droop, steps = 4) {
    steps = few(steps, 3);
    const at = [], uv = [], index = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, w = width * Math.sin(PI * (0.12 + t * 0.85));
      const out = Math.cos(lift) * length * t, up = Math.sin(lift) * length * t - droop * t * t;
      at.push(-w, up - w * 0.4, out, 0, up, out, w, up - w * 0.4, out);
      uv.push(0, t, 0.5, t, 1, t);
      if (i) for (const k of [0, 1]) { const a = i * 3 + k - 3; index.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a, a + 1, a + 3, a + 1, a + 4, a + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setIndex(index);
    const l = mesh(p, g, m, x, y, z);
    l.rotation.y = turn;
    return l;
  }

  // One mesh for each material. With `count`, the result repeats along z.
  // `side` removes the triangles that look away from the street: no camera sees them.
  // `front` does the same for the back of the tower.
  function bake(source, parent, count = 0, side = 0, front = false) {
    source.updateMatrixWorld(true);
    const from = source.matrixWorld.clone().invert(), piles = new Map();
    source.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(from.clone().multiply(o.matrixWorld));
      if (side || front) {
        const { normal, position } = g.attributes, keep = [];
        for (let k = 0; k < position.count; k += 3) {
          const all = (test) => test(k) && test(k + 1) && test(k + 2);
          if (!all((j) => normal.getX(j) * side > 0.3 || (front && normal.getZ(j) < -0.3)) && !all((j) => normal.getY(j) < -0.9 && position.getY(j) < 1.5)) keep.push(k, k + 1, k + 2);
        }
        for (const [name, a] of Object.entries(g.attributes)) g.setAttribute(name, new THREE.Float32BufferAttribute(keep.flatMap((k) => Array.from(a.array.subarray(k * a.itemSize, (k + 1) * a.itemSize))), a.itemSize));
      }
      if (!piles.has(o.material)) piles.set(o.material, []);
      piles.get(o.material).push(g);
      o.geometry.dispose();
    });
    const out = group(parent);
    for (const [material, list] of piles) {
      const merged = mergeGeometries(list);
      for (const g of list) g.dispose();
      if (!count) { mesh(out, merged, material); continue; }
      const m = new THREE.InstancedMesh(merged, material, count);
      for (let i = 0; i < count; i++) m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(0, 0, i * BLOCK));
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      out.add(m);
    }
    return out;
  }

  // ---- Colors. `s` is for the street, which is instanced, and `v` is for the things that move alone.
  const palette = (k) => ({
    white: mat(`${k}white`, 0xf6f1e4), cream: mat(`${k}cream`, 0xf0dfb8), dark: mat(`${k}dark`, 0x2a2024), hair: mat(`${k}hair`, 0x1d1718),
    wood: mat(`${k}wood`, 0x74452a), teak: mat(`${k}teak`, 0x9c6238), red: mat(`${k}red`, 0xc02f35), oxide: mat(`${k}oxide`, 0x9c3f2c, { shine: 0.5 }),
    gold: mat(`${k}gold`, 0xe2a83a, { shine: 0.72, glow: 0.12 }), green: mat(`${k}green`, 0x4c8a36), lime: mat(`${k}lime`, 0x86ad3e), teal: mat(`${k}teal`, 0x1f8582),
    pink: mat(`${k}pink`, 0xd84a86), violet: mat(`${k}violet`, 0x6e3f96), orange: mat(`${k}orange`, 0xf08c1c), blue: mat(`${k}blue`, 0x2f62a8),
    skin: mat(`${k}skin`, 0x8d5a3b), skin2: mat(`${k}skin2`, 0xa87048), skin3: mat(`${k}skin3`, 0x65402c), grey: mat(`${k}grey`, 0xb4b0aa), bark: mat(`${k}bark`, 0x8a7358), clay: mat(`${k}clay`, 0xb5603a), lemon: mat(`${k}lemon`, 0xf5c81e), copper: mat(`${k}copper`, 0xc46f3c, { shine: 0.7 }),
    marigold: mat(`${k}marigold`, 0xf39a1e, { map: 'marigold' }), jasmine: mat(`${k}jasmine`, 0xf3f1e2, { map: 'jasmine' }),
    cloth: mat(`${k}cloth`, 0xc8303c, { map: 'cloth' }), hide: mat(`${k}hide`, 0xe9e2d6, { map: 'hide' }), flame: mat(`${k}flame`, 0xffc04a, { glow: 2.2 }),
  });
  // The hands, feet and faces of far people are small, so they get simple shapes.
  const dot = (p, r, m, x, y, z) => (rough ? mesh(p, new THREE.OctahedronGeometry(r * 1.1), m, x, y, z) : ball(p, r, m, x, y, z, 5, 4));
  const S = palette('s'), V = palette('v');
  const stone = art('stone', 0xb0a084, { glow: 0.12 }), paving = art('paving', 0xb3a48c, { shine: 0.3 });
  const tiles = art('tiles', 0xb85c3a), door = art('door', 0x7a4526, { glow: 0.1 }), window_ = art('window', 0x5b3420, { glow: 0.9 });
  const walls = [0xf0e2c0, 0x8fc0c4, 0xefc06a, 0xe2a7a0].map((c, i) => art(`wall-${i + 1}`, c, { glow: 0.1 }));
  const kolams = [1, 2].map((i) => art(`kolam-${i}`, 0xefe6d8, { opacity: 0.97 }));
  const carving = art('carving', 0x7a4526), weave = art('weave', 0xc99a54);

  // ---- Small things of the street
  const flameOn = (p, P, x, y, z, k = 1) => mesh(p, new THREE.OctahedronGeometry(0.04 * k), P.flame, x, y + 0.05 * k, z).scale.set(1, 2, 1);
  function lamp(p, P, x, y, z, k = 1) { // a tall brass lamp with five flames
    const g = group(p, x, y, z);
    g.scale.setScalar(k);
    const brass = [[0.2, 0], [0.19, 0.05], [0.06, 0.12], [0.03, 0.3], [0.06, 0.36], [0.03, 0.42], [0.03, 0.72], [0.07, 0.76], [0.17, 0.82], [0.18, 0.86], [0.04, 0.86], [0.03, 0.98], [0.05, 1.03], [0, 1.12]];
    lathe(g, rough ? brass.filter((_, i) => [0, 2, 6, 8, 9, 10, 13].includes(i)) : brass, P.gold, 0, 0, 0, 8);
    for (let i = 0; i < 5; i++) flameOn(g, P, Math.sin(i * 1.257) * 0.15, 0.86, Math.cos(i * 1.257) * 0.15);
  }
  function diya(p, P, x, y, z) { // a flat clay lamp: a shallow bowl, a pinched lip for the wick and one flame
    lathe(p, [[0, 0], [0.06, 0.004], [0.13, 0.045], [0.155, 0.085], [0.13, 0.085], [0.08, 0.045], [0, 0.04]], P.clay, x, y, z, 10);
    const lip = mesh(p, new THREE.ConeGeometry(0.055, 0.1, 6), P.clay, x, y + 0.065, z + 0.17);
    lip.rotation.x = PI / 2;
    lip.scale.z = 0.45;
    flameOn(p, P, x, y + 0.085, z + 0.14, 1.2);
  }
  function swag(p, P, a, b, sag, beads = 9, leaves = true, k = 1) { // marigold balls on a string, with mango leaves below
    for (let i = 0; i <= beads; i++) {
      const t = i / beads, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * sag, z = a[2] + (b[2] - a[2]) * t;
      mesh(p, rough ? new THREE.OctahedronGeometry(0.066 * k) : new THREE.IcosahedronGeometry(0.06 * k, 0), i % 3 ? P.orange : P.white, x, y, z);
      if (leaves) { const l = mesh(p, new THREE.ConeGeometry(0.05 * k, 0.3 * k, 3, 1, true), i % 2 ? P.green : P.lime, x, y - 0.2 * k, z); l.rotation.x = PI; }
    }
  }
  function banana(p, P, x, y, z, k = 1, turn = 0) {
    const g = group(p, x, y, z, turn);
    g.scale.setScalar(k);
    rod(g, 0.12, 2.1, P.lime, 0, 1.05, 0, 7, 0.08);
    for (let i = 0; i < 7; i++) leaf(g, 1.25, 0.2, i % 2 ? P.green : P.lime, 0, 2, 0, i * 0.9, 1.05 - (i % 3) * 0.2, 0.75);
    tube(g, [[0, 2, 0], [0.22, 2.05, 0], [0.3, 1.6, 0]], 0.03, P.lime, 5, 4);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const f = rod(g, 0.032, 0.2, P.lime, 0.3 + Math.sin(i * 1.26) * 0.09, 1.72 - r * 0.13, Math.cos(i * 1.26) * 0.09, 4, 0.02); f.rotation.set(Math.cos(i * 1.26) * 0.5, 0, -Math.sin(i * 1.26) * 0.5); }
    ball(g, 0.075, P.violet, 0.3, 1.28, 0, 6, 4).scale.y = 1.6;
  }
  function palm(p, x, z, high, bend) {
    const g = group(p, x, 0, z);
    tube(g, [[0, 0, 0], [bend * 0.3, high * 0.4, 0.1], [bend, high, 0]], 0.13, S.bark, 6, 6);
    for (let i = 0; i < 11; i++) leaf(g, 2.3, 0.3, i % 3 ? S.green : S.lime, bend, high, 0, i * 0.571, 0.75 - (i % 3) * 0.4, 1.5 + (i % 2) * 0.3, 5);
    for (let i = 0; i < 4; i++) ball(g, 0.15, S.lime, bend + Math.sin(i * 1.6) * 0.2, high - 0.18, Math.cos(i * 1.6) * 0.2, 6, 4);
  }

  // Everyday people: men in shirts, women in sarees or churidars, and children. They have no marks of any group. They look at +z.
  // `style`: saree, churidar, frock, veshti, lungi, trousers or shorts.
  function person(p, P, { woman = false, style = woman ? 'saree' : 'veshti', wear = 'red', trim = 'gold', low = trim, skin = 'skin', hair = 'hair', flowers = false, carry = '', sit = false, x = 0, y = 0, z = 0, turn = 0, size = 1 } = {}) {
    const g = group(p, x, y, z, turn);
    g.scale.setScalar(size);
    const up = sit ? -0.55 : 0, cloth = P[wear], flesh = P[skin], legs = ['churidar', 'trousers', 'shorts'].includes(style);
    const lower = style === 'saree' || style === 'frock' ? cloth : style === 'veshti' ? P.white : P[low];
    if (sit) { // legs crossed on the floor
      const lap = lathe(g, [[0.33, 0], [0.36, 0.09], [0.26, 0.2], [0.13, 0.3]], lower, 0, 0, 0.08, 10);
      lap.scale.z = 0.85;
    } else {
      const skirt = lathe(g, {
        saree: [[0.21, 0.02], [0.2, 0.25], [0.17, 0.6], [0.15, 0.85], [0.06, 0.9]], frock: [[0.27, 0.42], [0.15, 0.85], [0.06, 0.9]], churidar: [[0.21, 0.4], [0.17, 0.66], [0.145, 0.86], [0.06, 0.9]],
        veshti: [[0.17, 0.08], [0.18, 0.3], [0.17, 0.66], [0.145, 0.86], [0.06, 0.9]], lungi: [[0.19, 0.12], [0.18, 0.4], [0.17, 0.66], [0.145, 0.86], [0.06, 0.9]],
      }[style] ?? [[0.165, 0.68], [0.15, 0.86], [0.06, 0.9]], style === 'churidar' ? cloth : lower, 0, 0, 0, 10);
      skirt.scale.z = 0.8;
      if (style === 'saree' || style === 'lungi') lathe(g, style === 'saree' ? [[0.214, 0.02], [0.21, 0.08]] : [[0.194, 0.12], [0.192, 0.17]], P[style === 'saree' ? trim : 'white'], 0, 0, 0, 10).scale.z = 0.82;
      for (const s of [-1, 1]) {
        const short = style === 'shorts' || style === 'frock';
        rod(g, 0.032, short ? 0.46 : 0.14, flesh, s * 0.075, short ? 0.23 : 0.07, 0, 5, short ? 0.045 : 0.032);
        if (legs) { const end = short ? 0.42 : 0.08; rod(g, style === 'churidar' ? 0.048 : 0.066, 0.74 - end, lower, s * 0.078, (0.74 + end) / 2, 0, 6, 0.08); }
        dot(g, 0.05, P.dark, s * 0.075, 0.025, 0.05).scale.set(0.8, 0.6, 1.8);
      }
    }
    // The shirt of a man hangs over the waist.
    loft(g, [[0, (woman ? 0.84 : 0.72) + up, 0, woman ? 0.14 : 0.185, woman ? 0.1 : 0.15], [0, 1 + up, 0, woman ? 0.13 : 0.165, woman ? 0.1 : 0.125], [0, 1.16 + up, 0.01, 0.17, 0.115], [0, 1.3 + up, 0, 0.17, 0.09], [0, 1.37 + up, 0, 0.06, 0.055]], cloth, 9, true);
    rod(g, 0.05, 0.1, flesh, 0, 1.4 + up, 0, 6);
    const head = 1.53 + up;
    ball(g, 0.115, flesh, 0, head, 0.012, 9, 7).scale.set(0.88, 1.12, 0.98);
    const cap = ball(g, 0.122, P[hair], 0, head + 0.025, -0.022, 9, 6);
    cap.scale.set(0.93, 1.08, 0.95);
    dot(g, 0.022, flesh, 0, head - 0.012, 0.125);
    for (const s of [-1, 1]) { dot(g, 0.014, P.dark, s * 0.042, head + 0.02, 0.113); dot(g, 0.024, flesh, s * 0.103, head - 0.01, 0); }
    if (woman) {
      if (size < 0.8) for (const s of [-1, 1]) tube(g, [[s * 0.09, head, -0.06], [s * 0.15, head - 0.09, -0.06], [s * 0.14, head - 0.2, -0.04]], 0.03, P[hair], 4, 5); // two plaits of a girl
      else tube(g, [[0, head, -0.11], [0, head - 0.14, -0.14], [0, head - 0.42, -0.15]], 0.036, P[hair], 5, 5);
      if (flowers) dot(g, 0.05, P.jasmine, 0, head - 0.03, -0.14).scale.x = 1.7;
      if (style === 'saree') tube(g, [[0.13, 0.9 + up, 0.09], [0, 1.12 + up, 0.125], [-0.13, 1.34 + up, 0.05], [-0.14, 1.2 + up, -0.12], [-0.12, 0.72 + up * 0.7, -0.17]], 0.05, P[trim], 9, 4);
      if (style === 'churidar') tube(g, [[-0.12, 1.02 + up, -0.15], [-0.11, 1.34 + up, -0.04], [0, 1.24 + up, 0.12], [0.11, 1.34 + up, -0.04], [0.12, 1.02 + up, -0.15]], 0.035, P[trim], 9, 4); // a shawl
    } else for (const s of [-1, 1]) box(g, 0.05, 0.025, 0.04, P.white, s * 0.035, 1.385 + up, 0.05).rotation.z = s * 0.5; // the collar
    const arm = (s, elbow, hand) => { tube(g, [[s * 0.17, 1.3 + up, 0], [s * elbow[0], elbow[1] + up, elbow[2]], [s * hand[0], hand[1] + up, hand[2]]], 0.034, flesh, 6, 5); tube(g, [[s * 0.14, 1.32 + up, 0], [s * (0.16 + elbow[0]) / 2, (1.32 + elbow[1]) / 2 + up, elbow[2] / 2]], 0.055, cloth, 2, 6); dot(g, 0.042, flesh, s * hand[0], hand[1] + up, hand[2]); };
    if (carry === 'pot') {
      arm(1, [0.3, 1.45, 0], [0.13, 1.78, 0]); arm(-1, [0.24, 1.1, 0], [0.22, 0.88, 0.06]);
      lathe(g, [[0, 0], [0.14, 0.04], [0.18, 0.14], [0.08, 0.24], [0.12, 0.29]], P.gold, 0, head + 0.12, 0, 10);
    } else if (carry === 'basket') {
      for (const s of [-1, 1]) arm(s, [0.32, 1.42, 0], [0.2, 1.72, 0]);
      lathe(g, [[0.14, 0], [0.25, 0.13]], weave, 0, head + 0.11, 0, 10);
      ball(g, 0.23, P.marigold, 0, head + 0.22, 0, 9, 4).scale.y = 0.5;
    } else if (carry === 'plate') {
      for (const s of [-1, 1]) arm(s, [0.22, 1.05, 0.08], [0.1, 1.08, 0.27]);
      rod(g, 0.17, 0.025, P.gold, 0, 1.12 + up, 0.31, 10, 0.19, false);
      ball(g, 0.07, P.teak, -0.05, 1.18 + up, 0.31, 6, 5); ball(g, 0.055, P.marigold, 0.08, 1.16 + up, 0.33, 6, 4); flameOn(g, P, 0.04, 1.15 + up, 0.22);
    } else if (carry === 'pray') for (const s of [-1, 1]) arm(s, [0.23, 1.05, 0.08], [0.022, 1.2, 0.2]);
    else for (const s of [-1, 1]) arm(s, [0.22, 1.06, 0], [0.2, 0.84, sit ? 0.16 : 0.05]);
    return g;
  }

  // Zebu cattle with a hump, a dewlap and painted horns. They look at -z. `legs` go to a group of their own when they walk.
  function cattle(p, P, { horn = 'red', dress = true, bell = true } = {}) {
    const g = group(p), hide = P.hide;
    loft(g, [[0, 1.12, 0.86, 0.1, 0.14], [0, 1.08, 0.76, 0.24, 0.27], [0, 1.05, 0.5, 0.29, 0.33], [0, 1, 0.1, 0.32, 0.36], [0, 1.02, -0.3, 0.29, 0.38], [0, 1.08, -0.6, 0.23, 0.36], [0, 1.2, -0.8, 0.16, 0.27], [0, 1.4, -1, 0.115, 0.19], [0, 1.5, -1.1, 0.1, 0.15]], hide, 12);
    loft(g, [[0, 1.6, -1.02, 0.07, 0.07], [0, 1.58, -1.09, 0.125, 0.13], [0, 1.52, -1.22, 0.12, 0.13], [0, 1.41, -1.4, 0.078, 0.09], [0, 1.35, -1.5, 0.082, 0.08], [0, 1.33, -1.545, 0.05, 0.05]], hide, 10);
    ball(g, 0.076, P.dark, 0, 1.335, -1.52, 8, 5).scale.set(1.05, 0.85, 0.8);
    const hump = ball(g, 0.2, hide, 0, 1.45, -0.46, 10, 7);
    hump.scale.set(0.72, 1.05, 1.15);
    hump.rotation.x = 0.35;
    loft(g, [[0, 1.2, -1.05, 0.02, 0.06], [0, 0.98, -0.86, 0.035, 0.18], [0, 0.78, -0.6, 0.03, 0.13], [0, 0.72, -0.3, 0.02, 0.05]], hide, 6);
    for (const s of [-1, 1]) {
      ball(g, 0.027, P.dark, s * 0.112, 1.55, -1.21, 6, 5);
      leaf(g, 0.24, 0.06, hide, s * 0.1, 1.58, -1.08, s * 1.75, -0.1, 0.05, 3);
      tube(g, [[s * 0.07, 1.68, -1.08], [s * 0.17, 1.8, -1.06], [s * 0.2, 1.97, -1.0], [s * 0.13, 2.13, -0.94]], 0.03, P[horn], 7, 5);
      ball(g, 0.042, P.gold, s * 0.13, 2.14, -0.94, 6, 5);
    }
    tube(g, [[0, 1.26, 0.84], [0, 1.2, 0.97], [0, 0.85, 1], [0.02, 0.55, 0.97]], 0.022, hide, 7, 4);
    ball(g, 0.05, P.dark, 0.02, 0.48, 0.97, 5, 4).scale.y = 2;
    if (dress) { // flowers on the neck and a cloth on the back
      const wreath = ring(g, 0.29, 0.055, P.marigold, 0, 1.18, -0.74, 5, 14);
      wreath.scale.set(0.78, 1.25, 1);
      wreath.rotation.x = -0.6;
      const spread = mesh(g, tile(new THREE.CylinderGeometry(0.345, 0.345, 0.75, 12, 1, true, -1.35, 2.7), 0.6, 1).rotateX(-PI / 2).rotateZ(0), P.cloth, 0, 1.03, 0.18);
      spread.scale.y = 1.12;
      ball(g, 0.05, P.red, 0, 1.63, -1.2, 6, 4);
    }
    if (bell) lathe(g, [[0.075, 0], [0.06, 0.04], [0.05, 0.1], [0, 0.13]], P.gold, 0, 0.72, -0.93, 8);
    const legs = [[-1, -0.55], [1, -0.55], [-1, 0.62], [1, 0.62]].map(([s, z]) => {
      const l = group(g, s * 0.16, 0.92, z), back = z > 0 ? 1 : 0;
      loft(l, [[0, 0.1, 0, 0.1, 0.17], [0, -0.2, back * 0.02, 0.08, 0.12], [0, -0.46, back * 0.09, 0.05, 0.06], [0, -0.78, back * 0.03, 0.038, 0.042], [0, -0.84, 0, 0.055, 0.06]], hide, 7, true);
      rod(l, 0.068, 0.09, P.dark, 0, -0.875, -0.01, 7, 0.056, false);
      return l;
    });
    return { g, legs };
  }

  // ---- Houses. In local space +x goes away from the street and x = 0 is the edge of the veranda.
  function house(p, side, z, w, n, terrace = false) {
    const g = group(p, side * 4.2, 0, z, side > 0 ? 0 : PI), wall = walls[n % 4];
    const sill = 0.55, back = 1.25;
    block(g, back, sill, w - 0.1, stone, back / 2, sill / 2, 0, w / 4, 0.25);
    box(g, back + 0.06, 0.07, w - 0.04, S.oxide, back / 2, sill + 0.03, 0); // the polished red floor
    for (const [i, h] of [[0, 0.36], [1, 0.18]]) box(g, 0.24, h, 1.3, S.oxide, -0.12 - i * 0.24, h / 2, 0);
    const top = terrace ? 3.5 : 2.95;
    const front = face(g, w - 0.04, top - sill, wall, back, (top + sill) / 2, 0, -PI / 2);
    tile(front.geometry, w / 5, 1);
    for (const s of [-1, 1]) { face(g, 4, top, wall, back + 2, top / 2, s * (w / 2 - 0.02), s > 0 ? 0 : PI); }
    face(g, 0.95, 1.75, door, back - 0.03, sill + 0.9, 0, -PI / 2);
    box(g, 0.1, 0.12, 1.2, S.teak, back - 0.03, sill + 1.83, 0);
    swag(g, S, [back - 0.12, sill + 1.75, -0.6], [back - 0.12, sill + 1.75, 0.6], 0.12, 6, true, 0.8);
    for (const s of [-1, 1]) {
      face(g, 0.75, 0.85, window_, back - 0.03, sill + 1.15, s * w * 0.31, -PI / 2);
      box(g, 0.16, 0.06, 0.95, S.oxide, back - 0.06, sill + 0.68, s * w * 0.31);
      if ((n + s) % 2) lamp(g, S, 0.3, sill + 0.06, s * 0.85, 0.62);
    }
    const posts = Math.round(w / 1.6);
    for (let i = 0; i <= posts; i++) { // turned wood pillars on stone feet
      const at = -w / 2 + 0.16 + (i * (w - 0.32)) / posts;
      box(g, 0.24, 0.16, 0.24, stone, 0.16, sill + 0.14, at);
      lathe(g, [[0.085, 0], [0.095, 0.2], [0.065, 0.3], [0.08, 0.9], [0.06, 1.4], [0.1, 1.5]], S.wood, 0.16, sill + 0.2, at, 5);
      box(g, 0.2, 0.13, 0.5, S.teak, 0.16, sill + 1.76, at);
    }
    box(g, 0.16, 0.14, w, S.wood, 0.16, sill + 1.89, 0);
    const roof = (run, from, m, x, y, tilt) => {
      const r = group(g, x, y, 0);
      r.rotation.z = tilt;
      block(r, run, 0.09, w + 0.12, m, run / 2, 0, 0, w / 1.6, run / 1.6);
      const flipped = r.children[0].geometry.attributes.uv; // the tiles run down the slope
      for (let i = 0; i < flipped.count; i++) flipped.setXY(i, flipped.getY(i) * (w / 1.6) / (run / 1.6), flipped.getX(i) * (run / 1.6) / (w / 1.6));
      for (let i = 0; i <= w / 0.42; i++) { const t = rod(r, 0.07, run, S.clay, run / 2, 0.04, -w / 2 + i * 0.42, 3); t.rotation.z = PI / 2; }
    };
    if (terrace) { // a flat roof with a curved parapet
      roof(1.65, 0, tiles, -0.3, sill + 1.93, 0.3);
      box(g, 4.2, 0.16, w + 0.1, S.oxide, back + 1.95, top, 0);
      block(g, 0.16, 0.6, w, wall, back, top + 0.35, 0, w / 5, 0.3);
      const crest = extrude(g, (s) => s.moveTo(-1.2, 0).quadraticCurveTo(-1.1, 0.35, -0.6, 0.4).quadraticCurveTo(-0.45, 0.85, 0, 0.9).quadraticCurveTo(0.45, 0.85, 0.6, 0.4).quadraticCurveTo(1.1, 0.35, 1.2, 0), 0.14, S.clay, back - 0.1, top + 0.6, 0, 5);
      crest.rotation.y = -PI / 2;
      crest.position.x += 0.14;
      for (let i = 0; i < 6; i++) lathe(g, [[0.09, 0], [0.13, 0.14], [0.05, 0.25], [0, 0.4]], S.oxide, back, top + 0.65, -w / 2 + 0.2 + (i * (w - 0.4)) / 5, 6);
    } else {
      roof(4.3, 0, tiles, -0.35, sill + 1.9, 0.5);
      const cap = rod(g, 0.12, w + 0.2, S.clay, 3.42, 4.56, 0, 6);
      cap.rotation.x = PI / 2;
      for (const s of [-1, 1]) lathe(g, [[0.06, 0], [0.12, 0.12], [0, 0.4]], S.clay, 3.42, 4.6, s * w * 0.5, 6);
    }
    flat(g, 1.35, 1.35, kolams[n % 2], -1.15, 0.012, 0);
  }

  // ---- Shops for temple goods. They turn a little to the camera, so that their goods show.
  function shop(p, side, z, kind, seller) {
    const g = group(p, side * 3.6, 0, z, -side * 0.72); // local +z is the front
    for (const x of [-1.25, 1.25]) for (const d of [-0.6, 0.5]) rod(g, 0.04, 2.4, S.teak, x, 1.2, d, 5);
    const roof = block(g, 2.8, 0.05, 1.5, kind === 'lamps' || kind === 'fruit' ? weave : S.cloth, 0, 2.42, -0.02, 2, 2);
    roof.rotation.x = 0.2;
    box(g, 2.5, 1.5, 0.05, S.wood, 0, 1.45, -0.62); // a dark back wall makes the goods clear
    for (const [h, d] of [[0.6, 0.42], [0.85, 0.12], [1.1, -0.18]]) block(g, 1.95, h, 0.3, d === 0.42 ? S.cloth : S.teak, -0.27, h / 2, d);
    const row = (n, f) => { for (let i = 0; i < n; i++) f(-1.12 + ((i + 0.5) * 1.7) / n, i); };
    const heap = (x, y, d, r, m, high = 0.75) => ball(g, r, m, x, y, d, 8, 4).scale.y = high;
    const dish = (x, y, d, size) => rod(g, size * 0.8, 0.035, S.gold, x, y + 0.02, d, 8, size, false);
    const loop = (x, top, low, m, thick, d) => tube(g, [[x - 0.06, top, d], [x - 0.07, low + 0.2, d], [x, low, d + 0.01], [x + 0.07, low + 0.2, d], [x + 0.06, top, d]], thick, m, 8, 4);
    if (kind === 'flowers') { // garlands in rows, and baskets of loose flowers
      const colors = [S.marigold, S.jasmine, S.red, S.marigold, S.pink, S.jasmine];
      for (let i = 0; i < 10; i++) loop(-1.12 + i * 0.25, 2.15, 1.22 + (i % 2) * 0.16, colors[i % 6], 0.05, 0.46);
      row(6, (x, i) => loop(x, 2.1, 1.3, colors[(i + 2) % 6], 0.055, -0.5));
      row(4, (x, i) => { lathe(g, [[0.13, 0], [0.22, 0.13]], weave, x, 0.6, 0.42, 7); heap(x, 0.72, 0.42, 0.21, colors[i]); });
      row(4, (x, i) => { for (let k = 0; k < 2; k++) ring(g, 0.16 - k * 0.04, 0.045, colors[i + 1], x, 0.9 + k * 0.07, 0.12).rotation.x = PI / 2; });
    } else if (kind === 'lamps') { // clay lamps, brass lamps and hanging lamps
      row(6, (x) => diya(g, S, x, 0.61, 0.42));
      row(5, (x) => diya(g, S, x, 0.86, 0.12));
      row(4, (x, i) => lamp(g, S, x, 1.1, -0.18, 0.62 + (i % 2) * 0.2));
      for (let i = 0; i < 5; i++) { const x = -1 + i * 0.5; rod(g, 0.01, 0.3, S.gold, x, 2.05, 0.46, 3); lathe(g, [[0, 0], [0.13, 0.08], [0.14, 0.12]], S.gold, x, 1.8, 0.46); flameOn(g, S, x, 1.92, 0.46, 1.6); }
    } else if (kind === 'fruit') { // plates for the prayer: coconut, bananas and a flower
      row(3, (x) => {
        dish(x, 0.6, 0.42, 0.25);
        ball(g, 0.1, S.teak, x - 0.1, 0.72, 0.42);
        for (let k = 0; k < 3; k++) tube(g, [[x + 0.02 + k * 0.05, 0.66, 0.54], [x + 0.03 + k * 0.05, 0.74, 0.46], [x + 0.05 + k * 0.03, 0.78, 0.34]], 0.032, S.lemon, 3, 4);
        heap(x - 0.02, 0.68, 0.56, 0.06, S.red);
      });
      row(6, (x, i) => ball(g, 0.12, i % 2 ? S.teak : S.bark, x, 0.96, 0.12));
      row(3, (x) => ball(g, 0.12, S.teak, x, 1.14, 0.08));
      row(4, (x, i) => { // bundles of incense, and camphor in jars
        if (i % 2) { rod(g, 0.1, 0.22, S.white, x, 1.21, -0.18, 7, 0.1, false); rod(g, 0.105, 0.05, S.red, x, 1.33, -0.18, 7, 0.105, false); } else for (let k = 0; k < 4; k++) rod(g, 0.022, 0.55, [S.violet, S.pink, S.green, S.orange][k], x - 0.09 + k * 0.06, 1.37, -0.18, 4).rotation.z = 0.15 - k * 0.1;
      });
      for (const x of [-0.95, 0.75]) for (let k = 0; k < 7; k++) { const f = rod(g, 0.045, 0.24, S.lemon, x + Math.sin(k * 0.9) * 0.1, 1.95 - k * 0.075, 0.46 + Math.cos(k * 0.9) * 0.08, 4, 0.03); f.rotation.z = -Math.sin(k * 0.9) * 0.5; }
    } else if (kind === 'powder') { // heaps of kumkum and turmeric, with bangles behind
      const colors = [S.red, S.lemon, S.pink, S.orange, S.violet];
      row(4, (x, i) => { dish(x, 0.6, 0.42, 0.21); mesh(g, new THREE.ConeGeometry(0.18, 0.27, 8, 1, true), colors[i], x, 0.77, 0.42); });
      row(4, (x, i) => { dish(x, 0.85, 0.12, 0.2); mesh(g, new THREE.ConeGeometry(0.17, 0.24, 8, 1, true), colors[(i + 3) % 5], x, 1, 0.12); });
      for (let r = 0; r < 3; r++) for (let k = 0; k < 7; k++) { const b = rod(g, 0.1, 0.2, [S.red, S.green, S.gold, S.pink, S.blue][(k + r * 2) % 5], -1.03 + k * 0.24, 1.32 + r * 0.27, -0.3 - r * 0.08, 7); b.rotation.z = PI / 2; }
      for (let i = 0; i < 6; i++) ring(g, 0.11, 0.025, [S.gold, S.red, S.green][i % 3], -1 + i * 0.4, 1.98, 0.46);
    } else { // brass pots, bells, plates and small lamps
      const pot = [[0, 0], [0.13, 0.04], [0.17, 0.14], [0.07, 0.24], [0.12, 0.3]];
      row(4, (x, i) => (i % 2 ? lathe(g, [[0.13, 0], [0.1, 0.05], [0.07, 0.16], [0.02, 0.19], [0.03, 0.34], [0, 0.36]], S.gold, x, 0.6, 0.42) : lathe(g, pot, S.gold, x, 0.6, 0.42)));
      row(4, (x, i) => { if (i % 2) lathe(g, pot, S.copper, x, 0.85, 0.12); else { dish(x, 0.85, 0.12, 0.2); heap(x, 0.89, 0.12, 0.1, S.red); } });
      row(3, (x) => { const d = rod(g, 0.23, 0.03, S.gold, x, 1.38, -0.2, 10, 0.23, false); d.rotation.x = PI / 2 - 0.2; ball(g, 0.07, S.copper, x, 1.38, -0.18); });
      for (let i = 0; i < 6; i++) { const x = -1 + i * 0.4; rod(g, 0.01, 0.22, S.dark, x, 2.08, 0.46, 3); lathe(g, [[0.12, 0], [0.09, 0.06], [0.07, 0.16], [0, 0.2]], S.gold, x, 1.8, 0.46); }
    }
    person(g, S, { trim: 'gold', x: 0.98, z: 0, turn: -0.15, ...seller });
  }

  // ---- The street. One block that repeats, in a left part and a right part.
  rough = true;
  const mid = group(), left = group(), right = group();
  flat(mid, 16.8, BLOCK, paving, 0, 0, BLOCK / 2, 4, 6);
  for (const s of [-1, 1]) { box(mid, 0.12, 0.05, BLOCK, stone, s * 2.75, 0.01, BLOCK / 2); flat(mid, 16, BLOCK, S.bark, s * 16.4, -0.01, BLOCK / 2); }
  flat(mid, 3, 3, kolams[0], 0, 0.014, 4);
  flat(mid, 2.2, 2.2, kolams[1], 0, 0.014, 12);
  flat(mid, 3, 3, kolams[1], 0, 0.014, 19.5);
  house(left, -1, 3, 5.8, 0);
  house(left, -1, 17.1, 4.6, 1, true);
  house(left, -1, 21.7, 4.4, 2);
  house(right, 1, 2.4, 4.7, 3, true);
  house(right, 1, 7.6, 5.4, 0);
  house(right, 1, 13.1, 5.2, 1);
  house(right, 1, 19.8, 7.8, 2);
  shop(left, -1, 6.6, 'flowers', { woman: true, wear: 'violet', flowers: true });
  shop(left, -1, 14.8, 'powder', { woman: true, wear: 'teal', trim: 'orange' });
  shop(left, -1, 19.4, 'fruit', { wear: 'blue', style: 'lungi', low: 'teal', hair: 'grey', skin: 'skin3' });
  shop(right, 1, 5, 'lamps', { wear: 'cream', style: 'trousers', low: 'dark', skin: 'skin2' });
  shop(right, 1, 10.7, 'brass', { woman: true, wear: 'green', trim: 'red', skin: 'skin3' });
  shop(right, 1, 16.4, 'flowers', { wear: 'red', style: 'lungi', low: 'blue' });
  palm(left, -9.6, 4, 7.4, 0.8); palm(left, -8.7, 15, 6.4, -0.7); palm(right, 9.6, 9, 7.8, -0.9); palm(right, 8.9, 21, 6.6, 0.6);
  person(left, S, { sit: true, wear: 'teal', style: 'lungi', low: 'violet', hair: 'grey', x: -4.75, y: 0.62, z: 1.2, turn: 1.4, skin: 'skin2' });
  person(left, S, { woman: true, wear: 'green', trim: 'lemon', style: 'churidar', x: -2.5, z: 14.2, turn: -2.2 });
  person(right, S, { woman: true, sit: true, wear: 'pink', trim: 'gold', hair: 'grey', skin: 'skin2', x: 4.8, y: 0.62, z: 9.4, turn: -1.4 });
  person(right, S, { sit: true, wear: 'blue', style: 'trousers', low: 'dark', skin: 'skin3', x: 4.8, y: 0.62, z: 20.8, turn: -1.7 });
  person(right, S, { wear: 'lime', style: 'trousers', low: 'blue', x: 2.5, z: 4.3, turn: 2.2, skin: 'skin2' });
  const festoons = group(); // banana stems, poles and flower strings over the street
  for (const s of [-1, 1]) { rod(s < 0 ? left : right, 0.05, 5, S.teak, s * 4, 2.5, 9.2, 6); banana(s < 0 ? left : right, S, s * 3.9, 0, 9.3, 1, s > 0 ? PI : 0); }
  for (const s of [-1, 1]) swag(festoons, S, [s * 4, 4.9, 9.2], [0, 5, 9.2], 0.55, 13, true, 1.25);
  tube(festoons, [[-4, 4.95, 9.2], [0, 5, 9.2], [4, 4.95, 9.2]], 0.015, S.dark, 4, 3);

  const street = [[bake(mid, world, 3), 0], [bake(left, world, 3, -1), -1], [bake(right, world, 3, 1), 1], [bake(festoons, world, 3), 2]];

  rough = false;

  // The gap in the left houses holds a chariot or a tree on a stone seat, in turn.
  function chariot() {
    const g = group();
    for (const s of [-1, 1]) for (const z of [-0.75, 0.75]) {
      const w = group(g, s * 1.05, 0.62, z);
      const r = rod(w, 0.62, 0.2, V.teak, 0, 0, 0, 18, 0.62, false);
      r.rotation.z = PI / 2;
      for (const [q, m, d] of [[0.5, V.wood, 0.11], [0.2, V.gold, 0.14]]) rod(w, q, 0.03, m, s * d, 0, 0, 14, q, false).rotation.z = PI / 2;
      for (let k = 0; k < 8; k++) { const b = box(w, 0.03, 0.4, 0.05, V.gold, s * 0.13, Math.cos(k * 0.785) * 0.33, Math.sin(k * 0.785) * 0.33); b.rotation.x = k * 0.785; }
    }
    [[1.75, 0.36, 0.85], [2.05, 0.42, 1.25], [2.4, 0.42, 1.68], [2.75, 0.16, 1.98]].forEach(([w, h, y], i) => { block(g, w, h, w, carving, 0, y, 0, 1.4); box(g, w + 0.1, 0.05, w + 0.1, i % 2 ? V.red : V.gold, 0, y + h / 2, 0); });
    for (const x of [-1, 1]) for (const z of [-1, 1]) { rod(g, 0.09, 1.7, V.cloth, x * 0.95, 2.95, z * 0.95, 8); rod(g, 0.07, 0.5, V.lime, x * 1.2, 2.4, z * 1.2, 6); }
    block(g, 1.1, 0.9, 1.1, carving, 0, 2.5, 0); // the empty seat, with flowers
    ball(g, 0.42, V.marigold, 0, 3, 0, 10, 5).scale.y = 0.6;
    const cover = (r, r2, h, y) => { const c = mesh(g, tile(new THREE.CylinderGeometry(r2, r, h, 8, 1, true), 2, 1).rotateY(PI / 8), V.cloth, 0, y, 0); return c; };
    cover(1.55, 1.5, 0.5, 3.75); cover(1.5, 1.25, 0.55, 4.25); cover(1.3, 0.85, 0.6, 4.8); cover(0.85, 0.25, 0.6, 5.4);
    lathe(g, [[0.25, 0], [0.12, 0.1], [0.24, 0.28], [0.08, 0.45], [0.05, 0.65], [0, 0.8]], V.gold, 0, 5.65, 0, 10);
    for (const s of [-1, 1]) for (const z of [-1, 1]) { swag(g, V, [s * 1.5, 3.5, -1.5 * z], [s * 1.5, 3.5, 0], 0.3, 7, false, 1.3); swag(g, V, [-1.5 * s, 3.5, z * 1.5], [0, 3.5, z * 1.5], 0.3, 7, false, 1.3); }
    for (const s of [-1, 1]) tube(g, [[s * 0.5, 0.7, 1], [s * 0.6, 0.1, 1.7], [s * 0.3, 0.05, 2.4]], 0.05, V.bark, 8, 5);
    return g;
  }
  function shade() { // an old tree on a round stone seat
    const g = group();
    rod(g, 1.5, 0.6, stone, 0, 0.3, 0, 14, 1.45, false);
    rod(g, 1.55, 0.08, V.oxide, 0, 0.62, 0, 14, 1.55, false);
    tube(g, [[0, 0.5, 0], [0.15, 1.6, 0.1], [-0.1, 2.8, 0]], 0.34, V.bark, 6, 8);
    for (let i = 0; i < 5; i++) { const a = i * 1.257; tube(g, [[0, 2.2, 0], [Math.sin(a) * 0.7, 3, Math.cos(a) * 0.7], [Math.sin(a) * 1.3, 3.7, Math.cos(a) * 1.3]], 0.11, V.bark, 4, 5); rod(g, 0.03, 1.9, V.bark, Math.sin(a) * 0.9, 1.9, Math.cos(a) * 0.9, 4); }
    for (let i = 0; i < 13; i++) { const a = i * 2.4, r = Math.sqrt(i / 13) * 1.8; const c = mesh(g, new THREE.IcosahedronGeometry(0.75 - (i % 3) * 0.1, 1), i % 3 ? V.green : V.lime, Math.sin(a) * r, 4.4 - r * 0.35 + (i % 2) * 0.25, Math.cos(a) * r); c.scale.y = 0.7; }
    lamp(g, V, 0.95, 0.66, 0.5, 0.7); lamp(g, V, 0.95, 0.66, -0.5, 0.7);
    person(g, V, { sit: true, wear: 'blue', style: 'lungi', low: 'green', x: 0.95, y: 0.66, z: 0, turn: PI / 2 });
    const cow = cattle(g, V, { horn: 'blue' });
    cow.g.position.set(2.2, 0, -1.3);
    cow.g.rotation.y = 0.5;
    return g;
  }
  const gaps = [chariot(), shade()].map((g, i) => { const b = bake(g, world, 0, -1); b.position.x = i ? -5.9 : -5.6; return b; });

  // ---- The tower. Its middle is x = 0 and its front looks at +z.
  const tower = group();
  const T = {
    base: stone, tier: art('tier', 0xe6cfa2, { glow: 0.28 }), cream: mat('t-cream', 0xf6e8c6, { glow: 0.2 }), coral: mat('t-coral', 0xd9604a, { glow: 0.2 }), sky: mat('t-sky', 0x3f9fb4, { glow: 0.2 }),
    leaf: mat('t-leaf', 0x6aa955, { glow: 0.2 }), sun: mat('t-sun', 0xeba62c, { glow: 0.2 }), rose: mat('t-rose', 0xd86a98, { glow: 0.2 }), dusk: mat('t-dusk', 0x5f7cc4, { glow: 0.2 }),
    dark: mat('t-dark', 0x5a3a42), gold: mat('t-gold', 0xf0b83c, { shine: 0.78, glow: 0.4 }), bead: mat('t-bead', 0xfff0b0, { glow: 1.8 }), glow: mat('t-glow', 0xf0a040, { glow: 1.1 }),
  };
  const hues = [T.coral, T.sky, T.sun, T.leaf, T.rose, T.dusk];
  const hue = (i) => hues[((i % 6) + 6) % 6];
  // A curved ledge all around: a tall ring with four sides.
  const ledge = (w, d, h, out, m, y) => {
    const g = new THREE.CylinderGeometry(0.72, 0.72, 1, 4, 2, false).rotateY(PI / 4), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { const up = a.getY(i), k = up > 0.4 ? 0.15 : up < -0.4 ? 1 : 0.85; a.setXYZ(i, Math.sign(a.getX(i)) * (Math.abs(a.getX(i)) < 0.01 ? 0 : w / 2 + out * k), up * h, Math.sign(a.getZ(i)) * (Math.abs(a.getZ(i)) < 0.01 ? 0 : d / 2 + out * k)); }
    g.computeVertexNormals();
    return mesh(tower, g, m, 0, y + h / 2, 0);
  };
  const kudu = (x, y, z, r, m, turn = 0) => { // a horseshoe arch with a dark middle
    const g = group(tower, x, y, z, turn);
    ring(g, r, r * 0.28, m, 0, 0, 0, 3, 8, PI * 1.3).rotation.z = -PI * 0.15;
    mesh(g, new THREE.CircleGeometry(r * 0.85, 8), T.dark, 0, 0, 0);
    mesh(g, new THREE.ConeGeometry(r * 0.3, r * 0.7, 4), T.gold, 0, r * 1.45, 0);
  };
  function statue(x, y, z, h, i, turn = 0) { // a plain guardian figure of painted plaster
    const g = group(tower, x, y, z, turn), a = hue(i), b = hue(i + 2);
    g.scale.setScalar(h);
    mesh(g, new THREE.CylinderGeometry(0.1, 0.17, 0.42, 6, 1, true), a, 0, 0.21, 0);
    mesh(g, new THREE.CylinderGeometry(0.15, 0.1, 0.28, 6, 1, true), hue(i + 4), 0, 0.55, 0);
    mesh(g, new THREE.IcosahedronGeometry(0.1, 0), i % 2 ? T.cream : b, 0, 0.77, 0);
    mesh(g, new THREE.ConeGeometry(0.09, 0.24, 6), T.gold, 0, 0.94, 0);
    for (const s of [-1, 1]) { const r = mesh(g, new THREE.CylinderGeometry(0.035, 0.035, 0.3, 4, 1, true), i % 2 ? T.cream : b, s * 0.2, 0.56 + ((i + s) % 2 ? 0.1 : 0), 0.03); r.rotation.z = s * ((i + s) % 2 ? 2.3 : 0.5); }
  }
  function shrine(x, y, z, w, h, i, long = false, turn = 0) { // a small shrine: a square one with a dome, or a long one with a vault
    const g = group(tower, x, y, z, turn), m = hue(i);
    box(g, w * 0.8, h * 0.5, 0.3, T.cream, 0, h * 0.25, 0);
    face(g, w * 0.36, h * 0.4, T.dark, 0, h * 0.24, 0.156);
    for (const s of [-1, 1]) box(g, w * 0.1, h * 0.5, 0.06, hue(i + 1), s * w * 0.32, h * 0.25, 0.17);
    box(g, w, h * 0.09, 0.42, hue(i + 3), 0, h * 0.54, 0);
    if (long) {
      const v = mesh(g, new THREE.CylinderGeometry(0.2, 0.2, w * 0.92, 8, 1, false, 0, PI).rotateY(-PI / 2).rotateZ(PI / 2), m, 0, h * 0.58, 0);
      v.scale.y = (h * 0.32) / 0.2;
      for (const s of [-1, 0, 1]) mesh(g, new THREE.ConeGeometry(0.035, 0.18, 5), T.gold, s * w * 0.3, h * 0.96, 0);
    } else {
      const d = mesh(g, new THREE.SphereGeometry(w * 0.42, 8, 3, 0, PI * 2, 0, PI / 2), m, 0, h * 0.58, 0);
      d.scale.set(1, (h * 0.32) / (w * 0.42), 0.6);
      mesh(g, new THREE.ConeGeometry(0.04, 0.2, 5), T.gold, 0, h * 0.98, 0);
    }
  }

  // The stone part, with a doorway that is taller than the houses.
  const BASE = 4.9, gate = 1.45;
  for (const s of [-1, 1]) {
    const w = 5.6 - gate, x = s * (gate + w / 2);
    block(tower, w, BASE, 5.4, stone, x, BASE / 2, 0, 1.2, 1.3);
    for (const [y, h, out] of [[0, 0.35, 0.3], [0.35, 0.22, 0.18], [0.72, 0.14, 0.14], [2.6, 0.12, 0.1], [BASE - 0.75, 0.16, 0.12]]) block(tower, w + out, h, 5.4 + out * 2, stone, x + s * out / 2, y + h / 2, 0, 1.2, 0.1);
    for (let i = 0; i < 5; i++) { // stone pillars with brackets
      const px = s * (gate + 0.28 + i * 0.88);
      box(tower, 0.24, 3.2, 0.16, stone, px, 2.4, 2.78);
      box(tower, 0.44, 0.16, 0.24, stone, px, 3.9, 2.8);
      if (i < 4) { extrude(tower, (q) => q.moveTo(-0.2, 0).lineTo(-0.2, 0.9).quadraticCurveTo(-0.18, 1.2, 0, 1.3).quadraticCurveTo(0.18, 1.2, 0.2, 0.9).lineTo(0.2, 0), 0.02, T.dark, px + s * 0.44, 1.05, 2.71, 4); statue(px + s * 0.44, 1.05, 2.8, 1.1, i + (s > 0 ? 2 : 0)); }
    }
    box(tower, 0.3, 4.3, 0.36, T.cream, s * (gate - 0.02), 2.15, 2.74); // the frame of the doorway
    for (let k = 0; k < 6; k++) box(tower, 0.34, 0.07, 0.4, k % 2 ? T.coral : T.gold, s * (gate - 0.02), 0.5 + k * 0.7, 2.75);
    const leafDoor = box(tower, 0.1, 3.9, 1.15, S.teak, s * (gate - 0.12), 1.95, 1.9);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) ball(tower, 0.05, T.gold, s * (gate - 0.19), 0.5 + r * 0.75, 1.5 + c * 0.38, 5, 3);
    leafDoor.rotation.y = 0;
    banana(tower, V, s * 1.75, 0, 3.2, 1.35, s > 0 ? PI : 0);
    lamp(tower, V, s * 1.15, 0, 3.4, 1.2);
  }
  block(tower, gate * 2 + 0.2, 0.9, 5.4, stone, 0, BASE - 0.45, 0, 0.6, 0.25);
  box(tower, gate * 2 + 0.3, 0.26, 0.4, T.coral, 0, 4.12, 2.76);
  kudu(0, 4.5, 2.95, 0.26, T.sun);
  for (const s of [-1, 1]) swag(tower, V, [s * gate, 4.02, 2.98], [0, 4.02, 2.98], 0.3, 7, true, 1.5);
  face(tower, gate * 2, 4.1, T.dark, 0, 2, -2.2);
  extrude(tower, (q) => q.moveTo(-0.7, 0).lineTo(-0.7, 2.1).quadraticCurveTo(-0.6, 2.9, 0, 3.1).quadraticCurveTo(0.6, 2.9, 0.7, 2.1).lineTo(0.7, 0), 0.05, T.glow, 0, 0, -2.1, 5); // the lit court
  for (const y of [1.2, 1.9, 2.5]) for (const s of [-1, 1]) flameOn(tower, V, s * 0.45, y, -1.9, 2);
  ledge(11.2, 5.4, 0.5, 0.42, T.cream, BASE);

  // The painted storeys. Each one is smaller than the one below it.
  const TIERS = 8;
  let y = BASE + 0.5;
  for (let i = 0; i < TIERS; i++) {
    const t = i / (TIERS - 1), w = 9.9 - 5.3 * t ** 0.92, d = 4.7 - 2.3 * t, h = 1.42 - 0.42 * t, z = d / 2;
    const bays = [4, 4, 3, 3, 3, 2, 2, 2][i];
    const body = block(tower, w, h, d, T.tier, 0, y + h / 2, 0, bays / 2, 1);
    body.geometry.attributes.uv.needsUpdate = true;
    // the opening in the middle of each storey, between two guardians
    const ow = 0.5 - 0.1 * t;
    box(tower, ow * 2.5, h * 0.95, 0.24, T.cream, 0, y + h * 0.47, z + 0.1);
    face(tower, ow * 1.2, h * 0.7, T.dark, 0, y + h * 0.38, z + 0.23);
    for (const s of [-1, 1]) { box(tower, 0.12, h * 0.9, 0.12, hue(i), s * ow * 0.85, y + h * 0.45, z + 0.24); statue(s * ow * 1.75, y, z + 0.22, h * 0.86, i + (s > 0 ? 1 : 4)); }
    const many = Math.round((w / 2 - ow * 2.4) / 0.62);
    for (let k = 0; k < many; k++) for (const s of [-1, 1]) {
      const x = s * (ow * 2.5 + 0.2 + ((k + 0.5) * (w / 2 - ow * 2.5 - 0.2)) / many);
      if ((k + i) % 2) statue(x, y, z + 0.16, h * 0.74, i + k * 2 + (s > 0 ? 1 : 0));
      else shrine(x, y, z + 0.13, 0.56, h * 0.9, i + k, false);
    }
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) (k ? statue : shrine)(...(k ? [s * (w / 2 + 0.14), y, 0.7, h * 0.74, i, s * PI / 2] : [s * (w / 2 + 0.1), y, z - 0.45, 0.55, h * 0.9, i, false, s * PI / 2]));
    y += h;
    box(tower, w + 0.12, 0.09, d + 0.12, T.dark, 0, y - 0.09, 0);
    ledge(w, d, 0.24, 0.32, [T.coral, T.sky, T.sun, T.leaf][i % 4], y - 0.06);
    const row = Math.round(w / 0.95);
    for (let k = 0; k < row; k++) kudu(-w / 2 + ((k + 0.5) * w) / row, y + 0.05, z + 0.3, 0.12, hue(k + i));
    for (let k = 0; k <= row * 2; k++) mesh(tower, new THREE.OctahedronGeometry(0.045), T.bead, -w / 2 - 0.25 + (k * (w + 0.5)) / (row * 2), y - 0.1, z + 0.33);
    y += 0.18;
  }
  { // the crown: a barrel vault with horseshoe ends and a row of gold pots
    const w = 4.7, d = 2.1;
    block(tower, w - 0.5, 0.55, d - 0.3, T.tier, 0, y + 0.27, 0, 1, 1);
    for (let k = 0; k < 6; k++) statue(-1.9 + k * 0.76, y, d / 2 - 0.02, 0.56, k);
    ledge(w - 0.3, d - 0.2, 0.22, 0.28, T.cream, y + 0.52);
    y += 0.72;
    const vault = new THREE.Shape().moveTo(-0.95, 0).bezierCurveTo(-1.5, 0.7, -0.85, 1.35, 0, 1.75).bezierCurveTo(0.85, 1.35, 1.5, 0.7, 0.95, 0);
    const v = mesh(tower, new THREE.ExtrudeGeometry(vault, { depth: w, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -w / 2).rotateY(PI / 2), T.sky, 0, y, 0);
    v.scale.z = 0.95;
    for (let k = 0; k <= 8; k++) { const r = tube(tower, [[0, 0, 0.93], [0, 0.55, 1.2], [0, 1.15, 0.72], [0, 1.74, 0]], 0.055, k % 2 ? T.sun : T.coral, 6, 4); r.position.set(-w / 2 + (k * w) / 8, y, 0.02); }
    kudu(0, y + 0.7, 1.22, 0.46, T.sun); for (const s of [-1, 1]) { kudu(s * 1.3, y + 0.5, 1.2, 0.26, T.rose); const e = extrude(tower, (q) => q.moveTo(-1.05, 0).bezierCurveTo(-1.75, 0.8, -0.95, 1.55, 0, 2.15).bezierCurveTo(0.95, 1.55, 1.75, 0.8, 1.05, 0), 0.16, T.sun, s * (w / 2 + 0.02), y - 0.02, 0, 7); e.rotation.y = PI / 2; e.position.x -= 0.08; }
    box(tower, w, 0.1, 0.24, T.cream, 0, y + 1.76, 0);
    for (let k = 0; k < 7; k++) lathe(tower, [[0.13, 0], [0.07, 0.08], [0.2, 0.26], [0.17, 0.42], [0.06, 0.52], [0.1, 0.58], [0.04, 0.68], [0, 0.98]], T.gold, -w / 2 + 0.3 + (k * (w - 0.6)) / 6, y + 1.8, 0, 8).scale.set(1.15, 1.2, 1.15);
  }
  const TOP = y + 2.8;
  const stripes = art('stripes', 0xd9b49c, { glow: 0.12 });
  for (const s of [-1, 1]) { // the temple wall and two stone lamp pillars
    block(tower, 26, 4.7, 0.6, stripes, s * 18.4, 2.35, 0.6, 6.5, 1);
    box(tower, 26, 0.22, 0.95, T.cream, s * 18.4, 4.78, 0.6);
    for (let k = 0; k < 7; k++) { shrine(s * (6.6 + k * 1.9), 4.86, 0.7, 0.75, 0.85, k, k % 3 === 1); }
  }
  const far = bake(tower, world, 0, 0, true);
  far.position.z = WALL - 2.7;
  far.traverse((o) => { o.castShadow = false; });

  const gateBell = group(world, 0, 4, WALL + 0.45); // the temple bell hangs in the doorway
  rod(gateBell, 0.03, 0.3, T.gold, 0, -0.15, 0, 5);
  lathe(gateBell, [[0.36, -0.95], [0.29, -0.86], [0.22, -0.5], [0.12, -0.32], [0, -0.28]], T.gold, 0, 0, 0, 12);
  ball(gateBell, 0.09, T.dark, 0, -0.98, 0, 6, 5);

  // ---- Spud is a devotee. He has legs in a white veshti and a plate for the prayer.
  const hips = group();
  lathe(hips, [[0.2, 0.34], [0.27, 0.46], [0.33, 0.6], [0.3, 0.7], [0, 0.72]], V.white, 0, 0, 0, 18);
  lathe(hips, [[0.335, 0.6], [0.35, 0.65], [0.325, 0.7]], V.gold, 0, 0, 0, 18); // the border at the waist
  const towel = loft(hips, [[-0.27, 0.92, 0.2, 0.09, 0.02], [-0.28, 1.2, 0.17, 0.09, 0.02], [-0.27, 1.4, 0.06, 0.09, 0.03], [-0.27, 1.4, -0.06, 0.09, 0.03], [-0.28, 1.2, -0.17, 0.09, 0.02], [-0.27, 0.98, -0.2, 0.09, 0.02]], V.blue, 8, true);
  towel.name = 'towel'; // a plain cotton towel on one shoulder
  bake(hips, rider);
  const spudSkin = mat('spud-leg', 0xb98a52);
  const legs = [-1, 1].map((s) => {
    const l = group(), cloth = lathe(l, [[0.165, -0.36], [0.17, -0.3], [0.18, -0.1], [0.15, 0.06]], V.white, 0, 0, 0, 14);
    cloth.scale.z = 0.9;
    lathe(l, [[0.172, -0.37], [0.176, -0.31]], V.gold, 0, 0, 0, 14).scale.z = 0.9;
    rod(l, 0.05, 0.24, spudSkin, 0, -0.42, 0, 8, 0.06);
    ball(l, 0.09, spudSkin, 0, -0.525, -0.05, 10, 7).scale.set(0.85, 0.6, 1.5);
    const b = bake(l, rider);
    b.position.set(s * 0.15, 0.58, 0);
    return b;
  });
  const offering = group();
  lathe(offering, [[0, 0], [0.22, 0], [0.31, 0.05], [0.3, 0.06], [0.2, 0.02]], V.gold, 0, 0, 0, 20);
  ball(offering, 0.11, V.teak, -0.08, 0.13, 0.05, 10, 8).scale.y = 1.1;
  mesh(offering, new THREE.ConeGeometry(0.035, 0.09, 5), V.bark, -0.08, 0.28, 0.05);
  for (let k = 0; k < 4; k++) tube(offering, [[0.04 + k * 0.05, 0.05, 0.17], [0.06 + k * 0.05, 0.15, 0.08], [0.08 + k * 0.035, 0.18, -0.06]], 0.033, V.lemon, 6, 6);
  for (const [x, z, m] of [[-0.14, -0.13, V.red], [0, -0.17, V.jasmine], [0.12, -0.15, V.marigold], [-0.2, 0.02, V.marigold], [-0.02, 0.2, V.pink]]) ball(offering, 0.065, m, x, 0.08, z, 7, 5);
  tube(offering, [[0, -0.01, 0], [-0.1, -0.1, 0.03], [-0.24, -0.12, 0.05]], 0.04, spudSkin, 6, 6); // the hand below the plate
  const plate = bake(offering, rider);

  // ---- Devotees who walk to the temple or come back. The Motion layer shows them.
  const walkers = [
    [{ woman: true, wear: 'red', trim: 'gold', carry: 'basket' }, -2.1, -6, 0.5], [{ wear: 'teal', carry: 'plate', skin: 'skin2' }, -1.75, -11, 0.35],
    [{ woman: true, wear: 'teal', trim: 'orange', skin: 'skin3', flowers: true }, 2.2, -8, 0.45], [{ wear: 'orange', style: 'trousers', low: 'dark' }, 2.35, -14, -0.7],
    [{ woman: true, style: 'churidar', wear: 'violet', trim: 'lemon', low: 'lemon', carry: 'plate' }, 1.7, -13, 0.4], [{ wear: 'blue', style: 'lungi', low: 'green', hair: 'grey', skin: 'skin2' }, -2.35, -16, -0.8],
    [{ woman: true, style: 'frock', wear: 'pink', size: 0.66 }, 1.6, 6, 0.55], [{ style: 'shorts', wear: 'lemon', low: 'blue', skin: 'skin3', size: 0.7 }, -1.9, 9, 0.5],
    [{ woman: true, wear: 'orange', trim: 'violet', skin: 'skin2', hair: 'grey' }, 2.1, 13, -0.6], [{ style: 'shorts', wear: 'red', low: 'dark', size: 0.6 }, 1.75, -8.4, 0.45],
  ].map(([look, x, z, speed], i) => ({ g: bake(group().add(person(null, V, look)), others), x, z, speed, i }));
  const calf = (() => {
    const { g } = cattle(null, V, { horn: 'green', dress: false });
    const b = bake(g, others);
    b.scale.setScalar(0.72);
    return b;
  })();

  // Pigeons that live on the tower. The bell sends them up.
  const bird = group();
  ball(bird, 0.09, V.white, 0, 0, 0, 6, 4).scale.z = 2;
  ball(bird, 0.06, V.white, 0, 0.05, -0.2, 5, 4);
  const BIRDS = 10;
  const flock = [bake(bird).children[0].geometry, ...[-1, 1].map((s) => new THREE.BoxGeometry(0.36, 0.015, 0.17).translate(s * 0.18, 0, 0))].map((g) => {
    const m = new THREE.InstancedMesh(g, V.white, BIRDS);
    m.frustumCulled = false;
    world.add(m);
    return m;
  });

  const PETALS = 260; // petals that fall on Spud
  const petalMaterial = [V.red, V.orange, V.pink];
  const petals = petalMaterial.map((m) => { const p = new THREE.InstancedMesh(new THREE.CircleGeometry(0.055, 5).scale(1, 1.5, 1), m, Math.ceil(PETALS / 3)); p.frustumCulled = false; p.visible = false; world.add(p); return p; });

  // ---- Giant things for the miniature style
  const propsAt = [];
  const prop = (g, x, z) => { const b = bake(g, props); b.position.x = x; propsAt.push([b, z, Math.sign(x)]); };
  const cup = group(); // a steel tumbler for coffee, in its bowl
  const steel = mat('steel', 0xc9ced4, { shine: 0.85 });
  lathe(cup, [[0, 0.02], [1.1, 0.02], [1.2, 0.7], [1.32, 0.74], [1.1, 0.7], [1, 0.1]], steel, 0, 0, 0, 28);
  lathe(cup, [[0, 0.1], [0.62, 0.1], [0.78, 2], [0.88, 2.06], [0.74, 2], [0.72, 1.8], [0, 1.8]], steel, 0, 0, 0, 28);
  rod(cup, 0.73, 0.02, mat('coffee', 0x9a6238, { shine: 0.7 }), 0, 1.85, 0, 24, 0.73, false);
  prop(cup, -3.6, -7);
  const top = group(); // a wooden spinning top
  lathe(top, [[0.03, 0], [0.05, 0.3], [0.5, 0.9], [0.95, 1.5], [0.9, 1.9], [0.3, 2.1], [0.25, 2.5], [0, 2.5]], V.red, 0, 0, 0, 24).rotation.z = 0.3;
  for (const [r, h] of [[0.62, 1.05], [0.86, 1.35], [0.97, 1.6]]) lathe(top, [[r, h], [r + 0.03, h + 0.07], [r, h + 0.14]], V.gold, 0, 0, 0, 24).rotation.z = 0.3;
  prop(top, 3.5, -12);

  // ---- Motion
  let now = 0;
  const began = { bell: -99, petals: -99 };
  const start = (name) => () => { began[name] = now; };
  const dummy = new THREE.Object3D();
  const hash = (i) => { const v = Math.sin(i * 127.1) * 43758.5; return v - Math.floor(v); };

  function update({ time, moved, camera }) {
    now = time;
    const gone = moved * PACE;
    const back = camera.z < -1.5; // the camera looks away from the temple
    const at = (((gone % BLOCK) + BLOCK) % BLOCK) - BLOCK * (back ? 1 : 2);
    for (const [part, side] of street) {
      part.position.z = at;
      // Skip the part behind the camera, and the flower strings that come near the camera.
      const last = side === 2 ? at + 9.2 : at, end = side === 2 && !back ? -1 : camera.z + 2;
      for (const m of part.children) m.count = back ? 3 : [0, 1, 2].filter((i) => last + i * BLOCK < end).length;
      part.visible = side !== 2 || camera.y < 5;
    }
    far.visible = gateBell.visible = !back;
    gaps.forEach((g, i) => {
      g.position.z = wrap(i * BLOCK + 11.9, gone, BLOCK * 2, back ? 12 : 36);
    });
    for (const [g, z, side] of propsAt) { g.position.z = wrap(z, gone, BLOCK, back ? 4 : 20); }

    const step = gone * 6; // the feet follow the distance
    legs.forEach((l, i) => {
      const swing = step + i * PI;
      l.rotation.x = Math.sin(swing) * 0.5;
      l.position.y = 0.58 + Math.max(0, Math.cos(swing)) * 0.06;
    });
    plate.position.set(0.66, 1.02 + Math.abs(Math.sin(step)) * 0.025, -0.12);
    plate.rotation.z = Math.sin(step) * 0.03;

    for (const { g, x, z, speed, i } of walkers) { // near the tower they walk through the doorway
      const on = wrap(z - speed * time, gone, 38, 21.5);
      const near = Math.min(1, Math.max(0, (on + 21) / 6));
      g.position.set(x * (0.35 + 0.65 * near), Math.abs(Math.sin(time * 4.5 + i)) * 0.03, on);
      g.rotation.set(0, speed > 0 ? PI : 0, Math.sin(time * 4.5 + i) * 0.03);
      g.scale.setScalar(Math.min(1, Math.max(0.01, (on + 21.5) / 1.5)));
    }
    const walk = wrap(-17 - 0.3 * time, gone, 38, 20);
    calf.position.set(-2.6, 0, walk);
    calf.rotation.z = Math.sin(time * 3) * 0.015;
    calf.visible = walk > -19;

    const ring_ = now - began.bell;
    gateBell.rotation.z = Math.sin(time * 1.1) * 0.03 + (ring_ < 5 ? Math.sin(ring_ * 7) * 0.65 * Math.exp(-ring_ * 0.6) : 0);
    const flight = ring_ < 7 ? Math.sin((ring_ / 7) * PI) : 0;
    for (let i = 0; i < BIRDS; i++) {
      const a = time * (0.35 + (i % 3) * 0.06) + i * 0.63, r = 5.5 + (i % 4) * 0.8 + flight * 3;
      dummy.position.set(Math.cos(a) * r, 13.5 + (i % 5) * 0.9 + Math.sin(a * 2 + i) * 0.5 + flight * 1.5, WALL + 3 + Math.sin(a) * 3);
      dummy.scale.setScalar(1);
      flock.forEach((m, k) => {
        dummy.rotation.set(0, PI - a, k ? (k - 1.5) * 2 * Math.sin(time * (9 + flight * 6) + i) * 0.7 : 0);
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
      });
    }
    for (const m of flock) { m.visible = !back; m.instanceMatrix.needsUpdate = true; }

    const fall = now - began.petals;
    petals.forEach((p, k) => {
      p.visible = fall < 7;
      if (!p.visible) return;
      for (let i = 0; i < p.count; i++) {
        const n = i * 3 + k, late = hash(n) * 2.5, t = Math.max(0, fall - late), down = 5.4 - t * (1.1 + hash(n + 9) * 0.6);
        dummy.position.set((hash(n + 3) - 0.5) * 5 + Math.sin(t * 2.4 + n) * 0.25, Math.max(0.03, down), (hash(n + 5) - 0.6) * 7 + (down < 0.03 ? 0.4 : 0));
        dummy.rotation.set(down > 0.03 ? t * 3 + n : -PI / 2, n, t);
        dummy.scale.setScalar(t > 0 && fall < 6.5 ? 1 : 0.001);
        dummy.updateMatrix();
        p.setMatrixAt(i, dummy.matrix);
      }
      p.instanceMatrix.needsUpdate = true;
    });
  }

  return {
    world, rider, others, props, update,
    seat: [0, 1, 0],
    wheels: [[-0.15, 0], [0.15, 0]],
    lamps: [],
    labels: [['Temple tower', 0, TOP - 2, WALL - 2.7], ['Car Street', 2.4, 0.3, -6], ['Garland shop', -3.6, 2.6, -5], ['Old houses', 4.6, 3.4, -9]],
    ground: { paved: true, y: 0, width: 5.4, length: 44, pace: PACE },
    base: 0x9a8468,
    sky: { day: 0xf2d9b0, night: 0x2c2748, dayArt: 'sky-day', nightArt: 'sky-night' },
    actions: [
      { label: 'Temple bell', sound: 'call', run: start('bell') },
      { label: 'Shower petals', sound: 'cheer', run: start('petals') },
    ],
    lane: 2.6, // the camera stays between the shops
    views: {
      chase: { position: [0, 2.9, 5], target: [0, 2.85, -3], fov: 62 },
      low: { position: [1.5, 0.5, 3.9], target: [-0.1, 2.1, -3], fov: 66 },
      side: { position: [2.5, 2.1, 3.2], target: [-0.3, 1.4, -0.6], fov: 58 },
    },
  };
}
