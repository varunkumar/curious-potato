import { colors } from '../shared/colors.js';
import { createSound, SCALE } from '../shared/sound.js';
import { createSpud } from '../shared/spud.js';
import { fitCanvas, startLoop } from '../shared/canvas.js';
import { attachPointers } from '../shared/input.js';
import { mountButtons } from '../shared/buttons.js';
import { createWorld } from './world.js';
import { drawCloud, drawLine, drawMarble } from './draw.js';
import { createLayer } from './gl.js';

const RAIN = 1.1; // seconds between two drops
const DRAG = 8; // pixels before a touch is a drag
const SPACING = 12; // pixels between two points of a drawn line
const PREVIEW = '#d9d3ea'; // a line that a finger still draws

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const layer = createLayer(canvas); // the 3D marbles and lines, where the device can draw them
const sound = createSound();
const spud = createSpud({ calm });
const touches = new Map(); // each finger draws a line or holds the cloud
const cloud = { x: 0, y: 0, r: 0 };
let size = { width: 0, height: 0 };
let world;
let time = 0;
let wait = 0.4;

// Two slopes to start with: a marble rolls off the first one onto the second one.
function starters({ width, height }) {
  const slope = (from, to, top) => {
    const rise = Math.min(Math.abs(to - from) * 0.22 * width, height * 0.18);
    world.addLine([{ x: from * width, y: top * height }, { x: to * width, y: top * height + rise }]);
  };
  slope(0.12, 0.62, 0.42);
  slope(0.86, 0.46, 0.66);
}

const fit = fitCanvas(canvas, (width, height) => {
  const share = size.width ? cloud.x / size.width : 0.5;
  size = { width, height };
  cloud.r = Math.max(28, Math.min(52, Math.min(width, height) * 0.08));
  cloud.x = share * width;
  cloud.y = cloud.r * 3.1 + 6;
  touches.clear();
  if (world) return world.resize(width, height);
  world = createWorld({ width, height });
});
// A slow page runs this code before the styles apply, and the canvas is still 300 by 150.
addEventListener('load', () => {
  fit();
  starters(size);
}, { once: true });

function drop(x, y) {
  world.drop(x + (Math.random() - 0.5) * 6, y, (Math.random() - 0.5) * 30);
}
const rain = () => {
  drop(cloud.x, cloud.y + cloud.r);
  spud.react(0.35);
};

const onCloud = ({ x, y }) =>
  Math.abs(x - cloud.x) < cloud.r * 2.1 && y > cloud.y - cloud.r * 2.6 && y < cloud.y + cloud.r;

mountButtons(sound);

const clear = document.createElement('button');
clear.type = 'button';
clear.className = 'button clear';
clear.setAttribute('aria-label', 'Clear');
clear.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 10.5v6M14 10.5v6"/></svg>';
clear.addEventListener('click', () => {
  world.clear();
  touches.clear();
});
document.body.append(clear);

addEventListener('pointermove', (event) => {
  const box = canvas.getBoundingClientRect();
  spud.lookAt(event.clientX - box.left, event.clientY - box.top);
});

attachPointers(canvas, {
  down(p) {
    // A touch can come before the first frame, while the layout still has the old size.
    fit();
    spud.lookAt(p.x, p.y);
    const held = onCloud(p) ? { offset: p.x - cloud.x } : { points: [{ x: p.x, y: p.y }] };
    touches.set(p.id, { ...held, start: { x: p.x, y: p.y }, dragged: false });
  },
  move(p) {
    const touch = touches.get(p.id);
    if (!touch) return;
    if (Math.hypot(p.x - touch.start.x, p.y - touch.start.y) > DRAG) touch.dragged = true;
    if (touch.points) {
      const last = touch.points.at(-1);
      if (Math.hypot(p.x - last.x, p.y - last.y) >= SPACING) touch.points.push({ x: p.x, y: p.y });
    } else if (touch.dragged) {
      cloud.x = Math.max(cloud.r * 2, Math.min(size.width - cloud.r * 2, p.x - touch.offset));
    }
  },
  up(p) {
    const touch = touches.get(p.id);
    if (!touch) return;
    touches.delete(p.id);
    if (p.cancelled) return;
    if (!touch.points) {
      if (!touch.dragged) rain();
    } else if (touch.dragged) {
      world.addLine([...touch.points, { x: p.x, y: p.y }]);
    } else {
      const line = world.lineAt(p.x, p.y);
      if (line) world.removeLine(line);
      else drop(p.x, p.y);
    }
  },
});

startLoop((dt) => {
  time += dt;
  wait -= dt;
  if (wait <= 0) {
    wait = RAIN;
    rain();
  }
  for (const { line } of world.step(dt)) sound.playNote(SCALE[line.note], { instrument: 'xylophone' });
  spud.update(dt);

  ctx.clearRect(0, 0, size.width, size.height);
  const scene = {
    lines: world.lines.map((line) => ({
      points: line.points,
      color: colors.blobs[line.note],
      ring: line.ring,
      shake: calm ? 0 : Math.sin(time * 60) * line.ring * 2.5,
    })),
    marbles: world.marbles.map((marble) => ({ ...marble, color: colors.blobs[marble.color] })),
  };
  for (const { points } of touches.values()) {
    if (points?.length > 1) scene.lines.push({ points, color: PREVIEW });
  }
  if (!layer?.draw(scene, size.width, size.height)) {
    for (const { points, color, ring, shake } of scene.lines) drawLine(ctx, points, color, ring, shake);
    for (const marble of scene.marbles) drawMarble(ctx, marble);
  }
  const bob = calm ? 0 : Math.sin(time * 1.6) * 3;
  spud.draw(ctx, { x: cloud.x, y: cloud.y - cloud.r * 1.35 + bob, r: cloud.r });
  drawCloud(ctx, cloud.x, cloud.y + bob, cloud.r);
});
