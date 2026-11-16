// Le Grand Désordre : dessin partagé par le boss (world-w7.js, 320x288, origine 0.5,0.5) et la planche de fin (ending.js).
// Même personnage que le portrait `desordre` de ui.js (pile de feuilles, post-it, tableur-visage aux yeux globuleux, bras en
// bandes de papier), mais organisé pour le combat : le « cœur » de la pile est en bas (zone vulnérable des 140 px du bas).
import { INK, cutGroup, rrect, circle, rad, star, heartPath } from './util.js';

const SHEET_LINES = 'rgba(30,52,64,0.45)';

function sheet(c, x, y, w, h, a, col, o = {}) {
  cutGroup(c, [{ p: (k) => { k.save(); k.translate(x, y); k.rotate(a); rrect(k, -w / 2, -h / 2, w, h, 3); k.restore(); }, fill: col, line: o.line, lw: 1.4 }], { b: 3, blur: 4 });
  if (o.lines === false) return;
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.strokeStyle = o.lc || SHEET_LINES;
  c.lineWidth = 1.4;
  for (let j = 0; j < (o.n || 4); j++) {
    c.beginPath();
    c.moveTo(-w / 2 + 8, -h / 2 + 10 + j * ((h - 18) / (o.n || 4)));
    c.lineTo(w / 2 - 8 - (j % 2) * 10, -h / 2 + 10 + j * ((h - 18) / (o.n || 4)));
    c.stroke();
  }
  c.restore();
}

function postit(c, x, y, s, a, col) {
  sheet(c, x, y, s, s, a, col, { n: 2 });
}

function sheetGrid(c, x, y, w, h, a, head) {
  sheet(c, x, y, w, h, a, '#fbfdf7', { lines: false });
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.beginPath();
  rrect(c, -w / 2, -h / 2, w, h, 3);
  c.clip();
  c.fillStyle = head;
  c.fillRect(-w / 2, -h / 2, w, 12);
  c.strokeStyle = 'rgba(30,95,116,0.35)';
  c.lineWidth = 1;
  for (let i = -w / 2 + w / 4; i < w / 2; i += w / 4) { c.beginPath(); c.moveTo(i, -h / 2); c.lineTo(i, h / 2); c.stroke(); }
  for (let j = -h / 2 + 12; j < h / 2; j += 12) { c.beginPath(); c.moveTo(-w / 2, j); c.lineTo(w / 2, j); c.stroke(); }
  c.fillStyle = 'rgba(229,72,59,0.65)';
  c.fillRect(-w / 2 + w / 4, -h / 2 + 24, w / 4, 12);
  c.fillStyle = 'rgba(242,182,50,0.7)';
  c.fillRect(w / 4 - w / 8, h / 4 - 6, w / 4, 12);
  c.restore();
}

// Le cœur de la pile : orbe de papier rouge-rose lumineux
function heart(c, x, y, glow) {
  c.save();
  c.fillStyle = rad(c, x, y, 6, 120, [[0, 'rgba(255,250,200,0.95)'], [0.4, 'rgba(255,200,80,0.5)'], [1, 'rgba(255,200,80,0)']]);
  c.fillRect(x - 130, y - 130, 260, 260);
  c.strokeStyle = 'rgba(255,240,170,0.9)';
  c.lineWidth = 3;
  c.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    c.beginPath();
    c.moveTo(x + Math.cos(a) * 52, y + Math.sin(a) * 50);
    c.lineTo(x + Math.cos(a) * (i % 2 ? 66 : 78), y + Math.sin(a) * (i % 2 ? 63 : 74));
    c.stroke();
  }
  c.restore();
  cutGroup(c, [{ p: (k) => circle(k, x, y, 52), fill: "#fff6c8", line: '#e0a020', lw: 2.4 }], { b: 3.6, blur: 5 });
  c.fillStyle = rad(c, x, y, 2, 44, [[0, '#ffffff'], [1, 'rgba(255,230,120,0.2)']]);
  c.beginPath(); c.arc(x, y, 48, 0, Math.PI * 2); c.fill();
  cutGroup(c, [{ p: (k) => heartPath(k, x, y + 2, 29), fill: '#ff4f7a', line: '#a3204a', lw: 2 }], { b: 2.6, blur: 3 });
  c.fillStyle = 'rgba(255,255,255,0.7)';
  c.beginPath(); c.ellipse(x - 14, y - 12, 8, 4, -0.6, 0, Math.PI * 2); c.fill();
  // étoiles
  for (const [dx, dy, r] of [[-70, -40, 9], [72, -34, 8], [-52, 44, 6], [58, 46, 7]]) {
    c.beginPath(); star(c, x + dx, y + dy, r, r * 0.38, 4); c.fillStyle = '#fff6a0'; c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke();
  }
}

// Visage : le tableur central (portrait, ×1.06). mood : idle | charge | open | hurt | ko
function face(c, x, y, mood) {
  c.save();
  c.translate(x, y);
  c.scale(1.06, 1.06);
  cutGroup(c, [{ p: (k) => rrect(k, -62, -50, 124, 112, 6), fill: '#fbfdf7' }], { b: 3.4, blur: 5 });
  c.save();
  c.beginPath();
  rrect(c, -62, -50, 124, 112, 6);
  c.clip();
  c.fillStyle = mood === 'ko' ? '#7a9a86' : '#3d8e5a';
  c.fillRect(-62, -50, 124, 16);
  c.strokeStyle = 'rgba(30,95,116,0.35)';
  c.lineWidth = 1;
  for (let i = -62; i <= 62; i += 20.6) { c.beginPath(); c.moveTo(i, -50); c.lineTo(i, 62); c.stroke(); }
  for (let j = -34; j <= 62; j += 16) { c.beginPath(); c.moveTo(-62, j); c.lineTo(62, j); c.stroke(); }
  c.fillStyle = 'rgba(229,72,59,0.7)';
  c.fillRect(-41, 14, 20.6, 16);
  c.fillRect(20, -2, 20.6, 16);
  c.fillStyle = 'rgba(242,182,50,0.7)';
  c.fillRect(-62, 30, 20.6, 16);
  if (mood === 'charge') { c.fillStyle = 'rgba(229,72,59,0.3)'; c.fillRect(-62, -34, 124, 96); }
  c.restore();
  const ex = [-26, 26];
  ex.forEach((px, i) => {
    const s = i ? -1 : 1;
    if (mood === 'hurt' || mood === 'ko') {
      c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(px - 9, -19); c.lineTo(px + 9, -1); c.moveTo(px + 9, -19); c.lineTo(px - 9, -1); c.stroke();
      return;
    }
    const r = mood === 'open' ? 18 : 17;
    c.beginPath(); c.arc(px, -10, r, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill();
    c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke();
    const dx = mood === 'charge' ? -s * 4 : mood === 'open' ? 0 : s * 3;
    const pr = mood === 'open' ? 4.6 : mood === 'charge' ? 8 : 7;
    c.beginPath(); c.arc(px + dx, mood === 'open' ? -8 : -6, pr, 0, Math.PI * 2);
    c.fillStyle = mood === 'charge' ? '#b3261e' : INK; c.fill();
  });
  c.strokeStyle = INK; c.lineWidth = 4.4; c.lineCap = 'round';
  c.beginPath();
  if (mood === 'charge') { c.moveTo(-50, -42); c.lineTo(-12, -22); c.moveTo(50, -42); c.lineTo(12, -22); }
  else if (mood === 'open') { c.moveTo(-46, -40); c.lineTo(-14, -34); c.moveTo(46, -40); c.lineTo(14, -34); }
  else if (mood === 'hurt' || mood === 'ko') { c.moveTo(-46, -30); c.lineTo(-14, -34); c.moveTo(46, -30); c.lineTo(14, -34); }
  else { c.moveTo(-46, -34); c.lineTo(-14, -26); c.moveTo(46, -34); c.lineTo(14, -26); }
  c.stroke();
  // bouche
  c.beginPath();
  if (mood === 'open') { c.ellipse(0, 36, 11, 12, 0, 0, Math.PI * 2); }
  else if (mood === 'hurt') { c.moveTo(-28, 34); c.lineTo(-14, 28); c.lineTo(0, 34); c.lineTo(14, 28); c.lineTo(28, 34); }
  else if (mood === 'ko') { c.moveTo(-26, 30); c.quadraticCurveTo(0, 24, 26, 30); c.quadraticCurveTo(0, 50, -26, 30); }
  else if (mood === 'charge') { c.moveTo(-36, 18); c.quadraticCurveTo(0, 70, 36, 18); c.quadraticCurveTo(0, 30, -36, 18); }
  else { c.moveTo(-34, 24); c.quadraticCurveTo(0, 62, 34, 24); c.quadraticCurveTo(0, 34, -34, 24); }
  if (mood !== 'hurt') { c.fillStyle = '#6b1f3a'; c.fill(); }
  c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke();
  if (mood === 'idle' || mood === 'charge') {
    c.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) c.fillRect(-18 + i * 11, mood === 'charge' ? 24 : 26 + Math.abs(i - 1.5) * -1.2, 8, 6);
  }
  if (mood === 'idle' || mood === 'ko') {
    c.fillStyle = '#f2698a';
    c.beginPath(); c.ellipse(mood === 'ko' ? 14 : 4, mood === 'ko' ? 44 : 44, 9, 6, 0, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

function arm(c, side, x, y, hx, hy, bend) {
  cutGroup(c, [
    { p: (k) => { k.moveTo(x, y); k.quadraticCurveTo(x + side * bend, y + 2, hx, hy + 8); }, fill: '#fff', stroke: 9 },
    { p: (k) => circle(k, hx, hy, 9), fill: '#ffe66d' },
  ], { b: 3, blur: 3 });
}

/**
 * Dessine le Grand Désordre dans un cadre de 320x288 (origine en haut à gauche du cadre).
 * name : idle | charge | open | hurt | ko
 */
export function drawDesordreFrame(c, name) {
  const open = name === 'open', charge = name === 'charge', hurt = name === 'hurt', ko = name === 'ko';
  c.save();
  if (hurt) { c.translate(160, 144); c.rotate(0.06); c.translate(-160 + 4, -144); }
  if (ko) { c.translate(160, 286); c.scale(1, 0.82); c.rotate(-0.05); c.translate(-160, -286); }
  if (charge) {
    c.fillStyle = rad(c, 160, 150, 20, 170, [[0, 'rgba(255,90,60,0.35)'], [1, 'rgba(255,90,60,0)']]);
    c.fillRect(0, 0, 320, 288);
  }
  // pile du fond
  sheet(c, 92, 190, 104, 128, -0.34, '#fffdf4');
  sheet(c, 228, 188, 104, 128, 0.4, '#f4f1e6');
  sheetGrid(c, 64, 226, 88, 74, 0.28, '#3d8e5a');
  sheetGrid(c, 258, 230, 88, 74, -0.3, '#e0a020');
  postit(c, 36, 190, 40, -0.3, '#ffe66d');
  postit(c, 286, 196, 40, 0.35, '#f28fad');
  // cœur (visible quand la pile est ouverte)
  if (open) heart(c, 160, 218);
  // volets du bas
  if (open) {
    sheet(c, 96, 238, 82, 62, -0.75, '#ffffff', { n: 3 });
    sheet(c, 224, 238, 82, 62, 0.75, '#fffdf4', { n: 3 });
    postit(c, 112, 262, 30, 0.5, '#9fd8f2');
    postit(c, 208, 264, 30, -0.4, '#b8f08a');
  } else {
    sheet(c, 160, 232, 150, 78, ko ? 0.1 : 0.02, '#ffffff', { n: 4 });
    sheet(c, 120, 258, 74, 44, -0.12, '#f4f1e6', { n: 3 });
    sheet(c, 204, 258, 74, 44, 0.14, '#fffdf4', { n: 3 });
    postit(c, 160, 222, 34, ko ? 0.3 : -0.12, '#b8f08a');
    postit(c, 112, 236, 30, 0.2, '#9fd8f2');
  }
  // post-it autour de la tête
  postit(c, 64, 70, 40, -0.3, '#ffe66d');
  postit(c, 256, 74, 40, 0.35, '#f28fad');
  postit(c, 106, 28, 36, 0.2, '#b8f08a');
  postit(c, 218, 26, 36, -0.25, '#9fd8f2');
  // tableur-visage
  face(c, 160, 90, name === 'idle' ? 'idle' : name);
  // bras en bandes de papier
  const up = charge ? 1 : 0, down = ko ? 1 : 0;
  arm(c, -1, 98, 108, 52 - up * 6, 112 - 56 - up * 20 + down * 90, 34);
  arm(c, 1, 222, 108, 268 + up * 6, 112 - 56 - up * 20 + down * 90, 34);
  // trombone
  c.strokeStyle = '#8a97a0';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(196, 30); c.lineTo(196, 8); c.arc(204, 8, 8, Math.PI, 0); c.lineTo(212, 32);
  c.stroke();
  // feuilles qui volent à l'approche de l'attaque
  if (charge) {
    for (const [x, y, a, col] of [[22, 120, -0.6, '#fff'], [300, 130, 0.7, '#ffe66d'], [30, 60, 0.5, '#f28fad'], [296, 56, -0.4, '#b8f08a'], [160, 8, 0.2, '#fff']]) sheet(c, x, y, 26, 32, a, col, { n: 3 });
    // lampe du scanner sous le visage
    c.fillStyle = 'rgba(80,255,210,0.95)';
    c.beginPath(); rrect(c, 108, 152, 104, 7, 3.5); c.fill();
    c.fillStyle = rad(c, 160, 156, 4, 70, [[0, 'rgba(80,255,210,0.5)'], [1, 'rgba(80,255,210,0)']]);
    c.fillRect(80, 140, 160, 36);
  }
  if (hurt) {
    for (const [x, y, r] of [[34, 40, 9], [292, 30, 8], [160, 6, 7]]) {
      c.beginPath(); star(c, x, y, r, r * 0.4, 4); c.fillStyle = '#ffd23a'; c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.stroke();
    }
  }
  if (ko) {
    for (const [x, y, a, col] of [[30, 270, 0.9, '#fff'], [292, 268, -0.8, '#ffe66d'], [150, 276, 0.3, '#f28fad'], [210, 272, -0.2, '#fff']]) sheet(c, x, y, 40, 28, a, col, { n: 2 });
  }
  c.restore();
}

