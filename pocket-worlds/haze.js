// Volumetric light: the light that the air scatters around each lamp. The shader computes it along the view ray.
import * as THREE from 'three';

const MOST = 48;
const RADIUS = 2.4;
const APART = 1.6; // two lamps that are nearer than this share one halo

// The lamps are the small meshes with a strong glow. A scene does not have to list them.
function lampsOf(roots) {
  const found = [];
  const places = [];
  const at = new THREE.Vector3(), one = new THREE.Matrix4();
  for (const root of roots) {
    root.traverse((mesh) => {
      const data = mesh.material?.userData;
      if (!mesh.isMesh || !(data?.glow >= 1)) return;
      mesh.geometry.computeBoundingSphere();
      if (mesh.geometry.boundingSphere.radius > 1.2) return;
      const centre = mesh.geometry.boundingSphere.center.clone();
      for (let i = 0; i < (mesh.isInstancedMesh ? mesh.count : 1) && found.length < MOST; i++) {
        at.copy(centre);
        if (mesh.isInstancedMesh) { mesh.getMatrixAt(i, one); at.applyMatrix4(one); }
        at.applyMatrix4(mesh.matrixWorld);
        if (places.some((p) => p.distanceTo(at) < APART)) continue;
        places.push(at.clone());
        found.push({ mesh, index: i, centre, color: data.color });
      }
    });
  }
  return found;
}

const vertexShader = `
  attribute vec3 tint; varying vec3 vTint, vAt, vCentre;
  void main() {
    vTint = tint;
    vec4 centre = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec4 at = centre + vec4(position.xy * ${(RADIUS * 2).toFixed(1)}, 0.0, 0.0);
    vCentre = centre.xyz; vAt = at.xyz;
    // Draw the halo nearer to the eye, at the same place on screen, so that the ground does not cut it.
    float far_ = length(centre.xyz);
    gl_Position = projectionMatrix * vec4(at.xyz * (1.0 - min(${RADIUS.toFixed(1)}, far_ * 0.6) / far_), 1.0);
  }`;
// The sum of 1 / distance² along the part of the view ray that is inside the sphere of the lamp.
const fragmentShader = `
  uniform float strength; varying vec3 vTint, vAt, vCentre;
  void main() {
    vec3 ray = normalize(vAt);
    float along = dot(vCentre, ray);
    float miss = length(vCentre - ray * along);
    float half_ = sqrt(max(${(RADIUS * RADIUS).toFixed(2)} - miss * miss, 0.0));
    float near = sqrt(miss * miss + 0.12);
    float light = 2.0 * atan(half_ / near) / near * smoothstep(${RADIUS.toFixed(1)}, 0.0, miss);
    light *= smoothstep(3.0, 8.0, length(vCentre)); // a lamp at the eye would fill the whole view
    gl_FragColor = vec4(vTint * light * strength, 1.0);
    #include <colorspace_fragment>
  }`;

export function createHaze(roots) {
  const lamps = lampsOf(roots);
  const geometry = new THREE.PlaneGeometry(1, 1);
  const tints = new Float32Array(Math.max(1, lamps.length) * 3);
  lamps.forEach((lamp, i) => new THREE.Color(lamp.color).toArray(tints, i * 3));
  geometry.setAttribute('tint', new THREE.InstancedBufferAttribute(tints, 3));
  const material = new THREE.ShaderMaterial({
    uniforms: { strength: { value: 0.024 } }, vertexShader, fragmentShader,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, lamps.length));
  mesh.count = lamps.length;
  mesh.frustumCulled = false;
  const at = new THREE.Vector3(), one = new THREE.Matrix4();
  function update() {
    lamps.forEach(({ mesh: source, index, centre }, i) => {
      at.copy(centre);
      if (source.isInstancedMesh) { source.getMatrixAt(index, one); at.applyMatrix4(one); }
      at.applyMatrix4(source.matrixWorld);
      mesh.setMatrixAt(i, one.makeTranslation(at.x, at.y, at.z));
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  update();
  return { mesh, update, count: lamps.length, strength: material.uniforms.strength, dispose() { geometry.dispose(); material.dispose(); mesh.dispose(); } };
}
