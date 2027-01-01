// Draws a flat picture on a 2D canvas: sheets at different depths, painted once and then only moved.
import { TUNE } from '../tune.js';
import { paintShape, paintTape, paperTile, random } from './media.js';
import { paintRider, RIDER } from './spud.js';
import { GROUND, HEIGHT, offsetOf, PATH, PUPPETS, SHEETS, SKY, TILE } from './marina.js';

const SPEED = 170; // picture units that the path moves in one second
const SPUD_X = 0.46; // where Spud rides, as a part of the width
const TAU = Math.PI * 2;

const make = (width, height) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.ceil(width)), height: Math.max(1, Math.ceil(height)) });
const boundsOf = (shapes) => {
  const xs = shapes.flatMap((s) => s.points.map((p) => p[0])), ys = shapes.flatMap((s) => s.points.map((p) => p[1]));
  return { x: Math.min(...xs) - 30, y: Math.min(...ys) - 30, right: Math.max(...xs) + 30, bottom: Math.max(...ys) + 30 };
};

// Where the picture starts on screen. A zoom keeps the path, and so Spud, at one height.
export const topOf = ({ height, inset, unit, base, y }) => (height - inset - HEIGHT * base) / 2 + PATH * (base - unit) + y;

export function createFlatStudio(canvas, { onScene } = {}) {
  const ctx = canvas.getContext('2d');
  let state = null;
  let tuned = { ...TUNE };
  let size = { width: 1, height: 1, inset: 0 };
  let ratio = Math.min(2, devicePixelRatio || 1);
  let art = null; // the painted sheets, made again for a new style or size
  let gone = 0;
  let clock = 0;
  const hand = { x: 0, y: 0, zoom: 1 };
  const acts = { wave: -9, bell: -9, balloons: -9 };
  const has = (id) => state.on.includes(id);
  // Picture units to canvas pixels. A narrow screen shows at least 560 units across.
  const base = () => Math.min((size.height * ratio) / HEIGHT, (size.width * ratio) / 560);
  const unit = () => base() / (hand.zoom * tuned.zoom);

  // One set of shapes, painted into its own canvas with the paper of the style.
  function bake(shapes, seed, scale, { tape = true, stitches, whole = false } = {}) {
    const box = boundsOf(shapes);
    if (whole) Object.assign(box, { x: 0, right: TILE }); // a sheet repeats, so it is one tile wide
    const sheet = make((box.right - box.x) * scale, (box.bottom - box.y) * scale);
    const pen = sheet.getContext('2d');
    pen.scale(scale, scale);
    pen.translate(-box.x, -box.y);
    const how = { medium: state.look, on: state.on };
    shapes.forEach((shape, i) => paintShape(pen, shape, { ...how, seed: seed * 97 + i }));
    if (tape && state.look === 'collage' && has('tape')) shapes.filter((s) => s.tape).forEach((s, i) => paintTape(pen, s, seed + i));
    if (stitches && has('tape')) {
      pen.strokeStyle = '#8c5a2e';
      pen.lineWidth = 4;
      pen.setLineDash([16, 12]);
      pen.beginPath();
      pen.moveTo(0, stitches);
      pen.lineTo(TILE, stitches);
      pen.stroke();
    }
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.globalCompositeOperation = 'source-atop';
    if (has('fibre') || has('paper')) {
      pen.fillStyle = pen.createPattern(paperTile(state.look, seed, make), 'repeat');
      pen.fillRect(0, 0, sheet.width, sheet.height);
    }
    if (has('evening')) {
      pen.fillStyle = 'rgba(28, 30, 78, 0.44)';
      pen.fillRect(0, 0, sheet.width, sheet.height);
    }
    pen.globalCompositeOperation = 'source-over';
    if (has('evening')) { // the lit windows and coals go over the dark
      pen.scale(scale, scale);
      pen.translate(-box.x, -box.y);
      shapes.filter((s) => s.lit).forEach((s, i) => paintShape(pen, { ...s, color: '#ffd27a' }, { medium: 'collage', on: [], seed: i }));
    }
    return { image: sheet, x: box.x, y: box.y, w: sheet.width / scale, h: sheet.height / scale };
  }

  function sky() {
    const page = make(canvas.width, canvas.height);
    const pen = page.getContext('2d');
    const [top, low] = SKY[has('evening') ? 'evening' : 'day'];
    const fade = pen.createLinearGradient(0, 0, 0, page.height * 0.65);
    fade.addColorStop(0, top);
    fade.addColorStop(1, low);
    pen.fillStyle = fade;
    pen.fillRect(0, 0, page.width, page.height);
    const r = Math.min(page.width, page.height) * 0.06;
    paintShape(pen, {
      color: has('evening') ? '#f4efd8' : '#ffd56a',
      points: Array.from({ length: 20 }, (_, i) => [page.width * 0.78 + Math.cos((i / 20) * TAU) * r, page.height * 0.2 + Math.sin((i / 20) * TAU) * r]),
    }, { medium: state.look, on: state.on, seed: 5 });
    if (has('fibre') || has('paper')) {
      pen.fillStyle = pen.createPattern(paperTile(state.look, 41, make), 'repeat');
      pen.globalAlpha = 0.45; // a sky shows every mark, so its paper is quiet
      pen.fillRect(0, 0, page.width, page.height);
    }
    return page;
  }

  function paint() {
    // Painted a little under the screen pixels, which saves memory and keeps the soft look.
    const scale = Math.min(1.6, base());
    art = {
      sky: sky(),
      sheets: SHEETS.map((sheet, i) => ({ ...sheet, art: bake(sheet.shapes, i + 1, scale, { stitches: sheet.stitches, whole: true }) })),
      puppets: PUPPETS.map((p, i) => ({ ...p, art: bake(p.shapes, 20 + i, scale, { tape: false }) })),
    };
    spudArt = null;
  }

  // Spud is painted again each frame into a small canvas, then gets a border like a sticker.
  let spudArt = null;
  function rider(scale, pose) {
    const { w, h } = RIDER;
    if (spudArt?.scale !== scale) spudArt = { scale, body: make(w * scale, h * scale), edge: make(w * scale, h * scale) };
    const { body, edge } = spudArt;
    const pen = body.getContext('2d');
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.globalCompositeOperation = 'source-over';
    pen.clearRect(0, 0, body.width, body.height);
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    paintRider(pen, { medium: state.look, on: state.on, spin: (gone / 34) % TAU, blink: pose.blink, eyeX: 0.7, eyeY: pose.eyeY * 0.4 });
    if (has('fibre') || has('paper')) {
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.globalCompositeOperation = 'source-atop';
      spudArt.grain ??= pen.createPattern(paperTile(state.look, 63, make), 'repeat');
      pen.fillStyle = spudArt.grain;
      pen.fillRect(0, 0, body.width, body.height);
    }

    const rim = edge.getContext('2d');
    rim.globalCompositeOperation = 'source-over';
    rim.clearRect(0, 0, edge.width, edge.height);
    const wide = (state.look === 'collage' ? 5 : 3) * scale;
    for (let i = 0; i < 12; i += 1) rim.drawImage(body, Math.cos((i / 12) * TAU) * wide, Math.sin((i / 12) * TAU) * wide);
    rim.globalCompositeOperation = 'source-in';
    rim.fillStyle = '#fbf7ee';
    rim.fillRect(0, 0, edge.width, edge.height);
    rim.globalCompositeOperation = 'destination-out'; // the wheels stay open
    rim.setTransform(scale, 0, 0, scale, 0, 0);
    for (const [x, y] of RIDER.wheels) {
      rim.beginPath();
      rim.arc(x, y, RIDER.hole, 0, TAU);
      rim.fill();
    }
    rim.setTransform(1, 0, 0, 1, 0, 0);
    return { edge, body };
  }

  function render({ dt, calm, pose, speed = 1 }) {
    if (!state) return;
    if (!art) paint();
    const step = calm ? 0 : dt * speed;
    gone += step * SPEED;
    clock += step;
    const s = unit();
    const width = canvas.width / s;
    // The picture sits above the controls.
    const top = topOf({ height: canvas.height, inset: size.inset * ratio, unit: s, base: base(), y: hand.y * ratio });
    const pan = (hand.x * ratio) / s;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(art.sky, 0, 0);
    ctx.setTransform(s, 0, 0, s, 0, top);
    const puppet = (p) => {
      const span = TILE + 300;
      const x = (((p.x + p.walk * clock - gone * depthOf(p.on) + pan * depthOf(p.on)) % span) + span) % span - 150;
      const bob = calm ? 0 : -Math.abs(Math.sin(clock * 7 + p.x)) * 4;
      ctx.drawImage(p.art.image, x + p.art.x, p.art.y + bob, p.art.w, p.art.h);
    };
    for (const sheet of art.sheets) {
      const { art: a, depth, id } = sheet;
      const surge = sheet.wave ? Math.sin(clock * 1.6) * 7 - (clock - acts.wave < 2 ? Math.sin(((clock - acts.wave) / 2) * Math.PI) * 90 : 0) : 0;
      let x = -offsetOf(depth, gone) + ((pan * depth) % TILE);
      while (x > 0) x -= TILE;
      for (; x < width; x += TILE) ctx.drawImage(a.image, x, a.y + surge, a.w, a.h);
      if (id === 'path') track(width);
      if (has('traffic')) art.puppets.filter((p) => p.on === id).forEach(puppet);
      if (id === 'path') spudOnPath(width, pose);
    }
    balloons(width);
    // The ground goes on below the picture.
    const below = top + (HEIGHT + 20) * s;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (below < canvas.height) {
      ctx.fillStyle = has('evening') ? '#6d5a4c' : GROUND;
      ctx.fillRect(0, below, canvas.width, canvas.height - below);
    }
    const light = tuned.brightness - 1;
    if (light) {
      ctx.fillStyle = light > 0 ? `rgba(255, 255, 255, ${light * 0.35})` : `rgba(0, 0, 0, ${-light * 0.7})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }

  const depthOf = (id) => SHEETS.find((sheet) => sheet.id === id).depth;

  // One line in the sand, from the edge of the view to the front wheel.
  function track(width) {
    ctx.strokeStyle = 'rgba(120, 80, 40, 0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, PATH);
    ctx.lineTo(width * SPUD_X + 68, PATH);
    ctx.stroke();
  }

  function spudOnPath(width, pose) {
    const scale = Math.min(2, unit() * 1.1);
    const r = rider(scale, pose);
    const x = width * SPUD_X - RIDER.w / 2, y = PATH - RIDER.ground;
    if (state.look === 'collage' && has('shadows')) {
      ctx.shadowColor = 'rgba(40, 24, 8, 0.38)';
      ctx.shadowBlur = 9;
      ctx.shadowOffsetY = 5;
    }
    ctx.globalAlpha = state.look === 'watercolor' ? 0.7 : 1;
    ctx.drawImage(r.edge, x, y, RIDER.w, RIDER.h);
    ctx.globalAlpha = 1;
    ctx.shadowColor = 'transparent';
    ctx.drawImage(r.body, x, y, RIDER.w, RIDER.h);
    const ring = clock - acts.bell;
    if (ring < 1) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${1 - ring})`;
      ctx.lineWidth = 4;
      for (const radius of [18, 34]) {
        ctx.beginPath();
        ctx.arc(x + 196, y + 142, radius + ring * 30, -1.2, 0.6);
        ctx.stroke();
      }
    }
  }

  function balloons(width) {
    const age = clock - acts.balloons;
    if (age > 7) return;
    const next = random(77);
    for (let i = 0; i < 14; i += 1) {
      const x = width * (0.15 + next() * 0.7) + Math.sin(age * 2 + i) * 14;
      const y = PATH - 160 - age * (110 + next() * 70);
      paintShape(ctx, {
        color: ['#e4572e', '#f3a712', '#4f9d69', '#5b7fd6', '#b45fb0'][i % 5],
        points: Array.from({ length: 12 }, (_, k) => [x + Math.cos((k / 12) * TAU) * 20, y + Math.sin((k / 12) * TAU) * 25]),
      }, { medium: state.look, on: [], seed: i });
    }
  }

  // The controls change height often. Only a new size of the canvas paints the sheets again.
  function fit() {
    const width = Math.max(1, Math.round(size.width * ratio));
    const height = Math.max(1, Math.round(size.height * ratio));
    if (width === canvas.width && height === canvas.height) return;
    canvas.width = width;
    canvas.height = height;
    art = null;
  }

  onScene?.({
    actions: [
      { label: 'Big wave', sound: 'splash', run() { acts.wave = clock; } },
      { label: 'Cycle bell', sound: 'horn', run() { acts.bell = clock; } },
      { label: 'Release balloons', sound: 'cheer', run() { acts.balloons = clock; } },
    ],
  });

  return {
    setState(next) {
      state = next;
      art = null;
    },
    resize(width, height, inset = 0) {
      size = { width, height, inset };
      fit();
    },
    render,
    // A drag pans the view. Near sheets move more than far sheets.
    drag(dx, dy) {
      hand.x += dx;
      hand.y = Math.max(-size.height * 0.25, Math.min(size.height * 0.25, hand.y + dy));
    },
    zoom(factor) { hand.zoom = Math.max(0.45, Math.min(2.2, hand.zoom * factor)); },
    center() { Object.assign(hand, { x: 0, y: 0, zoom: 1 }); },
    tune(values) { tuned = { ...tuned, ...values }; },
    soften() {
      if (ratio <= 1) return false;
      ratio = Math.max(1, ratio - 0.25);
      fit();
      return true;
    },
    dispose() { art = null; },
  };
}
