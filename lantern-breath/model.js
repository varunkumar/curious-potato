import * as T from 'three';

const tau = 2 * Math.PI;

// Short fibers and larger changes in paper thickness scatter the light.
function paperTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  let seed = 35;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  ctx.fillStyle = '#bbbbbb';
  ctx.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 42000; i++) {
    const x = random() * 1024, y = random() * 512;
    const size = i < 3000 ? 12 : 2;
    ctx.strokeStyle = random() < 0.5 ? '#ffffff42' : '#39150022';
    ctx.lineWidth = size * random();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + size * (random() - 0.5) * 5, y + size * (random() - 0.5) * 4);
    ctx.stroke();
  }
  const texture = new T.CanvasTexture(canvas);
  texture.wrapS = T.RepeatWrapping;
  return texture;
}

export function createLantern() {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: true });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1.4, 1.4, 1.4, -1.4, 0.1, 10);
  camera.position.z = 4;
  const lamp = new T.Group();
  scene.add(lamp, new T.HemisphereLight(0xffefe0, 0x937492, 1.3));
  const light = new T.DirectionalLight(0xffdb9e, 3);
  light.position.set(-2, 4, 3);
  scene.add(light);

  const profile = [];
  for (let i = 0; i <= 240; i++) {
    const t = i / 240;
    const radius = Math.pow(1 - (2 * t - 1) ** 2 * 0.91, 0.4);
    profile.push(new T.Vector2(radius - 0.009 * Math.cos(t * tau * 30), (t - 0.5) * 2.16));
  }
  const paper = new T.ShaderMaterial({
    uniforms: { fibers: { value: paperTexture() }, power: { value: 0 } },
    vertexShader: `
      varying vec2 sheet;
      varying vec3 facing;
      void main() {
        sheet = uv;
        facing = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D fibers;
      uniform float power;
      varying vec2 sheet;
      varying vec3 facing;
      float rib(float u, float width) {
        float d = abs(fract(u + .5) - .5);
        return 1. - smoothstep(width, width + fwidth(u), d);
      }
      void main() {
        vec3 n = normalize(facing);
        float y = sheet.y;
        float grain = texture2D(fibers, sheet).r;
        float seam = rib(sheet.x * 12., .009);
        float wire = rib(y * 30., .025);
        float transmission = (.36 + .88 * grain) * (1. - .24 * seam) * (1. - .24 * wire);
        float core = exp(-7. * pow(abs(y - .44), 2.)) * pow(max(n.z, .0), .52);
        float edge = smoothstep(.0, .15, min(y, 1. - y));
        float heat = (.32 + .68 * edge) * (.24 + core) * (.65 + power * .74);
        vec3 glow = vec3(1.26 * sqrt(heat), .68 * heat, .19 * heat * heat);
        glow += vec3(.0, .12, .35) * smoothstep(1., 1.7, heat);
        vec3 paper = glow * transmission + vec3(.17,.035,.019) * (1. + n.y);
        gl_FragColor = vec4(paper, 1.);
      }`,
  });
  lamp.add(new T.Mesh(new T.LatheGeometry(profile, 96), paper));
  const lacquer = new T.MeshStandardMaterial({ color: 0x461d18, roughness: 0.24 });
  const brass = new T.MeshStandardMaterial({ color: 0xd69842, metalness: 0.48, roughness: 0.27 });
  function band(y, radius, height, material) {
    const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, height, 64), material);
    mesh.position.y = y;
    lamp.add(mesh);
  }
  for (const sign of [-1, 1]) {
    band(sign * 1.115, 0.445, 0.13, lacquer);
    for (const h of [1.059, 1.16]) band(sign * h, 0.452, 0.018, brass);
    band(sign * 1.19, 0.31, 0.04, brass);
    const loop = new T.Mesh(new T.TorusGeometry(0.085, 0.018, 8, 36), brass);
    loop.position.y = sign * 1.24;
    lamp.add(loop);
  }

  let previous;
  canvas.addEventListener('webglcontextrestored', () => { previous = null; });
  return (ctx, x, y, r, fill, glow, time) => {
    if (context.isContextLost()) return false;
    const side = r * 2.8;
    const pixels = Math.min(768, Math.ceil(side * devicePixelRatio));
    const yaw = Math.sin(time * 0.55) * 0.23;
    if (canvas.width !== pixels || !previous || previous.fill !== fill ||
        previous.glow !== glow || previous.yaw !== yaw) {
      if (canvas.width !== pixels) renderer.setSize(pixels, pixels, false);
      lamp.scale.x = lamp.scale.z = 0.74 + fill * 0.26;
      lamp.rotation.set(-0.12, yaw, 0);
      paper.uniforms.power.value = glow;
      renderer.render(scene, camera);
      previous = { fill, glow, yaw };
    }
    ctx.drawImage(canvas, x - side / 2, y - side / 2, side, side);
    return true;
  };
}
