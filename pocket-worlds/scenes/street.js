// The city street. The rickshaw stays at the origin and the street moves past it.
// The street is two different blocks of 24 units. Each block is baked into one mesh for each material and drawn twice.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const BLOCK = 24, LOOP = 48;

export default function create({ THREE, paint, kit }) {
  const { mesh, box, wrap } = kit;
  const mat = (name, color, extra) => paint.material(name, { color, ...extra });
  const group = (parent, x = 0, y = 0, z = 0, turn = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = turn;
    parent?.add(g);
    return g;
  };
  const world = group(), rider = group(), others = group(), props = group();

  // Shapes. `detail` is 0 for the street, 1 for the traffic and 2 for the rickshaw of Spud.
  let detail = 0;
  const few = (n, street, traffic) => (detail > 1 ? n : Math.min(n, detail ? traffic : street));
  const ring = (r, thick, a, b, arc) => new THREE.TorusGeometry(r, thick, few(a, 3, 4), few(b, 8, 11), arc);
  const rod = (p, r, h, m, x, y, z, sides = 6, top = r, open = false) => mesh(p, new THREE.CylinderGeometry(top, r, h, few(sides, 5, 7), 1, open), m, x, y, z);
  const ball = (p, r, m, x, y, z, a = 10, b = 7) => mesh(p, new THREE.SphereGeometry(r, few(a, 6, 6), few(b, 3, 4)), m, x, y, z);
  const soft = (p, w, h, d, r, m, x, y, z, smooth = 2) => mesh(p, detail ? new RoundedBoxGeometry(w, h, d, few(smooth, 1, 1), r) : new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const face = (p, w, h, m, x, y, z, turn = 0) => { const f = mesh(p, new THREE.PlaneGeometry(w, h), m, x, y, z); f.rotation.y = turn; return f; };
  const lathe = (p, points, m, x, y, z, sides = 12) => mesh(p, new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), few(sides, 7, 9)), m, x, y, z);
  const tube = (p, points, r, m, steps = 10, sides = 4) =>
    mesh(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q))), few(steps, 5, 5), r, few(sides, 3, 4)), m);
  // A side view, [forward, up], that is made thick along x.
  const slab = (p, draw, width, m, x = 0, bevel = 0.04) => {
    const shape = new THREE.Shape();
    draw(shape);
    if (!detail) bevel = 0;
    const g = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: few(2, 1, 1), curveSegments: few(8, 3, 5) });
    return mesh(p, g.translate(0, 0, bevel - width / 2).rotateY(Math.PI / 2), m, x);
  };

  // One mesh for each material. `starts` gives the places along z where the result is drawn.
  // `side` removes the triangles that look away from the road: no camera sees them.
  function bake(source, parent, starts = null, side = 0) {
    source.updateMatrixWorld(true);
    const from = source.matrixWorld.clone().invert();
    const piles = new Map();
    source.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(from.clone().multiply(o.matrixWorld));
      if (side) {
        const { position, normal, uv } = g.attributes;
        const keep = [];
        for (let k = 0; k < position.count; k += 3) {
          const away = [0, 1, 2].every((j) => normal.getX(k + j) * side > 0.3);
          const under = [0, 1, 2].every((j) => normal.getY(k + j) < -0.9 && position.getY(k + j) < 1);
          if (!away && !under) keep.push(k, k + 1, k + 2);
        }
        for (const [name, a] of Object.entries({ position, normal, uv })) {
          const next = new Float32Array(keep.length * a.itemSize);
          keep.forEach((from, to) => { for (let j = 0; j < a.itemSize; j++) next[to * a.itemSize + j] = a.array[from * a.itemSize + j]; });
          g.setAttribute(name, new THREE.BufferAttribute(next, a.itemSize));
        }
      }
      if (!piles.has(o.material)) piles.set(o.material, []);
      piles.get(o.material).push(g);
      o.geometry.dispose();
    });
    const out = group(parent);
    for (const [material, list] of piles) {
      const merged = mergeGeometries(list);
      for (const g of list) g.dispose();
      let m = mesh(out, merged, material);
      if (starts) {
        out.remove(m);
        m = new THREE.InstancedMesh(merged, material, starts.length);
        starts.forEach((z, i) => m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(0, 0, z)));
        m.castShadow = m.receiveShadow = true;
        m.frustumCulled = false;
        out.add(m);
      }
    }
    return out;
  }

  // Colors. The street and the moving things have separate materials, because the street is instanced.
  const palette = (k) => ({
    cream: mat(`${k}cream`, 0xf3e6c8), white: mat(`${k}white`, 0xf4f2ec), dark: mat(`${k}dark`, 0x26262e), wood: mat(`${k}wood`, 0x8a5a38),
    metal: mat(`${k}metal`, 0xaab0ba, { shine: 0.6 }), rail: mat(`${k}rail`, 0x3a4652, { shine: 0.4 }),
    teal: mat(`${k}teal`, 0x1f7f78), red: mat(`${k}red`, 0xc8372f, { shine: 0.45 }), yellow: mat(`${k}yellow`, 0xf2b824, { shine: 0.5 }), blue: mat(`${k}blue`, 0x3566b8, { shine: 0.45 }),
    orange: mat(`${k}orange`, 0xee7f2d), green: mat(`${k}green`, 0x4f9a48), leaf: mat(`${k}leaf`, 0x2f6e3a), purple: mat(`${k}purple`, 0x6d3f8f, { shine: 0.5 }),
    clay: mat(`${k}clay`, 0xb9643f), tan: mat(`${k}tan`, 0xc79a63), glass: mat(`${k}glass`, 0x3d5870, { shine: 0.85 }),
    lamp: mat(`${k}lamp`, 0xfff2b8, { glow: 2.4 }), tail: mat(`${k}tail`, 0xff4438, { glow: 1.6 }),
  });
  const S = palette('s-'), V = palette('v-');
  const plaster = [0x2f9e97, 0xe9a13b, 0xd4607c, 0x6d8fc9, 0xd9cba8].map((c, i) => mat(`plaster${i + 1}`, c, { map: `plaster-${i + 1}`, glow: 0.12 }));
  const signs = [0xd9416a, 0x1f8a80, 0x4a2f7a, 0x9a6f08].map((c, i) => mat(`sign${i + 1}`, c, { map: `sign-${i + 1}`, glow: 1.25 }));
  const shops = [0x8a5a3a, 0x6b4a5c, 0x4f6a66].map((c, i) => mat(`shop${i + 1}`, c, { map: `shop-${i + 1}`, glow: 0.95 }));
  const awnings = [0xcf3b32, 0x1f7f78].map((c, i) => mat(`awning${i + 1}`, c, { map: `awning-${i + 1}`, glow: 0.1 }));
  const panes = [mat('window-lit', 0xffcf7a, { map: 'window-lit', glow: 1, shine: 0.5 }), mat('window-dark', 0x3d5870, { map: 'window-dark', shine: 0.8 })];
  const poster = mat('poster', 0xe2602f, { map: 'poster' });
  const pick = (list, i) => list[((i % list.length) + list.length) % list.length];

  // People: vegetables with arms and legs. They stand on y = 0 and look at +z. The result is the raised arm.
  const KINDS = {
    tomato: ['red', [[0, 0], [0.2, 0.03], [0.3, 0.17], [0.28, 0.33], [0.14, 0.42], [0, 0.4]], 'green'],
    brinjal: ['purple', [[0, 0], [0.2, 0.04], [0.26, 0.18], [0.19, 0.4], [0.13, 0.54], [0, 0.6]], 'green'],
    carrot: ['orange', [[0, 0], [0.08, 0.04], [0.15, 0.24], [0.2, 0.46], [0.13, 0.56], [0, 0.58]], 'leaf'],
    onion: ['tan', [[0, 0], [0.18, 0.03], [0.28, 0.16], [0.2, 0.32], [0.06, 0.44], [0.03, 0.56]], 'green'],
    okra: ['green', [[0, 0], [0.12, 0.04], [0.17, 0.25], [0.15, 0.48], [0.07, 0.62], [0, 0.66]], 'leaf'],
  };
  function person(p, P, kind, { x = 0, y = 0, z = 0, turn = 0, size = 1, umbrella = null, sit = false } = {}) {
    const g = group(p, x, y, z, turn);
    g.scale.setScalar(size);
    const [skin, outline, top] = KINDS[kind];
    const leg = sit ? 0.04 : 0.24;
    lathe(g, outline, P[skin], 0, leg, 0, 10);
    const tall = leg + outline.at(-1)[1], wide = Math.max(...outline.map(([r]) => r)), eye = leg + outline.at(-1)[1] * 0.56;
    for (let i = 0; i < 4; i++) {
      const leaf = mesh(g, new THREE.ConeGeometry(0.045, 0.2, 4), P[top], Math.sin(i * 1.57) * 0.06, tall + 0.05, Math.cos(i * 1.57) * 0.06);
      leaf.rotation.set(Math.cos(i * 1.57) * 0.7, 0, -Math.sin(i * 1.57) * 0.7);
    }
    const front = wide * 0.82;
    for (const s of [-1, 1]) {
      ball(g, 0.062, P.white, s * 0.075, eye, front, 8, 6);
      if (detail) ball(g, 0.032, P.dark, s * 0.075, eye, front + 0.045, 6, 4);
      else mesh(g, new THREE.CircleGeometry(0.034, 6), P.dark, s * 0.075, eye, front + 0.064);
      if (sit) soft(g, 0.09, 0.09, 0.3, 0.03, P.dark, s * 0.1, 0.05, 0.22, 1);
      else {
        rod(g, 0.03, leg + 0.04, P[skin], s * 0.09, leg / 2, 0, 5);
        soft(g, 0.09, 0.06, 0.15, 0.025, P.dark, s * 0.09, 0.03, 0.03, 1);
      }
    }
    const mouth = mesh(g, ring(0.045, 0.011, 4, 6, Math.PI), P.dark, 0, eye - 0.085, front + 0.02);
    mouth.rotation.z = Math.PI;
    const arm = (s, up) => {
      const a = group(g, s * wide * 0.9, eye - 0.08, 0);
      rod(a, 0.026, 0.22, P[skin], 0, -0.1, 0, 5);
      if (detail) ball(a, 0.045, P[skin], 0, -0.22, 0, 6, 5);
      a.rotation.z = s * up;
      return a;
    };
    arm(-1, 0.45);
    const raised = arm(1, umbrella ? 2.5 : 0.45);
    if (umbrella) {
      const u = group(g, wide + 0.1, eye + 0.1, 0.02);
      rod(u, 0.012, 0.75, P.metal, 0, 0.28, 0, 4);
      mesh(u, new THREE.SphereGeometry(0.52, 8, 3, 0, Math.PI * 2, 0, Math.PI * 0.36), P[umbrella], 0, 0.2, 0);
      mesh(u, new THREE.ConeGeometry(0.42, 0.02, 8), P.dark, 0, 0.42, 0);
    }
    return { g, raised };
  }

  const wheelAt = (p, r, w, x, y, z, hub, spokes = 5) => {
    const g = group(p, x, y, z);
    mesh(g, ring(r - w / 2, w / 2, 8, 20).rotateY(Math.PI / 2), V.dark);
    rod(g, r * 0.62, w * 0.55, hub, 0, 0, 0, 14).rotation.z = Math.PI / 2;
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      box(g, w * 0.7, 0.05, 0.05, V.dark, 0, Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42);
    }
    ball(g, 0.05, hub, w * 0.35, 0, 0, 6, 4);
    ball(g, 0.05, hub, -w * 0.35, 0, 0, 6, 4);
    return g;
  };

  // A scooter that faces -z.
  function scooter(p, P, color, x, z, turn, lean = 0) {
    const g = group(p, x, 0, z, turn);
    g.rotation.z = lean;
    slab(g, (s) => { s.moveTo(-0.62, 0.36); s.quadraticCurveTo(-0.62, 0.66, -0.35, 0.68); s.lineTo(-0.02, 0.6); s.lineTo(0.02, 0.26); s.lineTo(0.32, 0.24); s.lineTo(0.32, 0.18); s.lineTo(-0.2, 0.18); s.closePath(); }, 0.28, P[color]);
    slab(g, (s) => { s.moveTo(0.3, 0.2); s.lineTo(0.5, 0.88); s.lineTo(0.56, 0.86); s.quadraticCurveTo(0.52, 0.5, 0.42, 0.2); s.closePath(); }, 0.36, P[color], 0, 0.02);
    soft(g, 0.25, 0.1, 0.62, 0.045, P.dark, 0, 0.73, 0.32);
    slab(g, (s) => { s.absarc(0.55, 0.2, 0.25, 0.3, 2.9); s.absarc(0.55, 0.2, 0.2, 2.9, 0.3, true); }, 0.13, P[color], 0, 0.01);
    for (const at of [-0.55, 0.42]) {
      mesh(g, ring(0.14, 0.05, 6, 14).rotateY(Math.PI / 2), P.dark, 0, 0.19, at);
      rod(g, 0.09, 0.07, P.metal, 0, 0.19, at, 8).rotation.z = Math.PI / 2;
    }
    rod(g, 0.018, 0.56, P.dark, 0, 0.95, -0.5, 5).rotation.z = Math.PI / 2;
    ball(g, 0.075, P.lamp, 0, 0.88, -0.58, 8, 6);
    for (const s of [-1, 1]) { tube(g, [[s * 0.2, 0.95, -0.5], [s * 0.26, 1.12, -0.5]], 0.01, P.metal, 1, 3); ball(g, 0.055, P.metal, s * 0.27, 1.14, -0.5, 6, 4); }
    box(g, 0.13, 0.06, 0.03, P.tail, 0, 0.56, 0.65);
    return g;
  }

  const dogOn = (p, P, x, y, z, turn, asleep) => {
    const g = group(p, x, y, z, turn);
    const up = asleep ? 0.11 : 0.34;
    ball(g, 0.15, P.tan, 0, up, 0, 10, 7).scale.set(0.85, 0.85, 1.9);
    const head = group(g, 0, asleep ? 0.13 : 0.55, asleep ? 0.33 : 0.34);
    ball(head, 0.12, P.tan, 0, 0, 0, 9, 7);
    ball(head, 0.065, P.white, 0, -0.03, 0.11, 7, 5);
    ball(head, 0.026, P.dark, 0, -0.01, 0.175, 5, 4);
    for (const s of [-1, 1]) {
      mesh(head, new THREE.ConeGeometry(0.045, 0.13, 4), P.wood, s * 0.08, 0.12, -0.02).rotation.z = -s * 0.35;
      ball(head, 0.019, P.dark, s * 0.05, 0.035, 0.105, 5, 4);
      if (!asleep) for (const at of [-0.2, 0.2]) rod(g, 0.032, 0.3, P.tan, s * 0.07, 0.15, at, 5);
    }
    if (!asleep) rod(g, 0.06, 0.24, P.tan, 0, 0.45, 0.24, 6).rotation.x = 0.4;
    const wag = group(g, 0, up + 0.05, -0.27);
    tube(wag, [[0, 0, 0], [0, 0.1, -0.1], [0, 0.24, -0.09]], 0.022, P.tan, 4, 4);
    return { g, head, wag };
  };

  // ---- Houses. The front is at z = 0 of the house and looks at +z.
  const potted = (p, x, y, z, size = 1) => {
    rod(p, 0.07 * size, 0.14 * size, S.clay, x, y + 0.07 * size, z, 4, 0.1 * size, true);
    const crown = mesh(p, new THREE.OctahedronGeometry(0.17 * size, 0), S.green, x, y + 0.24 * size, z);
    crown.rotation.set(x, x * 3, 0);
  };
  function windowOn(h, x, y, i, shutter, door = false) {
    const tall = door ? 1.5 : 1.02, mid = door ? y - 0.24 : y;
    box(h, 0.9, tall + 0.16, 0.1, S.cream, x, mid, 0.02);
    face(h, 0.74, tall, i % 3 === 1 ? panes[1] : panes[0], x, mid, 0.075);
    box(h, 1.14, 0.07, 0.42, S.cream, x, y + 0.66, 0.2).rotation.x = 0.16; // sunshade
    if (!door) box(h, 1.02, 0.07, 0.24, S.cream, x, y - 0.6, 0.1);
    for (const s of [-1, 1]) {
      const leaf = group(h, x + s * 0.43, mid, 0.08, s * (i % 2 ? 0.5 : 0.22));
      box(leaf, 0.36, tall, 0.04, S[shutter], s * 0.18, 0, 0);
      for (const at of [-0.24, 0.24]) face(leaf, 0.24, tall * 0.36, S.cream, s * 0.18, at * tall, 0.024);
    }
    if (!door && i % 3 === 0) for (const at of [-0.28, 0, 0.28]) potted(h, x + at, y - 0.56, 0.14, 0.7);
  }
  function balcony(h, x, y, wide, i) {
    box(h, wide, 0.12, 0.8, S.cream, x, y, 0.4);
    for (const s of [-1, 1]) box(h, 0.1, 0.24, 0.5, S.cream, x + s * wide * 0.38, y - 0.16, 0.25);
    for (const up of [0.16, 0.66]) {
      box(h, wide, 0.045, 0.045, S.rail, x, y + up, 0.76);
      for (const s of [-1, 1]) box(h, 0.045, 0.045, 0.76, S.rail, x + s * (wide / 2 - 0.02), y + up, 0.39);
    }
    const bars = Math.round(wide / 0.21);
    for (let k = 0; k <= bars; k++) rod(h, 0.014, 0.52, S.rail, x - wide / 2 + 0.03 + (k / bars) * (wide - 0.06), y + 0.4, 0.76, 3, 0.014, true);
    if (i % 2) for (let k = 0; k < 4; k++) box(h, 0.26, 0.4 + (k % 2) * 0.14, 0.02, S[pick(['red', 'white', 'blue', 'yellow', 'orange'], i + k)], x - wide * 0.32 + k * wide * 0.2, y + 0.5 - (k % 2) * 0.05, 0.8).rotation.z = (k % 3 - 1) * 0.04;
    else for (const s of [-0.4, -0.22, 0.4]) potted(h, x + s * wide, y + 0.06, 0.6, 1.1);
  }
  function aircon(h, x, y) {
    box(h, 0.62, 0.42, 0.3, S.white, x, y, 0.2);
    mesh(h, ring(0.14, 0.02, 4, 12), S.rail, x - 0.1, y, 0.36);
    for (const a of [0, 1.05, 2.1]) face(h, 0.27, 0.02, S.rail, x - 0.1, y, 0.36).rotation.z = a;
    box(h, 0.7, 0.04, 0.36, S.rail, x, y - 0.24, 0.2);
    tube(h, [[x + 0.3, y - 0.1, 0.1], [x + 0.42, y - 0.5, 0.05], [x + 0.4, y - 1.2, 0.05]], 0.022, S.white, 5, 3);
  }
  function tank(h, x, y, z) {
    for (const [dx, dz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) box(h, 0.07, 0.5, 0.07, S.rail, x + dx, y + 0.25, z + dz);
    lathe(h, [[0, 0], [0.42, 0], [0.44, 0.36], [0.4, 0.4], [0.44, 0.44], [0.42, 0.78], [0.16, 0.92], [0, 0.98]], S.dark, x, y + 0.5, z, 12);
  }
  const fruit = new THREE.IcosahedronGeometry(0.075, 0);
  function crate(p, x, y, z, color, turn = 0) {
    const g = group(p, x, y, z, turn);
    g.rotation.x = 0.22;
    box(g, 0.6, 0.05, 0.46, S.wood, 0, 0.12, 0);
    for (const s of [-1, 1]) { box(g, 0.6, 0.17, 0.03, S.tan, 0, 0.2, s * 0.23); box(g, 0.03, 0.17, 0.46, S.tan, s * 0.3, 0.2, 0); }
    for (let k = 0; k < 9; k++) mesh(g, fruit.clone(), S[color], -0.21 + (k % 4) * 0.14 + (k > 7 ? 0.07 : 0), 0.27 + (k > 7 ? 0.08 : 0), -0.12 + (Math.floor(k / 4) % 3) * 0.13 - (k > 7 ? 0.1 : 0)).rotation.set(k, k * 2, 0);
  }
  function shopFront(h, w, kind, n, side) {
    const inner = w - 0.8;
    for (const s of [-1, 1]) {
      box(h, 0.4, 3, 0.4, S.cream, s * (w / 2 - 0.2), 1.5, -0.2);
      box(h, 0.46, 0.24, 0.46, S.clay, s * (w / 2 - 0.2), 0.12, -0.18);
    }
    if (kind === 4) { // closed: a rolling shutter
      for (let k = 0; k < 13; k++) box(h, inner, 0.17, 0.07, k % 2 ? S.metal : S.rail, 0, 0.12 + k * 0.19, -0.2);
      face(h, 0.62, 0.92, poster, -inner * 0.3, 1.35, -0.14);
      face(h, 0.62, 0.92, poster, -inner * 0.3 + 0.7, 1.3, -0.14).rotation.z = 0.04;
      box(h, 0.12, 0.14, 0.1, S.yellow, 0, 0.16, -0.12);
    } else {
      face(h, inner, 2.5, shops[kind - 1], 0, 1.3, -1.3);
      for (const s of [-1, 1]) box(h, 0.06, 2.5, 1.2, S.wood, s * inner / 2, 1.3, -0.7);
      box(h, inner, 0.12, 1.4, S.clay, 0, 0.06, -0.6);
      box(h, inner * 0.62, 0.75, 0.42, S.teal, inner * 0.14, 0.45, -0.35);
      box(h, inner * 0.66, 0.06, 0.52, S.wood, inner * 0.14, 0.85, -0.35);
      for (const at of [-0.28, 0.28]) { rod(h, 0.012, 0.35, S.dark, at * inner, 2.3, -0.5, 3); ball(h, 0.09, S.lamp, at * inner, 2.1, -0.5, 8, 6); }
      person(h, S, pick(['onion', 'carrot', 'brinjal', 'tomato', 'okra'], n), { x: inner * 0.14, y: 0.58, z: -0.8, size: 1.15, sit: true });
      const top = 0.88;
      if (kind === 1) {
        for (let k = 0; k < 3; k++) crate(h, -inner * 0.36 + k * 0.72, 0.1, 0.42, pick(['orange', 'red', 'green', 'yellow', 'purple'], n + k));
        for (let k = 0; k < 4; k++) rod(h, 0.08, 0.2, S[pick(['red', 'yellow', 'white', 'orange'], k)], inner * (0.0 + k * 0.09), top + 0.1, -0.28, 8);
        for (let k = 0; k < 7; k++) { const b = rod(h, 0.03, 0.2, S.yellow, -inner * 0.36 + Math.sin(k) * 0.07, 1.95 - (k % 3) * 0.1, 0.02 + Math.cos(k) * 0.07, 5, 0.018); b.rotation.z = Math.sin(k) * 0.6; }
      } else if (kind === 2) {
        for (let k = 0; k < 6; k++) rod(h, 0.085, 1.0 + (k % 3) * 0.12, S[pick(['red', 'teal', 'yellow', 'purple', 'orange', 'blue'], n + k)], -inner * 0.42 + k * 0.19, 0.62, 0.05, 8).rotation.x = -0.12;
        for (let k = 0; k < 4; k++) box(h, 0.36, 0.95, 0.04, S[pick(['purple', 'yellow', 'red', 'teal'], n + k)], inner * (-0.05 + k * 0.14), 1.95, 0.02).rotation.z = (k % 2 ? 1 : -1) * 0.03;
      } else {
        for (let k = 0; k < 5; k++) lathe(h, [[0, 0], [0.14, 0.02], [0.2, 0.14], [0.13, 0.27], [0.17, 0.32], [0.12, 0.3]], k % 2 ? S.metal : S.clay, -inner * 0.4 + k * 0.42, 0.08 + (k % 2) * 0.02, 0.4 + (k % 2) * 0.12, 10);
        for (let k = 0; k < 3; k++) lathe(h, [[0, 0], [0.12, 0], [0.15, 0.12], [0.08, 0.2], [0, 0.22]], S.yellow, inner * (0.0 + k * 0.13), top, -0.32, 9);
      }
      box(h, inner, 0.26, 0.3, S.metal, 0, 2.44, -0.1); // the rolled-up shutter
      const shade = box(h, inner + 0.3, 0.05, 1.15, pick(awnings, n), 0, 2.38, 0.52);
      shade.rotation.x = 0.36;
      for (let k = 0; k < 12; k++) mesh(h, new THREE.CircleGeometry((inner + 0.3) / 24, 5, Math.PI, Math.PI), k % 2 ? S.white : n % 2 ? S.teal : S.red, -(inner + 0.3) * (0.4583 - k / 12), 2.15, 1.06);
      for (const s of [-1, 1]) tube(h, [[s * inner * 0.5, 1.7, 0], [s * inner * 0.52, 2.16, 1.0]], 0.02, S.rail, 1, 4);
    }
    box(h, w * 0.76, 0.66, 0.1, S.dark, 0, 2.93, 0.12);
    face(h, w * 0.74, 0.6, pick(signs, n), 0, 2.93, 0.18);
    for (const at of [-0.26, 0.26]) { tube(h, [[at * w, 3.25, 0.1], [at * w, 3.42, 0.3], [at * w, 3.34, 0.44]], 0.015, S.rail, 4, 3); ball(h, 0.055, S.lamp, at * w, 3.32, 0.45, 6, 5); }
    // A small sign that hangs across the walk
    const hang = group(h, side * w * 0.4, 4.35 + (n % 2) * 0.5, 0);
    box(hang, 0.05, 0.05, 1.5, S.rail, 0, 0.4, 0.72);
    box(hang, 0.07, 0.6, 1.36, S.dark, 0, 0, 0.8);
    for (const s of [-1, 1]) face(hang, 1.3, 0.52, pick(signs, n + 2), s * 0.04, 0, 0.8, s * Math.PI / 2);
  }
  function house(p, side, z, spec) {
    const { w, wall, floors, shop, shutter, n } = spec;
    const h = group(p, side * (5.5 + (n % 3) * 0.12), 0.12, z, -side * Math.PI / 2);
    const high = floors * 1.95;
    box(h, w - 0.04, high, 2.4, plaster[wall], 0, 3 + high / 2, -1.2);
    for (const s of [-1, 1]) box(h, 0.12, 3, 2.2, plaster[wall], s * (w / 2 - 0.08), 1.5, -1.3);
    shopFront(h, w, shop, n, side);
    for (let f = 0; f < floors; f++) {
      const y = 3 + f * 1.95;
      if (f) box(h, w + 0.06, 0.14, 0.24, S.cream, 0, y, 0.02);
      const count = w > 6 ? 3 : 2, gap = w / count;
      for (let c = 0; c < count; c++) {
        const x = (c - (count - 1) / 2) * gap, i = n + f * 2 + c;
        const hasBalcony = (count === 3 ? c === 1 : c === n % 2) && (f + n) % 3 !== 2;
        windowOn(h, x, y + 1.12, i, shutter, hasBalcony);
        if (hasBalcony) balcony(h, x, y + 0.16, count === 3 ? 2 : 2.3, i);
        else if ((i + f) % 4 === 1) aircon(h, x + gap / 2 - 0.2, y + 0.75);
      }
    }
    const top = 3 + high;
    box(h, w + 0.14, 0.16, 0.4, S.cream, 0, top, -0.02);
    box(h, w - 0.04, 0.5, 0.14, plaster[wall], 0, top + 0.3, -0.05);
    box(h, w + 0.06, 0.09, 0.24, S.cream, 0, top + 0.58, -0.05);
    if (n % 2) for (let k = 0; k < 5; k++) rod(h, 0.09, 0.3, S.cream, (k / 4 - 0.5) * (w - 0.3), top + 0.75, -0.05, 6, 0.04);
    tank(h, (n % 2 ? 0.28 : -0.25) * w, top, -1);
    if (n % 3 === 0) { box(h, 1.7, 1.3, 1.3, plaster[(wall + 1) % 5], -0.2 * w, top + 0.65, -1.6); box(h, 1.9, 0.1, 1.5, S.cream, -0.2 * w, top + 1.34, -1.6); }
    if (n % 3 === 1) { const d = lathe(h, [[0, 0], [0.2, 0.04], [0.36, 0.16]], S.white, -0.32 * w, top + 0.95, -0.3, 10); d.rotation.set(0.9, 0, 0.3); rod(h, 0.02, 0.6, S.rail, -0.32 * w, top + 0.7, -0.35, 4); }
    const edge = w / 2 - 0.12; // the drain pipe
    rod(h, 0.055, top - 0.1, S.clay, -edge, top / 2, 0.08, 6);
    for (let k = 0; k < 4; k++) rod(h, 0.075, 0.08, S.dark, -edge, 0.8 + k * 1.5, 0.08, 6);
    box(h, 0.26, 0.4, 0.12, S.metal, edge - 0.02, 1.5, 0.05); // the power meter and its wire
    tube(h, [[edge, 1.7, 0.08], [edge + 0.04, 2.6, 0.1], [edge - 0.1, 3.6, 0.06]], 0.018, S.dark, 5, 3);
  }

  function tree(p, x, z) {
    const g = group(p, x, 0.1, z);
    lathe(g, [[0.62, 0], [0.62, 0.32], [0.48, 0.34], [0.46, 0.26], [0, 0.26]], S.clay, 0, 0, 0, 10);
    tube(g, [[0, 0.2, 0], [0.06, 1.2, 0.04], [-0.05, 2.3, 0], [0.1, 3.3, 0.1]], 0.15, S.wood, 6, 7);
    for (const [bx, bz] of [[0.8, 0.4], [-0.7, -0.5], [-0.2, 0.9]]) tube(g, [[0, 2.3, 0], [bx * 0.5, 2.9, bz * 0.5], [bx, 3.4, bz]], 0.07, S.wood, 3, 5);
    [[0, 4.2, 0, 1], [0.85, 3.7, 0.4, 0.78], [-0.8, 3.7, -0.5, 0.82], [-0.3, 3.6, 0.95, 0.76], [0.4, 3.8, -0.9, 0.7], [0.3, 4.8, 0.3, 0.66]].forEach(([a, b, c, r], i) => {
      const crown = mesh(g, new THREE.IcosahedronGeometry(r, 1), i % 2 ? S.green : S.leaf, a, b, c);
      const at = crown.geometry.attributes.position;
      for (let k = 0; k < at.count; k++) {
        const v = new THREE.Vector3().fromBufferAttribute(at, k);
        v.multiplyScalar(1 + 0.13 * Math.sin(v.x * 9 / r + i) * Math.cos(v.y * 8 / r) + 0.07 * Math.sin(v.z * 15 / r));
        at.setXYZ(k, v.x, v.y * 0.85, v.z);
      }
      crown.geometry.computeVertexNormals();
    });
  }
  function teaStall(p, side, z) {
    const g = group(p, side * 4.7, 0.12, z, -side * Math.PI / 2);
    box(g, 1.7, 0.6, 0.6, S.blue, 0, 0.55, 0);
    for (let k = 0; k < 5; k++) box(g, 0.2, 0.2, 0.02, S.yellow, -0.64 + k * 0.32, 0.56, 0.31).rotation.z = Math.PI / 4;
    box(g, 1.84, 0.06, 0.74, S.wood, 0, 0.88, 0);
    for (const s of [-1, 1]) {
      mesh(g, ring(0.2, 0.035, 5, 14), S.dark, s * 0.6, 0.22, 0.34);
      for (const a of [0, 1.05, 2.1]) box(g, 0.36, 0.02, 0.02, S.metal, s * 0.6, 0.22, 0.34).rotation.z = a;
      rod(g, 0.025, 1.35, S.wood, s * 0.82, 1.55, -0.28, 5);
      rod(g, 0.025, 1.2, S.wood, s * 0.82, 1.48, 0.28, 5);
    }
    box(g, 2.05, 0.05, 1.25, awnings[0], 0, 2.15, 0.02).rotation.x = 0.14;
    rod(g, 0.17, 0.12, S.dark, -0.5, 0.97, 0, 10);
    lathe(g, [[0, 0], [0.17, 0.01], [0.2, 0.1], [0.13, 0.24], [0.05, 0.27], [0.03, 0.33], [0, 0.34]], S.metal, -0.5, 1.03, 0, 12);
    tube(g, [[-0.34, 1.12, 0], [-0.24, 1.18, 0], [-0.2, 1.3, 0]], 0.025, S.metal, 3, 5);
    mesh(g, ring(0.13, 0.014, 4, 8, Math.PI), S.dark, -0.5, 1.27, 0);
    for (let k = 0; k < 6; k++) rod(g, 0.035, 0.1, S.orange, -0.05 + (k % 3) * 0.11, 0.96, 0.1 + Math.floor(k / 3) * 0.12, 6, 0.045);
    for (let k = 0; k < 3; k++) { rod(g, 0.085, 0.24, S[pick(['tan', 'yellow', 'orange'], k)], 0.42 + k * 0.17, 1.03, -0.14, 8); rod(g, 0.07, 0.04, S.red, 0.42 + k * 0.17, 1.17, -0.14, 8); }
    ball(g, 0.075, S.lamp, 0, 1.95, 0.1, 8, 6);
    person(g, S, 'brinjal', { x: 0, z: -0.62, y: 0.26, size: 1.2 });
    box(g, 1.2, 0.06, 0.28, S.wood, 1.75, 0.34, 0.1);
    for (const s of [-1, 1]) box(g, 0.06, 0.34, 0.24, S.wood, 1.75 + s * 0.5, 0.17, 0.1);
    person(g, S, 'onion', { x: 1.5, y: 0.37, z: 0.05, sit: true, turn: -0.4 });
    person(g, S, 'tomato', { x: 2.0, y: 0.37, z: 0.05, sit: true, turn: 0.4, size: 0.92 });
  }

  // ---- One block of the street, from z = 0 to z = 24
  const SPECS = {
    '-10': [[6.4, 0, 2, 1], [5.4, 2, 3, 2], [6.6, 1, 2, 3], [5.6, 3, 3, 1]],
    '-11': [[5.6, 4, 3, 3], [6.6, 1, 2, 4], [5.4, 0, 3, 1], [6.4, 2, 2, 2]],
    '10': [[5.6, 1, 3, 2], [6.4, 3, 2, 1], [5.4, 4, 3, 4], [6.6, 0, 2, 3]],
    '11': [[6.6, 2, 2, 1], [5.6, 0, 3, 3], [6.4, 1, 2, 2], [5.4, 3, 3, 1]],
  };
  const roadMat = mat('road', 0x4a4d57, { map: 'road', shine: 0.12 }), walkMat = mat('walk', 0xb9a58c, { map: 'walk', shine: 0.1 });
  const line = mat('line', 0xe9e3d2), bulbs = [0xfff2b8, 0xff4438, 0x49d1c2, 0x8ae05a].map((c, i) => mat(`bulb${i}`, c, { glow: 2.2 }));
  const blocks = [], sides = [], overhead = [];
  const place = (source, b, side) => {
    const baked = bake(source, world, [0, LOOP], side);
    blocks.push([baked, b * BLOCK]);
    if (side) sides.push([baked, side]);
    return baked;
  };
  for (const b of [0, 1]) {
    const road = group();
    for (const z of [6, 18]) mesh(road, new THREE.PlaneGeometry(8, 12).rotateX(-Math.PI / 2), roadMat, 0, 0, z);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 8; k++) if (b || k > 1) box(road, 0.11, 0.012, 1.4, line, s * 1.28, 0.002, k * 3 + 1);
      for (let k = 0; k < 4; k++) mesh(road, new THREE.PlaneGeometry(4, 6).rotateX(-Math.PI / 2), walkMat, s * 6, 0.12, k * 6 + 3);
      for (let k = 0; k < 24; k++) box(road, 0.2, 0.2, 0.98, k % 2 ? S.dark : S.yellow, s * 4.02, 0.06, k + 0.5);
      box(road, 0.26, 0.01, 24, S.dark, s * 3.76, 0, 12); // the drain and its covers
      for (let k = 0; k < 8; k++) { box(road, 0.3, 0.016, 0.9, S.metal, s * 3.76, 0.003, k * 3 + 1.5); for (let q = 0; q < 4; q++) mesh(road, new THREE.PlaneGeometry(0.2, 0.07).rotateX(-Math.PI / 2), S.dark, s * 3.76, 0.014, k * 3 + 1.2 + q * 0.2); }
    }
    if (!b) for (let k = 0; k < 9; k++) box(road, 0.44, 0.012, 2.4, line, -3.3 + k * 0.82, 0.002, 2.2); // the zebra crossing
    place(road, b, 0);
    const wires = group(); // cables and strings of lights over the road
    for (const z of [4, 16]) {
      const y = 5.6;
      const sag = (k) => [-5.3 + k * 1.06, y - Math.sin((k / 10) * Math.PI) * 0.9, z];
      tube(wires, [0, 2, 4, 6, 8, 10].map(sag), 0.014, S.dark, 14, 3);
      for (let k = 1; k < 20; k++) mesh(wires, new THREE.OctahedronGeometry(0.08), bulbs[k % 4], sag(k / 2)[0], sag(k / 2)[1] - 0.07, z);
      for (const [d, up] of [[2.2, 6.6], [2.6, 6.9], [5, 7.1]]) tube(wires, [[-5.4, up, z + d], [0, up - 0.8, z + d + 0.6], [5.4, up - 0.2, z + d + 1.4]], 0.018, S.dark, 9, 3);
    }
    overhead.push(place(wires, b, 0));

    for (const side of [-1, 1]) {
      const g = group();
      let z = 0;
      SPECS[`${side}${b}`].forEach(([w, wall, floors, shop], i) => {
        house(g, side, z + w / 2, { w, wall, floors, shop, n: i + b * 4 + (side > 0 ? 3 : 0), shutter: pick(['red', 'teal', 'blue', 'wood'], i + b + side) });
        z += w;
      });
      for (const at of [6, 18]) { // power poles with a lamp, a transformer and cables along the street
        const px = side * 4.45;
        rod(g, 0.085, 6.4, S.rail, px, 3.2, at, 7, 0.06);
        box(g, 1.1, 0.08, 0.08, S.rail, px, 5.9, at);
        for (const d of [-0.45, 0, 0.45]) {
          rod(g, 0.045, 0.14, S.white, px + d, 6, at, 6);
          tube(g, [[px + d, 6.06, at], [px + d, 5.62, at + 3], [px + d, 5.5, at + 6], [px + d, 5.62, at + 9], [px + d, 6.06, at + 12]], 0.013, S.dark, 9, 3);
        }
        tube(g, [[px, 4.3, at], [px - side * 0.35, 4.75, at], [px - side * 0.8, 4.7, at]], 0.035, S.rail, 6, 5);
        rod(g, 0.24, 0.16, S.teal, px - side * 0.82, 4.66, at, 10, 0.08);
        ball(g, 0.15, S.lamp, px - side * 0.82, 4.56, at, 10, 7);
        if ((at === 18) === (side > 0)) { box(g, 0.4, 0.62, 0.42, S.metal, px, 5.1, at); for (const d of [-0.1, 0.1]) rod(g, 0.035, 0.2, S.clay, px + d, 5.5, at, 5); }
        const loop = mesh(g, ring(0.2, 0.02, 4, 12), S.dark, px, 3.6, at + 0.1);
        loop.rotation.x = 0.2;
        face(g, 0.36, 0.52, poster, px, 1.6, at + 0.1);
      }
      const y = 0.12;
      if (b === 0 && side < 0) {
        teaStall(g, side, 13.4);
        tree(g, -4.75, 21);
        [['red', 8], ['blue', 8.75], ['teal', 9.5]].forEach(([c, at], i) => scooter(g, S, c, -4.6, at, -1.15 - i * 0.08, 0.1).position.setY(y));
        person(g, S, 'carrot', { x: -4.6, y, z: 3, turn: 0.4, umbrella: 'red' });
        person(g, S, 'tomato', { x: -4.75, y, z: 16.6, turn: 1.2, size: 0.85, umbrella: 'yellow' });
      } else if (b === 1 && side < 0) {
        [['yellow', 1.4], ['red', 2.2]].forEach(([c, at], i) => scooter(g, S, c, -4.6, at, -1.3 + i * 0.1, 0.1).position.setY(y));
        person(g, S, 'okra', { x: -4.6, y, z: 8.2, turn: 0.2, umbrella: 'teal' });
        person(g, S, 'onion', { x: -4.9, y, z: 8.7, turn: 0.8 });
        dogOn(g, S, -4.6, y, 11.2, 1.2, true);
        for (let k = 0; k < 3; k++) crate(g, -4.6, y + k * 0.21, 14.2, 'yellow', 1.4 + k * 0.1);
        person(g, S, 'brinjal', { x: -4.6, y, z: 20.4, turn: 2.6, umbrella: 'purple' });
      } else if (b === 0) {
        tree(g, 4.75, 10.5);
        [['teal', 14.2], ['yellow', 15], ['blue', 15.8]].forEach(([c, at], i) => scooter(g, S, c, 4.6, at, 1.2 + i * 0.08, -0.1).position.setY(y));
        person(g, S, 'okra', { x: 4.6, y, z: 2.6, turn: -0.4, umbrella: 'orange' });
        person(g, S, 'carrot', { x: 4.7, y, z: 20.5, turn: -1, umbrella: 'blue' });
      } else {
        teaStall(g, side, 9.8);
        tree(g, 4.75, 21.2);
        scooter(g, S, 'red', 4.6, 3, 1.3, -0.1).position.setY(y);
        scooter(g, S, 'blue', 4.6, 3.8, 1.2, -0.1).position.setY(y);
        person(g, S, 'tomato', { x: 4.6, y, z: 14.6, turn: -0.5, umbrella: 'teal' });
        person(g, S, 'brinjal', { x: 4.7, y, z: 1, turn: -0.7 });
      }
      place(g, b, side);
    }
  }

  // ---- The auto rickshaw. The hood is open in front, so that each camera sees the driver.
  function rickshaw(target, hero) {
    const g = group();
    slab(g, (s) => { s.moveTo(-1.16, 0.4); s.quadraticCurveTo(-1.26, 0.66, -1.16, 1.0); s.lineTo(-0.42, 0.98); s.quadraticCurveTo(-0.26, 0.6, -0.16, 0.5); s.lineTo(0.7, 0.44); s.lineTo(0.7, 0.32); s.lineTo(-0.4, 0.32); s.absarc(-0.72, 0.34, 0.33, 0, Math.PI); s.lineTo(-1.1, 0.34); s.closePath(); }, 1.34, V.yellow, 0, 0.06);
    // The nose: a rounded front with a mudguard
    const nose = slab(g, (s) => { s.moveTo(0.62, 0.34); s.lineTo(0.62, 1.08); s.quadraticCurveTo(0.86, 1.14, 0.96, 0.98); s.quadraticCurveTo(1.12, 0.7, 1.05, 0.5); s.lineTo(0.86, 0.36); s.closePath(); }, 0.98, V.yellow, 0, 0.09);
    const at = nose.geometry.attributes.position; // narrower towards the front
    for (let k = 0; k < at.count; k++) if (at.getZ(k) < -0.7) at.setX(k, at.getX(k) * (1 + (at.getZ(k) + 0.7) * 0.85));
    nose.geometry.computeVertexNormals();
    slab(g, (s) => { s.absarc(1.0, 0.34, 0.43, 0.35, Math.PI - 0.5); s.absarc(1.0, 0.34, 0.38, Math.PI - 0.5, 0.35, true); }, 0.27, V.yellow, 0, 0.02);
    for (const s of [-1, 1]) {
      slab(g, (q) => { q.absarc(-0.72, 0.34, 0.45, 0, Math.PI); q.absarc(-0.72, 0.34, 0.37, Math.PI, 0, true); }, 0.24, V.dark, s * 0.72, 0.02);
      soft(g, 0.05, 0.07, 1.55, 0.02, V.red, s * 0.69, 0.92, 0.42).scale.z = 0.5;
      box(g, 0.02, 0.05, 0.62, V.teal, s * 0.68, 0.8, 0.78);
      tube(g, [[s * 0.44, 1.05, -0.72], [s * 0.5, 1.6, -0.66], [s * 0.54, 2.08, -0.5]], 0.03, V.dark, 6, 6); // windscreen posts
      tube(g, [[s * 0.54, 2.08, -0.5], [s * 0.6, 2.18, -0.1], [s * 0.63, 2.2, 0.3]], 0.028, V.dark, 5, 6);
      tube(g, [[s * 0.64, 0.95, 0.32], [s * 0.65, 1.6, 0.26], [s * 0.63, 2.18, 0.28]], 0.028, V.metal, 5, 6);
      tube(g, [[s * 0.46, 1.4, -0.7], [s * 0.72, 1.5, -0.82], [s * 0.78, 1.56, -0.84]], 0.014, V.metal, 4, 4); // mirrors
      ball(g, 0.1, V.dark, s * 0.8, 1.62, -0.84, 10, 7).scale.z = 0.4;
      ball(g, 0.08, V.glass, s * 0.8, 1.62, -0.815, 8, 6).scale.z = 0.35;
      ball(g, 0.055, V.orange, s * 0.42, 0.88, -0.98, 8, 6);
      soft(g, 0.17, 0.11, 0.05, 0.02, V.tail, s * 0.55, 0.55, 1.26);
      ball(g, 0.045, V.orange, s * 0.4, 0.55, 1.26, 8, 6);
    }
    rod(g, 0.028, 1.08, V.dark, 0, 2.08, -0.5, 6).rotation.z = Math.PI / 2;
    // The hood: a thick curved cloth, a rounded back rim and ribs
    slab(g, (s) => {
      s.moveTo(-0.16, 2.2); s.quadraticCurveTo(-0.6, 2.42, -1.02, 2.24); s.quadraticCurveTo(-1.16, 2.18, -1.18, 2.02);
      s.lineTo(-1.12, 2.02); s.quadraticCurveTo(-1.08, 2.12, -0.98, 2.16); s.quadraticCurveTo(-0.6, 2.32, -0.16, 2.12); s.closePath();
    }, 1.42, V.dark, 0, 0.03);
    for (const s of [-1, 1]) {
      slab(g, (q) => { q.moveTo(-0.16, 2.2); q.quadraticCurveTo(-0.6, 2.38, -1.02, 2.2); q.quadraticCurveTo(-1.2, 2.1, -1.18, 1.0); q.lineTo(-0.88, 1.0); q.quadraticCurveTo(-0.9, 1.75, -0.6, 1.9); q.quadraticCurveTo(-0.4, 1.96, -0.16, 1.98); q.closePath(); }, 0.06, V.dark, s * 0.68, 0.015);
      box(g, 0.14, 1.1, 0.06, V.dark, s * 0.63, 1.52, 1.15);
      for (const z of [0.5, 0.82]) tube(g, [[s * 0.72, 2.0, z], [s * 0.7, 2.24, z]], 0.012, V.metal, 1, 4);
    }
    box(g, 1.3, 0.16, 0.06, V.dark, 0, 2.06, 1.15);
    for (let k = 0; k < 11; k++) rod(g, 0.055, 0.02, k % 2 ? V.yellow : V.red, -0.55 + k * 0.11, 1.97, 1.17, 8).rotation.x = Math.PI / 2;
    soft(g, 1.12, 0.14, 0.46, 0.06, V.red, 0, 1.04, 0.66); // the back seat
    soft(g, 0.62, 0.12, 0.4, 0.05, V.dark, 0, 0.62, -0.28);
    // Handlebar, dashboard and the meter
    tube(g, [[-0.36, 1.18, -0.6], [-0.2, 1.12, -0.7], [0.2, 1.12, -0.7], [0.36, 1.18, -0.6]], 0.024, V.metal, 8, 6);
    for (const s of [-1, 1]) rod(g, 0.038, 0.13, V.dark, s * 0.4, 1.19, -0.58, 7).rotation.z = Math.PI / 2;
    soft(g, 0.22, 0.24, 0.16, 0.04, V.dark, -0.6, 1.4, -0.56);
    face(g, 0.16, 0.08, mat('meter', 0xff7048, { glow: 1.4 }), -0.6, 1.43, -0.475);
    rod(g, 0.1, 0.05, V.yellow, -0.6, 1.57, -0.56, 10).rotation.x = Math.PI / 2;
    // Lights, bumpers and the painted back
    rod(g, 0.15, 0.1, V.metal, 0, 0.86, -1.09, 16, 0.13).rotation.x = -Math.PI / 2;
    ball(g, 0.115, V.lamp, 0, 0.86, -1.12, 14, 9).scale.z = 0.5;
    tube(g, [[-0.36, 0.5, -1.02], [-0.2, 0.46, -1.2], [0.2, 0.46, -1.2], [0.36, 0.5, -1.02]], 0.026, V.metal, 8, 6);
    tube(g, [[-0.62, 0.44, 1.2], [-0.5, 0.4, 1.32], [0.5, 0.4, 1.32], [0.62, 0.44, 1.2]], 0.032, V.metal, 8, 6);
    face(g, 1.06, 0.4, mat('autoback', 0xf3b91f, { map: 'auto-back' }), 0, 0.82, 1.272);
    if (hero) { // glass, lucky lemon and chillies, luggage
      const pane = face(g, 0.96, 0.92, mat('screen', 0xbfe0ea, { opacity: 0.16, shine: 0.9 }), 0, 1.6, -0.6);
      pane.rotation.x = 0.2;
      pane.castShadow = false;
    } else {
      person(g, V, 'brinjal', { y: 0.6, z: -0.3, turn: Math.PI, sit: true, size: 1.25 });
      person(g, V, 'tomato', { x: -0.28, y: 1.08, z: 0.62, turn: Math.PI, sit: true });
      person(g, V, 'carrot', { x: 0.28, y: 1.08, z: 0.62, turn: Math.PI, sit: true });
    }
    if (!hero) for (const [x, z] of [[0, -1], [-0.72, 0.72], [0.72, 0.72]]) wheelAt(g, 0.34, 0.18, x, 0.34, z, V.metal);
    bake(g, target);
    return !hero ? [] : [[0, -1], [-0.72, 0.72], [0.72, 0.72]].map(([x, z]) => {
      const raw = wheelAt(group(), 0.34, 0.18, 0, 0, 0, V.metal);
      const wheel = bake(raw, target);
      wheel.position.set(x, 0.34, z);
      return wheel;
    });
  }
  detail = 2;
  const wheels = rickshaw(rider, true);
  const charm = group(rider, 0.42, 1.9, 1.22);
  rod(charm, 0.006, 0.2, V.white, 0, -0.08, 0, 3);
  ball(charm, 0.045, V.yellow, 0, -0.2, 0, 8, 6);
  for (const s of [-1, 0, 1]) mesh(charm, new THREE.ConeGeometry(0.014, 0.12, 5), V.green, s * 0.022, -0.3, 0).rotation.x = Math.PI;
  const bell = group(rider, 0.58, 2.02, -0.4);
  lathe(bell, [[0.11, -0.2], [0.085, -0.14], [0.07, -0.05], [0, 0]], V.yellow, 0, 0, 0, 12);
  ball(bell, 0.028, V.dark, 0, -0.2, 0, 6, 5);
  const hornG = group(rider, 0.5, 1.22, -0.72);
  mesh(hornG, new THREE.ConeGeometry(0.09, 0.26, 12, 1, true).rotateX(Math.PI / 2), V.metal, 0, 0, -0.16);
  ball(hornG, 0.075, V.red, 0, 0, 0.06, 10, 7);

  detail = 1;
  // ---- Traffic. All vehicles in one lane have one speed, so they keep their distance.
  const vehicles = [];
  const RANGE = 72;
  const drive = (source, x, z, speed) => { const g = bake(source, others); g.position.x = x; vehicles.push([g, z, speed]); return g; };
  function car(color, tall = 0) {
    const g = group();
    slab(g, (s) => {
      s.moveTo(-1.0, 0.34); s.quadraticCurveTo(-1.1, 0.7, -0.98, 0.86); s.lineTo(0.42, 0.86); s.quadraticCurveTo(0.95, 0.8, 1.02, 0.62); s.lineTo(1.02, 0.3); s.lineTo(0.92, 0.28);
      s.absarc(0.64, 0.27, 0.27, 0, Math.PI); s.lineTo(-0.36, 0.26); s.absarc(-0.64, 0.27, 0.27, 0, Math.PI); s.closePath();
    }, 1.34, V[color], 0, 0.07);
    slab(g, (s) => { s.moveTo(-0.98, 0.84); s.lineTo(-0.84, 1.24 + tall); s.lineTo(0.12, 1.26 + tall); s.lineTo(0.5, 0.84); s.closePath(); }, 1.14, V.glass, 0, 0.04);
    slab(g, (s) => { s.moveTo(-0.9, 1.24 + tall); s.quadraticCurveTo(-0.4, 1.36 + tall, 0.14, 1.25 + tall); s.closePath(); }, 1.18, V[color], 0, 0.04);
    for (const s of [-1, 1]) {
      box(g, 0.05, 0.44 + tall, 0.08, V[color], s * 0.575, 1.06 + tall / 2, 0.3);
      for (const [z, lean] of [[-0.32, 0.72], [0.93, -0.3]]) box(g, 0.06, 0.52 + tall, 0.07, V[color], s * 0.55, 1.05 + tall / 2, z).rotation.x = lean;
      box(g, 0.02, 0.03, 0.12, V.metal, s * 0.68, 0.76, 0.12);
      soft(g, 0.15, 0.1, 0.16, 0.03, V[color], s * 0.74, 0.92, -0.32, 1);
      soft(g, 0.2, 0.16, 0.06, 0.02, V.tail, s * 0.5, 0.68, 1.06, 1);
      ball(g, 0.1, V.lamp, s * 0.48, 0.62, -1.05, 10, 7).scale.z = 0.5;
      for (const z of [-0.64, 0.64]) wheelAt(g, 0.25, 0.17, s * 0.6, 0.26, z, V.metal);
    }
    for (const z of [-1.1, 1.08]) soft(g, 1.3, 0.13, 0.12, 0.04, V.dark, 0, 0.38, z);
    box(g, 0.4, 0.13, 0.02, V.white, 0, 0.55, 1.08);
    box(g, 0.62, 0.02, 0.03, V.dark, 0.1, 0.95, 0.99).rotation.z = 0.15;
    return g;
  }
  function bus() {
    const g = group(), L = 5.2;
    soft(g, 1.62, 1.1, L, 0.12, V.red, 0, 0.9, 0);
    soft(g, 1.56, 1.0, L - 0.06, 0.1, V.dark, 0, 1.75, 0);
    soft(g, 1.62, 0.34, L, 0.14, V.red, 0, 2.38, 0);
    box(g, 1.65, 0.12, L - 0.24, V.cream, 0, 1.18, 0);
    box(g, 1.65, 0.05, L - 0.24, V.yellow, 0, 1.04, 0);
    detail = 0; // the passengers are small
    for (const s of [-1, 1]) ['tomato', 'onion', 'carrot'].forEach((kind, k) => person(g, V, kind, { x: s * 0.68, y: 1.3, z: -1.6 + k * 1.05 + (s > 0 ? 0.35 : 0), turn: s * 1.5, sit: true, size: 0.9 }));
    detail = 1;
    for (const s of [-1, 1]) {
      for (let k = 0; k < 8; k++) box(g, 0.06, 0.94, 0.12, V.red, s * 0.78, 1.76, -L / 2 + 0.12 + k * (L - 0.24) / 7);
      for (const y of [1.5, 1.62]) box(g, 0.03, 0.025, L - 0.4, V.metal, s * 0.8, y, 0);
      for (const z of [-1.65, 1.5]) {
        wheelAt(g, 0.4, 0.26, s * 0.7, 0.4, z, V.metal, 6);
        slab(g, (q) => { q.absarc(-z, 0.4, 0.5, 0, Math.PI); q.absarc(-z, 0.4, 0.43, Math.PI, 0, true); }, 0.08, V.dark, s * 0.8, 0.01);
      }
      soft(g, 0.16, 0.26, 0.05, 0.02, V.tail, s * 0.64, 0.86, L / 2 + 0.01, 1);
      ball(g, 0.12, V.lamp, s * 0.56, 0.8, -L / 2, 10, 7).scale.z = 0.4;
      box(g, 0.035, 1.9, 0.035, V.metal, 0.35 + s * 0.16, 1.7, L / 2 + 0.09);
      box(g, 0.04, 0.04, 3, V.metal, s * 0.66, 2.72, 0.5);
    }
    for (let k = 0; k < 6; k++) box(g, 0.34, 0.03, 0.03, V.metal, 0.35, 0.95 + k * 0.3, L / 2 + 0.09);
    soft(g, 0.62, 0.6, 0.05, 0.02, V.glass, -0.35, 1.78, L / 2, 1);
    face(g, 0.9, 0.34, mat('bus-sign', 0xd9416a, { map: 'sign-1', glow: 1.25 }), -0.3, 2.37, L / 2 + 0.012);
    face(g, 0.72, 0.27, mat('truckback', 0x1f5fa8, { map: 'truck-back' }), -0.3, 0.86, L / 2 + 0.012);
    soft(g, 1.6, 0.16, 0.14, 0.05, V.dark, 0, 0.42, L / 2);
    soft(g, 0.7, 0.34, 0.5, 0.08, V.blue, -0.25, 2.72, 0.2, 1);
    soft(g, 0.5, 0.26, 0.62, 0.05, V.wood, 0.3, 2.7, 0.8, 1);
    ball(g, 0.3, V.tan, -0.2, 2.72, 1.1, 8, 6).scale.y = 0.75;
    return g;
  }
  function truck() {
    const g = group();
    soft(g, 1.3, 1.15, 0.85, 0.14, V.orange, 0, 0.95, -1.05);
    soft(g, 1.12, 0.48, 0.1, 0.04, V.glass, 0, 1.22, -1.47);
    for (const s of [-1, 1]) box(g, 0.03, 0.42, 0.44, V.glass, s * 0.65, 1.22, -1.08);
    box(g, 1.2, 0.16, 3.1, V.dark, 0, 0.42, 0.1);
    box(g, 1.42, 0.08, 2.1, V.wood, 0, 0.62, 0.52);
    for (const s of [-1, 1]) {
      for (const y of [0.76, 0.98, 1.2]) box(g, 0.05, 0.15, 2.1, s && y === 0.98 ? V.yellow : V.blue, s * 0.7, y, 0.52);
      for (const z of [-0.5, 0.2, 0.9, 1.54]) box(g, 0.08, 0.72, 0.07, V.dark, s * 0.71, 0.96, z);
      for (const z of [-1, 0.95]) wheelAt(g, 0.3, 0.2, s * 0.56, 0.3, z, V.metal);
      soft(g, 0.16, 0.1, 0.05, 0.02, V.tail, s * 0.54, 0.5, 1.62, 1);
      ball(g, 0.1, V.lamp, s * 0.45, 0.72, -1.48, 8, 6).scale.z = 0.4;
    }
    box(g, 1.42, 0.62, 0.06, V.blue, 0, 0.95, 1.57);
    face(g, 1.38, 0.55, mat('truckback', 0x1f5fa8, { map: 'truck-back' }), 0, 0.95, 1.605);
    for (let k = 0; k < 7; k++) { const sack = ball(g, 0.33, k % 3 ? V.tan : V.cream, -0.36 + (k % 3) * 0.36, 0.95 + (k > 5 ? 0.42 : 0.1), -0.2 + Math.floor(k / 3) * 0.6, 9, 7); sack.scale.set(0.9, 0.8, 1.05); }
    for (let k = 0; k < 9; k++) ball(g, 0.14, V.green, -0.42 + (k % 4) * 0.28, 1.3 + (k % 2) * 0.09, 1.0 + Math.floor(k / 4) * 0.2, 7, 5);
    return g;
  }
  const rideScooter = (color, kind) => { const g = group(); scooter(g, V, color, 0, 0, 0); person(g, V, kind, { y: 0.74, z: 0.18, turn: Math.PI, sit: true, size: 1.15 }); return g; };
  drive(car('blue'), -2.55, -9, 2.5);
  const second = group(); // the other rickshaw
  rickshaw(second, false);
  others.add(second);
  second.position.x = -2.5;
  vehicles.push([second, -17, 2.5]);
  drive(rideScooter('teal', 'tomato'), -2.2, -23, 2.5);
  drive(bus(), -2.5, -32, 2.5);
  drive(car('yellow', 0.1), -2.5, -44, 2.5);
  drive(rideScooter('red', 'okra'), 2.3, -8, 1.5);
  drive(truck(), 2.45, -14, 1.5);
  drive(car('red'), 2.5, -24, 1.5);
  drive(car('teal', 0.1), 2.5, -36, 1.5);
  drive(rideScooter('blue', 'onion'), 2.7, -42, 1.5);

  // ---- Small life that moves: friends who wave, a dog, pigeons and steam
  const friends = [['tomato', -4.35, -5], ['okra', -4.4, -19], ['brinjal', 4.4, -9]].map(([kind, x, z], i) => {
    const made = person(null, V, kind, { size: 1.1 });
    const place = made.raised.position.clone().multiplyScalar(1.1);
    made.g.remove(made.raised);
    made.raised.rotation.z = 0;
    made.raised.position.set(0, 0, 0);
    made.raised.scale.setScalar(1.1);
    const g = group(world, x, 0.12, z);
    bake(group().add(made.g), g);
    const raised = bake(group().add(made.raised), g);
    raised.position.copy(place);
    return { g, raised, z, side: Math.sign(x), turn: -Math.sign(x) * 0.5, i };
  });
  const dog = dogOn(world, V, -4.35, 0.12, 0, 0.9, false);
  const birds = Array.from({ length: 5 }, (_, i) => {
    const g = group(world), body = group();
    ball(body, 0.07, V.rail, 0, 0.1, 0, 7, 5).scale.z = 1.7;
    ball(body, 0.045, V.teal, 0, 0.19, 0.1, 6, 5);
    bake(body, g);
    const flaps = [-1, 1].map((s) => { const w = group(g, s * 0.05, 0.13, 0); box(w, 0.17, 0.012, 0.12, V.rail, s * 0.085, 0, -0.02); return w; });
    return { g, flaps, x: 3.25 + Math.sin(i * 2.4) * 0.35, z: -13 + Math.cos(i * 2.4) * 0.8 + i * 0.12, i };
  });
  const steam = mat('steam', 0xffffff, { opacity: 0.22 });
  const puffs = [[-4.7, 13.9 - LOOP, 0], [4.7, 9.3 - BLOCK, 0]].flatMap(([x, z]) => [0, 1, 2].map((k) => {
    const m = ball(world, 0.09, steam, x, 1.6, 0, 7, 5);
    m.castShadow = false;
    return { m, x, z, k };
  }));

  // ---- Far away: a clock gate over the road and hazy towers. It keeps its distance and closes the view.
  const gate = group(), far = mat('far', 0xc9a184, { glow: 0.1 }), farTrim = mat('far-trim', 0xeadcc0), farLit = mat('far-lit', 0xffd88a, { glow: 1.6 });
  const arch = new THREE.Shape().moveTo(-5.2, 0).lineTo(-5.2, 8).lineTo(5.2, 8).lineTo(5.2, 0).lineTo(3.4, 0).lineTo(3.4, 3.6).quadraticCurveTo(3.2, 6.2, 0, 6.6).quadraticCurveTo(-3.2, 6.2, -3.4, 3.6).lineTo(-3.4, 0);
  mesh(gate, new THREE.ExtrudeGeometry(arch, { depth: 1.6, bevelEnabled: false, curveSegments: 10 }), far, 0, 0, -0.8);
  box(gate, 11, 0.4, 2, farTrim, 0, 8.1, 0);
  box(gate, 3, 3.4, 1.9, far, 0, 9.9, 0);
  box(gate, 3.4, 0.3, 2.2, farTrim, 0, 11.7, 0);
  const dome = [[1.5, 0], [1.6, 0.5], [1.2, 1.2], [0.4, 1.7], [0.08, 2], [0.05, 2.7], [0, 2.7]];
  lathe(gate, dome, farTrim, 0, 11.8, 0, 16);
  for (const s of [-1, 1]) {
    rod(gate, 1, 9.4, far, s * 5.4, 4.7, 0, 8);
    lathe(gate, dome, farTrim, s * 5.4, 9.4, 0, 10).scale.setScalar(0.72);
    for (const f of [-1, 1]) for (const y of [4, 6.6]) box(gate, 0.6, 1.1, 0.1, farLit, s * 5.4, y, f * 0.98);
    rod(gate, 1, 0.1, farLit, 0, 10, s * 0.97, 8).rotation.x = Math.PI / 2;
    for (const [x, high, w] of [[8.5, 11, 4], [12.5, 15, 4.4], [17, 9, 5]]) { box(gate, w, high, 3, far, s * x, high / 2, 0); box(gate, w + 0.3, 0.3, 3.2, farTrim, s * x, high, 0); }
  }
  bake(gate, world).traverse((o) => { o.castShadow = false; });
  const skyline = world.children.at(-1);

  detail = 2;
  // ---- Giant things for the miniature style
  const prop = (g, x, z) => { const baked = bake(g, props); baked.position.x = x; propsAt.push([baked, z, Math.sign(x)]); };
  const propsAt = [];
  const mug = group(), glaze = mat('mug', 0x2f8f8a, { shine: 0.7 });
  lathe(mug, [[0, 0], [0.78, 0], [0.9, 0.12], [1, 1], [0.98, 2.2], [1.03, 2.28], [0.93, 2.28], [0.9, 2], [0, 2]], glaze, 0, 0, 0, 32);
  mesh(mug, new THREE.TorusGeometry(0.58, 0.15, 10, 24).rotateY(Math.PI / 2), glaze, 0, 1.2, 1.1);
  mesh(mug, new THREE.CylinderGeometry(0.91, 0.91, 0.03, 28), mat('tea', 0xa8683a, { shine: 0.8 }), 0, 2.1, 0);
  mesh(mug, new THREE.CylinderGeometry(1.012, 1.008, 0.3, 32, 1, true), V.cream, 0, 1.3, 0);
  prop(mug, -4.4, -7);
  const books = group();
  [['red', 0], ['blue', 0.2], ['purple', -0.15]].forEach(([color, spin], i) => {
    const g = group(books, 0, 0.32 + i * 0.6, 0, spin);
    for (const s of [-1, 1]) soft(g, 2, 0.09, 2.8, 0.04, V[color], 0, s * 0.25, 0);
    soft(g, 0.12, 0.58, 2.8, 0.05, V[color], -0.97, 0, 0);
    box(g, 1.86, 0.42, 2.66, V.cream, 0, 0, 0);
    for (const s of [-0.9, 0.9]) box(g, 0.02, 0.59, 0.12, V.yellow, -1.04, 0, s);
  });
  prop(books, 4.5, -13);
  const toy = group();
  ball(toy, 1.1, mat('ball', 0xf29e38, { shine: 0.5 }), 0, 1.1, 0, 26, 16);
  for (const a of [0, 1.05, 2.1]) mesh(toy, new THREE.TorusGeometry(1.095, 0.035, 4, 28).rotateY(a), V.white, 0, 1.1, 0);
  prop(toy, -4.4, -21);
  const pencil = group();
  const stick = group(pencil, 0, 0.28, 0);
  stick.rotation.x = Math.PI / 2;
  rod(stick, 0.28, 5, V.yellow, 0, 0, 0, 6);
  rod(stick, 0.28, 0.7, V.tan, 0, -2.85, 0, 6, 0.28).scale.set(0.98, 1, 0.98);
  mesh(stick, new THREE.ConeGeometry(0.27, 0.7, 6), V.dark, 0, -3.5, 0).rotation.x = Math.PI;
  rod(stick, 0.29, 0.3, V.metal, 0, 2.6, 0, 12);
  rod(stick, 0.27, 0.4, V.red, 0, 2.9, 0, 12);
  prop(pencil, 4.4, -29);

  // ---- Motion
  let now = 0;
  const began = { horn: -99, bell: -99, wave: -99 };
  const since = (name) => now - began[name];
  const start = (name) => () => { began[name] = now; };

  // `camera` hides what stands between it and the road.
  function update({ time, moved, camera }) {
    now = time;
    const shut = Math.abs(camera.x) < 4 ? 0 : Math.sign(camera.x);
    const back = camera.z < -0.35 ? 1 : 0; // the camera looks back along the street
    const near = back ? 14 : 38;
    // Draw only the blocks between the camera and the far gate.
    const from = back ? Math.min(-11, camera.z - 2) : -39, to = back ? 38 : Math.max(8, camera.z + 2);
    for (const [block, z] of blocks) {
      block.position.z = wrap(z, moved, LOOP, BLOCK - from);
      const count = block.position.z + LOOP < to ? 2 : 1;
      for (const m of block.children) m.count = count;
    }
    for (const wires of overhead) wires.visible = camera.y < 5; // nothing between a high camera and the rider
    skyline.position.z = back ? 36 : -37;
    for (const [block, side] of sides) block.visible = side !== shut;
    for (const [g, z, side] of propsAt) { g.position.z = wrap(z, moved, LOOP, near); g.visible = side !== shut; }
    for (const [g, z, speed] of vehicles) {
      g.position.z = wrap(z - speed * time, moved, RANGE, back ? 24 : 47);
      g.visible = Math.sign(g.position.x) !== shut;
    }
    for (const wheel of wheels) wheel.rotation.x = -moved / 0.34;

    const horn = since('horn'), ring = since('bell'), wave = since('wave');
    hornG.scale.setScalar(1 + (horn < 0.5 ? Math.sin(horn * 40) * 0.18 * (1 - horn * 2) : 0));
    bell.rotation.z = Math.sin(time * 5) * 0.06 + (ring < 2.5 ? Math.sin(ring * 17) * 0.8 * Math.exp(-ring * 1.4) : 0);
    charm.rotation.z = Math.sin(time * 4) * 0.12;
    charm.rotation.x = Math.sin(time * 3.1) * 0.08;
    const waving = wave < 3.2 ? 1 : 0;
    for (const { g, raised, z, side, turn, i } of friends) {
      g.position.z = wrap(z, moved, LOOP, near);
      g.visible = side !== shut;
      g.position.y = 0.12 + (waving ? Math.abs(Math.sin(wave * 8 + i)) * 0.2 : Math.abs(Math.sin(time * 2 + i)) * 0.015);
      raised.rotation.z = waving ? 2.6 + Math.sin(wave * 14 + i) * 0.4 : 0.45 + Math.sin(time * 2 + i) * 0.08;
      g.rotation.y = g.position.z > 0 ? Math.PI * -Math.sign(side) * 0.75 : turn;
    }
    dog.g.position.z = wrap(-12, moved, LOOP, near);
    dog.g.visible = shut !== -1;
    dog.g.position.y = 0.12 + (horn < 0.45 ? Math.sin((horn / 0.45) * Math.PI) * 0.35 : 0);
    dog.wag.rotation.z = Math.sin(time * (ring < 3 ? 22 : 9)) * 0.5;
    dog.head.rotation.z = Math.sin(time * 1.3) * 0.12;
    for (const { g, flaps, x, z, i } of birds) { // the horn sends the pigeons up
      const fly = horn < 4 ? Math.sin((horn / 4) * Math.PI) : 0;
      const air = fly > 0.01;
      g.position.set(x + Math.sin(horn * 2 + i) * fly * 1.4, 0.02 + fly * (2.6 + (i % 3) * 0.5), wrap(z, moved, LOOP, near) - fly * 2);
      g.rotation.set(air ? 0 : Math.max(0, Math.sin(time * 5 + i * 1.7)) * 0.5, i * 1.9 + (air ? horn : 0), 0);
      flaps.forEach((w, k) => { w.rotation.z = (k ? 1 : -1) * (air ? Math.sin(time * 26 + i) * 0.9 : -1.35); });
      g.visible = shut !== 1;
    }
    for (const { m, x, z, k } of puffs) {
      const t = (time * 0.5 + k / 3) % 1;
      m.position.set(x + Math.sin(t * 5 + k) * 0.08, 1.5 + t * 0.9, wrap(z, moved, LOOP, near));
      m.scale.setScalar(0.5 + t * 1.4);
      m.visible = Math.sign(x) !== shut;
    }
  }

  return {
    world, rider, others, props, update,
    seat: [0, 1.15, -0.35],
    wheels: [[0, -1], [-0.72, 0.72], [0.72, 0.72]],
    lamps: [[0, 0.86, -1.2]],
    labels: [['Potato Market', -5.4, 4.4, 3], ['Rain Lane', 1.5, 0.2, -6], ['Chai Point', -5.4, 4.4, -5], ['Old Library', -5.4, 4.4, -13]],
    ground: { paved: true, y: 0, width: 7.8, length: 48 },
    base: 0xb7a088, // the ground under all of it, so no view shows its edge
    sky: { day: 0xb9d4e0, night: 0x141a33, dayArt: 'sky-day', nightArt: 'sky-night' },
    actions: [
      { label: 'Horn', sound: 'horn', run: start('horn') },
      { label: 'Bell', sound: 'whistle', run: start('bell') },
      { label: 'Wave', sound: 'cheer', run: start('wave') },
    ],
  };
}
