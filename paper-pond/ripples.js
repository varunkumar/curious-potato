// The water: a height grid with a damped wave rule. No DOM, so unit tests can use it.
export const MAX_DROPS = 24;
const STEP = 1 / 60; // seconds in one substep
const MAX_SUBSTEPS = 6; // a long frame does not run longer than this
const SPEED = 0.25; // wave speed squared, in cells per substep (stable below 0.5)
const FADE = 0.985; // each substep keeps this share of the motion
const LEAK = 0.997; // the water level sinks back to flat, so a drop leaves no lasting hill
const REST = 0.0005; // a wave this small stops, so the pond can be still
const LIMIT = 3; // no cell goes above this height
const RADIUS = 2.5; // cells, the width of a drop
const CROWD = 0.7; // the 25th drop in a short time fades the grid by this share
const WINDOW = 3; // seconds in which MAX_DROPS drops are the most

export function createRipples({ size }) {
  const cells = size * size;
  let height = new Float32Array(cells);
  let previous = new Float32Array(cells);
  let spare = new Float32Array(cells);
  let rest = 0;
  let clock = 0;
  let times = [];

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const valid = (...values) => values.every(Number.isFinite);

  function bump(cx, cy, strength) {
    const reach = Math.ceil(RADIUS * 3);
    for (let y = Math.max(0, Math.floor(cy) - reach); y <= Math.min(size - 1, Math.ceil(cy) + reach); y++) {
      for (let x = Math.max(0, Math.floor(cx) - reach); x <= Math.min(size - 1, Math.ceil(cx) + reach); x++) {
        const d2 = (x - cx) ** 2 + (y - cy) ** 2;
        const add = strength * Math.exp(-d2 / (2 * RADIUS * RADIUS));
        const i = y * size + x;
        const next = clamp(height[i] + add, -LIMIT, LIMIT);
        previous[i] += next - height[i]; // a drop starts with no speed
        height[i] = next;
      }
    }
  }

  function drop(u, v, strength) {
    if (!valid(u, v, strength) || u < 0 || u > 1 || v < 0 || v > 1) return;
    times = times.filter((t) => clock - t < WINDOW);
    if (times.length >= MAX_DROPS) {
      for (let i = 0; i < cells; i++) { height[i] *= CROWD; previous[i] *= CROWD; }
      times = [];
    }
    times.push(clock);
    bump(u * (size - 1), v * (size - 1), strength);
  }

  function wake(u0, v0, u1, v1, strength) {
    if (!valid(u0, v0, u1, v1, strength)) return;
    const length = Math.hypot(u1 - u0, v1 - v0);
    const n = Math.max(1, Math.ceil(length * size));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      bump((u0 + (u1 - u0) * t) * (size - 1), (v0 + (v1 - v0) * t) * (size - 1), strength / n * 2);
    }
  }

  function substep() {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = y * size + x;
        const h = height[i];
        // An edge cell copies itself, so the wave reflects softly.
        const sum = (x > 0 ? height[i - 1] : h) + (x < size - 1 ? height[i + 1] : h)
          + (y > 0 ? height[i - size] : h) + (y < size - 1 ? height[i + size] : h);
        const velocity = (h - previous[i]) * FADE;
        const next = clamp((h + velocity + SPEED * (sum - 4 * h)) * LEAK, -LIMIT, LIMIT);
        spare[i] = Math.abs(next) < REST && Math.abs(h) < REST ? 0 : next;
      }
    }
    [previous, height, spare] = [height, spare, previous];
  }

  function step(dt) {
    if (!valid(dt) || dt <= 0) return;
    rest += dt;
    let n = 0;
    while (rest >= STEP && n < MAX_SUBSTEPS) { substep(); rest -= STEP; clock += STEP; n++; }
    if (rest >= STEP) rest = 0;
  }

  function at(u, v) {
    const x = clamp(u, 0, 1) * (size - 1);
    const y = clamp(v, 0, 1) * (size - 1);
    const x0 = Math.min(Math.floor(x), size - 2);
    const y0 = Math.min(Math.floor(y), size - 2);
    const fx = x - x0;
    const fy = y - y0;
    const i = y0 * size + x0;
    return (height[i] * (1 - fx) + height[i + 1] * fx) * (1 - fy)
      + (height[i + size] * (1 - fx) + height[i + size + 1] * fx) * fy;
  }

  // Which way the water pushes: down the hill. In height per cell.
  function slope(u, v) {
    const e = 1 / (size - 1);
    return { x: (at(u - e, v) - at(u + e, v)) / 2, y: (at(u, v - e) - at(u, v + e)) / 2 };
  }

  function energy() {
    let sum = 0;
    for (let i = 0; i < cells; i++) sum += height[i] ** 2 + (height[i] - previous[i]) ** 2;
    return sum;
  }

  return { size, get height() { return height; }, drop, wake, step, at, slope, energy };
}
