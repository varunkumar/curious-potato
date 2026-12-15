// The progress of one piece of work. One full turn of the spin lays one round of stitches.
// Pure code with no DOM.

export const MAX_ROUNDS_PER_SECOND = 3;

const TAU = Math.PI * 2;

export function createWork(stitches) {
  const sizes = []; // the stitch count of each round, in build order
  for (const s of stitches) {
    if (s.index === 0) sizes.push(0);
    sizes[sizes.length - 1]++;
  }
  let round = 0; // the round that is in work
  let done = 0; // stitches of that round that are laid, as a fraction
  let before = 0; // stitches of the rounds before it
  const total = stitches.length;

  return {
    total,
    get laid() { return Math.min(before + Math.floor(done), total); },
    get done() { return round >= sizes.length; },
    finish() {
      round = sizes.length;
      before = total;
      done = 0;
    },
    // `radians` of spin in `dt` seconds. It returns the number of stitches that this call laid.
    spin(radians, dt) {
      if (!Number.isFinite(radians) || !Number.isFinite(dt) || dt <= 0 || round >= sizes.length) return 0;
      const start = before + Math.floor(done);
      let turns = Math.min(Math.abs(radians) / TAU, MAX_ROUNDS_PER_SECOND * dt);
      while (turns > 0 && round < sizes.length) {
        const n = sizes[round];
        const needed = (n - done) / n; // turns that finish this round
        if (turns >= needed) {
          turns -= needed;
          before += n;
          done = 0;
          round++;
        } else {
          done += turns * n;
          turns = 0;
        }
      }
      return before + Math.floor(done) - start;
    },
  };
}
