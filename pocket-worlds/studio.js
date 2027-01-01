// The 3D view. It loads one scene at a time, and each layer changes a part of the picture.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { artOf } from './art.js';
import { viewOf } from './camera.js';
import { createDriver } from './driver.js';
import { createBeams, createMirror, createRain, createSplashes, dimOwnLamps } from './effects.js';
import * as kit from './kit.js';
import { drawDome, moonOf } from './sky.js';
import { createHaze } from './haze.js';
import { grain } from './grain.js';
import { isPhone, limitsFor } from './pace.js';
import { boil, createPaint } from './paint.js';
import { SCENES } from './scenes/list.js';
import { FINISH } from './pixel.js';

const MODULES = import.meta.glob('./scenes/*.js');
const SPEED = 5; // scene units in one second
const PIXEL = 0.4;
const JUMP_EVERY = 6, AIR = 1.1;
const SCREEN = ['grade', 'focus', 'warm', 'blur', 'colors', 'outlines', 'grain', 'torn', 'cel', 'ink', 'bright', 'dots', 'speed', 'edges', 'grid', 'bars'];

export function createStudio(canvas, { spudBody, labels, onScene, sfx = () => {} }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  // Light from all around, so that shiny and matte surfaces look like materials.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const surroundings = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const sky = new THREE.HemisphereLight(0xffffff, 0x4a4038, 1.7);
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.5);
  sun.position.set(-4, 9, 3);
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 });
  sun.shadow.radius = 4;
  scene.add(sky, sun, sun.target);
  const driver = createDriver(spudBody);
  const rain = createRain();
  scene.add(rain.group);

  const perspective = new THREE.PerspectiveCamera(50, 1, 0.1, 90);
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 90);
  const composer = new EffectComposer(renderer);
  const main = new RenderPass(scene, perspective);
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.45, 0.4, 0.88);
  const output = new OutputPass();
  const finish = new ShaderPass(FINISH);
  for (const pass of [main, bloom, output, finish]) composer.addPass(pass);

  let state = null;
  let now = null; // the loaded scene
  let wanted = '';
  const has = (id) => !!state?.on.includes(id);
  let size = { width: 1, height: 1, inset: 0 };
  let ratio = Math.min(devicePixelRatio || 1, limitsFor(isPhone()).ratio);
  let moved = 0, clock = 0, jumpClock = 0;
  // What the person changed with a finger: a turn, a tilt and a zoom on top of the camera angle.
  const hand = { turn: 0, tilt: 0, zoom: 1 };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  function drag(dx, dy) {
    hand.turn -= dx * 0.008;
    hand.tilt = clamp(hand.tilt + dy * 0.005, -0.4, 0.9);
  }
  const zoom = (factor) => { hand.zoom = clamp(hand.zoom * factor, 0.45, 2.2); };
  const center = () => Object.assign(hand, { turn: 0, tilt: 0, zoom: 1 });
  // The sliders. Angles come in degrees. They add to what a finger did.
  let tuned = { brightness: 1, sun: 0, glow: 0.45, zoom: 1, turn: 0, tilt: 0 };
  const RAD = Math.PI / 180;
  function tune(values) {
    tuned = { ...tuned, ...values };
    renderer.toneMappingExposure = tuned.brightness;
  }

  // The camera position after the hand moved it around its target. Still in rider space.
  const ball = new THREE.Spherical();
  const arm = new THREE.Vector3();
  function handled(view) {
    if (view.first) { // the eyes of a person: a drag turns the head, and the eye stays where it is
      const [x, y, z] = view.target.map((v, i) => v - view.position[i]);
      const yaw = Math.atan2(-x, -z) - hand.turn + tuned.turn * RAD;
      const pitch = clamp(Math.atan2(y, Math.hypot(x, z)) + hand.tilt - tuned.tilt * RAD, -1.3, 1.4);
      const ahead = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
      return { ...view, target: view.position.map((v, i) => v + ahead[i]), fov: clamp(view.fov * hand.zoom * tuned.zoom, 25, 80), yaw, pitch };
    }
    ball.setFromVector3(arm.fromArray(view.position).sub(look.fromArray(view.target)));
    ball.theta += hand.turn + tuned.turn * RAD;
    ball.phi = clamp(ball.phi - hand.tilt - tuned.tilt * RAD, 0.08, 1.62);
    ball.radius *= view.ortho ? 1 : hand.zoom * tuned.zoom;
    const position = arm.setFromSpherical(ball).add(look).toArray();
    // A narrow street holds the camera between its walls. Above the roofs it is free.
    if (now.lane && position[1] < 5) position[0] = clamp(position[0], -now.lane, now.lane);
    const from = view.ortho ? view.target : now.seat;
    const [x, y, z] = position.map((v, i) => v - from[i]);
    return { ...view, position, yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, Math.hypot(x, z)) };
  }

  function unload() {
    if (!now) return;
    scene.remove(now.root);
    now.root.traverse((o) => o.geometry?.dispose());
    now.mirror?.dispose();
    now.haze.dispose();
    now.paint.dispose();
    for (const t of Object.values(now.skies)) { t?.flat.dispose(); t?.dome.dispose(); }
    now = null;
  }

  async function load(id) {
    wanted = id;
    const [{ default: create }] = await Promise.all([MODULES[`./scenes/${id}.js`]()]);
    if (wanted !== id) return; // a later tap wins
    const art = artOf(id);
    const paint = createPaint(art);
    const made = create({ THREE, paint, art, kit, sfx });
    unload();
    const root = new THREE.Group();
    const lift = new THREE.Group(); // bounce and jump move this, the scene moves made.rider
    const splashes = createSplashes(made.wheels ?? []);
    const beams = createBeams(made.lamps ?? []);
    const mirror = made.ground?.paved ? createMirror(made.ground) : null;
    driver.sit(made.seat);
    lift.add(...made.rider.children);
    lift.add(driver.sprite, splashes.group, beams);
    made.rider.add(lift);
    root.add(made.world, made.rider, made.others, made.props);
    // A wide ground just below the surface, so no view shows the edge of the world.
    const base = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: made.base }));
    base.rotation.x = -Math.PI / 2;
    base.position.y = -0.4; // below the deepest wave
    root.add(base);
    if (mirror) root.add(mirror);
    root.updateMatrixWorld(true);
    dimOwnLamps(made.rider);
    const haze = createHaze([made.world, made.others]); // no halo on the ride
    root.add(haze.mesh);
    scene.add(root);
    now = { ...made, root, base, base_color: made.base, lift, paint, splashes, beams, mirror, haze, grade: SCENES.find((s) => s.id === id).grade, skies: {} };
    for (const [key, name] of [['day', made.sky.dayArt], ['night', made.sky.nightArt]]) {
      if (!name) continue;
      const self = now;
      art(name).then((image) => {
        if (!image || now !== self) return;
        const flat = new THREE.CanvasTexture(image);
        const canvas = document.createElement('canvas');
        canvas.width = isPhone() ? 2048 : 4096;
        canvas.height = canvas.width / 2;
        const dome = new THREE.CanvasTexture(drawDome(canvas, image, moonOf(id, key), key === 'night'));
        dome.mapping = THREE.EquirectangularReflectionMapping;
        flat.colorSpace = dome.colorSpace = THREE.SRGBColorSpace;
        self.skies[key] = { flat, dome };
        apply();
      });
    }
    labels.replaceChildren(...(made.labels ?? []).map(([text]) => Object.assign(document.createElement('span'), { className: 'tag', textContent: text })));
    apply();
    onScene?.(made);
  }

  function fit() {
    const r = has('lowres') ? PIXEL : ratio;
    renderer.setPixelRatio(r);
    composer.setPixelRatio(r);
    renderer.setSize(size.width, size.height, false);
    composer.setSize(size.width, size.height);
    canvas.style.imageRendering = has('lowres') ? 'pixelated' : 'auto';
    finish.uniforms.pixel.value = [1 / (size.width * r), 1 / (size.height * r)];
  }

  function apply() {
    if (!now || !state) return;
    const blueprint = state.look === 'blueprint';
    const night = has('glow') || has('evening');
    const painted = !blueprint && ['textures', 'plastic', 'colors', 'cutout', 'clay', 'cel', 'bright'].some(has);
    now.paint.set({ painted, night, blueprint, pbr: has('pbr'), plastic: has('plastic'), clay: has('clay'), paper: has('cutout'), wire: has('wire'), xray: has('xray') });
    if (has('wet')) now.wetNeeded = true;
    const backdrop = painted ? now.skies[night ? 'night' : 'day'] : null;
    const color = blueprint ? 0x12397a : night ? now.sky.night : painted ? (has('rain') ? 0x747b8c : now.sky.day) : 0xb4b8c2;
    now.backdrop = backdrop;
    scene.background = backdrop?.dome ?? new THREE.Color(color);
    scene.fog = new THREE.Fog(color, ...(now.fog ?? [28, 60]));
    now.base.material.color.set(blueprint ? 0x0f2f66 : painted ? now.base_color : 0xa3a7b0);
    const soft = has('shadows');
    sky.intensity = night ? (has('evening') ? 2.3 : 1.25) : 1.7;
    sky.color.set(night ? 0x8090d8 : 0xffffff);
    sun.intensity = night ? 0.8 : soft ? 2.6 : 1.5;
    sun.color.set(soft ? 0xffd9a0 : night ? 0xb0b8ff : 0xfff0d8);
    sun.castShadow = soft || has('textures');
    scene.environment = painted ? surroundings : null;
    scene.environmentIntensity = night ? 0.18 : 0.45;
    renderer.toneMappingExposure = tuned.brightness;
    bloom.enabled = has('glow');
    grain.kind.value = has('grain') ? (has('cutout') || state.look === 'paper' ? 1 : 2) : 0;
    now.others.visible = has('traffic');
    now.props.visible = has('props');
    rain.group.visible = has('rain');
    now.splashes.group.visible = has('splashes');
    now.beams.visible = has('beams');
    now.haze.mesh.visible = has('haze');
    now.haze.strength.value = night ? 0.015 : 0.008; // daylight hides most of it
    // Cinematic leans each scene's own grade to teal shadows and orange highlights.
    const lean = (own, to) => own.map((v, i) => v + (to[i] - v) * 0.6);
    finish.uniforms.shadowTint.value = lean(now.grade.shadow, [0.68, 1.02, 1.18]);
    finish.uniforms.lightTint.value = lean(now.grade.light, [1.22, 1.02, 0.76]);
    if (now.mirror) now.mirror.visible = has('wet');
    boil.amount.value = has('wobble') ? 0.018 : 0;
    labels.hidden = !has('labels');
    for (const name of SCREEN) finish.uniforms[name].value = has(name) ? 1 : 0;
    finish.uniforms.blueprint.value = blueprint ? 1 : 0;
    fit();
  }

  function setState(next) {
    const changed = !state || state.scene !== next.scene;
    if (!state || changed || state.camera !== next.camera) center();
    if (state && state.on.includes('jump') !== next.on.includes('jump')) jumpClock = 0;
    state = next;
    if (changed) load(next.scene).catch((error) => console.error('Scene failed:', error));
    else apply();
  }

  function resize(width, height, inset = 0) {
    size = { width, height, inset };
    fit();
  }

  const point = new THREE.Vector3();
  const eye = new THREE.Vector3();
  const look = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const UP = new THREE.Vector3(0, 1, 0);

  // Cameras live in rider space. Only the heading of the rider turns them, so a loop does not roll the view.
  function aim(view) {
    const aspect = size.width / size.height;
    const camera = view.ortho ? flat : perspective;
    const widen = Math.min(1, aspect) ** 0.6;
    if (view.ortho) {
      const half = ((view.half ?? 5.4) * hand.zoom * tuned.zoom) / widen;
      Object.assign(flat, { left: -half * aspect, right: half * aspect, top: half, bottom: -half });
    } else {
      perspective.fov = (2 * Math.atan(Math.tan((view.fov * Math.PI) / 360) / widen) * 180) / Math.PI;
      perspective.aspect = aspect;
    }
    const forward = point.set(0, 0, -1).applyQuaternion(now.rider.quaternion);
    turn.setFromAxisAngle(UP, Math.atan2(-forward.x, -forward.z));
    eye.set(...view.position).applyQuaternion(turn).add(now.rider.position);
    look.set(...view.target).applyQuaternion(turn).add(now.rider.position);
    camera.position.copy(eye);
    camera.lookAt(look);
    camera.setViewOffset(size.width, size.height, 0, size.inset * 0.4, size.width, size.height);
    camera.updateProjectionMatrix();
    main.camera = camera;
    return camera;
  }

  const toScreen = (vector, camera) => vector.project(camera);

  function render({ dt, calm, pose, speed = 1 }) {
    if (!now) return;
    let lift = 0, rate = 1;
    if (has('jump') && !calm) {
      const slow = () => Math.abs((jumpClock % JUMP_EVERY) / AIR - 0.5) < 0.22;
      jumpClock += dt * (jumpClock % JUMP_EVERY < AIR && slow() ? 0.22 : 1);
      const air = (jumpClock % JUMP_EVERY) / AIR;
      if (air < 1) {
        lift = Math.sin(air * Math.PI) * 1.5;
        rate = slow() ? 0.22 : 1;
      }
    }
    const step = calm ? 0 : dt * rate * speed;
    clock += step;
    moved += step * SPEED;
    // Stop motion shows 12 pictures in one second.
    const time = has('steps') ? Math.floor(clock * 12) / 12 : clock;
    const gone = has('steps') ? Math.floor(clock * 12) / 12 * SPEED : moved;
    boil.step.value = Math.floor(clock * 12);
    grain.time.value = calm ? 0 : clock;

    const view = handled(viewOf(state.camera, calm ? 0 : time, now));
    const local = eye.set(...view.position).clone();
    now.update({ time, dt: step, moved: gone, camera: local, night: has('glow') || has('evening'), first: !!view.first });
    now.rider.updateMatrixWorld();
    const camera = aim(view);
    // A dome needs a perspective view. The isometric view shows the flat picture.
    if (now.backdrop) scene.background = view.ortho ? now.backdrop.flat : now.backdrop.dome;
    const bumps = has('bounce') && !calm ? Math.sin(time * 11) * 0.035 + Math.max(0, Math.sin(time * 2.3)) ** 8 * 0.16 : 0;
    now.lift.visible = !view.first; // nobody sees their own body in the way
    now.lift.position.y = lift + bumps;
    now.lift.rotation.z = has('bounce') && !calm ? Math.sin(time * 5) * 0.02 : 0;
    sun.position.set(-4, 9, 3).applyAxisAngle(UP, tuned.sun * RAD).add(now.rider.position);
    bloom.strength = tuned.glow;
    sun.target.position.copy(now.rider.position);

    const night = has('glow') || has('evening');
    driver.update({ ...pose, yaw: view.yaw, pitch: view.pitch, ...(night ? { rim: 0.7, light: [0.82, 0.62, 0.92] } : {}) });
    driver.sprite.material.color.set(has('warm') ? 0xffe4c0 : 0xffffff);

    if (now.haze.mesh.visible) now.haze.update(); // the lamps move with the world
    if (rain.group.visible) {
      rain.group.position.set(now.rider.position.x, now.rider.position.y, now.rider.position.z);
      rain.update(time, has('lowres') ? 0.25 : 0.45);
    }
    if (now.splashes.group.visible) now.splashes.update(time);
    if (now.mirror?.visible) Object.assign(now.mirror.material.uniforms.rain, { value: has('rain') ? 1 : 0 });
    if (now.mirror) {
      now.mirror.material.uniforms.time.value = time % 100;
      now.mirror.material.uniforms.moved.value = gone * (now.ground.pace ?? 1); // 0 for a still ground
    }

    const spot = toScreen(point.set(...now.seat).applyMatrix4(now.lift.matrixWorld), camera);
    finish.uniforms.subject.value = view.first ? [0.5, 0.6] : [spot.x / 2 + 0.5, spot.y / 2 + 0.5];
    finish.uniforms.time.value = time % 100;
    composer.render();

    if (!labels.hidden) {
      [...labels.children].forEach((tag, i) => {
        const [, x, y, z] = now.labels[i];
        const at = toScreen(point.set(x, y, z), camera);
        tag.hidden = at.z > 1 || Math.abs(at.x) > 0.9 || Math.abs(at.y) > 0.8;
        tag.style.translate = `${(at.x / 2 + 0.5) * size.width}px ${(0.5 - at.y / 2) * size.height}px`;
      });
    }
  }

  return {
    setState,
    resize,
    render,
    drag,
    zoom,
    center,
    tune,
    soften() {
      if (ratio <= 1) return false;
      ratio = Math.max(1, ratio - 0.25);
      fit();
      return true;
    },
    dispose() {
      unload();
      surroundings.dispose();
      for (const pass of [bloom, output, finish]) pass.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
}
