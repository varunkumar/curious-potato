import { createSound, SCALE } from '../shared/sound.js';
import { createSpud } from '../shared/spud.js';
import { fitCanvas, startLoop } from '../shared/canvas.js';
import { attachPointers } from '../shared/input.js';
import { mountButtons } from '../shared/buttons.js';
import { mountHelp } from '../shared/help.js';
import { HELP } from './help.js';
import { PATTERNS } from './patterns.js';
import { focusOf, layoutStitches } from './stitches.js';
import { createWork, MAX_ROUNDS_PER_SECOND } from './work.js';
import { drawFlat } from './flat.js';

const PX_PER_RADIAN = 40; // a swipe of this many pixels turns the work by one radian
const CLICK_GAP_MS = 40; // at most one stitch sound in this time
const TAU = Math.PI * 2;
const SLOW_MS = 24; // a frame that takes longer than this is slow
const SLOW_FOR = 2; // seconds of slow frames before the picture gets less sharp
const SHARP_STEP = 0.25;
const TUNE_GAP_MS = 140;
const BACKLOG = 2 * TAU; // a fast swipe winds on after the finger lifts, for at most this many radians

const canvas = document.querySelector('canvas[data-layer="2d"]');
const glCanvas = document.querySelector('canvas[data-layer="gl"]');
const ctx = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sound = createSound();
const spud = createSpud({ calm });
let size = { width: 0, height: 0 };
let pattern;
let stitches;
let frame;
let coverRadius; // the widest laid round of the body: Spud fills it
let covered = 0; // stitches that coverRadius has seen
let work;
let spin = 0; // the angle of the work, in radians
let pending = 0; // radians of swipe that the work has not used yet
let lastClick = 0;
let scene = null; // the 3D view, when it works
let createScene = null; // loaded with the first 3D view
let ratio = Math.min(devicePixelRatio || 1, 2);
let time = 0; // seconds
let slow = 0; // seconds of slow frames in a row
let tuned = false; // the end tune plays once for each piece

// Start a new piece of work. Nothing of the old piece stays.
function choose(id) {
  pattern = PATTERNS.find((p) => p.id === id) ?? PATTERNS[0];
  stitches = layoutStitches(pattern);
  frame = focusOf(stitches, stitches.length);
  coverRadius = pattern.parts[0].rounds[0].r;
  covered = 0;
  work = createWork(stitches);
  spin = 0;
  pending = 0;
  tuned = false;
  canvas.dataset.done = 'false';
  canvas.dataset.object = pattern.id;
  canvas.dataset.laid = '0';
  if (scene) startScene(); // the 3D view holds the stitches of one pattern
  for (const button of picker.children) button.setAttribute('aria-pressed', String(button.getAttribute('aria-label') === pattern.name));
}

// Show the 3D view, or the flat one. The flat view works with no WebGL2, and while the context is lost.
function showView(view) {
  document.body.dataset.view = view;
}
async function startScene() {
  scene?.dispose();
  scene = null;
  showView('flat');
  if (typeof WebGL2RenderingContext === 'undefined') return;
  const wanted = stitches;
  try {
    createScene ??= (await import('./scene.js')).createScene;
    if (wanted !== stitches) return; // the child chose another toy while the code loaded
    scene = createScene(glCanvas, { stitches });
    scene.setPixelRatio(ratio);
    scene.resize(size.width, size.height);
    showView('gl');
  } catch {
    scene = null; // no 3D here: the flat view stays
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
});

mountButtons(sound);
const picker = document.createElement('nav');
picker.className = 'pick';
picker.setAttribute('aria-label', 'Toys to make');
for (const p of PATTERNS) {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', p.name);
  button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${p.icon}</svg>`;
  button.addEventListener('click', () => choose(p.id));
  picker.append(button);
}
document.body.append(picker);
const help = mountHelp({ ...HELP });
choose(new URLSearchParams(location.search).get('object'));
startScene();

attachPointers(canvas, {
  down(p) { spud.lookAt(p.x, p.y); spud.react(); },
  move(p) {
    const turn = (p.x - p.prevX) / PX_PER_RADIAN;
    spin += turn;
    pending = Math.min(BACKLOG, pending + Math.abs(turn));
    spud.lookAt(p.x, p.y);
  },
});

startLoop((dt) => {
  if (!help.isOpen) {
    const before = work.laid;
    const use = Math.min(pending, MAX_ROUNDS_PER_SECOND * dt * TAU); // the work takes the backlog at its top speed
    work.spin(use, dt);
    pending -= use;
    const now = performance.now();
    if (work.laid > before && now - lastClick > CLICK_GAP_MS) {
      lastClick = now;
      sound.playNote(SCALE[work.laid % SCALE.length], { instrument: 'bell' });
    }
    spud.update(dt);
  }
  for (; covered < work.laid; covered++) {
    const s = stitches[covered];
    if (s.part === pattern.parts[0].id) coverRadius = Math.max(coverRadius, Math.hypot(s.x, s.z));
  }
  canvas.dataset.laid = String(work.laid);
  canvas.dataset.done = String(work.done);
  if (work.done && !tuned) {
    tuned = true;
    SCALE.forEach((freq, i) => setTimeout(() => sound.playNote(freq, { instrument: 'bell' }), i * TUNE_GAP_MS)); // a rising run
  }
  time += dt;
  if (scene) {
    scene.render({ laid: work.laid, spin, time, calm, done: work.done });
    ctx.clearRect(0, 0, size.width, size.height); // the 2D canvas has only Spud on it, under the yarn
    const base = scene.toScreen(0, coverRadius * 0.5, 0);
    const side = scene.toScreen(coverRadius, coverRadius * 0.5, 0);
    spud.draw(ctx, { x: base.x, y: base.y, r: Math.abs(side.x - base.x) * scene.spudHide });
    slow = dt * 1000 > SLOW_MS ? slow + dt : 0; // a slow phone gets a less sharp picture
    if (slow > SLOW_FOR && ratio > 1) {
      ratio = Math.max(1, ratio - SHARP_STEP);
      scene.setPixelRatio(ratio);
      slow = 0;
    }
  } else drawFlat(ctx, { ...size, stitches, laid: work.laid, spin, frame, spud, rootRadius: coverRadius });
});
