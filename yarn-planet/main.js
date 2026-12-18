import { createSound, SCALE } from '../shared/sound.js';
import { createSpud } from '../shared/spud.js';
import { fitCanvas, startLoop } from '../shared/canvas.js';
import { attachPointers } from '../shared/input.js';
import { mountButtons } from '../shared/buttons.js';
import { mountHelp } from '../shared/help.js';
import { mountShare } from '../shared/share.js';
import { HELP } from './help.js';
import { PATTERNS } from './patterns.js';
import { dominantColor, focusOf, layoutStitches } from './stitches.js';
import { createWork, MAX_ROUNDS_PER_SECOND } from './work.js';
import { drawFlat } from './flat.js';

const PX_PER_RADIAN = 40; // a swipe of this many pixels turns the work by one radian
const CLICK_GAP_MS = 450; // at most one stitch sound in this time
const TAU = Math.PI * 2;
const SLOW_MS = 24; // a frame that takes longer than this is slow
const SLOW_FOR = 2; // seconds of slow frames before the picture gets less sharp
const SHARP_STEP = 0.25;
const TUNE_GAP_MS = 140;
const AUTO_RATE = 8; // radians per second of the autorotate button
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
let auto = false; // the autorotate button is on
let tilt = 0; // the angle of a finished piece around the horizontal axis, in radians
let lastClick = -CLICK_GAP_MS; // no sound yet, so the first stitch can sound at once
let scene = null; // the 3D view, when it works
let createScene = null; // loaded with the first 3D view
let ratio = Math.min(devicePixelRatio || 1, 2);
let time = 0; // seconds
let slow = 0; // seconds of slow frames in a row
let tuned = false; // the end tune plays once for each piece

// Start a new piece of work. Nothing of the old piece stays.
function choose(id) {
  pattern = PATTERNS.find((p) => p.id === id) ?? PATTERNS[0];
  document.querySelector('.name text').textContent = pattern.name;
  stitches = layoutStitches(pattern);
  document.querySelector('.name').style.setProperty('--wool', dominantColor(stitches));
  frame = focusOf(stitches, stitches.length);
  coverRadius = pattern.parts[0].rounds[0].r;
  covered = 0;
  work = createWork(stitches);
  spin = 0;
  pending = 0;
  tilt = 0;
  tuned = false;
  finishButton.disabled = false;
  autoButton.disabled = false;
  canvas.dataset.done = 'false';
  canvas.dataset.object = pattern.id;
  canvas.dataset.laid = '0';
  startScene(); // the 3D view holds the stitches of one pattern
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
const autoButton = document.createElement('button');
autoButton.type = 'button';
autoButton.className = 'button auto';
autoButton.setAttribute('aria-label', 'Turn by itself');
autoButton.setAttribute('aria-pressed', 'false');
autoButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5M20 12a8 8 0 0 1-14 5M18 3v4h-4M6 21v-4h4"/></svg>';
function setAuto(value) {
  auto = value;
  autoButton.setAttribute('aria-pressed', String(auto));
  canvas.dataset.auto = String(auto);
}
autoButton.addEventListener('click', () => setAuto(!auto));
const finishButton = document.createElement('button');
finishButton.type = 'button';
finishButton.className = 'button finish';
finishButton.setAttribute('aria-label', 'Finish toy');
finishButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5v14l10-7zM19 5v14"/></svg>';
finishButton.addEventListener('click', () => work.finish());
document.body.append(autoButton, finishButton);
setAuto(false);
const help = mountHelp({ ...HELP });
mountShare({ name: 'Yarn Planet', capture: () => [...document.querySelectorAll('canvas[data-layer]')], fill: '#fff', caption: 'A crochet toy, stitch by stitch' });
choose(new URLSearchParams(location.search).get('object'));

attachPointers(canvas, {
  down(p) { spud.lookAt(p.x, p.y); spud.react(); },
  move(p) {
    const turn = (p.x - p.prevX) / PX_PER_RADIAN;
    spin += turn;
    pending = Math.min(BACKLOG, pending + Math.abs(turn));
    if (work.done) tilt += (p.y - p.prevY) / PX_PER_RADIAN; // a finished piece turns all the way around, up and down too
    spud.lookAt(p.x, p.y);
  },
});

startLoop((dt) => {
  if (!help.isOpen) {
    if (auto) { // the same as a swipe that never ends: it turns the piece and, while the work goes on, makes stitches
      spin += AUTO_RATE * dt;
      if (!work.done) pending = Math.min(BACKLOG, pending + AUTO_RATE * dt);
    }
    const before = work.laid;
    const use = Math.min(pending, MAX_ROUNDS_PER_SECOND * dt * TAU); // the work takes the backlog at its top speed
    work.spin(use, dt);
    pending -= use;
    const now = performance.now();
    if (!auto && !work.done && work.laid > before && now - lastClick > CLICK_GAP_MS) {
      lastClick = now;
      sound.playNote(220, { instrument: 'guitar' });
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
    setAuto(false);
    autoButton.disabled = finishButton.disabled = true;
    pending = 0;
    spin = 0;
    const finished = work;
    [0, 2, 3, 5].forEach((note, i) => setTimeout(() => {
      if (work === finished) sound.playNote(SCALE[note] / 2, { instrument: 'guitar' });
    }, (i + 1) * TUNE_GAP_MS));
  }
  time += dt;
  if (scene) {
    scene.render({ laid: work.laid, spin, tilt, time, calm, done: work.done });
    ctx.clearRect(0, 0, size.width, size.height); // the 2D canvas has only Spud on it, under the yarn
    const base = scene.toScreen(0, coverRadius * 0.5, 0);
    const side = scene.toScreen(coverRadius, coverRadius * 0.5, 0);
    if (!work.done) spud.draw(ctx, { x: base.x, y: base.y, r: Math.abs(side.x - base.x) * scene.spudHide });
    slow = dt * 1000 > SLOW_MS ? slow + dt : 0; // a slow phone gets a less sharp picture
    if (slow > SLOW_FOR && ratio > 1) {
      ratio = Math.max(1, ratio - SHARP_STEP);
      scene.setPixelRatio(ratio);
      slow = 0;
    }
  } else drawFlat(ctx, { ...size, stitches, laid: work.laid, spin, tilt, frame, spud, rootRadius: coverRadius });
});
