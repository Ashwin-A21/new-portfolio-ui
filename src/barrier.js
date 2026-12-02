// The edge of the drivable world, clearly marked: striped barriers, warning
// signs, paint on the ground, and a rope of buoys along the water.
import * as THREE from 'three';

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function stripes(g, x, y, w, h, a, b, step) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = a; g.fillRect(x, y, w, h);
  g.fillStyle = b;
  for (let i = -h; i < w + h; i += step * 2) {
    g.beginPath(); g.moveTo(x + i, y + h); g.lineTo(x + i + h, y); g.lineTo(x + i + h + step, y); g.lineTo(x + i + step, y + h); g.fill();
  }
  g.restore();
}

export function makeBarriers(parent, { minX, maxX, minZ, maxZ }) {
  const group = new THREE.Group();
  parent.add(group);
  const dummy = new THREE.Object3D();

  const tape = canvasTexture(256, 64, (g) => stripes(g, 0, 0, 256, 64, '#f6efe0', '#d9251a', 32));
  const boardMat = new THREE.MeshStandardMaterial({ map: tape, roughness: 0.6, emissive: '#ff2a10', emissiveIntensity: 0 });
  const postMat = new THREE.MeshStandardMaterial({ color: '#20262c', roughness: 0.7 });
  const lampMat = new THREE.MeshStandardMaterial({ color: '#ffb52e', emissive: '#ff9d00', emissiveIntensity: 1 });

  const paint = canvasTexture(1024, 192, (g) => {
    g.fillStyle = 'rgba(23,25,28,.82)'; g.fillRect(0, 0, 1024, 192);
    stripes(g, 0, 0, 1024, 32, '#f5c518', '#17191c', 26);
    stripes(g, 0, 160, 1024, 32, '#f5c518', '#17191c', 26);
    g.fillStyle = '#f5c518'; g.font = '400 70px "Archivo Black", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('RESTRICTED AREA', 512, 100);
  });
  const sign = canvasTexture(768, 320, (g) => {
    g.fillStyle = '#f5c518'; g.fillRect(0, 0, 768, 320);
    stripes(g, 0, 0, 768, 40, '#f5c518', '#17191c', 30);
    stripes(g, 0, 280, 768, 40, '#f5c518', '#17191c', 30);
    g.fillStyle = '#17191c'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '400 82px "Archivo Black", sans-serif';
    g.fillText('RESTRICTED', 384, 112); g.fillText('AREA', 384, 196);
    g.font = '700 32px "Archivo", sans-serif'; g.fillText('NO ENTRY BEYOND THIS POINT', 384, 254);
  });
  const signMat = new THREE.MeshBasicMaterial({ map: sign });

  const posts = [], boards = [], lamps = [], signs = [], decals = [];
  // a run of fence from (x0,z0) to (x1,z1); (nx,nz) points back into the play area
  function run(x0, z0, x1, z1, nx, nz) {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 3.4), step = len / n;
    const dx = (x1 - x0) / len, dz = (z1 - z0) / len;
    const along = Math.atan2(nx, nz);
    for (let i = 0; i <= n; i++) {
      const x = x0 + dx * i * step, z = z0 + dz * i * step;
      posts.push({ x, y: 0.65, z, ry: along });
      if (i % 3 === 0) lamps.push({ x, y: 1.46, z, ry: along });
      if (i === n) break;
      const mx = x + dx * step / 2, mz = z + dz * step / 2;
      for (const y of [0.55, 1.08]) boards.push({ x: mx, y, z: mz, ry: along, sx: step - 0.2 });
      if (i % 5 === 2) signs.push({ x: mx + nx * 0.22, z: mz + nz * 0.22, ry: along });
    }
    const m = Math.max(1, Math.floor(len / 12));
    for (let i = 0; i < m; i++) {
      const d = (i + 0.5) * len / m;
      decals.push({ x: x0 + dx * d + nx * 2, z: z0 + dz * d + nz * 2, ry: along });
    }
  }
  const out = 0.35;
  run(maxX + out, minZ - out, maxX + out, maxZ + out, -1, 0); // inland
  run(minX, minZ - out, maxX + out, minZ - out, 0, 1); // end of the road
  run(minX, maxZ + out, maxX + out, maxZ + out, 0, -1); // behind the start

  function instances(geo, mat, list, shadow = true) {
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(0, p.ry || 0, 0); dummy.scale.set(p.sx || 1, 1, 1);
      dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.castShadow = shadow; mesh.frustumCulled = false;
    group.add(mesh);
  }
  instances(new THREE.BoxGeometry(0.2, 1.3, 0.3), postMat, posts);
  instances(new THREE.BoxGeometry(1, 0.34, 0.1), boardMat, boards);
  instances(new THREE.SphereGeometry(0.17, 12, 8), lampMat, lamps, false);

  const signGeo = new THREE.PlaneGeometry(3, 1.25);
  for (const s of signs) {
    const m = new THREE.Mesh(signGeo, signMat);
    m.position.set(s.x, 1.85, s.z); m.rotation.set(-0.3, s.ry, 0, 'YXZ');
    group.add(m);
  }
  const decalGeo = new THREE.PlaneGeometry(9.5, 1.8).rotateX(-Math.PI / 2);
  const decalMat = new THREE.MeshBasicMaterial({ map: paint, transparent: true, depthWrite: false });
  for (const d of decals) {
    const m = new THREE.Mesh(decalGeo, decalMat);
    m.position.set(d.x, 0.035, d.z); m.rotation.y = d.ry;
    group.add(m);
  }

  // the water side: buoys on a rope
  const buoys = [];
  for (let z = maxZ; z >= minZ; z -= 3) buoys.push({ x: minX - 0.55, y: 0.5, z });
  instances(new THREE.SphereGeometry(0.4, 14, 10), new THREE.MeshStandardMaterial({ color: '#e0301c', roughness: 0.4 }), buoys);
  instances(new THREE.CylinderGeometry(0.41, 0.41, 0.15, 14), new THREE.MeshStandardMaterial({ color: '#f6efe0' }), buoys, false);
  const rope = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, maxZ - minZ), postMat);
  rope.position.set(minX - 0.55, 0.55, (maxZ + minZ) / 2);
  group.add(rope);

  let flash = 0;
  return {
    hit() { flash = 1; },
    update(time, dt) {
      flash = Math.max(0, flash - dt * 2.2);
      boardMat.emissiveIntensity = flash * 0.7;
      lampMat.emissiveIntensity = 0.5 + Math.max(0, Math.sin(time * 5)) * 1.3;
    },
  };
}
