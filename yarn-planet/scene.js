// The 3D view of the work. This is the only file that imports Three.js.
import {
  AmbientLight, CanvasTexture, Color, CylinderGeometry, DirectionalLight, Group, Mesh, HemisphereLight, InstancedMesh, Matrix4, MeshBasicMaterial,
  MeshStandardMaterial, PerspectiveCamera, RepeatWrapping, Scene, SphereGeometry, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three';
import { focusOf } from './stitches.js';

const FOV = 32; // degrees, narrow so the work looks close and round
const FIT = 1.12; // the work fills the screen, less this share
const EASE = 3.5; // how fast the camera follows the work, per second
const SQUASH_SECONDS = 0.15;
const GHOST_OPACITY = 0.12;
const SPUD_HIDE = 0.45; // Spud is this share of the first rounds, so the yarn covers him
const SWAY = 0.09; // radians, the swing of a finished piece
const HOOK_EASE = 12; // how fast the hook follows the newest stitch, per second

// A yarn texture: twisted plies, made in code. Light and dark lines slant like the fibers of a strand.
function yarnTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#c8c8c8';
  ctx.fillRect(0, 0, size, size);
  ctx.lineCap = 'round';
  for (let i = -size; i < size * 2; i += 16) {
    ctx.strokeStyle = '#8a8a8a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size * 0.5, size);
    ctx.stroke();
    ctx.strokeStyle = '#f4f4f4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(i + 4, 0);
    ctx.lineTo(i + 4 + size * 0.5, size);
    ctx.stroke();
  }
  for (let i = 0; i < 700; i++) { // small loose fibers
    const shade = 120 + Math.floor(Math.random() * 130);
    ctx.strokeStyle = `rgb(${shade} ${shade} ${shade} / 0.5)`;
    ctx.lineWidth = 1;
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.random() * 6 - 3, y + Math.random() * 6 - 3);
    ctx.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

const easeOutBack = (t) => {
  const c = 1.9;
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
    new HemisphereLight(0xffffff, 0x6a4a78, 1.5),
    new AmbientLight(0xffffff, 0.5),
  );
  const sun = new DirectionalLight(0xfff2dd, 2.4);
  sun.position.set(2, 4, 5);
  scene.add(sun);

  const total = stitches.length;
  const texture = yarnTexture();
  const geometry = new SphereGeometry(0.5, 12, 9);
  const material = new MeshStandardMaterial({ map: texture, bumpMap: texture, bumpScale: 2, roughness: 0.92, metalness: 0 });
  const ghostMaterial = new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: GHOST_OPACITY, depthWrite: false });
  const work = new InstancedMesh(geometry, material, total);
  const ghost = new InstancedMesh(geometry, ghostMaterial, total);
  work.frustumCulled = false;
  ghost.frustumCulled = false;
  work.count = 0;
  ghost.count = total;
  const bases = stitches.map((s) => baseMatrix(s));
  const scales = stitches.map((s) => [s.w * 1.08, s.h * 1.32, s.w * 0.85]); // more than the cell, so the stitches overlap like fabric
  const shape = new Matrix4();
  const scaled = new Matrix4();
  const place = (mesh, slot, i, k) => {
    const [a, b, c] = scales[i];
    scaled.copy(bases[i]).multiply(shape.makeScale(a * k, b * k, c * k));
    mesh.setMatrixAt(slot, scaled);
  };
  const color = new Color();
  for (let i = 0; i < total; i++) {
    place(work, i, i, 1);
    place(ghost, total - 1 - i, i, 0.9); // the ghost lists the stitches backward, so its first `total - laid` are the open ones
    work.setColorAt(i, color.set(stitches[i].color));
  }
  work.instanceMatrix.needsUpdate = true;
  ghost.instanceMatrix.needsUpdate = true;
  work.instanceColor.needsUpdate = true;

  // The crochet hook. Its tip rests on the newest stitch, and its handle points away from the work.
  const unit = stitches.reduce((sum, s) => sum + s.w, 0) / Math.max(1, total);
  const hookLength = unit * 7;
  const hookMaterial = new MeshStandardMaterial({ color: 0xf08a4b, roughness: 0.4, metalness: 0.3 });
  const hookGeometry = new CylinderGeometry(unit * 0.14, unit * 0.1, hookLength, 10);
  const hook = new Mesh(hookGeometry, hookMaterial);
  hook.visible = false;
  const hookAt = new Vector3();
  const hookWant = new Vector3();
  const hookDir = new Vector3();
  const up = new Vector3(0, 1, 0);

  const group = new Group();
  group.add(ghost, work, hook);
  scene.add(group);

  let width = 1;
  let height = 1;
  let laidBefore = 0;
  const born = new Float32Array(total); // the time at which each stitch was laid
  let recent = 0; // stitches from this index may still squash in
  let focus = null; // the eased point and distance of the camera
  let lastTime = null;
  let sway = 0; // 0 to 1, the swing of a finished piece grows in

  function resize(w, h) {
    width = w;
    height = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  // The distance at which a sphere of this radius fills the view.
  function distanceFor(radius) {
    const half = Math.tan((FOV * Math.PI) / 360);
    return (radius * FIT) / Math.min(half, half * camera.aspect);
  }

  function render({ laid, spin, time, calm, done = false }) {
    const count = Math.max(0, Math.min(Math.floor(laid), total));
    const dt = lastTime === null ? 1 : Math.min(0.1, Math.max(0, time - lastTime));
    lastTime = time;
    if (count < laidBefore) { // a new piece of work, or an undo: nothing of the old squash stays
      recent = count;
    }
    for (let i = laidBefore; i < count; i++) born[i] = time;
    laidBefore = count;
    let changed = false;
    while (recent < count && time - born[recent] > SQUASH_SECONDS) { // a stitch that finished its squash, even between two frames, gets its full size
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

    const target = focusOf(stitches, count);
    const wanted = { y: target.y, distance: distanceFor(target.radius) };
    if (!focus) focus = { ...wanted };
    const k = calm ? 1 : 1 - Math.exp(-EASE * dt);
    focus.y += (wanted.y - focus.y) * k;
    focus.distance += (wanted.distance - focus.distance) * k;
    camera.position.set(0, focus.y + focus.distance * 0.22, focus.distance);
    camera.lookAt(0, focus.y, 0);
    // The hook rests on the newest stitch. It bobs a little while the work goes on. A finished piece has no hook.
    hook.visible = count > 0 && !done;
    if (hook.visible) {
      const s = stitches[count - 1];
      const n = [Math.cos(s.pitch) * Math.cos(s.yaw), Math.sin(s.pitch), Math.cos(s.pitch) * Math.sin(s.yaw)];
      const bob = calm ? 0 : Math.sin(time * 5) * unit * 0.12;
      hookDir.set(n[0], n[1] + 0.7, n[2]).normalize();
      hookWant.set(s.x + n[0] * (unit * 0.5 + bob) + hookDir.x * hookLength / 2, s.y + n[1] * (unit * 0.5 + bob) + hookDir.y * hookLength / 2, s.z + n[2] * (unit * 0.5 + bob) + hookDir.z * hookLength / 2);
      if (hookAt.lengthSq() === 0 || calm) hookAt.copy(hookWant);
      else hookAt.lerp(hookWant, 1 - Math.exp(-HOOK_EASE * dt));
      hook.position.copy(hookAt);
      hook.quaternion.setFromUnitVectors(up, hookDir);
    }
    // A finished piece swings like a keychain. With calm, it stands still.
    sway = done && !calm ? Math.min(1, sway + dt) : 0;
    group.rotation.z = Math.sin(time * 2.2) * SWAY * sway;
    group.rotation.y = spin;
    renderer.render(scene, camera);
  }

  const point = new Vector3();
  // A point of the world, in pixels of the canvas.
  function toScreen(x, y, z) {
    camera.updateMatrixWorld();
    group.updateMatrixWorld();
    point.set(x, y, z).applyMatrix4(group.matrixWorld).project(camera);
    return { x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height };
  }

  return {
    setPixelRatio: (ratio) => renderer.setPixelRatio(ratio),
    resize,
    render,
    toScreen,
    spudHide: SPUD_HIDE,
    dispose() {
      geometry.dispose();
      material.dispose();
      ghostMaterial.dispose();
      texture.dispose();
      hookGeometry.dispose();
      hookMaterial.dispose();
      work.dispose();
      ghost.dispose();
      renderer.dispose();
    },
  };
}
