// Effects that work in every scene: rain, splashes, light beams and the wet ground.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mesh } from './kit.js';
import { WET } from './wet.js';

const DROPS = 700;
const glowing = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

export function createRain() {
  const at = Array.from({ length: DROPS }, () => [(Math.random() - 0.5) * 18, Math.random() * 10, (Math.random() - 0.7) * 22]);
  const geometry = new THREE.BufferGeometry();
  const points = new Float32Array(DROPS * 6);
  geometry.setAttribute('position', new THREE.BufferAttribute(points, 3));
  const lines = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: 0xbfd6ff, transparent: true, opacity: 0.55 }));
  lines.frustumCulled = false;
  function update(time, length = 0.45) {
    at.forEach(([x, y, z], i) => {
      const h = (((y - time * 13) % 10) + 10) % 10;
      points.set([x, h, z, x, h + length, z + length * 0.1], i * 6);
    });
    geometry.attributes.position.needsUpdate = true;
  }
  return { group: lines, update };
}

export function createSplashes(wheels) {
  const group = new THREE.Group();
  if (!wheels.length) return { group, update() {} };
  const rings = Array.from({ length: wheels.length * 6 }, (_, i) => {
    const ring = mesh(group, new THREE.RingGeometry(0.85, 1, 24).rotateX(-Math.PI / 2), glowing(0x9fc8ff, 0.4));
    ring.userData = { wheel: wheels[i % wheels.length], phase: Math.floor(i / wheels.length) / 6 };
    return ring;
  });
  const spray = new THREE.BufferGeometry();
  const points = new Float32Array(180 * 3);
  spray.setAttribute('position', new THREE.BufferAttribute(points, 3));
  const drops = new THREE.Points(spray, new THREE.PointsMaterial({ color: 0xdcebff, size: 0.035, transparent: true, opacity: 0.8 }));
  drops.frustumCulled = false;
  group.add(drops);
  function update(time) {
    for (const ring of rings) {
      const age = (time * 1.6 + ring.userData.phase) % 1;
      const [x, z] = ring.userData.wheel;
      ring.position.set(x, 0.03, z + age * 2.4);
      ring.scale.setScalar(0.08 + age * 0.3);
      ring.material.opacity = 0.4 * (1 - age);
    }
    for (let i = 0; i < 180; i++) {
      const [x, z] = wheels[i % wheels.length];
      const age = (time * 2.2 + i * 0.0137) % 1;
      points.set([x + (x < 0 ? -1 : 1) * age * (0.3 + (i % 7) * 0.09), Math.sin(age * Math.PI) * (0.35 + (i % 5) * 0.08), z + age * 1.1 + (i % 3) * 0.05], i * 3);
    }
    spray.attributes.position.needsUpdate = true;
  }
  return { group, update };
}

// A lamp on the ride is a few steps from the camera. At street strength it hides the ride in its own glow.
const OWN = 0.9;
export function dimOwnLamps(rider) {
  rider.traverse((part) => {
    const data = part.material?.userData;
    if (data?.glow > OWN) data.glow = OWN;
  });
}

export function createBeams(lamps) {
  const group = new THREE.Group();
  const cone = new THREE.ConeGeometry(1.5, 7, 24, 1, true).translate(0, -3.5, 0).rotateX(Math.PI / 2);
  for (const [x, y, z] of lamps) {
    for (const [width, opacity] of [[1, 0.09], [0.55, 0.14]]) {
      const beam = mesh(group, cone, glowing(0xffe9a8, opacity), x, y, z);
      beam.scale.set(width, width * 0.6, 1);
      beam.rotation.x = -0.07;
      beam.castShadow = beam.receiveShadow = false;
    }
  }
  return group;
}

export function createMirror({ y, width, length }) {
  const mirror = new Reflector(new THREE.PlaneGeometry(width, length), { textureWidth: 512, textureHeight: 512, color: 0xaab4c4, shader: WET });
  mirror.material.transparent = true;
  mirror.material.depthWrite = false;
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.set(0, y + 0.004, -length / 4);
  return mirror;
}
