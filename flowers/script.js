/* ============================================================
   ROMANTIC FLOWER SURPRISE — THREE.JS CINEMATIC EXPERIENCE
   Versi diperbaiki — bunga besar, amplop menempel, foto besar
   ============================================================ */

let THREE;
try {
  THREE = await import('three');
} catch (primaryError) {
  console.warn('[Three.js] CDN utama gagal, mencoba CDN cadangan...', primaryError);
  try {
    THREE = await import('https://unpkg.com/three@0.160.0/build/three.module.js');
  } catch (fallbackError) {
    const screen = document.getElementById('loading-screen');
    if (screen) {
      screen.innerHTML = '';
      const message = document.createElement('p');
      message.textContent = 'Three.js tidak dapat dimuat. Periksa koneksi internet atau akses CDN.';
      message.style.cssText = 'max-width:420px;padding:24px;text-align:center;color:#ffb6d9;font:14px/1.7 Georgia,serif;';
      screen.appendChild(message);
    }
    throw new Error('Three.js gagal dimuat dari jsDelivr dan unpkg.');
  }
}

/* ============================================================
   KONFIGURASI
   ============================================================ */

const CONFIG = {
  recipient: "",
  subtitle: "Something beautiful, just for you.",
  sender: "@_diaanutamii",
  primaryColor: "#ffb6d9",
  textColor: "#ffffff",
  fontFamily: "Georgia",
  animationSpeed: 1,
  autoPlay: true,
  musicEnabled: true,
  musicVolume: 0.45,
  photoUrl: "assets/foto.png",
  musicFile: "assets/music.mp3"
};

/* ============================================================
   UTILITAS
   ============================================================ */

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOutCubic = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const rand = (min, max) => Math.random() * (max - min) + min;

function easeOutBack(x) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

/* ============================================================
   GLOBAL STATE
   ============================================================ */

let floatingPetals = [];
let scene, camera, renderer;
let particleSystem, particleTargets;
let particleCount = 2600;
let flowerGroup, bouquetGroup, wrapperGroup, ribbonGroup;
let butterflies = [];
let sparkleSystem, ambientParticles;
let starField;
let pointer = { x: 0, y: 0 };
let mouse3D = new THREE.Vector3(0, 0, 0);

let envelopeGroup = null;
let envelopeBody = null;
let envelopeFlap = null;
let envelopeSeal = null;
let envelopePhoto = null;
let envelopePhotoFrame = null;

let envelopeRevealed = false;
let envelopePhotoTexture = null;

const PHASE = {
  PARTICLE_SWIRL_START: 0.0,
  PARTICLE_CONVERGE_START: 1.4,
  PARTICLE_CONVERGE_END: 4.2,

  FLOWER_BLOOM_START: 3.8,
  FLOWER_BLOOM_END: 9.0,

  BUTTERFLY_START: 5.0,

  ENVELOPE_START: 4.2,
  ENVELOPE_RISE_END: 8.6,
  ENVELOPE_FORWARD_END: 9.0,

  ENVELOPE_SEAL_END: 9.8,
  ENVELOPE_OPEN_END: 11.2,

  ENVELOPE_PHOTO_START: 11.4,
  ENVELOPE_PHOTO_END: 14.0,

  MESSAGE_START: 16.5,
  COMPLETE: 20.0
};

let experienceStartTime = 0;
let isExperienceActive = false;
let messageRevealed = false;
let muted = false;
let audioElement = null;
let clockReady = false;

/* ============================================================
   DOM
   ============================================================ */

const $ = (id) => document.getElementById(id);

const loadingScreen = $('loading-screen');
const introScreen = $('intro-screen');
const messageScreen = $('message-screen');
const openBtn = $('open-btn');
const playAgainBtn = $('play-again-btn');
const muteBtn = $('mute-btn');
const muteIconOn = $('mute-icon-on');
const muteIconOff = $('mute-icon-off');
const mainTitleEl = $('main-title');
const subtitleEl = $('subtitle');
const senderEl = $('sender');
const senderWrap = $('sender-wrap');
const controls = $('controls');

/* ============================================================
   INISIALISASI THREE.JS
   ============================================================ */

function initThree() {
  const container = $('canvas-container');
  if (!container) throw new Error('Canvas container not found');

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x030207, 0.028);

  camera = new THREE.PerspectiveCamera(
    42,
    window.innerWidth / window.innerHeight,
    0.1,
    200
  );
  camera.position.set(0, 0.6, 11.5);
  camera.lookAt(0, 0.2, 0);

  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
  } catch (webglError) {
    throw new Error('WebGL tidak tersedia atau diblokir browser/GPU.');
  }
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x030207, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  pointer = { x: 0, y: 0 };

  setupLights();
  setupStars();
  setupAmbientParticles();
  setupParticleSystem();
  setupBouquet();

  window.addEventListener('resize', onResize);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: true });

  clockReady = true;
  console.log('[initThree] OK');
}

/* ============================================================
   LIGHTS
   ============================================================ */

function setupLights() {
  scene.add(new THREE.AmbientLight(0x4a3a5a, 0.55));

  const key = new THREE.DirectionalLight(0xffe6f2, 1.35);
  key.position.set(5, 8, 6);
  scene.add(key);

  const fill = new THREE.DirectionalLight(0x9a7ab8, 0.55);
  fill.position.set(-6, -2, -4);
  scene.add(fill);

  const rim = new THREE.PointLight(0xff9ec7, 2.2, 18, 1.6);
  rim.position.set(0, 1.5, 3.5);
  scene.add(rim);

  const back = new THREE.PointLight(0x8a6cff, 1.6, 16, 1.8);
  back.position.set(-2.5, 0.5, -4);
  scene.add(back);

  const bottom = new THREE.PointLight(0xffb6d9, 1.1, 14, 1.8);
  bottom.position.set(2.5, -2.5, 3);
  scene.add(bottom);
}

/* ============================================================
   STARFIELD
   ============================================================ */

function setupStars() {
  const starCount = 900;
  const positions = new Float32Array(starCount * 3);
  const sizes = new Float32Array(starCount);
  const colors = new Float32Array(starCount * 3);

  const palette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xffd6ec),
    new THREE.Color(0xc7a8ff),
    new THREE.Color(0xffb6d9)
  ];

  for (let i = 0; i < starCount; i++) {
    const r = rand(18, 60);
    const theta = rand(0, Math.PI * 2);
    const phi = Math.acos(rand(-1, 1));

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) * 0.6;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    sizes[i] = rand(0.08, 0.32);

    const c = palette[Math.floor(Math.random() * palette.length)];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) }
    },
    vertexShader: `
      attribute float size;
      varying vec3 vColor;
      uniform float uTime;
      uniform float uPixelRatio;
      void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float twinkle = 0.65 + 0.35 * sin(uTime * 1.8 + position.x * 7.0 + position.y * 5.0);
        gl_PointSize = size * uPixelRatio * 90.0 / -mvPosition.z * twinkle;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;
        float alpha = (1.0 - smoothstep(0.0, 0.5, d));
        alpha *= alpha;
        gl_FragColor = vec4(vColor, alpha * 0.85);
      }
    `
  });

  starField = new THREE.Points(geo, mat);
  scene.add(starField);
}

/* ============================================================
   AMBIENT PARTICLES
   ============================================================ */

function setupAmbientParticles() {
  const count = 260;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const speeds = new Float32Array(count);

  const palette = [
    new THREE.Color(0xffb6d9),
    new THREE.Color(0xffffff),
    new THREE.Color(0xc7a8ff),
    new THREE.Color(0xffd6ec)
  ];

  for (let i = 0; i < count; i++) {
    positions[i * 3] = rand(-9, 9);
    positions[i * 3 + 1] = rand(-5, 5);
    positions[i * 3 + 2] = rand(-6, 4);

    const c = palette[Math.floor(Math.random() * palette.length)];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;

    sizes[i] = rand(0.6, 1.8);
    speeds[i] = rand(0.2, 0.8);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('speed', new THREE.BufferAttribute(speeds, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      uOpacity: { value: 0.2 }
    },
    vertexShader: `
      attribute float size;
      attribute float speed;
      varying vec3 vColor;
      uniform float uTime;
      uniform float uPixelRatio;
      void main() {
        vColor = color;
        vec3 pos = position;
        pos.y += sin(uTime * speed + pos.x * 1.3) * 0.35;
        pos.x += cos(uTime * speed * 0.7 + pos.z * 1.1) * 0.25;
        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = size * uPixelRatio * 45.0 / -mvPosition.z;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      uniform float uOpacity;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;
        float alpha = (1.0 - smoothstep(0.0, 0.5, d));
        alpha = pow(alpha, 2.2);
        gl_FragColor = vec4(vColor, alpha * uOpacity);
      }
    `
  });

  ambientParticles = new THREE.Points(geo, mat);
  scene.add(ambientParticles);
}

/* ============================================================
   PARTICLE SYSTEM — PHASE 1
   ============================================================ */

function setupParticleSystem() {
  const targets = generateBouquetSilhouette(particleCount);

  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const sizes = new Float32Array(particleCount);
  const seeds = new Float32Array(particleCount);

  const palette = [
    new THREE.Color(0xffb6d9),
    new THREE.Color(0xffffff),
    new THREE.Color(0xffd6ec),
    new THREE.Color(0xc7a8ff),
    new THREE.Color(0xff8fc4),
    new THREE.Color(0xffe4f0)
  ];

  for (let i = 0; i < particleCount; i++) {
    const r = rand(3.5, 9.5);
    const theta = rand(0, Math.PI * 2);
    const phi = Math.acos(rand(-1, 1));

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) * 0.75;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const c = palette[Math.floor(Math.random() * palette.length)];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;

    sizes[i] = rand(0.9, 2.6);
    seeds[i] = Math.random();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('seed', new THREE.BufferAttribute(seeds, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      uMouse: { value: new THREE.Vector3(0, 0, 0) },
      uOpacity: { value: 1.0 }
    },
    vertexShader: `
      attribute float size;
      attribute float seed;
      varying vec3 vColor;
      uniform float uTime;
      uniform float uProgress;
      uniform float uPixelRatio;
      uniform vec3 uMouse;

      void main() {
        vColor = color;

        vec3 pos = position;

        float swirl = (1.0 - uProgress);
        pos.x += sin(uTime * 0.6 + seed * 6.28) * 0.55 * swirl;
        pos.y += cos(uTime * 0.5 + seed * 4.71) * 0.45 * swirl;
        pos.z += sin(uTime * 0.4 + seed * 3.14) * 0.35 * swirl;

        vec3 toMouse = uMouse - pos;
        float mouseDist = length(toMouse);
        float mouseInfluence = (1.0 - smoothstep(0.0, 4.5, mouseDist)) * 0.35;
        pos += normalize(toMouse + 0.0001) * mouseInfluence;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        float twinkle = 0.6 + 0.4 * sin(uTime * 2.2 + seed * 12.0);
        gl_PointSize = size * uPixelRatio * 75.0 / -mvPosition.z * twinkle;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      uniform float uOpacity;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;
        float alpha = (1.0 - smoothstep(0.0, 0.5, d));
        alpha = pow(alpha, 2.0);
        float core = (1.0 - smoothstep(0.0, 0.15, d));
        vec3 col = vColor + core * 0.45;
        gl_FragColor = vec4(col, alpha * uOpacity);
      }
    `
  });

  particleSystem = new THREE.Points(geo, mat);
  particleSystem.frustumCulled = false;
  scene.add(particleSystem);

  particleTargets = targets;
}

/* ============================================================
   BOUQUET SILHOUETTE TARGETS
   ============================================================ */

function generateBouquetSilhouette(count) {
  const targets = new Float32Array(count * 3);
  const flowerCenters = [];
  const flowerCount = 9;

  for (let i = 0; i < flowerCount; i++) {
    const angle = (i / flowerCount) * Math.PI * 2 + rand(-0.3, 0.3);
    const radius = i === 0 ? 0 : rand(0.42, 0.88);
    const height = i === 0 ? 0.15 : rand(-0.55, 0.65);

    flowerCenters.push(new THREE.Vector3(
      Math.cos(angle) * radius,
      height,
      Math.sin(angle) * radius * 0.45
    ));
  }

  for (let i = 0; i < count; i++) {
    const fc = flowerCenters[i % flowerCount];
    const petalAngle = rand(0, Math.PI * 2);
    const petalRadius = rand(0.05, 0.62);
    const lobe = Math.sin(petalAngle * 3 + i * 0.37) * 0.15;

    const offsetX = Math.cos(petalAngle) * (petalRadius + lobe);
    const offsetY = Math.sin(petalAngle) * (petalRadius * 0.7 + lobe * 0.5);
    const offsetZ = Math.sin(petalAngle * 2) * 0.18;

    targets[i * 3] = fc.x + offsetX;
    targets[i * 3 + 1] = fc.y + offsetY;
    targets[i * 3 + 2] = fc.z + offsetZ;
  }

  const wrapperStart = Math.floor(count * 0.85);
  for (let i = wrapperStart; i < count; i++) {
    const t = (i - wrapperStart) / (count - wrapperStart);
    const y = -1.2 - t * 1.6;
    const spread = 0.55 * (1 - t * 0.7);
    const angle = rand(0, Math.PI * 2);
    targets[i * 3] = Math.cos(angle) * spread * rand(0.5, 1);
    targets[i * 3 + 1] = y;
    targets[i * 3 + 2] = Math.sin(angle) * spread * 0.6;
  }

  return targets;
}

/* ============================================================
   BOUQUET
   ============================================================ */

function setupBouquet() {
  bouquetGroup = new THREE.Group();
  bouquetGroup.position.set(0, 0.2, 0);
  bouquetGroup.scale.setScalar(0.72);
  bouquetGroup.visible = false;
  scene.add(bouquetGroup);

  flowerGroup = new THREE.Group();
  flowerGroup.scale.setScalar(1.35);
  bouquetGroup.add(flowerGroup);

  wrapperGroup = new THREE.Group();
  bouquetGroup.add(wrapperGroup);

  ribbonGroup = new THREE.Group();
  bouquetGroup.add(ribbonGroup);

  createFlowers();
  createWrapper();
  createRibbon();
  createSparkles();

  createEnvelope();
}

/* ============================================================
   PETAL GEOMETRY
   ============================================================ */

function createPetalGeometry(length, width, colorBase, colorEdge) {
  const shape = new THREE.Shape();

  shape.moveTo(0, 0);
  shape.quadraticCurveTo(
    -width * 0.9, length * 0.25,
    -width * 0.78, length * 0.68
  );
  shape.quadraticCurveTo(
    -width * 0.65, length * 0.94,
    0, length
  );
  shape.quadraticCurveTo(
    width * 0.65, length * 0.94,
    width * 0.78, length * 0.68
  );
  shape.quadraticCurveTo(
    width * 0.9, length * 0.25,
    0, 0
  );

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 2,
    bevelSize: 0.018,
    bevelThickness: 0.018,
    curveSegments: 18
  });

  geometry.translate(0, 0, -0.0225);

  const pos = geometry.attributes.position;
  const colors = [];

  const base = new THREE.Color(colorBase);
  const edge = new THREE.Color(colorEdge);
  const vein = new THREE.Color(0xff83b6);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const v = THREE.MathUtils.clamp(y / length, 0, 1);
    const u = THREE.MathUtils.clamp(
      Math.abs(x) / width,
      0, 1
    );

    const curve =
      Math.sin(v * Math.PI) * 0.13 * length -
      Math.pow(u, 2) * 0.045;

    pos.setZ(i, z + curve);

    const color = base.clone().lerp(
      edge,
      Math.pow(u, 1.5) * 0.7 + v * 0.12
    );

    const centerVein = Math.exp(-Math.pow(x / (width * 0.09), 2));
    color.lerp(vein, centerVein * (1 - v) * 0.22);

    colors.push(color.r, color.g, color.b);
  }

  geometry.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(colors, 3)
  );

  geometry.computeVertexNormals();

  const material = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.02,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
    side: THREE.DoubleSide
  });

  return new THREE.Mesh(geometry, material);
}

/* ============================================================
   PARTICLE LILY
   ============================================================ */

function createParticleLily(scale = 1) {
  const positions = [];
  const colors = [];

  const deepPink = new THREE.Color(0xee1e78);
  const midPink = new THREE.Color(0xff69b2);
  const whitePink = new THREE.Color(0xfff8fc);
  const yellow = new THREE.Color(0xebf096);

  const petalCount = 6;
  const samples = 420;

  for (let k = 0; k < petalCount; k++) {
    const phi = (k / petalCount) * Math.PI * 2;
    const dx = Math.cos(phi);
    const dz = Math.sin(phi);

    for (let i = 0; i < samples; i++) {
      const s = Math.pow(Math.random(), 0.9);
      const t = rand(-1, 1);

      const w = 1.05 * Math.sqrt(s) *
        Math.pow(1 - s, 0.65) * 0.34 * scale;

      const radius = 0.34 * (0.10 + 0.88 * s);
      const lift = 0.34 * (0.55 * s - 0.50 * s * s)
        + 0.18 * w * t * t;

      const wave = 0.04 * 0.34 *
        Math.sin(s * 11 + k) * t;

      const x = -dx * radius + Math.sin(phi) * t * w;
      const y = lift + wave;
      const z = dz * radius + Math.cos(phi) * t * w;

      positions.push(x, y, z);

      const at = Math.abs(t);
      const color = deepPink.clone().lerp(
        midPink,
        smoothstep(0, 0.4, at)
      );

      color.lerp(
        whitePink,
        Math.pow(smoothstep(0.5, 0.95, at), 0.9)
      );

      color.lerp(
        yellow,
        (1 - smoothstep(0, 0.28, s)) * 0.85
      );

      colors.push(color.r, color.g, color.b);
    }
  }

  for (let i = 0; i < 6; i++) {
    const angle = i / 6 * Math.PI * 2;

    for (let j = 0; j < 35; j++) {
      const t = j / 35;
      positions.push(
        Math.cos(angle) * t * 0.10,
        t * 0.11,
        Math.sin(angle) * t * 0.10
      );

      colors.push(0.94, 0.85, 0.65);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3)
  );
  geometry.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(colors, 3)
  );

  const material = new THREE.PointsMaterial({
    size: 0.025,
    vertexColors: true,
    transparent: true,
    opacity: 0.98,
    depthWrite: false,
    blending: THREE.NormalBlending,
    sizeAttenuation: true
  });

  return new THREE.Points(geometry, material);
}

/* ============================================================
   FLOWERS
   ============================================================ */

function createFlowers() {
  const flowers = [];
  const count = 50;

  const center = new THREE.Vector3(0, 0.55, 0);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    const y = 1 - (1 - Math.cos(THREE.MathUtils.degToRad(98)))
      * (i + 0.5) / count;

    const radius = Math.sqrt(1 - y * y);
    const angle = goldenAngle * i;

    const direction = new THREE.Vector3(
      radius * Math.cos(angle),
      y,
      radius * Math.sin(angle)
    ).normalize();

    const distance = 1.0 + (i % 2 ? 0.11 : -0.06)
      + rand(-0.03, 0.03);

    const flower = new THREE.Group();

    flower.position.copy(
      center.clone().add(direction.clone().multiplyScalar(distance))
    );

    const lily = createParticleLily(rand(0.88, 1.08));

    lily.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction
    );

    flower.add(lily);

    flower.userData.delay = 0.15 + y * 1.5 + rand(0, 0.35);
    flower.userData.flowerIndex = i;

    flower.scale.setScalar(0.001);
    flower.visible = false;

    flowerGroup.add(flower);
    flowers.push(flower);
  }

  flowerGroup.userData.flowers = flowers;
}

/* ============================================================
   WRAPPER
   ============================================================ */

function createWrapper() {
  const positions = [];
  const colors = [];

  const count = 85000;

  const pink = new THREE.Color(0xd74686);
  const lightPink = new THREE.Color(0xfa8cba);
  const highlight = new THREE.Color(0xffcde1);

  for (let i = 0; i < count; i++) {
    const y = rand(-1.25, 0.42);
    const angle = rand(0, Math.PI * 2);

    const f = (y + 1.25) / 1.67;

    const fold = 1 + 0.07 * Math.cos(9 * angle + 2 * y);
    const radius = (0.10 + 0.92 * Math.pow(f, 1.05)) * fold;

    const x = radius * Math.cos(angle);
    const z = radius * Math.sin(angle);

    positions.push(x, y, z);

    const light = 0.5 + 0.5 *
      Math.max(0, Math.cos(angle - 0.8));

    const color = pink.clone().lerp(lightPink, f * 0.6);
    color.lerp(highlight, Math.pow(light, 5) * 0.35);

    colors.push(color.r, color.g, color.b);
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3)
  );

  geometry.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(colors, 3)
  );

  const material = new THREE.PointsMaterial({
    size: 0.018,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    sizeAttenuation: true
  });

  const wrapper = new THREE.Points(geometry, material);
  wrapperGroup.add(wrapper);

  wrapperGroup.scale.setScalar(0.001);
  wrapperGroup.visible = false;
}

/* ============================================================
   RIBBON
   ============================================================ */

function createRibbon() {
  const ribbonColor = 0xff8fc0;
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: ribbonColor,
    emissive: ribbonColor,
    emissiveIntensity: 0.25,
    roughness: 0.35,
    metalness: 0.25
  });

  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.48, 0.045, 10, 32),
    ribbonMat
  );
  band.rotation.x = Math.PI / 2;
  band.position.y = -1.05;
  ribbonGroup.add(band);

  const createLoop = (side) => {
    const loop = new THREE.Group();

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * 0.28, 0.16, 0.08),
      new THREE.Vector3(side * 0.42, 0.04, 0.12),
      new THREE.Vector3(side * 0.3, -0.12, 0.08),
      new THREE.Vector3(0, 0, 0)
    ]);

    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 24, 0.032, 8, false),
      ribbonMat
    );
    loop.add(tube);

    const innerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * 0.2, 0.1, 0.05),
      new THREE.Vector3(side * 0.3, 0.02, 0.08),
      new THREE.Vector3(side * 0.22, -0.08, 0.05),
      new THREE.Vector3(0, 0, 0)
    ]);
    const innerTube = new THREE.Mesh(
      new THREE.TubeGeometry(innerCurve, 20, 0.018, 6, false),
      new THREE.MeshStandardMaterial({
        color: 0xffd6ec,
        emissive: 0xffb6d9,
        emissiveIntensity: 0.35,
        roughness: 0.3,
        metalness: 0.4
      })
    );
    loop.add(innerTube);
    return loop;
  };

  ribbonGroup.add(createLoop(-1));
  ribbonGroup.add(createLoop(1));

  const tailCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.06, 0, 0),
    new THREE.Vector3(-0.14, -0.25, 0.06),
    new THREE.Vector3(-0.2, -0.55, 0.1),
    new THREE.Vector3(-0.16, -0.85, 0.06)
  ]);
  ribbonGroup.add(new THREE.Mesh(
    new THREE.TubeGeometry(tailCurveL, 20, 0.026, 6, false),
    ribbonMat
  ));

  const tailCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, 0, 0),
    new THREE.Vector3(0.12, -0.28, 0.05),
    new THREE.Vector3(0.18, -0.6, 0.08),
    new THREE.Vector3(0.22, -0.92, 0.05)
  ]);
  ribbonGroup.add(new THREE.Mesh(
    new THREE.TubeGeometry(tailCurveR, 20, 0.026, 6, false),
    ribbonMat
  ));

  const knot = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 12, 12),
    ribbonMat
  );
  knot.position.set(0, 0.02, 0.08);
  ribbonGroup.add(knot);

  ribbonGroup.position.set(0, -0.95, 0.42);
  ribbonGroup.scale.setScalar(0.001);
  ribbonGroup.visible = false;
}

/* ============================================================
   ENVELOPE — MENEMPEL PADA BUKET, FOTO BESAR
   ============================================================ */

function createEnvelope() {
  envelopeGroup = new THREE.Group();

  envelopeGroup.position.set(0, -0.85, 0.55);
  envelopeGroup.scale.setScalar(0.001);
  envelopeGroup.visible = false;

  bouquetGroup.add(envelopeGroup);

  const width = 1.15;
  const height = 0.78;

  const envelopeMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xf5a6c8,
    roughness: 0.38,
    metalness: 0.04,
    clearcoat: 0.65,
    clearcoatRoughness: 0.25,
    side: THREE.DoubleSide
  });

  const foldMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xf8b6d2,
    roughness: 0.42,
    metalness: 0.02,
    side: THREE.DoubleSide
  });

  envelopeBody = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 0.06),
    envelopeMaterial
  );

  envelopeGroup.add(envelopeBody);

  const front = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshPhysicalMaterial({
      color: 0xffd8e8,
      roughness: 0.48,
      side: THREE.DoubleSide
    })
  );

  front.position.z = 0.032;
  envelopeGroup.add(front);

  const pocketShape = new THREE.Shape();
  pocketShape.moveTo(-width / 2, -height / 2);
  pocketShape.lineTo(width / 2, -height / 2);
  pocketShape.lineTo(0, -0.03);
  pocketShape.closePath();

  const pocket = new THREE.Mesh(
    new THREE.ShapeGeometry(pocketShape),
    foldMaterial
  );

  pocket.position.z = 0.035;
  envelopeGroup.add(pocket);

  const leftShape = new THREE.Shape();
  leftShape.moveTo(-width / 2, -height / 2);
  leftShape.lineTo(0, 0);
  leftShape.lineTo(-width / 2, height / 2);
  leftShape.closePath();

  const leftFold = new THREE.Mesh(
    new THREE.ShapeGeometry(leftShape),
    foldMaterial
  );

  leftFold.position.z = 0.036;
  envelopeGroup.add(leftFold);

  const rightShape = new THREE.Shape();
  rightShape.moveTo(width / 2, -height / 2);
  rightShape.lineTo(0, 0);
  rightShape.lineTo(width / 2, height / 2);
  rightShape.closePath();

  const rightFold = new THREE.Mesh(
    new THREE.ShapeGeometry(rightShape),
    foldMaterial
  );

  rightFold.position.z = 0.037;
  envelopeGroup.add(rightFold);

  /* ==========================================================
     FOTO — DIPERBESAR MENJADI ±SETENGAH UKURAN BUKET
     ========================================================== */

  const photoCanvas = document.createElement('canvas');
  photoCanvas.width = 768;
  photoCanvas.height = 940;

  const ctx = photoCanvas.getContext('2d');

  function drawPhotoPlaceholder() {
    ctx.fillStyle = '#fffafc';
    ctx.fillRect(0, 0, 768, 940);

    ctx.fillStyle = '#f8dce8';
    ctx.fillRect(60, 60, 648, 700);

    ctx.fillStyle = '#a85d7d';
    ctx.font = 'bold 52px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('OUR PHOTO', 384, 420);

    ctx.font = 'italic 38px Georgia';
    ctx.fillText('A beautiful memory', 384, 820);

    ctx.strokeStyle = '#e6a2bf';
    ctx.lineWidth = 18;
    ctx.strokeRect(18, 18, 732, 904);
  }

  drawPhotoPlaceholder();

  envelopePhotoTexture = new THREE.CanvasTexture(photoCanvas);
  envelopePhotoTexture.colorSpace = THREE.SRGBColorSpace;

  if (CONFIG.photoUrl) {
    const image = new Image();

    image.onload = () => {
      ctx.fillStyle = '#fffafc';
      ctx.fillRect(0, 0, 768, 940);

      ctx.fillStyle = '#f8dce8';
      ctx.fillRect(60, 60, 648, 700);

      const ratio = image.width / image.height;
      const boxRatio = 648 / 700;

      let drawWidth;
      let drawHeight;

      if (ratio > boxRatio) {
        drawHeight = 700;
        drawWidth = 700 * ratio;
      } else {
        drawWidth = 648;
        drawHeight = 648 / ratio;
      }

      ctx.drawImage(
        image,
        384 - drawWidth / 2,
        60 + (700 - drawHeight) / 2,
        drawWidth,
        drawHeight
      );

      ctx.fillStyle = '#a85d7d';
      ctx.font = 'italic 38px Georgia';
      ctx.textAlign = 'center';
      ctx.fillText('A beautiful memory', 384, 840);

      ctx.strokeStyle = '#e6a2bf';
      ctx.lineWidth = 18;
      ctx.strokeRect(18, 18, 732, 904);

      envelopePhotoTexture.needsUpdate = true;
    };

    image.onerror = () => {
      console.warn('[Envelope] Foto tidak ditemukan:', CONFIG.photoUrl);
    };

    image.src = CONFIG.photoUrl;
  }

  /* ==========================================================
     UKURAN FOTO DIPERBESAR: 1.25 x 1.55 (≈½ tinggi buket)
     ========================================================== */
    envelopePhotoFrame = new THREE.Mesh(
      new THREE.PlaneGeometry(1.38, 1.70),
      new THREE.MeshBasicMaterial({
        color: 0xffd5e5,
        side: THREE.DoubleSide,
        depthTest: false,
        depthWrite: false,
        transparent: true
      })
    );
    envelopePhotoFrame.position.set(0, -0.15, 0.15);
    envelopePhotoFrame.renderOrder = 10;
    envelopePhotoFrame.scale.setScalar(0.001);
    envelopeGroup.add(envelopePhotoFrame);

    envelopePhoto = new THREE.Mesh(
      new THREE.PlaneGeometry(1.28, 1.58),
      new THREE.MeshBasicMaterial({
        map: envelopePhotoTexture,
        side: THREE.DoubleSide,
        depthTest: false,
        depthWrite: false,
        transparent: true
      })
    );
    envelopePhoto.position.set(0, -0.15, 0.16);
    envelopePhoto.renderOrder = 11;
    envelopePhoto.scale.setScalar(0.001);
    envelopeGroup.add(envelopePhoto);
      
  /* ==========================================================
     TUTUP ATAS
     ========================================================== */

  envelopeFlap = new THREE.Group();
  envelopeFlap.position.set(0, height / 2, 0.08);

  const flapShape = new THREE.Shape();
  flapShape.moveTo(-width / 2, 0);
  flapShape.lineTo(width / 2, 0);
  flapShape.lineTo(0, -0.5);
  flapShape.closePath();

  const flapMesh = new THREE.Mesh(
    new THREE.ShapeGeometry(flapShape),
    new THREE.MeshPhysicalMaterial({
      color: 0xf08fb8,
      roughness: 0.34,
      metalness: 0.04,
      clearcoat: 0.7,
      side: THREE.DoubleSide
    })
  );

  envelopeFlap.add(flapMesh);
  envelopeGroup.add(envelopeFlap);

  /* ==========================================================
     SEGEL LILIN
     ========================================================== */

  envelopeSeal = new THREE.Group();

  const seal = new THREE.Mesh(
    new THREE.CircleGeometry(0.09, 40),
    new THREE.MeshPhysicalMaterial({
      color: 0xc94f83,
      roughness: 0.3,
      metalness: 0.18,
      clearcoat: 0.8
    })
  );

  seal.position.z = 0.02;
  envelopeSeal.add(seal);

  const sealCenter = new THREE.Mesh(
    new THREE.SphereGeometry(0.034, 20, 20),
    new THREE.MeshPhysicalMaterial({
      color: 0xffd6e7,
      emissive: 0x7a2548,
      emissiveIntensity: 0.25
    })
  );

  sealCenter.position.z = 0.025;
  envelopeSeal.add(sealCenter);

  envelopeSeal.position.set(0, 0.12, 0.13);
  envelopeGroup.add(envelopeSeal);

  envelopeGroup.userData.initialized = true;

  console.log('[Envelope] Created and attached to bouquet');
}

/* ============================================================
   ENVELOPE ANIMATION — FOTO BESAR KELUAR DARI AMPLOP
   ============================================================ */

function updateEnvelope(t) {
  if (!envelopeGroup) return;

  const {
    ENVELOPE_START,
    ENVELOPE_RISE_END,
    ENVELOPE_FORWARD_END,
    ENVELOPE_SEAL_END,
    ENVELOPE_OPEN_END,
    ENVELOPE_PHOTO_START,
    ENVELOPE_PHOTO_END
  } = PHASE;

  if (t < ENVELOPE_START) {
    envelopeGroup.visible = false;
    return;
  }

  envelopeGroup.visible = true;

  /* ==========================================================
     1. AMPLOP MUNCUL BERSAMAAN DENGAN BUKET
     ========================================================== */

  const appearProgress = smoothstep(
    ENVELOPE_START,
    ENVELOPE_RISE_END,
    t
  );

  const appearEase = easeOutBack(appearProgress);

  const baseScale = 0.68;
  const appearScale = lerp(
    0.001,
    baseScale,
    appearEase
  );

  envelopeGroup.scale.setScalar(
    Math.max(0.001, appearScale)
  );

  const forwardProgress = smoothstep(
    ENVELOPE_START,
    ENVELOPE_FORWARD_END,
    t
  );

  const forwardEase = easeInOutCubic(forwardProgress);

  envelopeGroup.position.set(
    0,
    lerp(-0.95, -0.78, forwardEase),
    lerp(0.40, 0.62, forwardEase)
  );

  envelopeGroup.rotation.x = lerp(
    0.18,
    0.05,
    forwardEase
  );
  envelopeGroup.rotation.z = lerp(
    -0.08,
    0,
    forwardEase
  );
  envelopeGroup.rotation.y = lerp(
    0.06,
    0,
    forwardEase
  );

  /* ==========================================================
     2. SEGEL LILIN MENGHILANG
     ========================================================== */

  const sealProgress = smoothstep(
    ENVELOPE_FORWARD_END - 0.4,
    ENVELOPE_SEAL_END,
    t
  );

  if (envelopeSeal) {
    envelopeSeal.scale.setScalar(
      Math.max(0.001, 1 - sealProgress)
    );

    envelopeSeal.rotation.z =
      sealProgress * Math.PI * 0.5;
  }

  /* ==========================================================
     3. TUTUP AMPLOP TERBUKA
     ========================================================== */

  const flapProgress = smoothstep(
    ENVELOPE_SEAL_END,
    ENVELOPE_OPEN_END,
    t
  );

  if (envelopeFlap) {
    envelopeFlap.rotation.x = lerp(
      0,
      Math.PI * 0.92,
      easeInOutCubic(flapProgress)
    );
  }

  /* ==========================================================
   4. FOTO BESAR KELUAR DARI AMPLOP — DI DEPAN & JELAS
   ========================================================== */

const photoProgress = smoothstep(
  ENVELOPE_PHOTO_START,
  ENVELOPE_PHOTO_END,
  t
);

if (envelopePhoto && envelopePhotoFrame) {
  const photoScale = easeOutBack(photoProgress) * 1.0;

  envelopePhoto.scale.setScalar(
    Math.max(0.001, photoScale)
  );

  envelopePhotoFrame.scale.setScalar(
    Math.max(0.001, photoScale)
  );

  // Foto naik keluar dari amplop dan berhenti DI DEPAN amplop
  const photoY = lerp(
    -0.20,
    0.72,
    easeOutCubic(photoProgress)
  );

  // z dinaikkan agar selalu di depan lipatan amplop
  const photoZ = lerp(
    0.12,
    0.22,
    easeOutCubic(photoProgress)
  );

  envelopePhoto.position.set(0, photoY, photoZ + 0.01);
  envelopePhotoFrame.position.set(0, photoY, photoZ);

  const photoRotation = lerp(
    0.06,
    0,
    photoProgress
  );

  envelopePhoto.rotation.z = photoRotation;
  envelopePhotoFrame.rotation.z = photoRotation;
}}

/* ============================================================
   SPARKLES
   ============================================================ */

function createSparkles() {
  const count = 180;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count);

  const palette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xffd6ec),
    new THREE.Color(0xffb6d9),
    new THREE.Color(0xfff3b0)
  ];

  for (let i = 0; i < count; i++) {
    const angle = rand(0, Math.PI * 2);
    const radius = rand(0.4, 2.4);
    const height = rand(-2.4, 1.5);

    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = height;
    positions[i * 3 + 2] = Math.sin(angle) * radius * 0.7;

    const c = palette[Math.floor(Math.random() * palette.length)];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;

    sizes[i] = rand(0.5, 1.6);
    seeds[i] = Math.random();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('seed', new THREE.BufferAttribute(seeds, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      uOpacity: { value: 0.0 }
    },
    vertexShader: `
      attribute float size;
      attribute float seed;
      varying vec3 vColor;
      uniform float uTime;
      uniform float uPixelRatio;
      void main() {
        vColor = color;
        vec3 pos = position;
        pos.y += sin(uTime * 0.8 + seed * 6.28) * 0.22;
        pos.x += cos(uTime * 0.5 + seed * 4.0) * 0.15;
        pos.z += sin(uTime * 0.6 + seed * 5.0) * 0.12;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        float twinkle = 0.55 + 0.45 * sin(uTime * 3.0 + seed * 15.0);
        gl_PointSize = size * uPixelRatio * 55.0 / -mvPosition.z * twinkle;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      uniform float uOpacity;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;
        float alpha = (1.0 - smoothstep(0.0, 0.5, d));
        alpha = pow(alpha, 2.5);
        float core = (1.0 - smoothstep(0.0, 0.12, d));
        vec3 col = vColor + core * 0.6;
        gl_FragColor = vec4(col, alpha * uOpacity);
      }
    `
  });

  sparkleSystem = new THREE.Points(geo, mat);
  sparkleSystem.frustumCulled = false;
  bouquetGroup.add(sparkleSystem);
}

/* ============================================================
   BUTTERFLY
   ============================================================ */

function createButterfly() {
  const group = new THREE.Group();

  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x5a9eff,
    emissive: 0x3a6eff,
    emissiveIntensity: 0.65,
    roughness: 0.35,
    metalness: 0.1,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.78
  });

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8),
    new THREE.MeshStandardMaterial({
      color: 0x1a1a3a,
      roughness: 0.5,
      metalness: 0.3
    })
  );
  body.rotation.x = Math.PI / 2;
  group.add(body);

  function createWingShape() {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.bezierCurveTo(0.1, 0.15, 0.35, 0.25, 0.42, 0.12);
    shape.bezierCurveTo(0.45, 0.05, 0.4, -0.02, 0.3, -0.08);
    shape.bezierCurveTo(0.35, -0.18, 0.3, -0.3, 0.18, -0.22);
    shape.bezierCurveTo(0.08, -0.18, 0.02, -0.12, 0, -0.05);
    shape.lineTo(0, 0);
    return shape;
  }

  const wingShape = createWingShape();
  const wingGeo = new THREE.ShapeGeometry(wingShape, 16);

  const leftWingPivot = new THREE.Group();
  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.scale.x = -1;
  leftWingPivot.add(leftWing);

  const rightWingPivot = new THREE.Group();
  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWingPivot.add(rightWing);

  group.add(leftWingPivot);
  group.add(rightWingPivot);

  group.userData.leftWing = leftWingPivot;
  group.userData.rightWing = rightWingPivot;
  group.userData.wingPhase = rand(0, Math.PI * 2);

  return group;
}

function spawnButterflies() {
  if (!bouquetGroup) return;
  const count = 3;
  for (let i = 0; i < count; i++) {
    const b = createButterfly();
    b.scale.setScalar(rand(0.5, 0.75));
    b.userData.baseScale = b.scale.x;
    b.userData.orbitRadius = rand(1.6, 2.4);
    b.userData.orbitSpeed = rand(0.4, 0.7) * (Math.random() > 0.5 ? 1 : -1);
    b.userData.orbitHeight = rand(-0.5, 1.2);
    b.userData.orbitPhase = rand(0, Math.PI * 2);
    b.userData.bobPhase = rand(0, Math.PI * 2);
    b.userData.bobSpeed = rand(1.2, 2.0);
    b.userData.wanderPhase = rand(0, Math.PI * 2);
    b.visible = false;
    bouquetGroup.add(b);
    butterflies.push(b);
  }
}

function updateButterflies(t) {
  butterflies.forEach((b, idx) => {
    const d = b.userData;

    const appearProgress = clamp((t - PHASE.BUTTERFLY_START - idx * 0.3) / 1.5, 0, 1);
    if (appearProgress <= 0) {
      b.visible = false;
      return;
    }
    b.visible = true;

    const orbitAngle = t * d.orbitSpeed + d.orbitPhase;
    const radius = d.orbitRadius + Math.sin(t * 0.5 + d.wanderPhase) * 0.25;

    const x = Math.cos(orbitAngle) * radius;
    const z = Math.sin(orbitAngle) * radius * 0.7;
    const y = d.orbitHeight + Math.sin(t * d.bobSpeed + d.bobPhase) * 0.35;

    b.position.set(x, y, z);

    const tangentX = -Math.sin(orbitAngle) * d.orbitSpeed;
    const tangentZ = Math.cos(orbitAngle) * d.orbitSpeed * 0.7;
    b.rotation.y = Math.atan2(tangentX, tangentZ);
    b.rotation.z = Math.sin(t * 1.5 + idx) * 0.15;

    const flapSpeed = 12 + idx * 2;
    const flapAngle = Math.sin(t * flapSpeed + d.wingPhase) * 0.75 + 0.2;
    d.leftWing.rotation.y = flapAngle;
    d.rightWing.rotation.y = -flapAngle;

    const targetScale = d.baseScale * easeOutCubic(appearProgress);
    b.scale.setScalar(targetScale);
  });
}

/* ============================================================
   POINTER
   ============================================================ */

function updateMouse3D() {
  if (!camera) return;
  const vec = new THREE.Vector3(pointer.x, pointer.y, 0.5).unproject(camera);
  const dir = vec.sub(camera.position).normalize();
  const dist = -camera.position.z / dir.z;
  mouse3D.copy(camera.position).add(dir.multiplyScalar(dist));
}

function onPointerMove(e) {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  updateMouse3D();
}

function onTouchMove(e) {
  if (e.touches.length > 0) {
    const touch = e.touches[0];
    pointer.x = (touch.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(touch.clientY / window.innerHeight) * 2 + 1;
    updateMouse3D();
  }
}

/* ============================================================
   RESIZE
   ============================================================ */

function onResize() {
  if (!camera || !renderer) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

  const pr = Math.min(window.devicePixelRatio || 1, 1.5);
  [starField, ambientParticles, particleSystem, sparkleSystem].forEach(obj => {
    if (obj && obj.material && obj.material.uniforms && obj.material.uniforms.uPixelRatio) {
      obj.material.uniforms.uPixelRatio.value = pr;
    }
  });
}

/* ============================================================
   AUDIO
   ============================================================ */

function setupAudio() {
  if (!CONFIG.musicEnabled) return;

  try {
    audioElement = new Audio(CONFIG.musicFile);
    audioElement.loop = true;
    audioElement.volume = CONFIG.musicVolume;
    audioElement.preload = 'auto';

    audioElement.addEventListener('error', () => {
      console.warn('[Audio] Music file not found. Continuing without music.');
      audioElement = null;
    });
  } catch (e) {
    console.warn('[Audio] Setup failed:', e);
    audioElement = null;
  }
}

function playMusic() {
  if (!CONFIG.musicEnabled || !audioElement || muted) return;
  audioElement.play().catch(() => {
    console.warn('[Audio] Playback requires user interaction.');
  });
}

function toggleMute() {
  if (!audioElement) return;
  muted = !muted;
  if (muted) {
    audioElement.pause();
    if (muteIconOn) muteIconOn.style.display = 'none';
    if (muteIconOff) muteIconOff.style.display = 'block';
  } else {
    audioElement.play().catch(() => {});
    if (muteIconOn) muteIconOn.style.display = 'block';
    if (muteIconOff) muteIconOff.style.display = 'none';
  }
}

/* ============================================================
   START EXPERIENCE
   ============================================================ */

function startExperience() {
  if (isExperienceActive) return;

  console.log('[startExperience] Starting...');

  experienceStartTime = performance.now();
  isExperienceActive = true;
  messageRevealed = false;

  if (introScreen) introScreen.classList.remove('active');

  playMusic();

  if (bouquetGroup) bouquetGroup.visible = true;

  spawnButterflies();

  if (camera) camera.position.set(0, 0.6, 11.5);

  console.log('[startExperience] OK — timer reset');
}

/* ============================================================
   TIMELINE
   ============================================================ */

function getTimelineTime() {
  if (!isExperienceActive) return 0;
  return (performance.now() - experienceStartTime) / 1000;
}

/* ============================================================
   UPDATE PARTICLE
   ============================================================ */

function updateParticles(t) {
  if (!particleSystem) return;

  const mat = particleSystem.material;
  mat.uniforms.uTime.value = t;
  mat.uniforms.uMouse.value.copy(mouse3D);

  const convergeProgress = clamp(
    (t - PHASE.PARTICLE_CONVERGE_START) / (PHASE.PARTICLE_CONVERGE_END - PHASE.PARTICLE_CONVERGE_START),
    0, 1
  );
  const easedConverge = easeInOutCubic(convergeProgress);

  mat.uniforms.uProgress.value = easedConverge;

  const positions = particleSystem.geometry.attributes.position.array;
  const pCount = positions.length / 3;

  if (easedConverge > 0) {
    for (let i = 0; i < pCount; i++) {
      const ix = i * 3;
      const iy = ix + 1;
      const iz = ix + 2;

      positions[ix] = lerp(positions[ix], particleTargets[ix], easedConverge * 0.08);
      positions[iy] = lerp(positions[iy], particleTargets[iy], easedConverge * 0.08);
      positions[iz] = lerp(positions[iz], particleTargets[iz], easedConverge * 0.08);
    }
    particleSystem.geometry.attributes.position.needsUpdate = true;
  }

  const fadeOutStart = PHASE.FLOWER_BLOOM_START - 0.5;
  const fadeOutEnd = PHASE.FLOWER_BLOOM_START + 2.5;
  const particleOpacity = 1 - smoothstep(fadeOutStart, fadeOutEnd, t);
  mat.uniforms.uOpacity.value = particleOpacity;

  if (t > PHASE.FLOWER_BLOOM_END) {
    particleSystem.visible = false;
  }
}

/* ============================================================
   UPDATE BOUQUET
   ============================================================ */

function updateBouquet(t) {
  if (!bouquetGroup || !bouquetGroup.visible) return;

  const wrapperStart = PHASE.FLOWER_BLOOM_START + 1.2;
  const wrapperEnd = PHASE.FLOWER_BLOOM_END - 0.6;

  const wrapperProgress = smoothstep(
    wrapperStart,
    wrapperEnd,
    t
  );

  if (wrapperGroup) {
    wrapperGroup.visible = wrapperProgress > 0;

    const wrapperScale = 0.001 +
      easeOutCubic(wrapperProgress) * 0.999;

    wrapperGroup.scale.set(
      wrapperScale,
      wrapperScale,
      wrapperScale
    );
  }

  const ribbonStart = PHASE.FLOWER_BLOOM_END - 1.5;

  const ribbonProgress = smoothstep(
    ribbonStart,
    PHASE.FLOWER_BLOOM_END,
    t
  );

  if (ribbonGroup) {
    ribbonGroup.visible = ribbonProgress > 0;

    const ribbonScale = 0.001 +
      easeOutBack(ribbonProgress) * 0.999;

    ribbonGroup.scale.setScalar(
      Math.max(0.001, ribbonScale)
    );
  }

  if (flowerGroup && flowerGroup.userData.flowers) {
    flowerGroup.userData.flowers.forEach((flower, index) => {
      const start =
        PHASE.FLOWER_BLOOM_START +
        flower.userData.delay;

      const duration = 1.9;

      const progress = clamp(
        (t - start) / duration,
        0,
        1
      );

      if (progress <= 0) {
        flower.visible = false;
        return;
      }

      flower.visible = true;

      const bloom = easeOutBack(progress);

      const scale = Math.max(0.001, bloom);
      flower.scale.setScalar(scale);

      const sway = Math.sin(t * 0.75 + index * 0.8);

      flower.rotation.z = sway * 0.018;
      flower.rotation.y = Math.sin(
        t * 0.45 + index
      ) * 0.025;
    });
  }

  if (sparkleSystem) {
    const sparkleStart =
      PHASE.FLOWER_BLOOM_START + 2.0;

    const sparkleProgress = smoothstep(
      sparkleStart,
      sparkleStart + 2.5,
      t
    );

    sparkleSystem.material.uniforms.uOpacity.value =
      sparkleProgress * 0.8;

    sparkleSystem.material.uniforms.uTime.value = t;
  }

  const settle = smoothstep(
    PHASE.FLOWER_BLOOM_END - 1.0,
    PHASE.FLOWER_BLOOM_END + 1.5,
    t
  );

  const breathing = Math.sin(t * 0.8) * 0.045;
  const floating = Math.sin(t * 0.55) * 0.07;

  bouquetGroup.position.y =
    0.2 + floating * settle;

  bouquetGroup.rotation.y =
    Math.sin(t * 0.22) * 0.055 * settle;

  bouquetGroup.rotation.z =
    breathing * settle;

  bouquetGroup.rotation.x =
    Math.sin(t * 0.3) * 0.018 * settle;
}

/* ============================================================
   CAMERA
   ============================================================ */

function updateCamera(t) {
  if (!camera) return;

  const zoomInStart = PHASE.FLOWER_BLOOM_END - 1.5;
  const zoomInEnd = PHASE.MESSAGE_START - 0.5;
  const zoomInProgress = clamp((t - zoomInStart) / (zoomInEnd - zoomInStart), 0, 1);

  const zoomOutStart = PHASE.MESSAGE_START - 0.5;
  const zoomOutEnd = PHASE.MESSAGE_START + 2.0;
  const zoomOutProgress = clamp((t - zoomOutStart) / (zoomOutEnd - zoomOutStart), 0, 1);

  let targetZ = 11.5;
  if (zoomInProgress > 0) {
    targetZ = lerp(11.5, 9.2, easeInOutCubic(zoomInProgress));
  }
  if (zoomOutProgress > 0) {
    targetZ = lerp(9.2, 10.8, easeInOutCubic(zoomOutProgress));
  }

  camera.position.z = lerp(camera.position.z, targetZ, 0.025);

  camera.position.x = lerp(camera.position.x, pointer.x * 0.35, 0.04);
  camera.position.y = lerp(camera.position.y, 0.6 + pointer.y * 0.25, 0.04);

  camera.lookAt(0, 0.2, 0);
}

/* ============================================================
   MESSAGE REVEAL
   ============================================================ */

function prepareMessage() {
  if (!mainTitleEl) return;

  const text = CONFIG.recipient;
  mainTitleEl.innerHTML = '';
  mainTitleEl.style.fontFamily = `${CONFIG.fontFamily}, 'Cormorant Garamond', serif`;
  mainTitleEl.style.color = CONFIG.textColor;

  for (let i = 0; i < text.length; i++) {
    const span = document.createElement('span');
    span.className = 'letter';
    span.textContent = text[i] === ' ' ? '\u00A0' : text[i];
    span.style.transitionDelay = `${i * 0.06}s`;
    mainTitleEl.appendChild(span);
  }

  if (subtitleEl) {
    subtitleEl.textContent = CONFIG.subtitle;
    subtitleEl.style.color = CONFIG.primaryColor;
  }

  if (senderEl) {
    senderEl.textContent = CONFIG.sender;
    senderEl.style.color = CONFIG.primaryColor;
  }
}

function revealMessage() {
  if (messageRevealed) return;
  messageRevealed = true;

  console.log('[revealMessage] Revealing...');

  if (messageScreen) messageScreen.classList.add('active');

  const letters = mainTitleEl ? mainTitleEl.querySelectorAll('.letter') : [];
  letters.forEach((letter, i) => {
    setTimeout(() => letter.classList.add('show'), i * 60 + 100);
  });

  setTimeout(() => {
    if (subtitleEl) subtitleEl.classList.add('show');
  }, letters.length * 60 + 400);

  setTimeout(() => {
    if (senderWrap) senderWrap.classList.add('show');
  }, letters.length * 60 + 1200);

  setTimeout(() => {
    if (controls) {
      controls.classList.remove('hidden');
      controls.classList.add('visible');
    }
  }, letters.length * 60 + 1800);
}

/* ============================================================
   MAIN LOOP
   ============================================================ */

function animate() {
  requestAnimationFrame(animate);

  if (!renderer || !scene || !camera) {
    return;
  }

  const now = performance.now();
  const timeNow = now / 1000;

  if (starField && starField.material) {
    starField.material.uniforms.uTime.value = timeNow;
    starField.rotation.y = timeNow * 0.006;
  }
  if (ambientParticles && ambientParticles.material) {
    ambientParticles.material.uniforms.uTime.value = timeNow;
    const targetOpacity = isExperienceActive ? 0.65 : 0.2;
    ambientParticles.material.uniforms.uOpacity.value = lerp(
      ambientParticles.material.uniforms.uOpacity.value,
      targetOpacity,
      0.02
    );
  }

  if (isExperienceActive) {
    const t = getTimelineTime();

    if (t < PHASE.FLOWER_BLOOM_END + 1) {
      updateParticles(t);
    }

    if (t > PHASE.FLOWER_BLOOM_START - 0.5) {
      updateBouquet(t);
    }

    if (t >= PHASE.ENVELOPE_START) {
      updateEnvelope(t);
    }

    if (t > PHASE.BUTTERFLY_START) {
      updateButterflies(t);
    }

    if (t > PHASE.MESSAGE_START && !messageRevealed) {
      revealMessage();
    }

    updateCamera(t);

  } else {
    camera.position.x = lerp(camera.position.x, pointer.x * 0.5, 0.03);
    camera.position.y = lerp(camera.position.y, 0.6 + pointer.y * 0.3, 0.03);
    camera.lookAt(0, 0.2, 0);
  }

  renderer.render(scene, camera);
}

/* ============================================================
   PLAY AGAIN
   ============================================================ */

function playAgain() {
  console.log('[playAgain] Resetting...');

  isExperienceActive = false;
  messageRevealed = false;

  if (messageScreen) messageScreen.classList.remove('active');
  if (mainTitleEl) mainTitleEl.innerHTML = '';
  if (subtitleEl) subtitleEl.classList.remove('show');
  if (senderWrap) senderWrap.classList.remove('show');
  if (controls) {
    controls.classList.remove('visible');
    controls.classList.add('hidden');
  }

  if (particleSystem) {
    particleSystem.visible = true;
    particleSystem.material.uniforms.uProgress.value = 0;
    particleSystem.material.uniforms.uOpacity.value = 1;
    particleSystem.material.uniforms.uTime.value = 0;

    const positions = particleSystem.geometry.attributes.position.array;
    const count = positions.length / 3;
    for (let i = 0; i < count; i++) {
      const r = rand(3.5, 9.5);
      const theta = rand(0, Math.PI * 2);
      const phi = Math.acos(rand(-1, 1));
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.75;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    particleSystem.geometry.attributes.position.needsUpdate = true;
  }

  if (bouquetGroup) bouquetGroup.visible = false;

  if (flowerGroup && flowerGroup.userData.flowers) {
    flowerGroup.userData.flowers.forEach(f => {
      f.visible = false;
      f.scale.setScalar(0.001);
    });
  }

  if (wrapperGroup) {
    wrapperGroup.visible = false;
    wrapperGroup.scale.setScalar(0.001);
  }
  if (ribbonGroup) {
    ribbonGroup.visible = false;
    ribbonGroup.scale.setScalar(0.001);
  }

  if (sparkleSystem) {
    sparkleSystem.material.uniforms.uOpacity.value = 0;
  }

  butterflies.forEach(b => {
    if (bouquetGroup) bouquetGroup.remove(b);
  });
  butterflies = [];

  envelopeRevealed = false;

  if (envelopeGroup) {
    envelopeGroup.visible = false;
    envelopeGroup.position.set(0, -0.85, 0.55);
    envelopeGroup.rotation.set(0, 0, 0);
    envelopeGroup.scale.setScalar(0.001);
  }

  if (envelopeFlap) {
    envelopeFlap.rotation.set(0, 0, 0);
  }

  if (envelopeSeal) {
    envelopeSeal.visible = true;
    envelopeSeal.scale.setScalar(1);
    envelopeSeal.rotation.set(0, 0, 0);
  }

  if (envelopePhoto) {
    envelopePhoto.scale.setScalar(0.001);
    envelopePhoto.position.set(0, -0.20, 0.13);
    envelopePhoto.rotation.set(0, 0, 0);
  }

  if (envelopePhotoFrame) {
    envelopePhotoFrame.scale.setScalar(0.001);
    envelopePhotoFrame.position.set(0, -0.20, 0.12);
    envelopePhotoFrame.rotation.set(0, 0, 0);
  }

  if (camera) camera.position.set(0, 0.6, 11.5);

  if (introScreen) introScreen.classList.add('active');

  if (!muted && audioElement) {
    audioElement.currentTime = 0;
    playMusic();
  }
}

/* ============================================================
   EVENTS
   ============================================================ */

if (openBtn) {
  openBtn.addEventListener('click', startExperience);
}

if (playAgainBtn) {
  playAgainBtn.addEventListener('click', playAgain);
}

if (muteBtn) {
  muteBtn.addEventListener('click', toggleMute);
}

/* ============================================================
   BOOT
   ============================================================ */

function showError(msg) {
  if (!loadingScreen) return;
  loadingScreen.innerHTML = `
    <div style="text-align:center;padding:24px;max-width:420px;">
      <p style="color:#ffb6d9;font-family:Georgia,serif;font-size:16px;margin-bottom:12px;">
        Terjadi kesalahan saat memuat pengalaman 3D.
      </p>
      <p style="color:rgba(255,214,236,0.6);font-family:monospace;font-size:11px;line-height:1.6;word-break:break-word;">
        ${msg}
      </p>
      <p style="color:rgba(255,214,236,0.5);font-family:Georgia,serif;font-size:12px;margin-top:16px;">
        Coba refresh halaman atau gunakan browser modern (Chrome/Safari/Edge).
      </p>
    </div>
  `;
}

function boot() {
  console.log('[Boot] Starting...');

  if (typeof THREE === 'undefined') {
    showError('Three.js gagal dimuat dari CDN. Periksa koneksi internet Anda.');
    return;
  }

  console.log('[Boot] THREE version:', THREE.REVISION);

  try {
    initThree();
    prepareMessage();
    setupAudio();

    setTimeout(() => {
      if (loadingScreen) loadingScreen.classList.add('hidden');
    }, 400);

    // ==========================================================
    // AUTO-PLAY: langsung jalankan experience tanpa perlu klik
    // ==========================================================
    if (CONFIG.autoPlay) {
      // Sembunyikan intro, langsung mulai
      if (introScreen) introScreen.classList.remove('active');

      // Beri jeda singkat agar loading screen selesai fade
      setTimeout(() => {
        startExperience();

        // Browser blokir audio autoplay tanpa gesture.
        // Pasang listener sekali-jalan: begitu user sentuh/klik layar,
        // musik langsung diputar.
        const unlockAudio = () => {
          if (CONFIG.musicEnabled && audioElement && !muted) {
            audioElement.play().catch(() => {});
          }
          window.removeEventListener('pointerdown', unlockAudio);
          window.removeEventListener('touchstart', unlockAudio);
          window.removeEventListener('keydown', unlockAudio);
        };
        window.addEventListener('pointerdown', unlockAudio, { once: true });
        window.addEventListener('touchstart', unlockAudio, { once: true });
        window.addEventListener('keydown', unlockAudio, { once: true });
      }, 700);
    } else {
      if (introScreen) introScreen.classList.add('active');
    }

    animate();
    console.log('[Boot] OK');

  } catch (error) {
    console.error('[Boot] FATAL:', error);
    showError(error && error.message ? error.message : String(error));
  }
}

window.addEventListener('error', (e) => {
  console.error('[Global Error]', e.error || e.message);
});

window.addEventListener('unhandledrejection', (e) => {
  console.error('[Unhandled Promise]', e.reason);
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

window.addEventListener('beforeunload', () => {
  if (renderer) renderer.dispose();
  if (audioElement) {
    audioElement.pause();
    audioElement.src = '';
  }
});