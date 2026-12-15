// The 3D view of the work. This is the only file that imports Three.js.
import {
  AmbientLight, BufferAttribute, CanvasTexture, CatmullRomCurve3, Color, CapsuleGeometry, DirectionalLight, Group, Mesh, HemisphereLight, InstancedMesh, Matrix4, MeshBasicMaterial,
  MeshStandardMaterial, PerspectiveCamera, RepeatWrapping, Scene, SphereGeometry, SRGBColorSpace, TubeGeometry, Vector3, WebGLRenderer,
} from 'three';
import { focusOf } from './stitches.js';

const YARN_RADIUS = 0.295;
const FOV = 32; // degrees, narrow so the work looks close and round
const FIT = 1.75; // the work fills the screen, less this share
const SQUASH_SECONDS = 0.15;
const GHOST_OPACITY = 0.05;
const SPUD_HIDE = 0.45; // Spud is this share of the first rounds, so the yarn covers him
const HOOK_EASE = 12; // how fast the hook follows the newest stitch, per second
const STAB_RATE = 38; // radians per second: the hook goes in and out about six times a second while stitches come
const STAB_FADE = 0.25; // seconds the stabbing lasts after the last new stitch

// A yarn texture: a strand of three twisted plies, made in code. Each ply is a soft rounded band that slants across
// the tile, finer fibers run along it, and loose hairs stick out. The texture is both the color and the bump.
function yarnTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d4d4d4';
  ctx.fillRect(0, 0, size, size);
  const slant = 1; // how far a ply moves across the tile while it goes down the tile
  const plies = 3;
  const pitch = size / plies;
  ctx.lineCap = 'butt';
  for (let i = -plies * 2; i < plies * 3; i++) {
    const x0 = i * pitch;
    const x1 = x0 + size * slant;
    const g = ctx.createLinearGradient(x0 - pitch / 4, pitch / 4, x0 + pitch / 4, -pitch / 4); // dark at the edge, light at the middle
    g.addColorStop(0, '#bcbcbc');
    g.addColorStop(0.3, '#dedede');
    g.addColorStop(0.5, '#fafafa');
    g.addColorStop(0.7, '#dedede');
    g.addColorStop(1, '#bcbcbc');
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0 - pitch / 2, 0);
    ctx.lineTo(x0 + pitch / 2, 0);
    ctx.lineTo(x1 + pitch / 2, size);
    ctx.lineTo(x1 - pitch / 2, size);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = g;
    ctx.fillRect(x0 - pitch, 0, pitch * 2 + size, size);
    ctx.lineWidth = 1;
    for (let f = 0; f < 14; f++) { // fine fibers along the ply, in the same slant
      const o = (Math.random() - 0.5) * pitch * 0.9;
      const shade = 90 + Math.floor(Math.random() * 150);
      ctx.strokeStyle = `rgb(${shade} ${shade} ${shade} / 0.45)`;
      ctx.beginPath();
      ctx.moveTo(x0 + o, 0);
      ctx.lineTo(x1 + o, size);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (let i = 0; i < 260; i++) { // loose hairs
    const shade = 150 + Math.floor(Math.random() * 105);
    ctx.strokeStyle = `rgb(${shade} ${shade} ${shade} / 0.55)`;
    ctx.lineWidth = 0.8;
    const x = Math.random() * size;
    const y = Math.random() * size;
    const a = Math.random() * Math.PI * 2;
    const l = 4 + Math.random() * 9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.6 + 2, y + Math.sin(a) * l * 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(4, 1); // fine twist along a stitch
  texture.anisotropy = 4;
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

const easeOutBack = (t) => {
  const c = 0.35;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};

// The base matrix of a stitch: its place, and the axes of its width, height and depth.
function baseMatrix(s) {
  const n = [Math.cos(s.pitch) * Math.cos(s.yaw), Math.sin(s.pitch), Math.cos(s.pitch) * Math.sin(s.yaw)];
  const u = [s.ux, s.uy, s.uz];
  const x = new Vector3(...u).cross(new Vector3(...n)).normalize(); // the width axis
  const matrix = new Matrix4().makeBasis(x, new Vector3(...u).normalize(), new Vector3(...n));
  matrix.setPosition(s.x, s.y, s.z);
  return matrix;
}

export function createScene(canvas, { stitches }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 500);
  scene.add(
    new HemisphereLight(0xffffff, 0xa799b2, 1.65),
    new AmbientLight(0xffffff, 0.62),
  );
  const sun = new DirectionalLight(0xfff2dd, 2.6);
  sun.position.set(-3, 5, 3);
  scene.add(sun, sun.target);
  const fill = new DirectionalLight(0xdde8ff, 0.7); // a soft light from the other side, with no shadow
  fill.position.set(-4, 1, 3);
  scene.add(fill);

  const total = stitches.length;
  const texture = yarnTexture();
  // The two sides of the loop rise from the last row. The crown turns into the fabric.
  const strand = new CatmullRomCurve3([
    [0, -0.51, -0.11], [-0.12, -0.28, 0.16], [-0.27, 0.13, 0.18],
    [-0.34, 0.45, 0.03], [0, 0.58, -0.22], [0.34, 0.45, 0.03],
    [0.27, 0.13, 0.18], [0.12, -0.28, 0.16],
  ].map((v) => new Vector3(...v)), true);
  const geometry = new TubeGeometry(strand, 14, YARN_RADIUS, 6, true);
  // Shade the grooves and the sections below the next row.
  const { normal, position } = geometry.attributes;
  const shades = new Float32Array(normal.count * 3);
  for (let i = 0; i < normal.count; i++) {
    const shade = 0.37 + 0.63 * Math.max(0, normal.getZ(i)) * Math.min(1, position.getZ(i) + 0.57);
    shades.fill(shade, i * 3, i * 3 + 3);
  }
  geometry.setAttribute('color', new BufferAttribute(shades, 3));
  const material = new MeshStandardMaterial({ vertexColors: true, map: texture, bumpMap: texture, bumpScale: 0.035, roughness: 0.93 });
  const ghostMaterial = new MeshBasicMaterial({ color: 0xb4a8c4, transparent: true, opacity: GHOST_OPACITY, depthWrite: false });
  const work = new InstancedMesh(geometry, material, total);
  const outline = new SphereGeometry(0.55, 5, 3);
  const ghost = new InstancedMesh(outline, ghostMaterial, total);
  work.frustumCulled = false;
  ghost.frustumCulled = false;
  work.count = 0;
  ghost.count = total;
  const bases = stitches.map((s) => baseMatrix(s));
  const scales = stitches.map((s) => [s.w * 1.1, s.h * 1.18, s.w * 0.91]); // more than the cell, so the stitches overlap like fabric
  const shape = new Matrix4();
  const scaled = new Matrix4();
  const place = (mesh, slot, i, k) => {
    if (mesh === work && stitches[i].bead) k = 0.001;
    const [a, b, c] = scales[i];
    scaled.copy(bases[i]).multiply(shape.makeScale(a * k, b * k, c * k));
    mesh.setMatrixAt(slot, scaled);
  };
  const color = new Color();
  for (let i = 0; i < total; i++) {
    place(work, i, i, 1);
    place(ghost, total - 1 - i, i, 0.91); // the ghost lists the stitches backward, so its first `total - laid` are the open ones
    work.setColorAt(i, color.set(stitches[i].color));
  }
  work.instanceMatrix.needsUpdate = true;
  ghost.instanceMatrix.needsUpdate = true;
  work.instanceColor.needsUpdate = true;

  // The hook has a brass tip and a round grip. The yarn passes through the bend.
  const hook = new Group();
  scene.add(hook);
  const tool = new Group();
  hook.add(tool);
  const brass = new MeshStandardMaterial({ color: 0xffbd60, metalness: 0.32, roughness: 0.32 });
  const grip = new MeshStandardMaterial({ color: 0x237e83, roughness: 0.6 });
  const yarn = new MeshStandardMaterial({ map: texture, roughness: 1 });
  function tube(parent, points, radius, finish) {
    const path = new CatmullRomCurve3(points.map((v) => new Vector3(...v)));
    const tube = new Mesh(new TubeGeometry(path, 96, radius, 10), finish);
    parent.add(tube);
    return tube;
  }
  // Change the radius along the normals. This keeps the hook and the path at a fixed size.
  function sizeYarn(mesh, width) {
    const { position, normal } = mesh.geometry.attributes;
    const delta = YARN_RADIUS * (width - (mesh.userData.width ?? 1));
    if (!delta) return;
    mesh.userData.width = width;
    for (let i = 0; i < position.array.length; i++) position.array[i] += delta * normal.array[i];
    position.needsUpdate = true;
  }
  tube(tool, [[0, 3, 0], [0, 0.38, 0], [0, 0, 0], [-0.17, -0.14, 0],
    [-0.34, -0.05, 0], [-0.37, 0.13, 0]], 0.105, brass);
  const tip = new Mesh(new SphereGeometry(0.106, 12, 8), brass);
  tip.position.set(-0.37, 0.13, 0);
  tool.add(tip);
  const handle = new Mesh(new CapsuleGeometry(0.29, 2.85, 6, 16), grip);
  handle.position.y = 3.95;
  tool.add(handle);
  const band = new Mesh(new CapsuleGeometry(0.295, 0.1, 5, 16), brass);
  band.position.y = 2.85;
  tool.add(band);
  const feed = tube(tool, [[-0.18, 0.15, 0.24], [-0.19, 0.09, 0], [-0.29, 0.2, -0.21],
    [-1, 0.36, -0.28], [-3, -0.4, 0], [-6, -0.5, 0.5], [-12, 3, 1], [-34, 13, 1]], YARN_RADIUS, yarn);
  // Stretch only the short length between the hook and the last stitch.
  const loop = new Group();
  hook.add(loop);
  const link = tube(loop, [[0, 0, 0], [-0.22, 0.47, 0.16], [-0.18, 1, 0.24]], YARN_RADIUS, yarn);
  const up = new Vector3(0, 1, 0);
  const hookAt = new Vector3();
  const hookWant = new Vector3();
  let hookReady = false;

  // The tilt of a finished piece turns about the middle of the whole piece. The spin turns about the axis of the work.
  const middle = focusOf(stitches, total);
  const group = new Group(); // turns with the player
  group.add(ghost, work);
  const glass = new MeshStandardMaterial({ color: 0x231b2c, roughness: 0.2 });
  const shine = new MeshBasicMaterial({ color: 0xffffff });
  const sphere = new SphereGeometry(1, 20, 14);
  const eyes = [];
  stitches.forEach(({ bead }, i) => {
    if (!bead || stitches[i - 1]?.bead === bead) return;
    const mesh = new Mesh(sphere, stitches[i].color === '#ffffff' ? shine : glass);
    mesh.position.set(...bead.center);
    mesh.scale.setScalar(bead.radius);
    group.add(mesh);
    eyes.push({ mesh, i });
  });
  const pivot = new Group();
  pivot.position.set(-middle.x, -middle.y, -middle.z);
  pivot.add(group);
  const tiltGroup = new Group();
  tiltGroup.position.set(middle.x, middle.y, middle.z);
  tiltGroup.add(pivot);
  scene.add(tiltGroup);

  let width = 1;
  let height = 1;
  let laidBefore = 0;
  const born = new Float32Array(total); // the time at which each stitch was laid
  let recent = 0; // stitches from this index may still squash in
  let still = false;
  let lastTime = null;

  function resize(w, h) {
    still = false;
    width = w;
    height = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  // The distance at which a sphere of this radius fills the view.
  function distanceFor(radius) {
    const half = Math.tan((FOV * Math.PI) / 360);
    return radius * Math.max(FIT, 1.23 / camera.aspect) / half;
  }

  function render({ laid, spin, tilt = 0, time, calm, done = false }) {
    const count = Math.max(0, Math.min(Math.floor(laid), total));
    if (still && count === laidBefore && spin === group.rotation.y && tilt === tiltGroup.rotation.x) return;
    still = done || count === 0;
    for (const { mesh, i } of eyes) mesh.visible = count > i;
    const dt = lastTime === null ? 1 : Math.min(0.1, Math.max(0, time - lastTime));
    lastTime = time;
    if (count < laidBefore) { // a new piece of work, or an undo: nothing of the old squash stays
      recent = count;
    }
    for (let i = laidBefore; i < count; i++) born[i] = time;
    laidBefore = count;
    let changed = false;
    while (recent < count && (done || time - born[recent] > SQUASH_SECONDS)) { // a stitch that finished its squash, even between two frames, gets its full size
      place(work, recent, recent, 1);
      recent++;
      changed = true;
    }
    for (let i = recent; i < count; i++) {
      const t = Math.max(0, Math.min(1, (time - born[i]) / SQUASH_SECONDS));
      place(work, i, i, Math.max(0.01, easeOutBack(t)));
      changed = true;
    }
    if (changed) work.instanceMatrix.needsUpdate = true;
    work.count = count;
    ghost.count = total - count;

    const distance = distanceFor(middle.radius);
    camera.position.set(0, middle.y + distance * 0.16, distance);
    camera.lookAt(0, middle.y, 0);
    // The hook works on the newest stitch: its tip goes into the loop and comes out again while stitches come.
    // When the work stops, the hook rests just outside the work. A finished piece has no hook.
    hook.visible = count > 0 && !done;
    if (hook.visible) {
      const s = stitches[count - 1];
      hookWant.set(s.x, s.y, s.z);
      if (!hookReady || calm) hookAt.copy(hookWant);
      hookReady = true;
      hookAt.lerp(hookWant, 1 - Math.exp(-HOOK_EASE * dt));
      const busy = calm ? 0 : Math.exp(-Math.max(0, time - born[count - 1]) / STAB_FADE);
      const pull = 1.85 - busy * (0.8 + 0.75 * Math.sin(time * STAB_RATE));
      hook.position.copy(hookAt).applyAxisAngle(up, spin);
      sizeYarn(feed, scales[count - 1][0]);
      sizeYarn(link, scales[count - 1][0]);
      hook.rotation.set(0.45, 0, -0.82 + busy * 0.13 * Math.cos(time * STAB_RATE));
      tool.position.y = pull;
      loop.scale.y = pull + 0.15;
      yarn.color.set(s.color);
    } else {
      hookReady = false;
    }
    group.rotation.y = spin;
    tiltGroup.rotation.x = tilt;
    renderer.render(scene, camera);
  }

  const point = new Vector3();
  // A point of the world, in pixels of the canvas.
  function toScreen(x, y, z) {
    camera.updateMatrixWorld();
    group.updateWorldMatrix(true, false);
    point.set(x, y, z).applyMatrix4(group.matrixWorld).project(camera);
    return { x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height };
  }

  return {
    setPixelRatio(ratio) { still = false; renderer.setPixelRatio(ratio); },
    resize,
    render,
    toScreen,
    spudHide: SPUD_HIDE,
    dispose() {
      sphere.dispose();
      glass.dispose();
      shine.dispose();
      outline.dispose();
      geometry.dispose();
      material.dispose();
      ghostMaterial.dispose();
      texture.dispose();
      hook.traverse((child) => child.geometry?.dispose());
      brass.dispose();
      grip.dispose();
      yarn.dispose();
      work.dispose();
      ghost.dispose();
      renderer.dispose();
    },
  };
}
