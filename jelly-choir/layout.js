const EDGE = 8;

export function layout(width, height) {
  const size = Math.max(14, Math.min(70, Math.min(width, height) * 0.1));
  const spud = { x: width / 2, y: 16 + size * 1.5, r: size };
  const top = spud.y + spud.r + 16;
  const room = height - top - 16;
  // A narrow screen keeps its rows, also when the lines make the space wider than tall.
  const flat = width >= height && (width >= 560 || height < 300);
  return { spud, blobs: flat ? row(width, top, room) : rows(width, top, room) };
}

// One row in a gentle arc: the middle sits lower than the ends.
function row(width, top, room) {
  const slot = (width - EDGE * 2) / 7;
  const r = Math.max(1, Math.min(slot * 0.44, room * 0.3, 90));
  const arc = Math.max(0, Math.min(room * 0.15, room - r * 2));
  const low = top + (room + arc) / 2;
  return Array.from({ length: 7 }, (_, i) => ({
    x: EDGE + slot * (i + 0.5),
    y: low - arc * ((i - 3) / 3) ** 2,
    r,
  }));
}

// Rows of 2, 3 and 2 for tall screens.
function rows(width, top, room) {
  const column = (width - EDGE * 2) / 3;
  const band = room / 3;
  const r = Math.max(1, Math.min(column * 0.44, band * 0.42, 90));
  return [[-0.55, 0.55], [-1, 0, 1], [-0.55, 0.55]].flatMap((offsets, k) =>
    offsets.map((o) => ({ x: width / 2 + o * column, y: top + band * (k + 0.5), r })));
}
