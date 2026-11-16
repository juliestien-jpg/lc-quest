// Objets, ennemis, dangers, boss et particules du monde 1.
import {
  INK, G1, G2, GD, GDD, GOLD, DANGER, mulberry32, hash2, cut, cutGroup, rrect, circle, ellipse, poly, lin, rad, star,
  heartPath, atlas, single, alpha, mix, fillPath, strokePath,
} from './util.js';

const PINK = '#f28fad';
const PETROL = '#1e5f74';

// ---------------- Pièce ----------------
function coinFrame(c, i) {
  const ang = (i * Math.PI) / 6;
  const k = Math.cos(ang);
  const w = Math.max(5, Math.abs(k) * 19);
  c.translate(24, 24);
  const edge = Math.abs(k) < 0.25;
  cutGroup(c, [{ p: (x) => (edge ? rrect(x, -w, -19, w * 2, 38, 3) : ellipse(x, 0, 0, w, 19)), fill: GOLD }], { b: 3, blur: 3 });
  if (!edge) {
    fillPath(c, (x) => ellipse(x, 0, 0, w * 0.74, 14.5), '#ffd966', '#c98a10', 1.5);
    // motif : lentille / étoile qui suit la rotation
    c.save();
    c.scale(Math.abs(k) < 0.01 ? 1 : Math.sign(k) * 1, 1);
    c.scale(w / 19, 1);
    c.beginPath();
    star(c, 0, 0, 8.5, 3.6, 5);
    c.fillStyle = '#c98a10';
    c.fill();
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,0.7)';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, 11, Math.PI * 1.1, Math.PI * 1.4);
    c.stroke();
  } else {
    c.strokeStyle = '#c98a10';
    c.lineWidth = 1.4;
    for (let y = -15; y <= 15; y += 6) {
      c.beginPath();
      c.moveTo(-w + 1, y);
      c.lineTo(w - 1, y);
      c.stroke();
    }
  }
}

// ---------------- Échantillon rare ----------------
function sampleFrame(c, i) {
  const gl = i ? 1 : 0.65;
  c.translate(28, 38);
  c.fillStyle = rad(c, 0, -2, 4, 28, [[0, `rgba(190,255,120,${0.85 * gl})`], [1, 'rgba(190,255,120,0)']]);
  c.fillRect(-28, -38, 56, 76);
  // rayons
  c.save();
  c.strokeStyle = `rgba(255,255,255,${0.55 * gl})`;
  c.lineWidth = 2;
  c.lineCap = 'round';
  for (let a = 0; a < 8; a++) {
    const an = (a * Math.PI) / 4 + (i ? 0.2 : 0);
    c.beginPath();
    c.moveTo(Math.cos(an) * 22, Math.sin(an) * 26);
    c.lineTo(Math.cos(an) * (26 + gl * 2), Math.sin(an) * (31 + gl * 2));
    c.stroke();
  }
  c.restore();
  cutGroup(c, [
    { p: (x) => { x.moveTo(-9, -18); x.lineTo(9, -18); x.lineTo(9, 14); x.arc(0, 14, 9, 0, Math.PI); x.closePath(); }, fill: '#dff3f7' },
    { p: (x) => rrect(x, -11, -26, 22, 11, 3), fill: '#d43f8d' },
  ], { b: 3, blur: 3 });
  fillPath(c, (x) => { x.moveTo(-7.5, -4); x.lineTo(7.5, -4); x.lineTo(7.5, 14); x.arc(0, 14, 7.5, 0, Math.PI); x.closePath(); }, lin(c, 0, -4, 0, 22, [[0, '#d6ff7a'], [1, '#6ee06a']]));
  c.fillStyle = 'rgba(255,255,255,0.85)';
  c.fillRect(-5.5, -15, 2.4, 22);
  c.beginPath();
  star(c, 13, -12, 6, 2.2, 4);
  c.fillStyle = '#fff';
  c.fill();
}

// ---------------- Zone d'observation ----------------
function zoneFrame(c, i) {
  const pul = i ? 1 : 0;
  c.translate(64, 0);
  // colonne de lumière
  c.fillStyle = lin(c, 0, 4, 0, 36, [[0, 'rgba(255,245,170,0)'], [1, `rgba(255,245,170,${0.5 + pul * 0.2})`]]);
  c.beginPath();
  c.moveTo(-40, 6);
  c.lineTo(40, 6);
  c.lineTo(54, 36);
  c.lineTo(-54, 36);
  c.closePath();
  c.fill();
  // anneaux de lentille
  const rx = 56 + pul * 2, ry = 11 + pul * 0.6;
  for (const [r, col, lw] of [[1, '#ffffff', 7], [1, G1, 4.5], [0.7, '#ffffff', 4], [0.7, G2, 2.4]]) {
    c.beginPath();
    c.ellipse(0, 34, rx * r, ry * r, 0, 0, Math.PI * 2);
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.stroke();
  }
  c.fillStyle = 'rgba(200,255,130,0.28)';
  c.beginPath();
  c.ellipse(0, 34, rx * 0.7, ry * 0.7, 0, 0, Math.PI * 2);
  c.fill();
  // graduations
  c.strokeStyle = INK;
  c.lineWidth = 2;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(s * rx * 0.72, 34);
    c.lineTo(s * rx * 0.98, 34);
    c.stroke();
  }
  c.beginPath();
  star(c, 0, 12 - pul * 2, 6, 2.2, 4);
  c.fillStyle = '#fff';
  c.fill();
}

// ---------------- Point de contrôle ----------------
function checkpointFrame(c, name) {
  const on = name === 'on';
  c.translate(32, 0);
  if (on) {
    c.fillStyle = rad(c, 0, 64, 4, 56, [[0, 'rgba(190,255,120,0.55)'], [1, 'rgba(190,255,120,0)']]);
    c.fillRect(-32, 8, 64, 116);
  }
  cutGroup(c, [
    { p: (x) => rrect(x, -24, 112, 48, 12, 5), fill: '#e9eef0' },
    { p: (x) => rrect(x, -3.5, 22, 7, 94, 3), fill: '#bfcdd3' },
    { p: (x) => { x.moveTo(3, 24); x.lineTo(25, 34); x.quadraticCurveTo(20, 42, 25, 50); x.lineTo(3, 60); x.closePath(); }, fill: on ? G1 : '#7c9aa8' },
  ], { b: 3.4, blur: 4 });
  // trous de portoir
  c.fillStyle = '#7c9aa8';
  for (const x of [-15, -5, 5, 15]) {
    c.beginPath();
    c.arc(x, 118, 2.4, 0, Math.PI * 2);
    c.fill();
  }
  c.beginPath();
  circle(c, 0, 20, 6);
  c.fillStyle = on ? GOLD : '#9fb4bd';
  c.fill();
  c.strokeStyle = '#fff';
  c.lineWidth = 1.5;
  c.stroke();
  if (on) {
    // coche
    c.strokeStyle = '#fff';
    c.lineWidth = 3.4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(8, 42);
    c.lineTo(12, 47);
    c.lineTo(19, 37);
    c.stroke();
  } else {
    c.fillStyle = '#fff';
    c.fillRect(7, 40, 11, 3);
  }
}

// ---------------- Porte de fin ----------------
function goalDraw(c) {
  c.translate(64, 0);
  c.fillStyle = rad(c, 0, 100, 10, 80, [[0, 'rgba(190,255,120,0.5)'], [1, 'rgba(190,255,120,0)']]);
  c.fillRect(-64, 20, 128, 172);
  cutGroup(c, [
    { p: (x) => rrect(x, -46, 22, 92, 164, 10), fill: '#f6f3ea' },
    { p: (x) => rrect(x, -36, 34, 72, 152, 6), fill: PETROL },
  ], { b: 3.6, blur: 5 });
  // hublot
  fillPath(c, (x) => circle(x, 0, 78, 20), '#dff7ff', '#fff', 3);
  c.save();
  c.beginPath();
  circle(c, 0, 78, 17);
  c.clip();
  c.fillStyle = lin(c, 0, 60, 0, 96, [[0, '#fff6b8'], [1, G2]]);
  c.fillRect(-20, 58, 40, 40);
  c.restore();
  // enseigne SORTIE avec flèche
  cutGroup(c, [{ p: (x) => rrect(x, -34, 2, 68, 26, 6), fill: G1 }], { b: 3, blur: 3 });
  c.fillStyle = INK;
  c.beginPath();
  c.moveTo(-22, 15);
  c.lineTo(10, 15);
  c.moveTo(2, 8);
  c.lineTo(12, 15);
  c.lineTo(2, 22);
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke();
  // poignée, bandes
  c.fillStyle = GOLD;
  c.beginPath();
  circle(c, 24, 130, 5);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.25)';
  c.fillRect(-30, 110, 60, 4);
  c.fillRect(-30, 160, 60, 4);
}

// ---------------- Lamelle ----------------
function lamelleDraw(c) {
  cut(c, (x) => rrect(x, 5, 3, 30, 10, 2), 'rgba(205,240,250,1)', { b: 2.4, blur: 2, sx: 1, sy: 1.6 });
  c.fillStyle = 'rgba(255,255,255,0.9)';
  c.fillRect(8, 5, 22, 2);
  c.fillStyle = G1;
  c.fillRect(27, 4, 7, 8);
}

// ---------------- Cœur ----------------
function heartFrame(c, name) {
  c.translate(24, 25);
  if (name === 'full') {
    cut(c, (x) => heartPath(x, 0, 0, 14), '#e8465a', { b: 3, blur: 3 });
    c.fillStyle = 'rgba(255,255,255,0.8)';
    c.beginPath();
    c.ellipse(-8, -6, 5, 3, -0.6, 0, Math.PI * 2);
    c.fill();
    // reflet de lentille
    c.strokeStyle = 'rgba(255,255,255,0.7)';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 2, 8, 0.4, 1.3);
    c.stroke();
  } else {
    c.beginPath();
    heartPath(c, 0, 0, 14);
    c.fillStyle = 'rgba(30,52,64,0.35)';
    c.fill();
    c.strokeStyle = 'rgba(30,52,64,0.75)';
    c.lineWidth = 2.6;
    c.setLineDash([5, 3]);
    c.stroke();
    c.setLineDash([]);
  }
}

// ---------------- Ennemis ----------------
const DARK = '#2a1630';

export function angryEyes(c, x, y, gap, r = 5.5, dx = 1.5) {
  for (const s of [-1, 1]) {
    c.beginPath();
    c.ellipse(x + s * gap, y, r, r * 1.05, 0, 0, Math.PI * 2);
    c.fillStyle = '#fff';
    c.fill();
    c.strokeStyle = DARK;
    c.lineWidth = 1.4;
    c.stroke();
    c.beginPath();
    c.arc(x + s * gap + dx, y + 0.8, r * 0.52, 0, Math.PI * 2);
    c.fillStyle = DARK;
    c.fill();
  }
  c.strokeStyle = DARK;
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x - gap - r - 1, y - r - 4);
  c.lineTo(x - gap + r, y - r + 0.5);
  c.moveTo(x + gap + r + 1, y - r - 4);
  c.lineTo(x + gap - r, y - r + 0.5);
  c.stroke();
}

export function xEyes(c, x, y, gap) {
  c.strokeStyle = DARK;
  c.lineWidth = 2.6;
  c.lineCap = 'round';
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(x + s * gap - 4, y - 4);
    c.lineTo(x + s * gap + 4, y + 4);
    c.moveTo(x + s * gap + 4, y - 4);
    c.lineTo(x + s * gap - 4, y + 4);
    c.stroke();
  }
}

export function dizzy(c, x, y) {
  c.save();
  c.fillStyle = GOLD;
  c.strokeStyle = '#fff';
  c.lineWidth = 1.2;
  for (const [dx, dy] of [[-14, 0], [0, -6], [14, 0]]) {
    c.beginPath();
    star(c, x + dx, y + dy, 4.4, 1.8, 4);
    c.fill();
    c.stroke();
  }
  c.restore();
}

// Amorce d'ADN : corps rouge-orangé à dents, 2 pieds, sourcils fâchés
function amorceFrame(c, name) {
  const stun = name === 'stun';
  const w = name === 'walk-1' ? 1 : 0;
  c.translate(36, 52);
  if (stun) {
    c.translate(0, -1);
    cutGroup(c, [{ p: (x) => ellipse(x, 0, -13, 26, 12), fill: '#c9b8a0', }], { b: 3, blur: 3 });
    c.fillStyle = 'rgba(30,20,30,0.2)';
    c.fillRect(-18, -8, 36, 3);
    xEyes(c, 0, -14, 9);
    dizzy(c, 0, -30);
    return;
  }
  const bounce = w ? -1.5 : 0;
  // pieds
  const fx = w ? [-13, 9] : [-9, 13];
  cutGroup(c, fx.map((px, i) => ({ p: (x) => ellipse(x, px, -3 - (i ^ w ? 3 : 0), 7.5, 4), fill: DARK })), { b: 2.4, blur: 2, sy: 2.5 });
  c.translate(0, bounce);
  const body = (x) => {
    x.moveTo(-26, -10);
    x.quadraticCurveTo(-26, -42, 0, -42);
    x.quadraticCurveTo(26, -42, 26, -10);
    x.quadraticCurveTo(26, -5, 20, -5);
    x.lineTo(-20, -5);
    x.quadraticCurveTo(-26, -5, -26, -10);
  };
  // pointes sur le dos (danger : silhouette hérissée)
  const spikes = (x) => {
    for (let i = 0; i < 5; i++) {
      const sx = -19 + i * 9.5;
      x.moveTo(sx - 4.5, -36 + Math.abs(i - 2) * 3.2);
      x.lineTo(sx, -50 + Math.abs(i - 2) * 3);
      x.lineTo(sx + 4.5, -36 + Math.abs(i - 2) * 3.2);
      x.closePath();
    }
  };
  cutGroup(c, [{ p: spikes, fill: DARK }, { p: body, fill: '#e2552f', line: DARK, lw: 2 }], { b: 3, blur: 3 });
  // bandes de « nucléotides »
  c.save();
  c.beginPath();
  body(c);
  c.clip();
  const cols = ['#f7c63a', '#fff', '#7bd0ee', '#f28fad'];
  for (let i = 0; i < 4; i++) {
    c.fillStyle = cols[i];
    c.fillRect(-26 + i * 13, -9, 13, 5);
  }
  c.restore();
  angryEyes(c, 0, -26, 9, 5.2, 1.5);
  // dents
  c.fillStyle = '#fff';
  c.strokeStyle = DARK;
  c.lineWidth = 1.2;
  c.beginPath();
  for (let i = 0; i < 4; i++) {
    c.moveTo(-9 + i * 5, -15);
    c.lineTo(-6.5 + i * 5, -10.5);
    c.lineTo(-4 + i * 5, -15);
  }
  c.fill();
  c.stroke();
}

// Bactérie : bacille en gélule violette à cils, plus sombre
function bacterieFrame(c, name) {
  const stun = name === 'stun';
  const w = name === 'walk-1' ? 1 : 0;
  c.translate(36, 56);
  c.translate(0, -4);
  const bodyCol = '#7b2d86';
  if (stun) {
    cutGroup(c, [{ p: (x) => rrect(x, -27, -22, 54, 20, 10), fill: '#b9a6c0' }], { b: 3, blur: 3 });
    xEyes(c, 0, -12, 9);
    dizzy(c, 0, -31);
    return;
  }
  const by = w ? -1.5 : 0;
  c.translate(0, by);
  // cils/pattes en brosse sous le corps
  c.strokeStyle = DARK;
  c.lineWidth = 2.2;
  c.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const x0 = -20 + i * 6.7;
    c.beginPath();
    c.moveTo(x0, -8);
    c.lineTo(x0 + (i + w) % 2 * 4 - 2, -1 - ((i + w) % 2) * 2.5);
    c.stroke();
  }
  // flagelle
  c.beginPath();
  c.moveTo(-27, -22);
  c.bezierCurveTo(-36, -28 + w * 4, -31, -38, -33, -46 + w * 4);
  c.strokeStyle = bodyCol;
  c.lineWidth = 2.6;
  c.stroke();
  const body = (x) => rrect(x, -28, -40, 56, 34, 17);
  cutGroup(c, [{ p: body, fill: bodyCol, line: DARK, lw: 2 }], { b: 3, blur: 3 });
  // taches (granules)
  c.fillStyle = '#c070c8';
  for (const [x, y, r] of [[-17, -17, 2.8], [18, -14, 2.4], [12, -33, 2.2], [-4, -9, 2]]) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  angryEyes(c, 2, -24, 9, 5, 1.5);
  // gueule en zigzag
  c.strokeStyle = '#fff';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-8, -13);
  for (let i = 0; i < 5; i++) c.lineTo(-8 + i * 4 + 2, i % 2 ? -13 : -9);
  c.stroke();
}

// Bulle de tampon : bulle bleue translucide à couronne de pointes
function bulleFrame(c, name) {
  c.translate(32, 32);
  if (name === 'pop') {
    c.strokeStyle = '#fff';
    c.fillStyle = '#9fdcf0';
    c.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      c.save();
      c.rotate(a);
      c.beginPath();
      c.moveTo(14, -4);
      c.lineTo(28, 0);
      c.lineTo(14, 4);
      c.closePath();
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.2;
      c.stroke();
      c.restore();
    }
    c.beginPath();
    star(c, 0, 0, 12, 5, 8);
    c.fillStyle = '#fff';
    c.fill();
    return;
  }
  const wob = name === 'float-1' ? 1.5 : 0;
  const spikes = (x) => {
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 + 0.15;
      const r0 = 20, r1 = 29 + (i % 2 ? wob : -wob) * 0.7;
      x.moveTo(Math.cos(a - 0.17) * r0, Math.sin(a - 0.17) * r0);
      x.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      x.lineTo(Math.cos(a + 0.17) * r0, Math.sin(a + 0.17) * r0);
      x.closePath();
    }
  };
  cutGroup(c, [
    { p: spikes, fill: '#173f66' },
    { p: (x) => circle(x, 0, 0, 21 + wob * 0.3), fill: '#4aa6dc', line: '#173f66', lw: 2.2 },
  ], { b: 2.8, blur: 3 });
  c.fillStyle = rad(c, -8, -9, 1, 9, [[0, 'rgba(255,255,255,0.9)'], [1, 'rgba(255,255,255,0)']]);
  c.beginPath();
  circle(c, -8, -9, 9);
  c.fill();
  angryEyes(c, 1, 0, 7.2, 4.6, 1.2);
  c.strokeStyle = '#173f66';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 15, 5, Math.PI * 1.15, Math.PI * 1.85);
  c.stroke();
}

// Virus : boule magenta à protéines en sucettes
function virusFrame(c, name) {
  c.translate(32, 32);
  if (name === 'pop') {
    c.fillStyle = '#d63f9a';
    c.strokeStyle = '#fff';
    c.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + 0.3;
      c.beginPath();
      c.arc(Math.cos(a) * 20, Math.sin(a) * 20, 6, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    c.beginPath();
    star(c, 0, 0, 12, 5, 7);
    c.fillStyle = '#fff';
    c.fill();
    return;
  }
  const wob = name === 'float-1' ? 1 : 0;
  const stalks = [];
  for (let i = 0; i < 9; i++) {
    const a = (i * 2 * Math.PI) / 9 + 0.2 + wob * 0.07;
    stalks.push(a);
  }
  const stems = (x) => {
    for (const a of stalks) {
      x.moveTo(Math.cos(a) * 15 - Math.sin(a) * 2, Math.sin(a) * 15 + Math.cos(a) * 2);
      x.lineTo(Math.cos(a) * 25 - Math.sin(a) * 2, Math.sin(a) * 25 + Math.cos(a) * 2);
      x.lineTo(Math.cos(a) * 25 + Math.sin(a) * 2, Math.sin(a) * 25 - Math.cos(a) * 2);
      x.lineTo(Math.cos(a) * 15 + Math.sin(a) * 2, Math.sin(a) * 15 - Math.cos(a) * 2);
      x.closePath();
    }
  };
  const heads = (x) => {
    for (const a of stalks) {
      x.moveTo(Math.cos(a) * 27 + 5, Math.sin(a) * 27);
      x.arc(Math.cos(a) * 27, Math.sin(a) * 27, 5, 0, Math.PI * 2);
    }
  };
  cutGroup(c, [
    { p: stems, fill: DARK },
    { p: heads, fill: '#ffb02e' },
    { p: (x) => circle(x, 0, 0, 18), fill: '#c8318f', line: DARK, lw: 2 },
  ], { b: 2.6, blur: 3 });
  c.fillStyle = 'rgba(255,255,255,0.3)';
  c.beginPath();
  c.arc(-6, -7, 6, 0, Math.PI * 2);
  c.fill();
  angryEyes(c, 1, 1, 6.2, 4.4, 1.2);
  c.strokeStyle = '#fff';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-6, 11);
  c.lineTo(-3, 8);
  c.lineTo(0, 11);
  c.lineTo(3, 8);
  c.lineTo(6, 11);
  c.stroke();
}

// Plasmide : anneau orangé à crans, marques de repère pour voir la rotation
function plasmideFrame(c, name) {
  const stun = name === 'stun';
  c.translate(36, 36);
  const body = stun ? '#b8c4cc' : '#e2842c';
  const ring = (x) => {
    x.moveTo(30, 0);
    x.arc(0, 0, 30, 0, Math.PI * 2);
    x.moveTo(14, 0);
    x.arc(0, 0, 14, 0, Math.PI * 2, true);
  };
  const teeth = (x) => {
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      x.moveTo(Math.cos(a - 0.14) * 28, Math.sin(a - 0.14) * 28);
      x.lineTo(Math.cos(a) * 35, Math.sin(a) * 35);
      x.lineTo(Math.cos(a + 0.14) * 28, Math.sin(a + 0.14) * 28);
      x.closePath();
    }
  };
  c.save();
  cutGroup(c, [{ p: teeth, fill: stun ? '#8da0aa' : DARK }, { p: ring, fill: body, line: DARK, lw: 2 }], { b: 2.8, blur: 3 });
  c.restore();
  // repères : un gros point blanc et une flèche
  c.beginPath();
  circle(c, 22, 0, 4);
  c.fillStyle = '#fff';
  c.fill();
  c.strokeStyle = DARK;
  c.lineWidth = 1.4;
  c.stroke();
  c.beginPath();
  c.moveTo(0, -22);
  c.lineTo(-5, -26);
  c.lineTo(0, -30);
  c.closePath();
  c.fillStyle = '#ffd966';
  c.fill();
  c.strokeStyle = DARK;
  c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.beginPath();
  c.arc(0, 0, 22, Math.PI * 1.05, Math.PI * 1.4);
  c.lineWidth = 3;
  c.strokeStyle = 'rgba(255,255,255,0.5)';
  c.stroke();
  if (stun) {
    c.beginPath();
    c.fillStyle = INK;
    c.font = 'bold 20px sans-serif';
    c.textAlign = 'center';
    c.fillText('z', -2, 6);
  }
}

// ---------------- Bande d'électrophorèse ----------------
function bandDraw(c) {
  const g = lin(c, 0, 4, 0, 28, [[0, '#ff9fbd'], [1, '#e56f95']]);
  cutGroup(c, [{ p: (x) => rrect(x, 5, 5, 118, 22, 8), fill: g, line: '#c24d77', lw: 1.4 }], { b: 3, blur: 3, sx: 1.5, sy: 2 });
  // puits et bandes migrées
  c.fillStyle = 'rgba(120,20,60,0.55)';
  for (let i = 0; i < 5; i++) c.fillRect(14 + i * 21, 9, 14, 3.2);
  c.fillStyle = 'rgba(255,255,255,0.55)';
  c.fillRect(10, 7, 108, 1.8);
  c.fillStyle = 'rgba(90,20,60,0.4)';
  for (let i = 0; i < 5; i++) {
    c.fillRect(14 + i * 21, 16 + (i % 2) * 2, 14, 2.4);
  }
  // flèches de migration
  c.strokeStyle = '#fff';
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(60, 21);
  c.lineTo(68, 21);
  c.moveTo(65, 18);
  c.lineTo(68, 21);
  c.lineTo(65, 24);
  c.stroke();
}

// ---------------- Plaque chauffante ----------------
function hotplateFrame(c, name) {
  const hot = name === 'hot', warm = name === 'warm';
  const top = hot ? '#ff6a3d' : warm ? '#ffb347' : '#9bb3bd';
  const side = hot ? '#8a1f1a' : warm ? '#8a5a2a' : '#4f6b78';
  cutGroup(c, [{ p: (x) => rrect(x, 3, 3, 58, 58, 8), fill: side }], { b: 2.4, blur: 2, sx: 1, sy: 1.5 });
  fillPath(c, (x) => rrect(x, 6, 6, 52, 30, 6), lin(c, 0, 6, 0, 36, [[0, mix(top, '#ffffff', 0.35)], [1, top]]), INK, 1.4);
  // spirales de chauffe
  c.strokeStyle = hot ? '#fff3c4' : warm ? '#fff0c4' : '#6d8794';
  c.lineWidth = 2.6;
  c.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.ellipse(32, 21, 7 + i * 7, 3 + i * 2.2, 0, 0, Math.PI * 2);
    c.stroke();
  }
  // voyant + marquage de danger (triangle ink) : non dépendant de la couleur
  c.fillStyle = hot ? '#fff' : warm ? '#ffe9a8' : '#cfe0e6';
  c.beginPath();
  poly(c, [[32, 40], [41, 56], [23, 56]]);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  c.stroke();
  c.fillStyle = INK;
  if (hot) {
    c.fillRect(31, 45, 2, 6);
    c.fillRect(31, 52.5, 2, 2);
  } else if (warm) {
    c.fillRect(31, 46, 2, 4);
    c.fillRect(31, 52.5, 2, 2);
  } else {
    c.fillRect(27, 52, 10, 2);
  }
  // vagues de chaleur (chaud) / voyants
  c.strokeStyle = '#fff';
  c.lineWidth = 2;
  if (hot || warm) {
    for (const x of [14, 50]) {
      c.beginPath();
      c.moveTo(x, 54);
      c.bezierCurveTo(x - 4, 50, x + 4, 46, x, 42);
      c.stroke();
    }
  }
  c.fillStyle = hot ? '#ff2a1a' : warm ? '#ffd23a' : '#58c2ff';
  c.beginPath();
  circle(c, 10, 55, 3);
  c.fill();
  c.strokeStyle = '#fff';
  c.lineWidth = 1;
  c.stroke();
}

// ---------------- Bloc fragile ----------------
function fragileDraw(c) {
  cutGroup(c, [{ p: (x) => rrect(x, 3, 3, 58, 58, 5), fill: '#c9955a', line: '#8a5e2f', lw: 1.5 }], { b: 2.4, blur: 2, sx: 1, sy: 1.5 });
  const r = mulberry32(77);
  // ondulations du carton
  c.strokeStyle = 'rgba(120,80,40,0.28)';
  c.lineWidth = 1;
  for (let y = 9; y < 60; y += 4) {
    c.beginPath();
    c.moveTo(5, y);
    c.lineTo(59, y);
    c.stroke();
  }
  // ruban adhésif
  c.fillStyle = 'rgba(240,215,150,0.9)';
  c.fillRect(26, 3, 12, 58);
  c.strokeStyle = 'rgba(130,100,50,0.4)';
  c.strokeRect(26, 3, 12, 58);
  // étiquette cônes
  fillPath(c, (x) => rrect(x, 8, 14, 16, 24, 2), '#fff', INK, 1.2);
  c.fillStyle = '#5aa6c8';
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    poly(c, [[10 + i * 4.5 - 0.5, 18], [10 + i * 4.5 + 3.5, 18], [10 + i * 4.5 + 1.5, 30]]);
    c.fill();
  }
  // fissures (indice de fragilité)
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(42, 3);
  c.lineTo(46, 14);
  c.lineTo(41, 22);
  c.lineTo(48, 32);
  c.moveTo(46, 14);
  c.lineTo(55, 17);
  c.moveTo(14, 61);
  c.lineTo(17, 52);
  c.lineTo(12, 47);
  c.stroke();
  // coins abîmés
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.fillRect(5, 5, 20, 2);
}

// ---------------- Éclats de verre ----------------
function spikesDraw(c) {
  const shards = [[2, 64, 12, 36, 22, 64], [14, 64, 26, 30, 38, 64], [30, 64, 42, 38, 52, 64], [44, 64, 53, 42, 62, 64]];
  cutGroup(c, shards.map(([a, b, x, y, d, e]) => ({ p: (k) => poly(k, [[a, b], [x, y], [d, e]]), fill: '#e8f9ff', line: INK, lw: 1.8 })), { b: 2, blur: 2, sx: 1, sy: 1.5 });
  // arêtes brillantes et pointes rouges
  for (const [a, b, x, y, d, e] of shards) {
    c.fillStyle = 'rgba(120,200,230,0.55)';
    c.beginPath();
    poly(c, [[x, y], [d, e], [(x + d) / 2 + 2, e]]);
    c.fill();
    c.fillStyle = DANGER;
    c.beginPath();
    poly(c, [[x - 2.2, y + 6], [x, y], [x + 2.2, y + 6]]);
    c.fill();
    c.strokeStyle = '#fff';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(a + 4, b - 3);
    c.lineTo(x - 1, y + 9);
    c.stroke();
  }
}

// ---------------- Boss : Thermocycleur fou ----------------
function thermoFrame(c, name) {
  const heat = name === 'heat', cold = name === 'cold', open = name === 'open', hurt = name === 'hurt', ko = name === 'ko';
  const body = heat ? '#c94a30' : cold ? '#7fb8d8' : '#f3efe4';
  const lidCol = heat ? '#7a2a22' : cold ? '#3d6f93' : PETROL;
  const trim = heat ? '#ff9a5a' : cold ? '#d8f3ff' : '#b7c9d0';
  c.translate(160, 282);
  if (ko) {
    c.rotate(-0.07);
    c.scale(1, 0.84);
  }
  if (hurt) {
    c.rotate(0.05);
    c.translate(4, 0);
  }
  // halo selon l'état
  if (heat) {
    c.fillStyle = rad(c, 0, -140, 40, 180, [[0, 'rgba(255,120,50,0.55)'], [1, 'rgba(255,120,50,0)']]);
    c.fillRect(-160, -282, 320, 288);
  } else if (cold) {
    c.fillStyle = rad(c, 0, -140, 40, 180, [[0, 'rgba(170,230,255,0.6)'], [1, 'rgba(170,230,255,0)']]);
    c.fillRect(-160, -282, 320, 288);
  }
  // pieds
  cutGroup(c, [-100, 100].map((x0) => ({ p: (x) => rrect(x, x0 - 24, -22, 48, 20, 7), fill: '#455a66' })), { b: 3.6 });
  // corps
  const bodyP = (x) => rrect(x, -112, -176, 224, 160, 20);
  // dessus visible (ouverture)
  const topP = (x) => { x.moveTo(-100, -176); x.lineTo(100, -176); x.lineTo(112, -238); x.lineTo(-112, -238); x.closePath(); };
  cutGroup(c, [
    { p: topP, fill: mix(body, '#9db4bd', 0.35) },
    { p: bodyP, fill: body, line: INK, lw: 2.5 },
  ], { b: 4.4, blur: 7, sx: 3, sy: 5 });
  // reflet/grain de plastique
  c.save();
  c.beginPath();
  bodyP(c);
  c.clip();
  c.fillStyle = lin(c, -112, -176, 112, -16, [[0, 'rgba(255,255,255,0.35)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(20,40,60,0.18)']]);
  c.fillRect(-112, -176, 224, 160);
  if (cold) {
    c.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 26; i++) {
      c.beginPath();
      c.arc(-110 + hash2(i, 1) * 220, -176 + hash2(i, 2) * 160, 2 + hash2(i, 3) * 5, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
  // ouverture : cavité et tubes
  if (open) {
    fillPath(c, (x) => rrect(x, -84, -232, 168, 40, 12), '#13303c', '#fff', 3);
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 2; j++) {
        const px = -70 + i * 20, py = -221 + j * 16;
        c.beginPath();
        c.arc(px, py, 6.2, 0, Math.PI * 2);
        c.fillStyle = (i + j) % 3 === 0 ? '#ffd23a' : '#5a7f90';
        c.fill();
        c.strokeStyle = '#fff';
        c.lineWidth = 1.4;
        c.stroke();
      }
    }
    c.fillStyle = rad(c, 0, -212, 4, 88, [[0, 'rgba(255,230,120,0.55)'], [1, 'rgba(255,230,120,0)']]);
    c.fillRect(-100, -236, 200, 56);
  }
  // panneau frontal / visage
  fillPath(c, (x) => rrect(x, -88, -158, 176, 86, 12), '#243b46', '#fff', 3);
  const led = heat ? '#ff5a2a' : cold ? '#78e6ff' : '#9cff5a';
  c.save();
  c.shadowColor = led;
  c.shadowBlur = 8;
  for (const s of [-1, 1]) {
    // yeux : barres lumineuses inclinées
    c.save();
    c.translate(s * 36, -124);
    c.rotate(s * -0.32);
    c.fillStyle = led;
    if (hurt || ko) {
      c.strokeStyle = led;
      c.lineWidth = 6;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-13, -11);
      c.lineTo(13, 11);
      c.moveTo(13, -11);
      c.lineTo(-13, 11);
      c.stroke();
    } else {
      c.beginPath();
      rrect(c, -22, -9, 44, 18, 5);
      c.fill();
      c.shadowBlur = 0;
      c.fillStyle = '#fff';
      c.fillRect(-4 + s * 5, -5, 9, 10);
    }
    c.restore();
  }
  c.restore();
  // sourcils fâchés
  c.strokeStyle = '#fff';
  c.lineWidth = 6;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-72, -148);
  c.lineTo(-18, -134);
  c.moveTo(72, -148);
  c.lineTo(18, -134);
  c.stroke();
  // bouche : grille à dents
  c.fillStyle = '#0d1d25';
  c.beginPath();
  c.moveTo(-60, -98);
  for (let i = 0; i < 9; i++) c.lineTo(-60 + i * 15 + 7.5, i % 2 ? -98 : -86);
  c.lineTo(60, -98);
  c.lineTo(60, -76);
  c.lineTo(-60, -76);
  c.closePath();
  c.fill();
  c.strokeStyle = led;
  c.lineWidth = 2;
  c.stroke();
  // voyants, bouton, écran de température
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.arc(-90 + i * 0, -60, 0, 0, 0);
  }
  fillPath(c, (x) => rrect(x, -92, -62, 64, 28, 6), '#10242d', '#fff', 2);
  c.fillStyle = led;
  c.font = 'bold 20px monospace';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(heat ? '95C' : cold ? '04C' : ko ? '--' : '72C', -60, -47);
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.arc(-8 + i * 22, -48, 6, 0, Math.PI * 2);
    c.fillStyle = [led, '#ffd23a', '#f28fad', '#fff'][i];
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 1.5;
    c.stroke();
  }
  c.fillStyle = trim;
  c.fillRect(-104, -30, 208, 6);
  // couvercle
  const lid = (x) => rrect(x, -118, -226, 236, 52, 18);
  if (open) {
    // couvercle relevé, vu par dessous, articulé à l'arrière
    cutGroup(c, [{ p: (x) => poly(x, [[-104, -244], [104, -244], [124, -282], [-124, -282]]), fill: mix(lidCol, '#ffffff', 0.25) }], { b: 4, blur: 5 });
    c.fillStyle = 'rgba(255,255,255,0.3)';
    c.fillRect(-90, -278, 180, 6);
    fillPath(c, (x) => rrect(x, -20, -272, 40, 10, 3), trim, INK, 1.5);
  } else {
    const ang = hurt ? -0.06 : ko ? 0.14 : 0;
    c.save();
    c.translate(0, -176);
    c.rotate(ang);
    c.translate(0, 176);
    if (ko) c.translate(14, 6);
    cutGroup(c, [{ p: lid, fill: lin(c, 0, -226, 0, -174, [[0, mix(lidCol, '#ffffff', 0.25)], [1, lidCol]]), line: INK, lw: 2.5 }], { b: 4.4, blur: 6, sx: 3, sy: 4 });
    c.fillStyle = 'rgba(255,255,255,0.28)';
    c.beginPath();
    rrect(c, -100, -218, 150, 8, 4);
    c.fill();
    fillPath(c, (x) => rrect(x, -34, -206, 68, 14, 5), trim, INK, 1.5);
    // voyants du couvercle
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(86 - i * 14, -200, 4, 0, Math.PI * 2);
      c.fillStyle = [led, '#ffd23a', '#ff5a5a'][i];
      c.fill();
      c.strokeStyle = '#fff';
      c.lineWidth = 1.2;
      c.stroke();
    }
    c.restore();
  }
  // effets d'état
  if (heat) {
    c.strokeStyle = 'rgba(255,255,255,0.8)';
    c.lineWidth = 6;
    c.lineCap = 'round';
    for (const x of [-70, 0, 70]) {
      c.beginPath();
      c.moveTo(x, -236);
      c.bezierCurveTo(x - 14, -250, x + 14, -262, x, -276);
      c.stroke();
    }
  }
  if (cold) {
    c.fillStyle = '#e8f9ff';
    c.strokeStyle = '#8fc6e0';
    c.lineWidth = 1.5;
    for (const x of [-96, -62, -20, 28, 70, 100]) {
      const h = 22 + hash2(x, 5) * 18;
      c.beginPath();
      poly(c, [[x - 6, -16], [x + 6, -16], [x, -16 + h]]);
      c.fill();
      c.stroke();
    }
    c.strokeStyle = '#fff';
    c.lineWidth = 2;
    for (const [x, y] of [[-124, -170], [124, -140]]) {
      c.beginPath();
      c.moveTo(x - 10, y);
      c.lineTo(x + 10, y);
      c.moveTo(x, y - 10);
      c.lineTo(x, y + 10);
      c.moveTo(x - 7, y - 7);
      c.lineTo(x + 7, y + 7);
      c.moveTo(x + 7, y - 7);
      c.lineTo(x - 7, y + 7);
      c.stroke();
    }
  }
  if (hurt) {
    c.fillStyle = GOLD;
    c.strokeStyle = '#fff';
    c.lineWidth = 2;
    for (const [x, y] of [[-110, -150], [104, -200], [120, -110]]) {
      c.beginPath();
      star(c, x, y, 12, 4.5, 5);
      c.fill();
      c.stroke();
    }
  }
  if (ko) {
    c.fillStyle = 'rgba(90,100,110,0.55)';
    for (const [x, y, r] of [[-30, -240, 18], [10, -266, 22], [-8, -288, 14]]) {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
  }
}

function thermoTubeDraw(c) {
  c.translate(20, 28);
  c.rotate(0);
  cutGroup(c, [
    { p: (x) => { x.moveTo(-9, -22); x.lineTo(9, -22); x.lineTo(9, 8); x.lineTo(0, 24); x.lineTo(-9, 8); x.closePath(); }, fill: '#e8f7fb', line: INK, lw: 1.8 },
    { p: (x) => rrect(x, -12, -26, 24, 9, 3), fill: '#e8368a', line: INK, lw: 1.6 },
  ], { b: 2.6, blur: 3 });
  fillPath(c, (x) => { x.moveTo(-7, -8); x.lineTo(7, -8); x.lineTo(7, 8); x.lineTo(0, 20); x.lineTo(-7, 8); x.closePath(); }, lin(c, 0, -8, 0, 20, [[0, '#ff9a3d'], [1, '#e5483b']]));
  c.fillStyle = '#fff';
  c.fillRect(-5, -6, 2, 12);
  // pointes d'alerte
  c.fillStyle = INK;
  c.beginPath();
  poly(c, [[14, -6], [20, 0], [14, 6]]);
  c.fill();
}

// ---------------- Particules ----------------
function fxFrame(c, name) {
  c.translate(12, 12);
  if (name.startsWith('confetti')) {
    const i = +name.slice(-1);
    const cols = ['#f28fad', '#8CC63F', '#f2b632', '#6fb7e6'];
    c.fillStyle = cols[i];
    c.strokeStyle = '#fff';
    c.lineWidth = 1.6;
    c.beginPath();
    if (i === 0) rrect(c, -7, -4, 14, 8, 1.5);
    else if (i === 1) poly(c, [[-7, 6], [0, -8], [7, 6]]);
    else if (i === 2) circle(c, 0, 0, 5.5);
    else star(c, 0, 0, 8, 3.5, 4);
    c.stroke();
    c.fill();
  } else if (name === 'dust') {
    c.fillStyle = rad(c, 0, 0, 1, 10, [[0, 'rgba(255,250,235,0.95)'], [1, 'rgba(255,250,235,0)']]);
    c.fillRect(-12, -12, 24, 24);
  } else if (name === 'spark') {
    c.beginPath();
    star(c, 0, 0, 10, 3, 4);
    c.fillStyle = '#ffe680';
    c.fill();
    c.strokeStyle = '#fff';
    c.lineWidth = 1.5;
    c.stroke();
  } else {
    c.fillStyle = rad(c, 0, 0, 2, 11, [[0, 'rgba(255,255,255,0.9)'], [0.6, 'rgba(235,245,250,0.6)'], [1, 'rgba(235,245,250,0)']]);
    c.fillRect(-12, -12, 24, 24);
  }
}

export function makeSprites(scene) {
  atlas(scene, 'coin', 48, 48, [0, 1, 2, 3, 4, 5].map((i) => 'coin-' + i), (c, n, i) => coinFrame(c, i), 0.4);
  atlas(scene, 'sample', 56, 72, ['sample-0', 'sample-1'], (c, n, i) => sampleFrame(c, i), 0.3);
  atlas(scene, 'zone', 128, 48, ['zone-0', 'zone-1'], (c, n, i) => zoneFrame(c, i), 0.15);
  atlas(scene, 'checkpoint', 64, 128, ['off', 'on'], checkpointFrame, 0.4);
  single(scene, 'goal', 128, 192, goalDraw, 0.45);
  single(scene, 'lamelle', 40, 16, lamelleDraw, 0.2);
  atlas(scene, 'heart', 48, 48, ['full', 'empty'], heartFrame, 0.3);
  atlas(scene, 'amorce', 72, 56, ['walk-0', 'walk-1', 'stun'], amorceFrame, 0.4);
  atlas(scene, 'bacterie', 72, 56, ['walk-0', 'walk-1', 'stun'], bacterieFrame, 0.4);
  atlas(scene, 'bulle', 64, 64, ['float-0', 'float-1', 'pop'], bulleFrame, 0.3);
  atlas(scene, 'virus', 64, 64, ['float-0', 'float-1', 'pop'], virusFrame, 0.3);
  atlas(scene, 'plasmide', 72, 72, ['roll', 'stun'], plasmideFrame, 0.4);
  single(scene, 'band', 128, 32, bandDraw, 0.45);
  atlas(scene, 'hotplate', 64, 64, ['cold', 'warm', 'hot'], hotplateFrame, 0.45);
  single(scene, 'fragile', 64, 64, fragileDraw, 0.6);
  single(scene, 'spikes', 64, 64, spikesDraw, 0.2);
  atlas(scene, 'thermo', 320, 288, ['idle', 'heat', 'cold', 'open', 'hurt', 'ko'], thermoFrame, 0.4);
  single(scene, 'thermo-tube', 40, 56, thermoTubeDraw, 0.3);
  atlas(scene, 'fx', 24, 24, ['confetti-0', 'confetti-1', 'confetti-2', 'confetti-3', 'dust', 'spark', 'steam'], fxFrame, 0);
}
