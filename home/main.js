import { createSpud } from '../shared/spud.js';
import { fitCanvas, startLoop } from '../shared/canvas.js';
import { attachPointers } from '../shared/input.js';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const spud = createSpud({ calm: matchMedia('(prefers-reduced-motion: reduce)').matches });
let size = { width: 0, height: 0 };

fitCanvas(canvas, (width, height) => { size = { width, height }; });

addEventListener('pointermove', (event) => {
  const box = canvas.getBoundingClientRect();
  spud.lookAt(event.clientX - box.left, event.clientY - box.top);
});
attachPointers(canvas, { down: (p) => { spud.lookAt(p.x, p.y); spud.react(); } });

startLoop((dt) => {
  spud.update(dt);
  ctx.clearRect(0, 0, size.width, size.height);
  const r = Math.min(size.width, size.height) * 0.36;
  spud.draw(ctx, { x: size.width / 2, y: size.height * 0.56, r });
});
