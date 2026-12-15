// Music notes that fly from a pressed blob to the top of the screen.
const LIFE = 1.8; // seconds
const MAX = 40;
const TAU = Math.PI * 2;

export function createNotes({ calm = false } = {}) {
  let notes = [];
  let made = 0;

  function place(note) {
    const t = note.age / LIFE;
    const rise = 1 - (1 - t) ** 1.6; // fast at the start, slower near the top
    note.y = note.startY * (1 - rise);
    note.x = note.startX + (calm ? 0 : Math.sin(note.age * 5) * note.size * 0.8 * note.side);
    note.alpha = 1 - t * t;
  }

  return {
    get list() { return notes; },
    add(blob, color) {
      made++;
      const note = {
        startX: blob.x, startY: blob.y - blob.r, size: blob.r * 0.28,
        side: made % 2 ? 1 : -1, pair: made % 3 === 0, age: 0, color,
      };
      place(note);
      notes.push(note);
      if (notes.length > MAX) notes.shift();
    },
    step(dt) {
      for (const note of notes) note.age += dt;
      notes = notes.filter((note) => note.age < LIFE);
      notes.forEach(place);
    },
    clear() { notes = []; },
    draw(ctx) {
      for (const note of notes) drawNote(ctx, note);
    },
  };
}

// One eighth note, or two joined by a beam.
function drawNote(ctx, { x, y, size, pair, color, alpha }) {
  const stem = size * 2.4;
  const heads = pair ? [-size * 0.9, size * 0.9] : [0];
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = ctx.strokeStyle = color;
  ctx.lineWidth = size * 0.3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const hx of heads) {
    ctx.beginPath();
    ctx.ellipse(hx, 0, size * 0.75, size * 0.55, -0.4, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx + size * 0.6, 0);
    ctx.lineTo(hx + size * 0.6, -stem);
    ctx.stroke();
  }
  ctx.beginPath();
  if (pair) {
    ctx.lineWidth = size * 0.5;
    ctx.moveTo(heads[0] + size * 0.6, -stem);
    ctx.lineTo(heads[1] + size * 0.6, -stem);
  } else {
    ctx.moveTo(size * 0.6, -stem);
    ctx.quadraticCurveTo(size * 1.8, -stem * 0.75, size * 1.3, -stem * 0.4);
  }
  ctx.stroke();
  ctx.restore();
}
