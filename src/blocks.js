// Knockable toy blocks.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

function letterTexture(ch, bg, fg) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(12, 12, 104, 104);
  g.fillStyle = fg; g.font = '400 72px "Archivo Black", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 64, 69);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Knockable blocks. `spots` is [{x, z, ch}].
export function makeBlocks(spots, size) {
  const geo = new RoundedBoxGeometry(size, size, size, 3, size * 0.08);
  const looks = [['#f2ac3c', '#17222e'], ['#12747a', '#fbefd2'], ['#fbefd2', '#df4a2b']];
  return spots.map((s, i) => {
    const [bg, fg] = looks[i % looks.length];
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: letterTexture(s.ch, bg, fg), roughness: 0.6 }));
    m.castShadow = true;
    const b = { mesh: m, size, home: s, vel: new THREE.Vector3(), spin: new THREE.Vector3() };
    resetBlock(b);
    return b;
  });
}

export function resetBlock(b) {
  b.mesh.position.set(b.home.x, b.size / 2, b.home.z);
  b.mesh.rotation.set(0, 0, 0);
  b.vel.set(0, 0, 0); b.spin.set(0, 0, 0);
}

const snapQ = new THREE.Quaternion(), snapE = new THREE.Euler();
export function stepBlocks(blocks, dt) {
  for (const b of blocks) {
    const p = b.mesh.position;
    b.vel.y -= 28 * dt;
    p.addScaledVector(b.vel, dt);
    const floor = b.size / 2;
    if (p.y <= floor) {
      p.y = floor;
      b.vel.y = b.vel.y < -3 ? -b.vel.y * 0.3 : 0;
      const f = Math.exp(-3.5 * dt);
      b.vel.x *= f; b.vel.z *= f; b.spin.multiplyScalar(Math.exp(-5 * dt));
      if (b.spin.lengthSq() < 4) {
        snapE.setFromQuaternion(b.mesh.quaternion);
        const q = Math.PI / 2;
        snapE.set(Math.round(snapE.x / q) * q, snapE.y, Math.round(snapE.z / q) * q);
        b.mesh.quaternion.slerp(snapQ.setFromEuler(snapE), 1 - Math.exp(-8 * dt));
      }
    }
    b.mesh.rotation.x += b.spin.x * dt;
    b.mesh.rotation.y += b.spin.y * dt;
    b.mesh.rotation.z += b.spin.z * dt;
  }
  // keep blocks from sinking into each other
  for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) {
    const a = blocks[i].mesh.position, c = blocks[j].mesh.position;
    const dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot(dx, dz), min = blocks[i].size;
    if (d > 0.001 && d < min && Math.abs(a.y - c.y) < min) {
      const push = (min - d) / 2, nx = dx / d, nz = dz / d;
      a.x -= nx * push; a.z -= nz * push; c.x += nx * push; c.z += nz * push;
      blocks[i].vel.x -= nx * push * 6; blocks[i].vel.z -= nz * push * 6;
      blocks[j].vel.x += nx * push * 6; blocks[j].vel.z += nz * push * 6;
    }
  }
}
