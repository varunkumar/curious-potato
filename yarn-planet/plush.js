// The center and three radii of each piece are in the frame of the body.
// A pair has one piece on each side. The angle tilts the top away from the center.
const cream = '#fff2dc';
const rose = '#ed7194';
const honey = '#ffb338';
const ink = '#292036';
const red = '#da304a';
const mint = '#48bda9';

export function plush(id) {
  const parts = [];
  function add(name, color, x, y, z, rx, ry, rz, rows, count, angle = 0, taper = 0) {
    const rounds = Array.from({ length: rows }, (_, i) => {
      const t = ((i + 0.5) / rows - 0.5) * Math.PI;
      const r = rx * Math.cos(t) * (1 - taper * Math.sin(t));
      return { r, y: ry * Math.sin(t), n: Math.max(4, Math.round(count * r / rx)) };
    });
    for (let i = 0; i < rows; i++) rounds[i].n = Math.min(rounds[i].n, i ? rounds[i - 1].n * 2 : 8);
    for (let i = rows - 2; i >= 0; i--) rounds[i].n = Math.min(rounds[i].n, rounds[i + 1].n * 2);
    const attach = parts.length ? { to: 'body', round: 0, yaw: 0, tilt: 0, out: 0 } : undefined;
    parts.push({ id: name, color, rounds, attach, center: [x, y, z], depth: rz / rx, angle });
  }
  function pair(name, color, x, y, z, rx, ry, rz, rows, count, angle = 0, taper = 0) {
    for (const side of [-1, 1]) add(name + side, color, side * x, y, z, rx, ry, rz, rows, count, side * angle, taper);
  }
  const tiger = id === 'tiger';
  const doll = id === 'doll';
  const bunny = id === 'bunny';
  const owl = id === 'owl';
  const santa = id === 'santa';
  const bird = id === 'penguin';
  const dragon = id === 'dragon';
  const fur = { doll: '#edb48e', tiger: '#f48a29', bunny: '#edb082', owl: '#925132', santa: '#ffc499', penguin: '#304a79', dragon: mint, unicorn: cream }[id];
  const coat = doll ? rose : bunny ? '#e7aa28' : santa ? red : fur;
  const feet = tiger ? cream : santa ? ink : owl || bird ? honey : dragon ? '#299e94' : rose;
  add('body', coat, 0, 2.3, 0, 2.55, 2.65, 2.25, 13, 26, 0, doll ? -0.44 : 0);
  if (owl || bird || dragon || tiger) add('bib', cream, 0, 2, 1.79, 1.82, 2, 1.08, 10, 18);
  pair('foot', feet, 1.65, 0.5, 1.55, 1.02, 0.92, 1.17, 6, 12);
  pair('arm', bunny || doll ? fur : coat, 2.05, 2.48, 1.12, 0.73, 1.56, 0.8, 7, 10, bird || owl ? -0.32 : 0.41);
  add('head', fur, 0, 6.11, 0.16, 3.24, 2.82, 2.8, 17, 32);
  if (doll) {
    add('hair', '#603325', 0, 8, -0.42, 3.31, 1.54, 3.1, 9, 28);
    pair('curl', '#603325', 2.7, 6.7, 0.39, 0.93, 1.84, 1.65, 8, 12);
    pair('bow', rose, 2.83, 8.04, 1.31, 0.71, 0.57, 0.62, 5, 9);
    pair('blush', '#ed8076', 1.64, 5.81, 2.58, 0.39, 0.27, 0.24, 4, 7);
    add('mouth', '#953949', 0, 5.54, 3.04, 0.36, 0.16, 0.13, 3, 6);
  } else if (tiger) {
    pair('ear', ink, 2.21, 8.14, 0, 0.94, 0.97, 0.71, 6, 11);
    pair('inside', cream, 2.21, 8.14, 0.5, 0.61, 0.64, 0.34, 5, 9);
    pair('cheek', cream, 0.63, 5.38, 2.8, 0.86, 0.74, 0.64, 6, 12);
    add('nose', '#50253a', 0, 5.87, 3.39, 0.44, 0.3, 0.24, 4, 7, 0, -0.45);
    add('tail', fur, 2.69, 1.41, -1.38, 0.56, 2.62, 0.55, 16, 8, 0.69);
  } else if (bird || owl) {
    pair('mask', cream, 1.08, 6.15, 2.26, 1.34, 1.43, 0.97, 7, 13);
    add('beak', honey, 0, 5.68, 3, 0.57, 0.62, 0.62, 5, 9, 0, -0.4);
    if (owl) pair('tuft', '#66382c', 1.94, 8.21, 0, 0.68, 1.13, 0.75, 6, 9, 0.58, 0.5);
    else {
      add('scarf', red, 0, 3.93, 0, 2.72, 0.54, 2.48, 5, 24);
      add('end', red, 1, 2.9, 2.67, 0.52, 1.35, 0.57, 7, 8, -0.2);
    }
  } else if (santa) {
    add('beard', cream, 0, 4.75, 2.23, 2.48, 1.53, 1, 8, 18, 0, -0.36);
    add('nose', '#f28e72', 0, 5.83, 3, 0.52, 0.44, 0.48, 4, 8);
    add('hat', red, 0, 8.65, 0, 2.68, 2.36, 2.58, 10, 23, -0.19, 0.55);
    add('trim', cream, 0, 7.55, 0, 3.2, 0.6, 2.98, 5, 26);
    add('puff', cream, -0.57, 10.95, 0, 0.76, 0.76, 0.76, 5, 10);
  } else {
    const height = bunny ? 2.38 : 1.27;
    pair('ear', bunny ? rose : fur, 1.9, 8 + height * 0.72, 0, 0.9, height, 0.68, 9, 10, 0.41, 0.18);
    pair('inside', bunny ? '#ab3764' : rose, 1.93, 8 + height * 0.72, 0.62, 0.53, height * 0.78, 0.28, 6, 7, 0.41);
    add('muzzle', bunny ? cream : dragon ? '#a2eac5' : rose, 0, 5.4, 2.71, bunny ? 1.12 : 1.53, 0.91, 0.81, 6, 14);
    if (bunny) add('nose', '#6b3336', 0, 5.76, 3.52, 0.31, 0.21, 0.16, 3, 6);
    else {
      pair('nostril', ink, 0.52, 5.59, 3.76, 0.12, 0.18, 0.12, 3, 5);
      for (let i = 0; i < 5; i++) {
        const t = i * 0.65;
        add('mane' + i, dragon ? honey : i % 2 ? '#ae81df' : rose, 0, 6.2 + 2.77 * Math.cos(t),
          0.16 - 2.82 * Math.sin(t), 0.88, 0.96, 1.05, 5, 9);
      }
      if (dragon) pair('horn', cream, 1.25, 9.23, 1.22, 0.5, 1.31, 0.49, 7, 8, 0.24, 0.56);
      else add('horn', honey, 0, 9.23, 1.49, 0.63, 1.62, 0.64, 9, 10, 0, 0.56);
    }
  }
  const eye = owl ? 0.63 : 0.39;
  const z = bird || owl ? 3.21 : 2.89;
  pair('eye', ink, 1.22, 6.45, z, eye, eye * 1.13, eye * 0.75, 3, 6);

  pair('shine', '#ffffff', 1.14, 6.59, z + eye * 1.24, 0.11, 0.11, 0.08, 3, 5);
  for (const part of parts.slice(-4)) {
    part.bead = { center: part.center, radius: part.id.startsWith('eye') ? eye * 1.25 : 0.11 };
  }
  if (tiger) {
    for (const piece of parts) {
      if (piece.id === 'tail') piece.rounds.forEach((r, i) => { if (i % 4 >= 2) r.color = ink; });
      if (piece.id === 'head' || piece.id === 'body') {
        const head = piece.id === 'head';
        piece.rounds.forEach((r, i) => {
          r.colors = Array.from({ length: r.n }, (_, j) => {
            const a = j * Math.PI * 2 / r.n;
            const front = Math.sin(a);
            const brow = head && i >= 11 && front > 0.6 && (Math.abs(Math.cos(a)) < 0.15 || (i > 12 && Math.abs(Math.cos(a)) > 0.45));
            const side = i % 3 === 1 && front < (head ? 0.74 : 0.55);
            return brow || side ? ink : fur;
          });
        });
      }
    }
  }
  return parts;
}
