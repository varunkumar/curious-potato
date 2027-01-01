import { createSound } from '../shared/sound.js';
import { mountTitle } from './title.js';
import { createSpud } from '../shared/spud.js';
import { startLoop } from '../shared/canvas.js';
import { mountButtons } from '../shared/buttons.js';
import { mountHelp } from '../shared/help.js';
import { mountShare } from '../shared/share.js';
import { HELP } from './help.js';
import { createPanel } from './panel.js';
import { SCENES } from './scenes/list.js';
import { buildPrompt, initialState, lookOf, sceneOf, setCamera, setLook, setScene, toggleLayer } from './prompt.js';
import { createStudioSound } from './sound.js';
import { createGate, createPace, isPhone, limitsFor } from './pace.js';

const $ = (selector) => document.querySelector(selector);
const canvas = $('canvas[data-layer="gl"]');
const flatCanvas = $('canvas[data-layer="flat"]');
const labels = $('.labels');
const sheet = $('.sheet');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const studioSound = createStudioSound();
const sound = createSound({ onAudioChange: studioSound.attach });
const spud = createSpud({ calm });
const pace = createPace();
const gate = createGate(limitsFor(isPhone()).fps);
// A link can name a picture: ?scene=track&style=cinematic&on=textures,glow&camera=side
function fromLink(query) {
  const asked = new URLSearchParams(query);
  let next = setCamera(setLook(setScene(initialState(), asked.get('scene')), asked.get('style')), asked.get('camera'));
  // A link that names its layers gets exactly those.
  if (asked.has('on')) next = { ...next, on: [] };
  for (const id of (asked.get('on') ?? '').split(',')) if (!next.on.includes(id)) next = toggleLayer(next, id);
  return next;
}
let state = fromLink(location.search);
let studio = null; // the 3D one, when the browser can show it
let flat = null; // the 2D one, made at the first flat style
let loadingFlat = false;
const isFlat = () => !!lookOf(state.look).flat;
const current = () => (isFlat() ? flat : studio);
const surface = () => (isFlat() ? flatCanvas : canvas);
let time = 0;
let lacks = []; // layers that this scene cannot show
const shownState = () => ({ ...state, on: state.on.filter((id) => !lacks.includes(id)) });
mountTitle($('h1 canvas'), 'POCKET WORLDS', { calm });

function button(text, click, className = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = className;
  b.textContent = text;
  b.addEventListener('click', click);
  return b;
}
const panel = createPanel($('.pane'), {
  style: (id) => change(setLook(state, id)),
  camera: (id) => change(setCamera(state, id)),
  layer: (id) => { change(toggleLayer(state, id)); spud.react(); },
  tune: () => current()?.tune(panel.values),
  reset: () => { current()?.tune(panel.values); current()?.center(); },
});
// The pane is made again when its rows change. This waits for its own event to end.
const relist = () => queueMicrotask(() => panel.show(state, { others: sceneOf(state.scene).others, lacks }));

const scenes = $('dialog.scenes');
function markScene() {
  $('.scene span').textContent = sceneOf(state.scene).name;
  $('.scene').setAttribute('aria-label', `Scene: ${sceneOf(state.scene).name}`);
  for (const b of $('.grid').children) b.setAttribute('aria-pressed', String(b.dataset.id === state.scene));
}

function change(next) {
  if (next === state) return;
  const rows = next.look !== state.look || next.scene !== state.scene;
  const wasFlat = isFlat();
  state = next;
  if (rows) { markScene(); relist(); }
  if (wasFlat === isFlat()) current()?.setState(state);
  else swap();
}

// Shows the canvas of the style, and gives its studio the state.
async function swap() {
  document.body.dataset.paint = isFlat() ? 'flat' : 'gl';
  if (isFlat()) {
    labels.hidden = true;
    if (!flat && !loadingFlat) {
      loadingFlat = true;
      const { createFlatStudio } = await import('./flat/studio.js');
      flat = createFlatStudio(flatCanvas, { onScene: (made) => { flatActions = made.actions; if (isFlat()) showActions(made); } });
      loadingFlat = false;
    } else if (flat) showActions({ actions: flatActions });
  } else if (solid) showActions(solid);
  fit();
  current()?.setState(state);
  current()?.tune(panel.values);
}
let flatActions = [];
let solid = null; // what the 3D scene offers

$('.grid').replaceChildren(...SCENES.map((s) => {
  const b = button(s.name, () => { change(setScene(state, s.id)); scenes.close(); });
  b.dataset.id = s.id;
  b.prepend(Object.assign(new Image(240, 160), { src: `/pocket-worlds/thumbs/${s.id}.jpg`, alt: '', loading: 'lazy' }));
  return b;
}));
$('.scene').addEventListener('click', () => scenes.showModal());
scenes.querySelector('.shut').addEventListener('click', () => scenes.close());
markScene();
panel.show(state, { others: sceneOf(state.scene).others });

const dialog = $('dialog.prompt');
const own = dialog.querySelector('#own');
const result = dialog.querySelector('textarea[readonly]');
const status = dialog.querySelector('[role="status"]');
async function copy() {
  result.value = buildPrompt(shownState(), own.value, panel.values);
  status.textContent = 'Select the text to copy it.';
  try {
    await navigator.clipboard.writeText(result.value);
    status.textContent = 'Copied.';
  } catch {
    result.select();
  }
}
dialog.querySelector('.shut').addEventListener('click', () => dialog.close());
own.addEventListener('change', copy);
own.addEventListener('input', () => { result.value = buildPrompt(shownState(), own.value, panel.values); });
$('.copy').addEventListener('click', () => { dialog.showModal(); copy(); });
// The buttons of a scene. The scene moves things, and the studio makes the sound.
function showActions(made) {
  lacks = isFlat() ? [] : [!made.ground?.paved && 'wet', !made.wheels?.length && 'splashes', !made.lamps?.length && 'beams'].filter(Boolean);
  relist();
  $('.acts').replaceChildren(...(made.actions ?? []).map(({ label, sound: name, run }) => button(label, () => {
    run();
    studioSound[name]?.();
    spud.react();
  })));
}

// One finger turns the view, two fingers or the mouse wheel zoom, a double tap puts it back.
const fingers = new Map();
const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
for (const view of [canvas, flatCanvas]) {
  view.addEventListener('pointerdown', (event) => {
    view.setPointerCapture(event.pointerId);
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  });
  view.addEventListener('pointermove', (event) => {
    const last = fingers.get(event.pointerId);
    if (!last) return;
    const before = fingers.size === 2 ? spread() : 0;
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (fingers.size === 2) current()?.zoom(before / Math.max(1, spread()));
    else current()?.drag(event.clientX - last.x, event.clientY - last.y);
  });
  for (const type of ['pointerup', 'pointercancel']) view.addEventListener(type, (event) => fingers.delete(event.pointerId));
  view.addEventListener('wheel', (event) => { event.preventDefault(); current()?.zoom(Math.exp(event.deltaY * 0.001)); }, { passive: false });
  view.addEventListener('dblclick', () => current()?.center());
}

$('.horn').addEventListener('click', () => { studioSound.horn(); spud.react(); });

mountButtons(sound);
const help = mountHelp({ ...HELP });
mountShare({
  name: 'Pocket Worlds',
  capture: () => (current() ? [surface()] : []),
  caption: () => `${sceneOf(state.scene).name}, ${lookOf(state.look).name}`,
});

const side = matchMedia('(min-width: 900px)'); // the panel is at the side there, so it hides nothing
const fit = () => current()?.resize(surface().clientWidth, surface().clientHeight, side.matches ? 0 : sheet.offsetHeight);
for (const view of [canvas, flatCanvas]) new ResizeObserver(fit).observe(view);
new ResizeObserver(fit).observe(sheet);

async function start() {
  document.body.dataset.view = 'flat';
  if (typeof WebGL2RenderingContext === 'undefined') return;
  try {
    const [{ createStudio }, { createBody }] = await Promise.all([import('./studio.js'), import('../shared/spud-3d.js')]);
    const spudBody = createBody();
    if (!spudBody) return; // no 3D Spud, so no 3D scene
    studio = createStudio(canvas, { spudBody, labels, onScene: (made) => { solid = made; if (!isFlat()) showActions(made); }, sfx: (name) => studioSound.cue?.(name) });
    document.body.dataset.view = 'gl';
    if (!isFlat()) swap();
  } catch (error) {
    console.warn('Pocket Worlds stays flat:', error);
    studio = null;
  }
}
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  studio?.dispose();
  studio = null;
  document.body.dataset.view = 'flat';
  labels.hidden = true;
});
canvas.addEventListener('webglcontextrestored', start);
if (isFlat()) swap(); // a flat picture needs no 3D graphics

const hush = () => studioSound.update(0, { audio: state.scene, speed: 0, quiet: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); }); // the loop stops there

startLoop((tick) => {
  const dt = gate(tick);
  if (!dt) return;
  const { speed } = panel.values;
  if (!help.isOpen) {
    spud.update(dt);
    if (!calm) time += dt;
  }
  const strain = state.on.includes('jump') && time % 6 < 1.1 ? 1 : state.on.includes('bounce') ? Math.max(0, Math.sin(time * 2.3)) ** 8 : 0;
  studioSound.update(dt, { audio: state.scene, speed: calm ? 0 : speed, rain: state.on.includes('rain'), quiet: help.isOpen || document.hidden, strain });
  if (state.on.includes('splashes') && speed && !calm && Math.random() < dt * 1.5) studioSound.cue('puddle');
  const shown = current();
  if (!shown) return;
  const { eyeX, eyeY, blink, bounce } = spud.state;
  shown.render({ dt: help.isOpen ? 0 : dt, calm, pose: { eyeX, eyeY, blink, happy: Math.abs(bounce) }, speed });
  if (pace(performance.now())) shown.soften();
});
start();
