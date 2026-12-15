// The flat Canvas 2D pond. It is the first view, and the fallback when WebGL2 is not there.
import { PALETTES } from './palette.js';

const TAU = Math.PI * 2;
const CELL = 9; // pixels of one water tile

export function drawWater(ctx, { width, height, ripples, mood = 'set' }) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, PALETTES[mood].flat[0]);
  sky.addColorStop(0.55, PALETTES[mood].flat[1]);
  sky.addColorStop(1, '#10263a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  const cols = Math.ceil(width / CELL);
  const rows = Math.ceil(height / CELL);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const h = ripples.at((x + 0.5) / cols, (y + 0.5) / rows);
      if (Math.abs(h) < 0.015) continue;
      ctx.fillStyle = h > 0 ? `rgb(255 255 255 / ${Math.min(0.5, h * 0.6)})` : `rgb(10 40 70 / ${Math.min(0.5, -h * 0.6)})`;
      ctx.fillRect(x * CELL, y * CELL, CELL + 0.5, CELL + 0.5);
    }
  }
}

export function drawLily(ctx, lily) {
  const { x, y, r, open } = lily;
  ctx.fillStyle = '#4c9a5e';
  ctx.beginPath();
  ctx.arc(x, y, r, 0.35, TAU - 0.35);
  ctx.lineTo(x, y);
  ctx.fill();
  const petals = 8;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * TAU;
    const length = r * (0.25 + 0.75 * open);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.fillStyle = i % 2 ? '#ffc4d8' : '#ffe0ec';
    ctx.beginPath();
    ctx.ellipse(length * 0.5, 0, length * 0.5, r * 0.18 * (0.5 + open * 0.5), 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.16, 0, TAU);
  ctx.fill();
}

export function drawBoat(ctx, boat) {
  const { x, y, r, angle } = boat;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgb(0 20 40 / 0.25)'; // soft shadow
  ctx.beginPath();
  ctx.ellipse(3, 5, r * 1.1, r * 0.55, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fff6ea'; // two sides of folded paper
  ctx.beginPath();
  ctx.moveTo(r * 1.15, 0);
  ctx.quadraticCurveTo(0, -r * 0.75, -r, -r * 0.45);
  ctx.lineTo(-r, r * 0.45);
  ctx.quadraticCurveTo(0, r * 0.75, r * 1.15, 0);
  ctx.fill();
  ctx.strokeStyle = '#d9c9b0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(r * 1.15, 0);
  ctx.lineTo(-r, 0);
  ctx.stroke();
  ctx.restore();
}

export function drawSpud(ctx, { boats, spud }) {
  const boat = boats.find((b) => b.spud);
  spud.draw(ctx, { x: boat.x, y: boat.y - boat.r * 0.4, r: boat.r * 0.46 });
}

export function drawFlat(ctx, { width, height, ripples, boats, lilies, spud, mood }) {
  drawWater(ctx, { width, height, ripples, mood });
  for (const lily of lilies) drawLily(ctx, lily);
  for (const boat of boats) drawBoat(ctx, boat);
  drawSpud(ctx, { boats, spud });
}
