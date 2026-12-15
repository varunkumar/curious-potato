import { colors } from '../shared/colors.js';
import { HALF } from './world.js';

const TAU = Math.PI * 2;

function path(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (const { x, y } of points.slice(1)) ctx.lineTo(x, y);
}

// A thick round line in the colour of its note. It shakes and shines after a hit.
export function drawLine(ctx, points, color, ring = 0, shake = 0) {
  ctx.save();
  ctx.translate(0, shake);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  path(ctx, points);
  ctx.strokeStyle = color;
  ctx.lineWidth = HALF * 2 + ring * 4;
  ctx.stroke();
  if (ring > 0) {
    ctx.strokeStyle = `rgb(255 255 255 / ${ring * 0.8})`;
    ctx.lineWidth = HALF;
    ctx.stroke();
  }
  ctx.restore();
}

// A glass marble. The stripe turns as the marble moves.
export function drawMarble(ctx, { x, y, r, color, age }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = Math.min(1, age * 8);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fillStyle = colors.blobs[color];
  ctx.fill();
  ctx.rotate(x / r);
  ctx.beginPath();
  ctx.moveTo(-r * 0.7, r * 0.2);
  ctx.quadraticCurveTo(0, -r * 0.7, r * 0.7, r * 0.2);
  ctx.strokeStyle = 'rgb(255 255 255 / 0.75)';
  ctx.lineWidth = r * 0.22;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.rotate(-x / r);
  ctx.beginPath();
  ctx.arc(-r * 0.35, -r * 0.4, r * 0.18, 0, TAU);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.restore();
}

// A cloud with a flat bottom. `r` is the radius of Spud, who sits in it.
export function drawCloud(ctx, x, y, r) {
  ctx.beginPath();
  for (const [dx, dy, size] of [[-1.35, 0.12, 0.62], [-0.55, -0.02, 0.85], [0.5, 0, 0.82], [1.35, 0.15, 0.6]]) {
    ctx.moveTo(x + (dx + size) * r, y + dy * r);
    ctx.arc(x + dx * r, y + dy * r, size * r, 0, TAU);
  }
  ctx.rect(x - r * 1.4, y + r * 0.1, r * 2.8, r * 0.66);
  ctx.fillStyle = '#fff6ea';
  ctx.fill();
}
