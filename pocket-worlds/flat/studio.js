// Draws a flat picture on a 2D canvas: sheets at different depths, painted once and then only moved.
import { TUNE } from '../tune.js';
import { paintShape, paintTape, paperTile, random } from './media.js';
import { paintRider } from './spud.js';
import { HEIGHT, PATH, TILE } from './kit.js';

// One file for each scene in ./scenes. See the scene guide for what a file gives.
const LAYOUTS = import.meta.glob('./scenes/*.js', { import: 'default' });
export const layoutOf = (id) => LAYOUTS[`./scenes/${id}.js`]?.();
export const offsetOf = (depth, gone, tile = TILE) => (((gone * depth) % tile) + tile) % tile;

const DUSK = 'rgba(28, 30, 78, 0.44)';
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
  let scene = null; // the id of the scene that was asked for
  let layout = null; // its file, once it is here
  let gone = 0;
  let clock = 0;
  const hand = { x: 0, y: 0, zoom: 1 };
  let acts = []; // when each action of the scene last ran
  const has = (id) => state.on.includes(id);
  // Picture units to canvas pixels. A narrow screen shows at least 560 units across.
  const base = () => Math.min((size.height * ratio) / HEIGHT, (size.width * ratio) / 560);
  const unit = () => base() / (hand.zoom * tuned.zoom);

  const tileOf = () => layout.tile ?? TILE;

  // One set of shapes, painted into its own canvas with the paper of the style.
  function bake(shapes, seed, scale, { tape = true, stitches, whole = false } = {}) {
    const box = boundsOf(shapes);
    if (whole) Object.assign(box, { x: 0, right: tileOf() }); // a sheet repeats, so it is one tile wide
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
      pen.lineTo(tileOf(), stitches);
      pen.stroke();
    }
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.globalCompositeOperation = 'source-atop';
    if (has('fibre') || has('paper')) {
      pen.fillStyle = pen.createPattern(paperTile(state.look, seed, make), 'repeat');
      pen.fillRect(0, 0, sheet.width, sheet.height);
    }
    if (has('evening')) {
      pen.fillStyle = DUSK;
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
    const time = has('evening') ? 'evening' : 'day';
    const [top, low] = layout.sky[time];
    const fade = pen.createLinearGradient(0, 0, 0, page.height * 0.65);
    fade.addColorStop(0, top);
    fade.addColorStop(1, low);
    pen.fillStyle = fade;
    pen.fillRect(0, 0, page.width, page.height);
    const r = Math.min(page.width, page.height) * 0.06;
    if (layout.orb) {
      paintShape(pen, {
        color: layout.orb[time],
        points: Array.from({ length: 20 }, (_, i) => [page.width * 0.78 + Math.cos((i / 20) * TAU) * r, page.height * 0.2 + Math.sin((i / 20) * TAU) * r]),
      }, { medium: state.look, on: state.on, seed: 5 });
    }
    if (has('fibre') || has('paper')) {
      pen.fillStyle = pen.createPattern(paperTile(state.look, 41, make), 'repeat');
      pen.globalAlpha = 0.45; // a sky shows every mark, so its paper is quiet
      pen.fillRect(0, 0, page.width, page.height);
    }
    return page;
  }

  function paint() {
    // Painted a little under the screen pixels, which saves memory and keeps the soft look.
    const scale = Math.min(1.6, base(), 4096 / tileOf()); // a phone limits the size of a canvas
    art = {
      sky: sky(),
      sheets: layout.sheets.map((sheet, i) => ({ ...sheet, art: bake(sheet.shapes, i + 1, scale, { stitches: sheet.stitches, whole: true }) })),
      puppets: (layout.puppets ?? []).map((p, i) => ({ ...p, art: bake(p.shapes, 20 + i, scale, { tape: false }) })),
    };
    // A thing that crosses the view is drawn once, around (0, 0).
    art.crossers = layout.actions.flatMap(({ effect }, index) => (effect.type === 'cross'
      ? [{ index, y: effect.y, speed: effect.speed, art: bake(effect.shapes, 60 + index, scale, { tape: false }) }] : []));
    spudArt = null;
  }

  // Spud is painted again each frame into a small canvas, then gets a border like a sticker.
  let spudArt = null;
  function rider(scale, pose) {
    const { w, h, holes = [] } = layout.ride;
    if (spudArt?.scale !== scale) spudArt = { scale, body: make(w * scale, h * scale), edge: make(w * scale, h * scale) };
    const { body, edge } = spudArt;
    const pen = body.getContext('2d');
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.globalCompositeOperation = 'source-over';
    pen.clearRect(0, 0, body.width, body.height);
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    paintRider(pen, layout.ride, { clock, medium: state.look, on: state.on, spin: (gone / 34) % TAU, blink: pose.blink, eyeX: 0.7, eyeY: pose.eyeY * 0.4 });
    if (has('fibre') || has('paper')) {
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.globalCompositeOperation = 'source-atop';
      spudArt.grain ??= pen.createPattern(paperTile(state.look, 63, make), 'repeat');
      pen.fillStyle = spudArt.grain;
      pen.fillRect(0, 0, body.width, body.height);
    }
    if (has('evening')) {
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.globalCompositeOperation = 'source-atop';
      pen.fillStyle = DUSK;
      pen.fillRect(0, 0, body.width, body.height);
    }

    const rim = edge.getContext('2d');
    rim.globalCompositeOperation = 'source-over';
    rim.clearRect(0, 0, edge.width, edge.height);
    const wide = (state.look === 'collage' ? 5 : 3) * scale;
    for (let i = 0; i < 12; i += 1) rim.drawImage(body, Math.cos((i / 12) * TAU) * wide, Math.sin((i / 12) * TAU) * wide);
    rim.globalCompositeOperation = 'source-in';
    rim.fillStyle = has('evening') ? '#a5a4ba' : '#fbf7ee';
    rim.fillRect(0, 0, edge.width, edge.height);
    rim.globalCompositeOperation = 'destination-out'; // the wheels stay open
    rim.setTransform(scale, 0, 0, scale, 0, 0);
    for (const [x, y, hole] of holes) {
      rim.beginPath();
      rim.arc(x, y, hole, 0, TAU);
      rim.fill();
    }
    rim.setTransform(1, 0, 0, 1, 0, 0);
    return { edge, body };
  }

  // Seconds since an action of this kind ran, and its effect.
  const running = (type) => layout.actions.map((a, i) => ({ ...a.effect, age: clock - (acts[i] ?? -99) })).filter((e) => e.type === type);

  function render({ dt, calm, pose, speed = 1 }) {
    if (!state || !layout) return;
    if (!art) paint();
    const step = calm ? 0 : dt * speed;
    gone += step * SPEED * (layout.pace ?? 1);
    clock += step;
    const s = unit();
    const width = canvas.width / s;
    const tile = tileOf();
    // The picture sits above the controls.
    const top = topOf({ height: canvas.height, inset: size.inset * ratio, unit: s, base: base(), y: hand.y * ratio });
    const pan = (hand.x * ratio) / s;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(art.sky, 0, 0);
    ctx.setTransform(s, 0, 0, s, 0, top);
    const depthOf = (id) => layout.sheets.find((sheet) => sheet.id === id).depth;
    const puppet = (p) => {
      const span = tile + 300;
      const x = (((p.x + p.walk * clock - gone * depthOf(p.on) + pan * depthOf(p.on)) % span) + span) % span - 150;
      const bob = calm || !p.walk ? 0 : -Math.abs(Math.sin(clock * 7 + p.x)) * 4;
      ctx.drawImage(p.art.image, x + p.art.x, p.art.y + bob, p.art.w, p.art.h);
    };
    for (const sheet of art.sheets) {
      const { art: a, depth, id } = sheet;
      let surge = sheet.wave ? Math.sin(clock * 1.6) * 7 : 0;
      for (const e of running('surge')) if (e.sheet === id && e.age < 2) surge -= Math.sin((e.age / 2) * Math.PI) * e.by;
      let x = -offsetOf(depth, gone, tile) + ((pan * depth) % tile);
      while (x > 0) x -= tile;
      for (; x < width; x += tile) ctx.drawImage(a.image, x, a.y + surge, a.w, a.h);
      if (id === 'path') track(width);
      if (has('traffic')) art.puppets.filter((p) => p.on === id).forEach(puppet);
      if (id === 'path') spudOnPath(width, pose);
    }
    effects(width);
    // The ground goes on below the picture.
    const below = top + (HEIGHT + 20) * s;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (below < canvas.height) {
      ctx.fillStyle = layout.ground;
      ctx.fillRect(0, below, canvas.width, canvas.height - below);
      if (has('evening')) {
        ctx.fillStyle = DUSK;
        ctx.fillRect(0, below, canvas.width, canvas.height - below);
      }
    }
    const light = tuned.brightness - 1;
    if (light) {
      ctx.fillStyle = light > 0 ? `rgba(255, 255, 255, ${light * 0.35})` : `rgba(0, 0, 0, ${-light * 0.7})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }

  const rideLeft = (width) => width * SPUD_X - layout.ride.anchor;

  // One line on the ground, from the edge of the view to the ride.
  function track(width) {
    if (layout.ride.track === undefined) return;
    ctx.strokeStyle = 'rgba(120, 80, 40, 0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, PATH);
    ctx.lineTo(rideLeft(width) + layout.ride.track, PATH);
    ctx.stroke();
  }

  function spudOnPath(width, pose) {
    const { ride } = layout;
    const scale = Math.min(2, unit() * 1.1);
    const r = rider(scale, pose);
    const x = rideLeft(width);
    let y = PATH - ride.ground;
    for (const e of running('hop')) if (e.age < 0.8) y -= Math.sin((e.age / 0.8) * Math.PI) * e.by;
    if (state.look === 'collage' && has('shadows')) {
      ctx.shadowColor = 'rgba(40, 24, 8, 0.38)';
      ctx.shadowBlur = 9;
      ctx.shadowOffsetY = 5;
    }
    ctx.globalAlpha = state.look === 'watercolor' ? 0.7 : 1;
    ctx.drawImage(r.edge, x, y, ride.w, ride.h);
    ctx.globalAlpha = 1;
    ctx.shadowColor = 'transparent';
    ctx.drawImage(r.body, x, y, ride.w, ride.h);
    for (const e of running('ring')) {
      if (e.age >= 1) continue;
      ctx.strokeStyle = `rgba(255, 255, 255, ${1 - e.age})`;
      ctx.lineWidth = 4;
      for (const radius of [18, 34]) {
        ctx.beginPath();
        ctx.arc(x + e.at[0], y + e.at[1], radius + e.age * 30, -1.2, 0.6);
        ctx.stroke();
      }
    }
  }

  // Pieces that rise from the ground or fall from above, and things that cross the view.
  function effects(width) {
    const piece = (color, x, y, rx, ry, seed) => paintShape(ctx, {
      color,
      points: Array.from({ length: 12 }, (_, k) => [x + Math.cos((k / 12) * TAU) * rx, y + Math.sin((k / 12) * TAU) * ry]),
    }, { medium: state.look, on: [], seed });
    for (const type of ['rise', 'fall']) {
      for (const e of running(type)) {
        if (e.age > 7) continue;
        const next = random(77);
        const [rx, ry] = e.size ?? [10, 10];
        for (let i = 0; i < (e.count ?? 20); i += 1) {
          const x = width * (0.1 + next() * 0.8) + Math.sin(e.age * 2 + i) * 14;
          const speed = 110 + next() * 70;
          const y = type === 'rise' ? PATH - (e.from ?? 160) - e.age * speed : (e.from ?? 0) - next() * 260 + e.age * speed;
          piece(e.colors[i % e.colors.length], x, y, rx, ry, i);
        }
      }
    }
    art.crossers.forEach(({ index, art: a, y, speed }) => {
      const age = clock - (acts[index] ?? -99);
      const x = -a.w + age * speed;
      if (x < width) ctx.drawImage(a.image, x, y + Math.sin(age * 5) * 8, a.w, a.h);
    });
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

  async function enter(id) {
    scene = id;
    layout = null;
    art = null;
    const next = await layoutOf(id);
    if (scene !== id || !next) return; // another scene was picked meanwhile
    layout = next;
    art = null;
    acts = [];
    gone = 0;
    onScene?.({ actions: layout.actions.map(({ label, sound }, i) => ({ label, sound, run() { acts[i] = clock; } })) });
  }

  return {
    setState(next) {
      state = next;
      art = null;
      if (next.scene !== scene) return enter(next.scene);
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
