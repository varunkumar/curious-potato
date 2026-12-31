// The knee of a two-part leg from hip to foot. It bends to the front (-z).
export function knee(hip, foot, thigh, shin) {
  const d = foot.map((v, i) => v - hip[i]);
  const far = Math.hypot(...d), reach = Math.min(far, thigh + shin - 0.001);
  const along = (thigh * thigh - shin * shin + reach * reach) / (2 * reach);
  const out = Math.sqrt(Math.max(0, thigh * thigh - along * along));
  const dir = d.map((v) => v / far);
  const bend = [0, 0, -1].map((v, i) => v + dir[2] * dir[i]);
  const len = Math.hypot(...bend) || 1;
  return hip.map((v, i) => v + dir[i] * along + (bend[i] / len) * out);
}
