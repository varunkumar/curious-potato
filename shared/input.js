export function attachPointers(el, { down, move, up }) {
  const last = new Map();

  function read(event) {
    const box = el.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const before = last.get(event.pointerId) ?? { x, y };
    return { id: event.pointerId, x, y, prevX: before.x, prevY: before.y };
  }

  function end(event) {
    if (!last.has(event.pointerId)) return;
    const p = read(event);
    last.delete(event.pointerId);
    up?.({ ...p, cancelled: event.type === 'pointercancel' });
  }

  const listeners = {
    pointerdown(event) {
      el.setPointerCapture(event.pointerId);
      const p = read(event);
      last.set(p.id, p);
      down?.(p);
    },
    pointermove(event) {
      if (!last.has(event.pointerId)) return;
      const p = read(event);
      last.set(p.id, p);
      move?.(p);
    },
    pointerup: end,
    pointercancel: end,
    lostpointercapture: end,
  };

  for (const [type, fn] of Object.entries(listeners)) el.addEventListener(type, fn);
  return () => {
    for (const [type, fn] of Object.entries(listeners)) el.removeEventListener(type, fn);
  };
}
