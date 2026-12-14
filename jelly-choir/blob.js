const POINTS = 16;
const STIFF = 180;
const SPREAD = 120;
const DAMP = 4;

export function createBlob({ x, y, r }, { calm = false } = {}) {
  return {
    home: { x, y }, x, y, r, calm,
    offsets: new Float32Array(POINTS),
    speeds: new Float32Array(POINTS),
    vx: 0, vy: 0, mouth: 0, grabbed: false,
  };
}

// Push the outline in on the side of the touch.
export function pokeBlob(blob, px, py) {
  const angle = Math.atan2(py - blob.y, px - blob.x);
  const depth = blob.r * (blob.calm ? 0.125 : 0.25);
  for (let i = 0; i < POINTS; i++) {
    const facing = Math.max(0, Math.cos((i / POINTS) * Math.PI * 2 - angle));
    blob.offsets[i] -= depth * facing ** 3;
  }
  blob.mouth = 1;
}

export function dragBlob(blob, px, py) {
  const dx = px - blob.home.x;
  const dy = py - blob.home.y;
  const scale = Math.min(1, (blob.r * 1.5) / (Math.hypot(dx, dy) || 1));
  blob.x = blob.home.x + dx * scale;
  blob.y = blob.home.y + dy * scale;
  blob.vx = blob.vy = 0;
  blob.grabbed = true;
}

export function releaseBlob(blob) {
  blob.grabbed = false;
}

export function stepBlob(blob, dt) {
  const step = Math.min(dt, 1 / 30);
  const fade = Math.exp(-DAMP * step);
  const { offsets, speeds } = blob;
  const limit = blob.r * 0.5;

  for (let i = 0; i < POINTS; i++) {
    const neighbors = (offsets[(i + POINTS - 1) % POINTS] + offsets[(i + 1) % POINTS]) / 2 - offsets[i];
    speeds[i] = (speeds[i] + (-STIFF * offsets[i] + SPREAD * neighbors) * step) * fade;
  }
  for (let i = 0; i < POINTS; i++) {
    offsets[i] = Math.max(-limit, Math.min(limit, offsets[i] + speeds[i] * step));
  }

  if (!blob.grabbed) {
    blob.vx = (blob.vx - STIFF * (blob.x - blob.home.x) * step) * fade;
    blob.vy = (blob.vy - STIFF * (blob.y - blob.home.y) * step) * fade;
    blob.x += blob.vx * step;
    blob.y += blob.vy * step;
  }
  blob.mouth = Math.max(0, blob.mouth - step / 0.5);
}
