// The title: the words built of small isometric cubes, with Spud hopping beside them.
import { createSpud } from '../shared/spud.js';

const FONT = {
  P: ['###', '#.#', '###', '#..', '#..'], O: ['###', '#.#', '#.#', '#.#', '###'], C: ['###', '#..', '#..', '#..', '###'],
  K: ['#.#', '#.#', '##.', '#.#', '#.#'], E: ['###', '#..', '##.', '#..', '###'], T: ['###', '.#.', '.#.', '.#.', '.#.'],
  W: ['#...#', '#...#', '#.#.#', '#.#.#', '.#.#.'], R: ['##.', '#.#', '##.', '#.#', '#.#'], L: ['#..', '#..', '#..', '#..', '###'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'], S: ['###', '#..', '###', '..#', '###'],
};

export function voxels(text) {
  const cubes = [];
  let x = 0, word = 0;
  for (const letter of text) {
    if (letter === ' ') { x += 2; word++; continue; }
    FONT[letter].forEach((row, y) => [...row].forEach((mark, i) => { if (mark === '#') cubes.push({ x: x + i, y, word }); }));
    x += FONT[letter][0].length + 1;
  }
  return { cubes, columns: x - 1 };
}

const COLORS = [['#ffe27a', '#e8a93a', '#b8761f'], ['#a9ecff', '#4bb8d8', '#2b7fa3']]; // top, left, right of each word

function cube(ctx, x, y, s, [top, left, right]) {
  const w = s * 0.62, h = s * 0.34;
  const face = (color, points) => {
    ctx.beginPath();
    points.forEach(([px, py], i) => (i ? ctx.lineTo(x + px, y + py) : ctx.moveTo(x + px, y + py)));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };
  face(left, [[-w, 0], [0, h], [0, h + s], [-w, s]]);
  face(right, [[w, 0], [0, h], [0, h + s], [w, s]]);
  face(top, [[0, -h], [w, 0], [0, h], [-w, 0]]);
}

// A thick dark rim and a drop below the letters keep them clear on a bright or busy scene.
function rim(ctx, x, y, s) {
  const w = s * 0.62, h = s * 0.34;
  ctx.beginPath();
  [[0, -h], [w, 0], [w, s], [0, h + s], [-w, s], [-w, 0]].forEach(([px, py], i) => (i ? ctx.lineTo(x + px, y + py) : ctx.moveTo(x + px, y + py)));
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
}

export function mountTitle(canvas, text, { calm = false } = {}) {
  const made = voxels(text);
  const cell = 4.05, hero = 40, width = Math.ceil(made.columns * cell + hero), height = 52;
  const ratio = Math.min(devicePixelRatio || 1, 3);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  const spud = createSpud({ calm });
  let previous = null, time = 0;
  function frame(now) {
    const dt = previous === null ? 0 : Math.min((now - previous) / 1000, 1 / 30);
    previous = now;
    time += dt;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = ctx.strokeStyle = '#181134';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    for (const drop of [2.5, 0]) for (const c of made.cubes) rim(ctx, 4 + c.x * cell + drop * 0.6, 14 + c.y * cell * 1.15 + drop, cell);
    for (const c of made.cubes) cube(ctx, 4 + c.x * cell, 14 + c.y * cell * 1.15, cell, COLORS[c.word]);
    const hop = calm ? 0 : Math.abs(Math.sin(time * 3)) * 6;
    spud.lookAt(Math.sin(time * 0.7) * 200, 20);
    spud.update?.(dt);
    spud.draw(ctx, { x: width - hero / 2 + 3, y: 31 - hop, r: 16 });
    if (!calm) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
