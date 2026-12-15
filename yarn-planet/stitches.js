// The place of every stitch of a pattern, in build order. Pure geometry, with no DOM.
// A stitch lies on its round. `yaw` and `pitch` give the outward normal of the surface in the world.
// `ux`, `uy`, `uz` is the direction along the surface from this round to the next, so a stitch
// is `w` wide across the round and `h` tall along that direction.

export const MAX_STITCHES = 4200;

const TAU = Math.PI * 2;
const PAD = 0.5; // extra radius around the stitches in `focusOf`
const IDENTITY = { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] };

const turn = ({ m }, [x, y, z]) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
const place = (frame, v) => turn(frame, v).map((value, i) => value + frame.t[i]);

function multiply(a, b) {
  const m = [];
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) m.push(a[row * 3] * b[col] + a[row * 3 + 1] * b[3 + col] + a[row * 3 + 2] * b[6 + col]);
  return m;
}

// The rotation that tilts the axis of a part from "up" toward the direction `yaw`.
function tiltMatrix(yaw, tilt) {
  const [kx, ky, kz] = [Math.sin(yaw), 0, -Math.cos(yaw)];
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  const v = 1 - c;
  return [
    c + kx * kx * v, kx * ky * v - kz * s, kx * kz * v + ky * s,
    ky * kx * v + kz * s, c + ky * ky * v, ky * kz * v - kx * s,
    kz * kx * v - ky * s, kz * ky * v + kx * s, c + kz * kz * v,
  ];
}

export function layoutStitches(pattern) {
  const frames = new Map();
  const parts = new Map();
  const stitches = [];
  for (const part of pattern.parts) {
    let frame = IDENTITY;
    if (part.center) {
      frame = { m: tiltMatrix(0, part.angle), t: part.center };
    } else if (part.attach) {
      const { to, round, yaw, tilt, out = 1 } = part.attach;
      const parent = parts.get(to);
      const parentFrame = frames.get(to);
      const { r, y } = parent.rounds[round];
      const origin = place(parentFrame, [r * out * Math.cos(yaw), y, r * out * Math.sin(yaw)]);
      frame = { m: multiply(parentFrame.m, tiltMatrix(yaw, tilt)), t: origin };
    }
    frames.set(part.id, frame);
    parts.set(part.id, part);
    const depth = part.depth ?? 1;
    const last = part.rounds.length - 1;
    for (const [i, { n, r, y }] of part.rounds.entries()) {
      const before = part.rounds[Math.max(i - 1, 0)];
      const after = part.rounds[Math.min(i + 1, last)];
      const dr = last ? after.r - before.r : 0;
      const dy = last ? after.y - before.y : 1;
      const length = Math.hypot(dr, dy);
      const w = (TAU * r) / n;
      const step = i < last ? after : before;
      const h = last ? Math.hypot(step.y - y, step.r - r) : w;
      for (let index = 0; index < n; index++) {
        const angle = (index / n) * TAU + (i % 2) * (Math.PI / n);
        const [c, s] = [Math.cos(angle), Math.sin(angle)];
        const [x, py, z] = place(frame, [r * c, y, r * s * depth]);
        const normal = Math.hypot(dy * c, dr, dy * s / depth);
        const [nx, ny, nz] = turn(frame, [dy * c / normal, -dr / normal, dy * s / depth / normal]);
        const [ux, uy, uz] = turn(frame, [(dr * c) / length, dy / length, (dr * s * depth) / length]);
        const row = part.rounds[i];
        const up = Math.hypot(ux, uy, uz);
        stitches.push({
          bead: part.bead,
          x, y: py, z, yaw: Math.atan2(nz, nx), pitch: Math.asin(Math.max(-1, Math.min(1, ny))),
          w: w * Math.hypot(s, c * depth), h: h * up,
          ux: ux / up, uy: uy / up, uz: uz / up, color: row.colors?.[index] ?? row.color ?? part.color, part: part.id, round: i, index,
        });
      }
    }
  }
  return stitches;
}

// The center of the stitches that are laid and a radius that holds them. With none laid, it looks at the first stitch.
export function focusOf(stitches, laid) {
  const count = Math.max(1, Math.min(Math.floor(laid) || 0, stitches.length));
  let x = 0;
  let y = 0;
  let z = 0;
  for (let i = 0; i < count; i++) {
    x += stitches[i].x;
    y += stitches[i].y;
    z += stitches[i].z;
  }
  x /= count;
  y /= count;
  z /= count;
  let radius = 0;
  for (let i = 0; i < count; i++) radius = Math.max(radius, Math.hypot(stitches[i].x - x, stitches[i].y - y, stitches[i].z - z));
  return { x, y, z, radius: radius + PAD };
}

// Each stitch counts once, including color changes within a row.
export function dominantColor(stitches) {
  const counts = new Map();
  for (const { color } of stitches) counts.set(color, (counts.get(color) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
}
