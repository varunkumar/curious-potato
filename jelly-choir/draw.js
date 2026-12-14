import { colors } from '../shared/colors.js';

const TAU = Math.PI * 2;

function dot(ctx, x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

export function drawBlob(ctx, blob, color, time) {
  const { x, y, r, offsets, mouth, calm } = blob;
  const breath = calm ? 0 : Math.sin(time * 2 + blob.home.x * 0.05) * 0.02;
  const points = Array.from(offsets, (offset, i) => {
    const angle = (i / offsets.length) * TAU;
    const radius = r + offset;
    return [x + Math.cos(angle) * radius * (1 - breath), y + Math.sin(angle) * radius * (1 + breath)];
  });
  const middle = (i) => {
    const [ax, ay] = points[i];
    const [bx, by] = points[(i + 1) % points.length];
    return [(ax + bx) / 2, (ay + by) / 2];
  };

  // A smooth closed curve: one quadratic for each point, from midpoint to midpoint.
  ctx.beginPath();
  ctx.moveTo(...middle(points.length - 1));
  points.forEach((point, i) => ctx.quadraticCurveTo(...point, ...middle(i)));
  ctx.fillStyle = color;
  ctx.fill();

  dot(ctx, x - r * 0.42, y - r * 0.48, r * 0.17, r * 0.11, 'rgb(255 255 255 / 0.5)');
  for (const side of [-1, 1]) {
    dot(ctx, x + side * r * 0.3, y - r * 0.12, r * 0.09, r * 0.12, colors.ink);
  }
  dot(ctx, x, y + r * 0.26, r * (0.13 + mouth * 0.07), r * (0.035 + mouth * 0.2), colors.ink);
}
