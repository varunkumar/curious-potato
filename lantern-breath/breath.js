// The breathing of the lantern. Pure logic, with no DOM.
export const IN = 4; // seconds to breathe in
export const OUT = 6; // seconds to breathe out
export const REST = 20; // seconds with no touch before the guide ring stops
const WARM = 30; // seconds with the guide to get the warmest light
const COOL = 60; // seconds to lose it. A wrong rhythm costs little.

// Slow at both ends, as a breath is.
export const ease = (t) => (1 - Math.cos(Math.PI * t)) / 2;
const clamp = (v) => Math.min(1, Math.max(0, v));

export function createBreath() {
  const state = { holding: false, fill: 0, warmth: 0, guiding: false, inhale: true, guide: 0 };
  let clock = 0;
  let idle = 0;
  let told = false;

  // The guide starts with a hold, so the first breath is always in time.
  function hold(on) {
    if (on && !state.guiding) {
      state.guiding = true;
      clock = 0;
    }
    state.holding = on;
  }

  function step(dt) {
    state.fill = clamp(state.fill + (state.holding ? dt / IN : -dt / OUT));
    idle = state.holding ? 0 : idle + dt;
    if (idle >= REST) state.guiding = false;

    if (state.guiding) {
      clock += dt;
      const t = clock % (IN + OUT);
      state.inhale = t < IN;
      state.guide = state.inhale ? ease(t / IN) : ease(1 - (t - IN) / OUT);
    } else {
      state.inhale = true;
      state.guide = 0;
    }

    // An empty hand counts only for a short time, so a lantern that is left alone stays cool.
    const together = state.guiding && state.holding === state.inhale && idle <= OUT;
    state.warmth = clamp(state.warmth + (together ? dt / WARM : -dt / COOL));

    const full = !told && state.fill === 1;
    if (full) told = true;
    else if (state.fill < 0.5) told = false;
    return { full };
  }

  return { state, hold, step };
}
