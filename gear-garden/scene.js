import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crank, pegs, rotation } from './garden.js';

const tau = Math.PI * 2;
const tilt = 0.42;
// Keep the pitch at 100 in both directions so the teeth mesh.
const projectRow = y => 245 + (y - 245) * Math.cos(tilt);
// Convert a pointer to the plane of the raised grip.
export function gripPoint({ x, y }) {
  const hub = pegs[crank];
  return {
    x: x - hub.x,
    y: (y - projectRow(hub.y) - 35 * Math.sin(tilt)) / Math.cos(tilt),
  };
}

const brass = '#ffbd52';
const dark = '#174353';
const mint = '#8ae6c0';

// Project each axle onto its touch target. Positive depth points out of the board.
function place(mesh, x, y, depth) {
  mesh.position.set(x - 215, (282.5 - y) / Math.cos(tilt), depth);
  return mesh;
}

function wheelShape() {
  const shape = new T.Shape();
  for (let i = 0; i < 12; i++) {
    for (const [offset, radius] of [[-0.30, 43], [-0.16, 55], [0.16, 55], [0.30, 43]]) {
      const a = (i + offset) * tau / 12;
      const x = radius * Math.cos(a), y = radius * Math.sin(a);
      if (!i && offset === -0.30) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
  }
  shape.closePath();
  for (let i = 0; i < 6; i++) {
    const a = i * tau / 6;
    const hole = new T.Path();
    hole.absarc(24 * Math.cos(a), 24 * Math.sin(a), 7, 0, tau, true);
    shape.holes.push(hole);
  }
  return new T.ExtrudeGeometry(shape, {
    depth: 11, bevelSegments: 2, bevelSize: 0.9, bevelThickness: 1.2, curveSegments: 8,
  }).translate(0, 0, -10);
}

export function createGarden(tray, redraw) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true });
  let lost = false;
  canvas.addEventListener('webglcontextlost', () => {
    lost = true;
    redraw();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    redraw();
  });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-215, 215, 282.5, -282.5, 1, 1200);
  camera.position.z = 600;
  const garden = new T.Group();
  garden.rotation.x = tilt;
  scene.add(garden, new T.HemisphereLight(0xfffaff, 0x97b7dc, 1.65));
  const sun = new T.DirectionalLight(0xffecd0, 2.2);
  sun.position.set(-3, 5, 6);
  scene.add(sun);
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 });
  const ball = new T.SphereGeometry(1, 20, 12);
  const disc = new T.CylinderGeometry(1, 1, 1, 48).rotateX(Math.PI / 2);
  const wheel = wheelShape();

  // Batch parts that move together into one draw call.
  function model(build) {
    const parts = [];
    function part(shape, color, x, y, z, w = 1, h = 1, d = 1, turn = 0) {
      const geo = shape.index ? shape.toNonIndexed() : shape.clone();
      geo.scale(w, h, d).rotateZ(turn).translate(x, y, z);
      const count = geo.attributes.position.count;
      const rgb = new T.Color(color);
      const colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) rgb.toArray(colors, i * 3);
      geo.setAttribute('color', new T.BufferAttribute(colors, 3));
      parts.push(geo);
    }
    build(part);
    return new T.Mesh(mergeGeometries(parts), material);
  }

  const backing = [];
  const glass = material.clone();
  glass.transparent = true;
  glass.opacity = 0.15;
  glass.depthWrite = false;
  function board(y, width, height, color) {
    const slab = model(part => {
      part(new RoundedBoxGeometry(width, height, 24, 3, 12), dark, 0, 0, -30);
      part(new RoundedBoxGeometry(width - 4, height - 4, 14, 3, 7), color, 0, 0, -20);
    });
    backing.push(slab);
    garden.add(place(slab, 215, y, 0));
  }
  board(239, 424, 328, '#418a83');
  board(480, 368, 144, '#235768');

  const socket = model(part => {
    part(disc, '#599f90', 0, 0, -12, 46, 46, 2);
    part(disc, '#266464', 0, 0, -11, 44, 44, 2);
    part(disc, '#20535b', 0, 0, -9, 19, 19, 3);
  });
  function axle(color) {
    return model(part => {
      part(disc, dark, 0, 0, -3, 13, 13, 12);
      part(disc, color, 0, 0, 4, 9, 9, 3);
      part(ball, color, 0, 0, 5, 9, 9, 4);
    });
  }
  const pin = axle('#9acccc'), lit = axle('#ffe189');
  // Keep some of the paint color in the shade.
  const paint = material.clone();
  paint.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      "#include <color_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.19;"
    );
  };
  const wheels = new Map();
  function wheelGeometry(color) {
    if (!wheels.has(color)) wheels.set(color, model(part => {
      part(wheel, color, 0, 0, 0);
      part(new T.TorusGeometry(36, 1.4, 8, 56), '#ffe5ae', 0, 0, 2);
    }));
    return wheels.get(color).geometry;
  }
  const gear = color => new T.Mesh(wheelGeometry(color), paint);
  const handle = model(part => {
    // A recessed enamel arm sits between two brass collars.
    part(new RoundedBoxGeometry(42, 15, 7, 3, 3), brass, 15, 0, 11);
    part(new RoundedBoxGeometry(38, 11, 5, 3, 2), dark, 15, 0, 14);
    part(disc, dark, 0, 0, 13, 11, 11, 9);
    part(disc, brass, 0, 0, 18, 8, 8, 3);
    part(new T.BoxGeometry(10, 2, 1), '#834523', 0, 0, 19.5, 1, 1, 1, 0.6);
    part(disc, dark, 31, 0, 14, 10, 10, 7);
    part(disc, brass, 31, 0, 19, 8, 8, 6);
    part(disc, '#8e242b', 31, 0, 26, 7, 7, 10);
    part(ball, '#fe4036', 31, 0, 35, 12, 12, 14);
    part(disc, brass, 31, 0, 48, 5, 5, 2);
    part(ball, '#ffe4a1', 31, 0, 49, 4, 4, 1.5);
  });
  garden.add(place(handle, pegs[crank].x, projectRow(pegs[crank].y), 0));
  // Curve each petal up at the sides and taper it at the stem.
  const petal = ball.clone();
  const vertices = petal.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i), y = vertices.getY(i);
    vertices.setXYZ(i, x, y * (0.78 + x * 0.4), vertices.getZ(i) + y * y + x * x * 0.55);
  }
  petal.computeVertexNormals();
  const flowers = [
    ['#e12762', '#ff7185', '#ffb79a', 7],
    ['#1275b6', '#44cbef', '#b9fff1', 9],
    ['#753cce', '#b988ff', '#f6baff', 6],
    ['#ed5721', '#ff963e', '#ffe18b', 10],
  ];
  function flower(x, [base, color, tip, count]) {
    const stem = model(part => {
      part(ball, '#65c575', 0, -60, -15, 4, 54, 4);
      for (const side of [-1, 1]) {
        const a = side > 0 ? 0.55 : Math.PI - 0.55;
        part(petal, '#39ba77', side * 16, -47, -5, 23, 11, 5, a);
        part(ball, mint, side * 15, -48, 0, 18, 1, 1, a);
      }
    });
    const bud = model(part => {
      part(ball, base, 0, -8, 0, 16, 20, 14);
      for (const side of [-1, 1]) {
        part(petal, side > 0 ? color : tip, side * 5, -6, 7, 20, 12, 7, 1.57 + side * 0.46);
        part(petal, '#51cc82', side * 8, -20, 10, 14, 8, 5, 1.57 - side * 0.88);
      }
    });
    const bloom = model(part => {
      for (let layer = 0; layer < 3; layer++) {
        const radius = 25 - layer * 5;
        for (let i = 0; i < count; i++) {
          const a = (i + layer * 0.5) * tau / count;
          part(petal, [base, color, tip][layer], radius * Math.cos(a), radius * Math.sin(a),
            layer * 5, 19 - layer * 3, 103 / count - layer, 5, a + 0.15);
        }
      }
      part(ball, '#f78a21', 0, 0, 14, 12, 12, 8);
      for (let i = 0; i < 32; i++) {
        const radius = Math.sqrt(i) * 1.85;
        part(ball, i % 2 ? '#fff08e' : '#ffcb42', radius * Math.cos(i * 2.4),
          radius * Math.sin(i * 2.4), 22 - i * 0.12, 1.8, 1.8, 2);
      }
    });
    for (const mesh of [stem, bud, bloom]) garden.add(place(mesh, x, 46, 0));
    return open => {
      bloom.visible = open;
      bud.visible = !open;
    };
  }
  // The back of each shaft has a brass bearing and a slotted screw.
  const bearing = model(part => {
    part(disc, '#367279', 0, 0, -42, 32, 32, 3);
    part(disc, brass, 0, 0, -44, 19, 19, 4);
    part(disc, dark, 0, 0, -46, 15, 15, 2);
  });
  const screw = model(part => {
    part(disc, brass, 0, 0, -48, 10, 10, 4);
    part(new T.BoxGeometry(15, 3, 1), dark, 0, 0, -50);
  });
  const slots = pegs.map(({ x, y: target }, i) => {
    const y = projectRow(target);
    const cap = pin.clone(), cog = gear(tray[0].color);
    const recess = socket.clone();
    backing.push(recess);
    garden.add(place(recess, x, y, 0), place(cap, x, y, 0), place(cog, x, y, 0));
    const bolt = screw.clone();
    garden.add(place(bearing.clone(), x, y, 0), place(bolt, x, y, 0));
    return { cap, cog, bolt, flower: i < 4 && flower(x, flowers[i]) };
  });
  for (const { x, y, color } of tray) {
    garden.add(place(gear(color), x, y, 0), place(pin.clone(), x, y, 0));
  }
  const held = gear(tray[0].color);
  garden.add(held);

  const orientation = new T.Matrix4();
  const horizontal = new T.Vector3(0, 1, 0);
  const vertical = new T.Vector3(1, 0, 0);
  return (ctx, { gears, active, drag, angle, scale, viewing, turn }) => {
    if (lost || context.isContextLost()) return false;
    if (!viewing) garden.rotation.set(tilt, 0, 0);
    else if (turn) {
      garden.rotateOnWorldAxis(horizontal, turn.dx * tau / 360);
      garden.rotateOnWorldAxis(vertical, turn.dy * tau / 360);
      turn.dx = turn.dy = 0;
    }
    for (const mesh of backing) mesh.material = viewing ? glass : material;
    // Fit the rotated board and flowers inside the picture.
    const m = orientation.makeRotationFromQuaternion(garden.quaternion).elements;
    const extent = axis => 216 * Math.abs(m[axis]) + 310 * Math.abs(m[axis + 4]) +
      52 * Math.abs(m[axis + 8]);
    garden.scale.setScalar(viewing ? Math.min(0.9, 211 / extent(0), 278 / extent(1)) : 1);
    const ratio = Math.min(2, scale * devicePixelRatio);
    const width = Math.max(1, Math.round(430 * ratio));
    if (canvas.width !== width) renderer.setSize(width, Math.round(565 * ratio), false);
    slots.forEach(({ cap, cog, bolt, flower }, i) => {
      const powered = active.has(i);
      if (flower) flower(powered);
      cap.geometry = powered || drag?.target === i ? lit.geometry : pin.geometry;
      cog.visible = gears.has(i) && (i === crank || drag?.source !== i);
      bolt.visible = viewing && cog.visible;
      if (!cog.visible) return;
      cog.geometry = wheelGeometry(gears.get(i));
      bolt.rotation.z = cog.rotation.z = -rotation(i, powered ? angle : 0);
    });
    handle.rotation.z = -angle;
    held.visible = !!drag && drag.source !== crank;
    if (held.visible) {
      held.geometry = wheelGeometry(drag.color);
      place(held, drag.x, drag.y, 36);
    }
    renderer.render(scene, camera);
    ctx.drawImage(canvas, 0, 0, 430, 565);
    return true;
  };
}
