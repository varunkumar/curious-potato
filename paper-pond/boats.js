// The boats and lilies of the pond. No DOM, so unit tests can use it.
import { SCALE } from '../shared/sound.js';

export const BOATS = 3;
export const LILIES = 5;
export const LILY_NOTES = [0, 1, 2, 4, 5].map((i) => SCALE[i]); // five notes that sound good in any order

const PUSH = 12000; // px/s² for one unit of slope
const DRIFT = 10; // px/s², the own slow drift of a boat
const DRAG = 1.5; // per second
const STOP = 0.5; // px/s, a boat that is slower than this stops
const BOUNCE = 0.5; // share of speed that a boat keeps after the edge
const OPEN_AT = 0.02; // a wave this high opens a lily
const CLOSE_RATE = 0.25; // per second
const OPEN_RATE = 3; // per second
const WAIT = 1.5; // seconds before a lily rings for a boat again
const LONGEST = 1 / 20; // the longest step in seconds
const HIT_KEEP = 0.5; // share of the speed along the line of a hit that a boat gives to the other boat
const PAD_PUSH = 0.7; // share of the speed of a boat that a pad takes when the boat touches it
const PAD_SPRING = 6; // per second squared, the pull of a pad towards its place
const PAD_DRAG = 3; // per second
const PAD_REACH = 1.6; // a pad floats away at most this many pad radii from its place
const BOAT_SLOW = 0.97; // a boat that pushes a pad keeps this share of its speed in each step

// Places as shares of the pond: [x, y]. The second boat carries Spud.
const BOAT_SPOTS = [[0.3, 0.35], [0.65, 0.6], [0.4, 0.78]];
const LILY_SPOTS = [[0.2, 0.2], [0.8, 0.2], [0.86, 0.72], [0.14, 0.62], [0.52, 0.47]];
const SPUD_BOAT = 1;
export const NEAR_ZONE = 0.4; // the far 40% of the deep water is empty: boats and lilies stay in the near part
const zone = (sy) => NEAR_ZONE + sy * (1 - NEAR_ZONE);

export function createBoats({ width, height, ripples, calm = false, random = Math.random }) {
  let w = width;
  let h = height;
  const unit = () => Math.min(w, h);
  const boats = BOAT_SPOTS.map(([sx, sy], i) => ({
    x: sx * w, y: zone(sy) * h, angle: (random() - 0.5) * 0.6, vx: 0, vy: 0, r: unit() * 0.07,
    spud: i === SPUD_BOAT, heading: random() * Math.PI * 2,
  }));
  const lilies = LILY_SPOTS.map(([sx, sy], i) => ({
    x: sx * w, y: zone(sy) * h, r: unit() * 0.05, open: 0, note: LILY_NOTES[i], wait: 0, hold: 0, vx: 0, vy: 0,
  }));
  for (const lily of lilies) { lily.ax = lily.x; lily.ay = lily.y; } // the place where the pad floats

  function resize(width2, height2) {
    for (const thing of [...boats, ...lilies]) {
      thing.x = (thing.x / w) * width2;
      thing.y = (thing.y / h) * height2;
    }
    for (const lily of lilies) {
      lily.ax = (lily.ax / w) * width2;
      lily.ay = (lily.ay / h) * height2;
    }
    const ratio = Math.min(width2, height2) / unit();
    w = width2;
    h = height2;
    for (const thing of [...boats, ...lilies]) thing.r *= ratio;
  }

  function moveBoat(boat, dt) {
    const s = ripples.slope(boat.x / w, boat.y / h);
    boat.vx += s.x * PUSH * dt;
    boat.vy += s.y * PUSH * dt;
    if (!calm) {
      boat.heading += (random() - 0.5) * 2 * dt;
      boat.vx += Math.cos(boat.heading) * DRIFT * dt;
      boat.vy += Math.sin(boat.heading) * DRIFT * dt;
    }
    const drag = Math.exp(-DRAG * dt);
    boat.vx *= drag;
    boat.vy *= drag;
    if (Math.hypot(boat.vx, boat.vy) < STOP) { boat.vx = 0; boat.vy = 0; }
    boat.x += boat.vx * dt;
    boat.y += boat.vy * dt;
    if (boat.x < boat.r) { boat.x = boat.r; boat.vx = Math.abs(boat.vx) * BOUNCE; }
    if (boat.x > w - boat.r) { boat.x = w - boat.r; boat.vx = -Math.abs(boat.vx) * BOUNCE; }
    if (boat.y < h * NEAR_ZONE + boat.r) { boat.y = h * NEAR_ZONE + boat.r; boat.vy = Math.abs(boat.vy) * BOUNCE; }
    if (boat.y > h - boat.r) { boat.y = h - boat.r; boat.vy = -Math.abs(boat.vy) * BOUNCE; }
    if (Math.hypot(boat.vx, boat.vy) > 3) {
      const turn = Math.atan2(boat.vy, boat.vx) - boat.angle;
      boat.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 2);
    }
  }

  // Two boats do not overlap. They push each other apart and share the speed along the line of the hit.
  function collide(a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const gap = a.r + b.r;
    const dist = Math.hypot(dx, dy) || 1e-6;
    if (dist >= gap) return;
    const nx = dx === 0 && dy === 0 ? 1 : dx / dist;
    const ny = dx === 0 && dy === 0 ? 0 : dy / dist;
    const push = (gap - dist) / 2;
    a.x -= nx * push; a.y -= ny * push;
    b.x += nx * push; b.y += ny * push;
    const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (closing > 0) {
      const share = closing * (1 + HIT_KEEP) / 2;
      a.vx -= nx * share; a.vy -= ny * share;
      b.vx += nx * share; b.vy += ny * share;
    }
  }

  // A boat pushes a pad that it touches. The pad floats back to its place.
  function floatPad(lily, dt) {
    for (const boat of boats) {
      const dx = lily.x - boat.x;
      const dy = lily.y - boat.y;
      const dist = Math.hypot(dx, dy) || 1e-6;
      const reach = lily.r * 0.6 + boat.r * 0.8;
      if (dist >= reach) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      const speed = Math.max(0, boat.vx * nx + boat.vy * ny);
      lily.vx += nx * (speed * PAD_PUSH + (reach - dist) * 4);
      lily.vy += ny * (speed * PAD_PUSH + (reach - dist) * 4);
      boat.vx *= BOAT_SLOW;
      boat.vy *= BOAT_SLOW;
    }
    lily.vx += (-PAD_SPRING * (lily.x - lily.ax) - PAD_DRAG * lily.vx) * dt;
    lily.vy += (-PAD_SPRING * (lily.y - lily.ay) - PAD_DRAG * lily.vy) * dt;
    lily.x += lily.vx * dt;
    lily.y += lily.vy * dt;
    const off = Math.hypot(lily.x - lily.ax, lily.y - lily.ay);
    const most = lily.r * PAD_REACH;
    if (off > most) {
      lily.x = lily.ax + ((lily.x - lily.ax) / off) * most;
      lily.y = lily.ay + ((lily.y - lily.ay) / off) * most;
    }
    if (off < 0.05 && Math.hypot(lily.vx, lily.vy) < 0.5) { lily.x = lily.ax; lily.y = lily.ay; lily.vx = 0; lily.vy = 0; }
  }

  function step(dt) {
    if (!Number.isFinite(dt) || dt <= 0) return [];
    dt = Math.min(dt, LONGEST);
    const events = [];
    for (const boat of boats) moveBoat(boat, dt);
    for (let i = 0; i < boats.length; i++) for (let j = i + 1; j < boats.length; j++) collide(boats[i], boats[j]);
    for (const lily of lilies) {
      floatPad(lily, dt);
      lily.wait = Math.max(0, lily.wait - dt);
      lily.hold = Math.max(0, lily.hold - dt);
      // A lily rings when a boat comes to it. A boat that stays on the pad does not ring it again.
      const touching = boats.filter((b) => Math.hypot(b.x - lily.x, b.y - lily.y) < lily.r + b.r * 0.6);
      const arrived = touching.find((b) => !lily.touching?.includes(b));
      lily.touching = touching;
      if (lily.wait === 0 && arrived) {
        lily.wait = WAIT;
        lily.hold = 1;
        events.push({ lily, boat: arrived });
      }
      const wet = Math.abs(ripples.at(lily.x / w, lily.y / h)) > OPEN_AT || lily.hold > 0;
      lily.open = wet ? Math.min(1, lily.open + OPEN_RATE * dt) : Math.max(0, lily.open - CLOSE_RATE * dt);
    }
    return events;
  }

  return { boats, lilies, step, resize };
}
