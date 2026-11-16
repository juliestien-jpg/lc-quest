// Interface, carte des mondes, écran titre, planches d'histoire, portrait du Grand Désordre, médaillons, graal.
import {
  INK, PAPER, G1, G2, GD, GDD, GOLD, DANGER, mulberry32, hash2, makeCanvas, cut, cutGroup, rrect, circle, ellipse, poly, lin, rad,
  star, alpha, mix, fillPath, strokePath, atlas, single, register, grainOver, grainCanvas,
} from './util.js';
import { drawLumi } from './lumi.js';

const PETROL = '#1e5f74';
const PINK = '#f28fad';

function scallop(c, x, y, r, n, amp) {
  for (let i = 0; i <= n * 8; i++) {
    const a = (i / (n * 8)) * Math.PI * 2;
    const rr = r + Math.sin(a * n) * amp;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath();
}

// ---------------- Pictogrammes ----------------
const ICONS = {
  left: [{ d: 'M46 32 H18 M31 18 L17 32 L31 46' }],
  right: [{ d: 'M18 32 H46 M33 18 L47 32 L33 46' }],
  jump: [{ d: 'M32 52 V15 M17 29 L32 13 L47 29' }],
  throw: [{ d: 'M28 22 h24 v16 h-24 z', fill: '#cdeff8' }, { d: 'M8 26 h12 M8 32 h16 M8 38 h12' }],
  zoom: [{ d: 'M27 12 a15 15 0 1 0 0.01 0 z', fill: '#d8f3a0' }, { d: 'M38 38 L53 53' , w: 1.4 }, { d: 'M21 27 h12 M27 21 v12' }],
  pause: [{ d: 'M18 14 h10 v36 h-10 z', fill: INK }, { d: 'M36 14 h10 v36 h-10 z', fill: INK }],
  'sound-on': [{ d: 'M8 24 h11 l15 -13 v42 l-15 -13 h-11 z', fill: INK }, { d: 'M42 23 q7 9 0 18' }, { d: 'M48 14 q14 18 0 36' }],
  'sound-off': [{ d: 'M8 24 h11 l15 -13 v42 l-15 -13 h-11 z', fill: INK }, { d: 'M43 24 l14 16 M57 24 l-14 16' }],
  lang: [{ d: 'M32 10 a22 22 0 1 0 0.01 0 z', fill: '#bfe3f2' }, { d: 'M10 32 H54' }, { d: 'M32 10 c-14 10 -14 34 0 44 c14 -10 14 -34 0 -44' }],
  back: [{ d: 'M20 22 H40 a12 12 0 0 1 0 24 H22 M29 11 L19 22 L29 33' }],
  lock: [{ d: 'M15 30 h34 v22 h-34 z', fill: GOLD }, { d: 'M22 30 v-8 a10 10 0 0 1 20 0 v8' }, { d: 'M32 38 v7', w: 1.2 }],
  check: [{ d: 'M13 34 L27 47 L52 17', w: 1.4 }],
  star: [{ d: 'STAR', fill: GOLD }],
  clock: [{ d: 'M32 11 a21 21 0 1 0 0.01 0 z', fill: '#fff4cf' }, { d: 'M32 19 V32 L42 38' }],
  shield: [{ d: 'M32 8 L52 16 V32 C52 44 42 52 32 57 C22 52 12 44 12 32 V16 Z', fill: '#bfe8a0' }, { d: 'M22 32 L29 39 L43 24' }],
  book: [{ d: 'M32 18 C24 12 16 12 8 14 V50 C16 48 24 48 32 54 C40 48 48 48 56 50 V14 C48 12 40 12 32 18 Z', fill: '#fff' }, { d: 'M32 18 V54' }],
  play: [{ d: 'M20 12 L52 32 L20 52 Z', fill: INK }],
  restart: [{ d: 'M50 33 a18 18 0 1 1 -6 -14' }, { d: 'M53 9 V22 H40' }],
};

function iconFrame(c, name) {
  const defs = ICONS[name];
  const mk = (d) => {
    if (d === 'STAR') {
      const p = new Path2D();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 11 : 24, a = -Math.PI / 2 + (i * Math.PI) / 5;
        const x = 32 + Math.cos(a) * r, y = 33 + Math.sin(a) * r;
        i ? p.lineTo(x, y) : p.moveTo(x, y);
      }
      p.closePath();
      return p;
    }
    return new Path2D(d);
  };
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const k of defs) {
    const p = mk(k.d);
    c.strokeStyle = '#fff';
    c.lineWidth = 11;
    c.stroke(p);
    if (k.fill) {
      c.fillStyle = '#fff';
      c.fill(p);
    }
  }
  for (const k of defs) {
    const p = mk(k.d);
    if (k.fill) {
      c.fillStyle = k.fill;
      c.fill(p);
    }
    c.strokeStyle = INK;
    c.lineWidth = 5.4 * (k.w || 1);
    c.stroke(p);
  }
}

// ---------------- Boutons ----------------
function buttonFrame(c, name) {
  const down = name === 'down', hover = name === 'hover';
  const y = down ? 10 : 6;
  const base = down ? '#79b02f' : hover ? '#a6dc4e' : G1;
  cutGroup(c, [{ p: (x) => rrect(x, 10, y, 300, 70, 35), fill: base }], { b: 4.5, blur: down ? 3 : 7, sx: 2, sy: down ? 2 : 5 });
  c.save();
  c.beginPath();
  rrect(c, 10, y, 300, 70, 35);
  c.clip();
  c.fillStyle = 'rgba(255,255,255,0.28)';
  c.fillRect(10, y, 300, 22);
  c.fillStyle = 'rgba(40,90,20,0.18)';
  c.fillRect(10, y + 54, 300, 16);
  c.restore();
  if (hover) {
    c.strokeStyle = GOLD;
    c.lineWidth = 3;
    c.beginPath();
    rrect(c, 4, y - 6, 312, 82, 41);
    c.setLineDash([10, 6]);
    c.stroke();
    c.setLineDash([]);
  }
}

function roundFrame(c, name) {
  const down = name === 'down';
  const r = down ? 44 : 47;
  cutGroup(c, [{ p: (x) => circle(x, 56, down ? 58 : 54, r), fill: down ? '#e3e9d6' : PAPER }], { b: 5, blur: down ? 3 : 7, sx: 2, sy: down ? 2 : 5 });
  c.strokeStyle = G1;
  c.lineWidth = 4;
  c.beginPath();
  c.arc(56, down ? 58 : 54, r - 6, 0, Math.PI * 2);
  c.stroke();
}

function panelDraw(c) {
  cutGroup(c, [{ p: (x) => rrect(x, 7, 5, 82, 82, 20), fill: PAPER }], { b: 4, blur: 4, sx: 1.5, sy: 3 });
  c.strokeStyle = 'rgba(30,95,116,0.25)';
  c.lineWidth = 2;
  c.setLineDash([6, 5]);
  c.beginPath();
  rrect(c, 15, 13, 66, 66, 13);
  c.stroke();
  c.setLineDash([]);
}

function uiCoinDraw(c) {
  c.translate(20, 20);
  cutGroup(c, [{ p: (x) => circle(x, 0, 0, 15), fill: GOLD, line: '#c98a10', lw: 1.5 }], { b: 2.6, blur: 2, sx: 1, sy: 1.5 });
  fillPath(c, (x) => circle(x, 0, 0, 10.5), '#ffd966', '#c98a10', 1.2);
  c.beginPath();
  star(c, 0, 0, 6.5, 2.8, 5);
  c.fillStyle = '#c98a10';
  c.fill();
}

function uiSampleFrame(c, name) {
  const on = name === 'on';
  c.translate(20, 24);
  if (on) {
    c.fillStyle = rad(c, 0, 0, 2, 20, [[0, 'rgba(190,255,120,0.8)'], [1, 'rgba(190,255,120,0)']]);
    c.fillRect(-20, -24, 40, 48);
  }
  cutGroup(c, [
    { p: (x) => { x.moveTo(-6, -10); x.lineTo(6, -10); x.lineTo(6, 8); x.arc(0, 8, 6, 0, Math.PI); x.closePath(); }, fill: on ? '#dff3f7' : '#aebcc2' },
    { p: (x) => rrect(x, -8, -16, 16, 7, 2), fill: on ? '#d43f8d' : '#7f8f97' },
  ], { b: 2.2, blur: 2, sx: 1, sy: 1.3 });
  if (on) fillPath(c, (x) => { x.moveTo(-4.5, -2); x.lineTo(4.5, -2); x.lineTo(4.5, 8); x.arc(0, 8, 4.5, 0, Math.PI); x.closePath(); }, '#7be56a');
}

function uiLamelleFrame(c, name) {
  const on = name === 'on';
  cut(c, (x) => rrect(x, 3, 3, 22, 8, 1.5), on ? '#cdeff8' : '#9eb0b8', { b: 1.8, blur: 1.5, sx: 0.6, sy: 1 });
  if (on) {
    c.fillStyle = '#fff';
    c.fillRect(5, 4.5, 15, 1.4);
    c.fillStyle = G1;
    c.fillRect(21, 4.5, 3, 5);
  }
}

// ---------------- Carte des mondes ----------------
function mapBgDraw(c) {
  const r = mulberry32(555);
  c.fillStyle = '#c99a62';
  c.fillRect(0, 0, 1280, 720);
  for (let i = 0; i < 5200; i++) {
    const x = r() * 1280, y = r() * 720, s = 1 + r() * 3.4;
    c.fillStyle = r() > 0.5 ? 'rgba(120,76,36,0.28)' : 'rgba(255,225,170,0.3)';
    c.beginPath();
    c.ellipse(x, y, s, s * (0.5 + r() * 0.5), r() * 3, 0, Math.PI * 2);
    c.fill();
  }
  // feuille « plan de l'institut »
  c.save();
  c.translate(640, 366);
  c.rotate(-0.012);
  cutGroup(c, [{ p: (x) => rrect(x, -560, -308, 1120, 616, 10), fill: '#f4efe0' }], { b: 6, blur: 14, sx: 5, sy: 9 });
  c.beginPath();
  rrect(c, -560, -308, 1120, 616, 10);
  c.clip();
  c.strokeStyle = 'rgba(30,95,116,0.10)';
  c.lineWidth = 1;
  for (let x = -560; x < 560; x += 40) { c.beginPath(); c.moveTo(x, -308); c.lineTo(x, 308); c.stroke(); }
  for (let y = -308; y < 308; y += 40) { c.beginPath(); c.moveTo(-560, y); c.lineTo(560, y); c.stroke(); }
  c.strokeStyle = 'rgba(30,95,116,0.2)';
  c.lineWidth = 3;
  for (const [x, y, w, h] of [[-500, -250, 260, 160], [-220, -250, 180, 160], [20, -250, 240, 160], [300, -250, 220, 160], [-500, 60, 200, 190], [-270, 60, 300, 190], [60, 60, 200, 190], [290, 60, 230, 190]]) {
    c.beginPath();
    rrect(c, x, y, w, h, 8);
    c.stroke();
  }
  c.setLineDash([10, 8]);
  c.beginPath();
  c.moveTo(-520, -10);
  c.lineTo(520, -10);
  c.stroke();
  c.setLineDash([]);
  c.restore();
  // punaises et adhésif
  for (const [x, y, col] of [[96, 70, '#e5483b'], [1186, 74, '#3d8ea5'], [90, 650, '#f2b632'], [1190, 646, '#8CC63F']]) {
    cutGroup(c, [{ p: (k) => circle(k, x, y, 11), fill: col }], { b: 2.4, blur: 3, sx: 2, sy: 3 });
    c.fillStyle = 'rgba(255,255,255,0.6)';
    c.beginPath();
    c.arc(x - 3, y - 3, 3, 0, Math.PI * 2);
    c.fill();
  }
  c.save();
  c.translate(640, 70);
  c.rotate(0.03);
  c.fillStyle = 'rgba(242,143,173,0.75)';
  c.fillRect(-60, -14, 120, 28);
  c.restore();
  // cadre bois
  c.lineWidth = 30;
  c.strokeStyle = '#7a4e28';
  c.strokeRect(0, 0, 1280, 720);
  c.lineWidth = 3;
  c.strokeStyle = '#a3703e';
  c.strokeRect(16, 16, 1248, 688);
}

function mapNodeFrame(c, name) {
  c.translate(60, 60);
  const fill = name === 'done' ? '#f6d46a' : name === 'open' ? PAPER : '#b9c6cc';
  if (name === 'open') {
    c.fillStyle = rad(c, 0, 0, 40, 60, [[0, 'rgba(190,255,120,0.75)'], [1, 'rgba(190,255,120,0)']]);
    c.fillRect(-60, -60, 120, 120);
  }
  cutGroup(c, [{ p: (x) => scallop(x, 0, 0, 46, 14, 2.2), fill }], { b: 5, blur: 6, sx: 3, sy: 5 });
  c.beginPath();
  circle(c, 0, 0, 38);
  c.strokeStyle = name === 'locked' ? '#8da0a8' : name === 'done' ? '#c98a10' : G1;
  c.lineWidth = 3.4;
  if (name === 'locked') c.setLineDash([7, 5]);
  c.stroke();
  c.setLineDash([]);
  if (name === 'done') {
    cutGroup(c, [{ p: (x) => circle(x, 34, 34, 15), fill: G1 }], { b: 2.8, blur: 2, sx: 1, sy: 2 });
    c.strokeStyle = '#fff';
    c.lineWidth = 4.4;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(27, 34);
    c.lineTo(32, 39);
    c.lineTo(42, 28);
    c.stroke();
  }
}

// ---------------- Icônes de mondes ----------------
function worldIconFrame(c, name) {
  c.translate(40, 40);
  const opts = { b: 3, blur: 3, sx: 1.5, sy: 2.5 };
  if (name === 'w1') {
    // double hélice d'ADN
    const A = (x) => { for (let i = 0; i <= 24; i++) { const y = -30 + i * 2.5, xx = Math.sin(i * 0.5) * 17; i ? x.lineTo(xx, y) : x.moveTo(xx, y); } };
    const B = (x) => { for (let i = 0; i <= 24; i++) { const y = -30 + i * 2.5, xx = -Math.sin(i * 0.5) * 17; i ? x.lineTo(xx, y) : x.moveTo(xx, y); } };
    cutGroup(c, [{ p: A, fill: PINK, stroke: 7 }, { p: B, fill: '#3d8ea5', stroke: 7 }], opts);
    c.strokeStyle = '#fff';
    c.lineWidth = 3;
    for (let i = 0; i < 24; i += 3) {
      const y = -30 + i * 2.5, xx = Math.sin(i * 0.5) * 17;
      c.beginPath();
      c.moveTo(xx, y);
      c.lineTo(-xx, y);
      c.stroke();
    }
  } else if (name === 'w2') {
    cutGroup(c, [{ p: (x) => { x.moveTo(12, 12); x.lineTo(30, 30); }, fill: '#7a4e28', stroke: 10 }, { p: (x) => circle(x, -4, -4, 22), fill: '#e8a63a' }], opts);
    fillPath(c, (x) => circle(x, -4, -4, 15), '#e9fbff');
    c.strokeStyle = '#fff';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(-4, -4, 10, Math.PI, Math.PI * 1.45);
    c.stroke();
  } else if (name === 'w3') {
    cutGroup(c, [{ p: (x) => { for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; x.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); x.lineTo(-Math.cos(a) * 30, -Math.sin(a) * 30); } }, fill: '#79c4ec', stroke: 7 }], opts);
    c.strokeStyle = '#dff6ff';
    c.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      c.beginPath();
      c.moveTo(Math.cos(a) * 18 - Math.sin(a) * 8, Math.sin(a) * 18 + Math.cos(a) * 8);
      c.lineTo(Math.cos(a) * 25, Math.sin(a) * 25);
      c.lineTo(Math.cos(a) * 18 + Math.sin(a) * 8, Math.sin(a) * 18 - Math.cos(a) * 8);
      c.stroke();
    }
  } else if (name === 'w4') {
    cutGroup(c, [
      { p: (x) => { x.moveTo(-10, -26); x.lineTo(10, -26); x.lineTo(10, 14); x.arc(0, 14, 10, 0, Math.PI); x.closePath(); }, fill: '#e8f7fb' },
      { p: (x) => rrect(x, -13, -33, 26, 10, 3), fill: '#e8368a' },
    ], opts);
    fillPath(c, (x) => { x.moveTo(-7, -4); x.lineTo(7, -4); x.lineTo(7, 14); x.arc(0, 14, 7, 0, Math.PI); x.closePath(); }, '#f28fad');
    c.fillStyle = INK;
    for (let i = 0; i < 4; i++) c.fillRect(-5 + i * 3, -18, i % 2 ? 1 : 2, 10);
  } else if (name === 'w5') {
    cutGroup(c, [{ p: (x) => rrect(x, -28, -26, 56, 54, 6), fill: '#fff' }], opts);
    fillPath(c, (x) => rrect(x, -28, -26, 56, 16, 6), '#b48ae0');
    c.strokeStyle = 'rgba(30,52,64,0.4)';
    c.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) c.strokeRect(-22 + i * 12.5, -4 + j * 11, 12.5, 11);
    c.fillStyle = DANGER;
    c.fillRect(-9.5, -4, 12.5, 11);
    c.fillStyle = INK;
    for (const x of [-16, 16]) { c.beginPath(); c.arc(x, -26, 4, 0, Math.PI * 2); c.fill(); }
  } else if (name === 'w6') {
    cutGroup(c, [
      { p: (x) => { x.moveTo(0, 30); x.quadraticCurveTo(-6, 6, 2, -10); }, fill: GDD, stroke: 4 },
      { p: (x) => { x.moveTo(2, 4); x.bezierCurveTo(-34, 0, -30, -30, -2, -32); x.bezierCurveTo(-2, -14, 0, -6, 2, 4); }, fill: G1 },
      { p: (x) => { x.moveTo(2, -4); x.bezierCurveTo(34, -8, 32, -36, 4, -34); x.bezierCurveTo(6, -20, 4, -10, 2, -4); }, fill: G2 },
    ], opts);
  } else {
    // tas de papiers
    const sheet = (x0, y0, ang, col) => ({ p: (k) => { k.save(); k.translate(x0, y0); k.rotate(ang); rrect(k, -18, -22, 36, 44, 2); k.restore(); }, fill: col });
    cutGroup(c, [sheet(-8, 4, -0.3, '#fff'), sheet(8, 2, 0.25, '#f1f1ea'), sheet(0, -2, -0.05, '#ffffff'), { p: (k) => rrect(k, 6, -22, 20, 20, 2), fill: '#ffe66d' }, { p: (k) => rrect(k, -28, 6, 18, 18, 2), fill: PINK }], opts);
    c.strokeStyle = 'rgba(30,52,64,0.5)';
    c.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-12, -14 + i * 7); c.lineTo(8, -14 + i * 7); c.stroke(); }
  }
}

// ---------------- Nœuds de niveau ----------------
function levelNodeFrame(c, name) {
  c.translate(44, 44);
  if (name === 'boss') {
    cutGroup(c, [{ p: (x) => star(x, 0, 0, 40, 30, 12), fill: '#e5483b', line: INK, lw: 2.5 }], { b: 3.6, blur: 5, sx: 2.5, sy: 4 });
    fillPath(c, (x) => rrect(x, -18, -14, 36, 26, 5), '#243b46', '#fff', 2);
    c.strokeStyle = '#fff';
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-12, -9);
    c.lineTo(-3, -5);
    c.moveTo(12, -9);
    c.lineTo(3, -5);
    c.stroke();
    c.fillStyle = '#ffd23a';
    c.fillRect(-12, -2, 7, 5);
    c.fillRect(5, -2, 7, 5);
    c.fillStyle = '#fff';
    c.fillRect(-8, 6, 16, 3);
    return;
  }
  if (name === 'bonus') {
    cutGroup(c, [{ p: (x) => star(x, 0, 0, 40, 22, 5), fill: '#b48ae0', line: INK, lw: 2.2 }], { b: 3.6, blur: 5, sx: 2.5, sy: 4 });
    c.beginPath();
    star(c, 0, 1, 15, 7, 5);
    c.fillStyle = '#fff3a8';
    c.fill();
    return;
  }
  const fill = name === 'done' ? '#f6d46a' : name === 'open' ? G1 : '#b9c6cc';
  cutGroup(c, [{ p: (x) => scallop(x, 0, 0, 34, 12, 1.8), fill }], { b: 4, blur: 5, sx: 2.5, sy: 4 });
  c.beginPath();
  circle(c, 0, 0, 27);
  c.strokeStyle = name === 'done' ? '#c98a10' : name === 'open' ? '#fff' : '#8da0a8';
  c.lineWidth = 2.6;
  if (name === 'locked') c.setLineDash([5, 4]);
  c.stroke();
  c.setLineDash([]);
  if (name === 'locked') {
    fillPath(c, (x) => rrect(x, -10, -2, 20, 15, 3), '#5f7681', '#fff', 1.4);
    c.strokeStyle = '#5f7681';
    c.lineWidth = 3.6;
    c.beginPath();
    c.arc(0, -3, 6, Math.PI, 0);
    c.stroke();
  }
  if (name === 'done') {
    cutGroup(c, [{ p: (x) => circle(x, 26, 26, 11), fill: G1 }], { b: 2.4, blur: 2, sx: 1, sy: 1.5 });
    c.strokeStyle = '#fff';
    c.lineWidth = 3.4;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(21, 26);
    c.lineTo(25, 30);
    c.lineTo(32, 22);
    c.stroke();
  }
}

// ---------------- Écran titre ----------------
function titleBgDraw(c) {
  const r = mulberry32(9);
  c.fillStyle = lin(c, 0, 0, 0, 720, [[0, '#124456'], [0.55, '#2c7a92'], [1, '#6fb7cc']]);
  c.fillRect(0, 0, 1280, 720);
  // bokeh
  for (let i = 0; i < 38; i++) {
    c.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.1})`;
    c.beginPath();
    c.arc(r() * 1280, r() * 560, 12 + r() * 50, 0, Math.PI * 2);
    c.fill();
  }
  // collines de papier (4 plans)
  const hills = [['#5aa5bd', 470, 40], ['#3d8ea5', 520, 50], ['#2a7087', 575, 40], ['#1e5f74', 630, 30]];
  hills.forEach(([col, y, amp], k) => {
    cutGroup(c, [{ p: (x) => { x.moveTo(-20, 760); for (let i = 0; i <= 33; i++) x.lineTo(-20 + i * 42, y + Math.sin(i * 0.5 + k * 1.7) * amp * 0.6 + Math.sin(i * 0.23 + k) * amp * 0.5); x.lineTo(1320, 760); x.closePath(); }, fill: col }], { b: 4, blur: 8, sx: 0, sy: -3 });
  });
  // ADN décoratif
  for (const [x0, col, s] of [[110, PINK, 1], [1170, G1, 0.9]]) {
    const A = (k) => { for (let i = 0; i <= 40; i++) { const y = 20 + i * 15 * s, xx = x0 + Math.sin(i * 0.5) * 30 * s; i ? k.lineTo(xx, y) : k.moveTo(xx, y); } };
    const B = (k) => { for (let i = 0; i <= 40; i++) { const y = 20 + i * 15 * s, xx = x0 - Math.sin(i * 0.5) * 30 * s; i ? k.lineTo(xx, y) : k.moveTo(xx, y); } };
    c.globalAlpha = 0.9;
    cutGroup(c, [{ p: A, fill: col, stroke: 10 }, { p: B, fill: '#ffffff', stroke: 10 }], { b: 3, blur: 5 });
    c.globalAlpha = 1;
  }
  // paillasse + fioles en bas
  cutGroup(c, [{ p: (x) => rrect(x, -20, 650, 1320, 90, 4), fill: '#f6f3ea' }], { b: 4, blur: 6, sx: 0, sy: -2 });
  c.fillStyle = '#d7e3e6';
  for (let x = 0; x < 1280; x += 64) c.fillRect(x, 690, 2, 40);
  const flask = (x, col, h) => cutGroup(c, [{ p: (k) => { k.moveTo(x - 8, 650 - h); k.lineTo(x + 8, 650 - h); k.lineTo(x + 8, 650 - h * 0.6); k.lineTo(x + 26, 650); k.lineTo(x - 26, 650); k.lineTo(x - 8, 650 - h * 0.6); k.closePath(); }, fill: col }], { b: 3, blur: 4 });
  flask(250, '#f28fad', 80);
  flask(330, '#9be07a', 60);
  flask(960, '#79c4ec', 70);
  flask(1040, '#f2b632', 90);
  // tubes en portoir
  for (let i = 0; i < 5; i++) {
    cutGroup(c, [{ p: (k) => rrect(k, 1090 + i * 18, 600, 12, 48, 5), fill: ['#f28fad', '#8CC63F', '#79c4ec', '#f2b632', '#b48ae0'][i] }], { b: 2.4, blur: 3 });
  }
}

// ---------------- Planches d'histoire ----------------
function addonDisc(c, scene, id, x, y, r, col) {
  cutGroup(c, [{ p: (k) => circle(k, x, y, r), fill: col }], { b: 4, blur: 5 });
  try {
    const img = scene.textures.exists('addon-' + id) && scene.textures.get('addon-' + id).getSourceImage();
    if (img) {
      c.save();
      c.drawImage(img, x - r * 0.62, y - r * 0.62, r * 1.24, r * 1.24);
      c.restore();
    }
  } catch (e) { /* icône absente : le disque suffit */ }
}

const ADDON_COL = { eln: '#6fb7e6', photobank: '#f28fad', logger: '#7cc7c0', lsm: '#f2b632', scheduler: '#b48ae0', plants: '#8CC63F' };
const IDS = ['eln', 'photobank', 'logger', 'lsm', 'scheduler', 'plants'];

function storyFrame(c, name, scene) {
  const r = mulberry32(31);
  if (name === '1') {
    c.fillStyle = lin(c, 0, 0, 0, 440, [[0, '#fff7e0'], [1, '#d8ecf2']]);
    c.fillRect(0, 0, 960, 440);
    // fenêtre
    cutGroup(c, [{ p: (k) => rrect(k, 70, 40, 200, 170, 8), fill: '#bfe6f6' }], { b: 6, blur: 8 });
    c.strokeStyle = '#fff';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(170, 40);
    c.lineTo(170, 210);
    c.moveTo(70, 125);
    c.lineTo(270, 125);
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.7)';
    c.beginPath();
    c.arc(220, 80, 22, 0, Math.PI * 2);
    c.fill();
    // étagère bien rangée avec les 6 add-ons
    cutGroup(c, [{ p: (k) => rrect(k, 330, 160, 560, 14, 4), fill: '#c9a26a' }], { b: 4, blur: 6 });
    IDS.forEach((id, i) => addonDisc(c, scene, id, 380 + i * 92, 112, 36, ADDON_COL[id]));
    // dossiers alignés
    for (let i = 0; i < 9; i++) {
      cutGroup(c, [{ p: (k) => rrect(k, 345 + i * 28, 205, 22, 70, 3), fill: ['#3d8ea5', '#8CC63F', '#f2b632', '#f28fad'][i % 4] }], { b: 2.6, blur: 3 });
    }
    cutGroup(c, [{ p: (k) => rrect(k, 330, 280, 560, 14, 4), fill: '#c9a26a' }], { b: 4, blur: 6 });
    // paillasse
    cutGroup(c, [{ p: (k) => rrect(k, -20, 340, 1000, 120, 6), fill: '#f6f3ea' }], { b: 5, blur: 8, sx: 0, sy: -3 });
    c.fillStyle = '#cfe0e6';
    for (let x = 0; x < 960; x += 80) c.fillRect(x, 380, 2, 60);
    drawLumi(c, 480, 365, 1.7, { eyes: { dx: 2.4, mouth: 'big' } });
    for (let i = 0; i < 12; i++) {
      c.fillStyle = ['#f2b632', '#f28fad', '#8CC63F'][i % 3];
      c.beginPath();
      star(c, 80 + r() * 800, 20 + r() * 120, 5 + r() * 3, 2, 4);
      c.fill();
    }
  } else if (name === '2') {
    c.fillStyle = lin(c, 0, 0, 0, 440, [[0, '#4a3a63'], [1, '#8a6f8e']]);
    c.fillRect(0, 0, 960, 440);
    for (let i = 0; i < 18; i++) {
      c.fillStyle = 'rgba(255,255,255,0.08)';
      c.beginPath();
      c.arc(r() * 960, r() * 440, 30 + r() * 60, 0, Math.PI * 2);
      c.fill();
    }
    // paillasse en bas à gauche + Lumi surpris
    cutGroup(c, [{ p: (k) => rrect(k, -20, 370, 1000, 100, 6), fill: '#e6e1d4' }], { b: 5, blur: 8, sx: 0, sy: -3 });
    drawLumi(c, 150, 372, 1.5, { rot: -6, sx: 1.05, sy: 0.95, eyes: { mood: 'wide', dx: 2, brow: -1, mouth: 'o' } });
    // feuilles volantes
    for (let i = 0; i < 34; i++) {
      const x = 330 + r() * 600, y = 30 + r() * 340, a = r() * 6;
      const col = ['#ffffff', '#ffe66d', '#f28fad', '#b8f08a', '#fff'][i % 5];
      c.save();
      c.translate(x, y);
      c.rotate(a);
      cutGroup(c, [{ p: (k) => rrect(k, -16, -20, 32, 40, 2), fill: col }], { b: 2.6, blur: 3 });
      c.strokeStyle = 'rgba(30,52,64,0.45)';
      c.lineWidth = 1.5;
      for (let j = 0; j < 4; j++) { c.beginPath(); c.moveTo(-10, -12 + j * 8); c.lineTo(10, -12 + j * 8); c.stroke(); }
      c.restore();
    }
    // les add-ons emportés
    IDS.forEach((id, i) => addonDisc(c, scene, id, 420 + i * 90 + (i % 2) * 20, 70 + (i % 3) * 90, 34, ADDON_COL[id]));
    // le Grand Désordre au centre-droit (drawn plus gros)
    c.save();
    c.translate(780, 250);
    c.rotate(0.05);
    drawDesordre(c, 1.15);
    c.restore();
  } else {
    c.fillStyle = lin(c, 0, 0, 0, 440, [[0, '#ffd58a'], [0.55, '#ffe9b8'], [1, '#bfe3a0']]);
    c.fillRect(0, 0, 960, 440);
    c.fillStyle = 'rgba(255,255,255,0.65)';
    c.beginPath();
    c.arc(700, 160, 70, 0, Math.PI * 2);
    c.fill();
    const hill = (col, y, amp, ph) => cutGroup(c, [{ p: (k) => { k.moveTo(-20, 460); for (let i = 0; i <= 25; i++) k.lineTo(-20 + i * 40, y + Math.sin(i * 0.4 + ph) * amp); k.lineTo(980, 460); k.closePath(); }, fill: col }], { b: 4, blur: 6, sx: 0, sy: -3 });
    hill('#a9d38a', 270, 24, 0);
    hill('#8CC63F', 320, 20, 2);
    // chemin
    cutGroup(c, [{ p: (k) => { k.moveTo(-20, 420); k.bezierCurveTo(300, 380, 500, 400, 980, 330); k.lineTo(980, 372); k.bezierCurveTo(500, 450, 300, 440, -20, 470); k.closePath(); }, fill: '#f3e4bd' }], { b: 4, blur: 6 });
    // porte du labo à gauche
    cutGroup(c, [{ p: (k) => rrect(k, 40, 210, 120, 200, 10), fill: PETROL }, { p: (k) => rrect(k, 58, 228, 84, 160, 6), fill: '#2f7f96' }], { b: 5, blur: 8 });
    c.fillStyle = GOLD;
    c.beginPath();
    c.arc(130, 320, 6, 0, Math.PI * 2);
    c.fill();
    // Lumi en route
    drawLumi(c, 420, 400, 1.6, { rot: 6, feet: 'run', ph: 1.3, tilt: 6, eyes: { dx: 3.2, brow: 1, mouth: 'big' } });
    // sac à dos
    // add-ons en point de mire
    IDS.forEach((id, i) => addonDisc(c, scene, id, 640 + i * 52, 140 + Math.sin(i) * 20, 22, ADDON_COL[id]));
    // flèche papier
    c.save();
    c.translate(800, 300);
    cutGroup(c, [{ p: (k) => poly(k, [[0, -16], [60, -16], [60, -32], [100, 0], [60, 32], [60, 16], [0, 16]]), fill: G1 }], { b: 4, blur: 5 });
    c.restore();
  }
}

// ---------------- Le Grand Désordre ----------------
function drawDesordre(c, s = 1) {
  c.save();
  c.scale(s, s);
  // ombre au sol
  c.fillStyle = 'rgba(15,40,55,0.25)';
  c.beginPath();
  c.ellipse(0, 100, 92, 14, 0, 0, Math.PI * 2);
  c.fill();
  const sheet = (x, y, w, h, a, col) => cutGroup(c, [{ p: (k) => { k.save(); k.translate(x, y); k.rotate(a); rrect(k, -w / 2, -h / 2, w, h, 3); k.restore(); }, fill: col }], { b: 3, blur: 4 });
  // pile de feuilles derrière
  sheet(-62, 40, 70, 86, -0.35, '#fffdf4');
  sheet(64, 36, 70, 86, 0.4, '#f4f1e6');
  sheet(0, 58, 120, 70, 0.04, '#ffffff');
  // post-it
  sheet(-78, -8, 40, 40, -0.3, '#ffe66d');
  sheet(80, -4, 40, 40, 0.35, '#f28fad');
  sheet(-40, -70, 36, 36, 0.2, '#b8f08a');
  sheet(52, -76, 36, 36, -0.25, '#9fd8f2');
  c.strokeStyle = 'rgba(30,52,64,0.55)';
  c.lineWidth = 1.6;
  for (const [x, y] of [[-78, -8], [80, -4], [-40, -70], [52, -76]]) {
    c.beginPath();
    c.moveTo(x - 10, y - 6);
    c.lineTo(x + 10, y - 3);
    c.moveTo(x - 10, y + 3);
    c.lineTo(x + 6, y + 7);
    c.stroke();
  }
  // tableur central = visage
  cutGroup(c, [{ p: (k) => rrect(k, -62, -50, 124, 112, 6), fill: '#fbfdf7' }], { b: 3.4, blur: 5 });
  c.save();
  c.beginPath();
  rrect(c, -62, -50, 124, 112, 6);
  c.clip();
  fillPathLocal(c, -62, -50, 124, 16, '#3d8e5a');
  c.strokeStyle = 'rgba(30,95,116,0.35)';
  c.lineWidth = 1;
  for (let x = -62; x <= 62; x += 20.6) { c.beginPath(); c.moveTo(x, -50); c.lineTo(x, 62); c.stroke(); }
  for (let y = -34; y <= 62; y += 16) { c.beginPath(); c.moveTo(-62, y); c.lineTo(62, y); c.stroke(); }
  c.fillStyle = 'rgba(229,72,59,0.7)';
  c.fillRect(-41, 14, 20.6, 16);
  c.fillRect(20, -2, 20.6, 16);
  c.fillStyle = 'rgba(242,182,50,0.7)';
  c.fillRect(-62, 30, 20.6, 16);
  c.restore();
  // yeux globuleux
  for (const [x, dx] of [[-26, 3], [26, -3]]) {
    c.beginPath();
    c.arc(x, -10, 17, 0, Math.PI * 2);
    c.fillStyle = '#fff';
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 2.4;
    c.stroke();
    c.beginPath();
    c.arc(x + dx, -6, 7, 0, Math.PI * 2);
    c.fillStyle = INK;
    c.fill();
  }
  c.strokeStyle = INK;
  c.lineWidth = 4.4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-46, -34);
  c.lineTo(-14, -26);
  c.moveTo(46, -34);
  c.lineTo(14, -26);
  c.stroke();
  // grande bouche rigolarde avec trombones en dents
  c.beginPath();
  c.moveTo(-34, 24);
  c.quadraticCurveTo(0, 62, 34, 24);
  c.quadraticCurveTo(0, 34, -34, 24);
  c.fillStyle = '#6b1f3a';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 2.6;
  c.stroke();
  c.fillStyle = '#fff';
  for (let i = 0; i < 4; i++) c.fillRect(-18 + i * 11, 26 + Math.abs(i - 1.5) * -1.2, 8, 6);
  c.fillStyle = '#f2698a';
  c.beginPath();
  c.ellipse(4, 44, 9, 6, 0, 0, Math.PI * 2);
  c.fill();
  // bras en bandes de papier et petites mains
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    cutGroup(c, [{ p: (k) => { k.moveTo(60, 20); k.quadraticCurveTo(100, 20, 104, -30); }, fill: '#fff', stroke: 9 }, { p: (k) => circle(k, 104, -34, 9), fill: '#ffe66d' }], { b: 3, blur: 3 });
    c.restore();
  }
  // trombone
  c.strokeStyle = '#8a97a0';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(44, -62);
  c.lineTo(44, -86);
  c.arc(52, -86, 8, Math.PI, 0);
  c.lineTo(60, -58);
  c.stroke();
  c.restore();
}
function fillPathLocal(c, x, y, w, h, col) {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}

function desordreDraw(c) {
  c.translate(128, 150);
  drawDesordre(c, 0.92);
}

// ---------------- Médaillons ----------------
function badgeDraw(c, scene, id) {
  const col = id ? ADDON_COL[id] : '#b9c6cc';
  c.translate(80, 78);
  cutGroup(c, [{ p: (k) => scallop(k, 0, 0, 66, 16, 2.6), fill: col }], { b: 5, blur: 7, sx: 3, sy: 5 });
  cutGroup(c, [{ p: (k) => circle(k, 0, 0, 50), fill: id ? PAPER : '#e4eaed' }], { b: 3.4, blur: 3, sx: 1, sy: 2 });
  if (!id) {
    c.strokeStyle = '#7f949d';
    c.lineWidth = 4;
    c.setLineDash([9, 7]);
    c.beginPath();
    c.arc(0, 0, 38, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#6a7f88';
    c.font = 'bold 56px "Trebuchet MS", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('?', 0, 3);
    return;
  }
  c.strokeStyle = alpha(col, 0.8);
  c.lineWidth = 3;
  c.beginPath();
  c.arc(0, 0, 44, 0, Math.PI * 2);
  c.stroke();
  try {
    const img = scene.textures.exists('addon-' + id) ? scene.textures.get('addon-' + id).getSourceImage() : null;
    if (img) {
      c.save();
      c.shadowColor = 'rgba(15,40,55,0.4)';
      c.shadowBlur = 3;
      c.shadowOffsetX = 1.5;
      c.shadowOffsetY = 2.5;
      c.drawImage(img, -37, -37, 74, 74);
      c.restore();
    }
  } catch (e) { /* médaillon sans icône */ }
  // reflet
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.beginPath();
  c.ellipse(-20, -30, 16, 7, -0.6, 0, Math.PI * 2);
  c.fill();
}

// ---------------- Graal ----------------
function grailDraw(c, scene) {
  c.translate(200, 120);
  // rayons
  c.save();
  c.translate(0, -10);
  for (let i = 0; i < 14; i++) {
    c.rotate(Math.PI / 7);
    c.fillStyle = 'rgba(255,225,120,0.22)';
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-18, -110);
    c.lineTo(18, -110);
    c.closePath();
    c.fill();
  }
  c.restore();
  // socle doré
  cutGroup(c, [
    { p: (k) => rrect(k, -150, 62, 300, 34, 10), fill: lin(c, 0, 62, 0, 96, [[0, '#ffe08a'], [1, '#c98a10']]) },
    { p: (k) => rrect(k, -118, 40, 236, 28, 8), fill: lin(c, 0, 40, 0, 68, [[0, '#ffeaa0'], [1, '#d9a02a']]) },
  ], { b: 4.4, blur: 7, sx: 3, sy: 5 });
  // plaque
  cutGroup(c, [{ p: (k) => rrect(k, -170, -62, 340, 108, 22), fill: '#1e3440' }], { b: 4.4, blur: 7, sx: 3, sy: 5 });
  let drawn = false;
  try {
    const img = scene.textures.exists('logo-gold') ? scene.textures.get('logo-gold').getSourceImage() : null;
    if (img) {
      c.drawImage(img, -150, -40, 300, 70.4);
      drawn = true;
    }
  } catch (e) { /* repli ci-dessous */ }
  if (!drawn) {
    c.fillStyle = GOLD;
    c.font = 'bold 44px "Trebuchet MS", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('LabCollector', 0, -8);
  }
  for (const [x, y] of [[-150, -62], [150, -70], [172, 20]]) {
    c.beginPath();
    star(c, x, y, 12, 4, 4);
    c.fillStyle = '#fff3a8';
    c.fill();
    c.strokeStyle = '#fff';
    c.lineWidth = 1.5;
    c.stroke();
  }
}

// ---------------- Vignette d'oculaire ----------------
function vignetteDraw(c) {
  const g = c.createRadialGradient(640, 360, 300, 640, 360, 372);
  g.addColorStop(0, 'rgba(4,14,10,0)');
  g.addColorStop(0.55, 'rgba(4,14,10,0.55)');
  g.addColorStop(1, 'rgba(4,14,10,0.96)');
  c.fillStyle = g;
  c.fillRect(0, 0, 1280, 720);
  // coins pleins
  c.fillStyle = 'rgba(4,14,10,0.96)';
  c.beginPath();
  c.rect(0, 0, 1280, 720);
  c.arc(640, 360, 372, 0, Math.PI * 2, true);
  c.fill();
  // anneau métallique
  c.strokeStyle = '#3a4a46';
  c.lineWidth = 10;
  c.beginPath();
  c.arc(640, 360, 366, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = 'rgba(190,230,170,0.35)';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(640, 360, 360, 0, Math.PI * 2);
  c.stroke();
  // graduations de réticule discrètes
  c.strokeStyle = 'rgba(190,230,170,0.35)';
  c.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12, l = i % 6 === 0 ? 16 : 8;
    c.beginPath();
    c.moveTo(640 + Math.cos(a) * 340, 360 + Math.sin(a) * 340);
    c.lineTo(640 + Math.cos(a) * (340 - l), 360 + Math.sin(a) * (340 - l));
    c.stroke();
  }
}

export function makeUi(scene) {
  atlas(scene, 'ui-icon', 64, 64, Object.keys(ICONS), iconFrame, 0);
  atlas(scene, 'ui-button', 320, 88, ['idle', 'hover', 'down'], buttonFrame, 0.35);
  atlas(scene, 'ui-round', 112, 112, ['idle', 'down'], roundFrame, 0.35);
  single(scene, 'ui-panel', 96, 96, panelDraw, 0.5);
  single(scene, 'ui-coin', 40, 40, uiCoinDraw, 0.3);
  atlas(scene, 'ui-sample', 40, 48, ['on', 'off'], uiSampleFrame, 0.2);
  atlas(scene, 'ui-lamelle', 28, 14, ['on', 'off'], uiLamelleFrame, 0);
  single(scene, 'map-bg', 1280, 720, mapBgDraw, 0.5);
  atlas(scene, 'map-node', 120, 120, ['locked', 'open', 'done'], mapNodeFrame, 0.4);
  atlas(scene, 'world-icon', 80, 80, ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7'], worldIconFrame, 0.35);
  atlas(scene, 'level-node', 88, 88, ['locked', 'open', 'done', 'boss', 'bonus'], levelNodeFrame, 0.4);
  single(scene, 'title-bg', 1280, 720, titleBgDraw, 0.45);
  atlas(scene, 'story', 960, 440, ['1', '2', '3'], (c, n) => storyFrame(c, n, scene), 0.4);
  single(scene, 'desordre', 256, 256, desordreDraw, 0.4);
  for (const id of IDS) single(scene, 'badge-' + id, 160, 160, (c) => badgeDraw(c, scene, id), 0.35);
  single(scene, 'badge-unknown', 160, 160, (c) => badgeDraw(c, scene, null), 0.3);
  single(scene, 'grail', 400, 240, (c) => grailDraw(c, scene), 0.35);
  single(scene, 'vignette-micro', 1280, 720, vignetteDraw, 0);
  register(scene, 'grain', grainCanvas());
}
