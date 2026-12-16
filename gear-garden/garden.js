export const crank = 8;
export const pegs = Array.from({ length: 12 }, (_, i) => ({
  x: 65 + 100 * (i % 4), y: 145 + 100 * Math.floor(i / 4),
}));

export function connected(gears) {
  const active = new Set([crank]);
  for (const i of active) {
    const { x, y } = pegs[i];
    pegs.forEach((p, j) => {
      if (gears.has(j) && Math.abs(x - p.x) + Math.abs(y - p.y) === 100) active.add(j);
    });
  }
  return active;
}

// Adjacent gears turn in opposite directions. A tooth faces a gap.
export function rotation(i, angle) {
  return (i + Math.floor(i / 4)) % 2 ? Math.PI / 12 - angle : angle;
}
