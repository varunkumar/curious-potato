// The mass entry. One film take that repeats: roll in, door, step off, sunglasses, slow motion, cheers.
// Spud rides in on the running board. The rider group is Spud's path, and the car moves inside it when he steps off.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// The moments of the take, in seconds.
const TAKE = 10.5, STOP = 2.7, DOOR = 2.95, HOP = 3.3, LAND = 3.8, DROP = 4.3, WORN = 4.95, SLOW = 5, FAST = 8.2;
const HERO = 6.2; // the still picture for reduced motion
const RATE = 0.24; // the speed of the world in slow motion
const FROM = 15; // where the car starts along z

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const chance = (i, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7 + 7.3) * 43758.5453; return v - Math.floor(v); };
// The time that the world feels.
const felt = (p) => (p < SLOW ? p : p < FAST ? SLOW + (p - SLOW) * RATE : p - (FAST - SLOW) * (1 - RATE));
const roll = (p, from, stop) => from * (1 - clamp(p / stop)) ** 2.2;

export default function create({ THREE, paint, kit, sfx = () => {} }) {
  const { mesh, box } = kit;
  const mat = (name, color, extra) => paint.material(name, { color, ...extra });
  const group = (parent, x = 0, y = 0, z = 0, turn = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = turn;
    parent?.add(g);
    return g;
  };
  const world = group(), rider = group(), others = group(), props = group();

  // ---- Shapes. `fine` is the number of steps on a round edge: 2 for the car of Spud, 1 for the rest.
  let fine = 1;
  const rod = (p, r, h, m, x, y, z, sides = 8, top = r) => mesh(p, new THREE.CylinderGeometry(top, r, h, sides), m, x, y, z);
  const ball = (p, r, m, x, y, z, a = 10, b = 7) => mesh(p, new THREE.SphereGeometry(r, a, b), m, x, y, z);
  const soft = (p, w, h, d, r, m, x, y, z) => mesh(p, new RoundedBoxGeometry(w, h, d, fine, r), m, x, y, z);
  const face = (p, w, h, m, x, y, z, turn = 0) => { const f = mesh(p, new THREE.PlaneGeometry(w, h), m, x, y, z); f.rotation.y = turn; return f; };
  const lathe = (p, points, m, x, y, z, sides = 12) => mesh(p, new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), sides), m, x, y, z);
  const tube = (p, points, r, m, steps = 10, sides = 5) => mesh(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q))), steps, r, sides), m);
  const beam = (p, a, b, thick, m) => { // a square bar between two points
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
    const o = mesh(p, new THREE.BoxGeometry(thick, thick, from.distanceTo(to)), m, ...from.clone().lerp(to, 0.5).toArray());
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), to.sub(from).normalize());
    return o;
  };
  // A side view, [forward, up], that is made thick along x.
  const slab = (p, draw, width, m, x = 0, bevel = 0.05, curve = 8) => {
    const shape = new THREE.Shape();
    draw(shape);
    const g = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: fine, curveSegments: curve });
    return mesh(p, g.translate(0, 0, bevel - width / 2).rotateY(Math.PI / 2), m, x);
  };
  const tiled = (geometry, u, v) => { const { uv } = geometry.attributes; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v); return geometry; };

  // One geometry for each material.
  function piles(source) {
    source.updateMatrixWorld(true);
    const from = source.matrixWorld.clone().invert(), found = new Map();
    source.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(from.clone().multiply(o.matrixWorld));
      if (!found.has(o.material)) found.set(o.material, []);
      found.get(o.material).push(g);
      o.geometry.dispose();
    });
    return [...found].map(([material, list]) => { const g = mergeGeometries(list); for (const one of list) one.dispose(); return [g, material]; });
  }
  const bake = (source, parent) => { const g = group(parent); for (const [geometry, material] of piles(source)) mesh(g, geometry, material); return g; };
  // The same thing many times. All its materials share one list of places.
  function crowdOf(source, count, parent, shadow = true) {
    const made = piles(source).map(([geometry, material]) => {
      const m = new THREE.InstancedMesh(geometry, material, count);
      m.castShadow = m.receiveShadow = shadow;
      m.frustumCulled = false;
      parent.add(m);
      return m;
    });
    for (const m of made) m.instanceMatrix = made[0].instanceMatrix;
    return made[0];
  }
  const dummy = new THREE.Object3D();
  function place(m, i, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz);
    dummy.scale.setScalar(Math.max(s, 0.0001));
    dummy.updateMatrix();
    m.setMatrixAt(i, dummy.matrix);
    m.instanceMatrix.needsUpdate = true;
  }

  // ---- Materials
  const palette = (k) => ({
    black: mat(`${k}black`, 0x111116, { shine: 0.88 }), chrome: mat(`${k}chrome`, 0xd9dde2, { shine: 0.85 }), glass: mat(`${k}glass`, 0x2f4350, { shine: 0.92 }),
    dark: mat(`${k}dark`, 0x1d1b20), white: mat(`${k}white`, 0xf2ede0), wine: mat(`${k}wine`, 0x8e1f27, { shine: 0.4 }), gold: mat(`${k}gold`, 0xe0a83c, { shine: 0.6 }),
    lamp: mat(`${k}lamp`, 0xfff0c0, { glow: 2.6, shine: 0.7 }), tail: mat(`${k}tail`, 0xe8392c, { glow: 1.8 }),
    red: mat(`${k}red`, 0xd0402f, { shine: 0.4 }), purple: mat(`${k}purple`, 0x6b3b88, { shine: 0.5 }), orange: mat(`${k}orange`, 0xee8128), tan: mat(`${k}tan`, 0xcf9a62), green: mat(`${k}green`, 0x6aa348), leaf: mat(`${k}leaf`, 0x2f7040),
    steel: mat(`${k}steel`, 0x5b626b, { shine: 0.45 }), wood: mat(`${k}wood`, 0x8f6440), blue: mat(`${k}blue`, 0x3d6c9c), crane: mat(`${k}crane`, 0xd9962c, { shine: 0.35 }),
  });
  const S = palette('s-'), V = palette('v-'); // the place, the moving things
  const plate = mat('plate', 0x2a2a2e, { map: 'plate', glow: 0.5 });

  // ---- The car: a design of its own, with a grille in the shape of a leaf. The front looks at -z.
  function makeCar(hero) {
    const g = group(), curve = hero ? 10 : 3;
    fine = hero ? 2 : 1;
    slab(g, (s) => s.moveTo(-2.3, 0.34).lineTo(2.2, 0.34).lineTo(2.26, 0.5).quadraticCurveTo(2.3, 0.86, 2.05, 0.91).lineTo(0.55, 1).lineTo(-1.4, 0.99).quadraticCurveTo(-2.3, 0.95, -2.5, 0.52).lineTo(-2.44, 0.34), 1.24, V.black, 0, 0.06, curve);
    slab(g, (s) => s.moveTo(0.52, 0.98).lineTo(0.24, 1.4).quadraticCurveTo(0.12, 1.52, -0.15, 1.53).lineTo(-0.85, 1.52).quadraticCurveTo(-1.4, 1.46, -1.78, 0.96), 1.12, V.black, 0, 0.05, curve);
    // Windows: side panes, a split windscreen and an oval rear pane.
    slab(g, (s) => s.moveTo(0.34, 1.05).lineTo(0.14, 1.36).quadraticCurveTo(0.08, 1.42, -0.02, 1.42).lineTo(-0.24, 1.42).lineTo(-0.24, 1.05), 1.15, V.glass, 0, 0.01, 4);
    slab(g, (s) => s.moveTo(-0.32, 1.05).lineTo(-0.32, 1.42).lineTo(-0.82, 1.42).quadraticCurveTo(-1.12, 1.36, -1.3, 1.05), 1.15, V.glass, 0, 0.01, 4);
    for (const s of [-1, 1]) {
      const pane = box(g, 0.47, 0.42, 0.02, V.glass, s * 0.25, 1.21, -0.45);
      pane.rotation.x = 0.585;
      tube(g, [[s * 0.585, 1.04, -0.34], [s * 0.585, 1.4, -0.1], [s * 0.585, 1.455, 0.3], [s * 0.585, 1.42, 0.9], [s * 0.585, 1.04, 1.34]], 0.014, V.chrome, hero ? 18 : 8, 4);
      beam(g, [s * 0.2, 1.03, -0.56], [s * 0.42, 1.2, -0.48], 0.014, V.dark); // wiper
      // Wings with a wheel arch, and the running board between them.
      const wing = (at, front, back, low) => slab(g, (p) => {
        p.moveTo(back, 0.34).lineTo(at - 0.43, 0.34).absarc(at, 0.34, 0.43, Math.PI, 0, true).lineTo(front, 0.34);
        if (low) p.quadraticCurveTo(front + 0.02, 0.62, front - 0.2, 0.7).quadraticCurveTo(at + 0.2, 1, at - 0.3, 0.86).quadraticCurveTo(back - 0.05, 0.78, back, 0.4);
        else p.quadraticCurveTo(front + 0.1, 0.84, front - 0.35, 0.9).quadraticCurveTo(at - 0.1, 0.96, at - 0.6, 0.72).quadraticCurveTo(back + 0.3, 0.5, back, 0.4);
      }, 0.36, V.black, s * 0.72, 0.07, curve);
      wing(1.55, 2.34, 0.25, false);
      wing(-1.6, -0.95, -2.5, true);
      soft(g, 0.36, 0.06, 1.24, 0.025, V.black, s * 0.76, 0.3, 0.36);
      for (let i = 0; i < 4; i++) box(g, 0.02, 0.015, 1.14, V.chrome, s * (0.66 + i * 0.07), 0.338, 0.36);
      box(g, 0.02, 0.025, 2.2, V.chrome, s * 0.632, 0.93, 0.1);
      box(g, 0.012, 0.012, 1.7, V.wine, s * 0.63, 0.885, -0.8);
      for (const z of [-0.3, 0.28]) box(g, 0.012, 0.58, 0.014, V.dark, s * 0.624, 0.68, z);
      soft(g, 0.04, 0.03, 0.16, 0.012, V.chrome, s * 0.65, 0.8, 0.14);
      for (let i = 0; i < 5; i++) box(g, 0.012, 0.035, 0.13, V.chrome, s * 0.632, 0.78 - i * 0.012, -0.75 - i * 0.2); // bonnet vents
      // Lamps
      const bowl = lathe(g, [[0, -0.2], [0.07, -0.17], [0.15, -0.04], [0.165, 0.02], [0.14, 0.035]], V.chrome, s * 0.68, 0.79, -2.28, hero ? 18 : 10);
      bowl.rotation.x = -Math.PI / 2;
      ball(g, 0.14, V.lamp, s * 0.68, 0.79, -2.29, hero ? 14 : 8, 8).scale.z = 0.4;
      ball(g, 0.075, V.lamp, s * 0.33, 0.56, -2.46, 10, 6).scale.z = 0.5;
      ball(g, 0.07, V.tail, s * 0.74, 0.66, 2.43, 10, 6);
      rod(g, 0.05, 0.14, V.chrome, s * 0.5, 0.34, 2.66, 8).rotation.x = Math.PI / 2;
      tube(g, [[s * 0.62, 1.06, -0.35], [s * 0.76, 1.1, -0.36], [s * 0.84, 1.13, -0.34]], 0.012, V.chrome, 4, 4);
      ball(g, 0.065, V.chrome, s * 0.86, 1.14, -0.33, 10, 6).scale.z = 0.5;
    }
    box(g, 0.03, 0.44, 0.03, V.chrome, 0, 1.21, -0.46).rotation.x = 0.585;
    const rear = box(g, 0.66, 0.24, 0.02, V.glass, 0, 1.27, 1.52);
    rear.rotation.x = -0.72;
    // The grille: a leaf shell, a dark middle and upright ribs.
    const leaf = (k) => new THREE.Shape().moveTo(0, 0.32 * k).bezierCurveTo(0.2 * k, 0.24 * k, 0.33 * k, 0, 0.25 * k, -0.27 * k).lineTo(-0.25 * k, -0.27 * k).bezierCurveTo(-0.33 * k, 0, -0.2 * k, 0.24 * k, 0, 0.32 * k);
    const shell = (k, depth, m, z) => mesh(g, new THREE.ExtrudeGeometry(leaf(k), { depth, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: hero ? 10 : 5 }), m, 0, 0.73, z);
    shell(1.12, 0.2, V.chrome, -2.44);
    shell(0.95, 0.02, V.dark, -2.475);
    for (let i = -4; i <= 4; i++) rod(g, 0.011, 0.5 - Math.abs(i) * 0.06, V.chrome, i * 0.055, 0.72 - Math.abs(i) * 0.022, -2.51, 5);
    for (const s of [-1, 1]) { const o = ball(g, 0.07, V.chrome, s * 0.045, 1.13, -2.28, 8, 6); o.scale.set(0.35, 1.2, 0.7); o.rotation.z = -s * 0.6; }
    box(g, 0.03, 0.02, 1.6, V.chrome, 0, 0.99, -1.4).rotation.x = 0.06;
    for (const [z, out] of [[-2.52, -0.16], [2.6, 0.12]]) {
      tube(g, [[-0.94, 0.42, z - out * 1.6], [-0.7, 0.42, z], [0, 0.42, z + out], [0.7, 0.42, z], [0.94, 0.42, z - out * 1.6]], 0.052, V.chrome, hero ? 20 : 8, hero ? 8 : 4);
      for (const s of [-1, 1]) soft(g, 0.07, 0.22, 0.09, 0.03, V.chrome, s * 0.42, 0.43, z + out * 0.75);
    }
    face(g, 0.42, 0.11, plate, 0, 0.36, -2.76, Math.PI);
    face(g, 0.42, 0.11, plate, 0, 0.56, 2.67);
    if (hero) for (let i = 0; i <= 16; i++) { // marigolds hang over the grille
      const t = i / 8 - 1;
      ball(g, 0.042, i % 3 ? V.orange : V.gold, t * 0.44, 0.62 + t * t * 0.36, -2.56 + t * t * 0.14, 6, 4);
    }
    return g;
  }
  function makeWheel(sides) {
    const g = group();
    const turned = (points, m) => { lathe(g, points, m, 0, 0, 0, sides).rotation.z = Math.PI / 2; };
    turned([[0.2, -0.1], [0.32, -0.1], [0.36, -0.06], [0.37, 0], [0.36, 0.06], [0.32, 0.1], [0.2, 0.1]], V.dark);
    for (const s of [-1, 1]) {
      const out = s * 0.105;
      const side = (points, m) => { const o = lathe(g, s > 0 ? points : points.map(([r, h]) => [r, -h]).reverse(), m, 0, 0, 0, sides); o.rotation.z = -Math.PI / 2; };
      side([[0.31, 0.104], [0.21, 0.108]], V.white);
      side([[0.21, 0.108], [0.19, 0.085], [0.1, 0.09], [0.07, 0.14], [0, 0.15]], V.chrome);
      for (let i = 0; i < 6; i++) box(g, 0.012, 0.05, 0.02, V.dark, out * 0.92, Math.sin(i * 1.047) * 0.15, Math.cos(i * 1.047) * 0.15);
    }
    return g;
  }
  const WHEELS = [[-0.76, -1.55], [0.76, -1.55], [-0.74, 1.6], [0.74, 1.6]];

  const car = group(rider);
  bake(makeCar(true), car);
  const heroWheel = piles(makeWheel(16));
  const wheels = WHEELS.map(([x, z]) => { const w = group(car, x, 0.37, z); for (const [g, m] of heroWheel) mesh(w, g, m); return w; });
  // The rear door opens from the front, behind Spud. A picture of the seats is behind it.
  face(car, 0.66, 0.54, mat('interior', 0x6b1b22, { map: 'interior', glow: 0.4 }), 0.634, 0.69, 0.62, Math.PI / 2);
  const door = group(car, 0.66, 0, 0.96), leafDoor = group();
  soft(leafDoor, 0.05, 0.58, 0.67, 0.02, V.black, 0, 0.69, -0.335);
  box(leafDoor, 0.055, 0.025, 0.67, V.chrome, 0.003, 0.93, -0.335);
  soft(leafDoor, 0.035, 0.03, 0.15, 0.012, V.chrome, 0.045, 0.82, -0.55);
  soft(leafDoor, 0.02, 0.42, 0.55, 0.01, V.wine, -0.03, 0.68, -0.335);
  tube(leafDoor, [[0, 0.98, -0.64], [0, 1.4, -0.62], [0, 1.43, -0.3], [0, 1.36, -0.05], [0, 0.98, 0]], 0.016, V.chrome, 14, 5);
  bake(leafDoor, door);

  // Cloth that waves. Both sides are drawn. `move(u, v, time)` gives a place.
  function cloth(parent, w, h, m, move, x = 0, y = 0, z = 0, turn = 0) {
    const g = new THREE.PlaneGeometry(w, h, 10, 8);
    const index = [...g.index.array];
    for (let i = 0, n = index.length; i < n; i += 3) index.push(index[i + 2], index[i + 1], index[i]);
    g.setIndex(index);
    const at = g.attributes.position, { uv } = g.attributes;
    const o = mesh(parent, g, m, x, y, z);
    o.rotation.y = turn;
    o.frustumCulled = false;
    return { o, wave(time) {
      for (let i = 0; i < at.count; i++) at.setXYZ(i, ...move(uv.getX(i), 1 - uv.getY(i), time));
      at.needsUpdate = true;
      const half = g.index.count / 2;
      g.setDrawRange(0, half); // normals from the front side only
      g.computeVertexNormals();
      g.setDrawRange(0, Infinity);
    } };
  }
  const coatMat = mat('coat', 0x8c1c26, { map: 'coat' }), flagMat = mat('flag', 0xc23a2b, { map: 'coat' });
  let gust = 0;
  const coat = cloth(rider, 1, 1, coatMat, (u, v, t) => {
    const side = (u - 0.5) * 2;
    const wide = 0.27 + v * (0.2 + gust * 0.26);
    return [side * wide + v * gust * 0.2, 0.26 - v * (0.7 - gust * 0.14), 0.3 - side * side * 0.16 + v * (0.14 + gust * 0.42) + Math.sin(v * 5 - t * 7 + u * 5) * 0.07 * v * (0.5 + gust)];
  }, 0, 0.47, 0);
  const pennant = (w, h) => (u, v, t) => [Math.sin(u * 7 - t * 9) * 0.12 * u * w, -v * h * (1 - u * 0.25) - u * u * h * 0.12, u * w];
  const carFlags = [-1, 1].map((s) => {
    rod(car, 0.01, 0.5, V.chrome, s * 0.72, 1.1, -1.95, 6);
    ball(car, 0.022, V.gold, s * 0.72, 1.36, -1.95, 8, 6);
    return cloth(car, 1, 1, flagMat, pennant(0.36, 0.22), s * 0.72, 1.34, -1.94);
  });

  // The sunglasses, in front of the eyes of Spud.
  const glasses = group(rider), frame = group();
  const lens = new THREE.Shape().moveTo(-0.105, 0.065).quadraticCurveTo(0, 0.085, 0.105, 0.068).quadraticCurveTo(0.12, -0.03, 0.06, -0.08).quadraticCurveTo(-0.02, -0.1, -0.075, -0.06).quadraticCurveTo(-0.11, -0.02, -0.105, 0.065);
  for (const s of [-1, 1]) {
    const pane = (k, depth, m, z) => {
      const o = mesh(frame, new THREE.ExtrudeGeometry(lens, { depth, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 8 }), m, s * 0.128, 0, z);
      o.scale.set(k, k, 1);
      o.rotation.y = -s * 0.16;
    };
    pane(1.1, 0.015, V.gold, -0.01);
    pane(1, 0.02, V.black, -0.022);
    const glint = box(frame, 0.016, 0.085, 0.004, V.white, s * 0.128 - 0.035, 0.012, -0.034);
    glint.rotation.z = -0.5;
    tube(frame, [[s * 0.245, 0.05, 0.02], [s * 0.35, 0.05, 0.14], [s * 0.38, 0.05, 0.36], [s * 0.37, 0, 0.44]], 0.014, V.black, 8, 5);
  }
  tube(frame, [[-0.04, 0.035, -0.012], [0, 0.05, -0.024], [0.04, 0.035, -0.012]], 0.011, V.gold, 6, 5);
  bake(frame, glasses);

  // ---- The convoy and the bikes
  const convoyCar = piles(makeCar(false));
  const convoy = [[-4.5, 8, 0.2, 3], [3.7, 7.6, -0.24, 3.2], [-0.7, 13.2, 0.05, 3.5]].map(([x, z, turn, stop]) => {
    const g = group(others, x, 0, z);
    for (const [geometry, material] of convoyCar) mesh(g, geometry, material);
    return { g, x, z, turn, stop };
  });
  const convoyWheels = crowdOf(makeWheel(10), 12, others);

  // Vegetable people. They stand on y = 0 and look at +z. The arms are apart, so that they can go up.
  const KINDS = [
    ['red', [[0, 0.2], [0.2, 0.22], [0.32, 0.4], [0.31, 0.58], [0.17, 0.72], [0, 0.7]], 'leaf', 0.52, 0.29],
    ['purple', [[0, 0.2], [0.2, 0.23], [0.28, 0.42], [0.21, 0.7], [0.13, 0.88], [0, 0.92]], 'leaf', 0.66, 0.2],
    ['orange', [[0, 0.18], [0.1, 0.22], [0.17, 0.46], [0.22, 0.74], [0.14, 0.86], [0, 0.88]], 'leaf', 0.68, 0.19],
    ['tan', [[0, 0.2], [0.2, 0.22], [0.31, 0.4], [0.24, 0.6], [0.08, 0.76], [0.03, 0.9], [0, 0.9]], 'green', 0.5, 0.28],
    ['green', [[0, 0.2], [0.13, 0.24], [0.19, 0.48], [0.17, 0.76], [0.08, 0.96], [0, 1.02]], 'leaf', 0.72, 0.165],
  ];
  function person(k, P, helmet = false) {
    const [skin, body, top, eye, front] = KINDS[k], g = group();
    const high = body.at(-1)[1], cloths = [P.white, P.wine, P.blue, P.white, P.gold];
    lathe(g, body, P[skin], 0, 0, 0, 9);
    const wide = Math.max(...body.map(([r]) => r));
    lathe(g, [[wide * 0.92, 0.12], [wide * 1.04, 0.24], [wide * 1.05, 0.38], [wide * 0.98, 0.41]], cloths[k], 0, 0, 0, 9); // wrapped cloth
    lathe(g, [[wide * 0.945, 0.12], [wide * 0.985, 0.155]], P.gold, 0, 0, 0, 9);
    for (const s of [-1, 1]) {
      rod(g, 0.035, 0.16, P[skin], s * 0.1, 0.08, 0, 5);
      ball(g, 0.06, P.dark, s * 0.1, 0.03, 0.03, 5, 3).scale.set(0.9, 0.5, 1.4);
      ball(g, 0.055, P.white, s * 0.075, eye, front - 0.015, 7, 5).scale.z = 0.6;
      ball(g, 0.028, P.dark, s * 0.07, eye, front + 0.02, 5, 4);
      box(g, 0.085, 0.018, 0.02, P.dark, s * 0.08, eye + 0.075, front - 0.01).rotation.z = s * -0.2;
      if (k % 2) tube(g, [[0, eye - 0.085, front + 0.02], [s * 0.05, eye - 0.1, front + 0.02], [s * 0.11, eye - 0.065, front - 0.01]], 0.017, P.dark, 3, 3); // moustache
    }
    if (!(k % 2)) mesh(g, new THREE.TorusGeometry(0.05, 0.013, 3, 6, Math.PI), P.dark, 0, eye - 0.075, front + 0.01).rotation.z = Math.PI;
    const towel = mesh(g, new THREE.TorusGeometry(wide * 0.82, 0.035, 3, 9), k === 4 ? P.wine : P.gold, 0, eye - 0.14, 0);
    towel.rotation.set(Math.PI / 2, 0.35, 0);
    if (helmet) {
      mesh(g, new THREE.SphereGeometry(0.21, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2), P.black, 0, high - 0.12, 0);
      box(g, 0.32, 0.08, 0.03, P.black, 0, eye, front + 0.03);
    } else for (let i = 0; i < 5; i++) {
      const o = ball(g, 0.075, P[top], Math.sin(i * 1.257) * 0.07, high + 0.015, Math.cos(i * 1.257) * 0.07, 5, 3);
      o.scale.set(0.5, 0.35, 1.3);
      o.rotation.y = i * 1.257;
    }
    return g;
  }
  function arms(k, P) { // the shoulders are at y = 0, the arms point up
    const g = group(), wide = Math.max(...KINDS[k][1].map(([r]) => r)) * 0.85;
    for (const s of [-1, 1]) {
      tube(g, [[s * wide, 0, 0], [s * (wide + 0.1), 0.14, 0], [s * (wide + 0.07), 0.31, 0]], 0.03, P[KINDS[k][0]], 3, 4);
      ball(g, 0.05, P[KINDS[k][0]], s * (wide + 0.07), 0.34, 0, 6, 4);
    }
    return g;
  }

  const bike = group();
  for (const z of [-0.62, 0.62]) {
    mesh(bike, new THREE.TorusGeometry(0.27, 0.06, 7, 20).rotateY(Math.PI / 2), V.dark, 0, 0.33, z);
    rod(bike, 0.09, 0.12, V.chrome, 0, 0.33, z, 10).rotation.z = Math.PI / 2;
    for (let i = 0; i < 5; i++) { const o = box(bike, 0.012, 0.5, 0.012, V.chrome, 0, 0.33, z); o.rotation.x = i * 0.628; }
    mesh(bike, new THREE.TorusGeometry(0.35, 0.035, 5, 12, Math.PI * 0.8).rotateY(Math.PI / 2), V.black, 0, 0.34, z).rotation.x = 0.3;
  }
  const tank = ball(bike, 0.2, V.wine, 0, 0.74, -0.14, 14, 10);
  tank.scale.set(0.75, 0.7, 1.4);
  soft(bike, 0.24, 0.1, 0.6, 0.045, V.dark, 0, 0.72, 0.36);
  soft(bike, 0.22, 0.26, 0.3, 0.05, V.steel, 0, 0.4, 0);
  for (let i = 0; i < 4; i++) box(bike, 0.27, 0.014, 0.24, V.chrome, 0, 0.44 + i * 0.035, -0.04);
  for (const s of [-1, 1]) {
    beam(bike, [s * 0.09, 0.33, -0.62], [s * 0.09, 0.95, -0.36], 0.035, V.chrome);
    beam(bike, [s * 0.08, 0.33, 0.62], [s * 0.08, 0.72, 0.4], 0.03, V.chrome);
    tube(bike, [[s * 0.03, 0.96, -0.36], [s * 0.2, 1.06, -0.32], [s * 0.36, 1, -0.16]], 0.018, V.chrome, 6, 5);
  }
  tube(bike, [[0.13, 0.36, -0.1], [0.17, 0.22, 0.05], [0.18, 0.24, 0.5], [0.18, 0.32, 0.85]], 0.04, V.chrome, 10, 6);
  ball(bike, 0.12, V.chrome, 0, 0.86, -0.5, 12, 8);
  ball(bike, 0.1, V.lamp, 0, 0.86, -0.555, 12, 8).scale.z = 0.6;
  const bikes = [[2.1, 6.4, -0.35, 2], [-2.7, 6.9, 0.3, 1]].map(([x, z, turn, kind], i) => {
    const g = group(others, x, 0, z), whole = group();
    whole.add(bike.clone(true));
    whole.traverse((o) => { if (o.isMesh) o.geometry = o.geometry.clone(); });
    const who = person(kind, V, true);
    who.position.set(0, 0.52, 0.22);
    who.rotation.y = Math.PI;
    whole.add(who);
    const reach = arms(kind, V);
    reach.position.set(0, 1.0, 0.18);
    reach.rotation.x = -1.7;
    whole.add(reach);
    bake(whole, g);
    return { g, x, z, turn, stop: 3 + i * 0.2 };
  });

  // ---- The yard
  const yard = group();
  const floor = new THREE.PlaneGeometry(24, 48).rotateX(-Math.PI / 2);
  mesh(world, floor, mat('ground', 0x8b7258, { map: 'ground', shine: 0.15 }), 0, 0, 0).castShadow = false;
  mesh(world, new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), mat('beyond', 0x80664c), 0, -0.03, 0).castShadow = false;
  const tin = mat('tin', 0x6f8583, { map: 'tin' }), brick = mat('brick', 0x96503a, { map: 'brick' }), shutter = mat('shutter', 0x35506a, { map: 'shutter', glow: 0.15 }), panes = mat('windows', 0xf0b860, { map: 'windows', glow: 1.2, shine: 0.6 });
  const hoarding = mat('hoarding', 0xc2492e, { map: 'hoarding', glow: 0.75 });
  const colors = [0xb8432f, 0x2f7480, 0xd08a2a, 0x4c5f8c].map((c, i) => mat(`box${i}`, c));
  const mark = mat('box', 0xd8d2c6, { map: 'box' });

  // Left: a long warehouse. A brick foot, tin walls, a roof with a saw edge, shutters and lit windows.
  mesh(yard, tiled(new THREE.PlaneGeometry(32, 1.2), 14, 0.6), brick, -9, 0.6, 0).rotation.y = Math.PI / 2;
  mesh(yard, tiled(new THREE.PlaneGeometry(32, 4.4), 9, 1.2), tin, -9.1, 3.4, 0).rotation.y = Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const z = -12 + i * 8;
    const saw = mesh(yard, new THREE.ExtrudeGeometry(new THREE.Shape().moveTo(-4, 0).lineTo(4, 0).lineTo(-4, 2.4), { depth: 8, bevelEnabled: false }), S.steel, -17.1, 5.6, z);
    saw.rotation.y = Math.PI / 2;
    saw.position.x = -17.1;
    face(yard, 3.6, 3.4, shutter, -8.93, 1.7, z, Math.PI / 2);
    for (const s of [-1, 1]) { box(yard, 0.24, 3.7, 0.2, S.crane, -8.9, 1.85, z + s * 1.92); box(yard, 0.3, 5.7, 0.26, S.steel, -8.95, 2.85, z + s * 3.96); }
    soft(yard, 0.4, 0.4, 3.9, 0.08, S.steel, -8.85, 3.65, z);
    face(yard, 3.4, 1.1, panes, -8.96, 4.75, z, Math.PI / 2);
    box(yard, 0.2, 0.08, 3.6, S.dark, -8.9, 4.15, z);
    tube(yard, [[-8.9, 5.2, z + 3], [-8.4, 5.3, z + 3], [-8.1, 5, z + 3]], 0.035, S.dark, 6, 5);
    lathe(yard, [[0.05, 0.18], [0.08, 0.1], [0.3, 0]], S.steel, -8.1, 4.8, z + 3, 12);
    ball(yard, 0.1, S.lamp, -8.1, 4.8, z + 3, 8, 6);
    rod(yard, 0.09, 5.2, S.leaf, -8.86, 2.6, z + 3.5, 8);
    const speaker = lathe(yard, [[0.05, -0.2], [0.07, 0], [0.12, 0.15], [0.26, 0.3]], S.white, -8.7, 4.5, z - 3, 12);
    speaker.rotation.z = -1.7;
  }
  box(yard, 0.5, 0.16, 32, S.dark, -8.95, 5.62, 0);
  // Right: a brick yard wall with posts, posters and containers behind it.
  for (const z of [-11, 11]) mesh(yard, tiled(new THREE.BoxGeometry(0.3, 2.6, 12), 5, 1.2), brick, 10, 1.3, z);
  mesh(yard, tiled(new THREE.BoxGeometry(0.3, 2.6, 10), 4, 1.2), brick, 10, 1.3, 0);
  for (let i = 0; i < 9; i++) { box(yard, 0.5, 2.9, 0.5, S.white, 9.95, 1.45, -16 + i * 4); box(yard, 0.64, 0.14, 0.64, S.steel, 9.95, 2.95, -16 + i * 4); }
  for (const z of [-10, -2, 6]) face(yard, 2.4, 1.6, hoarding, 9.83, 1.5, z, -Math.PI / 2);

  // Containers. The picture of the ribs is on the long sides.
  const container = (x, y, z, turn, i) => {
    const g = group(yard, x, y, z, turn);
    box(g, 5, 2, 2, colors[i % 4], 0, 1, 0);
    for (let k = 0; k < 14; k++) for (const s of [-1, 1]) box(g, 0.14, 1.7, 0.06, colors[i % 4], -2.2 + k * 0.34, 1, s * 1.02);
    for (const s of [-1, 1]) {
      for (const h of [0.06, 1.94]) box(g, 5.06, 0.12, 0.1, S.dark, 0, h, s * 1.02);
      for (const e of [-1, 1]) box(g, 0.12, 2, 0.12, S.dark, e * 2.47, 1, s * 1);
      face(g, 1.3, 1, mark, 0, 1.1, s * 1.065, s > 0 ? 0 : Math.PI);
      box(g, 0.06, 1.7, 0.05, S.chrome, 2.53, 1, s * 0.3);
    }
  };
  [[-5.4, 0, -15.5, 0.06, 0], [0.2, 0, -16.2, -0.04, 1], [5.7, 0, -15.6, 0.05, 2], [-3, 2, -16, 0.02, 3], [3.4, 2, -16.2, -0.06, 0],
    [13, 0, -8, 1.57, 2], [13, 2, -8.4, 1.6, 1], [13, 0, 4, 1.57, 3], [-7, 0, 25, 0.1, 1], [-7, 2, 25.2, 0.05, 2], [7.6, 0, 26, -0.15, 0], [7.4, 2, 26, -0.1, 3]].forEach((c) => container(...c));

  // The gate that the cars come through, with a hoarding on top.
  for (const s of [-1, 1]) {
    mesh(yard, tiled(new THREE.BoxGeometry(1.1, 5, 1.1), 1, 3), brick, s * 5.8, 2.5, 19);
    box(yard, 1.4, 0.2, 1.4, S.white, s * 5.8, 5.05, 19);
    ball(yard, 0.32, S.lamp, s * 5.8, 5.45, 19, 12, 8);
    mesh(yard, tiled(new THREE.BoxGeometry(3.6, 2.8, 0.3), 2, 1.3), brick, s * 8.1, 1.4, 19);
    const wing = group(yard, s * 5.3, 0, 18.7, s * -0.35);
    for (let i = 0; i < 9; i++) rod(wing, 0.03, 3.2, S.dark, 0, 1.7, -0.2 - i * 0.28, 5);
    for (const y of [0.3, 1.7, 3.1]) box(wing, 0.07, 0.07, 2.5, S.dark, 0, y, -1.3);
    beam(yard, [s * 5.6, 5.1, 19], [s * 2.4, 6.1, 19], 0.1, S.steel);
  }
  box(yard, 12, 0.18, 0.3, S.steel, 0, 5.2, 19);
  box(yard, 5, 2.9, 0.14, S.dark, 0, 6.75, 19.1);
  face(yard, 4.7, 2.6, hoarding, 0, 6.75, 19, Math.PI);
  for (let i = 0; i < 25; i++) { const t = i / 12 - 1; ball(yard, 0.13, i % 2 ? S.orange : S.gold, t * 5.2, 4.2 + t * t * 0.85, 18.7, 6, 4); }

  // Tower cranes and a gantry, far away on both sides.
  const rig = mat('rig', 0x33221f);
  function crane(x, z, high, turn, reach) {
    const g = group(yard, x, 0, z, turn), a = 0.55;
    for (const [i, j] of [[-a, -a], [a, -a], [a, a], [-a, a]]) box(g, 0.14, high, 0.14, rig, i, high / 2, j);
    for (let y = 0; y < high - 1; y += 1.5) for (const s of [-a, a]) {
      beam(g, [-a, y, s], [a, y + 1.5, s], 0.08, rig);
      beam(g, [s, y, a], [s, y + 1.5, -a], 0.08, rig);
    }
    soft(g, 1.5, 1.2, 1.3, 0.1, rig, 0.4, high + 0.5, 0);
    box(g, 0.05, 0.6, 1, S.glass, 1.17, high + 0.6, 0);
    const top = [0, high + 3.4, 0];
    beam(g, [0, high, 0], top, 0.2, rig);
    for (const y of [high + 1.2, high + 1.9]) beam(g, [-4, y, 0], [reach, y, 0], 0.13, rig);
    for (let i = -4; i < reach; i += 1.1) beam(g, [i, high + 1.2, 0], [i + 1.1, high + 1.9, 0], 0.07, rig);
    beam(g, top, [reach * 0.8, high + 1.9, 0], 0.05, S.dark);
    beam(g, top, [-3.6, high + 1.9, 0], 0.05, S.dark);
    box(g, 1.4, 1.3, 0.9, S.steel, -3.4, high + 0.8, 0);
    ball(g, 0.14, S.tail, ...top, 8, 6);
    beam(g, [reach * 0.7, high + 1.2, 0], [reach * 0.7, high - 3, 0], 0.05, S.dark);
    box(g, 1.4, 0.7, 0.9, colors[0], reach * 0.7, high - 3.3, 0);
  }
  crane(-8.5, 32, 12, -0.25, 11);
  crane(12, 36, 15, 2.8, 12);
  crane(9, -25, 12, 2.9, 11);
  crane(-13, -28, 15, 0.2, 10);
  for (const [x, z, h] of [[-15, 30, 11], [-12.6, 34, 14], [15, 30, 10], [-9, -34, 13], [15, -30, 12]]) {
    lathe(yard, [[1, 0], [0.7, h * 0.6], [0.55, h], [0.68, h], [0.68, h + 0.4], [0.4, h + 0.4]], S.wood, x, 0, z, 12);
    for (const k of [0.75, 0.88]) rod(yard, 0.72, 0.5, S.white, x, h * k, z, 12);
  }
  for (const [x, z, w, h] of [[-3, 40, 16, 5], [13, 42, 14, 6], [0, -34, 14, 5], [14, -36, 10, 7]]) { box(yard, w, h, 3, S.steel, x, h / 2, z); box(yard, w + 0.4, 0.3, 3.4, S.dark, x, h, z); }

  // Lamp posts, cables, crates, pallets, tyres and sacks.
  const posts = [[-7.7, 13], [8.6, 13], [-7.7, -11.5], [8.6, -11.5]];
  for (const [x, z] of posts) {
    rod(yard, 0.1, 6.6, S.steel, x, 3.3, z, 8, 0.06);
    lathe(yard, [[0.24, 0], [0.22, 0.3], [0.11, 0.45]], S.steel, x, 0, z, 10);
    tube(yard, [[x, 6.5, z], [x - Math.sign(x) * 0.6, 6.85, z], [x - Math.sign(x) * 1.2, 6.7, z]], 0.05, S.steel, 8, 5);
    soft(yard, 0.6, 0.12, 0.28, 0.05, S.dark, x - Math.sign(x) * 1.35, 6.68, z);
    box(yard, 0.5, 0.03, 0.2, S.lamp, x - Math.sign(x) * 1.35, 6.61, z);
  }
  for (const [z, sag] of [[13, 1.1], [13.4, 1.5], [-11.5, 1.2]]) tube(yard, [[-7.7, 6.3, z], [-3, 6.3 - sag, z], [3, 6.3 - sag, z], [8.6, 6.3, z]], 0.018, S.dark, 18, 3);
  for (let i = 0; i < 17; i++) { // a line of small paper flags
    const t = i / 8.5 - 1, flag = mesh(yard, new THREE.ConeGeometry(0.16, 0.42, 3), [S.red, S.gold, S.green, S.white][i % 4], 0.4 + t * 7.2, 5 + t * t * 1.05, 13);
    flag.rotation.x = Math.PI;
    flag.scale.z = 0.2;
  }
  const crate = (x, y, z, k, turn) => {
    const g = group(yard, x, y, z, turn);
    box(g, 0.8 * k, 0.8 * k, 0.8 * k, S.wood, 0, 0.42 * k, 0);
    for (const s of [-1, 1]) for (const h of [0.08, 0.76]) { box(g, 0.88 * k, 0.1 * k, 0.05, S.tan, 0, h * k, s * 0.42 * k); box(g, 0.05, 0.1 * k, 0.88 * k, S.tan, s * 0.42 * k, h * k, 0); }
    beam(g, [-0.36 * k, 0.12 * k, 0.42 * k], [0.36 * k, 0.72 * k, 0.42 * k], 0.06, S.tan);
  };
  [[-7.6, 0, 7.2, 1.2, 0.2], [-7.9, 0, 8.4, 1, -0.3], [-7.7, 1, 7.6, 0.9, 0.5], [8.2, 0, 9.5, 1.2, 0.4], [8.6, 0, -6.6, 1.1, 0.1], [8.4, 0.9, -6.7, 0.8, 0.6], [-6.9, 0, -13, 1.2, 0.3], [6.6, 0, -13.4, 1.3, -0.2], [3.1, 0, -13.6, 1, 0.5]].forEach((c) => crate(...c));
  for (const [x, z, n] of [[7.9, 4.6, 4], [8.7, 5.2, 3], [-7.8, -4.6, 4], [-4.9, 16.5, 3]]) for (let i = 0; i < n; i++) mesh(yard, new THREE.TorusGeometry(0.33, 0.13, 5, 12).rotateX(Math.PI / 2), S.dark, x + chance(i, x) * 0.08, 0.13 + i * 0.25, z);
  for (let i = 0; i < 7; i++) { const o = ball(yard, 0.36, S.tan, 7.9 + (i % 3) * 0.55, 0.2 + Math.floor(i / 3) * 0.33, -3.9 - (i % 2) * 0.3, 9, 6); o.scale.set(1, 0.55, 0.75); o.rotation.y = i; }
  for (let i = 0; i < 26; i++) { // weeds at the foot of the walls
    const left = i % 2, x = left ? -8.7 : 9.5, z = -15 + i * 1.2;
    for (let k = 0; k < 3; k++) { const o = mesh(yard, new THREE.ConeGeometry(0.05, 0.4 + chance(i, k) * 0.35, 4), k ? S.green : S.leaf, x + chance(i, k) * 0.3, 0.2, z + k * 0.1); o.rotation.set(k * 0.3 - 0.3, 0, chance(k, i) - 0.5); }
  }
  bake(yard, world).children.forEach((m) => { m.frustumCulled = false; });

  // Drums, in three colors. Some have a fire in them.
  const drumArt = mat('drum', 0xd9d2c4, { map: 'drum' });
  const drumAt = [[-6.3, 6.5], [-5.8, 13.8], [-5.2, 14.3], [5.6, 14], [6.2, 14.6], [7.4, 11.2], [7.9, 11.9], [-7.4, -8.4], [-7.9, -9], [-7.2, -9.4], [7.5, -9], [8.1, -9.6], [4.9, -12.8], [-4.2, -13], [-3.5, -13.4], [7.3, -10]];
  [colors[1], colors[0], drumArt].forEach((m, c) => {
    const drum = group();
    lathe(drum, [[0, 0], [0.32, 0], [0.34, 0.03], [0.32, 0.06], [0.32, 0.3], [0.345, 0.33], [0.32, 0.36], [0.32, 0.6], [0.345, 0.63], [0.32, 0.66], [0.32, 0.92], [0.345, 0.95], [0.3, 0.97], [0.29, 0.9], [0, 0.9]], m, 0, 0, 0, 11);
    const mine = drumAt.filter((_, i) => i % 3 === c), many = crowdOf(drum, mine.length, world);
    mine.forEach(([x, z], i) => place(many, i, x, 0, z, 0, i * 1.7));
  });
  const FIRES = [drumAt[0], drumAt[3], drumAt[7], drumAt[10]];
  const flame = group();
  lathe(flame, [[0, 0], [0.13, 0.1], [0.15, 0.24], [0.08, 0.5], [0, 0.78]], mat('flame', 0xff8a2a, { glow: 2.6, opacity: 0.8 }), 0, 0, 0, 8);
  lathe(flame, [[0, 0], [0.07, 0.08], [0.08, 0.2], [0, 0.46]], mat('flame-core', 0xffe58a, { glow: 3, opacity: 0.95 }), 0, 0, 0, 7);
  const flames = crowdOf(flame, FIRES.length * 3, world, false);

  // Flags on poles beside the lane.
  const poleFlags = [[-5.6, 4.2], [5.4, 5], [-5.4, -7.6], [5.2, -7.8]].map(([x, z], i) => {
    rod(world, 0.035, 3.6, S.wood, x, 1.8, z, 6);
    ball(world, 0.07, S.gold, x, 3.62, z, 8, 6);
    return cloth(world, 1, 1, flagMat, (u, v, t) => pennant(1.3, 0.9)(u, v, t * 0.6 + i), x, 3.5, z, i % 2 ? 2.2 : 0.9);
  });

  // The crowd: on the left, in front, on the right and on the containers. They look at the car.
  const crowdAt = [];
  for (let i = 0; i < 9; i++) crowdAt.push([-6.7 - (i % 2) * 0.75, 0, -6.6 + i * 1.18]);
  for (let i = 0; i < 11; i++) crowdAt.push([-4.6 + i * 0.92, 0, -9.6 - (i % 2) * 0.9 + Math.abs(i - 5) * 0.22]);
  for (let i = 0; i < 6; i++) crowdAt.push([6.4 + (i % 2) * 0.7, 0, 4.4 + i * 0.95]);
  for (let i = 0; i < 4; i++) crowdAt.push([-6.4 - (i % 2) * 0.7, 0, 9.3 + i * 0.9]);
  crowdAt.push([-6.6, 2, -15.2], [-1.3, 4, -15.6], [-3.4, 4, -15.5], [3.1, 4, -15.7], [6.7, 2, -15.1]);
  const fans = KINDS.map((_, k) => {
    const list = crowdAt.map((at, i) => ({ at, i })).filter(({ i }) => (i * 3) % 5 === k);
    return { list, body: crowdOf(person(k, V), list.length, world), arm: crowdOf(arms(k, V), list.length, world), shoulder: KINDS[k][3] - 0.12 };
  });

  // ---- Dust, smoke, leaves and sparks
  const dustMat = mat('dust', 0xd9ae78, { map: 'dust', opacity: 0.8 }), smokeMat = mat('smoke', 0x5a5050, { map: 'smoke', opacity: 0.4 });
  const many = (geometry, material, count) => { const g = group(); mesh(g, geometry, material); return crowdOf(g, count, world, false); };
  const TRAIL = 44, RING = 18, DRIFT = 14, WIPE = 6;
  const dust = many(new THREE.CircleGeometry(0.5, 14), dustMat, TRAIL + RING + DRIFT + WIPE);
  const STACKS = [[-15, 11.5, 30], [-12.6, 14.5, 34], [15, 10.5, 30], [-9, 13.5, -34], [15, 12.5, -30]];
  const smoke = many(new THREE.CircleGeometry(0.5, 14), smokeMat, STACKS.length * 6 + FIRES.length * 4);
  const blade = new THREE.Shape().moveTo(0, -0.1).quadraticCurveTo(0.07, 0, 0, 0.12).quadraticCurveTo(-0.07, 0, 0, -0.1);
  const both = (shape) => { const a = new THREE.ShapeGeometry(shape, 4); return mergeGeometries([a, a.clone().rotateY(Math.PI)]); };
  const leaves = [mat('leaf-dry', 0xb8692c), mat('leaf-green', 0x7d8f3a), mat('petal', 0xffa424, { glow: 0.3 })].map((m) => many(both(blade), m, 22));
  const sparks = many(new THREE.OctahedronGeometry(0.018), mat('spark', 0xffb04a, { glow: 4, shine: 0.5 }), 70);

  // ---- Giant things for the miniature style
  const giant = group(props, 5.2, 0, -3.4), glaze = mat('mug', 0x2f8f8a, { shine: 0.7 });
  lathe(giant, [[0, 0], [0.78, 0], [0.9, 0.12], [1, 1], [0.98, 2.2], [1.03, 2.28], [0.93, 2.28], [0.9, 2], [0, 2]], glaze, 0, 0, 0, 28);
  mesh(giant, new THREE.TorusGeometry(0.58, 0.15, 8, 20), glaze, 1.1, 1.2, 0);
  const reel = group(props, -5.6, 0, 3); // a film reel
  for (const y of [0.1, 0.7]) mesh(reel, new THREE.TorusGeometry(1.1, 0.1, 8, 28).rotateX(Math.PI / 2), V.steel, 0, y, 0);
  rod(reel, 1, 0.5, V.dark, 0, 0.4, 0, 24);
  for (let i = 0; i < 5; i++) rod(reel, 0.28, 0.14, V.steel, Math.sin(i * 1.257) * 0.62, 0.7, Math.cos(i * 1.257) * 0.62, 12);
  const clap = group(props, 4.6, 0, 3.6, -0.6); // a clapper board
  soft(clap, 2.6, 1.7, 0.14, 0.04, V.dark, 0, 0.85, 0);
  for (let i = 0; i < 6; i++) box(clap, 0.42, 0.3, 0.16, i % 2 ? V.dark : V.white, -1.05 + i * 0.42, 1.92 + i * 0.06, 0).rotation.z = 0.14;

  // ---- The cameras. Each one is a list of [moment, position, target, fov].
  const SHOTS = {
    low: [[0, [0.7, 0.4, -6.4], [-0.7, 0.95, 0], 58], [2.7, [0.9, 0.34, -5.4], [-0.6, 0.85, 0], 58], [4.2, [1.5, 0.3, -3.9], [-0.3, 0.75, 0], 56], [SLOW, [1.35, 0.26, -3], [-0.2, 0.68, 0], 54], [FAST, [0.45, 0.24, -2.5], [-0.12, 0.62, 0], 54], [9.2, [0.9, 0.5, -4.6], [-0.4, 0.95, 0], 58]],
    chase: [[0, [1.5, 1.9, 6], [-0.4, 0.9, -2], 54], [LAND, [1.5, 1.6, 4.9], [-0.1, 0.8, -2], 52], [SLOW, [1.2, 1, 3.6], [0, 0.75, -2], 50], [FAST, [0.75, 0.8, 3.2], [0, 0.8, -2], 50], [9.4, [1.4, 1.8, 5.2], [-0.2, 0.9, -2], 54]],
    side: [[0, [7.4, 1.2, -1.2], [0, 0.85, -0.3], 42], [LAND, [6.6, 0.9, -1.4], [0, 0.75, -0.1], 40], [SLOW, [5, 0.6, -1.9], [0, 0.66, 0], 38], [FAST, [4.2, 0.5, -2.2], [0, 0.62, 0], 38], [9.4, [6.8, 1.1, -1.3], [0, 0.8, -0.2], 42]],
    top: [[0, [-0.4, 12, 0.9], [-0.7, 0, -0.4], 40], [SLOW, [-0.2, 9, 0.8], [-0.5, 0, -0.2], 40], [9.4, [-0.4, 12, 0.9], [-0.7, 0, -0.4], 40]],
  };
  const shot = (list, p) => {
    let i = list.length - 1;
    while (i > 0 && list[i][0] > p) i--;
    const a = list[i], b = list[i + 1] ?? a, t = b === a ? 0 : smooth(a[0], b[0], p);
    return { position: a[1].map((v, k) => mix(v, b[1][k], t)), target: a[2].map((v, k) => mix(v, b[2][k], t)), fov: mix(a[3], b[3], t) };
  };
  const views = { iso: { position: [5, 8.05, -7.35], target: [-1, 0.6, -0.2], fov: 30 } };
  function film(p, time) {
    for (const [id, list] of Object.entries(SHOTS)) views[id] = shot(list, p);
    const a = time * 0.4 + 0.6, left = clamp(-Math.sin(a) * 1.6);
    views.orbit = { position: [Math.sin(a) * 5.4, 1.5 + left * 2.1, -Math.cos(a) * 5.4], target: [-0.2, 0.7, 0], fov: 45 };
  }
  film(HERO, 0);

  // ---- Motion
  let now = 0, began = null, last = -1, again = -99, cheer = -99;
  const turnTo = new THREE.Quaternion(), eye = new THREE.Vector3(), look = new THREE.Matrix4(), size = new THREE.Vector3(), spot = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const puff = (m, i, x, y, z, s) => m.setMatrixAt(i, look.compose(spot.set(x, y, z), turnTo, size.setScalar(Math.max(s, 0.0001))));
  const facing = new THREE.Matrix4();
  const CUES = [[DOOR, 'door'], [LAND, 'boom'], [WORN, 'glasses']];

  function update({ time, dt, camera }) {
    now = time;
    began ??= time;
    const take = Math.floor((time - began) / TAKE);
    const p = dt === 0 ? HERO : (((time - began) % TAKE) + TAKE) % TAKE;
    const t = felt(p), beat = take * 8 + t; // the slow clock
    if (dt > 0) {
      if (p > last && p - last < 0.5) for (const [at, name] of CUES) if (last < at && p >= at) sfx(name);
      last = p;
    }
    film(p, time);

    // The path of Spud: on the board, then one step to the side and down.
    const z = roll(p, FROM, STOP), hop = smooth(HOP, LAND, p), arc = Math.sin(clamp((p - HOP) / (LAND - HOP)) * Math.PI);
    const thud = p > LAND ? Math.sin((p - LAND) * 26) * Math.exp(-(p - LAND) * 9) * 0.05 : 0;
    rider.position.set(hop * 0.95 - 0.95, 0.33 * (1 - hop) + arc * 0.3 + thud, z);
    const skid = smooth(1.6, STOP, p);
    const dive = p < STOP + 1 ? Math.sin(clamp((p - 1.6) / 2) * Math.PI) * 0.018 : 0;
    car.position.set(-2.1 - rider.position.x, Math.sin(p * 19) * 0.008 * (1 - skid) - rider.position.y, -0.12);
    car.rotation.set(-dive, skid * 0.2, 0);
    for (const [i, w] of wheels.entries()) w.rotation.set(z / 0.37, i < 2 ? Math.sin(clamp(p / STOP) * Math.PI) * -0.25 : 0, 0, 'YXZ');
    const swing = clamp((p - DOOR) / 0.45);
    door.rotation.y = -1.08 * (1 - (1 - swing) ** 3 * Math.cos(swing * 5)) * (1 - smooth(9.7, 10.2, p));

    // The coat and the flags
    gust = clamp(0.75 * (1 - smooth(1.5, STOP, p)) + arc * 0.8 + smooth(DROP, SLOW, p) * (0.8 + Math.sin(t * 2.4) * 0.2) * (1 - 0.6 * smooth(FAST, 9.4, p)));
    coat.wave(beat * 1.1);
    for (const f of [...carFlags, ...poleFlags]) f.wave(beat);

    // The sunglasses drop, turn over and land on the face.
    const own = time - again, press = own >= 0 && own < 0.65 && dt > 0;
    const fall = press ? own / 0.65 : clamp((p - DROP) / (WORN - DROP));
    glasses.visible = (fall > 0 || press) && camera.z < 0.45;
    const after = press ? 0 : Math.min(p - WORN, own - 0.65 >= 0 ? own - 0.65 : 99);
    const nod = after > 0 ? Math.sin(after * 24) * Math.exp(-after * 8) * 0.03 : 0;
    glasses.position.set(0, 0.565 + (1 - fall * fall) * 1.7 - nod, -0.4);
    glasses.rotation.set((1 - fall) * -6.4, 0, (1 - fall) * 0.8);

    // The convoy
    convoy.forEach(({ g, x, z: end, turn, stop }, c) => {
      const back = roll(p, 20, stop), settle = smooth(stop - 1.1, stop, p);
      g.position.set(x, Math.sin(p * 17 + c) * 0.008 * (1 - settle), end + back);
      g.rotation.y = turn * settle;
      g.updateMatrix();
      WHEELS.forEach(([wx, wz], i) => {
        dummy.position.set(wx, 0.37, wz);
        dummy.rotation.set(back / 0.37, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        convoyWheels.setMatrixAt(c * 4 + i, look.multiplyMatrices(g.matrix, dummy.matrix));
      });
    });
    convoyWheels.instanceMatrix.needsUpdate = true;
    for (const { g, x, z: end, turn, stop } of bikes) {
      const settle = smooth(stop - 0.8, stop, p);
      g.position.set(x, 0, end + roll(p, 19, stop));
      g.rotation.set(0, turn * settle, Math.sin(p * 3 + x) * 0.05 * (1 - settle) + settle * 0.07);
    }

    // The crowd turns to the car, jumps when the sunglasses land and cheers at the end.
    const shout = time - cheer, called = shout >= 0 && shout < 3.4 ? Math.sin((shout / 3.4) * Math.PI) ** 0.5 : 0;
    const joy = Math.max(called, 0.25 * smooth(1, 2.6, p), smooth(WORN, WORN + 0.5, p) * (1 - 0.5 * smooth(9.6, TAKE, p)));
    const pace = called ? time : beat;
    for (const { list, body, arm, shoulder } of fans) {
      list.forEach(({ at: [x, y, cz], i }, n) => {
        const k = 0.95 + chance(i, 1) * 0.35, step = pace * (7 + chance(i, 2) * 2) + i * 1.9;
        const up = y + Math.abs(Math.sin(step * 0.5)) * 0.26 * joy + Math.sin(pace * 2 + i) * 0.008;
        const turn = Math.atan2(rider.position.x - x, z - cz), lean = Math.sin(step * 0.5) * 0.09 * joy;
        place(body, n, x, up, cz, 0, turn, lean, k);
        dummy.position.y += shoulder * k;
        dummy.rotation.set(mix(2.75, 0.1, joy) + Math.sin(step) * 0.3 * joy, turn, lean, 'YXZ');
        dummy.updateMatrix();
        dummy.rotation.order = 'XYZ';
        arm.setMatrixAt(n, dummy.matrix);
      });
      arm.instanceMatrix.needsUpdate = true;
    }

    // Soft pictures of dust always face the camera.
    eye.copy(camera).add(rider.position);
    facing.lookAt(eye, spot.set(rider.position.x, 0.6, z), UP);
    turnTo.setFromRotationMatrix(facing);
    let i = 0;
    for (let k = 0; k < TRAIL; k++, i++) { // from the rear wheels, while the car rolls
      const born = (k / TRAIL) * 3.1, age = t - born, life = 1.6 + chance(k) * 1.6, side = k % 2 ? 1 : -1;
      const a = clamp(age / life), s = age > 0 && age < life ? Math.sin(Math.PI * a ** 0.55) * (1.3 + chance(k, 2) * 1.5) : 0;
      puff(dust, i, -2.1 + side * (0.8 + age * 0.3) + (chance(k, 3) - 0.5) * 0.5, 0.2 + age * 0.32, roll(born, FROM, STOP) + 1.9 + chance(k, 4) * 0.6 + age * 0.4, s);
    }
    for (let k = 0; k < RING; k++, i++) { // the step to the ground
      const age = t - LAND, life = 1.5 + chance(k) * 0.9, a = clamp(age / life), way = (k / RING) * Math.PI * 1.2 - 0.3;
      const far = 0.3 + (1 - (1 - a) ** 3) * (1.1 + chance(k, 5) * 0.8);
      puff(dust, i, Math.cos(way) * far, 0.1 + a * 0.35, Math.sin(way) * far + 0.15, age > 0 && a < 1 ? Math.sin(Math.PI * a ** 0.5) * (0.9 + chance(k, 6) * 0.8) : 0);
    }
    for (let k = 0; k < DRIFT; k++, i++) { // always a little in the air
      const a = (beat * 0.09 + chance(k, 7)) % 1;
      puff(dust, i, (chance(k, 8) - 0.5) * 13 + a * 2, 0.3 + a * 0.5, 3.5 + chance(k, 9) * 13, Math.sin(a * Math.PI) * (2 + chance(k) * 2));
    }
    const cut = Math.max(smooth(9.9, TAKE, p), 1 - smooth(0, 0.7, p)); // a cloud hides the start of the next take
    for (let k = 0; k < WIPE; k++, i++) puff(dust, i, rider.position.x + (k - 2.5) * 0.7, 0.5 + chance(k, 3) * 0.7, z + 1.2 + (k % 2) * 0.6, cut * (1.8 + chance(k) * 1.2));
    dust.instanceMatrix.needsUpdate = true;

    let j = 0;
    STACKS.forEach(([x, y, sz], n) => { for (let k = 0; k < 6; k++, j++) { const a = (beat * 0.05 + k / 6 + n * 0.13) % 1; puff(smoke, j, x + a * a * 7, y + a * 6, sz, 1 + a * 5 * (1 - a ** 6)); } });
    FIRES.forEach(([x, fz], n) => {
      for (let k = 0; k < 4; k++, j++) { const a = (beat * 0.3 + k / 4 + n * 0.21) % 1; puff(smoke, j, x + Math.sin(a * 4 + n) * 0.15 + a * 0.4, 1.3 + a * 2.2, fz, Math.sin(a * Math.PI) * (0.5 + a)); }
      for (let k = 0; k < 3; k++) place(flames, n * 3 + k, x + (k - 1) * 0.12, 0.86, fz + (k % 2) * 0.1, Math.sin(beat * 9 + k + n) * 0.16, k, Math.sin(beat * 7 + k * 2) * 0.16, 0.75 + Math.sin(beat * 13 + k * 2.1 + n) * 0.22);
    });
    smoke.instanceMatrix.needsUpdate = true;

    leaves.forEach((m, kind) => { // two winds of leaves, and petals that the crowd throws
      for (let k = 0; k < 22; k++) {
        const id = kind * 31 + k, spin = beat * (2 + chance(id) * 3) + id;
        if (kind < 2) {
          const a = (beat * (0.1 + chance(id, 1) * 0.08) + chance(id, 2)) % 1, way = a * 5 + chance(id, 3) * 6.3, r = 1.1 + chance(id, 4) * 2.6;
          place(m, k, rider.position.x + Math.cos(way) * r + 0.3, 0.15 + a * 2.2 + Math.sin(spin) * 0.1, z + Math.sin(way) * r + 0.8, spin, way, spin * 0.6, Math.sin(a * Math.PI) * (0.7 + chance(id, 5) * 0.6));
        } else {
          const a = ((t - WORN) * 0.32 - chance(id, 1) * 0.35), on = a > 0 && a < 1;
          place(m, k, (chance(id, 2) - 0.5) * 7, 0.1 + 3.4 * (1 - a) * (1 - (1 - Math.min(1, a * 6)) ** 2), (chance(id, 3) - 0.35) * 6, spin, spin * 0.5, 0, on ? 0.6 : 0);
        }
      }
    });
    for (let k = 0; k < 70; k++) {
      if (k < 26) { // from the glasses
        const age = press ? -1 : after * (p < FAST ? 0.45 : 1), way = chance(k) * 6.3, fast = 0.6 + chance(k, 1) * 1.3;
        place(sparks, k, rider.position.x + Math.cos(way) * fast * age, 0.57 + Math.sin(way) * fast * age - age * age * 1.4, z - 0.45 - chance(k, 2) * age * 0.7, age * 9, way, 0, age > 0 && age < 0.9 ? (1 - age / 0.9) * 1.3 : 0);
      } else { // from the fires and in the warm air
        const a = (beat * (0.14 + chance(k, 3) * 0.16) + chance(k, 4)) % 1, fire = FIRES[k % 4], close = k % 3 === 0;
        const x = close ? (chance(k, 5) - 0.5) * 5 : fire[0], fz = close ? (chance(k, 6) - 0.3) * 6 : fire[1];
        place(sparks, k, x + Math.sin(a * 7 + k) * 0.3, (close ? 0.1 : 1) + a * 2.8, fz + Math.cos(a * 5 + k) * 0.3, k, a * 9, 0, Math.sin(a * Math.PI) * (0.7 + chance(k) * 0.8));
      }
    }
  }

  return {
    world, rider, others, props, views, update,
    seat: [0, 0.47, 0],
    wheels: [[-1.3, -1.7], [-2.7, -1.7]],
    lamps: [[-1.9, 0.79, -2.5], [-3.2, 0.79, -2.2]],
    labels: [['Old warehouse', -8.9, 4.4, 4], ['Main gate', 0, 5.3, 19], ['Crane yard', 6, 4, -16], ['Hero car', -2.1, 1.7, 0]],
    ground: { y: 0, width: 17, length: 44, pace: 0 },
    base: 0x8d6c52, // the ground under all of it, so no view shows its edge
    sky: { day: 0xe0a062, night: 0x2a1a30, dayArt: 'sky-day', nightArt: 'sky-night' },
    actions: [
      { label: 'Sunglasses', sound: 'hit', run() { again = now; } },
      { label: 'Whistle crowd', sound: 'whistle', run() { cheer = now; } },
      { label: 'Entry again', sound: 'horn', run() { began = now; last = -1; } },
    ],
  };
}
