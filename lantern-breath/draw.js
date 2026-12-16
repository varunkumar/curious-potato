// The picture of the night, the lantern and Spud. All of it is drawn in code.
import { ease } from './breath.js';

const TAU = Math.PI * 2;

// Fixed places for the stars, as shares of the screen. The same on each visit.
const scatter = (n) => (((Math.sin(n * 12.9898) * 43758.5453) % 1) + 1) % 1;
const STARS = Array.from({ length: 46 }, (_, i) => ({
  x: scatter(i + 1),
  y: scatter(i + 101) * 0.7,
  r: 0.8 + (i % 3) * 0.5,
}));

// `r` is half the width of the lantern. The lantern floats between `low` and `high`.
export function layout(width, height) {
  const spud = Math.min(width, height) * 0.11;
  const r = Math.min(width * 0.2, height * 0.11);
  const ground = height - spud * 1.6;
  return {
    spud: { x: width / 2, y: ground, r: spud },
    r,
    low: height * 0.5,
    high: Math.max(r * 2.4, height * 0.28),
  };
}

export function draw(ctx, { width, height, place, state, time, spud, model }) {
  const { r, low, high } = place;
  const fill = ease(state.fill);
  const { warmth } = state;
  const lift = fill * 0.75 + warmth * 0.25;
  const x = width / 2 + Math.sin(time * 0.5) * r * 0.08;
  const y = low + (high - low) * lift;
  const glow = 0.15 + fill * 0.6 + warmth * 0.25;

  ctx.clearRect(0, 0, width, height);
  stars(ctx, width, height, time, warmth);
  hills(ctx, width, height);
  halo(ctx, x, y, r, state.guide, warmth);

  const hand = { x: place.spud.x + place.spud.r * 1.02, y: place.spud.y + place.spud.r * 0.32 };
  const rendered = model?.(ctx, x, y, r, fill, glow, time);
  const tail = y + r * (rendered ? 1.3 : 1.2);
  ctx.strokeStyle = 'rgb(255 246 234 / 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, tail);
  ctx.quadraticCurveTo(x + r * 0.3, (tail + hand.y) / 2, hand.x, hand.y);
  ctx.stroke();

  if (!rendered) lantern(ctx, x, y, r, fill, glow);
  spud.draw(ctx, place.spud);
}

function disc(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

function stars(ctx, width, height, time, warmth) {
  STARS.forEach((s, i) => {
    const shine = 0.35 + warmth * 0.4 + Math.sin(time * 0.8 + i) * 0.15;
    disc(ctx, s.x * width, s.y * height, s.r, `rgb(255 246 234 / ${shine})`);
  });
}

function hills(ctx, width, height) {
  for (const [top, sag, color] of [[0.82, 0.1, '#231b52'], [0.9, -0.08, '#17113a']]) {
    ctx.beginPath();
    ctx.moveTo(0, height * top);
    ctx.quadraticCurveTo(width / 2, height * (top - sag), width, height * (top + sag * 0.3));
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

// The glow follows the breathing guide even when the player holds still.
function halo(ctx, x, y, r, guide, warmth) {
  const radius = r * (2.1 + guide * 1.6);
  const color = `255 ${Math.round(187 - warmth * 36)} 78`;
  const strength = 0.38 + guide * 0.5 + warmth * 0.1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 1.22);
  const light = ctx.createRadialGradient(0, 0, r * 0.72, 0, 0, radius);
  light.addColorStop(0, `rgb(255 218 127 / ${strength})`);
  light.addColorStop(0.28, `rgb(${color} / ${strength * 0.48})`);
  light.addColorStop(0.65, `rgb(${color} / ${strength * 0.1})`);
  light.addColorStop(1, `rgb(${color} / 0)`);
  ctx.fillStyle = light;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  ctx.restore();
}

// A paper lantern that is thin and dim when empty, and round and bright when full.
function lantern(ctx, x, y, r, fill, glow) {
  const wide = r * (0.72 + fill * 0.28);
  const tall = r * 1.15;
  const paper = ctx.createRadialGradient(x, y + tall * 0.3, 0, x, y, tall * 1.3);
  paper.addColorStop(0, `hsl(46 100% ${55 + glow * 38}%)`);
  paper.addColorStop(1, `hsl(14 85% ${36 + glow * 22}%)`);
  ctx.beginPath();
  ctx.ellipse(x, y, wide, tall, 0, 0, TAU);
  ctx.fillStyle = paper;
  ctx.fill();

  ctx.strokeStyle = 'rgb(58 35 64 / 0.25)';
  ctx.lineWidth = 1.5;
  for (const share of [0.33, 0.7]) {
    ctx.beginPath();
    ctx.ellipse(x, y, wide * share, tall, 0, 0, TAU);
    ctx.stroke();
  }

  ctx.fillStyle = '#5a3552';
  for (const top of [y - tall - r * 0.08, y + tall - r * 0.1]) {
    ctx.beginPath();
    ctx.roundRect(x - wide * 0.45, top, wide * 0.9, r * 0.18, r * 0.06);
    ctx.fill();
  }
}
