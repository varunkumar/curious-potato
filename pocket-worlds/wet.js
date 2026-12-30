// The wet road: a thin layer over the asphalt. Puddles reflect clearly, the rest only a little.
// The reflection is stretched and broken, as on a rough road. It scrolls with the street.
export const WET = {
  name: 'WetRoad',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, time: { value: 0 }, moved: { value: 0 }, rain: { value: 0 } },
  vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 vUv; varying vec3 vWorld;
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
    }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec3 color; uniform float time, moved, rain;
    varying vec4 vUv; varying vec3 vWorld;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    void main() {
      vec2 road = vec2(vWorld.x, mod(vWorld.z - moved, 48.0)); // the street repeats after 48
      float puddle = smoothstep(0.52, 0.68, noise(road * vec2(0.55, 0.35)) * 0.75 + noise(road * 1.7) * 0.25);
      float grain = noise(road * 14.0);
      // Rough asphalt bends the picture much, still water only when rain hits it.
      vec2 bend = vec2(noise(road * 6.0 + time * rain * 3.0), noise(road * 6.0 + 9.0 - time * rain * 3.0)) - 0.5;
      bend *= mix(0.03, 0.004 + rain * 0.012, puddle);
      vec2 uv = vUv.xy / vUv.w + bend;
      float spread = mix(0.022, 0.003, puddle);
      vec3 sum = vec3(0.0); float total = 0.0;
      for (int i = -6; i <= 6; i++) { // long in height: lights make streaks
        float w = 1.0 - abs(float(i)) / 7.0;
        sum += texture2D(tDiffuse, uv + vec2((grain - 0.5) * spread * 0.4, float(i) * spread)).rgb * w;
        total += w;
      }
      vec3 reflected = sum / total * color;
      float fresnel = pow(1.0 - clamp(normalize(cameraPosition - vWorld).y, 0.0, 1.0), 2.0);
      float alpha = mix(0.1 + 0.3 * fresnel, 0.45 + 0.4 * fresnel, puddle) * mix(0.75 + 0.5 * grain, 1.0, puddle);
      alpha = clamp(alpha, 0.0, 0.85);
      float darken = 0.24 * (1.0 - alpha); // water soaks in: the ground loses light, also where nothing shines
      gl_FragColor = vec4(reflected * alpha / (alpha + darken), alpha + darken);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};
