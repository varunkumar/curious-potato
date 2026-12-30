// Spud in 3D: one fragment shader that ray marches him, with matte light.
// He draws into his own canvas, which the toy then copies.

const SPAN = '1.68'; // half the side of the picture, in shader units
const RAISE = '0.08'; // the picture center sits this far above Spud's center, for the leaf
const UNIT = 0.87; // one shader unit, in Spud radii. The body then matches the flat Spud.
const MAX_SIDE = 512; // pixels. More costs too much on a phone.

// Where the picture goes, in Spud radii from Spud's center.
export const PICTURE = { side: 2 * SPAN * UNIT, top: -(Number(RAISE) + Number(SPAN)) * UNIT };

const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 res;
uniform vec2 eye;      // -1..1, x right, y down (as the toy gives it)
uniform float blink;   // 0..1
uniform float happy;   // 0..1
uniform float away;    // 0..1, 1 shows his back
uniform mat3 view;     // turns the camera around him
uniform vec3 sunColor;
uniform float rim;     // 0..1, edge light in the sun color
uniform float ground;  // 0..1, the soft shadow below him
out vec4 outColor;

const float SPAN = ${SPAN}; // half the view

float ell(vec3 p, vec3 r) { float k0 = length(p / r); float k1 = length(p / (r * r)); return k0 * (k0 - 1.0) / k1; }
float cap(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - r;
}
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float hash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}

// The head turns a little toward the pointer.
vec3 turn(vec3 p) { p.xz = rot(eye.x * 0.28 + away * 3.14159) * p.xz; p.yz = rot(eye.y * 0.16) * p.yz; return p; }

vec3 squashed(vec3 p) { float s = 1.0 - happy * 0.06; return vec3(p.x * s, p.y / s, p.z * s); }

float body(vec3 q) {
  vec3 b = q;
  b.x -= 0.085 * sin(b.y * 1.9 + 0.4) - 0.03;   // a slight bend
  float wide = 1.0 + 0.07 * clamp(-b.y, -1.0, 1.0); // heavier at the bottom
  b.xz /= wide;
  float d = ell(b, vec3(0.82, 1.07, 0.78));
  d = smin(d, ell(q - vec3(0.34, -0.58, -0.04), vec3(0.50, 0.44, 0.52)), 0.22); // lump, lower right
  d = smin(d, ell(q - vec3(-0.36, 0.60, -0.10), vec3(0.44, 0.40, 0.46)), 0.20); // lump, upper left
  return d + (noise(q * 2.3) - 0.5) * 0.075 + (noise(q * 5.0 + 7.0) - 0.5) * 0.016;
}

vec2 pick(vec2 a, float d, float id) { return d < a.x ? vec2(d, id) : a; }

// x: distance, y: material (1 skin, 2 eye, 3 arm, 4 stem, 5 leaf)
vec2 map(vec3 p) {
  p = squashed(p);
  vec3 q = turn(p);
  vec2 res = vec2(body(q), 1.0);
  vec3 m = vec3(abs(q.x), q.y, q.z);
  res = pick(res, ell(m - vec3(0.29, 0.19, 0.66), vec3(0.235, 0.27, 0.185 - blink * 0.025)), 2.0);

  // Arms hang low, and go up when happy.
  vec3 a = vec3(abs(p.x) + 0.07, p.y, p.z);
  float lift = happy * (p.x > 0.0 ? 1.0 : 0.8);
  vec3 s0 = vec3(0.80, -0.14, 0.05);
  vec3 s1 = mix(vec3(1.10, -0.32, 0.12), vec3(1.20, -0.08, 0.12), lift);
  vec3 s2 = mix(vec3(1.22, -0.40, 0.18), vec3(1.20, 0.38, 0.18), lift);
  float arm = smin(cap(a, s0, s1, 0.075), cap(a, s1, s2, 0.070), 0.08);
  arm = smin(arm, length(a - s2) - 0.135, 0.05);
  res = pick(res, arm, 3.0);

  // Stem and leaf.
  vec3 t = q - vec3(0.02, 1.02, 0.0);
  t.xy = rot(happy * 0.35) * t.xy;
  float stem = smin(cap(t, vec3(0, 0, 0), vec3(0.0, 0.17, 0), 0.040), cap(t, vec3(0.0, 0.17, 0), vec3(0.09, 0.30, 0), 0.034), 0.04);
  res = pick(res, stem, 4.0);
  vec3 l = t - vec3(0.09, 0.30, 0.0);
  l.xy = rot(-0.50) * l.xy;
  l.yz = rot(0.55) * l.yz;
  l.x -= 0.27;
  float along = clamp(l.x / 0.29, -1.0, 1.0);
  float halfWide = 0.165 * (1.0 - along * along) + 0.001;
  // The floor on the divisor keeps the distance smooth at the tips, or stray pixels show there.
  float leafY = l.y - 0.07 * along * along - 0.02 * abs(l.z) / max(halfWide, 0.06);
  float leaf = max(max(abs(leafY) - 0.016, abs(l.z) - halfWide), abs(l.x) - 0.29);
  res = pick(res, leaf * 0.8, 5.0);
  return res;
}

vec3 normal(vec3 p) {
  vec2 e = vec2(1.0, -1.0) * 0.0015;
  return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x);
}
float shadow(vec3 ro, vec3 rd) {
  float r = 1.0, t = 0.03;
  for (int i = 0; i < 28; i++) {
    float h = map(ro + rd * t).x;
    r = min(r, 7.0 * h / t);
    t += clamp(h, 0.025, 0.14);
    if (r < 0.001 || t > 2.0) break;
  }
  r = clamp(r, 0.0, 1.0);
  return r * r * (3.0 - 2.0 * r);
}
float occlusion(vec3 p, vec3 n) {
  float o = 0.0, w = 1.0;
  for (int i = 1; i <= 5; i++) { float h = 0.035 * float(i); o += (h - map(p + n * h).x) * w; w *= 0.7; }
  return clamp(1.0 - 2.6 * o, 0.0, 1.0);
}

vec3 lin(vec3 c) { return pow(c / 255.0, vec3(2.2)); }
float line(float d, float w) { float px = 2.0 * SPAN / res.y; return 1.0 - smoothstep(w - px, w + px, d); }

vec3 albedo(vec3 p, float id) {
  vec3 q = turn(squashed(p));
  vec3 ink = lin(vec3(58, 35, 64));
  if (id == 2.0) {
    float side = sign(q.x);
    vec3 skin = lin(vec3(196, 134, 78));
    vec3 c = lin(vec3(250, 247, 242));
    vec2 look = vec2(eye.x, -eye.y);
    vec2 pc = vec2(side * 0.29, 0.19) + look * vec2(0.055, 0.060);
    c = mix(c, ink, line(length((q.xy - pc) / vec2(1.0, 1.08)), 0.138));
    c = mix(c, vec3(1.0), line(length(q.xy - pc - vec2(-0.045, 0.055)), 0.038));
    // Both lids meet in the middle, with a dark lash line.
    float u = q.x - side * 0.29;
    float shape = 0.09 - 0.9 * u * u;
    float upper = mix(0.54, shape, blink);
    float lower = mix(-0.18, shape, blink);
    c = mix(c, skin, max(line(upper - q.y, 0.0), line(q.y - lower, 0.0)));
    c = mix(c, ink, line(abs(q.y - shape), 0.024) * smoothstep(0.6, 0.95, blink));
    return c;
  }
  if (id == 3.0) return lin(vec3(150, 97, 54));
  if (id == 4.0) return lin(vec3(68, 140, 62));
  if (id == 5.0) {
    vec3 t = q - vec3(0.02, 1.02, 0.0);
    return lin(vec3(92, 176, 74)) * (0.92 + 0.16 * noise(t * 14.0));
  }
  // Potato skin.
  vec3 c = mix(lin(vec3(198, 138, 80)), lin(vec3(218, 164, 100)), noise(q * 2.6));
  c *= 0.90 + 0.20 * noise(q * 17.0);
  c = mix(c, c * 0.82, smoothstep(0.62, 0.85, noise(q * 6.0 + 3.0)));
  // Freckles.
  vec3 f[4] = vec3[4](vec3(-0.42, 0.66, 0.55), vec3(0.64, 0.34, 0.42), vec3(-0.58, -0.30, 0.55), vec3(0.46, -0.68, 0.55));
  for (int i = 0; i < 4; i++) {
    vec3 d = q - f[i]; d.xy = rot(0.5) * d.xy;
    c = mix(c, lin(vec3(132, 82, 44)), 1.0 - smoothstep(0.7, 1.15, length(d / vec3(0.062, 0.040, 0.20))));
  }
  if (q.z > 0.3) {
    // Cheeks.
    float ch = length((vec2(abs(q.x), q.y) - vec2(0.53, -0.18)) / vec2(0.17, 0.11));
    c = mix(c, lin(vec3(232, 96, 100)), 0.62 * (1.0 - smoothstep(0.35, 1.1, ch)));
    // A small smile, which opens into a wide mouth.
    float x = clamp(q.x, -0.17, 0.17);
    float k = 1.0 - (x / 0.17) * (x / 0.17);
    float top = -0.27;
    float bottom = top - (0.085 + happy * 0.15) * k;
    float curve = length(vec2(q.x - x, q.y - bottom));
    c = mix(c, ink, line(curve, 0.027));
    if (happy > 0.2 && abs(q.x) < 0.17 && q.y < top && q.y > bottom) {
      c = ink;
      c = mix(c, lin(vec3(224, 98, 112)), line(length((q.xy - vec2(0.0, bottom + 0.02)) / vec2(1.4, 0.8)), 0.07));
    }
    if (happy > 0.2) c = mix(c, ink, line(length(vec2(q.x - x, q.y - top)), 0.027));
  }
  return c;
}

vec3 shade(vec3 p, vec3 rd, float id) {
  vec3 n = normal(p);
  vec3 base = albedo(p, id);
  vec3 sun = view * normalize(vec3(-0.55, 0.65, 0.60)); // the light stays with the camera
  float wrap = clamp((dot(n, sun) + 0.35) / 1.35, 0.0, 1.0);
  float sh = shadow(p + n * 0.02, sun);
  float ao = occlusion(p, n);
  vec3 light = sunColor * wrap * mix(0.35, 1.0, sh) * 1.25;
  light += mix(vec3(0.42, 0.24, 0.18), vec3(0.50, 0.56, 0.72), 0.5 + 0.5 * n.y) * 0.62 * ao; // sky and ground bounce
  float fres = pow(clamp(1.0 + dot(n, rd), 0.0, 1.0), 3.0);
  vec3 col = base * light;
  col += fres * ao * vec3(1.0, 0.72, 0.55) * 0.20;                                             // soft matte rim
  col += pow(clamp(dot(n, normalize(sun - rd)), 0.0, 1.0), 8.0) * sh * 0.045;                  // very wide, weak sheen
  col += rim * fres * sunColor * 1.4;
  if (id == 2.0) col = mix(col, base, 0.25);
  return col;
}

void main() {
  float px = 2.0 * SPAN / res.y;
  vec2 uv = (gl_FragCoord.xy / res - 0.5) * 2.0 * SPAN;
  uv.y += ${RAISE};
  vec3 ro = view * vec3(uv, 3.0), rd = view * vec3(0.0, 0.0, -1.0);
  float t = 1.0, near = 1e3, nearT = 1.0, id = 0.0;
  bool inReach = abs(uv.x) < 1.45 && uv.y > -1.2 && uv.y < 1.7;
  for (int i = 0; i < 110 && inReach; i++) {
    vec2 h = map(ro + rd * t);
    if (h.x < near) { near = h.x; nearT = t; id = h.y; }
    if (h.x < 0.0008) break;
    t += h.x * 0.85;
    if (t > 5.0) break;
  }
  // A ray that stops within the hit distance is fully on Spud.
  float cover = 1.0 - smoothstep(0.001, px * 1.2, near);
  // Soft shadow on the floor below Spud.
  float floorShade = 0.30 * ground * (1.0 - smoothstep(0.25, 1.0, length((uv - vec2(0.05, -1.19)) / vec2(0.95, 0.15))));
  vec4 under = vec4(vec3(0.23, 0.12, 0.10) * floorShade, floorShade);
  vec3 col = vec3(0.0);
  if (cover > 0.0) col = pow(clamp(shade(ro + rd * nearT, rd, id), 0.0, 1.0), vec3(1.0 / 2.2));
  outColor = vec4(col * cover, cover) + under * (1.0 - cover);
}`;

function build(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('Spud stays flat:', gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return Object.fromEntries(['res', 'eye', 'blink', 'happy', 'away', 'view', 'sunColor', 'rim', 'ground'].map((n) => [n, gl.getUniformLocation(program, n)]));
}

const step = (value, steps) => Math.round(value * steps) / steps;
const TURN = 72 / (2 * Math.PI); // 72 pictures in one full turn

// The pose, in steps. A change smaller than one step does not redraw him.
function snap({ eyeX, eyeY, blink, happy, away = 0, yaw = 0, pitch = 0, light = [1, 0.93, 0.82], rim = 0, floor = 1 }) {
  return {
    eye: [step(eyeX, 40), step(eyeY, 40)], blink: step(blink, 10), happy: step(happy, 40), away: step(away, 20),
    yaw: step(yaw, TURN), pitch: step(pitch, TURN), light: light.map((c) => step(c, 50)), rim: step(rim, 20), ground: floor,
  };
}

export const viewKey = (pose, size) => `${size},${JSON.stringify(snap(pose))}`;

// Column major: first the tilt (positive looks down on him), then the turn.
function viewMatrix(yaw, pitch) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return [cy, 0, -sy, -sy * sp, cp, -cy * sp, sy * cp, sp, cy * cp];
}

// Returns null where Spud cannot be 3D. render() returns null while the context is lost.
export function createBody(doc = globalThis.document) {
  if (!doc) return null;
  const canvas = doc.createElement('canvas');
  // A software renderer is far too slow for this, so ask for none.
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  let uniforms = build(gl);
  let drawn = '';
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault(); // without this the context never comes back
    uniforms = null;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    uniforms = build(gl);
    drawn = '';
  });

  // side is in CSS pixels. The shader runs only when the pose or the size changes.
  function render(pose, side) {
    if (!uniforms || gl.isContextLost()) return null;
    const size = Math.min(MAX_SIDE, Math.ceil(side * Math.min(globalThis.devicePixelRatio || 1, 2)));
    const key = viewKey(pose, size);
    if (key !== drawn) {
      drawn = key;
      const now = snap(pose);
      if (canvas.width !== size) canvas.width = canvas.height = size;
      gl.viewport(0, 0, size, size);
      gl.uniform2f(uniforms.res, size, size);
      gl.uniform2f(uniforms.eye, ...now.eye);
      for (const name of ['blink', 'happy', 'away', 'rim', 'ground']) gl.uniform1f(uniforms[name], now[name]);
      gl.uniform3f(uniforms.sunColor, ...now.light);
      gl.uniformMatrix3fv(uniforms.view, false, viewMatrix(now.yaw, now.pitch));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    return canvas;
  }

  return { render };
}
