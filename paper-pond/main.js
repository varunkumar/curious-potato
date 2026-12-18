import { createSound, SCALE } from '../shared/sound.js';
import { createSpud } from '../shared/spud.js';
import { fitCanvas, startLoop } from '../shared/canvas.js';
import { attachPointers } from '../shared/input.js';
import { mountButtons } from '../shared/buttons.js';
import { mountHelp } from '../shared/help.js';
import { mountShare } from '../shared/share.js';
import { HELP } from './help.js';
import { createRipples } from './ripples.js';
import { createBoats } from './boats.js';
import { drawFlat } from './flat.js';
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
const spud = createSpud({ calm, away: true });
// The grid of heights lies on the screen, from the horizon down. The 3D view bends the waves to fit the perspective.
const GRID_COLS = matchMedia('(pointer: coarse)').matches ? 72 : 128;
const ripples = createRipples({ cols: GRID_COLS, rows: Math.round(GRID_COLS * 1.5) });
let size = { width: 0, height: 0 };
let pondSize = size; // the pond is the whole screen when flat, and the water of the 3D view when 3D
let pond;
let scene = null; // the 3D view, when it works
let ratio = Math.min(devicePixelRatio || 1, 2);
let slow = 0;
let time = 0; // seconds, and it stands still when the pond is calm
let mood = pickMood(location.search);

// Show the 3D view, or the flat one. The flat pond works with no WebGL2, and while the context is lost.
function showView(view) {
  document.body.dataset.view = view;
}
async function startScene() {
  showView('flat');
  if (typeof WebGL2RenderingContext === 'undefined') return;
  try {
    const { createScene } = await import('./scene.js');
    scene = createScene(glCanvas, { cols: ripples.cols, rows: ripples.rows, mood });
    scene.setPixelRatio(ratio);
    pondSize = scene.resize(size.width, size.height);
    ripples.setProfile(scene.rowProfile(ripples.cols, ripples.rows));
    pond.resize(pondSize.width, pondSize.height);
    showView('gl');
  } catch {
    scene = null; // no 3D here: the flat pond stays
  }
}
glCanvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  scene?.dispose();
  scene = null;
  pondSize = size;
  pond.resize(size.width, size.height);
  showView('flat');
});
glCanvas.addEventListener('webglcontextrestored', startScene);

// A point of the screen, as a share of the grid. All the water on the screen answers a touch.
const share = (p) => (scene ? scene.toGrid(p.x, p.y) : [p.x / size.width, p.y / size.height]);
// A point of the pond (x and y as shares of the pond), as a share of the grid.
const gridOf = (x, y) => (scene ? scene.worldToGrid(x * pondSize.width, y * pondSize.height) : [x, y]);
// The boats and lilies read the waves with shares of the pond.
const water = {
  at: (x, y) => ripples.at(...gridOf(x, y)),
  slope: (x, y) => ripples.slope(...gridOf(x, y)),
};

fitCanvas(canvas, (width, height) => {
  size = { width, height };
  pondSize = scene ? scene.resize(width, height) : size;
  if (scene) ripples.setProfile(scene.rowProfile(ripples.cols, ripples.rows));
  if (pond) pond.resize(pondSize.width, pondSize.height);
  else pond = createBoats({ ...pondSize, ripples: water, calm });
});

mountButtons(sound);
const sunButton = document.createElement('button');
sunButton.type = 'button';
sunButton.className = 'button sun';
sunButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18M7 18a5 5 0 0 1 10 0"/><path class="up" d="M12 10V4M12 4 9.500 6.500M12 4l2.500 2.500"/><path class="down" d="M12 4v6M12 10 9.500 7.500M12 10l2.500-2.500"/></svg>';
function showMood() {
  sunButton.setAttribute('aria-label', mood === 'set' ? 'Show sunrise' : 'Show sunset');
  sunButton.dataset.mood = mood;
}
sunButton.addEventListener('click', () => {
  mood = mood === 'set' ? 'rise' : 'set';
  scene?.setMood(mood);
  showMood();
});
showMood();
document.body.append(sunButton);
const help = mountHelp({ ...HELP });
mountShare({ name: 'Paper Pond', capture: () => [...document.querySelectorAll('main canvas')], caption: 'A calm pond with paper boats' });

attachPointers(canvas, {
  down(p) {
    ripples.drop(...share(p), TAP);
    sound.playNote(SCALE[0] / 2, { instrument: 'bansuri' });
    spud.lookAt(p.x, p.y);
    spud.react();
  },
  move(p) {
    const length = Math.hypot(p.x - p.prevX, p.y - p.prevY);
    const from = share({ x: p.prevX, y: p.prevY });
    const to = share(p);
    ripples.wake(...from, ...to, Math.min(WAKE, length / 60 * (scene ? 0.5 : 1)));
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
      ripples.drop(...gridOf(lily.x / pondSize.width, lily.y / pondSize.height), RING);
    }
    spud.update(dt);
    if (!calm) time += dt;
  }
  const view = { ...size, mood, time, ripples, boats: pond.boats, lilies: pond.lilies, spud };
  if (scene) {
    scene.render(view);
    ctx.clearRect(0, 0, size.width, size.height); // the 2D canvas has only Spud on it
    const boat = pond.boats.find((b) => b.spud);
    const base = scene.toScreen(boat.x, boat.y, boat.r * 0.5);
    const side = scene.toScreen(boat.x + boat.r, boat.y, boat.r * 0.5);
    spud.draw(ctx, { x: base.x, y: base.y - (side.x - base.x) * 0.5, r: (side.x - base.x) * 0.5 });
    slow = dt * 1000 > SLOW_MS ? slow + dt : 0;
    if (slow > SLOW_FOR && ratio > 1) {
      ratio = Math.max(1, ratio - SHARP_STEP);
      scene.setPixelRatio(ratio);
      slow = 0;
    }
  } else drawFlat(ctx, view);
});
startScene();
