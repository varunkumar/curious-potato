import { colors } from '../shared/colors.js';
import { HALF } from './world.js';

const TAU = Math.PI * 2;
const LEAN = 0.35; // the most that a letter leans, in radians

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
export function drawMarble(ctx, { x, y, r, color, age, angle = 0 }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = Math.min(1, age * 8);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(-r * 0.7, r * 0.2);
  ctx.quadraticCurveTo(0, -r * 0.7, r * 0.7, r * 0.2);
  ctx.strokeStyle = 'rgb(255 255 255 / 0.75)';
  ctx.lineWidth = r * 0.22;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.rotate(-angle);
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

// The letter on a marble, on a white dot so that it is easy to read.
// It does not turn with the marble, because a fast turn makes it hard to read. It leans the way the marble rolls.
export function drawLetter(ctx, { x, y, r, letter, age = 1, spin = 0 }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.max(-LEAN, Math.min(LEAN, spin * 0.03)));
  ctx.globalAlpha = Math.min(1, age * 8);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.68, 0, TAU);
  ctx.fillStyle = 'rgb(255 255 255 / 0.92)';
  ctx.fill();
  ctx.fillStyle = '#3a2340';
  ctx.font = `800 ${r}px ui-rounded, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter.toUpperCase(), 0, r * 0.06, r * 1.2);
  ctx.restore();
}

// A woven basket. (x, y) is the middle of its rim. `marbles` are the last ones that it caught.
export function drawBasket(ctx, { x, y, width, height }, marbles, count) {
  const half = width / 2;
  const r = width / 11;
  marbles.forEach((marble, i) => {
    const column = i % 5;
    const spot = { x: x + (column - 2) * r * 1.9, y: y - 2 - Math.floor(i / 5) * r * 1.5, r };
    drawMarble(ctx, { ...spot, color: marble.color, age: 1 });
    drawLetter(ctx, { ...spot, letter: marble.letter });
  });
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - half, y);
  ctx.lineTo(x + half, y);
  ctx.lineTo(x + half * 0.74, y + height);
  ctx.lineTo(x - half * 0.74, y + height);
  ctx.closePath();
  ctx.fillStyle = '#c98a4b';
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = 'rgb(90 52 24 / 0.55)';
  ctx.lineWidth = 3;
  for (let at = -half; at <= half + height; at += 14) {
    ctx.beginPath();
    ctx.moveTo(x + at, y);
    ctx.lineTo(x + at - height, y + height);
    ctx.moveTo(x + at - height, y);
    ctx.lineTo(x + at, y + height);
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#e8b06a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x - half, y);
  ctx.lineTo(x + half, y);
  ctx.stroke();
  if (count) {
    ctx.beginPath();
    ctx.arc(x, y + height * 0.56, 13, 0, TAU);
    ctx.fillStyle = '#fff6ea';
    ctx.fill();
    ctx.fillStyle = '#3a2340';
    ctx.font = '800 14px ui-rounded, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(count), x, y + height * 0.58);
  }
  ctx.restore();
}
