import * as THREE from 'three';
import '@fontsource/archivo/500.css';
import '@fontsource/archivo/700.css';
import '@fontsource/archivo-black/400.css';
import '@fontsource/newsreader/400.css';
import './style.css';
import { me, projects, more, jobs, skills, askLink } from './content.js';
import { buildSections, stamp } from './pages.js';
import { makeCar } from './car.js';
import { makeBlocks, resetBlock, stepBlocks } from './blocks.js';
import { makeWorld, BACKDROP } from './world.js';
import { makeBurst } from './fx.js';
import { makeBarriers } from './barrier.js';

const $ = (s) => document.querySelector(s);
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const damp = THREE.MathUtils.damp;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

history.scrollRestoration = 'manual';
writeTextVersion();
$('#textToggle').addEventListener('click', () => {
  const on = document.body.classList.toggle('show-text');
  $('#textToggle').textContent = on ? 'Back to the road' : 'Text version';
  if (on) window.scrollTo(0, 0);
  else dispatchEvent(new Event('resize')); // re-measure the page
});

start().catch((err) => {
  console.error(err);
  document.body.classList.add('show-text', 'no-webgl');
});

async function start() {
  const canvas = $('#gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const isNarrow = () => innerWidth < 760;
  const narrow = isNarrow();
  const U = 50; // page pixels per metre
  const { W, sections, total } = buildSections(narrow);
  const roadW = W / U, roadL = total / U;
  // height of the standing page's top edge: the first section must clear the ground
  const TOP = Math.max(20, sections[0].h / U + 1.5);

  await Promise.all(['500 20px Archivo', '700 20px Archivo', '400 20px "Archivo Black"', '400 20px Newsreader']
    .map((f) => document.fonts.load(f))).catch(() => {});
  const imgs = await loadImages(projects.map((p) => p.img));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BACKDROP);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 900);

  scene.add(new THREE.HemisphereLight('#ffe9cc', '#6b4636', 1.45));
  const sun = new THREE.DirectionalLight('#ffc98e', 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 90 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  // ---------- the page ----------
  const texScale = clamp(devicePixelRatio * 1.25, 1.5, 2);
  const shadowMat = new THREE.ShadowMaterial({ opacity: 0.3, color: '#3a1c24' });
  shadowMat.fog = false;
  const slabs = sections.map((s) => {
    const paint = (road) => {
      const c = document.createElement('canvas');
      c.width = Math.round(W * texScale); c.height = Math.round(s.h * texScale);
      const g = c.getContext('2d');
      g.scale(texScale, texScale);
      s.draw(g, imgs, road);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return t;
    };
    const flatTex = paint(false);
    const roadTex = s.hasRoadVariant ? paint(true) : flatTex;
    const geo = new THREE.PlaneGeometry(roadW, s.h / U, 1, 28); // rows let the paper bend
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: flatTex, toneMapped: false, fog: false, side: THREE.DoubleSide }));
    mesh.frustumCulled = false;
    const shade = new THREE.Mesh(geo, shadowMat);
    shade.position.z = 0.012; shade.receiveShadow = true;
    mesh.add(shade);
    scene.add(mesh);
    const len = s.h / U, from = s.start / U;
    return { s, mesh, flatTex, roadTex, flatY: TOP - from - len / 2, groundZ: -(from + len / 2), nearZ: -from, farZ: -(from + len), landed: false, bent: false };
  });

  // page pixel inside a section -> world position on the ground
  const toWorld = (slab, px, py) => ({ x: (px - W / 2) / U, z: slab.farZ + py / U });

  // ---------- world ----------
  const world = makeWorld(scene, roadW, roadL, sections, (i) => slabs[i].nearZ);
  const burst = makeBurst(scene);
  // everything inside these lines is drivable; beyond them is fenced off
  const limits = { minX: world.seaLimit, maxX: roadW / 2 + (narrow ? 8 : 9.5), minZ: -roadL - 9, maxZ: 13.5 };
  const barriers = makeBarriers(world.group, limits);

  const hero = slabs[0];
  const word = 'ASHWIN';
  const blockSize = narrow ? 1.25 : 1.4;
  const blocks = makeBlocks([...word].map((ch, i) => {
    const p = toWorld(hero, 0, hero.s.h - 235);
    return { ch, x: (i - (word.length - 1) / 2) * (blockSize + 0.28), z: p.z };
  }), blockSize);
  blocks.forEach((b) => scene.add(b.mesh));

  const car = makeCar();
  scene.add(car.root);
  const spawn = { x: 0, z: toWorld(hero, 0, hero.s.h - 85).z };
  const state = { vel: new THREE.Vector2(), heading: 0, y: 0, vy: 0, steer: 0 };

  // a rubber stamp slams onto each confidential file when you reach it
  const stampTex = (() => {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 440;
    stamp(c.getContext('2d'), 512, 220, 940);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  })();
  const stamps = slabs.filter((sl) => sl.s.stamp).map((sl) => {
    const d = sl.s.stamp, w = (d.w / 0.918) / U; // canvas has a margin around the stamp
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 440 / 1024).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: stampTex, transparent: true, toneMapped: false, fog: false, depthWrite: false }));
    mesh.visible = false;
    scene.add(mesh);
    const c = toWorld(sl, d.x, d.y);
    mesh.position.set(c.x, 0.07, c.z);
    return { sl, mesh, t: -1 };
  });

  function stepStamps(dt) {
    const c = car.root.position;
    for (const s of stamps) {
      if (mode === 'drive' && s.t < 0 && c.z <= s.sl.nearZ - 1 && c.z > s.sl.farZ && Math.abs(c.x) < roadW / 2) s.t = reduced ? 1 : 0;
      s.mesh.visible = s.t >= 0 && mode === 'drive';
      if (s.t < 0 || s.t >= 1) { if (s.t >= 1) { s.mesh.scale.setScalar(1); s.mesh.position.y = 0.07; s.mesh.material.opacity = 1; } continue; }
      s.t = Math.min(1, s.t + dt / 0.26);
      const k = s.t * s.t * s.t;
      s.mesh.scale.setScalar(lerp(2.3, 1, k));
      s.mesh.position.y = lerp(6, 0.07, k);
      s.mesh.material.opacity = Math.min(1, s.t * 3);
      if (s.t === 1) { shake = Math.max(shake, 0.4); burst.fire(s.mesh.position.z, 9, 4, 36, 0.5); }
    }
  }

  // tyre marks
  const MARKS = 900;
  const marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 0.55).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#111009', transparent: true, opacity: 0.32, depthWrite: false }), MARKS);
  marks.frustumCulled = false; marks.count = 0;
  scene.add(marks);
  let markHead = 0;
  const dummy = new THREE.Object3D();
  function addMark(x, z, heading) {
    dummy.position.set(x, Math.abs(x) < roadW / 2 ? 0.045 : 0.02, z);
    dummy.rotation.set(0, heading, 0); dummy.updateMatrix();
    marks.setMatrixAt(markHead, dummy.matrix);
    markHead = (markHead + 1) % MARKS;
    marks.count = Math.min(MARKS, marks.count + 1);
    marks.instanceMatrix.needsUpdate = true;
  }

  // ---------- modes ----------
  let mode = 'flat'; // flat | prep | falling | drive | lifting
  let clock = 0, shake = 0, savedScroll = 0, prepFrom = 0;
  const WIND = reduced ? 0 : 0.42; // the page leans back before it lets go
  const DUR = reduced ? 0.25 : 1.3; // first sheet going over
  const HIT = WIND + DUR; // it lands
  const SHEET = reduced ? 0.25 : 0.85; // every later sheet fluttering down
  const delay = (i) => (i === 0 ? 0 : reduced ? 0 : HIT - 0.15 + (i - 1) * 0.15);
  const FALL = reduced ? 0.35 : delay(slabs.length - 1) + SHEET + 0.35;
  const CAM_T = reduced ? 0.3 : 2.9;
  const CAR_AT = reduced ? 0.2 : HIT + 0.45;
  const CAR_RUN = reduced ? 0.01 : 1.15;
  const END = Math.max(FALL, CAM_T, CAR_AT + CAR_RUN + 0.1);

  const view = { ppm: 50, visH: 18, dist: 30, pad: 64, w: 1200, cssW: 1200 };
  const heroH = sections[0].h;
  function layout() {
    const vw = canvas.clientWidth, vh = canvas.clientHeight;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    view.pad = $('#nav').offsetHeight || 64;
    view.w = vw;
    view.cssW = narrow ? vw : Math.min(vw - 48, 1200, Math.max(720, (vh - view.pad - 12) * W / heroH));
    view.ppm = view.cssW / roadW;
    view.visH = vh / view.ppm;
    view.dist = view.visH / 2 / Math.tan(THREE.MathUtils.degToRad(15));
    $('#spacer').style.height = `${Math.ceil(roadL * view.ppm + view.pad)}px`;
  }
  layout();
  addEventListener('resize', () => {
    if (isNarrow() !== narrow) return location.reload();
    layout();
  });

  const flatPose = (scroll) => {
    const y = TOP - (scroll - view.pad) / view.ppm - view.visH / 2;
    return { pos: new THREE.Vector3(0, y, view.dist), look: new THREE.Vector3(0, y, 0), fov: 30 };
  };
  // pace 0 looks down for reading; pace 1 drops low so the coast and sky open up
  const chasePose = (x, z, pace = 0) => {
    const fov = lerp(narrow ? 48 : 40, narrow ? 56 : 51, pace);
    const base = narrow ? 48 : 40;
    const fit = (roadW * (narrow ? 0.6 : 0.68)) / (Math.tan(THREE.MathUtils.degToRad(base / 2)) * camera.aspect);
    const d = clamp(fit, 19, 36) * lerp(1, 0.9, pace);
    const pitch = THREE.MathUtils.degToRad(lerp(44, 21.5, pace));
    const fx = narrow ? clamp(x * 0.55, -12, 12) : Math.sign(x) * clamp((Math.abs(x) - roadW * 0.22) * 0.9, 0, 15);
    const look = new THREE.Vector3(fx, 0, z - d * lerp(0.17, 0.34, pace));
    return { pos: new THREE.Vector3(fx, d * Math.sin(pitch), look.z + d * Math.cos(pitch)), look, fov };
  };
  const camLook = new THREE.Vector3();
  function setCam(p) {
    camera.position.copy(p.pos); camLook.copy(p.look); camera.lookAt(camLook);
    if (camera.fov !== p.fov) camera.fov = p.fov;
    camera.updateProjectionMatrix();
  }
  const mix = (a, b, t) => ({ pos: a.pos.clone().lerp(b.pos, t), look: a.look.clone().lerp(b.look, t), fov: lerp(a.fov, b.fov, t) });

  function bend(sl, curl, ripple, phase) {
    if (!sl.bent && !curl && !ripple) return;
    sl.bent = !!(curl || ripple);
    const p = sl.mesh.geometry.attributes.position, len = sl.s.h / U;
    for (let i = 0; i < p.count; i++) {
      const v = p.getY(i) / len + 0.5; // 0 bottom edge, 1 top edge
      p.setZ(i, curl * v * v + ripple * Math.sin(v * 11 - phase) * (0.25 + v));
    }
    p.needsUpdate = true;
    sl.mesh.geometry.boundingSphere = null;
  }

  // Place every slab for a moment `time` seconds into the drop. The first
  // section leans back, whips over and smacks down; the rest flutter in after it.
  function poseSlabs(time, impacts) {
    slabs.forEach((sl, i) => {
      const len = i ? SHEET : DUR;
      const start = i ? delay(i) : WIND;
      const t = clamp((time - start) / len, 0, 1);
      const after = Math.max(0, time - start - len);
      const live = !reduced && t >= 1 && after < 1.1;
      const bounce = live ? Math.abs(Math.sin(after * 12)) * Math.exp(-after * 7) : 0;
      const ripple = live ? Math.exp(-after * 5) * (i ? 0.16 : 0.5) : 0;
      let angle, y, z, roll = 0, x = 0, curl = 0;
      if (i === 0) {
        const wind = reduced ? 0 : Math.sin(clamp(time / WIND, 0, 1) * Math.PI / 2) * 0.13;
        const g = t * t * (1.35 - 0.35 * t); // gravity
        angle = lerp(-wind, Math.PI / 2, g);
        y = Math.max(lerp(sl.flatY, 0.03, t * t), Math.cos(Math.max(angle, 0)) * sl.s.h / U / 2);
        z = lerp(0, sl.groundZ, ease(t)) + wind * 9 * (1 - t);
        curl = reduced ? 0 : (t > 0 ? Math.sin(Math.PI * t) * 3.4 : 0) - wind * 7 * (1 - t);
      } else if (time <= 0) {
        angle = 0; y = sl.flatY; z = 0; // standing in the flat page
      } else {
        const left = 1 - t, side = i % 2 ? 1 : -1;
        angle = Math.PI / 2 - left * (0.75 + 0.4 * Math.sin(t * 9));
        y = 0.03 + left ** 1.5 * 15;
        x = side * Math.sin(t * Math.PI * 1.6) * left * 6;
        z = sl.groundZ - left * 7;
        roll = side * left * 0.55 * Math.cos(t * 5);
        curl = reduced ? 0 : Math.sin(t * 8 + i) * left * 2.6;
      }
      sl.mesh.visible = i === 0 || time <= 0 || t > 0;
      sl.mesh.rotation.set(-angle + bounce * 0.07, 0, roll);
      sl.mesh.position.set(x, y + bounce * 0.5, z);
      bend(sl, Math.abs(curl) < 0.001 ? 0 : curl, ripple < 0.004 ? 0 : ripple, after * 22);
      sl.mesh.material.map = (i ? t > 0 : t > 0.35) ? sl.roadTex : sl.flatTex;
      if (impacts && t === 1 && !sl.landed) {
        sl.landed = true;
        if (reduced) return;
        shake = Math.max(shake, i ? 0.17 : 0.95);
        burst.fire(sl.groundZ, roadW, sl.s.h / U, i ? 14 : 130, i ? 0.55 : 1);
        if (i === 0) {
          burst.ring(sl.groundZ);
          blocks.forEach((b, n) => { b.mesh.position.y = 9 + n * 1.3; b.vel.set(0, -2, 0); b.spin.set(Math.random() * 3 - 1.5, Math.random() * 2 - 1, Math.random() * 3 - 1.5); });
        }
      }
    });
  }

  function resetCar(z = spawn.z, drop = 7) {
    car.root.position.set(spawn.x, 0, z);
    state.vel.set(0, 0); state.heading = 0;
    $('#warn').hidden = true; state.y = reduced ? 0 : drop; state.vy = 0;
    car.root.rotation.y = 0;
  }

  function setMode(m) {
    mode = m;
    document.body.dataset.mode = m === 'flat' ? 'flat' : m === 'drive' ? 'drive' : 'moving';
  }

  function drop() {
    if (mode !== 'flat') return;
    savedScroll = prepFrom = scrollY;
    clock = 0;
    canvas.style.cursor = '';
    $('#hover').hidden = true;
    setMode('prep');
  }
  function beginFall() {
    clock = 0;
    window.scrollTo(0, 0);
    slabs.forEach((s) => (s.landed = false));
    stamps.forEach((s) => (s.t = -1));
    burst.clear(); fallTime = 0;
    blocks.forEach(resetBlock);
    marks.count = 0; markHead = 0;
    resetCar();
    setMode('falling');
  }
  function lift() {
    if (mode !== 'drive') return;
    clock = 0;
    liftFrom = { pos: camera.position.clone(), look: camLook.clone(), fov: camera.fov };
    keys.clear(); stick = null; $('#stick').hidden = true;
    setPrompt(null);
    $('#warn').hidden = true;
    setMode('lifting');
  }
  let liftFrom;

  // ---------- input ----------
  const keys = new Set();
  let stick = null, active = null;

  function open(zone) {
    if (!zone) return;
    if (zone.action === 'drop') return drop();
    if (zone.href.startsWith('mailto:')) location.href = zone.href;
    else window.open(zone.href, '_blank', 'noopener');
  }

  addEventListener('keydown', (e) => {
    if (document.body.classList.contains('show-text')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (mode === 'flat') {
      if (k === 'd') drop();
      return;
    }
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'pageup', 'pagedown'].includes(k)) e.preventDefault();
    if (mode !== 'drive') return;
    if (k === 'escape') return lift();
    if (k === 'r') { resetCar(car.root.position.z, 4); blocks.forEach(resetBlock); stamps.forEach((s) => (s.t = -1)); return; }
    if ((k === 'enter' || k === 'e') && !(e.target instanceof HTMLButtonElement)) return open(active);
    keys.add(k);
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());
  const noScroll = (e) => { if (mode !== 'flat' && !document.body.classList.contains('show-text')) e.preventDefault(); };
  addEventListener('wheel', noScroll, { passive: false });
  addEventListener('touchmove', noScroll, { passive: false });

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function zoneAt(e) {
    ndc.set((e.clientX / canvas.clientWidth) * 2 - 1, -(e.clientY / canvas.clientHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(slabs.map((s) => s.mesh), false)[0];
    if (!hit) return null;
    const sl = slabs.find((s) => s.mesh === hit.object);
    const px = hit.uv.x * W, py = (1 - hit.uv.y) * sl.s.h;
    const zone = sl.s.zones.find((z) => px >= z.x && px <= z.x + z.w && py >= z.y && py <= z.y + z.h && !(mode === 'drive' && z.flatOnly));
    return zone ? { ...zone, slab: sl } : null;
  }
  canvas.addEventListener('pointermove', (e) => {
    if (stick && e.pointerId === stick.id) {
      stick.dx = e.clientX - stick.x; stick.dy = e.clientY - stick.y;
      const d = Math.hypot(stick.dx, stick.dy), k = d > 46 ? 46 / d : 1;
      $('#stick i').style.transform = `translate(${stick.dx * k}px, ${stick.dy * k}px)`;
    } else if (mode === 'flat' || mode === 'drive') {
      const zone = zoneAt(e);
      canvas.style.cursor = zone ? 'pointer' : '';
      hover(mode === 'flat' ? zone : null);
    }
  });
  // outline whatever is clickable on the flat page
  function hover(zone) {
    const el = $('#hover');
    el.hidden = !zone;
    if (!zone) return;
    const k = view.cssW / W;
    Object.assign(el.style, {
      left: `${(view.w - view.cssW) / 2 + zone.x * k}px`,
      top: `${view.pad - scrollY + (zone.slab.s.start + zone.y) * k}px`,
      width: `${zone.w * k}px`,
      height: `${zone.h * k}px`,
    });
  }
  addEventListener('scroll', () => {
    hover(null);
    const max = document.documentElement.scrollHeight - innerHeight;
    $('#progress').style.transform = `scaleX(${max > 0 ? clamp(scrollY / max, 0, 1) : 0})`;
  }, { passive: true });
  for (const link of document.querySelectorAll('#nav [data-go]')) {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      if (document.body.classList.contains('show-text')) $('#textToggle').click();
      const sl = slabs.find((s) => s.s.id === link.dataset.go);
      window.scrollTo({ top: sl && sl !== slabs[0] ? sl.s.start / U * view.ppm : 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (mode !== 'drive' || e.pointerType === 'mouse') return;
    stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
    canvas.setPointerCapture(e.pointerId);
    Object.assign($('#stick').style, { left: `${e.clientX}px`, top: `${e.clientY}px` });
    $('#stick i').style.transform = '';
    $('#stick').hidden = false;
  });
  const endStick = (e) => { if (stick && e.pointerId === stick.id) { stick = null; $('#stick').hidden = true; } };
  canvas.addEventListener('pointerup', endStick);
  canvas.addEventListener('pointercancel', endStick);
  canvas.addEventListener('click', (e) => { if (mode === 'flat' || mode === 'drive') open(zoneAt(e)); });

  $('#drop').addEventListener('click', (e) => { e.currentTarget.blur(); drop(); });
  $('#back').addEventListener('click', (e) => { e.currentTarget.blur(); lift(); });
  $('#prompt').addEventListener('click', (e) => { e.currentTarget.blur(); open(active); });

  // route list: jump to any section
  const route = $('#route');
  const stops = slabs.map((sl) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = sl.s.name;
    b.addEventListener('click', () => {
      b.blur();
      if (mode !== 'drive') return;
      resetCar(sl === hero ? spawn.z : sl.nearZ - 1.8, 6);
      setCam(chasePose(0, car.root.position.z));
    });
    route.append(b);
    return b;
  });

  let shown = '';
  function setPrompt(zone) {
    active = zone;
    const key = zone ? zone.label + zone.note : '';
    if (key === shown) return;
    shown = key;
    const el = $('#prompt');
    el.hidden = !zone;
    if (zone) { el.querySelector('b').textContent = zone.label; el.querySelector('span').textContent = zone.note || ''; }
  }

  // ---------- driving ----------
  function drive(dt) {
    const p = car.root.position;
    const has = (...k) => k.some((x) => keys.has(x));
    let throttle = (has('w', 'arrowup') ? 1 : 0) - (has('s', 'arrowdown') ? 1 : 0);
    let turn = (has('a', 'arrowleft') ? 1 : 0) - (has('d', 'arrowright') ? 1 : 0);
    const hand = has(' ');

    const fx = -Math.sin(state.heading), fz = -Math.cos(state.heading);
    let vf = state.vel.x * fx + state.vel.y * fz;
    let vs = state.vel.x * -fz + state.vel.y * fx;

    if (stick && Math.hypot(stick.dx, stick.dy) > 10) {
      // touch: push the way you want to go
      const want = Math.atan2(-stick.dx, -stick.dy);
      const diff = Math.atan2(Math.sin(want - state.heading), Math.cos(want - state.heading));
      turn = clamp(diff * 2, -1, 1);
      throttle = clamp(Math.hypot(stick.dx, stick.dy) / 60, 0, 1) * (Math.abs(diff) > 2 ? 0.6 : 1);
    }

    const grounded = state.y <= 0.01;
    if (grounded) {
      if (throttle > 0) vf += (vf < 0 ? 34 : 20) * throttle * dt;
      else if (throttle < 0) vf += (vf > 0 ? 34 : 12) * throttle * dt;
      vf *= Math.exp(-(throttle ? 0.55 : 1.7) * dt);
      if (hand) vf *= Math.exp(-1.2 * dt);
      vs *= Math.exp(-(hand ? 1.6 : 9) * dt);
      vf = clamp(vf, -7, 19);
      state.heading += turn * clamp(vf / 7, -1, 1) * (hand ? 3.4 : 2.4) * dt;
    }
    state.vel.set(fx * vf - fz * vs, fz * vf + fx * vs);
    p.x += state.vel.x * dt; p.z += state.vel.y * dt;

    // fenced edges: stop nose and tail at the line and bounce off
    let warn = 0;
    for (const off of [1.35, -1.35]) {
      const cx = p.x + fx * off, cz = p.z + fz * off, r = 0.85;
      const gaps = [[cx - r - limits.minX, 1, 0], [limits.maxX - cx - r, -1, 0], [cz - r - limits.minZ, 0, 1], [limits.maxZ - cz - r, 0, -1]];
      for (const [gap, nx, nz] of gaps) {
        if (gap < 2.4) warn = 1;
        if (gap >= 0) continue;
        p.x -= nx * gap; p.z -= nz * gap;
        const into = state.vel.x * nx + state.vel.y * nz;
        if (into >= 0) continue;
        state.vel.x -= 1.45 * into * nx; state.vel.y -= 1.45 * into * nz;
        if (into < -2.5) { barriers.hit(); if (!reduced) shake = Math.max(shake, Math.min(0.5, -into * 0.035)); }
      }
    }
    $('#warn').hidden = !warn;

    // the car is two circles, nose and tail
    for (const off of [1.05, -1.05]) {
      const cx = p.x + fx * off, cz = p.z + fz * off, r = 0.95;
      for (const s of world.solids) {
        const dx = cx - s.x, dz = cz - s.z, d = Math.hypot(dx, dz), min = r + s.r;
        if (d < min && d > 0.001) {
          const nx = dx / d, nz = dz / d;
          p.x += nx * (min - d); p.z += nz * (min - d);
          const into = state.vel.x * nx + state.vel.y * nz;
          if (into < 0) { state.vel.x -= 1.4 * into * nx; state.vel.y -= 1.4 * into * nz; if (into < -6 && !reduced) shake = 0.3; }
        }
      }
      for (const b of blocks) {
        const q = b.mesh.position;
        const dx = q.x - cx, dz = q.z - cz, d = Math.hypot(dx, dz), min = r + b.size * 0.55;
        if (d < min && d > 0.001 && q.y < 2.2 && state.y < 1) {
          const nx = dx / d, nz = dz / d;
          q.x += nx * (min - d); q.z += nz * (min - d);
          const hit = Math.max(0, state.vel.x * nx + state.vel.y * nz);
          if (hit > 1) {
            b.vel.x = nx * hit * 1.15 + state.vel.x * 0.15; b.vel.z = nz * hit * 1.15 + state.vel.y * 0.15;
            b.vel.y = Math.max(b.vel.y, hit * 0.42);
            b.spin.set(nz * hit * 0.8, (Math.random() - 0.5) * hit, -nx * hit * 0.8);
            state.vel.multiplyScalar(0.95);
          }
        }
      }
    }

    if ((hand && Math.abs(vf) > 4) || Math.abs(vs) > 3.2) {
      for (const side of [-0.88, 0.88]) addMark(p.x - fx * 1.14 - fz * side, p.z - fz * 1.14 + fx * side, state.heading);
    }

    state.steer = damp(state.steer, turn, 12, dt);
    car.steerers.forEach((s) => (s.rotation.y = state.steer * 0.45));
    car.wheels.forEach((w) => (w.rotation.x -= (vf / 0.43) * dt));
    car.body.rotation.z = damp(car.body.rotation.z, -state.steer * clamp(vf / 19, -1, 1) * 0.09, 8, dt);
    car.body.rotation.x = damp(car.body.rotation.x, throttle * 0.035, 6, dt);
    car.tailMat.emissiveIntensity = throttle < 0 || hand ? 1.4 : 0.15;
    car.root.rotation.y = state.heading;
  }

  function arrive(t, dt) {
    const k = 1 - (1 - t) ** 3;
    const z = spawn.z + (1 - k) * 12;
    const moved = car.root.position.z - z;
    const yaw = reduced ? 0 : Math.sin(clamp((t - 0.45) / 0.55, 0, 1) * Math.PI) * 0.55;
    car.root.position.set(spawn.x, 0.04, z);
    car.root.rotation.y = yaw;
    state.y = 0; state.vy = 0;
    car.wheels.forEach((w) => (w.rotation.x -= moved / 0.43));
    car.tailMat.emissiveIntensity = t > 0.4 && t < 1 ? 1.5 : 0.15;
    if (yaw > 0.12) for (const side of [-0.88, 0.88]) addMark(Math.cos(yaw) * side + Math.sin(yaw) * 1.14, z + Math.cos(yaw) * 1.14 - Math.sin(yaw) * side, yaw);
  }

  function carGravity(dt) {
    if (state.y > 0 || state.vy !== 0) {
      state.vy -= 26 * dt; state.y += state.vy * dt;
      if (state.y <= 0) {
        state.y = 0;
        if (state.vy < -4) { if (!reduced) shake = Math.max(shake, 0.25); state.vy *= -0.28; } else state.vy = 0;
      }
    }
    car.root.position.y = state.y + (Math.abs(car.root.position.x) < roadW / 2 ? 0.04 : 0);
  }

  function nearby() {
    const p = car.root.position;
    if (Math.abs(p.x) > roadW / 2) return { zone: null, slab: null };
    const slab = slabs.find((s) => p.z <= s.nearZ && p.z > s.farZ) || null;
    if (!slab) return { zone: null, slab };
    const px = p.x * U + W / 2, py = (p.z - slab.farZ) * U;
    const zone = slab.s.zones.find((z) => !z.flatOnly && px >= z.x && px <= z.x + z.w && py >= z.y && py <= z.y + z.h) || null;
    return { zone, slab };
  }

  // ---------- loop ----------
  let last = performance.now(), age = 0, pace = 0, fallTime = 0;
  function frame(now) {
    const real = Math.max(0, Math.min((now - last) / 1000, 0.1)); // animation clock
    const dt = Math.min(real, 1 / 30); // physics step
    last = now;
    if (document.body.classList.contains('show-text')) return;

    if (mode === 'flat') {
      poseSlabs(0);
      setCam(flatPose(scrollY));
    } else if (mode === 'prep') {
      // scroll back to the top before the page lets go
      clock += real;
      const dur = prepFrom < 4 || reduced ? 0.01 : 0.55;
      const t = clamp(clock / dur, 0, 1);
      window.scrollTo(0, prepFrom * (1 - ease(t)));
      setCam(flatPose(prepFrom * (1 - ease(t))));
      if (t === 1) beginFall();
    } else if (mode === 'falling') {
      // a beat of slow motion just before the first sheet lands
      const slow = !reduced && fallTime > HIT - 0.3 && fallTime < HIT - 0.02;
      clock += real * (slow ? 0.5 : 1);
      fallTime = clock;
      poseSlabs(clock, true);
      const k = ease(clamp(clock / CAM_T, 0, 1));
      const arc = reduced ? 0 : Math.sin(Math.PI * k);
      const pose = mix(flatPose(0), chasePose(0, spawn.z), k);
      pose.pos.x += arc * 11; pose.pos.y += arc * 5;
      setCam(pose);
      camera.rotateZ(-arc * 0.07);
      world.reveal(ease(clamp((clock - WIND * 0.5) / 1.5, 0, 1)));
      world.grow(reduced ? 2 : clock - HIT);
      if (!reduced && clock > HIT) stepBlocks(blocks, dt);
      if (clock > CAR_AT) arrive(clamp((clock - CAR_AT) / CAR_RUN, 0, 1), dt);
      if (clock >= END) {
        world.reveal(1); world.grow(2);
        resetCar(spawn.z, 0);
        pace = 0;
        setMode('drive');
      }
    } else if (mode === 'drive') {
      drive(dt);
      document.body.classList.toggle('moved', Math.abs(car.root.position.z - spawn.z) > 9);
      carGravity(dt);
      stepBlocks(blocks, dt);
      pace = damp(pace, reduced ? 0 : clamp((state.vel.length() - 4) / 12, 0, 1), 1.6, dt);
      const want = chasePose(car.root.position.x, car.root.position.z + state.vel.y * 0.16, pace);
      const k = 1 - Math.exp(-5 * dt);
      camera.position.lerp(want.pos, k); camLook.lerp(want.look, k); camera.lookAt(camLook);
      camera.fov = want.fov; camera.updateProjectionMatrix();
      const { zone, slab } = nearby();
      setPrompt(zone);
      stops.forEach((b, i) => {
        b.classList.toggle('on', slabs[i] === slab);
        if (slabs[i] === slab) b.classList.add('seen');
      });
    } else if (mode === 'lifting') {
      clock += real;
      const dur = reduced ? 0.3 : 1.9;
      const t = clamp(clock / dur, 0, 1);
      poseSlabs(FALL * (1 - t));
      world.reveal(clamp((1 - t) * 1.8, 0, 1));
      world.grow((1 - t) * 2 - 0.6);
      setCam(mix(liftFrom, flatPose(savedScroll), ease(t)));
      if (t === 1) { setMode('flat'); window.scrollTo(0, savedScroll); }
    }

    if (mode === 'flat' || mode === 'prep') { world.reveal(0); world.grow(0); }
    const inWorld = mode === 'falling' || mode === 'drive' || mode === 'lifting';
    world.group.visible = inWorld;
    marks.visible = inWorld;
    const blocksOn = mode === 'drive' || (mode === 'falling' && clock > (reduced ? 0.2 : HIT));
    blocks.forEach((b) => (b.mesh.visible = blocksOn));
    car.root.visible = mode === 'drive' || (mode === 'falling' && clock > CAR_AT);
    if (mode === 'lifting') burst.clear();
    stepStamps(dt);
    burst.update(dt);
    age += real;
    world.update(reduced ? 0 : age, camera);
    barriers.update(reduced ? 0 : age, dt);

    const f = car.root.position;
    sun.position.set(f.x - 22, 24, f.z + 6);
    sun.target.position.set(f.x, 0, f.z - 5);

    if (shake > 0.003) {
      camera.position.x += (Math.random() - 0.5) * shake;
      camera.position.y += (Math.random() - 0.5) * shake;
      shake *= Math.exp(-7 * dt);
    }
    renderer.render(scene, camera);
  }

  const loop = (now) => { requestAnimationFrame(loop); frame(now); };
  setMode('flat');
  document.body.classList.add('ready');
  requestAnimationFrame(loop);

  if (import.meta.env.DEV) window.__road = { car, state, slabs, drop, lift, keys, camera, get mode() { return mode; },
    step: (sec) => { for (let i = 0; i < sec * 30; i++) frame(last + 1000 / 30); } };
}

function loadImages(paths) {
  const out = {};
  return Promise.all(paths.map((p) => new Promise((done) => {
    const i = new Image();
    i.onload = () => { out[p] = i; done(); };
    i.onerror = done;
    i.src = p;
  }))).then(() => out);
}

// Plain HTML copy of the content: for screen readers, search engines and no-WebGL.
function writeTextVersion() {
  const root = $('#text');
  const el = (tag, str, parent = root) => { const n = document.createElement(tag); if (str) n.textContent = str; parent.append(n); return n; };
  const link = (str, href, parent) => { const a = el('a', str, parent); a.href = href; if (href.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener'; } return a; };
  el('h1', me.name);
  el('p', `${me.role}. ${me.place}.`);
  el('p', me.intro);
  el('h2', 'Work');
  el('p', 'Project names, links and screens are confidential. Email me for a private walkthrough.');
  const work = el('ul');
  for (const p of [...projects, ...more]) link(`${p.kind}: confidential (${p.stack})`, askLink(p.kind), el('li', '', work));
  el('h2', 'Experience');
  el('p', 'Employer names are confidential.');
  for (const j of jobs) { el('h3', j.role); el('p', `${j.when}. ${j.place}. ${j.text}`); }
  el('h2', 'Skills');
  for (const s of skills) el('p', `${s.name}: ${s.items.join(', ')}.`);
  el('h2', 'Contact');
  const ul = el('ul');
  for (const [t, h] of [[me.email, `mailto:${me.email}`], ['LinkedIn', me.linkedin], ['GitHub', me.github]]) link(t, h, el('li', '', ul));
}
