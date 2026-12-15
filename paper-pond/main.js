import { createSound, SCALE } from '../shared/sound.js';
import { createSpud } from '../shared/spud.js';
import { fitCanvas, startLoop } from '../shared/canvas.js';
import { attachPointers } from '../shared/input.js';
import { mountButtons } from '../shared/buttons.js';
import { mountHelp } from '../shared/help.js';
import { HELP } from './help.js';
import { createRipples } from './ripples.js';
import { createBoats } from './boats.js';
import { drawFlat } from './flat.js';

const TAP = 1; // strength of a tap drop
const WAKE = 0.5; // strength of the longest wake that one move makes
const RING = 0.8; // strength of the ring when a boat rings a lily
const FAST = 2; // a calm pond fades twice as fast

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sound = createSound();
const spud = createSpud({ calm });
const ripples = createRipples({ size: matchMedia('(pointer: coarse)').matches ? 128 : 256 });
let size = { width: 0, height: 0 };
let pond;

fitCanvas(canvas, (width, height) => {
  size = { width, height };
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
  }
  drawFlat(ctx, { ...size, ripples, boats: pond.boats, lilies: pond.lilies, spud });
});
