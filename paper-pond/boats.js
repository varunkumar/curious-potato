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
    x: sx * w, y: zone(sy) * h, r: unit() * 0.05, open: 0, note: LILY_NOTES[i], wait: 0, hold: 0,
  }));

  function resize(width2, height2) {
    for (const thing of [...boats, ...lilies]) {
      thing.x = (thing.x / w) * width2;
      thing.y = (thing.y / h) * height2;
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

  function step(dt) {
    if (!Number.isFinite(dt) || dt <= 0) return [];
    dt = Math.min(dt, LONGEST);
    const events = [];
    for (const boat of boats) moveBoat(boat, dt);
    for (const lily of lilies) {
      lily.wait = Math.max(0, lily.wait - dt);
      lily.hold = Math.max(0, lily.hold - dt);
      if (lily.wait === 0) {
        const boat = boats.find((b) => Math.hypot(b.x - lily.x, b.y - lily.y) < lily.r + b.r * 0.6);
        if (boat) {
          lily.wait = WAIT;
          lily.hold = 1;
          events.push({ lily, boat });
        }
      }
      const wet = Math.abs(ripples.at(lily.x / w, lily.y / h)) > OPEN_AT || lily.hold > 0;
      lily.open = wet ? Math.min(1, lily.open + OPEN_RATE * dt) : Math.max(0, lily.open - CLOSE_RATE * dt);
    }
    return events;
  }

  return { boats, lilies, step, resize };
}
