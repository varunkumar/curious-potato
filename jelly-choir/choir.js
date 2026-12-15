import { createBlob, pokeBlob, dragBlob, releaseBlob, stepBlob } from './blob.js';
import { layout } from './layout.js';

// C major pentatonic, from C4 to D5.
export const NOTES = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33];

const inside = (blob, x, y) => Math.hypot(x - blob.x, y - blob.y) < blob.r;

// Position (0..1) of the point on the pointer's last move that is closest to the blob.
function closest(blob, p) {
  const dx = p.x - p.prevX;
  const dy = p.y - p.prevY;
  const t = ((blob.x - p.prevX) * dx + (blob.y - p.prevY) * dy) / (dx * dx + dy * dy || 1);
  return Math.max(0, Math.min(1, t));
}
const crosses = (blob, p, t) =>
  inside(blob, p.prevX + (p.x - p.prevX) * t, p.prevY + (p.y - p.prevY) * t);

export function createChoir({ width, height, onSing, calm = false }) {
  const pointers = new Map();
  let blobs = [];
  let spud;

  function resize(w, h) {
    const next = layout(w, h);
    spud = next.spud;
    blobs = next.blobs.map((spot) => createBlob(spot, { calm }));
    pointers.clear();
  }

  function sing(index, fromX, fromY) {
    pokeBlob(blobs[index], fromX, fromY);
    onSing(index, NOTES[index]);
  }

  function down(p) {
    const touched = new Set();
    const hit = blobs.findIndex((b) => inside(b, p.x, p.y));
    const free = hit >= 0 && !blobs[hit].grabbed;
    const grip = free ? { x: p.x - blobs[hit].x, y: p.y - blobs[hit].y } : null;
    pointers.set(p.id, { grabbed: free ? hit : null, grip, touched });
    if (hit < 0) return;
    touched.add(hit);
    if (free) blobs[hit].grabbed = true;
    sing(hit, p.x, p.y);
  }

  function move(p) {
    const pointer = pointers.get(p.id);
    if (!pointer) return;
    blobs
      .map((blob, i) => ({ blob, i, t: closest(blob, p) }))
      .filter(({ i }) => i !== pointer.grabbed)
      .sort((a, b) => a.t - b.t)
      .forEach(({ blob, i, t }) => {
        if (crosses(blob, p, t) && !pointer.touched.has(i)) sing(i, p.prevX, p.prevY);
        if (inside(blob, p.x, p.y)) pointer.touched.add(i);
        else pointer.touched.delete(i);
      });
    if (pointer.grabbed !== null) {
      dragBlob(blobs[pointer.grabbed], p.x - pointer.grip.x, p.y - pointer.grip.y);
    }
  }

  function up(p) {
    const pointer = pointers.get(p.id);
    if (!pointer) return;
    if (pointer.grabbed !== null) releaseBlob(blobs[pointer.grabbed]);
    pointers.delete(p.id);
  }

  resize(width, height);

  return {
    get blobs() { return blobs; },
    get spud() { return spud; },
    resize, down, move, up,
    // A wobble with no sound of its own, for the replay.
    poke(index) { pokeBlob(blobs[index], blobs[index].x, blobs[index].y + blobs[index].r); },
    step(dt) { for (const blob of blobs) stepBlob(blob, dt); },
  };
}
