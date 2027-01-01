// The last pass over the picture. It does every Screen effect of all the styles.
const FLAGS = ['focus', 'warm', 'blur', 'colors', 'outlines', 'grain', 'torn', 'cel', 'ink', 'bright', 'dots', 'speed', 'edges', 'grid', 'blueprint', 'grade', 'bars'];

export const FINISH = {
  uniforms: {
    tDiffuse: { value: null }, pixel: { value: [1, 1] }, subject: { value: [0.5, 0.5] }, time: { value: 0 },
    // The grade of the scene: a color for the shadows and one for the highlights.
    shadowTint: { value: [1, 1, 1] }, lightTint: { value: [1, 1, 1] },
    ...Object.fromEntries(FLAGS.map((name) => [name, { value: 0 }])),
  },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 pixel, subject; uniform float time;
    uniform float ${FLAGS.join(', ')};
    uniform vec3 shadowTint, lightTint;
    varying vec2 vUv;
    float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float bayer(vec2 p) {
      vec2 q = mod(floor(p), 4.0), a = mod(q, 2.0), b = floor(q / 2.0);
      return (4.0 * (2.0 * a.x + 3.0 * a.y - 4.0 * a.x * a.y) + 2.0 * b.x + 3.0 * b.y - 4.0 * b.x * b.y) / 16.0 - 0.47;
    }
    float edge(vec2 uv, float width) {
      float here = luma(texture2D(tDiffuse, uv).rgb), e = 0.0;
      e = max(e, abs(here - luma(texture2D(tDiffuse, uv + vec2(pixel.x, 0.0) * width).rgb)));
      e = max(e, abs(here - luma(texture2D(tDiffuse, uv + vec2(0.0, pixel.y) * width).rgb)));
      e = max(e, abs(here - luma(texture2D(tDiffuse, uv - vec2(pixel.x, 0.0) * width).rgb)));
      return max(e, abs(here - luma(texture2D(tDiffuse, uv - vec2(0.0, pixel.y) * width).rgb)));
    }
    void main() {
      vec2 px = vUv / pixel;
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      if (focus > 0.0) {
        float reach = smoothstep(0.1, 0.36, abs(vUv.y - subject.y)) * 7.0;
        vec3 sum = c;
        for (int i = 0; i < 16; i++) {
          float a = float(i) * 2.39996, r = sqrt(float(i + 1) / 16.0);
          sum += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * r * reach * pixel).rgb;
        }
        c = sum / 17.0;
      }
      if (blur > 0.0) {
        vec2 away = vUv - subject;
        float reach = smoothstep(0.14, 0.5, length(away)) * 0.09;
        vec3 sum = c;
        for (int i = 1; i <= 10; i++) sum += texture2D(tDiffuse, vUv - away * reach * float(i) / 10.0).rgb;
        c = sum / 11.0;
      }
      if (warm > 0.0) c = c * vec3(1.18, 1.0, 0.76) + vec3(0.04, 0.015, 0.0);
      if (grade > 0.0) {
        c *= mix(shadowTint, lightTint, smoothstep(0.08, 0.7, luma(c)));
        c = (c - 0.5) * 1.1 + 0.5;
        c = max(mix(vec3(luma(c)), c, 1.12), 0.0);
      }
      if (cel > 0.0) { float l = max(luma(c), 0.001); c *= (floor(l * 3.5 + 0.5) / 3.5 + 0.06) / l; }
      if (bright > 0.0) c = clamp(mix(vec3(luma(c)), c, 1.65) * 1.05, 0.0, 1.0);
      if (dots > 0.0) {
        vec2 cell = mat2(0.707, -0.707, 0.707, 0.707) * px / 7.0;
        float r = (1.0 - luma(c)) * 0.62;
        c = mix(c, c * 0.45, step(length(fract(cell) - 0.5), r - 0.12));
      }
      if (colors > 0.0) c = floor(c * 7.0 + 0.5 + bayer(px) * 0.25) / 7.0;
      if (outlines > 0.0) c = mix(c, vec3(0.09, 0.05, 0.13), step(0.13, edge(vUv, 1.0)));
      if (ink > 0.0) c = mix(c, vec3(0.03, 0.02, 0.05), smoothstep(0.08, 0.16, edge(vUv, 2.2)));
      if (torn > 0.0) {
        vec2 rough = (vec2(hash(floor(px / 3.0)), hash(floor(px / 3.0) + 7.0)) - 0.5) * pixel * 5.0;
        c = mix(c, vec3(0.97, 0.94, 0.86), smoothstep(0.14, 0.26, edge(vUv + rough, 1.8)) * 0.85);
      }
      if (grain > 0.0) c *= 0.86 + 0.2 * hash(floor(px / 2.0)) + 0.08 * hash(floor(vec2(px.x / 14.0, px.y / 2.0)));
      if (edges > 0.0) c = mix(c, vec3(0.86, 0.93, 1.0), smoothstep(0.012, 0.05, edge(vUv, 1.4)));
      if (blueprint > 0.0) c = mix(vec3(0.02, 0.13, 0.34), c, 0.82);
      if (grid > 0.0) {
        vec2 g = step(mod(px, 26.0), vec2(1.2)), big = step(mod(px, 130.0), vec2(2.2));
        c = mix(c, vec3(0.65, 0.82, 1.0), max(g.x, g.y) * 0.22 + max(big.x, big.y) * 0.3);
      }
      if (speed > 0.0) {
        vec2 away = vUv - subject;
        float ray = hash(vec2(floor(atan(away.y, away.x) * 60.0), floor(time * 14.0)));
        c = mix(c, vec3(1.0), step(0.83, ray) * smoothstep(0.28, 0.55, length(away)) * 0.85);
      }
      // Cinema framing. A fixed limit keeps a tall screen usable.
      if (bars > 0.0 && abs(vUv.y - 0.5) > 0.5 - clamp((1.0 - pixel.y / pixel.x / 2.39) / 2.0, 0.06, 0.11)) c = vec3(0.0);
      gl_FragColor = vec4(c, 1.0);
    }`,
};
