// The little red hatchback with the cream roof.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const paintMat = (color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.34, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.18 });
const mat = (color, roughness = 0.5, metalness = 0.05) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

// A side view extruded across the width. In the shape, +x is the nose.
function side(shape, width, material, bevel = 0.1) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 20 });
  g.translate(0, 0, -(width - bevel * 2) / 2);
  g.rotateY(Math.PI / 2); // nose now points to -z
  const m = new THREE.Mesh(g, material);
  m.castShadow = true;
  return m;
}

function bodyShape() {
  const s = new THREE.Shape();
  s.moveTo(-1.8, 0.48);
  s.lineTo(-1.7, 0.4);
  s.absarc(-1.14, 0.43, 0.53, Math.PI, 0, true); // rear wheel arch
  s.lineTo(0.62, 0.4);
  s.absarc(1.16, 0.43, 0.53, Math.PI, 0, true); // front wheel arch
  s.lineTo(1.76, 0.44);
  s.quadraticCurveTo(1.92, 0.88, 1.6, 0.97);
  s.quadraticCurveTo(1.2, 1.09, 0.74, 1.11);
  s.lineTo(-1.52, 1.14);
  s.quadraticCurveTo(-1.83, 1.12, -1.84, 0.82);
  s.closePath();
  return s;
}

function cabinShape() {
  const s = new THREE.Shape();
  s.moveTo(-1.46, 1.1);
  s.lineTo(0.76, 1.08);
  s.quadraticCurveTo(0.5, 1.45, 0.24, 1.7);
  s.lineTo(-1.16, 1.73);
  s.quadraticCurveTo(-1.38, 1.5, -1.46, 1.1);
  return s;
}

function roofShape() {
  const s = new THREE.Shape();
  s.moveTo(-1.2, 1.68);
  s.lineTo(0.3, 1.66);
  s.quadraticCurveTo(0.22, 1.86, -0.1, 1.88);
  s.lineTo(-0.9, 1.89);
  s.quadraticCurveTo(-1.18, 1.88, -1.2, 1.68);
  return s;
}

function plate() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 72;
  const g = c.getContext('2d');
  g.fillStyle = '#f7f1e0'; g.fillRect(0, 0, 256, 72);
  g.strokeStyle = '#17191c'; g.lineWidth = 5; g.strokeRect(5, 5, 246, 62);
  g.fillStyle = '#17191c'; g.font = '400 34px "Archivo Black", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ASHWIN', 128, 39);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.2), new THREE.MeshBasicMaterial({ map: t }));
}

export function makeCar() {
  const root = new THREE.Group(); // position and heading
  const body = new THREE.Group(); // leans and bounces
  root.add(body);

  const red = paintMat('#e2481f');
  const cream = paintMat('#f4eedd');
  const glass = new THREE.MeshPhysicalMaterial({ color: '#16242b', roughness: 0.08, metalness: 0.35, clearcoat: 1 });
  const rubber = mat('#17171a', 0.9);
  const chrome = mat('#e4e1d8', 0.22, 0.75);
  const dark = mat('#241a18', 0.7);

  const add = (geo, material, x, y, z, parent = body) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z); m.castShadow = true; parent.add(m);
    return m;
  };
  const box = (w, h, d, material, x, y, z, r = 0.04) => add(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), material, x, y, z);

  body.add(side(bodyShape(), 1.7, red));
  body.add(side(cabinShape(), 1.46, glass, 0.05));
  body.add(side(roofShape(), 1.6, cream, 0.07));
  box(1.34, 0.28, 2.9, dark, 0, 0.42, 0, 0.05); // floor pan seen through the arches

  // window pillars
  for (const x of [-0.72, 0.72]) {
    box(0.09, 0.74, 0.09, red, x, 1.41, -0.5).rotation.x = 0.68;
    box(0.09, 0.64, 0.14, red, x, 1.4, 0.42);
    box(0.09, 0.66, 0.16, red, x, 1.41, 1.25).rotation.x = -0.34;
    box(0.035, 0.05, 2.2, chrome, x * 1.06, 1.15, 0.36, 0.015); // window sill
  }

  // flared arches, door seams, handles, side steps, mirrors
  const arch = new THREE.TorusGeometry(0.54, 0.075, 10, 28, Math.PI);
  arch.rotateY(Math.PI / 2);
  for (const x of [-0.85, 0.85]) {
    for (const z of [-1.16, 1.14]) add(arch, red, x, 0.43, z);
    for (const z of [-0.48, 0.5]) box(0.012, 0.54, 0.018, dark, x * 1.003, 0.82, z, 0.004);
    box(0.045, 0.045, 0.2, chrome, x * 1.02, 0.94, 0.3, 0.02);
    box(0.17, 0.09, 1.15, chrome, x * 0.98, 0.4, 0, 0.04);
    box(0.2, 0.05, 0.07, dark, x * 1.08, 1.14, -0.62, 0.02);
    box(0.14, 0.17, 0.24, red, x * 1.2, 1.2, -0.62, 0.07);
    box(0.11, 0.13, 0.02, chrome, x * 1.2, 1.2, -0.5, 0.01);
  }

  // twin cream stripes over bonnet, roof and boot
  for (const x of [-0.2, 0.2]) {
    const bonnet = box(0.17, 0.016, 0.9, cream, x, 1.205, -1.18, 0.007); bonnet.rotation.x = -0.1;
    box(0.17, 0.016, 0.24, cream, x, 1.243, 1.62, 0.007);
    box(0.17, 0.016, 0.74, red, x, 1.964, 0.5, 0.007);
  }

  // face
  box(0.78, 0.24, 0.08, dark, 0, 0.74, -1.89, 0.05);
  for (const y of [0.68, 0.74, 0.8]) box(0.7, 0.022, 0.03, chrome, 0, y, -1.94, 0.008);
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fff6d2', emissive: '#ffe9a0', emissiveIntensity: 0.8 });
  const tailMat = new THREE.MeshStandardMaterial({ color: '#7e0d05', emissive: '#ff2a10', emissiveIntensity: 0.15 });
  const amber = new THREE.MeshStandardMaterial({ color: '#ffa51e', emissive: '#ff8a00', emissiveIntensity: 0.35 });
  const ring = new THREE.TorusGeometry(0.19, 0.035, 10, 28);
  const lens = new THREE.SphereGeometry(0.18, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  lens.rotateX(-Math.PI / 2); lens.scale(1, 1, 0.55);
  for (const x of [-0.6, 0.6]) {
    add(ring, chrome, x, 0.78, -1.9);
    add(lens, lampMat, x, 0.78, -1.89);
    box(0.17, 0.07, 0.06, amber, x, 0.54, -1.9, 0.025);
    box(0.3, 0.2, 0.07, chrome, x, 0.86, 1.915, 0.05);
    box(0.25, 0.15, 0.05, tailMat, x, 0.86, 1.95, 0.04);
  }
  for (const z of [-1.93, 1.92]) {
    box(1.8, 0.19, 0.22, chrome, 0, 0.47, z, 0.09);
    for (const x of [-0.5, 0.5]) box(0.1, 0.27, 0.1, chrome, x, 0.5, z + Math.sign(z) * 0.09, 0.04);
  }
  const front = plate(); front.position.set(0, 0.47, -2.045); front.rotation.y = Math.PI; body.add(front);
  const rear = plate(); rear.position.set(0, 0.74, 1.96); body.add(rear);

  const pipe = new THREE.CylinderGeometry(0.065, 0.065, 0.3, 14); pipe.rotateX(Math.PI / 2);
  add(pipe, chrome, -0.48, 0.34, 1.9);
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.85, 6), dark, 0.66, 1.55, 1.58).rotation.x = 0.35;
  add(new THREE.SphereGeometry(0.045, 8, 6), red, 0.66, 1.95, 1.73);

  // wheels: fat tyre, white wall, domed chrome cap with five spokes
  const wheels = [], steerers = [];
  const tread = new THREE.CylinderGeometry(0.43, 0.43, 0.2, 32); tread.rotateZ(Math.PI / 2);
  const shoulder = new THREE.TorusGeometry(0.335, 0.095, 12, 32); shoulder.rotateY(Math.PI / 2);
  const wall = new THREE.TorusGeometry(0.27, 0.028, 8, 32); wall.rotateY(Math.PI / 2);
  const dish = new THREE.CylinderGeometry(0.24, 0.24, 0.31, 28); dish.rotateZ(Math.PI / 2);
  const cap = new THREE.SphereGeometry(0.1, 16, 10);
  for (const [x, z] of [[-0.9, -1.16], [0.9, -1.16], [-0.9, 1.14], [0.9, 1.14]]) {
    const out = Math.sign(x);
    const pivot = new THREE.Group(); pivot.position.set(x, 0.43, z);
    const spin = new THREE.Group();
    add(tread, rubber, 0, 0, 0, spin);
    for (const k of [-0.075, 0.075]) add(shoulder, rubber, k, 0, 0, spin);
    add(wall, cream, out * 0.155, 0, 0, spin);
    add(dish, chrome, 0, 0, 0, spin);
    add(cap, chrome, out * 0.15, 0, 0, spin).scale.x = 0.7;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      add(new THREE.BoxGeometry(0.02, 0.05, 0.13), dark, out * 0.162, Math.sin(a) * 0.155, Math.cos(a) * 0.155, spin).rotation.x = -a;
    }
    pivot.add(spin); root.add(pivot);
    wheels.push(spin);
    if (z < 0) steerers.push(pivot);
  }
  return { root, body, wheels, steerers, tailMat };
}
