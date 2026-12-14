import { test, expect, vi } from 'vitest';
import { attachPointers } from '../../shared/input.js';

function fakeElement() {
  const el = new EventTarget();
  el.getBoundingClientRect = () => ({ left: 5, top: 5 });
  el.setPointerCapture = () => {};
  return el;
}
function send(el, type, id, x, y) {
  el.dispatchEvent(Object.assign(new Event(type), { pointerId: id, clientX: x + 5, clientY: y + 5 }));
}
function setup() {
  const el = fakeElement();
  const handlers = { down: vi.fn(), move: vi.fn(), up: vi.fn() };
  const detach = attachPointers(el, handlers);
  return { el, detach, ...handlers };
}

test('reports each pointer with its previous position', () => {
  const { el, move } = setup();
  send(el, 'pointerdown', 1, 10, 10);
  send(el, 'pointerdown', 2, 50, 50);
  send(el, 'pointermove', 1, 20, 10);
  expect(move).toHaveBeenLastCalledWith({ id: 1, x: 20, y: 10, prevX: 10, prevY: 10 });
});

test('cancel ends a pointer exactly once', () => {
  const { el, up } = setup();
  send(el, 'pointerdown', 1, 10, 10);
  send(el, 'pointercancel', 1, 10, 10);
  send(el, 'lostpointercapture', 1, 10, 10);
  expect(up).toHaveBeenCalledTimes(1);
});

test('a move with no down is ignored', () => {
  const { el, move } = setup();
  send(el, 'pointermove', 1, 20, 10);
  expect(move).not.toHaveBeenCalled();
});

test('detach stops the events', () => {
  const { el, detach, down } = setup();
  detach();
  send(el, 'pointerdown', 1, 10, 10);
  expect(down).not.toHaveBeenCalled();
});
