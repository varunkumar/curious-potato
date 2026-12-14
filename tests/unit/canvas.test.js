import { test, expect, vi, afterEach } from 'vitest';
import { fitCanvas, startLoop } from '../../shared/canvas.js';

afterEach(() => vi.unstubAllGlobals());

test('loop clamps a long frame and stops', () => {
  let next = null;
  vi.stubGlobal('requestAnimationFrame', (fn) => { next = fn; return 1; });
  vi.stubGlobal('cancelAnimationFrame', () => { next = null; });
  const frames = [];
  const stop = startLoop((dt) => frames.push(dt));
  next(0);
  next(5000);
  expect(frames).toEqual([0, 1 / 30]);
  stop();
  expect(next).toBeNull();
});

test('canvas backing store follows the pixel ratio, capped at 2', () => {
  let observed;
  vi.stubGlobal('devicePixelRatio', 3);
  vi.stubGlobal('ResizeObserver', class {
    constructor(fn) { observed = fn; }
    observe() { observed(); }
  });
  const setTransform = vi.fn();
  const canvas = { clientWidth: 300, clientHeight: 200, getContext: () => ({ setTransform }) };
  const onResize = vi.fn();
  fitCanvas(canvas, onResize);
  expect([canvas.width, canvas.height]).toEqual([600, 400]);
  expect(setTransform).toHaveBeenLastCalledWith(2, 0, 0, 2, 0, 0);
  expect(onResize).toHaveBeenLastCalledWith(300, 200);
});

test('canvas is sized at once, and an unchanged size is not reported again', () => {
  let observed;
  vi.stubGlobal('ResizeObserver', class {
    constructor(fn) { observed = fn; }
    observe() {}
  });
  const canvas = { clientWidth: 300, clientHeight: 200, getContext: () => ({ setTransform() {} }) };
  const onResize = vi.fn();
  fitCanvas(canvas, onResize);
  expect(onResize).toHaveBeenCalledTimes(1);
  observed();
  expect(onResize).toHaveBeenCalledTimes(1);
  canvas.clientWidth = 400;
  observed();
  expect(onResize).toHaveBeenLastCalledWith(400, 200);
});

test('the returned function refits before the next observer callback', () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} });
  const canvas = { clientWidth: 600, clientHeight: 300, getContext: () => ({ setTransform() {} }) };
  const onResize = vi.fn();
  const fit = fitCanvas(canvas, onResize);
  canvas.clientWidth = 390;
  canvas.clientHeight = 664;
  fit();
  expect(onResize).toHaveBeenLastCalledWith(390, 664);
});
