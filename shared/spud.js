import { colors } from './colors.js';
import { createBody, PICTURE } from './spud-3d.js';

const TAU = Math.PI * 2;
const BLINK = 0.16;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const TURNED = 2.5; // seconds that a Spud who faces away looks round after a touch

// With away: true, Spud shows his back. He turns round for a touch, then turns back.
export function createSpud({ random = Math.random, calm = false, body = createBody(), away = false } = {}) {
  const state = { eyeX: 0, eyeY: 0, blink: 0, bounce: 0, away: away ? 1 : 0 };
  let turned = 0;
  let target = null;
  let time = 0;
  let nextBlink = 2 + random() * 3;
  let power = 0;
  let since = 0;

  function lookAt(x, y) { target = { x, y }; }

  function react(strength = 1) {
    power = clamp(strength, 0, 1);
    since = 0;
    turned = TURNED;
    state.bounce = power;
  }

  function update(dt) {
    time += dt;
    since += dt;
    turned = Math.max(0, turned - dt);
    if (away) state.away += ((turned > 0 ? 0 : 1) - state.away) * Math.min(1, dt * 6);
    state.bounce = power * Math.cos(since * 13) * Math.exp(-3.5 * since);

    const t = time - nextBlink;
    if (t >= BLINK) {
      nextBlink = time + 2 + random() * 3;
      state.blink = 0;
    } else {
      state.blink = t > 0 ? Math.sin((Math.PI * t) / BLINK) : 0;
    }
  }

  function draw(ctx, { x, y, r }) {
    if (target) {
      const dx = target.x - x;
      const dy = target.y - y;
      const distance = Math.hypot(dx, dy) || 1;
      const reach = Math.min(distance / (r * 2.5), 1);
      state.eyeX = (dx / distance) * reach;
      state.eyeY = (dy / distance) * reach;
    }
    const bob = calm ? 0 : Math.sin(time * 2.2) * r * 0.03;
    const hop = Math.abs(state.bounce) * r * 0.14;

    ctx.save();
    ctx.translate(x, y + bob - hop);
    const side = PICTURE.side * r;
    const picture = body?.render({ ...state, happy: Math.abs(state.bounce) }, side);
    if (picture) ctx.drawImage(picture, -side / 2, PICTURE.top * r, side, side);
    else drawFlat(ctx, r, state);
    ctx.restore();
  }

  return { lookAt, react, update, draw, state };
}

// The 2D Spud, for a browser that cannot show the 3D one.
function drawFlat(ctx, r, state) {
  ctx.scale(1 + state.bounce * 0.05, 1 - state.bounce * 0.05);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  drawArms(ctx, r, state.bounce);
  drawBody(ctx, r);
  drawLeaf(ctx, r, state.bounce);
  if (state.away < 0.5) drawFace(ctx, r, state);
}

function ellipse(ctx, x, y, rx, ry, color, angle = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

// Two stubby arms. They rest low and swing up when Spud conducts.
function drawArms(ctx, r, bounce) {
  ctx.strokeStyle = colors.spudDark;
  ctx.lineWidth = r * 0.13;
  for (const side of [-1, 1]) {
    const lift = bounce * side;
    const handX = side * r * 1.14;
    const handY = r * (0.3 - 0.6 * Math.abs(bounce) - 0.15 * lift);
    ctx.beginPath();
    ctx.moveTo(side * r * 0.8, r * 0.18);
    ctx.quadraticCurveTo(side * r * 1.12, r * 0.34, handX, handY);
    ctx.stroke();
    ellipse(ctx, handX, handY, r * 0.1, r * 0.1, colors.spudDark);
  }
}

// A lumpy round potato, a little wider at the bottom, with a soft light from the top left.
function drawBody(ctx, r) {
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.92);
  ctx.bezierCurveTo(r * 0.58, -r * 0.92, r * 0.93, -r * 0.5, r * 0.955, r * 0.06);
  ctx.bezierCurveTo(r * 0.98, r * 0.62, r * 0.58, r * 0.94, 0, r * 0.94);
  ctx.bezierCurveTo(-r * 0.62, r * 0.94, -r * 0.98, r * 0.54, -r * 0.945, r * 0.02);
  ctx.bezierCurveTo(-r * 0.91, -r * 0.52, -r * 0.56, -r * 0.92, 0, -r * 0.92);
  const light = ctx.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r * 1.15);
  light.addColorStop(0, '#d9a56c');
  light.addColorStop(0.55, colors.spud);
  light.addColorStop(1, colors.spudDark);
  ctx.fillStyle = light;
  ctx.fill();

  for (const [fx, fy] of [[-0.62, 0.34], [0.66, -0.34], [0.5, 0.6], [-0.4, -0.64]]) {
    ellipse(ctx, fx * r, fy * r, r * 0.05, r * 0.032, colors.spudDark, 0.5);
  }
}

function drawLeaf(ctx, r, bounce) {
  ctx.save();
  ctx.translate(0, -r * 0.9);
  ctx.rotate(bounce * 0.5);
  ctx.strokeStyle = '#3c8a3b';
  ctx.lineWidth = r * 0.06;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.04);
  ctx.quadraticCurveTo(-r * 0.02, -r * 0.12, r * 0.06, -r * 0.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(r * 0.04, -r * 0.18);
  ctx.quadraticCurveTo(r * 0.12, -r * 0.56, r * 0.52, -r * 0.46);
  ctx.quadraticCurveTo(r * 0.42, -r * 0.12, r * 0.04, -r * 0.18);
  ctx.fillStyle = colors.leaf;
  ctx.fill();
  ctx.restore();
}

function drawFace(ctx, r, { eyeX, eyeY, blink, bounce }) {
  const open = 1 - blink;
  for (const side of [-1, 1]) {
    const x = side * r * 0.32;
    const y = -r * 0.16;
    if (open > 0.15) {
      ellipse(ctx, x, y, r * 0.26, r * 0.29 * open, '#fff');
      const px = x + eyeX * r * 0.1;
      const py = y + eyeY * r * 0.11 * open;
      ellipse(ctx, px, py, r * 0.14, r * 0.15 * open, colors.ink);
      ellipse(ctx, px - r * 0.045, py - r * 0.055 * open, r * 0.045, r * 0.045 * open, '#fff');
    } else {
      ctx.strokeStyle = colors.ink;
      ctx.lineWidth = r * 0.055;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.2, y);
      ctx.quadraticCurveTo(x, y + r * 0.1, x + r * 0.2, y);
      ctx.stroke();
    }
    ellipse(ctx, side * r * 0.54, r * 0.18, r * 0.12, r * 0.07, 'rgb(255 93 115 / 0.45)');
  }

  // A small smile that opens into a happy mouth during a reaction.
  const wide = Math.abs(bounce);
  ctx.beginPath();
  ctx.moveTo(-r * 0.17, r * 0.27);
  ctx.quadraticCurveTo(0, r * (0.43 + wide * 0.22), r * 0.17, r * 0.27);
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = r * 0.055;
  if (wide > 0.2) {
    // Close before the outline, or the line ends stick out at the corners.
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.fillStyle = colors.ink;
    ctx.fill();
  }
  ctx.stroke();
}
