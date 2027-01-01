import { expect, test } from 'vitest';
import { buildPrompt, initialState, looksFor, setLook, setScene } from '../../pocket-worlds/prompt.js';
import { TILE } from '../../pocket-worlds/flat/kit.js';
import { layoutOf, offsetOf } from '../../pocket-worlds/flat/studio.js';
import { SCENES } from '../../pocket-worlds/scenes/list.js';
import { paintShape } from '../../pocket-worlds/flat/media.js';
import { paintRider } from '../../pocket-worlds/flat/spud.js';

const marina = () => setScene(initialState(), 'marina');

test('only a scene with flat sheets offers the flat styles', () => {
  const ids = (scene) => looksFor(scene).map((l) => l.id);
  expect(ids('marina')).toEqual(expect.arrayContaining(['collage', 'watercolor', 'cinematic']));
  expect(ids('street')).toContain('watercolor');
  expect(setLook(marina(), 'collage').look).toBe('collage');
});

test('a flat style stays when the next scene is picked', () => {
  expect(setScene(setLook(marina(), 'watercolor'), 'street').look).toBe('watercolor');
});

test('the prompt of a flat style names a flat view, not a 3D camera', () => {
  const text = buildPrompt(setLook(marina(), 'collage'));
  expect(text).toContain('flat side view of layered sheets');
  expect(text).not.toContain('chase camera');
  expect(text).not.toContain('Three.js');
});

test('a near sheet moves more than a far sheet, and repeats with its tile', () => {
  expect(offsetOf(0.2, 500)).toBeLessThan(offsetOf(1, 500));
  expect(offsetOf(1, TILE + 5)).toBe(offsetOf(1, 5));
  expect(offsetOf(1, 4805, 4800)).toBe(5);
});

const EFFECTS = ['surge', 'ring', 'rise', 'fall', 'cross', 'hop'];
test.each(SCENES.map((s) => s.id))('%s has a flat layout that the renderer can draw', async (id) => {
  const layout = await layoutOf(id);
  expect(layout, 'a file in pocket-worlds/flat/scenes').toBeDefined();
  expect(layout.sheets.length).toBeGreaterThanOrEqual(6);
  const depths = layout.sheets.map((s) => s.depth);
  expect(depths).toEqual([...depths].sort((a, b) => a - b));
  expect(layout.sheets.map((s) => s.id)).toContain('path');
  const all = [...layout.sheets, ...layout.puppets ?? []].flatMap((s) => s.shapes);
  for (const { color, points } of all) {
    expect(color).toMatch(/^#[0-9a-f]{6}$/i);
    expect(points.length).toBeGreaterThan(2);
    expect(points.flat().every(Number.isFinite)).toBe(true);
  }
  for (const p of layout.puppets ?? []) expect(layout.sheets.map((s) => s.id)).toContain(p.on);
  expect(layout.sky.day).toHaveLength(2);
  expect(layout.sky.evening).toHaveLength(2);
  expect(layout.ground).toMatch(/^#/);
  expect(layout.ride.paint).toBeTypeOf('function');
  expect(layout.actions.length).toBeGreaterThanOrEqual(2);
  for (const { label, effect } of layout.actions) {
    expect(label).toBeTruthy();
    expect(EFFECTS).toContain(effect.type);
  }
  const { ctx, done } = recorder();
  paintRider(ctx, layout.ride, { medium: 'collage', on: ['torn'], spin: 1, clock: 1, blink: false, eyeX: 0, eyeY: 0 });
  expect(done.length).toBeGreaterThan(10);
});

// A canvas context that records what is filled and stroked.
function recorder() {
  const done = [];
  const state = {};
  const ctx = new Proxy(state, {
    get: (_, key) => (key in state ? state[key] : (...args) => {
      if (key === 'fill' || key === 'stroke') done.push({ key, color: key === 'fill' ? state.fillStyle : state.strokeStyle, blur: state.shadowBlur, args });
      return { addColorStop() {} };
    }),
  });
  return { ctx, done };
}
const square = { color: '#aa3322', points: [[0, 0], [100, 0], [100, 100], [0, 100]] };
const paint = (medium, on) => { const { ctx, done } = recorder(); paintShape(ctx, square, { medium, on, seed: 3 }); return done; };

test('collage lays a torn white edge and a drop shadow only when asked', () => {
  const plain = paint('collage', []);
  expect(plain.map((d) => d.color)).toEqual(['#aa3322']);
  const torn = paint('collage', ['torn']);
  expect(torn.map((d) => d.color)).toEqual(['#fbf7ee', '#aa3322']);
  expect(paint('collage', ['shadows'])[0].blur).toBeGreaterThan(0);
});

test('watercolor lays several thin washes, and pigment gathers at the edge', () => {
  const washes = paint('watercolor', []).filter((d) => d.color === '#aa3322' && d.key === 'fill');
  expect(washes.length).toBeGreaterThanOrEqual(3);
  expect(paint('watercolor', []).some((d) => d.key === 'stroke')).toBe(false);
  expect(paint('watercolor', ['pigment']).some((d) => d.key === 'stroke')).toBe(true);
});

test('a small shape gets a thinner torn edge, so that it stays readable', () => {
  const widest = (size) => {
    const drawn = [[]];
    const ctx = { beginPath() { drawn.push([]); }, moveTo(x) { drawn.at(-1).push(x); }, lineTo(x) { drawn.at(-1).push(x); }, closePath() {}, fill() {} };
    paintShape(ctx, { color: '#123456', points: [[0, 0], [size, 0], [size, size], [0, size]] }, { medium: 'collage', on: ['torn'], seed: 3 });
    const [edge, face] = drawn.slice(1).map((xs) => Math.max(...xs) - Math.min(...xs));
    return edge - face;
  };
  expect(widest(16)).toBeLessThan(widest(300) - 2);
});
