// The 3D pond. This is the only file that imports Three.js.
import {
  AmbientLight, BufferGeometry, CanvasTexture, CircleGeometry, ConeGeometry, CylinderGeometry, Color, DataTexture, DirectionalLight, DoubleSide, FloatType,
  Float32BufferAttribute, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, NearestFilter, PerspectiveCamera,
  PlaneGeometry, RedFormat, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three';
import { PALETTES } from './palette.js';
import { NEAR_ZONE } from './boats.js';

const TAU = Math.PI * 2;
const RINGS = [ // petals of a flower: count, length, width, open tilt, closed tilt (radians above flat), pink at the tip
  { count: 8, length: 0.78, width: 0.3, open: 0.1, closed: 1.15, pink: 0.55 },
  { count: 7, length: 0.62, width: 0.27, open: 0.42, closed: 1.25, pink: 0.35 },
  { count: 6, length: 0.44, width: 0.22, open: 0.85, closed: 1.35, pink: 0.18 },
];
const PAPER = [0xe2674f, 0xf0d58a, 0x5f9fc2]; // coral, butter and sky blue paper
const DECOR = [[0.1, 0.93, 0.7], [0.4, 0.66, 0.55], [0.9, 0.8, 0.8], [0.66, 0.9, 0.7], [0.2, 0.74, 0.6], [0.82, 0.58, 0.55], [0.05, 0.52, 0.5], [0.58, 0.45, 0.6], [0.3, 0.38, 0.5], [0.78, 0.33, 0.55], [0.5, 0.25, 0.5], [0.13, 0.27, 0.45]]; // still pads: share of the screen width, share of the water on the screen (0 is the horizon), size

const REEDS = [[0.03, 0.95, 1.7], [0.97, 0.9, 1.8], [0.02, 0.72, 1.2], [0.98, 0.66, 1.3], [0.04, 0.5, 1], [0.95, 0.46, 1], [0.03, 0.33, 0.9], [0.97, 0.3, 0.9], [0.16, 0.2, 0.8], [0.86, 0.18, 0.8], [0.5, 0.14, 0.8], [0.32, 0.11, 0.7], [0.7, 0.1, 0.7]]; // x, y (as for the pads), size
const BUDS = [0, 2, 3, 5, 7, 9]; // the still pads that carry a closed bud

const PITCH = (22 * Math.PI) / 180; // the camera looks down at this angle, so the far water meets the sky
const FOV = 55;
const NEAR_NDC = -0.94; // where the near edge of the pond is on the screen (-1 is the bottom)
const FAR_NDC = 0.3; // where the far edge of the pond is on the screen
const SUN_HEIGHT = 0.07; // how high the sun is above the horizon

// The sky, as a function of the direction of a ray. The sun is a small disc with a glow.
const SKY = `uniform vec3 zenith, mid, horizon, sunColor, sunDir;
  vec3 skyColor(vec3 d) {
    float t = max(d.z, 0.0);
    vec3 c = mix(horizon, mid, smoothstep(0.0, 0.22, t));
    c = mix(c, zenith, smoothstep(0.12, 0.8, t));
    float s = max(dot(d, sunDir), 0.0);
    return c + sunColor * (pow(s, 900.0) * 4.0 + pow(s, 50.0) * 0.4 + pow(s, 6.0) * 0.1);
  }`;

// The sky behind the water: one quad that fills the view.
const BACKDROP = {
  glslVersion: '300 es',
  vertexShader: `uniform mat4 invProj, camWorld;
    out vec3 vDir;
    void main() {
      vec4 p = invProj * vec4(position.xy, 1.0, 1.0);
      vDir = mat3(camWorld) * (p.xyz / p.w);
      gl_Position = vec4(position.xy, 1.0, 1.0);
    }`,
  fragmentShader: `precision highp float;
    ${SKY}
    in vec3 vDir;
    out vec4 color;
    // A far shore of trees as a dark, hazy band on the horizon.
    void main() {
      vec3 d = normalize(vDir);
      float a = atan(d.x, d.y);
      float shore = 0.02 + 0.016 * sin(a * 5.0 + 1.3) + 0.01 * sin(a * 13.0 + 0.4) + 0.006 * sin(a * 37.0) + 0.004 * sin(a * 91.0 + 2.0);
      float mask = (1.0 - smoothstep(shore - 0.0015, shore, d.z)) * step(-0.05, d.z);
      vec3 trees = mix(horizon, vec3(0.04, 0.05, 0.09), 0.82);
      color = vec4(mix(skyColor(d), trees, mask), 1.0);
    }`,
};

// The water. It reflects the sky, and the grid of heights bends the reflection.
// A crest that faces the sun glows, and the sun leaves a path of sparkle.
const WATER = {
  glslVersion: '300 es',
  vertexShader: `out vec3 vWorld;
    out vec4 vClip;
    void main() {
      vec4 w = modelMatrix * vec4(position, 1.0);
      vWorld = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
      vClip = gl_Position;
    }`,
  fragmentShader: `precision highp float;
    uniform highp sampler2D tHeight;
    uniform vec2 cells;
    uniform float time;
    uniform vec2 pond;
    uniform float horizonRow;
    uniform vec3 deep, shallow, eye;
    ${SKY}
    in vec3 vWorld;
    in vec4 vClip;
    out vec4 color;
    float cell(vec2 i) { return texelFetch(tHeight, ivec2(clamp(i, vec2(0.0), cells - 1.0)), 0).r; }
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
    void main() {
      // The grid of heights covers the whole water on the screen, from the horizon down.
      vec2 ndc = vClip.xy / vClip.w;
      vec2 uv = vec2(ndc.x * 0.5 + 0.5, clamp((horizonRow - ndc.y) / (horizonRow + 1.0), 0.0, 1.0));
      float inside = smoothstep(0.0, 0.02, uv.y);
      vec2 e = 1.0 / (cells - 1.0);
      float h = height(uv) * inside;
      vec2 grad = vec2(height(uv + vec2(e.x, 0)) - height(uv - vec2(e.x, 0)), height(uv + vec2(0, e.y)) - height(uv - vec2(0, e.y))) * inside;
      vec3 V = normalize(eye - vWorld);
      // Small waves that never stop, unless time stands still (reduced motion).
      vec2 q = vWorld.xy / pond.x * 26.0;
      vec2 drift = vec2(noise(q + vec2(time * 0.3, time * 0.2)), noise(q * 1.3 + vec2(7.2 - time * 0.25, 1.3 + time * 0.3))) - 0.5;
      vec3 n = normalize(vec3(-grad.x * 9.0 + drift.x * 0.11, grad.y * 9.0 + drift.y * 0.11, 1.0));
      vec3 R = reflect(-V, n);
      R.z = abs(R.z);
      float c = max(dot(n, V), 0.0);
      float fresnel = clamp(0.04 + 0.96 * pow(1.0 - c, 5.0) + 0.12, 0.0, 1.0);
      vec3 body = mix(deep, shallow, 0.2 + 0.8 * (1.0 - c));
      vec3 rgb = mix(body, skyColor(R), fresnel);
      float glint = pow(max(dot(R, sunDir), 0.0), 140.0);
      rgb += sunColor * glint * 1.4 * smoothstep(0.35, 0.8, noise(q * 5.0 + time * 0.6));
      float facing = dot(n.xy, normalize(sunDir.xy));
      rgb += sunColor * max(facing, 0.0) * length(n.xy) * 0.9;
      rgb -= vec3(0.05, 0.07, 0.08) * max(-facing, 0.0) * length(n.xy) * 1.5;
      rgb += vec3(0.05) * smoothstep(0.02, 0.2, abs(h));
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

// A clump of reeds of unit height: bent blades, and a few tall stems for the brown cattail heads.
function reedGeometry(seed) {
  let state = seed * 9301 + 49297;
  const random = () => { state = (state * 9301 + 49297) % 233280; return state / 233280; };
  const positions = [];
  const colors = [];
  const indices = [];
  const blades = 11;
  for (let b = 0; b < blades; b++) {
    const angle = random() * Math.PI * 2;
    const reach = random() * 0.09;
    const bx = Math.cos(angle) * reach;
    const by = Math.sin(angle) * reach;
    const tall = b < 3;
    const top = tall ? 1.15 + random() * 0.25 : 0.55 + random() * 0.5;
    const lean = random() * Math.PI * 2;
    const bend = (tall ? 0.08 : 0.16) + random() * 0.14;
    const width = tall ? 0.012 : 0.03 + random() * 0.015;
    const side = [Math.cos(lean + Math.PI / 2), Math.sin(lean + Math.PI / 2)];
    const straw = random() < 0.2;
    const first = positions.length / 3;
    for (let k = 0; k <= 4; k++) {
      const t = k / 4;
      const cx = bx + Math.cos(lean) * bend * t * t;
      const cy = by + Math.sin(lean) * bend * t * t;
      const w = width * (1 - t * 0.85);
      for (const sign of [-1, 1]) {
        positions.push(cx + side[0] * w * sign, cy + side[1] * w * sign, top * t);
        const shade = 0.55 + t * 0.45;
        colors.push(...(straw ? [0.5 * shade, 0.45 * shade, 0.18 * shade] : [0.14 * shade, 0.26 * shade, 0.09 * shade]));
      }
      if (k > 0) {
        const i = first + k * 2;
        indices.push(i - 2, i - 1, i, i - 1, i + 1, i);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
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

export function createScene(canvas, { cols, rows, mood = 'set' }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false });
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 1, 1000);
  camera.up.set(0, 0, 1); // the world: x to the right, y to the far water, z up
  const sun = new DirectionalLight(0xffffff, 2.6);
  const hemisphere = new HemisphereLight(0xffffff, 0x1c3550, 1.7);
  scene.add(sun, sun.target, hemisphere, new AmbientLight(0xffffff, 0.75));

  const heights = new DataTexture(new Float32Array(cols * rows), cols, rows, RedFormat, FloatType);
  heights.minFilter = NearestFilter;
  heights.magFilter = NearestFilter;
  heights.needsUpdate = true;
  const sky = {
    zenith: { value: new Color() }, mid: { value: new Color() }, horizon: { value: new Color() }, sunColor: { value: new Color() },
    sunDir: { value: new Vector3(Math.random() * 0.8 - 0.4, 1, SUN_HEIGHT).normalize() },
  };
  const water = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({
    ...WATER,
    uniforms: {
      ...sky, tHeight: { value: heights }, cells: { value: [cols, rows] }, time: { value: 0 }, pond: { value: [1, 1] }, horizonRow: { value: 0.8 },
      deep: { value: new Color() }, shallow: { value: new Color() }, eye: { value: new Vector3() },
    },
  }));
  const backdrop = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    ...BACKDROP,
    uniforms: { ...sky, invProj: { value: camera.projectionMatrixInverse }, camWorld: { value: camera.matrixWorld } },
    depthTest: false,
    depthWrite: false,
  }));
  backdrop.renderOrder = -1;
  backdrop.frustumCulled = false;
  scene.add(backdrop, water);

  function setMood(name) {
    const palette = PALETTES[name] ?? PALETTES.set;
    for (const key of ['zenith', 'mid', 'horizon']) sky[key].value.setRGB(...palette[key]);
    sky.sunColor.value.setRGB(...palette.sun);
    water.material.uniforms.deep.value.setRGB(...palette.deep);
    water.material.uniforms.shallow.value.setRGB(...palette.shallow);
    sun.color.set(palette.light);
    hemisphere.color.set(palette.sky);
  }
  setMood(mood);

  const textures = [padTexture(), blobTexture(), paperTexture()];
  const [padMap, blobMap, grain] = textures;
  const padMaterials = [0xffffff, 0xe8efc0, 0xf0d6b4].map((color) => new MeshStandardMaterial({ map: padMap, color, emissiveMap: padMap, emissive: 0xffffff, emissiveIntensity: 0.3, side: DoubleSide, roughness: 0.45 }));
  const blobMaterial = new MeshBasicMaterial({ map: blobMap, transparent: true, depthWrite: false });
  const stamen = new MeshStandardMaterial({ color: 0xf2c230, emissive: 0x8a5a00, emissiveIntensity: 0.5, roughness: 0.6 });
  const petalMaterial = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.5 });
  const geometries = {
    disc: new CircleGeometry(1, 48), pads: [1, 2.7, 4.4].map(padGeometry), blob: new PlaneGeometry(1, 1), hull: boatGeometry(), dot: new SphereGeometry(1, 8, 6),
    petals: RINGS.map(petalGeometry), head: new CylinderGeometry(0.035, 0.035, 0.24, 8), bud: new ConeGeometry(0.11, 0.3, 10),
  };

  let boats = [];
  let lilies = [];
  let decor = [];
  let reeds = [];
  let buds = [];
  const dispose = [];

  function clear() {
    for (const item of [...boats, ...lilies, ...decor, ...reeds, ...buds]) scene.remove(item.node, item.blob);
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
    const reedMaterial = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.9 });
    const headMaterial = new MeshStandardMaterial({ color: 0x5a3320, roughness: 0.85 });
    dispose.push(reedMaterial, headMaterial);
    reeds = REEDS.map(([, , scale], i) => {
      const geometry = reedGeometry(i + 3);
      dispose.push(geometry);
      const node = new Group();
      node.add(new Mesh(geometry, reedMaterial));
      for (let h = 0; h < 2; h++) {
        const head = new Mesh(geometries.head, headMaterial);
        head.rotation.x = Math.PI / 2;
        head.position.set((h ? 0.05 : -0.04) + i * 0.002, h ? 0.03 : -0.02, 1.02 + h * 0.18);
        node.add(head);
      }
      node.userData.scale = scale;
      scene.add(node);
      return { node };
    });
    const budMaterial = new MeshStandardMaterial({ color: 0xf0a6bd, emissive: 0x7a2040, emissiveIntensity: 0.25, roughness: 0.55 });
    dispose.push(budMaterial);
    buds = BUDS.map((index) => {
      const node = new Group();
      const bud = new Mesh(geometries.bud, budMaterial);
      bud.rotation.x = Math.PI / 2;
      bud.position.set(0.15, 0.1, 0.3);
      node.add(bud);
      node.userData.pad = index;
      scene.add(node);
      return { node };
    });
  }

  let horizon = 0.8;
  let dNear = 1;
  let width = 1;
  let height = 1;
  let screen = { w: 1, h: 1 };
  const ndc = new Vector3();
  // The camera shows the near edge of the pond across the bottom of the screen.
  // The pond is as wide as the screen, up to a limit on wide screens, and it ends near the horizon.
  function resize(w, h) {
    screen = { w, h };
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const half = Math.tan((FOV * Math.PI) / 360); // tan of half the vertical view angle
    const aspect = Math.min(w / h, 0.75);
    const pw = Math.max(1, Math.min(w, h * 0.75)); // the world is in pixels
    const nearAngle = PITCH + Math.atan(-NEAR_NDC * half); // the angle below the horizon of the near edge
    const farAngle = PITCH - Math.atan(FAR_NDC * half);
    const depth = pw / (2 * half * aspect * 0.98); // distance along the view of the near edge
    const z = (depth * Math.sin(nearAngle)) / Math.cos(Math.atan(-NEAR_NDC * half));
    const near = z / Math.tan(nearAngle);
    const far = z / Math.tan(farAngle);
    const ph = far - near;
    camera.position.set(pw / 2, -near, z);
    camera.lookAt(pw / 2, -near + Math.cos(PITCH), z - Math.sin(PITCH));
    camera.near = z * 0.05;
    camera.far = z * 300;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    width = pw;
    height = ph;
    water.scale.set(pw * 200, pw * 200, 1);
    water.position.set(pw / 2, pw * 90, 0);
    water.material.uniforms.pond.value = [pw, ph];
    const light = sky.sunDir.value;
    sun.position.set(pw / 2 + light.x * pw * 3, ph / 2 + light.y * pw * 3, light.z * pw * 3 + pw * 0.2);
    sun.target.position.set(pw / 2, ph / 2, 0);
    horizon = Math.tan(PITCH) / half;
    water.material.uniforms.horizonRow.value = horizon;
    dNear = near * Math.cos(PITCH) + z * Math.sin(PITCH);
    const unit = Math.min(pw, ph);
    // Plants stand on the water that shows on the screen. The far ones are drawn a little larger, to keep them in view.
    const stand = (node, [su, sv, size], lift, scale) => {
      const spot = screenToWorld(su * w, gridTop() + sv * (h - gridTop()));
      if (!spot) return;
      node.position.set(spot.x, spot.y, lift);
      node.scale.setScalar(unit * scale * size * Math.sqrt(spot.depth / dNear));
    };
    decor.forEach(({ node }, i) => stand(node, DECOR[i], 1, 0.05));
    reeds.forEach(({ node }, i) => stand(node, REEDS[i], 0, 0.17));
    buds.forEach(({ node }) => stand(node, DECOR[node.userData.pad], 1, 0.05));
    return { width: pw, height: ph };
  }
  // The screen row of the horizon. The grid of heights runs from there to the bottom of the screen.
  const gridTop = () => ((1 - horizon) / 2) * screen.h;
  // A point of the screen, as a share of the grid. A point in the sky gives the far row.
  function toGrid(px, py) {
    const top = gridTop();
    return [Math.max(0, Math.min(1, px / screen.w)), Math.max(0, Math.min(1, (py - top) / (screen.h - top)))];
  }
  // A point of the pond, as a share of the grid.
  function worldToGrid(x, y) {
    const p = toScreen(x, y);
    return toGrid(p.x, p.y);
  }
  // The water under a point of the screen, in world coordinates. It is null above the horizon.
  function screenToWorld(px, py) {
    ndc.set((px / screen.w) * 2 - 1, 1 - (py / screen.h) * 2, 0.5).unproject(camera).sub(camera.position);
    if (ndc.z >= -1e-6) return null;
    const t = -camera.position.z / ndc.z;
    const y = camera.position.y + ndc.y * t;
    return { x: camera.position.x + ndc.x * t, y, depth: (y + camera.position.y * -1) * Math.cos(PITCH) + camera.position.z * Math.sin(PITCH) };
  }
  // How the waves run in each row of a grid of this size. Rows far away are flatter and slower, like water in perspective.
  function rowProfile(cols, rows) {
    const top = gridTop();
    const cw = screen.w / cols;
    const ch = (screen.h - top) / rows;
    const at = (row, dx) => screenToWorld(screen.w / 2 + dx, top + (row + 0.5) * ch);
    const kx = new Float32Array(rows), ky = new Float32Array(rows), rx = new Float32Array(rows), ry = new Float32Array(rows);
    let nearDx = 0;
    const rowsInfo = [];
    for (let r = 0; r < rows; r++) {
      const a = at(r, 0), b = at(r, cw), c = at(r - 0.5, 0), d = at(r + 0.5, 0);
      if (!a || !b || !c || !d) { rowsInfo.push(null); continue; }
      const dx = (b.x - a.x) / cw; // world distance of one pixel, across
      const dy = Math.abs(c.y - d.y) / ch; // and along the water
      rowsInfo.push([dx, dy]);
      nearDx = dx; // the last row is the nearest
    }
    rowsInfo.forEach((info, r) => {
      const [dx, dy] = info || rowsInfo.find(Boolean);
      const slow = Math.min(1, nearDx / dx);
      const flat = (dx * cw) / (dy * ch); // how much flatter than round a ripple looks here
      kx[r] = 0.25 * slow;
      ky[r] = kx[r] * Math.min(flat * flat, 1.6);
      const sum = kx[r] + ky[r];
      if (sum > 0.45) { kx[r] *= 0.45 / sum; ky[r] *= 0.45 / sum; }
      rx[r] = Math.max(0.8, 2.5 * Math.pow(slow, 0.7));
      ry[r] = Math.max(0.8, Math.min(14, rx[r] * flat));
    });
    return { kx, ky, rx, ry };
  }
  // A point of the pond, on the screen.
  function toScreen(x, y, z = 0) {
    ndc.set(x, height - y, z).project(camera);
    return { x: ((ndc.x + 1) / 2) * screen.w, y: ((1 - ndc.y) / 2) * screen.h };
  }
  resize(canvas.clientWidth || 1, canvas.clientHeight || 1);
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));

  function render({ ripples, boats: boatList, lilies: lilyList, time = 0 }) {
    if (boats.length !== boatList.length || lilies.length !== lilyList.length) {
      fill(boatList, lilyList);
      resize(screen.w, screen.h);
    }
    heights.image.data.set(ripples.height);
    heights.needsUpdate = true;
    water.material.uniforms.time.value = time;
    water.material.uniforms.eye.value.copy(camera.position);
    boatList.forEach((b, i) => {
      const { node, turn, blob } = boats[i];
      const [u, v] = worldToGrid(b.x, b.y);
      const slope = ripples.slope(u, v);
      node.position.set(b.x, height - b.y, 2 + ripples.at(u, v) * b.r * 0.5);
      node.rotation.set(Math.max(-0.4, Math.min(0.4, slope.y * 2.5)), Math.max(-0.4, Math.min(0.4, slope.x * 2.5)), 0);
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
    reeds.forEach(({ node }, i) => {
      node.rotation.x = Math.sin(time * 0.7 + i * 1.7) * 0.025;
      node.rotation.y = Math.sin(time * 0.5 + i * 2.3) * 0.025;
    });
    renderer.render(scene, camera);
  }

  return {
    resize,
    render,
    setMood,
    toGrid,
    worldToGrid,
    rowProfile,
    toScreen,
    setPixelRatio: (ratio) => renderer.setPixelRatio(ratio),
    dispose() {
      clear();
      for (const t of textures) t.dispose();
      for (const m of padMaterials) m.dispose();
      for (const g of [backdrop.geometry, water.geometry, geometries.disc, geometries.blob, geometries.hull, geometries.dot, geometries.head, geometries.bud, ...geometries.pads, ...geometries.petals]) g.dispose();
      renderer.dispose();
      heights.dispose();
    },
  };
}
