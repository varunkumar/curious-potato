// The flat Canvas 2D view. It is the first view, and the fallback when WebGL2 is not there.
// It shows the toy from the side, and each stitch is a small ellipse.

const OUTLINE = 'rgb(142 120 160 / 0.05)'; // a stitch that is not laid yet
const EDGE = 'rgb(40 20 50 / 0.35)';
const FIT = 1.75;
const HIDE = 0.7; // Spud is this share of the first rounds, so the yarn covers him

// `frame` is `{ x, y, z, radius }` from `focusOf` for the whole toy. `spud` has `draw(ctx, { x, y, r })`.
export function drawFlat(ctx, { width, height, stitches, laid, spin, tilt = 0, frame, spud, rootRadius }) {
  ctx.clearRect(0, 0, width, height);
  const scale = Math.min(width / 1.23, height / FIT) / (2 * frame.radius);
  const [cos, sin] = [Math.cos(spin), Math.sin(spin)];
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const at = (s) => {
    const z = -s.x * sin + s.z * cos;
    const y = s.y - frame.y;
    return { x: width / 2 + (s.x * cos + s.z * sin) * scale, y: height / 2 - (y * ct - z * st) * scale, depth: z * ct + y * st };
  };
  if (laid < stitches.length) spud.draw(ctx, { x: width / 2, y: height / 2 + frame.y * scale - (rootRadius * 0.5) * scale, r: rootRadius * HIDE * scale });
  ctx.lineWidth = 1;
  for (const front of [false, true]) {
    for (let i = 0; i < stitches.length; i++) {
      const s = stitches[i];
      const p = at(s);
      if ((p.depth >= 0) !== front) continue;
      const lit = i < laid;
      const angle = Math.atan2(s.ux * cos + s.uz * sin, s.uy * ct - (s.uz * cos - s.ux * sin) * st);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, Math.max(1, s.w * 0.5 * scale), Math.max(1, s.h * 0.62 * scale), angle, 0, Math.PI * 2);
      if (lit) {
        ctx.fillStyle = s.color;
        ctx.fill();
        ctx.strokeStyle = EDGE;
        ctx.stroke();
      } else if (front) {
        ctx.fillStyle = OUTLINE;
        ctx.fill();
      }
    }
  }
}
