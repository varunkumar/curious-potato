import { beforeEach, expect, test } from 'vitest';
import { createFlatStudio, topOf } from '../../pocket-worlds/flat/studio.js';
import { paintRider } from '../../pocket-worlds/flat/spud.js';
import { PATH } from '../../pocket-worlds/flat/kit.js';
import { cycle } from '../../pocket-worlds/flat/cycle.js';
import { initialState, setLook, setScene, toggleLayer } from '../../pocket-worlds/prompt.js';

// A canvas that records what the studio does with it.
const sizes = [], images = [];
const pen = () => new Proxy({ log: [] }, {
  get(target, key) {
    if (key in target) return target[key];
    return (...args) => {
      target.log.push([key, args, target.fillStyle]);
      if (key === 'drawImage') images.push(args);
      return { addColorStop() {} };
    };
  },
});
const canvas = () => {
  const ctx = pen();
  let width = 0, height = 0;
  return { getContext: () => ctx, get width() { return width; }, set width(v) { width = v; sizes.push(this); }, get height() { return height; }, set height(v) { height = v; } };
};
const pose = { eyeX: 0, eyeY: 0, blink: false };
const marina = () => setLook(setScene(initialState(), 'marina'), 'collage');
let made = 0;

beforeEach(() => {
  images.length = sizes.length = 0;
  globalThis.devicePixelRatio = 1;
  globalThis.document = { createElement: () => { made += 1; return canvas(); } };
});

const open = async () => {
  const view = canvas();
  const studio = createFlatStudio(view);
  studio.resize(390, 844, 200);
  await studio.setState(marina());
  studio.render({ dt: 0.03, calm: false, pose });
  return { view, studio };
};
const rider = () => images.findLast((args) => args[3] === 260 && args[4] === 300)[0];

test('controls that change height move the picture, and paint nothing again', async () => {
  const { view, studio } = await open();
  const before = made;
  sizes.length = 0;
  studio.resize(390, 844, 420);
  studio.render({ dt: 0.03, calm: false, pose });
  expect(sizes.filter((c) => c === view)).toEqual([]);
  expect(made).toBe(before);
});

test('Spud gets a new drawing of the right size after a zoom', async () => {
  const { studio } = await open();
  const first = rider().width;
  studio.zoom(2);
  studio.render({ dt: 0.03, calm: false, pose });
  expect(rider().width).toBeLessThan(first);
});

test('the path under Spud stays at one height on screen at every zoom', () => {
  const screen = (unit) => topOf({ height: 844, inset: 200, unit, base: 0.9, y: 0 }) + PATH * unit;
  expect(screen(0.4)).toBeCloseTo(screen(2), 5);
});

test('Spud is cut from paper or painted in washes, like the picture', () => {
  const paint = (medium, on) => {
    const ctx = pen();
    paintRider(ctx, cycle, { medium, on, spin: 1, blink: false, eyeX: 0, eyeY: 0 });
    return ctx.log;
  };
  const skin = (log) => log.filter(([key, , color]) => key === 'fill' && color === '#c98f4e').length;
  expect(skin(paint('watercolor', []))).toBeGreaterThanOrEqual(3);
  expect(skin(paint('collage', []))).toBe(1);
  expect(paint('collage', ['torn']).some(([key, , color]) => key === 'fill' && color === '#fbf7ee')).toBe(true);
  expect(paint('watercolor', []).some(([key]) => key === 'createRadialGradient')).toBe(false);
});

test('the scene shows through the wheels, between the spokes', () => {
  const inside = ([x, y], corners) => corners.reduce((odd, [ax, ay], i) => {
    const [bx, by] = corners.at(i - 1);
    return (ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !odd : odd;
  }, false);
  for (const medium of ['collage', 'watercolor']) {
    const ctx = pen();
    paintRider(ctx, cycle, { medium, on: ['torn', 'bleed'], spin: 1, blink: false, eyeX: 0, eyeY: 0 });
    let corners = [];
    const covered = [];
    const gap = [62 + Math.cos(1 + Math.PI / 8) * 24, 250 + Math.sin(1 + Math.PI / 8) * 24];
    for (const [key, args] of ctx.log) {
      if (key === 'beginPath') corners = [];
      else if (key === 'moveTo' || key === 'lineTo') corners.push(args);
      else if (key === 'fill' && inside(gap, corners)) covered.push(medium);
    }
    expect(covered).toEqual([]);
  }
});

test('the sticker border does not fill the wheels', async () => {
  const pens = [];
  globalThis.document = { createElement: () => { const made = canvas(); pens.push(made.getContext()); return made; } };
  await open();
  const holes = pens.flatMap((p) => p.log).filter(([key, args]) => key === 'arc' && args[2] === 36);
  expect(holes.map(([, args]) => args[0]).slice(0, 2)).toEqual([62, 198]);
});

test('in the evening, Spud and the ride get as dark as the picture', async () => {
  const studio = createFlatStudio(canvas());
  studio.resize(390, 844, 200);
  await studio.setState(toggleLayer(marina(), 'evening'));
  studio.render({ dt: 0.03, calm: false, pose });
  const dark = rider().getContext('2d').log.some(([key, , color]) => key === 'fillRect' && color === 'rgba(28, 30, 78, 0.44)');
  expect(dark).toBe(true);
});

// A blurred shadow on each piece, in each frame, is too much work for the graphics chip.
test('the moving pieces cast shadows without a blur', async () => {
  const { paintRider } = await import('../../pocket-worlds/flat/spud.js');
  const { cycle } = await import('../../pocket-worlds/flat/cycle.js');
  const blurs = [], offsets = [];
  const ctx = new Proxy({}, {
    get: () => () => {},
    set: (_, key, value) => { if (key === 'shadowBlur') blurs.push(value); if (key === 'shadowOffsetY') offsets.push(value); return true; },
  });
  paintRider(ctx, cycle, { medium: 'collage', on: ['shadows', 'torn'], clock: 0, spin: 0, blink: 0, eyeX: 0, eyeY: 0 });
  expect(Math.max(...blurs)).toBe(0);
  expect(Math.max(...offsets)).toBeGreaterThan(0);
});
