import { createLantern } from './model.js';
import { createSound, SCALE } from '../shared/sound.js';
import { createSpud } from '../shared/spud.js';
import { fitCanvas, startLoop } from '../shared/canvas.js';
import { attachPointers } from '../shared/input.js';
import { mountButtons } from '../shared/buttons.js';
import { mountHelp } from '../shared/help.js';
import { mountShare } from '../shared/share.js';
import { HELP } from './help.js';
import { createBreath } from './breath.js';
import { draw, layout } from './draw.js';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sound = createSound();
const spud = createSpud({ calm });
const breath = createBreath();
const model = createLantern();
const fingers = new Set();
let size = { width: 0, height: 0 };
let place;
let drone = null;
let time = 0; // seconds, and it stands still with reduced motion

fitCanvas(canvas, (width, height) => {
  size = { width, height };
  place = layout(width, height);
});

mountButtons(sound);
const help = mountHelp({ ...HELP, onOpen: release });
mountShare({ name: 'Lantern Breath', capture: () => [canvas], caption: 'Breathe with the lantern' });

function release() {
  fingers.clear();
  breath.hold(false);
  drone?.set(0);
}

attachPointers(canvas, {
  down(p) {
    fingers.add(p.id);
    breath.hold(true);
    spud.lookAt(p.x, p.y);
    spud.react(0.4);
  },
  move(p) { spud.lookAt(p.x, p.y); },
  up(p) {
    fingers.delete(p.id);
    if (!fingers.size) breath.hold(false);
  },
});
addEventListener('blur', release);
// The frames stop in a hidden tab, so stop the tone here.
document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });

startLoop((dt) => {
  if (!help.isOpen) {
    const { full } = breath.step(dt);
    if (full) sound.playNote(SCALE[2], { instrument: 'bell' });
    drone ??= sound.drone(SCALE[0] / 2);
    drone?.set(breath.state.fill);
    spud.update(dt);
    if (!calm) time += dt;
  }
  draw(ctx, { ...size, place, state: breath.state, time, spud, model });
});
