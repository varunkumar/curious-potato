// The 3D pond. This is the only file that imports Three.js.
import {
  AmbientLight, BufferGeometry, CircleGeometry, DataTexture, DirectionalLight, DoubleSide, FloatType, Float32BufferAttribute,
  Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, NearestFilter, OrthographicCamera, PlaneGeometry, RedFormat,
  Scene, ShaderMaterial, WebGLRenderer,
} from 'three';

const TAU = Math.PI * 2;
const PETALS = 8;

// The water. It reads the height grid with its own bilinear filter, because a float texture
// does not filter on every phone. The light comes from the slope of the water.
const WATER = {
  glslVersion: '300 es',
  vertexShader: `out vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `precision highp float;
    uniform highp sampler2D tHeight;
    uniform float cells;
    in vec2 vUv;
    out vec4 color;
    float cell(vec2 i) { return texelFetch(tHeight, ivec2(clamp(i, vec2(0.0), vec2(cells - 1.0))), 0).r; }
    float height(vec2 uv) {
      vec2 p = uv * (cells - 1.0);
      vec2 i = floor(p);
      vec2 f = p - i;
      return mix(mix(cell(i), cell(i + vec2(1, 0)), f.x), mix(cell(i + vec2(0, 1)), cell(i + vec2(1, 1)), f.x), f.y);
    }
    void main() {
      vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
      float e = 1.0 / (cells - 1.0);
      float h = height(uv);
      vec2 grad = vec2(height(uv + vec2(e, 0)) - height(uv - vec2(e, 0)), height(uv + vec2(0, e)) - height(uv - vec2(0, e)));
      vec3 n = normalize(vec3(-grad.x * 9.0, grad.y * 9.0, 1.0));
      vec3 sun = normalize(vec3(-0.4, 0.5, 0.8));
      vec3 base = mix(vec3(0.11, 0.35, 0.47), vec3(0.18, 0.5, 0.58), vUv.y);
      float shade = dot(n, sun) - dot(vec3(0, 0, 1), sun);
      vec3 rgb = base + shade * 0.5;
      rgb += pow(max(dot(reflect(-sun, n), vec3(0, 0, 1)), 0.0), 24.0) * 0.5; // a soft shine on a wave
      rgb += max(h, 0.0) * 0.12;
      color = vec4(rgb, 1.0);
    }`,
};

// One paper boat with unit size. The sides rise a little and the middle is lower, so the sides get two shades.
function boatGeometry() {
  const bow = [1.15, 0, 0.15];
  const sternCenter = [-1, 0, 0.1];
  const front = [0.35, 0, -0.1];
  const back = [-0.7, 0, -0.1];
  const side = (sign) => {
    const belly = [0.1, 0.7 * sign, 0.25];
    const stern = [-1, 0.5 * sign, 0.25];
    const faces = [[bow, belly, front], [belly, back, front], [belly, stern, back], [stern, sternCenter, back]];
    return sign > 0 ? faces : faces.map(([a, b, c]) => [a, c, b]);
  };
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute([...side(1), ...side(-1)].flat(2), 3));
  geometry.computeVertexNormals();
  return geometry;
}

function lilyPetals(material) {
  const petals = [];
  const group = new Group();
  const geometry = new CircleGeometry(1, 16);
  for (let i = 0; i < PETALS; i++) {
    const arm = new Group();
    arm.rotation.z = (i / PETALS) * TAU;
    const petal = new Mesh(geometry, material[i % 2]);
    petal.position.z = 0.4 + (i % 2) * 0.01;
    arm.add(petal);
    group.add(arm);
    petals.push(petal);
  }
  return { group, petals };
}

export function createScene(canvas, { size }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setClearColor(0x1d5a78);
  const scene = new Scene();
  const camera = new OrthographicCamera(0, 1, 1, 0, -100, 100);
  camera.position.z = 10;
  scene.add(new AmbientLight(0xffffff, 1.6));
  const sun = new DirectionalLight(0xfff0dc, 2);
  sun.position.set(-0.4, 0.5, 0.8);
  scene.add(sun);

  const heights = new DataTexture(new Float32Array(size * size), size, size, RedFormat, FloatType);
  heights.minFilter = NearestFilter;
  heights.magFilter = NearestFilter;
  heights.needsUpdate = true;
  const waterMaterial = new ShaderMaterial({ ...WATER, uniforms: { tHeight: { value: heights }, cells: { value: size } } });
  const water = new Mesh(new PlaneGeometry(1, 1), waterMaterial);
  scene.add(water);

  const paper = [new MeshLambertMaterial({ color: 0xfff6ea, side: DoubleSide, flatShading: true })];
  const shadowMaterial = new MeshBasicMaterial({ color: 0x00142a, transparent: true, opacity: 0.2 });
  const padMaterial = new MeshLambertMaterial({ color: 0x4c9a5e, side: DoubleSide });
  const petalMaterial = [new MeshLambertMaterial({ color: 0xffe0ec, side: DoubleSide }), new MeshLambertMaterial({ color: 0xffc4d8, side: DoubleSide })];
  const dotMaterial = new MeshBasicMaterial({ color: 0xffd76a });
  const hull = boatGeometry();
  const disc = new CircleGeometry(1, 32);
  const pad = new CircleGeometry(1, 32, 0.35, TAU - 0.7);

  let boats = [];
  let lilies = [];
  function fill(boatList, lilyList) {
    for (const item of [...boats, ...lilies]) scene.remove(item.node);
    boats = boatList.map(() => {
      const node = new Group();
      const shadow = new Mesh(disc, shadowMaterial);
      shadow.scale.set(1.1, 0.55, 1);
      shadow.position.set(0.1, -0.15, -0.1);
      node.add(shadow, new Mesh(hull, paper[0]));
      scene.add(node);
      return { node };
    });
    lilies = lilyList.map(() => {
      const node = new Group();
      const { group, petals } = lilyPetals(petalMaterial);
      const dot = new Mesh(disc, dotMaterial);
      dot.scale.setScalar(0.16);
      dot.position.z = 0.6;
      node.add(new Mesh(pad, padMaterial), group, dot);
      scene.add(node);
      return { node, petals };
    });
  }

  let width = 1;
  let height = 1;
  function resize(w, h) {
    width = w;
    height = h;
    renderer.setSize(w, h, false);
    camera.right = w;
    camera.top = h;
    camera.updateProjectionMatrix();
    water.scale.set(w, h, 1);
    water.position.set(w / 2, h / 2, -50);
  }
  resize(canvas.clientWidth || 1, canvas.clientHeight || 1);
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));

  function render({ ripples, boats: boatList, lilies: lilyList }) {
    if (boats.length !== boatList.length || lilies.length !== lilyList.length) fill(boatList, lilyList);
    heights.image.data.set(ripples.height);
    heights.needsUpdate = true;
    boatList.forEach((b, i) => {
      const { node } = boats[i];
      node.position.set(b.x, height - b.y, 1);
      node.rotation.z = -b.angle;
      node.scale.setScalar(b.r);
    });
    lilyList.forEach((l, i) => {
      const { node, petals } = lilies[i];
      node.position.set(l.x, height - l.y, 0.5);
      node.scale.setScalar(l.r);
      const length = 0.25 + 0.75 * l.open;
      for (const petal of petals) {
        petal.scale.set(length * 0.5, 0.18 * (0.5 + l.open * 0.5), 1);
        petal.position.x = length * 0.5;
      }
    });
    renderer.render(scene, camera);
  }

  return {
    resize,
    render,
    setPixelRatio: (ratio) => renderer.setPixelRatio(ratio),
    dispose() {
      renderer.dispose();
      heights.dispose();
    },
  };
}
