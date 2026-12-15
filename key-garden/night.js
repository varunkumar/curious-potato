// Paint the landscape only when the window size changes.
export function landscape(canvas) {
  const ctx = canvas.getContext('2d');
  const w = innerWidth, h = innerHeight;
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  ctx.scale(ratio, ratio);
  let seed = 37;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function dot(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fill();
  }
  for (let i = 0; i < w / 3; i++) {
    const x = random() * w, y = random() * h * .45;
    const r = random() ** 4 * 1.7 + .4;
    dot(x, y, r, '#fffcd6bb');
    if (r > 1.9) {
      ctx.fillRect(x - .5, y - 6, 1, 12);
      ctx.fillRect(x - 4, y - .5, 8, 1);
    }
  }
  for (const [i, color] of ['#8055a6', '#53377d', '#332a67', '#1d204c'].entries()) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 4; x += 4) {
      const y = h * (.33 + i * .051 + .06 * Math.sin(4 * x / w - .4) +
        .042 * Math.sin(x / w * 11 + i * 4));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.fill();
  }
  for (let i = 0; i < w / 2; i++) {
    const x = random() * w;
    const y = h * (1 - random() ** 3 * .21);
    const size = 6 + random() * 32;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(random() * 1.6 - .8);
    ctx.fillStyle = ['#264376', '#23647d', '#238588', '#182049'][i % 4];
    ctx.beginPath();
    ctx.ellipse(0, 0, size / 4, size, 0, 0, 7);
    ctx.fill();
    if (i % 7 === 0) {
      const color = ['#ff958a', '#ffcf74', '#af92ff', '#75ffce'][i % 4];
      for (let j = 0; j < 5; j++) {
        const a = j * Math.PI * .4;
        dot(Math.sin(a) * size * .18, -size + Math.cos(a) * size * .18, size * .14, color);
      }
      dot(0, -size, size * .13, '#fff7b7');
    }
    ctx.restore();
  }
}

export function bloom(container, note, color, calm) {
  const flower = document.createElement('div');
  flower.className = 'flower';
  const position = Math.max(4, Math.min(68, (note - 34) * 1.1));
  flower.style.left = (position < 34 ? position : position + 30) + '%';
  flower.style.height = 25 + (note % 6) * 9 + '%';
  flower.style.color = color;
  const petals = Array.from({ length: 7 }, (_, i) =>
    '<ellipse cx="40" cy="19" rx="11" ry="18" transform="rotate(' + i * 360 / 7 + ' 40 40)"/>').join('');
  flower.innerHTML = '<svg viewBox="0 0 80 80"><g fill="currentColor">' + petals +
    '</g><circle cx="40" cy="40" r="14" fill="#fff5ad"/><path d="M34 37v2m12-2v2m-10 5q4 5 8 0" stroke="#472546" stroke-linecap="round"/></svg>';
  container.append(flower);
  if (!calm) {
    flower.animate([{ transform: 'scale(.2)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], 260);
    for (let i = 0; i < 6; i++) {
      const spark = document.createElement('i');
      flower.append(spark);
      const angle = i * 2.4;
      spark.animate([
        { opacity: 1 },
        { transform: 'translate(' + Math.cos(angle) * 68 + 'px,' + (Math.sin(angle) * 49 - 38) + 'px)', opacity: 0 },
      ], 620).onfinish = () => spark.remove();
    }
  }
  return () => {
    if (calm) flower.remove();
    else flower.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(12px)' }],
      { delay: 280, duration: 520 }).onfinish = () => flower.remove();
  };
}
