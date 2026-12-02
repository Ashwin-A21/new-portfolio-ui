// The coast around the page: Mangalore at the end of the afternoon.
// Laterite earth and tiled houses on one side, sand and the Arabian Sea on the other.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const BACKDROP = '#103f48'; // the colour behind the flat page
const HORIZON = '#efb98c';

const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;

// deterministic scatter, so the coast looks the same on every visit
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A geometry in one flat colour, ready to be merged with others.
function part(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)));
  g.translate(x, y, z);
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

function palmGeometry() {
  const parts = [];
  let x = 0;
  for (let i = 0; i < 9; i++) {
    const r = 0.34 - i * 0.017;
    parts.push(part(new THREE.CylinderGeometry(r - 0.03, r + 0.02, 0.86, 7), i % 2 ? '#8a6a48' : '#7a5b3d', x, 0.4 + i * 0.8, 0, 0, 0, -i * 0.025));
    x += i * 0.024;
  }
  const top = 7.35;
  for (let f = 0; f < 9; f++) {
    const leaf = new THREE.PlaneGeometry(1.15, 4.2, 2, 8);
    const p = leaf.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = (p.getY(i) + 2.1) / 4.2; // 0 at the stem, 1 at the tip
      const w = p.getX(i) * Math.sin(Math.PI * (0.08 + t * 0.9));
      p.setXYZ(i, w, 1.5 * Math.sin(t * 2.2) - 1.9 * t * t - Math.abs(w) * 0.45, -t * 4);
    }
    leaf.computeVertexNormals();
    parts.push(part(leaf, f % 2 ? '#2f6b3c' : '#4a8a3f', x, top - (f % 3) * 0.14, 0, 0, (f / 9) * Math.PI * 2 + (f % 2) * 0.2));
  }
  for (let i = 0; i < 4; i++) parts.push(part(new THREE.IcosahedronGeometry(0.27, 1), '#7a4a22', x + Math.cos(i * 1.7) * 0.34, top - 0.34, Math.sin(i * 1.7) * 0.34));
  return mergeGeometries(parts);
}

function houseGeometry(wall) {
  const roof = new THREE.Shape();
  roof.moveTo(-3, 0); roof.lineTo(0, 1.9); roof.lineTo(3, 0); roof.closePath();
  const prism = new THREE.ExtrudeGeometry(roof, { depth: 4.4, bevelEnabled: false });
  prism.translate(0, 0, -2.2);
  const parts = [
    part(new THREE.BoxGeometry(4.9, 2.5, 3.7), wall, 0, 1.25, 0),
    part(new THREE.BoxGeometry(5, 0.35, 3.8), '#8b4a36', 0, 0.17, 0),
    part(prism, '#b6492f', 0, 2.45, 0),
    part(new THREE.BoxGeometry(0.2, 0.18, 4.6), '#7e2f20', 0, 4.36, 0),
    part(new THREE.BoxGeometry(0.95, 1.65, 0.1), '#355c55', -0.9, 0.82, 1.9),
    part(new THREE.BoxGeometry(0.95, 0.85, 0.1), '#2c4650', 1.15, 1.45, 1.9),
    part(new THREE.BoxGeometry(1.15, 0.1, 0.22), '#fbefd2', 1.15, 0.98, 1.92),
  ];
  for (let k = 0; k < 6; k++) {
    const t = (k + 0.5) / 6;
    for (const s of [-1, 1]) parts.push(part(new THREE.BoxGeometry(0.09, 0.09, 4.46), '#cb6140', s * 3 * (1 - t), 2.49 + 1.9 * t, 0));
  }
  return mergeGeometries(parts);
}

function bushGeometry() {
  return mergeGeometries([
    part(new THREE.IcosahedronGeometry(0.8, 0), '#4f7d38', 0, 0.45, 0),
    part(new THREE.IcosahedronGeometry(0.55, 0), '#6b9440', 0.65, 0.3, 0.2),
    part(new THREE.IcosahedronGeometry(0.45, 0), '#3f6a33', -0.6, 0.25, -0.2),
  ]);
}

function rockGeometry() {
  const g = new THREE.DodecahedronGeometry(0.8, 0);
  g.scale(1.2, 0.65, 1);
  return mergeGeometries([part(g, '#7d5646', 0, 0.3, 0)]);
}

function boatGeometry() {
  const hull = new THREE.Shape();
  hull.moveTo(-2.6, 0.75); hull.lineTo(-1.8, 0); hull.lineTo(1.8, 0); hull.lineTo(2.9, 0.95); hull.closePath();
  const h = new THREE.ExtrudeGeometry(hull, { depth: 1.2, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.2, bevelSegments: 1 });
  h.translate(0, 0, -0.6);
  const sail = new THREE.Shape();
  sail.moveTo(0, 0); sail.lineTo(2, 0.2); sail.lineTo(0, 3); sail.closePath();
  return mergeGeometries([
    part(h, '#1d5a74'),
    part(new THREE.BoxGeometry(4.9, 0.16, 1.5), '#f2ac3c', 0.1, 0.8, 0),
    part(new THREE.CylinderGeometry(0.07, 0.07, 3.6, 6), '#5a4030', -0.2, 2.4, 0),
    part(new THREE.ShapeGeometry(sail), '#fbefd2', -0.12, 1.2, 0),
  ]);
}

// Mangalore autorickshaw: black body, yellow hood.
function autoGeometry() {
  const wheel = (x, z) => part(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 14), '#141416', x, 0.42, z, 0, 0, Math.PI / 2);
  return mergeGeometries([
    part(new THREE.BoxGeometry(1.7, 0.75, 2.5), '#1c1d20', 0, 0.85, 0.2),
    part(new THREE.BoxGeometry(1.74, 0.14, 2.52), '#f2b92f', 0, 1.18, 0.2),
    part(new THREE.BoxGeometry(0.9, 0.8, 0.7), '#1c1d20', 0, 0.9, -1.3),
    part(new THREE.CylinderGeometry(0.92, 0.92, 1.76, 14, 1, false, 0, Math.PI), '#f2b92f', 0, 2.05, 0.35, 0, 0, Math.PI / 2),
    part(new THREE.BoxGeometry(1.76, 0.12, 2.2), '#f2b92f', 0, 2.08, 0.1),
    part(new THREE.BoxGeometry(1.7, 0.9, 0.12), '#1c1d20', 0, 1.6, 1.4),
    part(new THREE.BoxGeometry(0.08, 0.95, 0.08), '#1c1d20', -0.8, 1.6, -0.9),
    part(new THREE.BoxGeometry(0.08, 0.95, 0.08), '#1c1d20', 0.8, 1.6, -0.9),
    part(new THREE.BoxGeometry(1.5, 0.62, 0.05), '#6fa7ae', 0, 1.66, -0.96, -0.12),
    part(new THREE.SphereGeometry(0.17, 10, 8), '#fff0b8', 0, 1.08, -1.68),
    wheel(-0.84, 0.95), wheel(0.84, 0.95), wheel(0, -1.4),
  ]);
}

function cloudGeometry() {
  return mergeGeometries([
    part(new THREE.IcosahedronGeometry(5, 1), '#fff1dc', 0, 0, 0),
    part(new THREE.IcosahedronGeometry(3.6, 1), '#ffe9cf', 5.2, -0.8, 0.4),
    part(new THREE.IcosahedronGeometry(3.2, 1), '#ffe9cf', -5, -1.1, -0.3),
    part(new THREE.IcosahedronGeometry(2.2, 1), '#fff6e8', 1.8, 2.8, 0.5),
  ]);
}

function lighthouse() {
  const parts = [part(new THREE.DodecahedronGeometry(5.5, 0), '#6f4c40', 0, -1.2, 0)];
  for (let i = 0; i < 6; i++) {
    const r = 2 - i * 0.17;
    parts.push(part(new THREE.CylinderGeometry(r - 0.17, r, 2.3, 16), i % 2 ? '#df4a2b' : '#fbefd2', 0, 3.8 + i * 2.3, 0));
  }
  parts.push(part(new THREE.CylinderGeometry(1.6, 1.6, 0.35, 16), '#17222e', 0, 16.6, 0));
  parts.push(part(new THREE.CylinderGeometry(0.8, 0.8, 1.4, 12), '#ffdf8a', 0, 17.4, 0));
  parts.push(part(new THREE.ConeGeometry(1.25, 1.2, 12), '#df4a2b', 0, 18.7, 0));
  return mergeGeometries(parts);
}

function speckle(base, dots, repeatX, repeatY, seed) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = dots[i % dots.length];
    const s = 1 + r() * r() * 5;
    g.fillRect(r() * 256, r() * 256, s, s * 0.7);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = 4;
  return t;
}

// Indian highway milestone: white stone, yellow cap, the section name painted on.
function milestone(label) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 320;
  const g = c.getContext('2d');
  g.fillStyle = '#fbf3de'; g.fillRect(0, 0, 256, 320);
  g.fillStyle = '#f2b92f'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#17222e'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const words = label.toUpperCase().split(' ');
  words.forEach((w, i) => {
    let size = 52;
    do { g.font = `400 ${size}px "Archivo Black", sans-serif`; size -= 2; } while (g.measureText(w).width > 224 && size > 16);
    g.fillText(w, 128, 200 + (i - (words.length - 1) / 2) * 52);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const shape = new THREE.Shape();
  shape.moveTo(-0.8, 0); shape.lineTo(0.8, 0); shape.lineTo(0.8, 1.25); shape.absarc(0, 1.25, 0.8, 0, Math.PI, false); shape.closePath();
  const body = new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false });
  body.translate(0, 0, -0.3);
  const face = new THREE.ShapeGeometry(shape);
  const p = face.attributes.position, uv = face.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 0.8) / 1.6, p.getY(i) / 2.05);
  const group = new THREE.Group();
  const stone = new THREE.Mesh(body, new THREE.MeshStandardMaterial({ color: '#d9cfb8', roughness: 0.9 }));
  const front = new THREE.Mesh(face, new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }));
  front.position.z = 0.31;
  stone.castShadow = true;
  group.add(stone, front);
  return group;
}

const skyShader = {
  vertexShader: `varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform float uReveal; uniform vec3 uBack, uHorizon, uMid, uTop, uSun;
    varying vec3 vDir;
    void main() {
      vec3 d = normalize(vDir);
      float h = max(d.y, 0.0);
      vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.1, h));
      col = mix(col, uTop, smoothstep(0.08, 0.42, h));
      float s = distance(d, normalize(uSun));
      col = mix(col, vec3(1.0, 0.78, 0.45), smoothstep(0.3, 0.0, s) * 0.55);
      col = mix(col, vec3(1.0, 0.93, 0.72), smoothstep(0.052, 0.048, s));
      gl_FragColor = vec4(mix(uBack, col, uReveal), 1.0);
      #include <colorspace_fragment>
    }`,
};

const seaShader = {
  vertexShader: `
    uniform float uTime; varying vec3 vWorld;
    #include <fog_pars_vertex>
    void main() {
      vec4 w = modelMatrix * vec4(position, 1.0);
      w.y += sin(w.x * 0.45 + uTime * 1.3) * 0.09 + sin(w.z * 0.3 + uTime) * 0.08;
      vWorld = w.xyz;
      vec4 mvPosition = viewMatrix * w;
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: `
    uniform float uTime, uShore; uniform vec3 uDeep, uShallow, uFoam, uGlint;
    varying vec3 vWorld;
    #include <fog_pars_fragment>
    void main() {
      float out_ = uShore - vWorld.x; // metres out from the beach
      vec3 col = mix(uShallow, uDeep, smoothstep(1.0, 34.0, out_));
      float wob = sin(vWorld.z * 0.55 + uTime * 0.7) * 0.7 + sin(vWorld.z * 1.7 - uTime) * 0.25;
      float surf = smoothstep(0.55, 0.0, abs(out_ - 1.0 - wob));
      float roll = fract(out_ * 0.16 + uTime * 0.17 + wob * 0.05);
      surf += smoothstep(0.1, 0.0, abs(roll - 0.5)) * smoothstep(15.0, 3.0, out_) * 0.5;
      col = mix(col, uFoam, clamp(surf, 0.0, 1.0));
      float g = sin(vWorld.z * 2.3 + sin(vWorld.x * 0.7) * 2.0 + uTime * 1.6) * sin(vWorld.x * 0.9 - uTime);
      col = mix(col, uGlint, smoothstep(0.82, 1.0, g) * smoothstep(8.0, 40.0, out_) * 0.7);
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
};

export function makeWorld(scene, roadW, roadL, sections, sectionStartZ) {
  const group = new THREE.Group();
  scene.add(group);
  const edge = roadW / 2;
  const shore = -(edge + 17);
  const solids = [];
  const r = rng(21);
  const long = roadL + 700, midZ = -roadL / 2;

  scene.fog = new THREE.Fog(BACKDROP, 5, 70);
  const backdrop = new THREE.Color(BACKDROP), horizon = new THREE.Color(HORIZON);

  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), new THREE.ShaderMaterial({
    ...skyShader, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uReveal: { value: 0 }, uBack: { value: backdrop }, uHorizon: { value: horizon },
      uMid: { value: new THREE.Color('#f3d9ae') }, uTop: { value: new THREE.Color('#3d8497') },
      uSun: { value: new THREE.Vector3(-0.42, 0.075, -0.9) },
    },
  }));
  sky.renderOrder = -10; sky.frustumCulled = false;
  group.add(sky);

  const plane = (x0, x1, y, material) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, long), material);
    m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, midZ); m.receiveShadow = true;
    group.add(m);
    return m;
  };
  const earthW = 420 + edge + 6;
  plane(-(edge + 7), 420, 0, new THREE.MeshStandardMaterial({ map: speckle('#6f8a46', ['#5f7a3b', '#82994f', '#516d36', '#95a458'], earthW / 11, long / 11, 4), roughness: 1 }));
  // bare red laterite along both shoulders of the road
  const laterite = new THREE.MeshStandardMaterial({ map: speckle('#b8694a', ['#a75b40', '#c77a56', '#945038', '#d28f66'], 0.8, long / 9, 14), roughness: 1 });
  plane(-(edge + 4.5), edge + 4.2, 0.006, laterite);
  plane(shore - 1, -(edge + 7), -0.004, new THREE.MeshStandardMaterial({ map: speckle('#e8c994', ['#dcba83', '#f2d8a8', '#cfa873'], 1.2, long / 9, 9), roughness: 1 }));
  const seaMat = new THREE.ShaderMaterial({
    ...seaShader, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uTime: { value: 0 }, uShore: { value: shore },
      uDeep: { value: new THREE.Color('#0f5266') }, uShallow: { value: new THREE.Color('#3fa39a') },
      uFoam: { value: new THREE.Color('#fdf3da') }, uGlint: { value: new THREE.Color('#ffd79a') },
    }]),
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, long, 90, 220), seaMat);
  sea.rotation.x = -Math.PI / 2; sea.position.set(shore - 200, 0.1, midZ);
  group.add(sea);

  // ---------- things that spring up once the page has landed ----------
  const grown = []; // {delay, apply(k)}
  const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, flatShading: true });
  const dummy = new THREE.Object3D();
  const delayFor = (x, z) => clamp(Math.hypot(x * 0.6, z + 8) / 90, 0, 1) * 0.55 + r() * 0.08;

  function scatter(geo, spots, shadow = true) {
    const mesh = new THREE.InstancedMesh(geo, matte, spots.length);
    mesh.castShadow = shadow; mesh.receiveShadow = false; mesh.frustumCulled = false;
    group.add(mesh);
    spots.forEach((s, i) => grown.push({
      delay: delayFor(s.x, s.z),
      apply(k) {
        dummy.position.set(s.x, s.y || 0, s.z);
        dummy.rotation.set(0, s.ry || 0, 0);
        dummy.scale.setScalar(Math.max(0.0001, k * (s.s || 1)));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.instanceMatrix.needsUpdate = true;
      },
    }));
    return mesh;
  }

  const palms = [], bushes = [], rocks = [], tufts = [];
  for (let z = 6; z > -roadL - 90; z -= 5.4) {
    // one near the road on each side, thicker further back
    const rx = edge + 4.6 + r() * 3, rz = z + r() * 3;
    if (r() < 0.55) { palms.push({ x: rx, z: rz, ry: r() * 6.28, s: 0.62 + r() * 0.22 }); solids.push({ x: rx, z: rz, r: 0.45 }); }
    if (r() < 0.75) palms.push({ x: edge + 19 + r() * 30, z: z + r() * 5, ry: r() * 6.28, s: 0.75 + r() * 0.5 });
    const lx = -(edge + 9 + r() * 5), lz = z + r() * 4;
    if (r() < 0.45) { palms.push({ x: lx, z: lz, ry: Math.PI / 2 + r() - 0.5, s: 0.7 + r() * 0.35 }); solids.push({ x: lx, z: lz, r: 0.45 }); }
    bushes.push({ x: edge + 2.6 + r() * 14, z: z + r() * 5, ry: r() * 6, s: 0.35 + r() * 0.75 });
    bushes.push({ x: edge + 16 + r() * 50, z: z + r() * 5, ry: r() * 6, s: 0.8 + r() * 1.3 });
    if (r() < 0.6) tufts.push({ x: -(edge + 1.8 + r() * 4), z: z + r() * 5, ry: r() * 6, s: 0.22 + r() * 0.3 });
    if (r() < 0.4) rocks.push({ x: shore + (r() - 0.35) * 2.5, z: z + r() * 5, ry: r() * 6, s: 0.4 + r() * 1.1 });
  }
  scatter(palmGeometry(), palms);
  scatter(bushGeometry(), [...bushes, ...tufts]);
  scatter(rockGeometry(), rocks);

  const walls = ['#f7e7c2', '#7fb4a8', '#f0b258'];
  const houses = walls.map(() => []);
  let n = 0;
  for (let z = -4; z > -roadL - 60; z -= 17 + r() * 8, n++) {
    const x = edge + 11.5 + r() * 4;
    houses[n % 3].push({ x, z, ry: -0.75 - r() * 0.35, s: 0.92 });
    for (const d of [-1.3, 1.3]) solids.push({ x: x + d * 0.7, z: z + d * 0.9, r: 2 });
    if (r() < 0.7) houses[(n + 1) % 3].push({ x: x + 15 + r() * 12, z: z - 6, ry: -0.5 - r(), s: 0.9 });
  }
  walls.forEach((w, i) => scatter(houseGeometry(w), houses[i]));

  // black and yellow kerb stones frame the page like a real road
  const kerbs = [];
  for (let z = -0.8; z > -roadL; z -= 1.6) for (const side of [-1, 1]) kerbs.push({ x: side * (edge + 0.42), z, k: Math.round(-z / 1.6) % 2 });
  const kerbGeo = new THREE.BoxGeometry(0.55, 0.24, 1.55);
  for (const [which, color] of [[0, '#17222e'], [1, '#f2b92f']]) {
    const list = kerbs.filter((k) => k.k === which);
    const mesh = new THREE.InstancedMesh(kerbGeo, new THREE.MeshStandardMaterial({ color, roughness: 0.7 }), list.length);
    mesh.receiveShadow = true; mesh.frustumCulled = false;
    group.add(mesh);
    list.forEach((s, i) => grown.push({
      delay: clamp(-s.z / roadL, 0, 1) * 0.5,
      apply(k) {
        dummy.position.set(s.x, 0.12 - (1 - Math.min(k, 1)) * 0.4, s.z);
        dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(Math.max(0.0001, Math.min(k, 1)));
        dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); mesh.instanceMatrix.needsUpdate = true;
      },
    }));
  }

  const single = (obj, x, y, z, ry = 0, delay = delayFor(x, z)) => {
    obj.position.set(x, y, z); obj.rotation.y = ry; group.add(obj);
    grown.push({ delay, apply: (k) => obj.scale.setScalar(Math.max(0.0001, k)) });
    return obj;
  };
  sections.forEach((s, i) => {
    const z = sectionStartZ(i) - (i ? 1.2 : 5.5);
    const x = edge + 2;
    single(milestone(s.name), x, 0, z, -0.22);
    solids.push({ x, z, r: 0.85 });
  });

  const autoGeo = autoGeometry();
  for (let z = -22, i = 0; z > -roadL - 6; z -= 41, i++) {
    const x = edge + 6.6;
    const a = new THREE.Mesh(autoGeo, matte);
    a.castShadow = true;
    single(a, x, 0, z, i % 2 ? 0.5 : -0.35);
    solids.push({ x, z, r: 1.35 });
  }

  const cloudGeo = cloudGeometry();
  const cloudMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, fog: false, depthWrite: false });
  const clouds = Array.from({ length: 14 }, (_, i) => {
    const m = new THREE.Mesh(cloudGeo, cloudMat);
    m.position.set(-190 + r() * 380, 26 + r() * 26, -roadL - 120 - r() * 140);
    m.scale.set(1 + r(), 0.42 + r() * 0.2, 0.7);
    group.add(m);
    return { m, x: m.position.x, speed: 0.4 + r() * 0.8 };
  });

  const tower = new THREE.Mesh(lighthouse(), matte);
  single(tower, shore - 19, 0, -roadL * 0.32, 0, 0.3);
  const tower2 = new THREE.Mesh(tower.geometry, matte);
  single(tower2, shore - 12, 0, -roadL - 38, 0, 0.5);

  const boatGeo = boatGeometry();
  const boats = Array.from({ length: 9 }, (_, i) => {
    const b = new THREE.Mesh(boatGeo, matte);
    single(b, shore - 9 - r() * 34, 0, 4 - i * (roadL + 40) / 9 - r() * 8, r() * 6.28);
    return b;
  });

  // Western Ghats, far inland and beyond the end of the road
  const hillMat = new THREE.MeshStandardMaterial({ color: '#4d6b52', roughness: 1, flatShading: true });
  const hillGeo = new THREE.ConeGeometry(1, 1, 7);
  for (let i = 0; i < 46; i++) {
    const far = i < 32;
    const h = new THREE.Mesh(hillGeo, hillMat);
    const x = far ? 95 + r() * 90 : -18 + r() * 170;
    const z = far ? 60 - r() * (roadL + 280) : -roadL - 110 - r() * 90;
    const w = 24 + r() * 34, hh = 9 + r() * 22;
    h.scale.set(w, hh, w);
    h.position.set(x, hh / 2 - 1.5, z); h.rotation.y = r() * 6;
    group.add(h);
    grown.push({ delay: 0.25 + r() * 0.4, apply: (k) => { h.scale.y = Math.max(0.001, hh * k); h.position.y = h.scale.y / 2 - 1.5; } });
  }

  // brahminy kites circling
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.25, 1.5, 0, 0.15, 0, 0, 0.35], 3));
  const birdMat = new THREE.MeshBasicMaterial({ color: '#4a2418', side: THREE.DoubleSide });
  const birds = Array.from({ length: 7 }, (_, i) => {
    const bird = new THREE.Group();
    const a = new THREE.Mesh(wing, birdMat), b = new THREE.Mesh(wing, birdMat);
    b.scale.x = -1; bird.add(a, b); group.add(bird);
    return { bird, a, b, rad: 6 + r() * 12, y: 8 + r() * 7, x: (i % 2 ? 1 : -1) * (14 + r() * 24), z: -20 - i * roadL / 8, p: r() * 6 };
  });

  const elastic = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2);
  let lastGrow = -1;
  return {
    group, solids,
    seaLimit: shore + 1.2,
    // k: 0 hides the coast behind the flat page, 1 is the open sky
    reveal(k) {
      sky.material.uniforms.uReveal.value = k;
      cloudMat.opacity = k * 0.9;
      scene.background.copy(backdrop);
      scene.fog.color.copy(backdrop).lerp(horizon, k);
      scene.fog.near = lerp(8, 55, k);
      scene.fog.far = lerp(80, 250, k);
    },
    // seconds since the first sheet hit the ground
    grow(time) {
      const t = clamp(time, 0, 1.4);
      if (t === lastGrow) return;
      lastGrow = t;
      for (const g of grown) g.apply(elastic(clamp((t - g.delay) / 0.65, 0, 1)));
    },
    update(time, camera) {
      sky.position.copy(camera.position);
      seaMat.uniforms.uTime.value = time;
      for (const k of clouds) k.m.position.x = ((k.x + time * k.speed + 200) % 400) - 200;
      boats.forEach((b, i) => { b.position.y = Math.sin(time * 1.2 + i) * 0.14; b.rotation.z = Math.sin(time * 0.9 + i * 2) * 0.05; });
      for (const k of birds) {
        const a = time * 0.28 + k.p;
        k.bird.position.set(k.x + Math.cos(a) * k.rad, k.y + Math.sin(time + k.p), k.z + Math.sin(a) * k.rad);
        k.bird.rotation.y = -a;
        const flap = Math.sin(time * 5 + k.p) * 0.35;
        k.a.rotation.z = flap; k.b.rotation.z = -flap;
      }
    },
  };
}
