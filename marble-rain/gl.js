// Marbles and lines in 3D. Each one is a rounded shape on a flat quad: a rod for a part of a line,
// and a ball (a rod with no length) for a marble. The shader finds the height and the light.
// They draw into their own canvas, which lies under the canvas of the toy.

export const STRIDE = 12; // numbers for one shape: ends (4), radius, color (3), kind, phase, glow, opacity
export const ROD = 5.5; // half of the width of a line, as it looks

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

// All the shapes as one list of numbers. Lines come first.
export function pack({ lines, marbles }) {
  const data = [];
  for (const { points, color, ring = 0, shake = 0 } of lines) {
    const tint = rgb(color);
    let along = 0; // the length before this part, so that the stripes go on across a joint
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      data.push(a.x, a.y + shake, b.x, b.y + shake, ROD + ring * 2, ...tint, 0, along, ring, 1);
      along += Math.hypot(b.x - a.x, b.y - a.y);
    }
  }
  for (const { x, y, r, color, age, angle = 0 } of marbles) {
    data.push(x, y, x, y, r, ...rgb(color), 1, angle, 0, Math.min(1, age * 8));
  }
  return new Float32Array(data);
}

const VERT = `#version 300 es
in vec4 ends;
in float radius;
in vec3 color;
in vec4 info;
uniform vec2 res;    // the size of the canvas in CSS pixels
uniform vec2 offset; // moves the shadow
uniform float grow;  // makes the shadow wider
out vec2 local;      // pixels: along the rod, and across it
flat out vec2 dir;
flat out float len;
flat out float rad;
flat out vec3 tint;
flat out vec4 extra;
void main() {
  vec2 ab = ends.zw - ends.xy;
  len = length(ab);
  dir = len > 0.001 ? ab / len : vec2(1.0, 0.0);
  vec2 side = vec2(-dir.y, dir.x);
  float reach = radius + grow + 1.5;
  float u = (gl_VertexID & 1) == 0 ? -reach : len + reach;
  float v = gl_VertexID < 2 ? -reach : reach;
  local = vec2(u, v);
  rad = radius;
  tint = color;
  extra = info;
  vec2 p = ends.xy + dir * u + side * v + offset;
  gl_Position = vec4(p.x / res.x * 2.0 - 1.0, 1.0 - p.y / res.y * 2.0, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
uniform float shadow; // 1 for the shadow, 0 for the shape
uniform float grow;
uniform float px;     // one device pixel, in CSS pixels
in vec2 local;
flat in vec2 dir;
flat in float len;
flat in float rad;
flat in vec3 tint;
flat in vec4 extra;   // kind, phase, glow, opacity
out vec4 outColor;

void main() {
  vec2 q = vec2(local.x - clamp(local.x, 0.0, len), local.y);
  float d = length(q);
  bool ball = extra.x > 0.5;
  if (shadow > 0.5) {
    float soft = 1.0 - smoothstep(rad - grow, rad + grow, d);
    outColor = vec4(0.0, 0.0, 0.0, soft * 0.30 * extra.w);
    gl_FragDepth = 0.99;
    return;
  }
  float cover = 1.0 - smoothstep(rad - px, rad + px * 0.5, d);
  if (cover <= 0.0) discard;

  // The surface normal, with x right, y down and z out of the screen.
  vec2 side = vec2(-dir.y, dir.x);
  vec2 flatN = (dir * q.x + side * q.y) / rad;
  float z = sqrt(max(0.0, 1.0 - dot(flatN, flatN)));
  vec3 n = vec3(flatN, z);
  vec3 sun = normalize(vec3(-0.5, -0.65, 0.57));
  vec3 halfway = normalize(sun + vec3(0.0, 0.0, 1.0));
  float light = clamp((dot(n, sun) + 0.45) / 1.45, 0.0, 1.0);
  float gloss = max(dot(n, halfway), 0.0);

  vec3 col;
  if (ball) {
    // Glass: dark at the rim, a bright pool opposite the light, and a ribbon inside that rolls.
    col = tint * (0.45 + 0.65 * light);
    float c = cos(extra.y), s = sin(extra.y);
    vec2 m = vec2(c * n.x + s * n.y, -s * n.x + c * n.y) / (0.55 + 0.45 * z); // bent by the glass
    float ribbon = 1.0 - smoothstep(0.10, 0.22, abs(m.y - 0.34 * sin(m.x * 3.2)));
    ribbon *= 1.0 - smoothstep(0.62, 0.90, length(m));
    col = mix(col, mix(vec3(1.0), tint, 0.18), ribbon * 0.85);
    col += tint * pow(max(dot(n, normalize(vec3(0.45, 0.6, 0.55))), 0.0), 6.0) * 0.55;
    col = mix(col, tint * 0.45, pow(1.0 - z, 2.0) * 0.6);
    col += pow(gloss, 60.0) * 1.1 + pow(gloss, 8.0) * 0.12;
  } else {
    // A glossy candy stick, with a stripe that goes around it.
    float turn = asin(clamp(local.y / rad, -1.0, 1.0)) / 3.14159;
    float wave = sin(6.28318 * ((local.x + extra.y) / 22.0 + turn * 0.5));
    vec3 base = mix(tint, vec3(1.0), smoothstep(-0.15, 0.15, wave) * 0.38);
    col = base * (0.42 + 0.68 * light);
    col += pow(gloss, 30.0) * 0.75;
    col = mix(col, vec3(1.0), extra.z * 0.55); // shines after a hit
  }
  float alpha = cover * extra.w;
  outColor = vec4(clamp(col, 0.0, 1.0) * alpha, alpha);
  // The higher surface is in front, so the parts of a line join with no seam. Marbles are above lines.
  gl_FragDepth = (ball ? 0.25 : 0.70) - 0.2 * z;
}`;

const ATTRIBUTES = [['ends', 4, 0], ['radius', 1, 4], ['color', 3, 5], ['info', 4, 8]];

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
    console.warn('Marbles stay flat:', gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  for (const [name, count, at] of ATTRIBUTES) {
    const place = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, count, gl.FLOAT, false, STRIDE * 4, at * 4);
    gl.vertexAttribDivisor(place, 1);
  }
  gl.enable(gl.BLEND);
  gl.enable(gl.DEPTH_TEST);
  return Object.fromEntries(['res', 'offset', 'grow', 'shadow', 'px'].map((n) => [n, gl.getUniformLocation(program, n)]));
}

// Puts the 3D layer under `above`. Returns null where the device cannot draw it.
// draw() returns false while the context is lost, and the toy then draws flat shapes.
export function createLayer(above) {
  const canvas = above.ownerDocument.createElement('canvas');
  // A software renderer is too slow for a full screen, so ask for none.
  const gl = canvas.getContext('webgl2', { antialias: false, failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  let uniforms = build(gl);
  if (!uniforms) return null;
  canvas.setAttribute('aria-hidden', 'true');
  above.before(canvas);
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault(); // without this the context never comes back
    uniforms = null;
  });
  canvas.addEventListener('webglcontextrestored', () => { uniforms = build(gl); });

  function draw(scene, width, height) {
    if (!uniforms || gl.isContextLost()) return false;
    // The same size as the canvas of the toy, which fits itself to the screen.
    if (canvas.width !== above.width || canvas.height !== above.height) {
      canvas.width = above.width;
      canvas.height = above.height;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const data = pack(scene);
    if (!data.length) return true;
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW);
    gl.uniform2f(uniforms.res, width, height);
    gl.uniform1f(uniforms.px, width / canvas.width);
    const shapes = data.length / STRIDE;

    // Shadows first. They take the darkest value, so two of them do not add up.
    gl.depthMask(false);
    gl.depthFunc(gl.ALWAYS);
    gl.blendEquation(gl.MAX);
    gl.uniform1f(uniforms.shadow, 1);
    gl.uniform2f(uniforms.offset, 5, 9);
    gl.uniform1f(uniforms.grow, 4);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, shapes);

    gl.depthMask(true);
    gl.depthFunc(gl.LESS);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1f(uniforms.shadow, 0);
    gl.uniform2f(uniforms.offset, 0, 0);
    gl.uniform1f(uniforms.grow, 0);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, shapes);
    return true;
  }

  return { draw };
}
