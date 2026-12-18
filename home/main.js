import { createSpud } from '../shared/spud.js';
import { fitCanvas, startLoop } from '../shared/canvas.js';
import { attachPointers } from '../shared/input.js';

// Each toy button rings a note, like a toy piano. Sound starts after the first touch.
const NOTES = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880];
let audio;
const ring = (index) => {
  if (!audio || audio.state !== 'running') return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = 'triangle';
  osc.frequency.value = NOTES[index % NOTES.length];
  gain.gain.setValueAtTime(0.0001, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.18, audio.currentTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.45);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 0.5);
};
addEventListener('pointerdown', () => {
  audio ??= new AudioContext();
  audio.resume();
}, { once: true });
document.querySelectorAll('li').forEach((item, index) => {
  item.style.setProperty('--i', index);
  const link = item.querySelector('a');
  link.addEventListener('pointerdown', () => ring(index));
  link.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') ring(index); });
  link.addEventListener('focus', () => ring(index));
});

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
