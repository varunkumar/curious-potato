// PBR maps. A normal map gives bumps. A second map gives roughness (green) and metalness (blue).
import * as THREE from 'three';

// The first match wins. `rough` and `metal` are the middle values. `bump` is the depth of the relief.
const KINDS = [
  ['brick', /brick/, { rough: 0.85, bump: 3 }],
  ['metal', /gold|metal|steel|iron|chrome|brass|rail|pipe|rim|^tin/, { rough: 0.3, metal: 0.85, bump: 1 }],
  ['road', /road|asphalt|paving|cobble|ground|track|dirt|mud|sand|earth|gravel/, { rough: 0.8, bump: 2.5 }],
  ['stone', /stone|rock|kerb|step|granite|concrete/, { rough: 0.85, bump: 3 }],
  ['plaster', /plaster|wall|cream|paint/, { rough: 0.9, bump: 1.4 }],
  ['wood', /wood|door|trunk|log|plank|crate|bench|bark/, { rough: 0.65, bump: 1.8 }],
  ['cloth', /cloth|awning|shirt|sari|veshti|canvas|flag|tarp/, { rough: 0.95, bump: 1.2 }],
];
export const kindOf = (name) => KINDS.find(([, match]) => match.test(name))?.[0] ?? null;
const PLAIN = { rough: 0.7, bump: 1.6 };
const specOf = (kind) => KINDS.find(([name]) => name === kind)?.[2] ?? PLAIN;

// Turns a picture (RGBA) into both maps. The light parts stand out, and they are smoother.
export function mapsFrom(rgba, width, height, { rough = 0.7, metal = 0, bump = 1.6 } = {}) {
  const tall = new Float32Array(width * height);
  for (let i = 0; i < tall.length; i++) tall[i] = (rgba[i * 4] * 0.3 + rgba[i * 4 + 1] * 0.59 + rgba[i * 4 + 2] * 0.11) / 255;
  const at = (x, y) => tall[((y + height) % height) * width + ((x + width) % width)];
  const normal = new Uint8Array(width * height * 4);
  const surface = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const nx = (at(x - 1, y) - at(x + 1, y)) * bump;
      const ny = (at(x, y - 1) - at(x, y + 1)) * bump;
      const long = Math.hypot(nx, ny, 1);
      normal.set([Math.round((nx / long) * 127 + 128), Math.round((ny / long) * 127 + 128), Math.round(127 / long + 128), 255], i);
      const worn = 0.5 - at(x, y);
      const rust = metal && at(x, y) < 0.3; // a dark spot on metal is rust: rough, and not a metal
      surface.set([255, Math.round(255 * Math.min(1, Math.max(0.05, rust ? 0.95 : rough + worn * 0.35))), rust ? 0 : metal ? 255 : 0, 255], i);
    }
  }
  return { normal, surface };
}

const SIZE = 256;
const noise = (x, y, seed) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
// Noise that repeats at the edges of the tile.
function soft(u, v, cells, seed) {
  const x = u * cells, y = v * cells, x0 = Math.floor(x), y0 = Math.floor(y);
  const s = (t) => t * t * (3 - 2 * t);
  const fx = s(x - x0), fy = s(y - y0);
  const n = (i, j) => noise(i % cells, j % cells, seed);
  const top = n(x0, y0) + (n(x0 + 1, y0) - n(x0, y0)) * fx;
  return top + (n(x0, y0 + 1) + (n(x0 + 1, y0 + 1) - n(x0, y0 + 1)) * fx - top) * fy;
}

// The relief of each kind, from 0 (deep) to 1 (high).
const HEIGHT = {
  brick: (u, v) => {
    const row = Math.floor(v * 8), along = (u * 4 + (row % 2) * 0.5) % 1;
    return along < 0.04 || (v * 8) % 1 < 0.09 ? 0.15 : 0.6 + soft(u, v, 32, 1) * 0.3;
  },
  metal: (u, v) => (soft(u, v, 7, 2) > 0.74 ? 0.22 : noise(Math.floor(u * 3), Math.floor(v * 128), 3) > 0.96 ? 0.35 : 0.62), // rust and scratches
  road: (u, v) => soft(u, v, 64, 4) * 0.6 + soft(u, v, 8, 5) * 0.4,
  stone: (u, v) => soft(u, v, 8, 6) * 0.6 + soft(u, v, 32, 7) * 0.4,
  plaster: (u, v) => 0.4 + soft(u, v, 48, 8) * 0.25 + soft(u, v, 6, 9) * 0.2,
  wood: (u, v) => 0.35 + soft((u * 6 + soft(u, v, 4, 10)) % 1, v, 24, 11) * 0.5,
  cloth: (u, v) => 0.45 + Math.sin(u * 402) * Math.sin(v * 402) * 0.15 + soft(u, v, 4, 12) * 0.2,
};

function texturesFrom(rgba, width, height, spec) {
  const made = mapsFrom(rgba, width, height, spec);
  const out = {};
  for (const key of ['normal', 'surface']) {
    const t = new THREE.DataTexture(made[key], width, height);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.needsUpdate = true;
    out[key] = t;
  }
  return { ...out, metal: spec.metal ?? 0 };
}

// A tile that code draws, for a material with no picture.
export function tileOf(kind) {
  const rgba = new Uint8ClampedArray(SIZE * SIZE * 4).fill(255);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const h = Math.round(HEIGHT[kind](x / SIZE, y / SIZE) * 255);
      rgba.set([h, h, h], (y * SIZE + x) * 4);
    }
  }
  return texturesFrom(rgba, SIZE, SIZE, specOf(kind));
}

// Maps that follow the picture of a material, so that its mortar lines and cracks catch the light.
export function mapsOfArt(canvas, kind) {
  const scale = Math.min(1, 512 / Math.max(canvas.width, canvas.height));
  const small = document.createElement('canvas');
  small.width = Math.max(1, Math.round(canvas.width * scale));
  small.height = Math.max(1, Math.round(canvas.height * scale));
  const ctx = small.getContext('2d', { willReadFrequently: true });
  // A data texture has row 0 at the bottom, and a canvas has it at the top.
  ctx.translate(0, small.height);
  ctx.scale(1, -1);
  ctx.drawImage(canvas, 0, 0, small.width, small.height);
  return texturesFrom(ctx.getImageData(0, 0, small.width, small.height).data, small.width, small.height, specOf(kind));
}
