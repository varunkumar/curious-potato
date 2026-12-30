// Spud is a flat picture that faces the camera. `body` is createBody() of shared/spud-3d.js.
import * as THREE from 'three';
import { PICTURE, viewKey } from '../shared/spud-3d.js';

const SIZE = 0.5; // Spud's radius in scene units

export function createDriver(body) {
  const side = PICTURE.side * SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 384;
  const ctx = canvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, alphaTest: 0.35 }));
  sprite.scale.set(side, side, 1);

  const sit = ([x, y, z]) => sprite.position.set(x, y - (PICTURE.top * SIZE + side / 2), z);
  let last = null;
  function update(pose) {
    const picture = body.render({ floor: 0, ...pose }, 192);
    const key = viewKey(pose, 192);
    if (!picture || key === last) return;
    last = key;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(picture, 0, 0, canvas.width, canvas.height);
    map.needsUpdate = true;
  }

  return { sprite, sit, update };
}
