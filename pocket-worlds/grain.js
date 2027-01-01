// Paper grain and film grain. Each material has its own, so the layers of a scene stay apart.
export const grain = { kind: { value: 0 }, time: { value: 0 } }; // kind: 0 none, 1 paper, 2 film

// A fixed number from 0 to 1 for a name and a salt.
const roll = (name, salt) => {
  let h = 2166136261 ^ salt;
  for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

// cell is the grain size in screen pixels, stretch makes fibres, angle turns them.
export const grainOf = (name) => ({
  cell: 1.5 + 2.5 * roll(name, 1),
  strength: 0.06 + 0.18 * roll(name, 2),
  stretch: 1 + 5 * roll(name, 3),
  angle: Math.PI * roll(name, 4),
});

const DECLARE = 'uniform float grainKind; uniform float grainTime; uniform vec4 grainSheet;\n';
// Near paper shows a larger, stronger grain. Film grain is coarser far away and in the shadows, and it moves.
const APPLY = `
  if (grainKind > 0.0) {
    float film = step(1.5, grainKind), depth = smoothstep(3.0, 28.0, length(vViewPosition));
    float co = cos(grainSheet.w), si = sin(grainSheet.w);
    float cell = mix(grainSheet.x * mix(1.4, 0.7, depth), mix(1.2, 2.6, depth) * (0.7 + grainSheet.x * 0.2), film);
    vec2 q = floor(mat2(co, -si, si, co) * gl_FragCoord.xy / (cell * vec2(mix(grainSheet.z, 1.0, film), 1.0)))
      + film * mod(floor(grainTime * 18.0), 64.0) * vec2(17.0, 31.0);
    float dark = 1.0 - 0.6 * clamp(dot(outgoingLight, vec3(0.3, 0.59, 0.11)), 0.0, 1.0);
    float strength = grainSheet.y * mix(mix(1.3, 0.6, depth), mix(0.7, 1.4, depth) * dark, film);
    outgoingLight *= 1.0 + (fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * strength * 2.0;
  }
#include <opaque_fragment>`;

export function addGrain(shader, sheet) {
  const { cell, strength, stretch, angle } = sheet;
  shader.uniforms.grainKind = grain.kind;
  shader.uniforms.grainTime = grain.time;
  shader.uniforms.grainSheet = { value: [cell, strength, stretch, angle] };
  shader.fragmentShader = DECLARE + shader.fragmentShader.replace('#include <opaque_fragment>', APPLY);
}
