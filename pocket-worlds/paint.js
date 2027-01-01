// Every material of a scene comes from here, so that a style can change them all.
import * as THREE from 'three';
import { addGrain, grainOf } from './grain.js';
import { kindOf, mapsOfArt, tileOf } from './surfaces.js';

export const boil = { amount: { value: 0 }, step: { value: 0 } }; // stop motion shapes

const BLUE = 0x1b4f9c;
const grey = (color) => {
  const c = new THREE.Color(color);
  const light = 0.3 + 0.45 * (c.r * 0.3 + c.g * 0.59 + c.b * 0.11);
  return c.setScalar(light);
};

export function createPaint(art) {
  const made = new Map();
  const textures = new Map();
  let mode = {}; // { painted, night, pbr, plastic, clay, paper, blueprint, wire, xray }
  const maps = new Map(); // PBR maps, one set for each picture or kind of surface
  // A material with no picture and no known kind stays smooth, and so do lamps.
  function pbrOf(material) {
    const { map, glow } = material.userData;
    if (!mode.pbr || !mode.painted || mode.blueprint || glow >= 1) return null;
    const kind = kindOf(material.name) ?? (map ? kindOf(map) : null);
    const canvas = map && material.map ? material.map.image : null;
    const key = canvas ? `art:${map}:${kind}` : kind;
    if (!key) return null;
    if (!maps.has(key)) maps.set(key, canvas ? mapsOfArt(canvas, kind) : tileOf(kind));
    return maps.get(key);
  }

  function texture(name) {
    if (!textures.has(name)) {
      textures.set(name, null);
      art(name).then((canvas) => {
        if (!canvas) return;
        const t = new THREE.CanvasTexture(canvas);
        t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        textures.set(name, t);
        set(mode);
      });
    }
    return textures.get(name);
  }

  function apply(material) {
    const { color, map, glow, opacity, shine } = material.userData;
    const painted = mode.painted && !mode.blueprint;
    const next = painted && map ? texture(map) : null;
    if (material.map !== next) {
      material.map = next;
      material.needsUpdate = true;
    }
    if (mode.blueprint) material.color.set(mode.wire ? 0xcfe4ff : BLUE);
    else if (painted) material.color.set(next ? 0xffffff : color);
    else material.color.copy(grey(color));
    material.roughness = mode.plastic ? 0.16 : mode.clay || mode.paper ? 1 : 1 - shine;
    material.metalness = mode.plastic ? 0.05 : 0;
    material.flatShading = !!mode.paper;
    material.wireframe = !!mode.wire;
    const pbr = pbrOf(material);
    material.normalMap = pbr?.normal ?? null;
    material.roughnessMap = material.metalnessMap = pbr?.surface ?? null;
    if (pbr) {
      material.roughness = 1; // the map gives the value
      material.metalness = pbr.metal;
    }
    const see = mode.xray ? 0.35 : opacity;
    material.transparent = see < 1;
    material.opacity = see;
    material.depthWrite = see === 1;
    const lit = painted && mode.night ? glow : mode.blueprint ? 0.5 : 0;
    material.emissive.set(mode.blueprint ? material.color : lit ? (next ? 0xffffff : color) : 0);
    material.emissiveMap = lit ? next : null;
    material.emissiveIntensity = lit;
    material.needsUpdate = true;
  }

  function material(name, { color = 0x999999, map = null, glow = 0, opacity = 1, shine = 0.25 } = {}) {
    if (!made.has(name)) {
      const m = new THREE.MeshStandardMaterial({ name, side: opacity < 1 ? THREE.DoubleSide : THREE.FrontSide });
      m.userData = { color, map, glow, opacity, shine };
      m.onBeforeCompile = (shader) => {
        addGrain(shader, grainOf(name));
        shader.uniforms.boilAmount = boil.amount;
        shader.uniforms.boilStep = boil.step;
        shader.vertexShader = `uniform float boilAmount; uniform float boilStep;\n${shader.vertexShader}`.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\ntransformed += normal * boilAmount * sin(dot(position, vec3(9.1, 11.7, 13.3)) + boilStep * 2.4);',
        );
      };
      made.set(name, m);
      apply(m);
    }
    return made.get(name);
  }

  function set(next) {
    mode = next;
    for (const m of made.values()) apply(m);
  }

  const dispose = () => {
    for (const m of made.values()) m.dispose();
    for (const t of textures.values()) t?.dispose();
    for (const { normal, surface } of maps.values()) { normal.dispose(); surface.dispose(); }
  };

  return { material, set, dispose };
}
