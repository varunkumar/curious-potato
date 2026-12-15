// The lines at the bottom: one for each blob color, time from left to right.
import { colors } from '../shared/colors.js';
import { held } from './song.js';

const LINES = 7;
const PAD = 24;
const PER_SECOND = 70; // pixels
const NEAR = 16; // pixels, for a tap on a note
const RULER = 16; // the strip with the times

export const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export const onRuler = (staff, y) => y < staff.y + RULER;

// From the top: blobs, then buttons, then lines.
export function composeLayout(width, height) {
  // One row of buttons on a wide screen or a short one. The same rule is in toolbar.css.
  const bar = width >= 900 || (height < 500 && width >= 560) ? 56 : 106;
  const staff = Math.round(Math.max(92, Math.min(200, height * 0.25))) + RULER;
  const stage = height - bar - staff;
  return { stage, bar: { y: stage, height: bar }, staff: { y: stage + bar, height: staff } };
}

const FOOT = 4; // keeps the lowest note off the edge
const lane = (staff) => (staff.height - RULER - FOOT) / LINES;
const floor = (staff) => staff.y + staff.height - FOOT;
export const lineY = (staff, note) => floor(staff) - lane(staff) * (note + 0.5);
export const noteAt = (staff, y) =>
  Math.max(0, Math.min(LINES - 1, Math.floor((floor(staff) - y) / lane(staff))));
export const xOf = (t, scroll) => PAD + t * PER_SECOND - scroll;
export const timeAt = (x, scroll) => Math.max(0, (x + scroll - PAD) / PER_SECOND);
export const maxScroll = (end, width) => Math.max(0, PAD + end * PER_SECOND - width / 2);

export function pick(notes, staff, x, y, scroll) {
  const line = noteAt(staff, y);
  let best = null;
  let distance = NEAR;
  for (const entry of notes) {
    // A long note counts along all of its length.
    const d = Math.max(0, xOf(entry.t, scroll) - x, x - xOf(entry.t + held(entry), scroll));
    if (entry.note === line && d <= distance) {
      best = entry;
      distance = d;
    }
  }
  return best;
}

export function drawStaff(ctx, { staff, width, notes, scroll, playhead, cursor, icons }) {
  ctx.save();
  ctx.fillStyle = 'rgb(16 10 40 / 0.35)';
  ctx.fillRect(0, staff.y, width, staff.height);

  ctx.lineWidth = 2;
  for (let i = 0; i < LINES; i++) {
    ctx.strokeStyle = colors.blobs[i];
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.moveTo(0, lineY(staff, i));
    ctx.lineTo(width, lineY(staff, i));
    ctx.stroke();
  }

  // The ruler: a mark and a time for each second.
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgb(16 10 40 / 0.45)';
  ctx.fillRect(0, staff.y, width, RULER);
  ctx.fillStyle = 'rgb(255 246 234 / 0.9)';
  ctx.font = '11px ui-rounded, system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  for (let t = Math.ceil(timeAt(0, scroll)); xOf(t, scroll) < width; t++) {
    ctx.fillRect(xOf(t, scroll), staff.y, 1, RULER);
    ctx.fillText(clock(t), xOf(t, scroll) + 4, staff.y + RULER / 2 + 1);
  }

  ctx.globalAlpha = 1;
  const radius = Math.min(14, lane(staff) * 0.6);
  for (const entry of notes) {
    const x = xOf(entry.t, scroll);
    const tail = xOf(entry.t + held(entry), scroll);
    if (tail < -radius || x > width + radius) continue;
    const near = playhead !== null && playhead >= entry.t && playhead - entry.t < 0.25 + held(entry);
    if (tail > x) {
      ctx.strokeStyle = colors.blobs[entry.note];
      ctx.lineWidth = radius;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, lineY(staff, entry.note));
      ctx.lineTo(tail, lineY(staff, entry.note));
      ctx.stroke();
    }
    ctx.fillStyle = colors.blobs[entry.note];
    ctx.beginPath();
    const y = lineY(staff, entry.note);
    const r = near ? radius * 1.35 : radius;
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    // The picture of the instrument, on the color of the note.
    const icon = icons?.[entry.inst];
    if (icon?.complete && icon.naturalWidth) ctx.drawImage(icon, x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6);
  }

  // The place in the tune: the playhead, or where play will start.
  const x = xOf(playhead ?? cursor, scroll);
  ctx.fillStyle = '#fff6ea';
  ctx.fillRect(x - 1, staff.y, 2, staff.height);
  ctx.beginPath();
  ctx.moveTo(x - 7, staff.y);
  ctx.lineTo(x + 7, staff.y);
  ctx.lineTo(x, staff.y + 10);
  ctx.fill();
  ctx.restore();
}
