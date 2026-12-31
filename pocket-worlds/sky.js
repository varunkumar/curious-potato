// The sky: each scene's picture goes all around the camera, so it turns with the view and nothing stretches.
// The moon, the sun and the stars are not in the pictures. They are drawn here, each at one fixed place.
const HORIZON = 0.45; // the part of the picture above the horizon
const TOP = 60; // degrees of elevation at the top of the picture

// How many copies of a picture go round. Copies are mirrored, so their edges meet; one wide picture repeats as it is.
export function layout(width, height) {
  const copies = (360 * ((height * HORIZON) / TOP)) / width;
  return { horizon: HORIZON, top: TOP, repeats: copies < 1.5 ? 1 : 2 * Math.round(copies / 2) };
}

// The point of one direction on a dome picture. Azimuth is degrees to the right of straight ahead (-z).
export const place = (azimuth, elevation, width, height) => [((((0.25 + azimuth / 360) % 1) + 1) % 1) * width, (0.5 - elevation / 180) * height];

const MOON = { azimuth: 22, elevation: 10, radius: 1.5, core: '#ded7c2', halo: '214,222,255' };
const SUN = { ...MOON, core: '#fff6d8', halo: '255,217,160' };
const SUNSET = { azimuth: 6, elevation: 7, radius: 4, core: '#ffd9a0', halo: '255,180,110' };
const SUNNY = ['backwater', 'marina', 'safari', 'hill'];
const HIGHER = { safari: 19, hill: 17 }; // these have mountains on the horizon

export function moonOf(scene, time) {
  if (scene === 'entry') return SUNSET;
  const disc = time === 'night' ? MOON : SUNNY.includes(scene) ? SUN : null;
  return disc && { ...disc, elevation: HIGHER[scene] ?? disc.elevation };
}

export function drawDome(canvas, image, disc, stars) {
  const { width: W, height: H } = canvas, g = canvas.getContext('2d');
  const art = layout(image.width, image.height);
  const tile = W / art.repeats, top = H * (0.5 - TOP / 180), cut = image.height * HORIZON;
  for (let i = 0; i < art.repeats; i++) {
    g.save();
    g.translate(i % 2 ? (i + 1) * tile : i * tile, 0);
    g.scale(i % 2 ? -1 : 1, 1);
    g.drawImage(image, 0, 0, image.width, 2, 0, 0, tile + 1, top + 1); // above the picture: its top color
    g.drawImage(image, 0, 0, image.width, cut, 0, top, tile + 1, H / 2 - top + 1);
    g.drawImage(image, 0, cut, image.width, image.height - cut, 0, H / 2, tile + 1, H / 2);
    g.restore();
  }
  const px = W / 360;
  // A dome picture is pinched at the top, so a round thing is drawn wider the higher it is.
  const oval = (x, y, r, elevation) => { g.beginPath(); g.ellipse(x, y, r / Math.cos((elevation * Math.PI) / 180), r, 0, 0, Math.PI * 2); g.fill(); };
  if (stars) {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#fff';
    for (let i = 0; i < 900; i++) {
      const elevation = (Math.asin(0.1 + 0.88 * rnd()) * 180) / Math.PI;
      const [x, y] = place(rnd() * 360, elevation, W, H);
      g.globalAlpha = 0.3 + 0.6 * rnd();
      oval(x, y, px * (0.05 + 0.08 * rnd()), elevation);
    }
    g.globalAlpha = 1;
  }
  if (!disc) return canvas;
  const [x, y] = place(disc.azimuth, disc.elevation, W, H), r = disc.radius * px;
  const glow = g.createRadialGradient(x, y, r, x, y, r * 5);
  glow.addColorStop(0, `rgba(${disc.halo},0.28)`);
  glow.addColorStop(1, `rgba(${disc.halo},0)`);
  g.fillStyle = glow;
  g.fillRect(x - r * 5, y - r * 5, r * 10, r * 10);
  g.fillStyle = disc.core;
  oval(x, y, r, disc.elevation);
  g.fillStyle = 'rgba(120,120,135,0.4)';
  oval(x - r * 0.3, y - r * 0.22, r * 0.2, disc.elevation);
  oval(x + r * 0.32, y + r * 0.3, r * 0.27, disc.elevation);
  return canvas;
}
