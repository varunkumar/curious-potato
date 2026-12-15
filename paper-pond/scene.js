// The 3D pond. This is the only file that imports Three.js.
import {
  AmbientLight, BufferGeometry, CanvasTexture, CircleGeometry, Color, DataTexture, DirectionalLight, DoubleSide, FloatType,
  Float32BufferAttribute, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, NearestFilter, PerspectiveCamera,
  PlaneGeometry, RedFormat, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, WebGLRenderer,
} from 'three';
import { PALETTES } from './palette.js';

const TAU = Math.PI * 2;
const RINGS = [ // petals of a flower: count, length, width, open tilt, closed tilt (radians above flat), pink at the tip
  { count: 8, length: 0.78, width: 0.3, open: 0.1, closed: 1.15, pink: 0.55 },
  { count: 7, length: 0.62, width: 0.27, open: 0.42, closed: 1.25, pink: 0.35 },
  { count: 6, length: 0.44, width: 0.22, open: 0.85, closed: 1.35, pink: 0.18 },
];
const PAPER = [0xe2674f, 0xf0d58a, 0x5f9fc2]; // coral, butter and sky blue paper
const DECOR = [[0.07, 0.1, 0.7], [0.36, 0.1, 0.55], [0.95, 0.46, 0.8], [0.62, 0.92, 0.7], [0.08, 0.9, 0.6], [0.93, 0.94, 0.55], [0.03, 0.42, 0.5]]; // still pads: x, y, size

// The water. It reflects a sky that is low and warm at the far side and higher and cooler near the viewer.
// The grid of heights gives the slope of the water. Crests that face the sun glow, and the sun leaves a column of sparkle.
const WATER = {
  glslVersion: '300 es',
  vertexShader: `out vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `precision highp float;
    uniform highp sampler2D tHeight;
    uniform float cells, time, sunX, aspect;
    uniform vec3 zenith, mid, horizon, sunColor, deep, shallow;
    in vec2 vUv;
    out vec4 color;
    float cell(vec2 i) { return texelFetch(tHeight, ivec2(clamp(i, vec2(0.0), vec2(cells - 1.0))), 0).r; }
    float height(vec2 uv) {
      vec2 p = uv * (cells - 1.0);
      vec2 i = floor(p);
      vec2 f = p - i;
      return mix(mix(cell(i), cell(i + vec2(1, 0)), f.x), mix(cell(i + vec2(0, 1)), cell(i + vec2(1, 1)), f.x), f.y);
    }
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    vec3 sky(vec2 s) {
      vec3 c = mix(horizon, mid, smoothstep(0.0, 0.42, s.y));
      c = mix(c, zenith, smoothstep(0.3, 1.1, s.y));
      float d = length(vec2((s.x - sunX) * aspect, s.y + 0.06));
      c += sunColor * (exp(-d * d * 7.0) * 0.6 + exp(-d * 2.2) * 0.3);
      return c;
    }
    void main() {
      vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
      vec2 world = uv * vec2(aspect, 1.0);
      float e = 1.0 / (cells - 1.0);
      float h = height(uv);
      vec2 grad = vec2(height(uv + vec2(e, 0)) - height(uv - vec2(e, 0)), height(uv + vec2(0, e)) - height(uv - vec2(0, e)));
      // Small waves that never stop, unless time stands still (reduced motion).
      vec2 drift = vec2(noise(world * 7.0 + vec2(time * 0.25, time * 0.15)), noise(world * 7.0 + vec2(5.2 - time * 0.2, 1.3 + time * 0.2))) - 0.5;
      vec3 n = normalize(vec3(-grad.x * 7.0 + drift.x * 0.05, grad.y * 7.0 + drift.y * 0.05, 1.0));
      vec2 toSun = normalize(vec2((sunX - uv.x) * aspect, 1.0 - uv.y + 0.4));
      float facing = dot(n.xy, toSun);

      vec3 body = mix(shallow, deep, smoothstep(0.0, 1.0, uv.y * 0.7 + length(uv - 0.5) * 0.5));
      vec3 reflected = sky(vec2(uv.x + n.x * 0.25, uv.y + n.y * 0.25));
      float fresnel = 0.3 + 0.3 * (1.0 - uv.y) + 0.4 * (1.0 - n.z);
      vec3 rgb = mix(body, reflected, clamp(fresnel, 0.0, 0.7));

      float column = exp(-pow((uv.x - sunX) * aspect * 6.5, 2.0)) * (0.15 + 0.85 * pow(1.0 - uv.y, 1.3));
      float dash = noise(vec2(world.x * 150.0, world.y * 480.0) + vec2(time * 0.7, -time * 0.5) + n.xy * 30.0); // short, flat flecks
      rgb += sunColor * column * (smoothstep(0.78, 0.94, dash) * 0.85 + 0.05);
      rgb += sunColor * max(facing, 0.0) * length(n.xy) * 1.1;            // a crest that faces the sun
      rgb -= vec3(0.05, 0.07, 0.08) * max(-facing, 0.0) * length(n.xy) * 2.0; // a crest that faces away
      rgb += vec3(0.05) * smoothstep(0.02, 0.2, abs(h));                // foam on a high wave

      float edge = smoothstep(0.35, 0.85, length((uv - 0.5) * vec2(0.9, 1.05)));
      rgb *= 1.0 - 0.4 * edge;                                          // the dark banks
      color = vec4(rgb, 1.0);
    }`,
};

function canvasTexture(size, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  paint(canvas.getContext('2d'), size);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

// A pad: dark green, a lighter center, pale veins that fork, a reddish rim and a few spots. The slit points along +x.
function padTexture() {
  return canvasTexture(256, (ctx, s) => {
    const c = s / 2;
    const fill = ctx.createRadialGradient(c * 0.9, c, 0, c, c, c);
    fill.addColorStop(0, '#7fae4e');
    fill.addColorStop(0.55, '#4f8c3d');
    fill.addColorStop(0.92, '#2f6a35');
    fill.addColorStop(1, '#5a4a2c');
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 260; i++) { // soft patches
      const x = Math.random() * s;
      const y = Math.random() * s;
      ctx.fillStyle = Math.random() < 0.5 ? 'rgb(190 220 120 / 0.07)' : 'rgb(10 50 30 / 0.09)';
      ctx.beginPath();
      ctx.arc(x, y, 3 + Math.random() * 12, 0, TAU);
      ctx.fill();
    }
    ctx.lineCap = 'round';
    for (let i = 0; i < 18; i++) { // veins, each with a few forks
      const a = 0.25 + (i / 18) * (TAU - 0.5) + (Math.random() - 0.5) * 0.12;
      const len = c * (0.86 + Math.random() * 0.08);
      ctx.strokeStyle = 'rgb(205 225 140 / 0.55)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.lineTo(c + Math.cos(a) * len, c + Math.sin(a) * len);
      ctx.stroke();
      ctx.lineWidth = 1;
      for (const t of [0.45, 0.65]) {
        for (const d of [-0.22, 0.22]) {
          ctx.beginPath();
          ctx.moveTo(c + Math.cos(a) * len * t, c + Math.sin(a) * len * t);
          ctx.lineTo(c + Math.cos(a + d) * len * (t + 0.28), c + Math.sin(a + d) * len * (t + 0.28));
          ctx.stroke();
        }
      }
    }
    ctx.fillStyle = 'rgb(240 250 235 / 0.35)'; // a drop of water or two
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(c + (Math.random() - 0.5) * c, c + (Math.random() - 0.5) * c, 2 + Math.random() * 3, 0, TAU);
      ctx.fill();
    }
  });
}

// A pad of unit radius: a wavy outline, a rim that lifts, and a thin slit along +x.
function padGeometry(seed) {
  const RINGS_N = 7;
  const SEGS = 44;
  const slit = 0.1;
  const position = [];
  const uv = [];
  const index = [];
  for (let r = 0; r <= RINGS_N; r++) {
    const t = r / RINGS_N;
    for (let k = 0; k <= SEGS; k++) {
      const a = slit / 2 + (k / SEGS) * (TAU - slit);
      const wob = 1 + 0.05 * Math.sin(3 * a + seed) + 0.035 * Math.sin(5 * a + seed * 2.3) + 0.02 * Math.sin(9 * a + seed * 4.1);
      const rad = t * wob;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      const ripple = 0.012 * Math.sin(7 * a + seed) * t; // the edge is a little wavy
      position.push(x, y, 0.5 * 0.1 * t ** 3 + ripple);
      uv.push(x * 0.5 + 0.5, y * 0.5 + 0.5);
    }
  }
  const row = SEGS + 1;
  for (let r = 0; r < RINGS_N; r++) {
    for (let k = 0; k < SEGS; k++) {
      const i = r * row + k;
      index.push(i, i + 1, i + row, i + 1, i + row + 1, i + row);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function blobTexture() {
  return canvasTexture(128, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgb(0 10 25 / 0.55)');
    g.addColorStop(0.6, 'rgb(0 10 25 / 0.2)');
    g.addColorStop(1, 'rgb(0 10 25 / 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
}

// Paper: a pale grain with some fibres, so the folds do not look like plastic.
function paperTexture() {
  return canvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1800; i++) {
      const v = 225 + Math.random() * 30;
      ctx.fillStyle = `rgb(${v} ${v} ${v} / 0.5)`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 3, 1);
    }
  });
}

// A paper boat of unit size. It points along +x. A hull with a flat floor and two raised ends, and a folded sail on the middle line.
function boatGeometry() {
  const rim = 0.4;
  const P = {
    bow: [1.3, 0, 0.72], stern: [-1.3, 0, 0.72],
    r1: [0.8, 0.46, rim], r2: [-0.8, 0.46, rim], l1: [0.8, -0.46, rim], l2: [-0.8, -0.46, rim],
    k1: [0.62, 0.17, 0], k2: [-0.62, 0.17, 0], k3: [-0.62, -0.17, 0], k4: [0.62, -0.17, 0],
    sa: [-0.75, 0.05, rim], sb: [0.75, 0.05, rim], sc: [-0.75, -0.05, rim], sd: [0.75, -0.05, rim],
    topA: [0, 0.3, 1.25], topB: [0, -0.3, 1.25],
  };
  const faces = [
    ['r1', 'r2', 'k2'], ['r1', 'k2', 'k1'], ['l1', 'k4', 'k3'], ['l1', 'k3', 'l2'], ['k1', 'k2', 'k3'], ['k1', 'k3', 'k4'],
    ['bow', 'r1', 'k1'], ['bow', 'k1', 'k4'], ['bow', 'k4', 'l1'], ['stern', 'k2', 'r2'], ['stern', 'k3', 'k2'], ['stern', 'l2', 'k3'], 
    ['sa', 'sb', 'topA'], ['sc', 'topB', 'sd'],
  ];
  const position = [];
  const colors = [];
  const uv = [];
  for (const face of faces) {
    const sail = face.some((n) => n.startsWith('s') && n.length === 2 || n.startsWith('top'));
    for (const name of face) {
      const [x, y, z] = P[name];
      position.push(x, y, z);
      const shade = sail ? 1.15 : 0.5 + 0.5 * Math.min(1, z / 0.4); // the floor is darker than the rim
      colors.push(shade, shade, shade);
      uv.push(x * 0.5 + 0.5, y * 0.5 + 0.5);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return geometry;
}

// One petal along +x with its tip curling up. Pale at the base, pink at the tip.
function petalGeometry({ length, width, pink }) {
  const steps = 8;
  const position = [];
  const colors = [];
  const index = [];
  const tip = new Color(1, 0.62 + (1 - pink) * 0.3, 0.74 + (1 - pink) * 0.2);
  const base = new Color(1, 0.96, 0.74);
  const white = new Color(1, 0.98, 0.96);
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    const half = width * Math.sin(Math.PI * Math.pow(s, 0.7)) * 0.5;
    const rise = 0.16 * length * s * s;
    const color = s < 0.4 ? base.clone().lerp(white, s / 0.4) : white.clone().lerp(tip, (s - 0.4) / 0.6);
    for (const side of [-1, 1]) {
      position.push(s * length, side * half, rise + half * 0.35);
      colors.push(color.r, color.g, color.b);
    }
  }
  for (let i = 0; i < steps; i++) index.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

export function createScene(canvas, { size, mood = 'set' }) {
  const palette = PALETTES[mood] ?? PALETTES.set;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false });
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 1, 10000); // it looks straight down, so the water fills the view
  const sun = new DirectionalLight(palette.light, 2.6);
  scene.add(sun, sun.target, new HemisphereLight(palette.sky, 0x1c3550, 1.7), new AmbientLight(0xffffff, 0.75));

  const heights = new DataTexture(new Float32Array(size * size), size, size, RedFormat, FloatType);
  heights.minFilter = NearestFilter;
  heights.magFilter = NearestFilter;
  heights.needsUpdate = true;
  const sunX = 0.3 + Math.random() * 0.4;
  const water = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({
    ...WATER,
    uniforms: {
      tHeight: { value: heights }, cells: { value: size }, time: { value: 0 }, sunX: { value: sunX }, aspect: { value: 1 },
      zenith: { value: new Color(...palette.zenith) }, mid: { value: new Color(...palette.mid) }, horizon: { value: new Color(...palette.horizon) },
      sunColor: { value: new Color(...palette.sun) }, deep: { value: new Color(...palette.deep) }, shallow: { value: new Color(...palette.shallow) },
    },
  }));
  scene.add(water);

  const textures = [padTexture(), blobTexture(), paperTexture()];
  const [padMap, blobMap, grain] = textures;
  const padMaterials = [0xffffff, 0xe8efc0, 0xf0d6b4].map((color) => new MeshStandardMaterial({ map: padMap, color, emissiveMap: padMap, emissive: 0xffffff, emissiveIntensity: 0.3, side: DoubleSide, roughness: 0.45 }));
  const blobMaterial = new MeshBasicMaterial({ map: blobMap, transparent: true, depthWrite: false });
  const stamen = new MeshStandardMaterial({ color: 0xf2c230, emissive: 0x8a5a00, emissiveIntensity: 0.5, roughness: 0.6 });
  const petalMaterial = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.5 });
  const geometries = {
    disc: new CircleGeometry(1, 48), pads: [1, 2.7, 4.4].map(padGeometry), blob: new PlaneGeometry(1, 1), hull: boatGeometry(), dot: new SphereGeometry(1, 8, 6),
    petals: RINGS.map(petalGeometry),
  };

  let boats = [];
  let lilies = [];
  let decor = [];
  const dispose = [];

  function clear() {
    for (const item of [...boats, ...lilies, ...decor]) scene.remove(item.node, item.blob);
    for (const item of dispose.splice(0)) item.dispose();
  }

  function fill(boatList, lilyList) {
    clear();
    boats = boatList.map((_, i) => {
      const material = new MeshStandardMaterial({ color: PAPER[i % PAPER.length], map: grain, vertexColors: true, flatShading: true, side: DoubleSide, roughness: 0.92 });
      dispose.push(material);
      const node = new Group(); // it tilts with the water
      const turn = new Group(); // it points where the boat points
      turn.add(new Mesh(geometries.hull, material));
      const blob = new Mesh(geometries.blob, blobMaterial);
      node.add(turn);
      scene.add(node, blob);
      return { node, turn, blob };
    });
    lilies = lilyList.map((_, i) => {
      const node = new Group();
      const pad = new Mesh(geometries.pads[i % 3], padMaterials[(i + 1) % 3]);
      pad.rotation.z = i * 1.7;
      pad.position.z = 0.04;
      const flower = new Group();
      flower.position.z = 0.1;
      const rings = RINGS.map((ring, r) => {
        const pivots = [];
        for (let p = 0; p < ring.count; p++) {
          const arm = new Group();
          arm.rotation.z = (p / ring.count) * TAU + r * 0.4 + i;
          const pivot = new Group();
          pivot.add(new Mesh(geometries.petals[r], petalMaterial));
          arm.add(pivot);
          flower.add(arm);
          pivots.push(pivot);
        }
        return pivots;
      });
      const heart = new Mesh(geometries.disc, stamen);
      heart.scale.setScalar(0.13);
      heart.position.z = 0.05;
      flower.add(heart);
      for (let s = 0; s < 12; s++) {
        const a = (s / 12) * TAU;
        const dot = new Mesh(geometries.dot, stamen);
        dot.scale.setScalar(0.028);
        dot.position.set(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.14);
        flower.add(dot);
      }
      const blob = new Mesh(geometries.blob, blobMaterial);
      blob.scale.set(2.5, 2.5, 1);
      blob.position.set(0, -0.2, 0.01);
      node.add(blob, pad, flower);
      scene.add(node);
      return { node, rings, flower };
    });
    decor = DECOR.map(([, , scale], i) => {
      const node = new Group();
      const pad = new Mesh(geometries.pads[(i + 1) % 3], padMaterials[i % 3]);
      pad.rotation.z = i * 2.3 + 1;
      pad.position.z = 0.04;
      const blob = new Mesh(geometries.blob, blobMaterial);
      blob.scale.set(2.5, 2.5, 1);
      blob.position.set(0, -0.2, 0.01);
      node.add(blob, pad);
      node.userData.scale = scale;
      scene.add(node);
      return { node };
    });
  }

  let width = 1;
  let height = 1;
  function resize(w, h) {
    width = w;
    height = h;
    renderer.setSize(w, h, false);
    const distance = h * 1.7;
    camera.fov = (2 * Math.atan(h / 2 / distance) * 180) / Math.PI;
    camera.aspect = w / h;
    camera.position.set(w / 2, h / 2, distance);
    camera.updateProjectionMatrix();
    water.scale.set(w, h, 1);
    water.position.set(w / 2, h / 2, 0);
    water.material.uniforms.aspect.value = w / h;
    sun.position.set(sunX * w, h * 1.4, h * 0.55); // low and far, at the top of the view
    sun.target.position.set(w / 2, h * 0.4, 0);
    DECOR.forEach(([sx, sy], i) => decor[i]?.node.position.set(sx * w, h - sy * h, 1));
    const unit = Math.min(w, h);
    decor.forEach(({ node }) => node.scale.setScalar(unit * 0.05 * node.userData.scale));
  }
  resize(canvas.clientWidth || 1, canvas.clientHeight || 1);
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));

  function render({ ripples, boats: boatList, lilies: lilyList, time = 0 }) {
    if (boats.length !== boatList.length || lilies.length !== lilyList.length) {
      fill(boatList, lilyList);
      resize(width, height);
    }
    heights.image.data.set(ripples.height);
    heights.needsUpdate = true;
    water.material.uniforms.time.value = time;
    boatList.forEach((b, i) => {
      const { node, turn, blob } = boats[i];
      const u = b.x / width;
      const v = b.y / height;
      const slope = ripples.slope(u, v);
      node.position.set(b.x, height - b.y, 2 + ripples.at(u, v) * b.r * 0.5);
      node.rotation.set(Math.max(-0.4, Math.min(0.4, slope.y * 7)), Math.max(-0.4, Math.min(0.4, slope.x * 7)), 0);
      node.scale.setScalar(b.r * 1.25);
      turn.rotation.z = -b.angle;
      blob.position.set(b.x + b.r * 0.15, height - b.y - b.r * 0.6, 1.2);
      blob.scale.set(b.r * 4.4, b.r * 2.8, 1);
    });
    lilyList.forEach((l, i) => {
      const { node, rings } = lilies[i];
      node.position.set(l.x, height - l.y, 1);
      node.scale.setScalar(l.r);
      rings.forEach((pivots, r) => {
        const { open, closed } = RINGS[r];
        const tilt = closed + (open - closed) * l.open;
        for (const pivot of pivots) pivot.rotation.y = -tilt;
      });
    });
    renderer.render(scene, camera);
  }

  return {
    resize,
    render,
    setPixelRatio: (ratio) => renderer.setPixelRatio(ratio),
    dispose() {
      clear();
      for (const t of textures) t.dispose();
      for (const m of padMaterials) m.dispose();
      for (const g of [geometries.disc, geometries.blob, geometries.hull, geometries.dot, ...geometries.pads, ...geometries.petals]) g.dispose();
      renderer.dispose();
      heights.dispose();
    },
  };
}
