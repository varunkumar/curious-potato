import { createSpud } from './spud.js';

export function animateSpud(canvas) {
  const spud = createSpud();
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = false,
    frame,
    last = 0;
  function paint() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    spud.draw(ctx, { x: 100, y: 112, r: 68 });
  }
  function tick(now) {
    if (now - last >= 32) {
      spud.update(Math.min(0.05, (now - last) / 1000));
      last = now;
      paint();
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (!paused && !reduced.matches && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function celebrate() {
    if (!paused && !reduced.matches) spud.react();
  }
  document.addEventListener('pointermove', (e) => {
    if (paused || reduced.matches) return;
    const box = canvas.getBoundingClientRect();
    spud.lookAt(
      ((e.clientX - box.left) * canvas.width) / box.width,
      ((e.clientY - box.top) * canvas.height) / box.height,
    );
  });
  canvas.addEventListener('pointerdown', celebrate);
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  paint();
  sync();
  return {
    celebrate,
    pause(value) {
      paused = value;
      sync();
    },
  };
}
