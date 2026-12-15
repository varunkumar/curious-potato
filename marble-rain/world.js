// The rules of Marble Rain: marbles, lines and the hits between them. No drawing and no sound.

export const MAX_MARBLES = 24;
export const MAX_LINES = 40;
export const MARBLE_LIFE = 20; // seconds
export const HALF = 5.5; // half of the width of a line

const GRAVITY = 900;
const MAX_SPEED = 1400;
const LETTER_TURN = 1.6; // the fastest turn of a letter, in radians for each second
const STEP = 1 / 240; // at MAX_SPEED a marble moves less than its radius in one step
const BOUNCE = 0.62;
const SOFT = 60; // a slower hit does not bounce, so a marble can rest
const RING = 90; // a slower hit makes no sound
const AGAIN = 0.12; // seconds before one marble can ring one line again
const SHORTEST = 24;
const REACH = 16;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// The point of a line that is closest to (x, y).
function closest(points, x, y) {
  let best = null;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const dx = points[i].x - a.x;
    const dy = points[i].y - a.y;
    const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    const px = a.x + dx * t;
    const py = a.y + dy * t;
    const d = Math.hypot(x - px, y - py);
    if (!best || d < best.d) best = { x: px, y: py, d };
  }
  return best;
}

// The box around a line, so that a far marble costs little.
function boxOf(points) {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

const lengthOf = (points) =>
  points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0);

export function createWorld({ width, height, notes = 7 }) {
  const size = { width, height };
  let marbles = [];
  let lines = [];
  let dropped = 0;

  const radius = () => clamp(Math.min(size.width, size.height) * 0.042, 14, 20);

  function drop(x, y, vx = 0, vy = 0) {
    const marble = { x, y, vx, vy, angle: 0, spin: 0, roll: 0, tilt: 0, r: radius(), age: 0, color: dropped++ % notes, rang: new Map() };
    marbles.push(marble);
    if (marbles.length > MAX_MARBLES) marbles.shift();
    return marble;
  }

  // A long line gets a low note, as on a xylophone.
  function addLine(points) {
    if (points.length < 2) return null;
    const length = lengthOf(points);
    if (length < SHORTEST) return null;
    const share = clamp(length / (size.width * 0.8), 0, 1);
    const copy = points.map(({ x, y }) => ({ x, y }));
    const line = { points: copy, box: boxOf(copy), note: Math.round((1 - share) * (notes - 1)), ring: 0 };
    lines.push(line);
    if (lines.length > MAX_LINES) lines.shift();
    return line;
  }

  function lineAt(x, y) {
    let found = null;
    let near = REACH;
    for (const line of lines) {
      const { d } = closest(line.points, x, y);
      if (d < near) [found, near] = [line, d];
    }
    return found;
  }

  function collideLine(marble, line, dt, hits) {
    const gap = marble.r + HALF;
    const { box } = line;
    if (marble.x < box.left - gap || marble.x > box.right + gap
      || marble.y < box.top - gap || marble.y > box.bottom + gap) return;
    const spot = closest(line.points, marble.x, marble.y);
    if (spot.d >= gap) return;
    const nx = spot.d ? (marble.x - spot.x) / spot.d : 0;
    const ny = spot.d ? (marble.y - spot.y) / spot.d : -1;
    marble.x = spot.x + nx * gap;
    marble.y = spot.y + ny * gap;
    // The marble rolls on the line. `roll` is the turn that fits its speed along the line.
    marble.roll = (marble.vx * -ny + marble.vy * nx) / marble.r;
    const into = -(marble.vx * nx + marble.vy * ny);
    if (into <= 0) return;
    const back = into > SOFT ? into * (1 + BOUNCE) : into;
    marble.vx += nx * back;
    marble.vy += ny * back;
    const drag = 1 - 0.2 * dt;
    marble.vx *= drag;
    marble.vy *= drag;
    if (into < RING || marble.age - (marble.rang.get(line) ?? -1) < AGAIN) return;
    marble.rang.set(line, marble.age);
    line.ring = 1;
    hits.push({ line, marble, speed: into });
  }

  // All marbles weigh the same.
  function collideMarbles(a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy);
    const gap = a.r + b.r;
    if (d >= gap) return;
    const nx = d ? dx / d : 1;
    const ny = d ? dy / d : 0;
    const push = (gap - d) / 2;
    a.x -= nx * push;
    a.y -= ny * push;
    b.x += nx * push;
    b.y += ny * push;
    const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (closing <= 0) return;
    const give = closing * 0.75;
    a.vx -= nx * give;
    a.vy -= ny * give;
    b.vx += nx * give;
    b.vy += ny * give;
  }

  // Moves the world on by `seconds`. Returns the hits that ring.
  function step(seconds) {
    const hits = [];
    const count = Math.max(1, Math.ceil(seconds / STEP - 1e-6));
    const dt = seconds / count;
    for (let n = 0; n < count; n++) {
      for (const marble of marbles) {
        marble.age += dt;
        marble.vy += GRAVITY * dt;
        const speed = Math.hypot(marble.vx, marble.vy);
        if (speed > MAX_SPEED) {
          marble.vx *= MAX_SPEED / speed;
          marble.vy *= MAX_SPEED / speed;
        }
        marble.x += marble.vx * dt;
        marble.y += marble.vy * dt;
        marble.spin += (marble.roll - marble.spin) * Math.min(1, 20 * dt); // eases, so the turn does not jump
        marble.angle += marble.spin * dt;
        // The letter turns the same way, but slowly, so that it stays readable. It comes upright when the marble is slow.
        marble.tilt += clamp(marble.spin, -LETTER_TURN, LETTER_TURN) * dt;
        if (Math.abs(marble.spin) < LETTER_TURN) {
          const upright = Math.round(marble.tilt / (2 * Math.PI)) * 2 * Math.PI;
          marble.tilt += (upright - marble.tilt) * Math.min(1, 6 * dt);
        }
      }
      for (let i = 0; i < marbles.length; i++) {
        for (let j = i + 1; j < marbles.length; j++) collideMarbles(marbles[i], marbles[j]);
      }
      for (const marble of marbles) {
        for (const line of lines) collideLine(marble, line, dt, hits);
      }
    }
    marbles = marbles.filter((m) =>
      m.age < MARBLE_LIFE && m.y - m.r < size.height && m.x + m.r > 0 && m.x - m.r < size.width);
    for (const line of lines) line.ring = Math.max(0, line.ring - seconds * 2.5);
    return hits;
  }

  function resize(w, h) {
    const sx = w / (size.width || w);
    const sy = h / (size.height || h);
    for (const p of [...marbles, ...lines.flatMap((line) => line.points)]) {
      p.x *= sx;
      p.y *= sy;
    }
    Object.assign(size, { width: w, height: h });
    for (const line of lines) line.box = boxOf(line.points);
    for (const marble of marbles) marble.r = radius();
  }

  // Takes out the marbles that fall into the box, and returns them.
  function catchInto({ left, right, top, bottom }) {
    const inside = (m) => m.vy > 0 && m.x >= left && m.x <= right && m.y >= top && m.y <= bottom;
    const caught = marbles.filter(inside);
    if (caught.length) marbles = marbles.filter((m) => !inside(m));
    return caught;
  }

  return {
    get marbles() { return marbles; },
    get lines() { return lines; },
    drop, addLine, lineAt, step, resize, catchInto,
    removeLine(line) { lines = lines.filter((other) => other !== line); },
    clearMarbles() { marbles = []; },
    clear() {
      marbles = [];
      lines = [];
    },
  };
}
