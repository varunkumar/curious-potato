// The night market lane. Spud stays at the origin and pushes his cart. The lane moves past him.
// Every repeated part is one instanced mesh. Each frame, only the parts that the camera can see go into it.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const LENGTH = 52, AHEAD = 38, NEAR = [-11, 6], MIDDLE = [-20, 8];

export default function create({ THREE, paint, kit }) {
  const { mesh, box, wrap } = kit;
  const mat = (name, color, extra) => paint.material(name, { color, ...extra });
  const group = () => new THREE.Group();
  const world = group(), rider = group(), others = group(), props = group();
  let seed = 11;
  const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
  const pick = (list) => list[Math.floor(rnd(0, list.length))];

  // ---- Shapes ----
  const PI = Math.PI;
  const V2 = (x, y) => new THREE.Vector2(x, y);
  const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cyl = (a, b, h, n = 10, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
  const ball = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
  const ring = (r, t, a = 6, b = 16, arc = PI * 2) => new THREE.TorusGeometry(r, t, a, b, arc);
  const lathe = (points, n = 14) => new THREE.LatheGeometry(points.map(([x, y]) => V2(x, y)), n);
  const tube = (points, r, n = 12, sides = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), n, r, sides);
  const place = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
  const fuse = (...parts) => {
    const flat = parts.map((g) => { const f = g.index ? g.toNonIndexed() : g; if (f !== g) g.dispose(); return f; });
    const whole = mergeGeometries(flat);
    flat.forEach((g) => g.dispose());
    return whole;
  };

  // ---- The instanced sets ----
  const actors = []; // one thing that moves as a whole: a stall, a house or a shopper
  const actor = (z, extra) => { const a = { z, side: 0, speed: 0, hop: 0, phase: rnd(0, 6), ...extra }; actors.push(a); return a; };
  const sets = new Map();
  const matrix = new THREE.Matrix4(), frame = new THREE.Matrix4(), turnBy = new THREE.Quaternion(), euler = new THREE.Euler(), at = new THREE.Vector3(), size = new THREE.Vector3();
  const pose = (target, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => target.compose(at.set(x, y, z), turnBy.setFromEuler(euler.set(rx, ry, rz)), Array.isArray(s) ? size.set(...s) : size.setScalar(s));
  // A pen puts parts in the space of one actor.
  const pen = (who, x, y, ry, parent = world, scale = 1) => {
    const base = pose(new THREE.Matrix4(), x, y, 0, 0, ry, 0, scale);
    return (geometry, material, px = 0, py = 0, pz = 0, { rx, ry: turn, rz, s, tint = 1, near = false, shade = true } = {}) => {
      const key = `${geometry.uuid}${material.uuid}${near}${parent.uuid}`;
      if (!sets.has(key)) sets.set(key, { geometry, material, near, shade, parent, list: [] });
      sets.get(key).list.push({ who, tint, m: frame.multiplyMatrices(base, pose(matrix, px, py, pz, rx, turn, rz, s)).toArray() });
    };
  };

  // ---- Materials ----
  const wood = mat('wood', 0x8a5a34, { map: 'wood', shine: 0.2 }), bamboo = mat('bamboo', 0xb98d4c), iron = mat('iron', 0x2f2a33, { shine: 0.5 });
  const basket = mat('basket', 0xc79149, { map: 'basket' }), jute = mat('jute', 0xb89a68), clay = mat('clayware', 0xb85a34), brass = mat('brass', 0xe0a93a, { shine: 0.75 });
  const steel = mat('steel', 0xb9bec8, { shine: 0.75 }), cable = mat('cable', 0x17141c), white = mat('white', 0xfff6e6, { shine: 0.5 }), dark = mat('dark', 0x1b1218, { shine: 0.6 });
  const leaf = mat('leaf', 0x4f8f35), greens = mat('greens', 0x3f8a35, { map: 'greens' });
  const canopies = [0xc8322f, 0x1f7f86, 0xe08a1a, 0x7b2f7d].map((c, i) => mat(`canopy${i}`, c, { map: `canopy-${i + 1}`, glow: 0.06 }));
  const saris = [0xb3164a, 0x0f6f78, 0x5a2a8a].map((c, i) => mat(`sari${i}`, c, { map: `sari-${i + 1}`, glow: 0.05 }));
  const bulbs = [0xffe2a0, 0xff6a4a, 0x5ee0d0, 0xffc23c].map((c, i) => mat(`bulb${i}`, c, { glow: 1.25 }));
  const lamps = [0xffa83a, 0xff5a3c, 0xf2589a].map((c, i) => mat(`lantern${i}`, c, { glow: 0.75 }));
  const flame = mat('flame', 0xff8a24, { glow: 2.4 }), steam = mat('steam', 0xffffff, { opacity: 0.06 });

  // ---- Ground, tower and the far end ----
  const TILE = 3;
  const floorG = new THREE.PlaneGeometry(39, 78).rotateX(-PI / 2);
  const uv = floorG.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 39 / TILE, uv.getY(i) * 78 / TILE);
  const floor = mesh(world, floorG, mat('cobble', 0x85776f, { map: 'cobble', shine: 0.35 }), 0, 0, -16);
  floor.castShadow = false;
  const tower = group(), tiers = [], ledges = [];
  for (let i = 0; i < 8; i++) {
    const w = 11.5 - i * 1.12, y = i ? 3.4 + (i - 1) * 1.55 : 0, h = i ? 1.32 : 3.3;
    tiers.push(place(boxG(w, h, 4 - i * 0.35), 0, y + h / 2, 0));
    ledges.push(place(boxG(w + 0.5, 0.24, 4.4 - i * 0.35), 0, y + h, 0));
    for (let k = -3; k <= 3; k++) ledges.push(place(ball(0.26, 6, 5), k * w * 0.155, y + h + 0.25, 1.9 - i * 0.17));
  }
  mesh(tower, fuse(...tiers), mat('tower', 0xa8654a, { map: 'tower', glow: 0.75 }));
  mesh(tower, fuse(...ledges), mat('ledge', 0xe0b06a, { glow: 0.3 }));
  mesh(tower, place(cyl(1.15, 1.15, 3.9, 18), 0, 14.4, 0, 0, 0, PI / 2), mat('vault', 0xc87a4a, { glow: 0.35 }));
  mesh(tower, fuse(...[-1.5, -0.75, 0, 0.75, 1.5].map((x) => place(lathe([[0, 0], [0.2, 0.05], [0.26, 0.25], [0.08, 0.42], [0.14, 0.55], [0, 1]], 8), x, 15.45, 0))), mat('gold', 0xffc94a, { shine: 0.8, glow: 0.9 }));
  tower.position.z = -40;
  world.add(tower);

  // ---- Houses ----
  const fronts = [0xa8573f, 0x3f7480, 0xb98a3e].map((c, i) => mat(`front${i}`, c, { map: `front-${i + 1}`, glow: 0.5 }));
  const signs = [0x8f1f3c, 0x14605c, 0x3d2670, 0x8a4a0c].map((c, i) => mat(`sign${i}`, c, { map: `sign-${i + 1}`, glow: 0.6 }));
  const roof = mat('roof', 0x7a5348), tank = mat('tank', 0x22242c), plaster = mat('plaster', 0xe0c08c);
  const houseG = new THREE.PlaneGeometry(6.4, 1), sideG = boxG(6.42, 1, 3), signG = boxG(2.7, 0.8, 0.1), corniceG = boxG(6.6, 0.3, 0.3);
  const rails = [];
  for (let i = 0; i <= 12; i++) rails.push(place(cyl(0.018, 0.018, 0.55, 3, true), -1.02 + i * 0.17, 0.32, 0.5));
  for (const x of [-1.02, 1.02]) for (const z of [0.12, 0.31]) rails.push(place(cyl(0.018, 0.018, 0.55, 3, true), x, 0.32, z));
  const balconyG = fuse(...rails, place(boxG(2.12, 0.05, 0.05), 0, 0.6, 0.5), place(boxG(0.05, 0.05, 0.5), -1.02, 0.6, 0.27), place(boxG(0.05, 0.05, 0.5), 1.02, 0.6, 0.27));
  const slabG = fuse(boxG(2.2, 0.1, 0.62), place(boxG(0.12, 0.24, 0.4), -0.8, -0.15, -0.08), place(boxG(0.12, 0.24, 0.4), 0.8, -0.15, -0.08));
  const potG = lathe([[0, 0], [0.09, 0], [0.13, 0.17], [0.15, 0.18], [0.12, 0.17]], 7), bushG = place(new THREE.OctahedronGeometry(0.19, 1), 0, 0.28, 0);
  const tankG = fuse(place(cyl(0.55, 0.55, 1, 14), 0, 0.9, 0), place(cyl(0.2, 0.55, 0.2, 14), 0, 1.5, 0), place(boxG(1.2, 0.4, 1.2), 0, 0.2, 0));
  const clothG = boxG(0.42, 0.55, 0.02), lineG = place(cyl(0.01, 0.01, 2.6, 3), 0, 0, 0, 0, 0, PI / 2);
  const airG = fuse(boxG(0.7, 0.45, 0.35), place(ring(0.16, 0.02, 4, 12), -0.1, 0, 0.18));
  for (const side of [-1, 1]) for (let i = 0; i < 8; i++) {
    const who = actor(i * 6.5 - 38 + (side > 0 ? 2.4 : 0), { side });
    const put = pen(who, side * 4.75, 0, -side * PI / 2);
    const h = 6 + ((i * 5 + (side > 0 ? 2 : 0)) % 4) * 0.75, n = (i + (side > 0 ? 1 : 0)) % 3;
    put(houseG, fronts[n], 0, h / 2, 0.01, { s: [1, h, 1], tint: rnd(0.88, 1) });
    put(sideG, roof, 0, h / 2, -1.5, { s: [1, h, 1] });
    put(corniceG, plaster, 0, h + 0.05, 0.05);
    if (i % 3 !== 1) put(tankG, tank, rnd(-1.8, 1.8), h, -1.5);
    for (const x of i % 2 ? [-1.5] : [0.5, -2]) {
      const y = h * 0.51 + (x > 0 ? 0.1 : 0);
      put(slabG, plaster, x, y, 0.3);
      put(balconyG, iron, x, y, 0.05);
      for (let k = 0; k < 3; k++) { put(potG, clay, x - 0.7 + k * 0.6, y + 0.05, 0.42, { near: true }); put(bushG, greens, x - 0.7 + k * 0.6, y + 0.05, 0.42, { s: rnd(0.7, 1.1), near: true }); }
    }
    put(lineG, cable, 1.7, h * 0.66, 0.4, { shade: false });
    for (let k = 0; k < 4; k++) put(clothG, saris[(k + i) % 3], 0.8 + k * 0.56, h * 0.66 - 0.28, 0.4, { rz: rnd(-0.05, 0.05), s: [1, rnd(0.8, 1.25), 1] });
    put(airG, steel, 2.6, h * 0.48, 0.2);
    put(signG, signs[(i * 3 + (side > 0 ? 1 : 0)) % 4], i % 2 ? 1.2 : -1, 3.12, 0.35, { rx: 0.08 });
  }

  // ---- Vegetable people ----
  const bodies = {
    tomato: [lathe([[0, 0], [0.2, 0.02], [0.34, 0.16], [0.37, 0.33], [0.29, 0.52], [0.12, 0.6], [0, 0.57]], 13), 0xd93a25, 0.6],
    brinjal: [lathe([[0, 0], [0.19, 0.02], [0.3, 0.16], [0.29, 0.36], [0.2, 0.62], [0.13, 0.8], [0, 0.85]], 13), 0x6a3390, 0.84],
    carrot: [lathe([[0, 0], [0.1, 0.02], [0.16, 0.14], [0.17, 0.2], [0.23, 0.4], [0.24, 0.45], [0.27, 0.68], [0.2, 0.8], [0, 0.82]], 13), 0xf07f22, 0.8],
    pepper: [lathe([[0, 0], [0.17, 0.03], [0.25, 0.2], [0.33, 0.45], [0.31, 0.6], [0.17, 0.68], [0, 0.63]], 13), 0xe9b820, 0.65],
    onion: [lathe([[0, 0], [0.2, 0.03], [0.35, 0.2], [0.33, 0.38], [0.16, 0.54], [0.07, 0.68], [0.09, 0.8], [0, 0.8]], 13), 0xc05c80, 0.78],
  };
  for (const [name, spec] of Object.entries(bodies)) spec[1] = mat(`skin-${name}`, spec[1], { shine: 0.55 });
  const star = [];
  for (let i = 0; i < 5; i++) star.push(place(new THREE.ConeGeometry(0.06, 0.24, 4), Math.cos(i * 1.257) * 0.11, 0, Math.sin(i * 1.257) * 0.11, 0, -i * 1.257, -1.75));
  const stalkG = fuse(...star, place(cyl(0.022, 0.035, 0.15, 6), 0, 0.07, 0, 0.2, 0, 0.1));
  const eyesG = fuse(place(ball(0.075, 8, 6), -0.095, 0, 0, 0, 0, 0, 1, 1.15, 0.6), place(ball(0.075, 8, 6), 0.095, 0, 0, 0, 0, 0, 1, 1.15, 0.6));
  const faceG = fuse(place(ball(0.036, 6, 4), -0.085, 0, 0.04), place(ball(0.036, 6, 4), 0.085, 0, 0.04), place(ring(0.065, 0.013, 3, 8, PI), 0, -0.1, 0.02, 0, 0, PI),
    place(boxG(0.09, 0.018, 0.02), -0.1, 0.12, 0, 0, 0, 0.15), place(boxG(0.09, 0.018, 0.02), 0.1, 0.12, 0, 0, 0, -0.15));
  const limbsG = fuse(...[-1, 1].flatMap((s) => [place(cyl(0.032, 0.032, 0.2, 5, true), s * 0.11, -0.07, 0), place(ball(0.065, 6, 4), s * 0.11, -0.16, 0.04, 0, 0, 0, 1, 0.6, 1.5),
    tube([[s * 0.25, 0.3, 0], [s * 0.4, 0.22, 0.06], [s * 0.38, 0.14, 0.2]], 0.03, 4, 4), place(ball(0.05, 6, 4), s * 0.38, 0.14, 0.22)]));
  const turbanG = fuse(place(ring(0.17, 0.065, 5, 10), 0, 0, 0, PI / 2), place(ring(0.13, 0.065, 5, 10), 0.01, 0.075, 0, PI / 2 + 0.15), place(ball(0.12, 8, 4), 0, 0.08, 0));
  const scarfG = fuse(place(ring(0.27, 0.05, 4, 12), 0, 0, 0, PI / 2 + 0.12), place(boxG(0.13, 0.34, 0.03), 0.13, -0.16, 0.28, -0.15, 0, 0.1));
  const bagG = fuse(place(boxG(0.24, 0.25, 0.12), 0, -0.2, 0), place(ring(0.08, 0.013, 4, 10, PI), 0, -0.075, 0));
  const person = (put, name, x, y, z, { hat, scarf, bag } = {}) => {
    const [body, skin, top] = bodies[name];
    const P = (g, m, dx, dy, dz, extra) => put(g, m, x + dx, y + 0.18 + dy, z + dz, extra);
    const front = { tomato: 0.31, brinjal: 0.24, carrot: 0.2, pepper: 0.28, onion: 0.29 }[name], eyes = { tomato: 0.38, brinjal: 0.44, carrot: 0.52, pepper: 0.44, onion: 0.33 }[name];
    P(body, skin, 0, 0, 0); P(limbsG, leaf, 0, 0, 0, { near: true });
    P(eyesG, white, 0, eyes, front, { near: true }); P(faceG, dark, 0, eyes, front + 0.025, { near: true });
    if (hat === undefined) P(stalkG, leaf, 0, top, 0); else P(turbanG, saris[hat], 0, top - 0.08, 0);
    if (scarf !== undefined) P(scarfG, saris[scarf], 0, 0.22, 0, { s: name === 'carrot' ? 0.8 : 1.12 });
    if (bag !== undefined) P(bagG, saris[bag], 0.38, 0.1, 0.22);
  };

  // ---- Goods ----
  const bowlG = lathe([[0.2, 0], [0.3, 0.16], [0.31, 0.2], [0.25, 0.17]], 10), moundG = place(new THREE.SphereGeometry(0.27, 9, 3, 0, PI * 2, 0, PI / 2), 0, 0.14, 0, 0, 0, 0, 1, 0.7, 1);
  const fruitG = ball(0.077, 6, 5), longG = place(ball(0.062, 6, 4), 0, 0, 0, 0, 0, 0, 1, 1, 2.1), coneG = place(cyl(0.05, 0.008, 0.3, 7), 0, 0, 0, PI / 2);
  const bananaG = fuse(...[-1.5, -0.5, 0.5, 1.5].map((k) => place(ring(0.16, 0.036, 4, 5, 2.1), k * 0.045, 0, Math.abs(k) * 0.012, 0, PI / 2 + k * 0.13, 0.5)));
  const goods = {
    orange: [fruitG, 0xf28a1c, 1], apple: [fruitG, 0xc4202c, 1], lime: [fruitG, 0x8cc63a, 0.8], mango: [longG, 0xf4b42a, 1.05], tomato: [fruitG, 0xe23a22, 0.95],
    brinjal: [longG, 0x54247a, 1.15], onion: [fruitG, 0xb9557a, 0.95], potato: [longG, 0xb98a58, 0.9], chilli: [coneG, 0xcf1f1f, 0.7], carrot: [coneG, 0xf07a1e, 1.1], coconut: [fruitG, 0x6b4527, 1.7], guava: [fruitG, 0xb7d06a, 1.05],
  };
  for (const [name, spec] of Object.entries(goods)) spec[1] = mat(`good-${name}`, spec[1], { shine: 0.55 });
  const heap = (put, name, x, y, z, s = 1, holder = basket) => {
    const [g, m, scale] = goods[name];
    put(bowlG, holder, x, y, z, { s });
    put(moundG, m, x, y, z, { s });
    const count = scale > 1.4 ? 6 : 12;
    for (let k = 0; k < count; k++) {
      const d = Math.sqrt((k + 0.4) / count) * 0.25, a = k * 2.4;
      put(g, m, x + Math.cos(a) * d * s, y + (0.15 + 0.2 * Math.sqrt(Math.max(0, 1 - (d / 0.29) ** 2))) * s, z + Math.sin(a) * d * s, { rx: rnd(-0.4, 0.4), ry: rnd(0, 6), s: scale * s * rnd(0.9, 1.12), tint: rnd(0.78, 1), near: true, shade: false });
    }
  };
  const marigold = mat('marigold', 0xff9a1e, { map: 'marigold' }), flowers = [marigold, mat('rose', 0xe0315f), mat('jasmine', 0xfff3dc), mat('yellowbud', 0xffc928)];
  const budG = new THREE.OctahedronGeometry(0.068, 1), melonG = place(ball(0.2, 10, 7), 0, 0, 0, 0, 0, PI / 2, 1, 1.25, 1), melon = mat('melon', 0x2f6b2c, { map: 'melon', shine: 0.6 });
  const powderG = lathe([[0.27, 0], [0.2, 0.09], [0.1, 0.26], [0.02, 0.38], [0, 0.385]], 11), powders = [0xe0a010, 0xc3271a, 0x7a3d1c, 0xf0c531, 0x5d7a2a, 0xd9601a].map((c, i) => mat(`powder${i}`, c, { shine: 0 }));
  const sackG = lathe([[0, 0], [0.24, 0], [0.31, 0.12], [0.29, 0.34], [0.24, 0.44], [0.3, 0.5], [0.31, 0.47], [0.25, 0.42], [0, 0.42]], 9);
  const pots = [lathe([[0, 0], [0.12, 0], [0.25, 0.14], [0.24, 0.27], [0.11, 0.38], [0.11, 0.43], [0.17, 0.48], [0.13, 0.46], [0, 0.4]], 11), lathe([[0, 0], [0.12, 0], [0.09, 0.04], [0.17, 0.16], [0.18, 0.3], [0.08, 0.46], [0.07, 0.62], [0.13, 0.68], [0.09, 0.66], [0, 0.6]], 10)];
  const bandG = mat('band', 0xf4dfb0), bandRing = place(ring(0.235, 0.014, 4, 14), 0, 0.27, 0, PI / 2);
  const bangleG = place(cyl(0.085, 0.085, 0.62, 12), 0, 0, 0, 0, 0, PI / 2), bangles = mat('bangles', 0xe0274f, { map: 'bangles', shine: 0.75, glow: 0.2 }), rodG = place(cyl(0.02, 0.02, 1.5, 5), 0, 0, 0, 0, 0, PI / 2);
  const wokG = lathe([[0, 0], [0.18, 0.02], [0.34, 0.14], [0.38, 0.2], [0.35, 0.19], [0.3, 0.12], [0, 0.1]], 18), samosaG = new THREE.ConeGeometry(0.085, 0.13, 3), fried = mat('fried', 0xd98f38, { shine: 0.45 }), oil = mat('oil', 0xd98a1c, { shine: 0.8 }), oilG = place(cyl(0.31, 0.31, 0.01, 16), 0, 0.14, 0);
  const stoveG = fuse(place(cyl(0.27, 0.31, 0.26, 14), 0, 0.13, 0), place(boxG(0.12, 0.05, 0.12), 0.25, 0.28, 0), place(boxG(0.12, 0.05, 0.12), -0.25, 0.28, 0)), fireG = place(cyl(0.22, 0.24, 0.07, 12), 0, 0.29, 0);
  const saree = boxG(0.5, 1.25, 0.05), foldG = boxG(0.5, 0.075, 0.4);

  // ---- Stalls ----
  const W = 3.5;
  const postG = cyl(0.035, 0.045, 1, 6, true);
  const topG = new THREE.BoxGeometry(W, 0.035, 2.35, 8, 1, 3);
  for (let i = 0, p = topG.attributes.position; i < p.count; i++) {
    const x = p.getX(i) / W + 0.5, z = p.getZ(i) / 2.35 + 0.5;
    p.setY(i, p.getY(i) - Math.sin(x * PI * 2) ** 2 * 0.07 - Math.sin(z * PI) * 0.1);
  }
  topG.computeVertexNormals();
  const edge = new THREE.Shape().moveTo(-W / 2, 0);
  for (let i = 0; i < 16; i++) { const x = -W / 2 + (i * W) / 16, w = W / 16; edge.lineTo(x, -0.16); edge.quadraticCurveTo(x + w / 2, -0.32, x + w, -0.16); }
  edge.lineTo(W / 2, 0);
  const frillG = new THREE.ExtrudeGeometry(edge, { depth: 0.025, bevelEnabled: false, curveSegments: 2 });
  for (let i = 0, p = frillG.attributes.position, u = frillG.attributes.uv; i < p.count; i++) u.setXY(i, p.getX(i) / W + 0.5, 0.3);
  const plankG = boxG(W - 0.2, 0.05, 0.66), lowG = boxG(W - 0.2, 0.6, 0.6), highG = boxG(W - 0.2, 0.9, 0.55), skirtG = boxG(0.82, 0.5, 0.02);
  const crateParts = [];
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) crateParts.push(place(boxG(0.62, 0.09, 0.025), 0, 0.06 + k * 0.12, s * 0.2), place(boxG(0.025, 0.09, 0.4), s * 0.3, 0.06 + k * 0.12, 0));
  const crateG = fuse(...crateParts, place(boxG(0.6, 0.03, 0.4), 0, 0.02, 0));
  const lanternG = lathe([[0.05, -0.2], [0.13, -0.17], [0.19, -0.07], [0.2, 0.02], [0.17, 0.12], [0.06, 0.2]], 9), capG = fuse(place(cyl(0.05, 0.08, 0.05, 6), 0, 0.21, 0), place(cyl(0.07, 0.05, 0.04, 6), 0, -0.21, 0), place(cyl(0.006, 0.006, 0.3, 3), 0, 0.37, 0), place(cyl(0.012, 0.03, 0.16, 5), 0, -0.3, 0));
  const bulbG = place(ball(0.055, 6, 3), 0, 0, 0, 0, 0, 0, 1, 1.25, 1), shadeG = fuse(place(cyl(0.05, 0.17, 0.11, 12, true), 0, 0.06, 0), place(cyl(0.008, 0.008, 0.3, 3), 0, 0.25, 0));
  const names = Object.keys(bodies);
  const kinds = {
    fruit(put) { const f = ['orange', 'apple', 'mango', 'guava', 'lime', 'coconut'], o = Math.floor(rnd(0, 6)); for (let k = 0; k < 5; k++) { heap(put, f[(k + o) % 6], -1.32 + k * 0.66, 0.65, 0.55); if (k < 4) heap(put, f[(k + o + 3) % 6], -1 + k * 0.66, 0.95, 0); }
      for (let k = 0; k < 4; k++) put(bananaG, goods.mango[1], -1.2 + k * 0.8, 2.02, 0.85, { ry: rnd(-0.4, 0.4), s: 1.25 }); for (let k = 0; k < 3; k++) put(melonG, melon, 0.75 + k * 0.4, k === 1 ? 0.5 : 0.2, 1.12, { ry: rnd(-0.4, 0.4) }); },
    veg(put) { const f = ['tomato', 'brinjal', 'onion', 'carrot', 'potato', 'chilli', 'lime'], o = Math.floor(rnd(0, 7)); for (let k = 0; k < 5; k++) { heap(put, f[(k + o) % 7], -1.32 + k * 0.66, 0.65, 0.55); if (k === 1) put(bushG, greens, -1 + k * 0.66, 0.75, 0, { s: [2, 1.3, 1.5] }); else if (k < 4) heap(put, f[(k + o + 4) % 7], -1 + k * 0.66, 0.95, 0); }
      put(crateG, wood, -1.1, 0, 1.12); for (let k = 0; k < 4; k++) put(bushG, greens, -1.28 + k * 0.13, 0.12, 1.12, { ry: k, s: 0.9 }); },
    flower(put) { for (let k = 0; k < 5; k++) { put(bowlG, basket, -1.32 + k * 0.66, 0.65, 0.55); put(moundG, flowers[k % 4], -1.32 + k * 0.66, 0.65, 0.55, { s: [1, 1.5, 1] }); for (let j = 0; j < 12; j++) { const a = j * 2.4, d = 0.07 * Math.sqrt(j); put(budG, flowers[k % 4], -1.32 + k * 0.66 + Math.cos(a) * d, 1.07 - d * d * 2.6, 0.55 + Math.sin(a) * d, { rx: a, tint: rnd(0.8, 1), near: true, shade: false }); } }
      for (let k = 0; k < 9; k++) for (let j = 0; j < 7; j++) put(budG, flowers[(k + (j % 4 === 3 ? 1 : 0)) % 4], -1.5 + k * 0.375, 2.05 - j * 0.11, 0.92, { rx: j, tint: rnd(0.85, 1), near: true, shade: false }); },
    spice(put) { for (let k = 0; k < 5; k++) { put(bowlG, brass, -1.32 + k * 0.66, 0.65, 0.55); put(powderG, powders[k], -1.32 + k * 0.66, 0.8, 0.55); if (k < 4) { put(bowlG, brass, -1 + k * 0.66, 0.95, 0); put(powderG, powders[(k + 3) % 6], -1 + k * 0.66, 1.1, 0); } }
      for (let k = 0; k < 3; k++) { put(sackG, jute, -1.2 + k * 0.68, 0, 1.15); put(powderG, powders[(k * 2 + 1) % 6], -1.2 + k * 0.68, 0.42, 1.15, { s: [1, 0.55, 1] }); }
      for (let k = 0; k < 7; k++) for (let j = 0; j < 5; j++) put(coneG, goods.chilli[1], -1.4 + k * 0.46 + (j % 2) * 0.05, 2 - j * 0.09, 0.9, { rx: 1.1, ry: j * 2, s: 0.7, near: true, shade: false }); },
    bangle(put) { for (let r = 0; r < 4; r++) { put(rodG, brass, -0.8, 0.8 + r * 0.24, 0.6 - r * 0.14); put(rodG, brass, 0.8, 0.8 + r * 0.24, 0.6 - r * 0.14); for (const x of [-1.17, -0.5, 0.5, 1.17]) put(bangleG, bangles, x, 0.8 + r * 0.24, 0.6 - r * 0.14, { rx: rnd(0, 6), s: [rnd(0.8, 1), 1, 1] }); }
      for (let k = 0; k < 5; k++) put(saree, saris[k % 3], -1.4 + k * 0.7, 1.85, 0.92, { s: [0.5, 0.35, 0.5] }); },
    pots(put) { for (let k = 0; k < 6; k++) { const m = k % 3 === 2 ? brass : clay; put(pots[k % 2], m, -1.35 + k * 0.54, 0.65, 0.55, { s: rnd(0.8, 1), tint: rnd(0.8, 1) }); if (k % 2 === 0 && m === clay) put(bandRing, bandG, -1.35 + k * 0.54, 0.62, 0.55, { near: true }); put(pots[(k + 1) % 2], k % 2 ? brass : clay, -1.35 + k * 0.54, 0.95, 0, { s: rnd(0.8, 1), tint: rnd(0.8, 1) }); }
      for (let k = 0; k < 4; k++) put(pots[0], clay, -1.3 + k * 0.62, 0, 1.15, { s: rnd(0.95, 1.2), tint: rnd(0.75, 1) }); put(pots[0], brass, -0.98, 0.5, 1.15, { s: 0.85 }); },
    snack(put, who) { put(stoveG, iron, -0.9, 0.65, 0.5); put(fireG, flame, -0.9, 0.65, 0.5, { shade: false }); put(wokG, steel, -0.9, 0.98, 0.5); put(oilG, oil, -0.9, 0.98, 0.5); for (let k = 0; k < 7; k++) put(samosaG, fried, -0.9 + Math.cos(k * 0.9) * 0.18, 1.16, 0.5 + Math.sin(k * 0.9) * 0.18, { ry: k, near: true });
      for (const [x, z, y] of [[0.05, 0.55, 0.65], [0.8, 0.55, 0.65], [0.4, 0, 0.95], [1.2, 0, 0.95]]) { put(bowlG, steel, x, y, z, { s: 1.1 }); for (let k = 0; k < 14; k++) put(samosaG, fried, x + Math.cos(k * 2.4) * 0.06 * Math.sqrt(k), y + 0.38 - k * 0.015, z + Math.sin(k * 2.4) * 0.06 * Math.sqrt(k), { ry: k * 1.3, tint: rnd(0.8, 1), shade: false }); }
      vents.push([who, who.side * 3.25, 1.2, -0.9 * who.side, 0.5]); },
    cloth(put) { for (let k = 0; k < 5; k++) put(saree, saris[k % 3], -1.4 + k * 0.7, 1.55, 0.8, { ry: rnd(-0.2, 0.2), tint: rnd(0.8, 1) }); for (let k = 0; k < 5; k++) for (let j = 0; j < 4; j++) put(foldG, saris[(k + j) % 3], -1.32 + k * 0.66, 0.69 + j * 0.08, 0.55, { tint: rnd(0.75, 1), ry: rnd(-0.06, 0.06) }); },
  };
  const vents = []; // where steam starts: [actor, x, y, z offset, outward offset]
  const order = { '-1': ['fruit', 'snack', 'flower', null, 'pots', 'veg', 'cloth', 'spice', 'fruit', null, 'bangle', 'flower', 'veg'], 1: ['spice', 'veg', 'bangle', 'fruit', 'snack', 'pots', null, 'flower', 'veg', 'cloth', 'snack', null, 'fruit'] };
  for (const side of [-1, 1]) order[side].forEach((kind, i) => {
    const z = i * 4 - 36 + (side > 0 ? 1.3 : 0);
    const who = actor(z, { side }), put = pen(who, side * 3.3, 0, -side * PI / 2);
    if (!kind) { // a gap between stalls, full of clutter
      for (const [x, y, dz, ry] of [[-1.2, 0, 0.1, 0.2], [-1.15, 0.38, 0.1, -0.1], [-0.5, 0, -0.3, 0.5]]) put(crateG, wood, x, y, dz, { ry, s: 1.1 });
      for (let k = 0; k < 3; k++) put(sackG, jute, 0.9 + k * 0.4, 0, -0.5 + (k % 2) * 0.5, { s: 1.2 });
      for (let k = 0; k < 2; k++) heap(put, 'coconut', 0.7 + k * 0.7, 0, 0.75, 1.1);
      return;
    }
    const cover = canopies[(i * 3 + (side > 0 ? 1 : 0)) % 4];
    for (const x of [-1.68, 1.68]) { put(postG, bamboo, x, 1.15, 0.85, { s: [1, 2.3, 1] }); put(postG, bamboo, x, 1.35, -0.85, { s: [1, 2.7, 1] }); }
    put(topG, cover, 0, 2.52, 0.1, { rx: 0.2 });
    put(frillG, cover, 0, 2.3, 1.25);
    put(lowG, wood, 0, 0.3, 0.55); put(plankG, wood, 0, 0.62, 0.55, { tint: 0.8 }); put(highG, wood, 0, 0.45, 0); put(plankG, wood, 0, 0.92, 0, { tint: 0.8 });
    for (let k = 0; k < 4; k++) put(skirtG, saris[(i + (k % 2)) % 3], -1.24 + k * 0.826, 0.36, 0.87);
    kinds[kind](put, who);
    const seller = pen(actor(z, { side, hop: 0.03, crowd: true }), side * 3.3, 0, -side * PI / 2);
    person(seller, names[(i + (side > 0 ? 2 : 0)) % 5], kind === 'cloth' ? 0.35 : rnd(-0.5, 0.5), 0.78, -0.62, i % 2 ? { hat: i % 3 } : { scarf: i % 3 });
    for (const x of [-0.85, 0.85]) { put(shadeG, iron, x, 1.98, 0.35, { shade: false }); put(bulbG, bulbs[0], x, 1.96, 0.35, { s: 1.3, shade: false }); }
    for (const x of i % 2 ? [-1.55, 1.55] : [0]) { const l = pen(who, side * 3.3, 0, -side * PI / 2); l(lanternG, lamps[(i + (x > 0 ? 1 : 0)) % 3], x, 1.82, 1.32, { shade: false }); l(capG, dark, x, 1.82, 1.32, { shade: false }); }
    for (let k = 0; k <= 9; k++) put(bulbG, bulbs[k % 4], -W / 2 + k * W / 9, 2.36, 1.3, { s: 0.6, near: true, shade: false });
  });

  // ---- Strings across the lane, cables and poles ----
  const sag = (k) => 4.15 - Math.sin(k * PI) * 0.75;
  const wireG = tube(Array.from({ length: 9 }, (_, k) => [-4.7 + k * 1.175, sag(k / 8), 0]), 0.014, 8, 3);
  const flagG = new THREE.ExtrudeGeometry(new THREE.Shape([V2(-0.17, 0), V2(0, -0.34), V2(0.17, 0)]), { depth: 0.012, bevelEnabled: false });
  for (let i = 0; i < 13; i++) {
    const put = pen(actor(i * 4 - 35, {}), 0, 0, 0);
    put(wireG, cable, 0, 0, 0, { rz: i % 2 ? 0.05 : -0.05, shade: false });
    for (let k = 1; k < 16; k++) {
      const x = -4.7 + (k / 16) * 9.4, y = sag(k / 16) + x * (i % 2 ? 0.05 : -0.05);
      if (i % 2) { put(bulbG, bulbs[k % 4], x, y - 0.07, 0, { s: 1.25, shade: false }); if (k === 5 || k === 11) { put(lanternG, lamps[k % 3], x, y - 0.55, 0, { s: 1.35, shade: false }); put(capG, dark, x, y - 0.55, 0, { s: 1.35, shade: false }); } }
      else put(flagG, [...powders.slice(0, 2), flowers[1], leaf][k % 4], x, y, 0, { ry: rnd(-0.3, 0.3), s: 1.2, shade: false });
    }
  }
  const poleG = fuse(place(cyl(0.07, 0.1, 6.4, 8), 0, 3.2, 0), place(boxG(1.3, 0.09, 0.09), 0, 5.9, 0), place(boxG(1, 0.09, 0.09), 0, 5.5, 0), place(boxG(0.36, 0.5, 0.3), 0.25, 4.9, 0));
  const longCable = tube([[0, 5.9, 0], [0.05, 5.45, -6.5], [0, 5.9, -13]], 0.018, 10, 3);
  for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
    const put = pen(actor(i * 13 - 32 + side * 2, { side }), side * 4.45, 0, 0);
    put(poleG, iron, 0, 0, 0);
    for (const x of [-0.55, -0.2, 0.2, 0.55]) put(longCable, cable, x, x * 0.3, 0, { shade: false });
  }

  // ---- Shoppers, a cow, a dog and a cycle ----
  const lane = (x, z, speed, ry, spec) => { const who = actor(z, { side: Math.sign(x), speed, hop: 0.07, crowd: true, live: true, x }); person(pen(who, x, 0, ry, others), ...spec); };
  for (let i = 0; i < 9; i++) lane(-1.6 + (i % 2) * 0.2, i * 5.7 - 35, 1.6, PI, [names[i % 5], 0, 0, 0, i % 3 ? { bag: i % 3, scarf: (i + 1) % 3 } : { hat: i % 2, bag: 1 }]);
  for (let i = 0; i < 8; i++) if (i !== 5) lane(1.65 - (i % 2) * 0.2, i * 6.4 - 34, -0.9, 0, [names[(i * 2 + 1) % 5], 0, 0, 0, i % 2 ? { hat: i % 3 } : { bag: 2, scarf: i % 3 }]);
  const legs4 = (r, h, x, z) => [-1, 1].flatMap((a) => [-1, 1].map((b) => place(cyl(r, r * 0.75, h, 8), a * x, h / 2, b * z)));
  const cow = pen(actor(order[-1].indexOf(null) * 4 - 36, { side: -1, hop: 0.012, x: -2.7 }), -2.7, 0, PI / 2 - 0.5, others, 1.05);
  cow(fuse(place(ball(0.4, 16, 12), 0, 0.92, 0, 0, 0, 0, 0.95, 0.95, 1.65), place(ball(0.25, 12, 8), 0, 1.24, 0.28), ...legs4(0.085, 0.65, 0.22, 0.42), place(cyl(0.17, 0.27, 0.5, 10), 0, 1.2, 0.68, 0.8), place(ball(0.2, 12, 10), 0, 1.42, 0.88, 0.5, 0, 0, 0.9, 0.9, 1.4),
    place(ball(0.1, 8, 6), -0.25, 1.45, 0.75, 0, 0, 0.3, 1.5, 0.5, 0.8), place(ball(0.1, 8, 6), 0.25, 1.45, 0.75, 0, 0, -0.3, 1.5, 0.5, 0.8), tube([[0, 1.15, -0.62], [0.05, 0.95, -0.78], [0.08, 0.5, -0.76]], 0.025)), mat('cow', 0xf3e6d2));
  cow(fuse(place(ball(0.13, 10, 8), 0, 1.31, 1.08, 0.3, 0, 0, 1.05, 0.85, 0.8), place(ball(0.12, 8, 6), 0, 0.6, -0.2)), mat('muzzle', 0xe0a090));
  cow(fuse(place(ball(0.3, 10, 8), 0.16, 0.98, -0.2, 0, 0, 0, 0.85, 1, 1.2), place(ball(0.2, 10, 8), -0.22, 1, 0.3, 0, 0, 0, 0.85, 1.1, 1), place(ball(0.07, 6, 5), 0.08, 0.46, -0.76, 0, 0, 0, 1, 1.8, 1)), mat('patch', 0x8a5230));
  cow(fuse(...[-1, 1].flatMap((s) => [place(ball(0.03, 6, 5), s * 0.165, 1.47, 0.96), place(ball(0.018, 5, 4), s * 0.05, 1.33, 1.18), ...[-1, 1].map((b) => place(cyl(0.075, 0.085, 0.08, 8), s * 0.22, 0.04, b * 0.42))])), dark);
  cow(fuse(...[-1, 1].map((s) => tube([[s * 0.1, 1.57, 0.78], [s * 0.22, 1.7, 0.76], [s * 0.2, 1.87, 0.8]], 0.03, 6))), brass);
  cow(place(ring(0.25, 0.055, 6, 16), 0, 1.16, 0.66, 0.75), marigold);
  const pup = actor(1.25, { pinned: true, hop: 0.06, dog: true, live: true, x: -0.95 }), dog = pen(pup, -0.95, 0, PI, others, 0.85);
  dog(fuse(place(ball(0.17, 12, 8), 0, 0.42, 0, 0, 0, 0, 0.9, 0.9, 1.75), ...legs4(0.04, 0.34, 0.09, 0.19), place(ball(0.15, 12, 10), 0, 0.68, 0.3), place(ball(0.08, 8, 6), 0, 0.63, 0.44, 0, 0, 0, 0.9, 0.8, 1.2), tube([[0, 0.5, -0.27], [0, 0.65, -0.4], [0, 0.8, -0.34]], 0.03)), mat('dog', 0xc98544));
  dog(fuse(place(ball(0.03, 6, 5), 0, 0.66, 0.54), ...[-1, 1].flatMap((s) => [place(ball(0.02, 5, 4), s * 0.06, 0.72, 0.43), place(ball(0.06, 7, 5), s * 0.13, 0.72, 0.26, 0, 0, s * 0.4, 0.5, 1.4, 0.9)])), dark);
  dog(place(ring(0.12, 0.022, 5, 12), 0, 0.56, 0.24, 1), saris[0]);
  const cycler = actor(5 * 6.4 - 34, { side: 1, speed: -0.9, live: true, x: 1.5 }), cycle = pen(cycler, 1.5, 0, 0, others);
  cycle(fuse(...[-0.52, 0.52].flatMap((z) => [place(ring(0.32, 0.028, 6, 22), 0, 0.34, z, 0, PI / 2)])), dark);
  const spokes = [-0.52, 0.52].flatMap((z) => Array.from({ length: 6 }, (_, k) => place(cyl(0.005, 0.005, 0.62, 3, true), 0, 0.34, z, (k * PI) / 6)));
  cycle(fuse(...spokes, tube([[-0.24, 0.98, 0.3], [0, 0.95, 0.42], [0.24, 0.98, 0.3]], 0.018)), steel);
  cycle(fuse(...[[[0, 0.34, 0.52], [0, 0.62, 0.45], [0, 0.95, 0.4]], [[0, 0.75, 0.42], [0, 0.72, 0.1], [0, 0.72, -0.18]], [[0, 0.7, 0.42], [0, 0.5, 0.2], [0, 0.3, 0]], [[0, 0.3, 0], [0, 0.55, -0.12], [0, 0.82, -0.2]], [[0, 0.34, -0.52], [0, 0.32, -0.25], [0, 0.3, 0]], [[0, 0.34, -0.52], [0, 0.52, -0.35], [0, 0.72, -0.18]]].map((p) => tube(p, 0.022, 5))), mat('cycle', 0x1f8f6a, { shine: 0.6 }));
  cycle(bowlG, basket, 0, 0.78, 0.62, { s: 0.75 }); cycle(moundG, marigold, 0, 0.8, 0.62, { s: 0.75 });
  person(cycle, 'pepper', 0, 0.72, -0.2, { hat: 1 });

  // ---- The cart. Spud stands behind it. ----
  const cart = group();
  rider.add(cart);
  const part = (g, m, x, y, z) => mesh(cart, g, m, x, y, z);
  const red = mat('cartred', 0xb3282d, { shine: 0.5 }), panel = mat('cartpanel', 0x0f6f6c, { map: 'cart', shine: 0.4, glow: 0.15 }), glass = mat('glass', 0xcfe8f0, { opacity: 0.22, shine: 0.9 });
  const CZ = -0.85;
  part(boxG(1.16, 0.44, 1.5), panel, 0, 0.62, CZ);
  part(fuse(place(boxG(1.34, 0.07, 1.7), 0, 0.87, CZ), place(boxG(1.24, 0.06, 1.58), 0, 0.4, CZ), ...[-1, 1].map((s) => tube([[s * 0.5, 0.85, CZ + 0.8], [s * 0.5, 0.86, 0.15], [s * 0.46, 0.9, 0.42]], 0.03, 8, 7))), wood);
  part(fuse(...[-1, 1].flatMap((s) => [-1, 1].map((b) => place(cyl(0.028, 0.028, 1.15, 8), s * 0.6, 1.45, CZ + b * 0.76))), place(cyl(0.028, 0.028, 1, 8), 0, 0.9, 0.42, 0, 0, PI / 2)), brass);
  const coverG = place(topG.clone(), 0, 0, 0, 0, 0, 0, 0.47, 1, 0.86);
  part(coverG, canopies[0], 0, 2.12, CZ);
  const frills = [place(frillG.clone(), 0, 0, 1.01, 0, 0, 0, 0.47, 0.8, 1), place(frillG.clone(), 0, 0, -1.03, 0, 0, 0, 0.47, 0.8, 1), ...[-1, 1].map((s) => place(frillG.clone(), s * 0.82, 0, 0, 0, PI / 2, 0, 0.577, 0.8, 1))];
  part(fuse(...frills), canopies[0], 0, 2.12, CZ);
  const wheel = () => fuse(ring(0.33, 0.035, 8, 28), place(cyl(0.07, 0.07, 0.12, 10), 0, 0, 0, PI / 2), ...Array.from({ length: 6 }, (_, k) => place(boxG(0.03, 0.62, 0.03), 0, 0, 0, 0, 0, (k * PI) / 6))).rotateY(PI / 2);
  const wheelG = wheel();
  const wheels = [[-0.68, CZ - 0.5], [0.68, CZ - 0.5], [-0.68, CZ + 0.5], [0.68, CZ + 0.5]].map(([x, z]) => part(wheelG, red, x, 0.36, z));
  // The goods on the cart: a snack case, a stove, a chai kettle, jars and fruit.
  part(boxG(0.62, 0.42, 0.52), glass, -0.25, 1.12, CZ - 0.45).castShadow = false;
  part(fuse(...[-1, 1].flatMap((a) => [-1, 1].map((b) => place(boxG(0.025, 0.44, 0.025), -0.25 + a * 0.31, 1.12, CZ - 0.45 + b * 0.26))), place(boxG(0.66, 0.03, 0.56), -0.25, 1.35, CZ - 0.45), place(boxG(0.6, 0.015, 0.5), -0.25, 1.11, CZ - 0.45)), red);
  const pile = [];
  for (let k = 0; k < 24; k++) pile.push(place(samosaG.clone(), -0.45 + (k % 4) * 0.13, (k < 12 ? 0.97 : 1.18), CZ - 0.62 + (Math.floor(k / 4) % 3) * 0.16, 0, k, 0));
  for (let k = 0; k < 9; k++) pile.push(place(samosaG.clone(), 0.3 + Math.cos(k * 2.4) * 0.05 * Math.sqrt(k), 1.12 - k * 0.012, CZ + 0.45 + Math.sin(k * 2.4) * 0.05 * Math.sqrt(k), 0, k, 0));
  part(fuse(...pile), fried);
  part(fuse(place(bowlG.clone(), 0.3, 0.9, CZ + 0.45, 0, 0, 0, 0.8), place(wokG.clone(), 0.32, 1.1, CZ - 0.4, 0, 0, 0, 0.75)), steel);
  part(place(stoveG.clone(), 0.32, 0.9, CZ - 0.4, 0, 0, 0, 0.75, 0.6, 0.75), iron); part(place(fireG.clone(), 0.32, 0.88, CZ - 0.4, 0, 0, 0, 0.75), flame).castShadow = false;
  part(fuse(place(pots[0].clone(), -0.32, 0.9, CZ + 0.3, 0, 0, 0, 0.8), tube([[-0.2, 1.02, CZ + 0.3], [-0.06, 1.08, CZ + 0.3], [-0.02, 1.2, CZ + 0.3]], 0.025, 6), place(ring(0.13, 0.014, 5, 12, PI), -0.32, 1.27, CZ + 0.3)), brass);
  for (let k = 0; k < 3; k++) part(place(cyl(0.06, 0.05, 0.15, 10), -0.5 + k * 0.15, 0.98, CZ + 0.66), oil);
  const string = [];
  for (let k = 0; k <= 9; k++) for (const z of [-1.04, 1.06]) string.push(place(bulbG.clone(), -0.8 + k * 0.178, 1.86, CZ + z, 0, 0, 0, 0.62));
  part(fuse(...string), bulbs[0]).castShadow = false;
  const hung = [-0.72, 0.72].map((x) => { const g = group(); mesh(g, place(lanternG.clone(), 0, -0.4, 0, 0, 0, 0, 0.75), lamps[0]).castShadow = false; mesh(g, place(capG.clone(), 0, -0.4, 0, 0, 0, 0, 0.75), dark); g.position.set(x, 1.98, CZ - 1.02); cart.add(g); return g; });
  const bell = group();
  bell.position.set(0.62, 1.86, CZ + 0.98);
  mesh(bell, lathe([[0.03, 0], [0.07, -0.03], [0.09, -0.13], [0.15, -0.2], [0.13, -0.2], [0, -0.06]], 16), brass); mesh(bell, ball(0.035), dark, 0, -0.21, 0);
  cart.add(bell);
  const snack = mesh(rider, place(samosaG.clone(), 0, 0, 0, 0, 0, 0, 1.3), fried);
  snack.visible = false;

  // ---- Steam and petals ----
  const PUFFS = 7, sources = vents.length + 1;
  const smoke = new THREE.InstancedMesh(ball(0.2, 8, 6), steam, PUFFS * sources);
  const petals = new THREE.InstancedMesh(place(ball(0.05, 6, 4), 0, 0, 0, 0, 0, 0, 1, 0.3, 1), marigold, 60);
  smoke.frustumCulled = petals.frustumCulled = petals.visible = false;
  world.add(smoke, petals);

  // ---- Giant household objects ----
  const giant = (z, side, build) => { const g = group(); build(g); g.position.x = side * 3.9; props.add(g); gaps.push([g, z, side]); };
  const gaps = [], chai = mat('chai', 0xb8713a, { shine: 0.6 });
  giant(-24, -1, (g) => { mesh(g, cyl(0.95, 0.7, 2.7, 24, true), glass, 0, 1.4, 0); mesh(g, cyl(0.88, 0.68, 2, 24), chai, 0, 1.1, 0); mesh(g, place(ring(0.95, 0.05, 8, 28), 0, 2.75, 0, PI / 2), steel); });
  giant(-10.7, 1, (g) => { mesh(g, cyl(1.15, 1.15, 0.9, 32), steel, 0, 0.45, 0); for (let k = 0; k < 6; k++) mesh(g, place(powderG.clone(), Math.cos(k * 1.047) * 0.7, 0.9, Math.sin(k * 1.047) * 0.7, 0, 0, 0, 1.15), powders[k]); mesh(g, tube([[0, 0.9, 0], [0.3, 2, 0.1], [0.4, 3.2, 0.1]], 0.07, 10, 8), brass); });
  giant(0, -1, (g) => { box(g, 1.5, 2.6, 0.8, red, 0, 1.3, 0); box(g, 1.52, 1.4, 0.82, mat('label', 0xf6b92f), 0, 1.4, 0); mesh(g, cyl(0.07, 0.07, 3, 8), bamboo, 1, 1.5, 0.3).rotation.z = -0.2; mesh(g, ball(0.16, 12, 10), flowers[1], 1.3, 3, 0.3); });

  // Warm light from the stalls. The lamps tell if it is night.
  const glows = [[-2, 2.1, -3], [2, 2.1, -7.5], [0, 1.9, 1.4]].map((p, i) => { const l = new THREE.PointLight(i === 1 ? 0xff9a50 : 0xffb35a, 0, 11, 1.6); l.position.set(...p); world.add(l); return l; });

  // ---- Build the instanced sets ----
  const color = new THREE.Color();
  const always = new Set([topG, frillG, lanternG, wireG, poleG, tankG, balconyG]); // large shapes show at each distance
  const drawn = [...sets.values()].map(({ geometry, material, near, shade, parent, list }) => {
    const m = new THREE.InstancedMesh(geometry, material, list.length);
    m.setColorAt(0, color.setScalar(1));
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; m.castShadow = shade; m.receiveShadow = true;
    parent.add(m);
    const middle = !always.has(geometry) && (geometry.index ?? geometry.attributes.position).count > 110;
    return { m, near, middle, list };
  });

  let now = 0, rang = -99, cheered = -99, tossed = -99;
  function update({ time, moved, camera }) {
    now = time;
    const cheer = Math.max(0, 1 - (time - cheered) / 3), toss = time - tossed;
    const hidden = (side) => side && Math.abs(camera.x) > 2.2 && Math.sign(camera.x) === side;
    for (const a of actors) {
      a.now = a.pinned ? a.z : wrap(a.z - a.speed * time, moved, LENGTH, AHEAD);
      a.shown = !hidden(a.side);
      if (a.live && a.shown) { // nobody walks through the camera
        const t = Math.min(1, Math.max(0, (a.now - 0.4) / (camera.z - 0.4 || 1)));
        a.shown = Math.hypot(a.now - 0.4 - (camera.z - 0.4) * t, a.x - camera.x * t) > 0.75 || Math.hypot(camera.x, camera.z) < 3;
        a.shown &&= Math.hypot(a.now - camera.z, a.x - camera.x) > 2.3 || camera.y > 4;
      }
      a.middle = a.now > MIDDLE[0] && a.now < MIDDLE[1];
      a.close = a.now > NEAR[0] && a.now < NEAR[1];
      a.y = a.hop ? Math.abs(Math.sin(time * (a.live ? 7 : 3) + a.phase)) * (a.hop + (a.crowd ? cheer * 0.32 : 0)) : 0;
      if (a.dog && toss > 0.3 && toss < 1) a.y += Math.sin(((toss - 0.3) / 0.7) * PI) * 0.45;
    }
    for (const { m, near, middle, list } of drawn) {
      let n = 0;
      const to = m.instanceMatrix.array, tints = m.instanceColor.array;
      for (const { who, m: from, tint } of list) {
        if (!who.shown || (near && !who.close) || (middle && !who.middle)) continue;
        to.set(from, n * 16);
        to[n * 16 + 13] += who.y;
        to[n * 16 + 14] += who.now;
        tints.fill(tint, n * 3, n * 3 + 3);
        n++;
      }
      m.count = n;
      m.visible = n > 0;
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
    }
    floor.position.z = -16 + (moved % TILE);
    for (const w of wheels) w.rotation.x = -moved / 0.36;
    const ringing = Math.max(0, 1 - (time - rang) / 1.8);
    bell.rotation.x = Math.sin(time * 22) * 0.8 * ringing + Math.sin(time * 5) * 0.06;
    hung.forEach((g, i) => { g.rotation.x = Math.sin(time * 2.6 + i) * 0.12 + Math.sin(time * 16) * 0.3 * ringing; g.rotation.z = Math.sin(time * 1.9 + i) * 0.07; });
    let puffs = 0;
    for (let i = 0; i < sources; i++) for (let k = 0; k < PUFFS; k++) {
      const v = vents[i], age = (time * 0.38 + k / PUFFS + i * 0.31) % 1;
      if (v && !(v[0].shown && v[0].close)) continue;
      const [x, y, z] = v ? [v[1] - v[0].side * v[4], v[2], v[0].now + v[3]] : [0.32, 1.3, CZ - 0.4];
      const drift = v ? -v[0].side * 0.3 : 0.55; // the steam of the cart goes out below the cover
      smoke.setMatrixAt(puffs++, pose(matrix, x + age * drift + Math.sin(age * 6 + k) * 0.07, y + age * (v ? 1.5 : 1.1), z + age * 0.35, 0, 0, 0, Math.sin(Math.min(1, age * 1.05) * PI) ** 0.6 * (0.35 + age * 1.1)));
    }
    smoke.count = puffs;
    smoke.instanceMatrix.needsUpdate = true;
    petals.visible = time - cheered < 2.6;
    if (petals.visible) for (let k = 0; k < 60; k++) {
      const t = time - cheered, a = k * 2.4, v = 0.6 + (k % 7) * 0.28;
      petals.setMatrixAt(k, pose(matrix, Math.cos(a) * v * t, Math.max(0.03, 1.4 + (3 + (k % 5) * 0.5) * t - 2.3 * t * t), -0.3 + Math.sin(a) * v * t, t * 4 + k, k, t * 3));
      petals.instanceMatrix.needsUpdate = true;
    }
    snack.visible = toss >= 0 && toss < 0.72;
    if (snack.visible) { const t = toss / 0.72; snack.position.set(0.2 - t * 1.15, 1.15 + Math.sin(t * PI) * 1.2 - t * 0.2, -0.3 + t * 1.2); snack.rotation.set(t * 9, t * 5, 0); }
    for (const [g, z, side] of gaps) { g.position.z = wrap(z, moved, LENGTH, AHEAD); g.visible = !hidden(side); }
    const lit = bulbs[0].emissiveIntensity > 1;
    glows.forEach((l, i) => { l.intensity = lit ? [4.5, 4.5, 1.6][i] * (1 + Math.sin(time * 7 + i * 2) * 0.04) : 0; });
  }
  update({ time: 0, moved: 0, camera: new THREE.Vector3(0, 3, 6) });

  return {
    world, rider, others, props, update,
    seat: [0, 0.68, 0.72],
    wheels: [[-0.68, CZ + 0.5], [0.68, CZ + 0.5]],
    lamps: [[-0.72, 1.6, CZ - 1.05], [0.72, 1.6, CZ - 1.05]],
    labels: [['Spice Row', -3.2, 3, -7], ['Temple Tower', 0, 9, -39], ['Bangle Corner', 3.2, 3, -5], ['Snack Cart', 0, 2.3, CZ]],
    ground: { paved: true, y: 0, width: 4.7, length: 48 },
    base: 0x8b7d78, // the ground under all of it, so no view shows its edge
    sky: { day: 0xc48a86, night: 0x2a1c42, dayArt: 'sky-dusk', nightArt: 'sky-night' },
    views: {
      chase: { position: [0.75, 2.75, 5.4], target: [0, 1.15, -2], fov: 52 },
      side: { position: [6.6, 1.9, 0.4], target: [0, 1.05, -0.35], fov: 42 },
      low: { position: [2.6, 0.45, -0.9], target: [-0.1, 1.15, 0.1], fov: 58 },
      iso: { position: [5, 8.05, 6.3], target: [-2, 1.05, -0.7], fov: 30 },
    },
    actions: [
      { label: 'Ring bell', sound: 'call', run() { rang = now; } },
      { label: 'Cheer', sound: 'cheer', run() { cheered = now; } },
      { label: 'Toss a snack', sound: 'whistle', run() { tossed = now; } },
    ],
  };
}
