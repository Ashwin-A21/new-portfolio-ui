// Landing effects: a ring of dust and a spray of paper scraps.
import * as THREE from 'three';

export function makeBurst(scene, count = 220) {
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.34, 0.24),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), count);
  mesh.frustumCulled = false; mesh.visible = false;
  const colors = ['#f7efdd', '#f7efdd', '#f2ac3c', '#df4a2b', '#12747a'].map((c) => new THREE.Color(c));
  const bits = Array.from({ length: count }, (_, i) => {
    mesh.setColorAt(i, colors[i % colors.length]);
    return { p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), life: 0 };
  });

  const rings = [0, 1].map(() => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72),
      new THREE.MeshBasicMaterial({ color: '#f6d3a8', transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.visible = false;
    scene.add(m);
    return m;
  });
  scene.add(mesh);
  let ringAge = 9;
  const dummy = new THREE.Object3D();

  return {
    // spray from the edges of a w by l sheet centred on (0, z)
    fire(z, w, l, amount = count, power = 1) {
      let used = 0;
      for (const b of bits) {
        if (used >= amount) break;
        if (b.life > 0) continue;
        used++;
        const side = Math.random() < 0.65;
        const x = side ? Math.sign(Math.random() - 0.5) * w / 2 : (Math.random() - 0.5) * w;
        const dz = side ? (Math.random() - 0.5) * l : Math.sign(Math.random() - 0.5) * l / 2;
        b.p.set(x, 0.2, z + dz);
        b.v.set((side ? Math.sign(x) : (Math.random() - 0.5)) * (3 + Math.random() * 9), 3 + Math.random() * 10, (side ? Math.random() - 0.5 : Math.sign(dz)) * 7).multiplyScalar(power);
        b.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        b.w.set(Math.random() * 14 - 7, Math.random() * 14 - 7, Math.random() * 14 - 7);
        b.life = 1.2 + Math.random() * 1.4;
      }
    },
    ring(z) { ringAge = 0; rings.forEach((r) => r.position.set(0, 0.06, z)); },
    clear() { bits.forEach((b) => (b.life = 0)); ringAge = 9; },
    update(dt) {
      let alive = 0;
      bits.forEach((b, i) => {
        if (b.life > 0) {
          b.life -= dt; alive++;
          // paper: quick launch, then it floats
          b.v.multiplyScalar(Math.exp(-1.8 * dt)); b.v.y -= 11 * dt;
          b.p.addScaledVector(b.v, dt);
          if (b.p.y < 0.07) { b.p.y = 0.07; b.v.set(0, 0, 0); b.r.x = -Math.PI / 2; b.r.y = 0; }
          else { b.r.x += b.w.x * dt; b.r.y += b.w.y * dt; b.r.z += b.w.z * dt; }
          dummy.position.copy(b.p); dummy.rotation.copy(b.r);
          dummy.scale.setScalar(Math.min(1, Math.max(0.001, b.life * 2)));
        } else dummy.scale.setScalar(0);
        dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.visible = alive > 0;
      ringAge += dt;
      rings.forEach((r, i) => {
        const t = (ringAge - i * 0.14) / 0.9;
        r.visible = t > 0 && t < 1;
        if (!r.visible) return;
        r.scale.setScalar(6 + 34 * (1 - (1 - t) ** 3));
        r.material.opacity = (1 - t) ** 2 * (i ? 0.45 : 0.8);
      });
    },
  };
}
