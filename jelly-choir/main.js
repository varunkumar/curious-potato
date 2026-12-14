import { colors } from '../shared/colors.js';
import { createSound } from '../shared/sound.js';
import { createSpud } from '../shared/spud.js';
import { fitCanvas, startLoop } from '../shared/canvas.js';
import { attachPointers } from '../shared/input.js';
import { mountButtons } from '../shared/buttons.js';
import { createChoir } from './choir.js';
import { drawBlob } from './draw.js';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sound = createSound();
const spud = createSpud({ calm });
let size = { width: 0, height: 0 };
let choir;
let time = 0;

function onSing(index, freq) {
  sound.playNote(freq);
  spud.react();
}

const fit = fitCanvas(canvas, (width, height) => {
  size = { width, height };
  if (choir) choir.resize(width, height);
  else choir = createChoir({ width, height, onSing, calm });
});

mountButtons(sound);

addEventListener('pointermove', (event) => {
  const box = canvas.getBoundingClientRect();
  spud.lookAt(event.clientX - box.left, event.clientY - box.top);
});
attachPointers(canvas, {
  down(p) {
    // A touch can come before the first frame, while the layout still has the old size.
    fit();
    spud.lookAt(p.x, p.y);
    const { x, y, r } = choir.spud;
    if (Math.hypot(p.x - x, p.y - y) < r) spud.react();
    choir.down(p);
  },
  move: (p) => choir.move(p),
  up: (p) => choir.up(p),
});

startLoop((dt) => {
  time += dt;
  choir.step(dt);
  spud.update(dt);
  ctx.clearRect(0, 0, size.width, size.height);
  spud.draw(ctx, choir.spud);
  choir.blobs.forEach((blob, i) => drawBlob(ctx, blob, colors.blobs[i], time));
});
