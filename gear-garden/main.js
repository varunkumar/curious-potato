import { fitCanvas, startLoop } from '../shared/canvas.js';
import { mountButtons } from '../shared/buttons.js';
import { mountHelp } from '../shared/help.js';
import { createSound } from '../shared/sound.js';
import { createSpud } from '../shared/spud.js';
import { sections } from './help.js';
import { crank, pegs, connected, rotation } from './garden.js';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const sound = createSound();
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const spud = createSpud({ body: null, calm: true });
const gears = new Map([[crank, '#ffbf40']]);
const colors = ['#ff8877', '#59deca', '#bb9bff'];
const tray = colors.map((color, i) => ({ color, x: 105 + i * 110, y: 487 }));
const ink = '#173647';
const cream = '#fff0b7';
const tau = Math.PI * 2;
let active = connected(gears);
let angle = 0, speed = 0.7, drag;
let scale, left, top;

mountButtons(sound);
const help = mountHelp({ title: 'How to play Gear Garden', sections });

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
    ctx.save();
    ctx.rotate(-turn);
    ctx.beginPath();
    ctx.moveTo(52 - x, 382 - y);
    ctx.lineTo(30 * Math.cos(turn), 30 * Math.sin(turn));
    ctx.lineCap = 'round';
    ctx.lineWidth = 13;
    ctx.stroke();
    ctx.strokeStyle = '#cf914e';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = cream;
    ctx.fillRect(0, -5, 30, 10);
    oval(30, 0, 12, 12, ink);
    oval(30, 0, 9, 9, '#ff694d');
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

function draw() {
  ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  ctx.save();
  ctx.translate(left, top);
  ctx.scale(scale, scale);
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
  spud.lookAt(65 + 30 * Math.cos(angle), 345 + 30 * Math.sin(angle));
  spud.draw(ctx, { x: 38, y: 395, r: 27 });
  if (drag && drag.source !== crank) gear(drag.x, drag.y, drag.color, 0, false);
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
  angle += dt * speed;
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
  if (drag || event.button !== 0) return;
  const p = point(event);
  const source = hit(pegs, p);
  const color = gears.get(source) ?? tray[hit(tray, p)]?.color ?? colors[source % 3];
  if (!color) return;
  canvas.setPointerCapture(event.pointerId);
  drag = { ...p, start: p, source, color, id: event.pointerId };
};
canvas.onpointermove = event => {
  if (drag?.id !== event.pointerId || drag.source === crank) return;
  const p = point(event);
  Object.assign(drag, p, { target: hit(pegs, p) });
  draw();
};
canvas.onlostpointercapture = event => {
  if (drag?.id === event.pointerId) {
    drag = null;
    draw();
  }
};
canvas.onpointerup = event => {
  if (drag?.id !== event.pointerId) return;
  const { source, color, start } = drag;
  drag = null;
  const p = point(event);
  const target = hit(pegs, p);
  const tap = Math.hypot(p.x - start.x, p.y - start.y) < 12;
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
