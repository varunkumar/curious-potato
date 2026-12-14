export function fitCanvas(canvas, onResize) {
  const ctx = canvas.getContext('2d');
  const fit = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const ratio = Math.min(globalThis.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    onResize(width, height);
  };
  new ResizeObserver(fit).observe(canvas);
}

export function startLoop(frame) {
  let previous = null;
  let handle = requestAnimationFrame(function tick(now) {
    const dt = previous === null ? 0 : Math.min((now - previous) / 1000, 1 / 30);
    previous = now;
    handle = requestAnimationFrame(tick);
    frame(dt);
  });
  return () => cancelAnimationFrame(handle);
}
