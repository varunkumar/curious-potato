export function fitCanvas(canvas, onResize) {
  const ctx = canvas.getContext('2d');
  let fitted = '';
  const fit = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const ratio = Math.min(globalThis.devicePixelRatio || 1, 2);
    // A new backing store clears the canvas and restarts a toy. Skip unchanged sizes.
    if (fitted === `${width},${height},${ratio}`) return;
    fitted = `${width},${height},${ratio}`;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    onResize(width, height);
  };
  fit();
  new ResizeObserver(fit).observe(canvas);
  return fit;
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
