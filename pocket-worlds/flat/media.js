// How one cut of a flat picture is painted. A shape is { color, points: [[x, y], ...] }.
const EDGE = '#fbf7ee'; // the white of torn paper

export function random(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

// Traces the outline in short steps, each moved a little, so no edge is ruler straight.
function trace(ctx, points, rough, seed, grow = 0) {
  const next = random(seed);
  const cx = points.reduce((sum, p) => sum + p[0], 0) / points.length;
  const cy = points.reduce((sum, p) => sum + p[1], 0) / points.length;
  const push = ([x, y]) => {
    const dx = x - cx, dy = y - cy, far = Math.hypot(dx, dy) || 1;
    return [x + (dx / far) * grow + (next() - 0.5) * rough, y + (dy / far) * grow + (next() - 0.5) * rough];
  };
  ctx.beginPath();
  points.forEach((from, i) => {
    const to = points[(i + 1) % points.length];
    const steps = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 12));
    for (let k = 0; k < steps; k += 1) {
      const [x, y] = push([from[0] + ((to[0] - from[0]) * k) / steps, from[1] + ((to[1] - from[1]) * k) / steps]);
      if (i === 0 && k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
  });
  ctx.closePath();
}

const fill = (ctx, color) => { ctx.fillStyle = color; ctx.fill(); };

function shade(ctx, on, soft) {
  ctx.shadowColor = on ? 'rgba(40, 24, 8, 0.38)' : 'transparent';
  ctx.shadowBlur = on && soft ? 9 : 0;
  ctx.shadowOffsetX = on ? 3 : 0;
  ctx.shadowOffsetY = on ? 5 : 0;
}

function collage(ctx, { color, points }, on, seed, soft) {
  shade(ctx, on.includes('shadows'), soft);
  // The torn edge suits the size of the piece. A wide edge on a small head hides it.
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const tear = Math.min(1, Math.max(0.2, Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 70));
  if (on.includes('torn')) {
    trace(ctx, points, 7 * tear, seed + 1, 4 * tear);
    fill(ctx, EDGE);
    shade(ctx, false);
  }
  trace(ctx, points, on.includes('torn') ? 4 * tear : 1.2, seed);
  fill(ctx, color);
  shade(ctx, false);
}

function watercolor(ctx, { color, points }, on, seed) {
  const bleed = on.includes('bleed');
  const washes = bleed ? 5 : 3;
  for (let i = 0; i < washes; i += 1) {
    ctx.globalAlpha = i === 0 ? 0.55 : 0.24;
    trace(ctx, points, bleed ? 5 + i * 3 : 4, seed + i, bleed && i > 2 ? 4 : 0);
    fill(ctx, color);
  }
  if (on.includes('pigment')) {
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    trace(ctx, points, 4, seed);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function paintShape(ctx, shape, { medium, on, seed, soft = true }) {
  (medium === 'watercolor' ? watercolor : collage)(ctx, shape, on, seed, soft);
}

// A piece of tape that holds the top of a shape.
export function paintTape(ctx, { points }, seed) {
  const next = random(seed);
  const top = points.reduce((best, p) => (p[1] < best[1] ? p : best));
  ctx.save();
  ctx.translate(top[0], top[1] + 4);
  ctx.rotate((next() - 0.5) * 0.9);
  ctx.globalAlpha = 0.62;
  ctx.fillStyle = '#e9dca8';
  ctx.fillRect(-26, -9, 52, 18);
  ctx.restore();
}

// A tile of paper: long fibres for collage, round tooth for watercolor.
export function paperTile(medium, seed, make) {
  const tile = make(256, 256);
  const ctx = tile.getContext('2d');
  const next = random(seed);
  const angle = next() * Math.PI;
  const long = medium === 'watercolor' ? 2 : 4 + next() * 6;
  for (let i = 0; i < (medium === 'watercolor' ? 2600 : 700); i += 1) {
    const x = next() * 256, y = next() * 256, a = angle + (next() - 0.5) * 0.7;
    ctx.strokeStyle = next() > 0.5 ? 'rgba(255, 255, 255, 0.2)' : 'rgba(60, 40, 20, 0.1)';
    ctx.lineWidth = medium === 'watercolor' ? 1 + next() * 2.5 : 0.6 + next();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long);
    ctx.stroke();
  }
  return tile;
}
