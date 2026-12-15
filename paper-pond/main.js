import { createSound, SCALE } from '../shared/sound.js';
import { createSpud } from '../shared/spud.js';
import { fitCanvas, startLoop } from '../shared/canvas.js';
import { attachPointers } from '../shared/input.js';
import { mountButtons } from '../shared/buttons.js';
import { mountHelp } from '../shared/help.js';
import { HELP } from './help.js';
import { createRipples } from './ripples.js';
import { createBoats } from './boats.js';
import { drawFlat, drawSpud } from './flat.js';
import { pickMood } from './palette.js';

const TAP = 1; // strength of a tap drop
const WAKE = 0.5; // strength of the longest wake that one move makes
const RING = 0.8; // strength of the ring when a boat rings a lily
const FAST = 2; // a calm pond fades twice as fast
const SLOW_MS = 24; // a frame that takes longer than this is slow
const SLOW_FOR = 2; // seconds of slow frames before the picture gets less sharp
const SHARP_STEP = 0.25; // pixel ratio that a slow pond gives up

const canvas = document.querySelector('canvas[data-layer="2d"]');
const glCanvas = document.querySelector('canvas[data-layer="gl"]');
const ctx = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sound = createSound();
const spud = createSpud({ calm });
const ripples = createRipples({ size: matchMedia('(pointer: coarse)').matches ? 128 : 256 });
let size = { width: 0, height: 0 };
let pond;
let scene = null; // the 3D view, when it works
let ratio = Math.min(devicePixelRatio || 1, 2);
let slow = 0;
let time = 0; // seconds, and it stands still when the pond is calm
const mood = pickMood(location.search);

// Show the 3D view, or the flat one. The flat pond works with no WebGL2, and while the context is lost.
function showView(view) {
  document.body.dataset.view = view;
}
async function startScene() {
  showView('flat');
  if (typeof WebGL2RenderingContext === 'undefined') return;
  try {
    const { createScene } = await import('./scene.js');
    scene = createScene(glCanvas, { size: ripples.size, mood });
    scene.setPixelRatio(ratio);
    scene.resize(size.width, size.height);
    showView('gl');
  } catch {
    scene = null; // no 3D here: the flat pond stays
  }
}
glCanvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  scene?.dispose();
  scene = null;
  showView('flat');
});
glCanvas.addEventListener('webglcontextrestored', startScene);

fitCanvas(canvas, (width, height) => {
  size = { width, height };
  scene?.resize(width, height);
  if (pond) pond.resize(width, height);
  else pond = createBoats({ width, height, ripples, calm });
});

mountButtons(sound);
const help = mountHelp({ ...HELP });

const share = (p) => [p.x / size.width, p.y / size.height];

attachPointers(canvas, {
  down(p) {
    ripples.drop(...share(p), TAP);
    sound.playNote(SCALE[0] / 2, { instrument: 'bansuri' });
    spud.lookAt(p.x, p.y);
    spud.react();
  },
  move(p) {
    const length = Math.hypot(p.x - p.prevX, p.y - p.prevY);
    ripples.wake(...share({ x: p.prevX, y: p.prevY }), ...share(p), Math.min(WAKE, length / 60));
    spud.lookAt(p.x, p.y);
  },
});
addEventListener('pointermove', (event) => {
  const box = canvas.getBoundingClientRect();
  spud.lookAt(event.clientX - box.left, event.clientY - box.top);
});

ripples.drop(0.5, 0.5, 0.6); // a small ripple, so that the pond moves with no action

startLoop((dt) => {
  if (!help.isOpen) {
    ripples.step(calm ? dt * FAST : dt);
    for (const { lily } of pond.step(dt)) {
      sound.playNote(lily.note, { instrument: 'bell' });
      ripples.drop(lily.x / size.width, lily.y / size.height, RING);
    }
    spud.update(dt);
    if (!calm) time += dt;
  }
  const view = { ...size, mood, time, ripples, boats: pond.boats, lilies: pond.lilies, spud };
  if (scene) {
    scene.render(view);
    ctx.clearRect(0, 0, size.width, size.height); // the 2D canvas has only Spud on it
    drawSpud(ctx, view);
    slow = dt * 1000 > SLOW_MS ? slow + dt : 0;
    if (slow > SLOW_FOR && ratio > 1) {
      ratio = Math.max(1, ratio - SHARP_STEP);
      scene.setPixelRatio(ratio);
      slow = 0;
    }
  } else drawFlat(ctx, view);
});
startScene();
