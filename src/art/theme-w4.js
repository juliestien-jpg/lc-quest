// Thème w4 : Laboratoire d'analyses. Automates, convoyeurs de tubes, centrifugeuses, lecteurs de codes-barres.
// Blanc clinique et gris, accents vert et violet. Les surfaces praticables sont gris moyen à dessus sombre :
// elles se détachent du décor blanc ; les ennemis (violet, noir et rouge) aussi.
import { mulberry32, hash2, cutGroup, rrect, circle, poly, lin, rad, mix, wrapX } from './util.js';

const P = {
  white: '#f3f6f8', grey: '#b9c3cb', greyMid: '#8e9ca8', greyDark: '#5a6874', graphite: '#2c3640', green: '#2fb67c', greenLight: '#9be8c4',
  violet: '#7a4fc8', violetLight: '#c9b3f2', red: '#e0483c',
};

// ---------- Terrain : armoires d'automates ----------
const J = 1.8;
function vj(i, j, s) {
  return [(hash2(i, j, s) - 0.5) * 2 * J, (hash2(i, j, s + 7) - 0.5) * 2 * J];
}

function cellPath(c, col, row, x, y) {
  const v = (dx, dy) => {
    const [jx, jy] = vj(col + dx, row + dy, 3);
    return [x + dx * 64 + jx, y + dy * 64 + jy];
  };
  const mt = (dy) => [x + 32, y + dy * 64 + vj(col, row + dy, 11)[1]];
  const ml = (dx) => [x + dx * 64 + vj(col + dx, row, 13)[0], y + 32];
  const pts = [v(0, 0), mt(0), v(1, 0), ml(1), v(1, 1), mt(1), v(0, 1), ml(0)];
  const cx = x + 32, cy = y + 32;
  pts.forEach((p, i) => {
    const dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy) || 1;
    const q = [p[0] + (dx / l) * 0.8, p[1] + (dy / l) * 0.8];
    i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]);
  });
  c.closePath();
}

function paintCell(c, col, row, nb) {
  const t = Math.min(nb.depth, 3) / 3;
  const base = mix(P.greyMid, P.greyDark, t);
  const h = (k) => hash2(col, row, k);
  c.fillStyle = base;
  c.fillRect(-4, -4, 72, 72);
  c.fillStyle = mix(base, '#ffffff', 0.12 + h(1) * 0.08);
  c.fillRect(-4, -4, 68, 30);
  c.strokeStyle = 'rgba(20,28,36,0.5)';
  c.lineWidth = 2;
  c.strokeRect(2, 2, 60, 60);
  // fentes d'aération
  c.fillStyle = 'rgba(20,28,36,0.45)';
  for (let i = 0; i < 4; i++) c.fillRect(12, 32 + i * 6, 40, 2.4);
  // voyants (vert, violet)
  c.fillStyle = h(2) > 0.5 ? P.green : P.violet;
  c.beginPath();
  c.arc(54, 12, 3.2, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.8)';
  c.beginPath();
  c.arc(53, 11, 1.1, 0, Math.PI * 2);
  c.fill();
  // autocollant code-barres (rare)
  if (nb.depth >= 1 && h(9) > 0.82) {
    c.fillStyle = '#fff';
    c.fillRect(10, 8, 28, 16);
    c.fillStyle = '#1a232b';
    for (let i = 0; i < 9; i++) c.fillRect(12 + i * 3, 10, i % 3 === 0 ? 2.2 : 1.1, 12);
  }
  // bande verte d'état
  if (nb.depth >= 1 && h(10) > 0.7) {
    c.fillStyle = P.green;
    c.fillRect(-4, 24, 72, 3);
  }
  if (!nb.l) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(-4, -4, 5, 72); }
  if (!nb.r) { c.fillStyle = 'rgba(10,16,22,0.3)'; c.fillRect(60, -4, 8, 72); }
  if (!nb.d) { c.fillStyle = 'rgba(10,16,22,0.3)'; c.fillRect(-4, 58, 72, 10); }
  // plan de travail : dessus graphite à filet vert (lisible de loin)
  if (!nb.u) {
    c.fillStyle = P.graphite;
    c.fillRect(-4, -6, 72, 16);
    c.fillStyle = P.green;
    c.fillRect(-4, 10, 72, 3.5);
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.fillRect(-4, -2, 72, 2.5);
    c.fillStyle = 'rgba(255,255,255,0.25)';
    for (let i = 0; i < 3; i++) c.fillRect(8 + i * 22, 4, 12, 2);
  }
}

// Plateforme '=' : plateau de tubes étiqueté d'un code-barres, liseré vert
function plank(c, x, y, w, seed) {
  const top = y + 3, h = 20;
  const path = (k) => rrect(k, x, top, w, h, 6);
  cutGroup(c, [{ p: path, fill: '#ffffff', line: P.greyDark, lw: 2 }], { b: 4.5, blur: 5, sx: 3, sy: 4 });
  c.save();
  c.beginPath();
  path(c);
  c.clip();
  c.fillStyle = P.greyDark;
  c.fillRect(x, top + h - 7, w, 8);
  c.fillStyle = P.green;
  c.fillRect(x, top + h - 9, w, 3);
  // code-barres imprimé
  c.fillStyle = '#1a232b';
  for (let px = x + 8; px < x + w - 8; px += 4 + Math.floor(hash2(Math.floor(px), seed, 5) * 4)) {
    c.fillRect(px, top + 3, 1.6 + hash2(Math.floor(px), seed, 6) * 1.8, 8);
  }
  c.fillStyle = P.violet;
  c.fillRect(x, top, 7, h);
  c.restore();
}

// ---------- Décor ----------
const PER = 2048;

function layerWall(c, W, H) {
  c.fillStyle = lin(c, 0, 0, 0, H, [[0, '#e4eaee'], [0.6, '#f2f5f7'], [1, '#e1e8ec']]);
  c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(110,130,145,0.18)';
  c.lineWidth = 2;
  for (let x = 0; x <= W; x += 96) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  for (let y = 0; y <= H; y += 96) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  for (let k = 0; k < 4; k++) {
    const x = 100 + k * 512;
    // dalle lumineuse au plafond
    c.fillStyle = rad(c, x + 110, 30, 6, 300, [[0, 'rgba(255,255,255,0.95)'], [1, 'rgba(255,255,255,0)']]);
    c.fillRect(x - 200, 0, 620, 340);
    cutGroup(c, [{ p: (p) => rrect(p, x, 14, 220, 24, 8), fill: '#ffffff', line: '#c5d0d8', lw: 2 }], { b: 3, blur: 4, sx: 1, sy: 2 });
    // fenêtre de séparation vitrée teintée de vert
    cutGroup(c, [{ p: (p) => rrect(p, x + 250, 150, 220, 200, 8), fill: '#cfeadf', line: '#8fb5a6', lw: 3 }], { b: 3, blur: 5, sx: 2, sy: 3 });
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.beginPath();
    poly(c, [[x + 270, 150], [x + 310, 150], [x + 260, 350], [x + 250, 350]]);
    c.fill();
    c.strokeStyle = '#8fb5a6';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x + 360, 150); c.lineTo(x + 360, 350);
    c.stroke();
    // panneau de couleur violet (zone)
    cutGroup(c, [{ p: (p) => rrect(p, x + 20, 110, 150, 46, 6), fill: P.violet }], { b: 2.4, blur: 3 });
    c.fillStyle = '#fff';
    c.font = 'bold 22px "Trebuchet MS", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('ANALYSES', x + 95, 134);
  }
  c.fillStyle = '#cfd9df';
  c.fillRect(0, 650, W, 70);
}

function automate(c, x, yb, w, h, seed) {
  cutGroup(c, [
    { p: (p) => rrect(p, x - w / 2, yb - h, w, h, 10), fill: '#dfe6eb', line: '#7e8d99', lw: 2 },
    { p: (p) => rrect(p, x - w / 2 - 4, yb - h - 8, w + 8, 14, 5), fill: '#aebac4' },
  ], { b: 2.8, blur: 4, sx: 2, sy: 3 });
  // écran
  c.fillStyle = '#16212a';
  rrect(c, x - w / 2 + 14, yb - h + 18, w * 0.5, h * 0.3, 5);
  c.fill();
  c.fillStyle = P.green;
  for (let i = 0; i < 5; i++) c.fillRect(x - w / 2 + 22, yb - h + 28 + i * 9, 10 + hash2(i, seed, 3) * (w * 0.3 - 10), 4);
  // trappe d'échantillons et voyants
  c.fillStyle = '#8fa0ad';
  rrect(c, x - w / 2 + 14, yb - h * 0.45, w - 28, h * 0.25, 5);
  c.fill();
  c.fillStyle = 'rgba(20,30,40,0.5)';
  c.fillRect(x - w / 2 + 22, yb - h * 0.4, w - 44, h * 0.15);
  c.fillStyle = P.violet;
  c.beginPath();
  c.arc(x + w / 2 - 16, yb - h + 26, 5, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = P.green;
  c.beginPath();
  c.arc(x + w / 2 - 16, yb - h + 42, 5, 0, Math.PI * 2);
  c.fill();
}

function centrifuge(c, x, yb, s) {
  const w = 130 * s, h = 100 * s;
  cutGroup(c, [
    { p: (p) => rrect(p, x - w / 2, yb - h, w, h, 14 * s), fill: '#e8edf1', line: '#7e8d99', lw: 2 },
    { p: (p) => rrect(p, x - w * 0.42, yb - h - 22 * s, w * 0.84, 28 * s, 12 * s), fill: '#bfcad3', line: '#7e8d99', lw: 2 },
  ], { b: 2.8, blur: 4, sx: 2, sy: 3 });
  c.fillStyle = '#1c2933';
  c.beginPath();
  c.arc(x, yb - h * 0.5, 30 * s, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = P.violetLight;
  c.lineWidth = 3;
  c.stroke();
  c.fillStyle = P.violet;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    c.beginPath();
    c.arc(x + Math.cos(a) * 20 * s, yb - h * 0.5 + Math.sin(a) * 20 * s, 4.5 * s, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = P.green;
  c.fillRect(x - w / 2 + 10 * s, yb - 14 * s, 26 * s, 5 * s);
}

function layerMachines(c) {
  const r = mulberry32(111);
  for (let i = 0; i < 6; i++) {
    const x = 120 + i * 340 + r() * 40;
    const k = i % 3;
    wrapX(c, x - 100, 200, PER, (ox) => {
      const cx = ox + 100;
      if (k === 1) centrifuge(c, cx, 610, 1.5);
      else automate(c, cx, 610, 160 + Math.floor(r() * 3) * 20, 250 + Math.floor(r() * 3) * 30, i);
    });
  }
}

function tubeRack(c, x, y, n, r) {
  cutGroup(c, [{ p: (p) => rrect(p, x, y, n * 15 + 6, 12, 3), fill: '#9fb0bd' }], { b: 2, blur: 2, sx: 1, sy: 2 });
  const caps = [P.violet, P.green, '#ffffff', '#e0483c', '#f2b632'];
  for (let i = 0; i < n; i++) {
    const cx = x + 10 + i * 15;
    cutGroup(c, [
      { p: (p) => rrect(p, cx - 4.5, y - 34, 9, 40, 4), fill: 'rgba(235,245,250,0.95)', line: '#7e8d99', lw: 1.2 },
      { p: (p) => rrect(p, cx - 5.5, y - 38, 11, 9, 3), fill: caps[Math.floor(r() * caps.length)] },
    ], { b: 1.6, blur: 2, sx: 1, sy: 1.5 });
  }
}

function layerBelt(c) {
  const r = mulberry32(222);
  // convoyeur de tubes sur toute la largeur
  cutGroup(c, [{ p: (p) => rrect(p, -10, 590, PER + 20, 26, 6), fill: '#6e7d89' }], { b: 3, blur: 5, sx: 0, sy: 3 });
  c.fillStyle = '#2c3640';
  c.fillRect(0, 596, PER, 14);
  c.fillStyle = P.green;
  for (let x = 0; x < PER; x += 32) c.fillRect(x, 600, 14, 3);
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 220 + r() * 50;
    wrapX(c, x - 20, 150, PER, (ox) => tubeRack(c, ox, 588, 5 + Math.floor(r() * 3), r));
  }
  // pieds du convoyeur
  c.fillStyle = '#8c9aa5';
  for (let x = 40; x < PER; x += 256) c.fillRect(x, 616, 12, 104);
  // lecteurs de codes-barres : portique et rayon fixe
  for (let i = 0; i < 4; i++) {
    const x = 200 + i * 500;
    wrapX(c, x - 90, 180, PER, (ox) => {
      cutGroup(c, [
        { p: (p) => rrect(p, ox, 440, 14, 150, 3), fill: '#6e7d89' },
        { p: (p) => rrect(p, ox + 120, 440, 14, 150, 3), fill: '#6e7d89' },
        { p: (p) => rrect(p, ox - 6, 424, 146, 24, 6), fill: '#4b5964' },
      ], { b: 2.4, blur: 3, sx: 1.5, sy: 2 });
      c.fillStyle = 'rgba(224,72,60,0.35)';
      c.beginPath();
      poly(c, [[ox + 14, 448], [ox + 120, 448], [ox + 130, 588], [ox + 4, 588]]);
      c.fill();
      c.fillStyle = P.red;
      c.fillRect(ox + 10, 500, 114, 2.4);
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(ox + 124, 436, 3.4, 0, Math.PI * 2);
      c.fill();
    });
  }
}

function layerNear(c) {
  const r = mulberry32(333);
  c.globalAlpha = 0.5;
  for (let i = 0; i < 9; i++) {
    const x = r() * PER, y = 80 + r() * 560, rr = 14 + r() * 36;
    wrapX(c, x - rr, rr * 2, PER, (ox) => {
      c.fillStyle = rad(c, ox + rr, y, 1, rr, [[0, 'rgba(255,255,255,0.7)'], [0.8, 'rgba(155,232,196,0.3)'], [1, 'rgba(155,232,196,0)']]);
      c.beginPath();
      c.arc(ox + rr, y, rr, 0, Math.PI * 2);
      c.fill();
    });
  }
  c.globalAlpha = 0.9;
  // câbles de convoyeur pendus
  for (let i = 0; i < 4; i++) {
    const x = 160 + i * 512 + r() * 60, len = 120 + r() * 140;
    wrapX(c, x - 30, 90, PER, (ox) => {
      c.strokeStyle = '#51606c';
      c.lineWidth = 6;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(ox, -10);
      c.bezierCurveTo(ox, len * 0.5, ox + 40, len * 0.4, ox + 36, len);
      c.stroke();
      c.strokeStyle = P.green;
      c.lineWidth = 2;
      c.stroke();
      cutGroup(c, [{ p: (p) => rrect(p, ox + 26, len - 2, 20, 16, 4), fill: P.violet }], { b: 1.8, blur: 2 });
    });
  }
  c.globalAlpha = 1;
}

export const w4 = {
  id: 'w4',
  palette: P,
  terrain: { border: 5, junction: 0, cellPath, paintCell, plank, grain: 0.5 },
  background: [
    { factor: 0.05, draw: layerWall },
    { factor: 0.14, draw: layerMachines },
    { factor: 0.28, draw: layerBelt },
    { factor: 0.5, draw: layerNear },
  ],
};
