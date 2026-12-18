import { fitCanvas, startLoop } from '../shared/canvas.js';
import { mountButtons } from '../shared/buttons.js';
import { mountHelp } from '../shared/help.js';
import { mountShare } from '../shared/share.js';
import { createSound } from '../shared/sound.js';
import { createSpud } from '../shared/spud.js';
import { createGarden, gripPoint } from './scene.js';
import { sections } from './help.js';
import { crank, pegs, connected, rotation } from './garden.js';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const sound = createSound();
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const spud = createSpud({ calm: true });
const gears = new Map([[crank, '#ffb416']]);
const colors = ['#ff6155', '#22efcd', '#a873ff'];
const tray = colors.map((color, i) => ({ color, x: 105 + i * 110, y: 487 }));
const ink = '#173647';
const cream = '#fff0b7';
const tau = Math.PI * 2;
let active = connected(gears);
let angle = 0, speed = 0.7, drag;
let scale, left, top;

mountButtons(sound);
const help = mountHelp({ title: 'How to play Gear Garden', sections });
mountShare({ name: 'Gear Garden', capture: () => [canvas], caption: 'Gears open the flowers' });

function oval(x, y, rx, ry, color, tilt = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, tilt, 0, tau);
  ctx.fill();
}

function gear(x, y, color, turn, powered, handle = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.fillStyle = color;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    for (const [offset, r] of [[-0.31, 44], [-0.18, 55], [0.18, 55], [0.31, 44]]) {
      const a = (i + offset) * tau / 12;
      ctx.lineTo(r * Math.cos(a), r * Math.sin(a));
    }
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  oval(0, 0, 37, 37, '#ffffff55');
  oval(0, 0, 34, 34, color);
  for (let i = 0; i < 6; i++) {
    ctx.rotate(tau / 6);
    oval(24, 0, 7, 8, ink);
  }
  oval(0, 0, 14, 14, ink);
  oval(0, 0, 9, 9, powered ? cream : '#719199');
  if (handle) {
    ctx.fillStyle = ink;
    ctx.fillRect(0, -7, 31, 14);
    oval(0, 0, 9, 9, cream);
    oval(31, 0, 13, 13, ink);
    oval(31, 0, 11, 11, '#fe4036');
    oval(31, 0, 4, 4, cream);
  }
  ctx.restore();
}

function flower(x, color, open) {
  ctx.fillStyle = '#7ed78d';
  ctx.fillRect(x - 3, 48, 6, 97);
  for (const side of [-1, 1]) oval(x + side * 14, 87, 18, 8, '#89df9c', -side * 0.5);
  if (!open) {
    oval(x, 54, 13, 19, color);
    oval(x, 64, 14, 8, '#7ed78d');
    return;
  }
  for (let i = 0; i < 8; i++) {
    const a = i * tau / 8;
    oval(x + Math.cos(a) * 21, 46 + Math.sin(a) * 21, 17, 11, color, a);
  }
  oval(x, 46, 16, 16, cream);
  for (const side of [-1, 1]) oval(x + side * 6, 46, 2, 4, ink);
}

function drawFlat() {
  ctx.fillStyle = '#092b39aa';
  ctx.beginPath();
  ctx.roundRect(32, 422, 366, 130, 65);
  ctx.fill();
  tray.forEach(p => gear(p.x, p.y, p.color, 0, false));
  pegs.forEach(({ x, y }, i) => {
    if (i < 4) flower(x, colors[i % 3], active.has(i));
    oval(x, y, 43, 43, '#ffffff10');
    oval(x, y, 15, 15, ink);
    oval(x, y, 10, 10, drag?.target === i ? cream : '#94b9b4');
    oval(x - 3, y - 3, 3, 3, '#ffffff88');
    if (gears.has(i) && (i === crank || drag?.source !== i)) {
      gear(x, y, gears.get(i), rotation(i, active.has(i) ? angle : 0), active.has(i), i === crank);
    }
  });
}

const orbit = document.querySelector('.orbit');
const render = createGarden(tray, draw);
let viewing = false;
let turn;
function setView(on) {
  viewing = on;
  turn = drag = null;
  orbit.ariaPressed = String(on);
  canvas.style.cursor = on ? 'grab' : 'pointer';
}
orbit.onclick = () => {
  setView(!viewing);
  draw();
};

function draw() {
  ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  ctx.save();
  ctx.translate(left, top);
  ctx.scale(scale, scale);
  const rendered = render?.(ctx, { gears, active, drag, angle, scale, viewing, turn });
  orbit.hidden = !rendered;
  if (!rendered && viewing) setView(false);
  if (!rendered) drawFlat();
  spud.lookAt(65 + 30 * Math.cos(angle), 345 + 30 * Math.sin(angle));
  if (!viewing) spud.draw(ctx, { x: 38, y: 395, r: 27 });
  if (!rendered && drag && drag.source !== crank) gear(drag.x, drag.y, drag.color, 0, false);
  ctx.restore();
}

fitCanvas(canvas, (w, h) => {
  scale = Math.min(w / 430, (h - 72) / 565);
  left = (w - scale * 430) / 2;
  top = 68 + (h - 68 - scale * 565) / 2;
  draw();
});
startLoop(dt => {
  if (calm.matches || help.isOpen) return;
  if (drag?.source !== crank) angle += dt * speed;
  spud.update(dt);
  draw();
});

function point(event) {
  const box = canvas.getBoundingClientRect();
  return { x: (event.clientX - box.left - left) / scale, y: (event.clientY - box.top - top) / scale };
}

function hit(list, p) {
  return list.findIndex(q => Math.hypot(q.x - p.x, q.y - p.y) < 50);
}

canvas.onpointerdown = event => {
  if (drag || turn || event.button !== 0) return;
  if (viewing) {
    canvas.setPointerCapture(event.pointerId);
    turn = { id: event.pointerId, dx: 0, dy: 0, ...point(event) };
    return;
  }
  const p = point(event);
  const grip = orbit.hidden ? null : gripPoint(p);
  const onGrip = grip && Math.hypot(grip.x - 31 * Math.cos(angle), grip.y - 31 * Math.sin(angle)) < 18;
  const source = onGrip ? crank : hit(pegs, p);
  const color = gears.get(source) ?? tray[hit(tray, p)]?.color ?? colors[source % 3];
  if (!color) return;
  canvas.setPointerCapture(event.pointerId);
  drag = { ...p, start: p, source, color, onGrip, id: event.pointerId };
};
canvas.onpointermove = event => {
  if (turn?.id === event.pointerId) {
    const p = point(event);
    turn.dx = p.x - turn.x;
    turn.dy = p.y - turn.y;
    Object.assign(turn, p);
    draw();
    return;
  }
  if (drag?.id !== event.pointerId) return;
  const p = point(event);
  if (drag.source === crank) {
    const { start, onGrip } = drag;
    if (Math.hypot(p.x - start.x, p.y - start.y) >= 12) drag.turned = true;
    if (!drag.turned) return;
    const relative = point => onGrip ? gripPoint(point) :
      { x: point.x - pegs[crank].x, y: point.y - pegs[crank].y };
    const { x, y } = relative(p);
    if (Math.hypot(x, y) < 8) return;
    const { x: dx, y: dy } = relative(drag);
    const delta = Math.atan2(dx * y - dy * x, dx * x + dy * y);
    angle += delta;
    if (Math.abs(delta) > 0.01) speed = Math.sign(delta) * Math.abs(speed);
    Object.assign(drag, p);
    draw();
    return;
  }
  Object.assign(drag, p, { target: hit(pegs, p) });
  draw();
};
canvas.onlostpointercapture = event => {
  if (turn?.id === event.pointerId) turn = null;
  if (drag?.id === event.pointerId) {
    drag = null;
    draw();
  }
};
canvas.onpointerup = event => {
  if (drag?.id !== event.pointerId) return;
  const { source, color, start, turned } = drag;
  drag = null;
  const p = point(event);
  const target = hit(pegs, p);
  const tap = Math.hypot(p.x - start.x, p.y - start.y) < 12;
  if (source === crank && turned) return;
  if (source === crank && tap) {
    if (calm.matches) angle += tau / 12;
    else speed *= -1;
  } else if (source === crank || target < 0 || (gears.has(target) && !(tap && source === target))) {
    draw();
    return;
  } else if (gears.has(target)) {
    gears.delete(target);
  } else {
    gears.delete(source);
    gears.set(target, color);
  }
  const before = active;
  active = connected(gears);
  const blooms = [...active].filter(i => i < 4);
  canvas.ariaLabel = `Gear Garden, ${gears.size} gears, ${blooms.length} open flowers`;
  sound.playNote(185, { instrument: 'tabla' });
  for (const i of blooms) {
    if (!before.has(i)) sound.playNote([523, 659, 784, 880][i], { instrument: 'xylophone' });
  }
  if (!calm.matches) spud.react();
  draw();
};
