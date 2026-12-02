// Draws each section of the page onto its own canvas. The same canvas is the
// flat web page and, after the drop, the surface you drive on.
import { me, projects, more, jobs, skills, askLink } from './content.js';

export const INK = '#17222e';
export const PAPER = '#f7efdd';
export const RED = '#df4a2b';
export const MARIGOLD = '#f2ac3c';
const DEEP = '#103f48';
const GREY = '#6b6459';

const BLACK = (s) => `400 ${s}px "Archivo Black", sans-serif`;
const SANS = (s, w = 500) => `${w} ${s}px "Archivo", sans-serif`;
const SERIF = (s) => `400 ${s}px "Newsreader", Georgia, serif`;

function text(c, str, x, y, font, color = INK, align = 'left') {
  c.font = font; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic';
  c.fillText(str, x, y);
}

function wrap(c, str, x, y, maxW, lh, font, color = INK) {
  c.font = font; c.fillStyle = color; c.textAlign = 'left';
  let line = '';
  for (const word of str.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && c.measureText(next).width > maxW) { c.fillText(line, x, y); line = word; y += lh; }
    else line = next;
  }
  c.fillText(line, x, y);
  return y + lh;
}

// Largest size up to `size` at which `str` fits in maxW.
function fit(c, str, maxW, size, fontFn) {
  c.font = fontFn(size);
  const w = c.measureText(str).width;
  return w > maxW ? Math.floor(size * (maxW / w)) : size;
}

function rule(c, x, y, w, color = INK, h = 2) { c.fillStyle = color; c.fillRect(x, y, w, h); }

function cover(c, img, x, y, w, h) {
  if (!img) { c.fillStyle = '#cfc9ba'; c.fillRect(x, y, w, h); return; }
  const k = Math.max(w / img.width, h / img.height);
  const sw = w / k, sh = h / k;
  c.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

function button(c, label, x, y, w, h, bg, fg) {
  c.fillStyle = bg; c.fillRect(x, y, w, h);
  text(c, label, x + w / 2, y + h / 2 + 8, SANS(23, 700), fg, 'center');
}

function arrowUp(c, x, y, s, color) {
  c.fillStyle = color; c.beginPath();
  c.moveTo(x, y); c.lineTo(x + s, y + s * 0.75); c.lineTo(x + s * 0.45, y + s * 0.75);
  c.lineTo(x, y + s * 0.42); c.lineTo(x - s * 0.45, y + s * 0.75); c.lineTo(x - s, y + s * 0.75);
  c.closePath(); c.fill();
}

function poly(c, color, pts) {
  c.fillStyle = color; c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath(); c.fill();
}

function palm(c, x, y, s, lean) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.strokeStyle = '#0a252d'; c.lineCap = 'round'; c.lineWidth = 13;
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(lean * 8, -90, lean * 40, -175); c.stroke();
  c.fillStyle = '#0a252d';
  for (const [dx, dy] of [[-105, 18], [-82, -42], [-26, -72], [42, -66], [96, -30], [102, 34], [-58, 52]]) {
    c.beginPath(); c.moveTo(lean * 40, -175);
    c.quadraticCurveTo(lean * 40 + dx * 0.5, -175 + dy - 34, lean * 40 + dx, -175 + dy);
    c.quadraticCurveTo(lean * 40 + dx * 0.45, -175 + dy - 4, lean * 40, -168);
    c.fill();
  }
  c.restore();
}

function littleCar(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const r = (px, py, w, h, color, rad = 6) => { c.fillStyle = color; c.beginPath(); c.roundRect(px, py, w, h, rad); c.fill(); };
  c.fillStyle = 'rgba(10,30,36,.28)'; c.beginPath(); c.ellipse(6, 2, 62, 10, 0, 0, 7); c.fill();
  r(-52, -24, 20, 26, '#17171a'); r(32, -24, 20, 26, '#17171a');
  r(-50, -58, 100, 44, '#e2481f', 12);
  r(-38, -92, 76, 42, '#f4eedd', 16); r(-30, -80, 60, 26, '#16242b', 7);
  r(-43, -46, 17, 12, '#8c1208', 3); r(26, -46, 17, 12, '#8c1208', 3);
  r(-20, -42, 40, 13, '#f7f1e0', 2); r(-54, -22, 108, 10, '#e4e1d8', 5);
  c.restore();
}

// Screen-printed view down the coast road: flat bands of colour, no gradients.
function coast(c, x, y, w, h, road) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  const hz = y + h * 0.4, cx = x + w / 2, floor = y + h;
  const sky = ['#6d3f52', '#a8463f', '#d85a34', '#ee8a3d', '#f6b54d', '#f9d57a'];
  const band = (hz - y) / sky.length;
  sky.forEach((col, i) => { c.fillStyle = col; c.fillRect(x, y + i * band, w, band + 1); });
  const rad = h * 0.27;
  c.fillStyle = '#fff0bd'; c.beginPath(); c.arc(cx, hz, rad, Math.PI, 0); c.fill();
  c.fillStyle = '#f6b54d';
  for (let i = 0; i < 4; i++) c.fillRect(cx - rad, hz - 8 - i * 15, rad * 2, 6 - i);
  // hills inland, sea to the left
  poly(c, '#35584a', [[cx + w * 0.08, hz], [cx + w * 0.24, hz - h * 0.12], [cx + w * 0.34, hz - h * 0.05], [cx + w * 0.43, hz - h * 0.15], [x + w, hz - h * 0.06], [x + w, hz]]);
  c.fillStyle = '#12747a'; c.fillRect(x, hz, w / 2, floor - hz);
  c.fillStyle = '#5f7f45'; c.fillRect(cx, hz, w / 2, floor - hz);
  c.strokeStyle = '#d9ecdc'; c.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const t = ((i * 0.618) % 1), yy = hz + 8 + t * t * (floor - hz - 12), len = 14 + t * 54;
    const xx = x + ((i * 137.5) % (w * 0.42));
    c.lineWidth = 1.5 + t * 3; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + len, yy); c.stroke();
  }
  poly(c, '#e9c488', [[cx - 40, hz], [cx - w * 0.44, floor], [cx, floor], [cx, hz]]);
  poly(c, '#b4593b', [[cx, hz], [cx, floor], [cx + w * 0.44, floor], [cx + 40, hz]]);
  // the road
  const top = 12, bot = w * 0.34;
  poly(c, PAPER, [[cx - top, hz], [cx + top, hz], [cx + bot, floor], [cx - bot, floor]]);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) ** 1.8, b = ((i + 1) / 14) ** 1.8;
    const ya = hz + a * (floor - hz), yb = hz + b * (floor - hz);
    const wa = top + a * (bot - top), wb = top + b * (bot - top);
    for (const s of [-1, 1]) poly(c, i % 2 ? INK : MARIGOLD, [[cx + s * wa, ya], [cx + s * wa * 1.07, ya], [cx + s * wb * 1.07, yb], [cx + s * wb, yb]]);
  }
  palm(c, x + w * 0.075, floor - h * 0.17, h / 430, 1);
  palm(c, x + w * 0.19, hz + h * 0.1, h / 760, 0.4);
  palm(c, x + w * 0.925, floor - h * 0.13, h / 440, -1);
  palm(c, x + w * 0.82, hz + h * 0.08, h / 800, -0.5);
  if (!road) littleCar(c, cx, hz + (floor - hz) * 0.5, Math.min(1, w / 900) * 1.05);
  c.restore();
}

function hero(W, narrow) {
  const h = narrow ? 1100 : 880;
  const m = narrow ? 36 : 64;
  const art = narrow ? 560 : 430; // where the illustration starts
  const cta = narrow
    ? { x: m, y: h - 132, w: W - m * 2, h: 82 }
    : { x: W / 2 - 215, y: h - 112, w: 430, h: 76 };
  const draw = (c, imgs, road) => {
    c.fillStyle = DEEP; c.fillRect(0, 0, W, h);
    const full = W - m * 2;
    // availability tag
    c.fillStyle = MARIGOLD; c.beginPath(); c.roundRect(m, 34, 292, 42, 21); c.fill();
    c.fillStyle = INK; c.beginPath(); c.arc(m + 24, 55, 6, 0, 7); c.fill();
    text(c, 'Open to freelance work', m + 42, 62, SANS(19, 700));
    if (!narrow) text(c, me.place, W - m, 62, SANS(20), '#b9d3cd', 'right');

    if (narrow) {
      const s = fit(c, 'ASHWIN', full, 200, BLACK);
      text(c, 'ASHWIN', m - 3, 100 + s, BLACK(s), PAPER);
      text(c, 'A.', m - 3, 100 + s * 1.93, BLACK(s), MARIGOLD);
      const y = wrap(c, `${me.role}.`, m, 100 + s * 1.93 + 62, full, 42, SERIF(37), PAPER);
      wrap(c, me.intro, m, y + 6, full, 31, SANS(21), '#b9d3cd');
    } else {
      const s = fit(c, 'ASHWIN A.', full, 230, BLACK);
      text(c, 'ASHWIN', m - 5, 88 + s, BLACK(s), PAPER);
      c.font = BLACK(s);
      text(c, 'A.', m - 5 + c.measureText('ASHWIN').width + s * 0.23, 88 + s, BLACK(s), MARIGOLD);
      wrap(c, `${me.role}.`, m, 90 + s + 66, 470, 40, SERIF(35), PAPER);
      wrap(c, me.intro, 600, 90 + s + 56, W - 600 - m, 30, SANS(20), '#b9d3cd');
    }

    coast(c, 0, art, W, h - art, road);
    if (!road) {
      // hard offset shadow, like a printed sticker
      c.fillStyle = INK; c.fillRect(cta.x + 8, cta.y + 8, cta.w, cta.h);
      button(c, 'DROP THE PAGE & DRIVE  →', cta.x, cta.y, cta.w, cta.h, RED, '#fff6ea');
    } else {
      const sq = 22, span = narrow ? 18 : 22;
      for (let i = 0; i < span; i++) for (let j = 0; j < 2; j++) {
        c.fillStyle = (i + j) % 2 ? INK : PAPER;
        c.fillRect(W / 2 - (span * sq) / 2 + i * sq, h - 52 + j * sq, sq, sq);
      }
      for (let i = 0; i < 3; i++) arrowUp(c, W / 2, h - 180 + i * 34, 22, i === 0 ? RED : INK);
      const ly = h - 22, lx = narrow ? 18 : 40;
      text(c, 'START', lx, ly, BLACK(narrow ? 22 : 30), PAPER);
      text(c, 'DRIVE UP', W - lx, ly, BLACK(narrow ? 22 : 30), PAPER, 'right');
    }
  };
  const zones = [{ ...cta, action: 'drop', label: 'Drop the page', flatOnly: true }];
  return { id: 'start', name: 'Start', h, draw, zones, hasRoadVariant: true };
}

// Rubber stamp, centred on (x, y). Also used for the 3D stamp that slams down.
export function stamp(c, x, y, w, color = RED) {
  const h = w * 0.27;
  c.save(); c.translate(x, y); c.rotate(-0.12);
  c.fillStyle = 'rgba(247,239,221,.94)'; c.fillRect(-w / 2, -h / 2, w, h);
  c.strokeStyle = color; c.lineWidth = w * 0.017; c.strokeRect(-w / 2 + w * 0.018, -h / 2 + w * 0.018, w - w * 0.036, h - w * 0.036);
  c.lineWidth = w * 0.005; c.strokeRect(-w / 2 + w * 0.04, -h / 2 + w * 0.04, w - w * 0.08, h - w * 0.08);
  const size = fit(c, 'CONFIDENTIAL', w * 0.84, w * 0.13, BLACK);
  c.font = BLACK(size); c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('CONFIDENTIAL', 0, size * 0.06);
  c.restore();
}

function blurred(c, img, x, y, w, h) {
  cover(c, img, x, y, w, h);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = 'rgba(16,63,72,.42)'; c.fillRect(x, y, w, h);
  c.strokeStyle = 'rgba(247,239,221,.13)'; c.lineWidth = 9;
  for (let d = -h; d < w; d += 34) { c.beginPath(); c.moveTo(x + d, y + h); c.lineTo(x + d + h, y); c.stroke(); }
  c.restore();
}

function bars(c, x, y, w, rows, h, gap, color = INK) {
  c.fillStyle = color;
  rows.forEach((k, i) => c.fillRect(x, y + i * gap, w * k, h));
}

function chips(c, list, x, y, maxW, color, bg) {
  let cx = x, cy = y;
  c.font = SANS(17, 700);
  for (const item of list) {
    const w = c.measureText(item).width + 28;
    if (cx > x && cx + w > x + maxW) { cx = x; cy += 46; }
    c.fillStyle = bg; c.beginPath(); c.roundRect(cx, cy, w, 36, 18); c.fill();
    text(c, item, cx + 14, cy + 24, SANS(17, 700), color);
    cx += w + 10; c.font = SANS(17, 700);
  }
  return cy + 36;
}

function project(W, narrow, p, i) {
  const h = narrow ? 920 : 700;
  const m = narrow ? 36 : 64;
  const left = i % 2 === 0; // image side
  const box = narrow
    ? { x: m, y: 70, w: W - m * 2, h: 380 }
    : { x: left ? m : W - m - 640, y: 90, w: 640, h: 480 };
  const tx = narrow ? m : left ? box.x + box.w + 52 : m;
  const tw = narrow ? W - m * 2 : W - m * 2 - box.w - 52;
  const ty = narrow ? box.y + box.h + 90 : 160;
  const btn = { x: tx, y: narrow ? h - 130 : 495, w: tw, h: 74 };
  const accent = ['#12747a', RED, '#c98310'][i % 3];
  const draw = (c, imgs, road) => {
    c.fillStyle = PAPER; c.fillRect(0, 0, W, h);
    rule(c, m, 0, W - m * 2, INK, 3);
    c.fillStyle = accent; c.fillRect(box.x + 14, box.y + 14, box.w, box.h);
    blurred(c, imgs[p.img], box.x, box.y, box.w, box.h);
    // on the road the stamp is a separate piece that slams down when you arrive
    if (!road) stamp(c, box.x + box.w / 2, box.y + box.h / 2, box.w * 0.78);
    text(c, p.kind, tx, ty - 40, SANS(22, 700), accent);
    bars(c, tx, ty - 12, tw, [0.86, 0.55], 48, 62);
    bars(c, tx, ty + 150, tw, [1, 0.93, 0.7], 16, 34, 'rgba(23,34,46,.28)');
    chips(c, p.stack.split(', '), tx, ty + 252, tw, INK, '#e9dcbb');
    button(c, 'ASK FOR A WALKTHROUGH', btn.x, btn.y, btn.w, btn.h, INK, PAPER);
    text(c, `File ${i + 1} of ${projects.length}`, W - m, h - 28, SANS(18), GREY, 'right');
  };
  const zone = { href: askLink(p.kind), label: `${p.kind}: confidential`, note: 'Email me for a private walkthrough' };
  return {
    id: `file${i}`, name: p.kind, h, draw, hasRoadVariant: true,
    zones: [{ ...box, ...zone }, { ...btn, ...zone }],
    stamp: { x: box.x + box.w / 2, y: box.y + box.h / 2, w: box.w * 0.78 },
  };
}

function other(W, narrow) {
  const m = narrow ? 36 : 64;
  const row = narrow ? 170 : 112;
  const h = 250 + more.length * row + 30;
  const draw = (c) => {
    c.fillStyle = '#eddcb7'; c.fillRect(0, 0, W, h);
    text(c, 'More under wraps', m, 120, BLACK(fit(c, 'More under wraps', W - m * 2, 64, BLACK)));
    text(c, 'Names and screens are confidential.', m, 170, SERIF(28), GREY);
    more.forEach((p, i) => {
      const y = 220 + i * row;
      rule(c, m, y, W - m * 2);
      text(c, p.kind, m, y + 48, BLACK(fit(c, p.kind, narrow ? W - m * 2 : 480, 28, BLACK)));
      text(c, p.stack, m, y + 82, SANS(18), GREY);
      const bx = narrow ? m : 600;
      const by = narrow ? y + 108 : y + 38;
      const bw = W - m - bx;
      bars(c, bx, by, bw * 0.62, [1], 36, 0);
      bars(c, bx + bw * 0.66, by, bw * 0.34, [1], 36, 0, RED);
    });
  };
  return {
    id: 'more', name: 'More work', h, draw,
    zones: [{ x: m, y: 220, w: W - m * 2, h: more.length * row, href: askLink('other projects'), label: 'More work: confidential', note: 'Email me for a private walkthrough' }],
  };
}

function experience(W, narrow) {
  const m = narrow ? 36 : 64;
  const row = narrow ? 290 : 196;
  const h = 230 + jobs.length * row + 20;
  const dots = [RED, '#12747a', '#c98310', INK];
  const draw = (c) => {
    c.fillStyle = PAPER; c.fillRect(0, 0, W, h);
    text(c, 'Where I’ve worked', m, 118, BLACK(fit(c, 'Where I’ve worked', W - m * 2, 64, BLACK)));
    text(c, 'Employer names are confidential.', m, 166, SERIF(28), GREY);
    c.fillStyle = '#ded0ac'; c.fillRect(m + 9, 210, 4, jobs.length * row - 40);
    jobs.forEach((j, i) => {
      const y = 214 + i * row;
      c.fillStyle = dots[i]; c.beginPath(); c.arc(m + 11, y + 22, 13, 0, 7); c.fill();
      const lx = m + 52;
      text(c, j.when, lx, y + 29, SANS(20, 700), dots[i]);
      if (i === 0) {
        c.fillStyle = RED; c.beginPath(); c.roundRect(lx + (narrow ? 200 : 0), y + (narrow ? 5 : 46), 74, 34, 17); c.fill();
        text(c, 'NOW', lx + (narrow ? 237 : 37), y + (narrow ? 29 : 70), SANS(17, 700), '#fff', 'center');
      }
      const x = narrow ? lx : 370;
      const top = narrow ? y + 78 : y + 30;
      const w = W - x - m;
      text(c, j.role, x, top, BLACK(fit(c, j.role, w, 31, BLACK)));
      // blacked-out employer
      c.fillStyle = INK; c.fillRect(x, top + 16, 190 + (i % 3) * 38, 26);
      const px = x + 208 + (i % 3) * 38;
      text(c, j.place, px, top + 36, SANS(fit(c, j.place, W - m + 16 - px, 18, SANS)), GREY);
      wrap(c, j.text, x, top + 76, w, 29, SERIF(23), GREY);
    });
  };
  return { id: 'work', name: 'Experience', h, draw, zones: [] };
}

function capability(W, narrow) {
  const m = narrow ? 36 : 64;
  const cols = narrow ? 2 : 4;
  const cw = (W - m * 2) / cols;
  const h = narrow ? 800 : 560;
  const draw = (c) => {
    c.fillStyle = DEEP; c.fillRect(0, 0, W, h);
    text(c, 'What I do', m, 120, BLACK(64), PAPER);
    skills.forEach((s, i) => {
      const x = m + (i % cols) * cw;
      const y = 210 + Math.floor(i / cols) * 290;
      rule(c, x, y, cw - 28, MARIGOLD, 6);
      text(c, s.name, x, y + 64, BLACK(fit(c, s.name, cw - 28, 36, BLACK)), PAPER);
      let ly = y + 92;
      for (const it of s.items) {
        c.fillStyle = 'rgba(247,239,221,.09)'; c.beginPath(); c.roundRect(x, ly, cw - 22, 40, 8); c.fill();
        text(c, it, x + 12, ly + 26, SANS(fit(c, it, cw - 46, 18, SANS)), '#e4efe9');
        ly += 48;
      }
    });
  };
  return { id: 'skills', name: 'Skills', h, draw, zones: [] };
}

function contact(W, narrow) {
  const m = narrow ? 36 : 64;
  const bays = [
    { t: 'EMAIL', s: me.email, href: `mailto:${me.email}` },
    { t: 'LINKEDIN', s: 'in/ashwinambar', href: me.linkedin },
    { t: 'GITHUB', s: 'Ashwin-A21', href: me.github },
  ];
  const cols = narrow ? 1 : 3;
  const bw = (W - m * 2) / cols;
  const bh = narrow ? 200 : 250;
  const rects = bays.map((_, i) => ({ x: m + (i % cols) * bw + 8, y: 410 + Math.floor(i / cols) * (bh + 20), w: bw - 16, h: bh }));
  const h = narrow ? 1150 : 790;
  const draw = (c) => {
    c.fillStyle = RED; c.fillRect(0, 0, W, h);
    const s = fit(c, 'PARK HERE.', W - m * 2, 160, BLACK);
    text(c, 'PARK HERE.', m, 90 + s, BLACK(s), '#fff6ea');
    wrap(c, 'Have a site, store or Odoo module that needs building? Pick a bay.', m, 160 + s, W - m * 2, 42, SERIF(33), '#fff6ea');
    bays.forEach((b, i) => {
      const r = rects[i];
      c.strokeStyle = '#fff6ea'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(r.x, r.y + r.h); c.lineTo(r.x, r.y); c.lineTo(r.x + r.w, r.y); c.lineTo(r.x + r.w, r.y + r.h); c.stroke();
      text(c, b.t, r.x + r.w / 2, r.y + 120, BLACK(fit(c, b.t, r.w - 30, 40, BLACK)), '#fff6ea', 'center');
      text(c, b.s, r.x + r.w / 2, r.y + 170, SANS(fit(c, b.s, r.w - 26, 20, SANS)), '#fff6ea', 'center');
    });
    text(c, `${me.name}, ${me.place}`, m, h - 36, SANS(19), '#fff6ea');
  };
  return { id: 'contact', name: 'Contact', h, draw, zones: rects.map((r, i) => ({ ...r, href: bays[i].href, label: bays[i].t[0] + bays[i].t.slice(1).toLowerCase(), note: bays[i].s })) };
}

export function buildSections(narrow) {
  const W = narrow ? 640 : 1200;
  const sections = [
    hero(W, narrow),
    ...projects.map((p, i) => project(W, narrow, p, i)),
    other(W, narrow),
    experience(W, narrow),
    capability(W, narrow),
    contact(W, narrow),
  ];
  let start = 0;
  for (const s of sections) { s.start = start; start += s.h; }
  return { W, sections, total: start };
}
