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

export function draw(ctx, { width, height, place, state, time, spud }) {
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
  halo(ctx, x, y, r * (2.4 + fill + warmth), glow, warmth);
  if (state.guiding) ring(ctx, x, y, r, state.guide, warmth);

  const hand = { x: place.spud.x + place.spud.r * 1.1, y: place.spud.y + place.spud.r * 0.2 };
  const tail = y + r * 1.45;
  ctx.strokeStyle = 'rgb(255 246 234 / 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, tail);
  ctx.quadraticCurveTo(x + r * 0.3, (tail + hand.y) / 2, hand.x, hand.y);
  ctx.stroke();

  lantern(ctx, x, y, r, fill, glow, time);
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

// The light around the lantern turns from yellow to a deeper gold as it warms.
function halo(ctx, x, y, radius, glow, warmth) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  const color = `255 ${Math.round(214 - warmth * 50)} ${Math.round(130 - warmth * 60)}`;
  light.addColorStop(0, `rgb(${color} / ${glow * 0.7})`);
  light.addColorStop(1, `rgb(${color} / 0)`);
  disc(ctx, x, y, radius, light);
}

// The guide: grow with it to breathe in, shrink with it to breathe out.
function ring(ctx, x, y, r, guide, warmth) {
  ctx.beginPath();
  ctx.arc(x, y, r * (1.5 + guide * 0.7), 0, TAU);
  ctx.strokeStyle = `rgb(255 ${Math.round(246 - warmth * 40)} ${Math.round(234 - warmth * 110)} / 0.5)`;
  ctx.lineWidth = 3;
  ctx.stroke();
}

// A paper lantern that is thin and dim when empty, and round and bright when full.
function lantern(ctx, x, y, r, fill, glow, time) {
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

  // The flame, under the lantern. It moves a little.
  const flame = r * (0.08 + fill * 0.08) * (1 + Math.sin(time * 9) * 0.08);
  ctx.beginPath();
  ctx.ellipse(x, y + tall + r * 0.18, flame * 0.7, flame * 1.4, 0, 0, TAU);
  ctx.fillStyle = '#ffd76a';
  ctx.fill();
}
