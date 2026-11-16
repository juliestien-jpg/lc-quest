// Monde 6 « Serre & aquariums » (serres, bacs de culture, aquariums, plantes en pots, vitres embuées ; verts, turquoise,
// terre cuite), chargé à la demande par ensureWorldArt (D12).
// Contenu : thèmes w6 et micro-w6, ennemis puceron / poisson / escargot, boss plante, plante-proj, plante-wave.
import {
  DARK, angryEyes, xEyes, dizzy, jitterCellPath, roundCellPath, popBurst, hurtStars, puffs, bossEyes,
  mulberry32, hash2, cutGroup, rrect, circle, ellipse, poly, lin, rad, star, alpha, mix,
} from './w567-common.js';
import { atlas, single, wrapX } from './util.js';

const P = {
  leaf: '#3f9a4a', leafDeep: '#25693a', leafLt: '#8fd36a', mint: '#c3ece2', mintLt: '#e6f8f0', turq: '#2fb5b0', turqDeep: '#1b7c85',
  clay: '#c8643a', clayDeep: '#97441f', clayLt: '#e08a58', soil: '#4a3326', moss: '#79cc54', glass: '#d3f2ee', cream: '#f6efdf',
  amber: '#e8b24a', teal: '#0c3a32',
};

// ======================= Thème w6 : terrain =======================
const cellPath = jitterCellPath(2.2, 33);

function paintCell(c, col, row, nb) {
  const h = (k) => hash2(col, row, k);
  const t = Math.min(nb.depth, 3) / 3;
  c.fillStyle = mix(P.clay, P.clayDeep, t * 0.7);
  c.fillRect(-4, -4, 72, 72);
  // briques de terre cuite en appareil décalé
  c.strokeStyle = 'rgba(80,30,10,0.38)';
  c.lineWidth = 2;
  c.beginPath();
  for (let y = 0; y <= 64; y += 32) { c.moveTo(-4, y); c.lineTo(68, y); }
  const off = (row % 2) * 32;
  for (let x = off - 32; x <= 70; x += 64) { c.moveTo(x, 0); c.lineTo(x, 32); c.moveTo(x + 32, 32); c.lineTo(x + 32, 64); }
  c.stroke();
  c.fillStyle = 'rgba(255,220,180,0.22)';
  for (const y of [2, 34]) c.fillRect(-4, y, 72, 2.5);
  // grains de terre, petits cailloux et fissures
  for (let i = 0; i < 6; i++) {
    c.fillStyle = h(10 + i) > 0.5 ? 'rgba(70,25,5,0.35)' : 'rgba(255,225,190,0.35)';
    c.beginPath(); c.arc(4 + h(20 + i) * 56, 4 + h(30 + i) * 56, 1.2 + h(40 + i) * 1.6, 0, Math.PI * 2); c.fill();
  }
  if (nb.depth >= 1 && h(5) > 0.7) { // racine fine qui traverse la brique
    c.strokeStyle = 'rgba(245,235,200,0.75)'; c.lineWidth = 2.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-2, 20 + h(6) * 24); c.bezierCurveTo(20, 10 + h(7) * 40, 40, 40 + h(8) * 14, 66, 24 + h(9) * 20); c.stroke();
  }
  if (!nb.l) { c.fillStyle = 'rgba(255,235,210,0.25)'; c.fillRect(-4, -4, 5, 72); }
  if (!nb.r) { c.fillStyle = 'rgba(60,20,5,0.3)'; c.fillRect(60, -4, 8, 72); }
  if (!nb.d) { c.fillStyle = 'rgba(60,20,5,0.3)'; c.fillRect(-4, 58, 72, 10); }
  // dessus praticable : tapis de mousse verte à bord en festons et petites pousses
  if (!nb.u) {
    c.fillStyle = P.soil;
    c.fillRect(-4, -6, 72, 16);
    c.fillStyle = P.moss;
    c.beginPath();
    c.moveTo(-4, -6);
    c.lineTo(68, -6);
    c.lineTo(68, 10);
    for (let x = 68; x >= -4; x -= 8) c.quadraticCurveTo(x - 4, 16 + h(Math.floor(x)) * 5, x - 8, 10);
    c.closePath();
    c.fill();
    c.fillStyle = '#b5ec7e';
    c.fillRect(-4, -6, 72, 4);
    c.fillStyle = P.leafDeep;
    for (let x = 6; x < 64; x += 14) {
      c.beginPath();
      c.moveTo(x - 3, -4); c.quadraticCurveTo(x - 1, -9 - h(60 + x) * 2, x + 1, -4); c.closePath();
      c.fill();
    }
    c.fillStyle = 'rgba(30,90,30,0.35)';
    c.fillRect(-4, 8, 72, 2);
  }
}

// '=' : tablette de serre en verre turquoise sur cadre blanc
function plank(c, x, y, w, seed) {
  const top = y + 3, hh = 22;
  const edge = (xx, yy, k) => [xx, yy + (hash2(Math.floor(xx / 16), seed, k) - 0.5) * 1.6];
  const path = (k) => {
    for (let px = 0; px <= w; px += 16) { const p = edge(x + px, top, 1); px ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1]); }
    for (let px = w; px >= 0; px -= 16) { const p = edge(x + px, top + hh, 2); k.lineTo(p[0], p[1]); }
    k.closePath();
  };
  cutGroup(c, [{ p: path, fill: '#a5e6dd', line: P.turqDeep, lw: 2 }], { b: 4.5, blur: 5, sx: 3, sy: 4 });
  c.save();
  c.beginPath(); path(c); c.clip();
  c.fillStyle = '#5cc9c1'; c.fillRect(x - 2, top + 12, w + 4, 14);
  c.fillStyle = 'rgba(255,255,255,0.8)'; c.fillRect(x - 2, top + 1, w + 4, 4);
  for (let px = 10, i = 0; px < w - 4; px += 18, i++) { // bulles dans le verre
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.4;
    c.beginPath(); c.arc(x + px, top + 10 + (i % 2) * 3, 2.4 + (i % 3), 0, Math.PI * 2); c.stroke();
  }
  c.fillStyle = P.leaf; c.fillRect(x - 2, top + 18, w + 4, 2.4);
  c.fillStyle = '#fff';
  c.fillRect(x - 2, top + hh - 3, w + 4, 3);
  c.restore();
}

// ======================= Thème w6 : décor =======================
const PER = 2048;

function leaf(c, x, y, len, ang, wid, col, vein) {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(len * 0.25, -wid, len * 0.75, -wid * 0.8, len, 0);
  c.bezierCurveTo(len * 0.75, wid * 0.8, len * 0.25, wid, 0, 0);
  c.closePath();
  c.fillStyle = col;
  c.fill();
  if (vein) {
    c.strokeStyle = vein; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(len * 0.05, 0); c.lineTo(len * 0.92, 0); c.stroke();
  }
  c.restore();
}

function layerGlass(c, W, H) {
  c.fillStyle = lin(c, 0, 0, 0, H, [[0, '#a9e0d6'], [0.55, '#d8f3ea'], [1, '#bfe6d8']]);
  c.fillRect(0, 0, W, H);
  // buée : grosses taches claires
  const r = mulberry32(61);
  for (let i = 0; i < 18; i++) {
    const x = r() * PER, y = r() * 600, rr = 60 + r() * 110;
    wrapX(c, x - rr, rr * 2, PER, (ox) => {
      c.fillStyle = rad(c, ox + rr, y, 0, rr, [[0, 'rgba(255,255,255,0.4)'], [1, 'rgba(255,255,255,0)']]);
      c.fillRect(ox, y - rr, rr * 2, rr * 2);
    });
  }
  // grands cadres de verrière
  c.strokeStyle = 'rgba(255,255,255,0.85)';
  c.lineWidth = 8;
  for (let x = 0; x <= W; x += 256) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  c.lineWidth = 5;
  for (const y of [180, 380]) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  c.strokeStyle = 'rgba(40,120,110,0.12)';
  c.lineWidth = 3;
  for (let x = 128; x <= W; x += 256) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  // gouttes sur la vitre
  for (let i = 0; i < 60; i++) {
    const x = r() * PER, y = r() * 640;
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.beginPath(); c.ellipse(x, y, 2.4, 4, 0, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = '#7fb89b';
  c.fillRect(0, 650, W, 70);
}

function tank(c, x, yb, w, h, a, seed) {
  c.save();
  c.globalAlpha = a;
  cutGroup(c, [{ p: (p) => rrect(p, x - w / 2, yb - h, w, h, 8), fill: '#e8fbf7' }], { b: 3, blur: 5, sx: 2, sy: 3 });
  c.beginPath(); rrect(c, x - w / 2 + 6, yb - h + 12, w - 12, h - 18, 5);
  c.fillStyle = lin(c, 0, yb - h, 0, yb, [[0, '#7fe0d8'], [1, '#2fb5b0']]);
  c.fill();
  c.save(); c.beginPath(); rrect(c, x - w / 2 + 6, yb - h + 12, w - 12, h - 18, 5); c.clip();
  for (let i = 0; i < 5; i++) { // algues
    const ax = x - w / 2 + 16 + i * ((w - 32) / 4);
    c.strokeStyle = i % 2 ? '#2f9a58' : '#46b96a'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(ax, yb - 6);
    c.bezierCurveTo(ax - 10, yb - h * 0.3, ax + 12, yb - h * 0.5, ax, yb - h * 0.7 + hash2(seed, i, 1) * 20); c.stroke();
  }
  for (let i = 0; i < 6; i++) { // bulles
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 1.6;
    c.beginPath(); c.arc(x - w / 4 + hash2(seed, i, 2) * w / 2, yb - 22 - hash2(seed, i, 3) * (h - 50), 2 + hash2(seed, i, 4) * 4, 0, Math.PI * 2); c.stroke();
  }
  // poisson silhouette orangé
  const fx = x + (hash2(seed, 1, 9) - 0.5) * w * 0.4, fy = yb - h * 0.5;
  c.fillStyle = '#f29a3a';
  c.beginPath(); c.ellipse(fx, fy, 14, 8, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.moveTo(fx + 12, fy); c.lineTo(fx + 24, fy - 8); c.lineTo(fx + 24, fy + 8); c.closePath(); c.fill();
  c.restore();
  c.fillStyle = 'rgba(255,255,255,0.45)';
  c.fillRect(x - w / 2 + 10, yb - h + 14, 6, h - 24);
  c.restore();
}

function layerFar(c) {
  const r = mulberry32(62);
  for (let i = 0; i < 4; i++) {
    const x = 160 + i * 512 + r() * 60;
    wrapX(c, x - 120, 240, PER, (ox) => tank(c, ox + 120, 470, 220 + r() * 40, 180 + r() * 30, 0.6, 10 + i));
  }
  // pots suspendus
  c.globalAlpha = 0.6;
  for (let i = 0; i < 6; i++) {
    const x = 60 + i * 340 + r() * 60;
    wrapX(c, x - 50, 100, PER, (ox) => {
      c.strokeStyle = '#6f9d8c'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(ox + 50, 0); c.lineTo(ox + 50, 90); c.stroke();
      cutGroup(c, [{ p: (p) => poly(p, [[ox + 22, 90], [ox + 78, 90], [ox + 66, 130], [ox + 34, 130]]), fill: P.clayLt }], { b: 2.6, blur: 3 });
      for (let k = 0; k < 6; k++) leaf(c, ox + 50, 94, 40 + r() * 36, Math.PI / 2 + (k - 2.5) * 0.45, 9, k % 2 ? '#58b25f' : '#3f9a4a');
    });
  }
  c.globalAlpha = 1;
}

function pottedPlant(c, x, yb, kind, s, rr) {
  cutGroup(c, [{ p: (p) => poly(p, [[x - 26 * s, yb - 44 * s], [x + 26 * s, yb - 44 * s], [x + 18 * s, yb], [x - 18 * s, yb]]), fill: P.clayLt }, { p: (p) => rrect(p, x - 30 * s, yb - 54 * s, 60 * s, 14 * s, 4), fill: P.clay }], { b: 2.6, blur: 3, sx: 1.5, sy: 2 });
  const gx = x, gy = yb - 52 * s;
  if (kind === 0) { // éventail de feuilles
    for (let k = 0; k < 7; k++) leaf(c, gx, gy, (62 + rr() * 30) * s, -Math.PI / 2 + (k - 3) * 0.38, 12 * s, k % 2 ? '#46a85a' : '#2f8a4a', 'rgba(255,255,255,0.35)');
  } else if (kind === 1) { // touffe ronde
    for (const [dx, dy, r0, col] of [[-14, -34, 24, '#3f9a4a'], [14, -38, 24, '#58b25f'], [0, -52, 26, '#46a85a']]) {
      c.fillStyle = col; c.beginPath(); c.arc(gx + dx * s, gy + dy * s, r0 * s, 0, Math.PI * 2); c.fill();
    }
  } else { // plante grasse en rosace
    for (let k = 0; k < 9; k++) leaf(c, gx, gy - 6 * s, 46 * s, -Math.PI / 2 + (k - 4) * 0.34, 8 * s, k % 2 ? '#7cc77a' : '#5eb36c');
  }
}

function layerBench(c, W) {
  const r = mulberry32(63);
  cutGroup(c, [{ p: (p) => rrect(p, -10, 596, W + 20, 140, 4), fill: '#8cc2a8' }], { b: 3, blur: 6, sx: 0, sy: -2 });
  c.fillStyle = '#d7efe3';
  c.fillRect(0, 596, W, 12);
  c.fillStyle = 'rgba(30,100,80,0.14)';
  for (let x = 0; x < W; x += 128) c.fillRect(x, 612, 3, 110);
  for (let i = 0; i < 8; i++) {
    const x = 110 + i * 256 + (r() - 0.5) * 40;
    wrapX(c, x - 100, 200, PER, (ox) => {
      if (i % 4 === 2) tank(c, ox + 100, 596, 190, 140, 1, 40 + i);
      else if (i % 4 === 3) { // bac de culture à semis
        cutGroup(c, [{ p: (p) => rrect(p, ox + 20, 560, 160, 36, 5), fill: '#b9dccb' }], { b: 2.6, blur: 3 });
        for (let k = 0; k < 7; k++) leaf(c, ox + 36 + k * 20, 560, 22 + r() * 8, -Math.PI / 2 + (r() - 0.5) * 0.8, 6, '#58b25f');
      } else pottedPlant(c, ox + 100, 596, (i % 4) % 2, 1 + r() * 0.2, r);
    });
  }
}

function layerNearLeaves(c) {
  const r = mulberry32(64);
  c.globalAlpha = 0.9;
  for (let i = 0; i < 6; i++) {
    const x = 60 + i * 340 + r() * 80, len = 160 + r() * 140;
    wrapX(c, x - 140, 280, PER, (ox) => {
      c.strokeStyle = '#2a6b3c'; c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(ox + 140, -10); c.bezierCurveTo(ox + 140, len * 0.4, ox + 120 + r() * 40, len * 0.7, ox + 130, len); c.stroke();
      for (let k = 0; k < 5; k++) leaf(c, ox + 140 + (k % 2 ? 3 : -3), 20 + k * (len / 5.5), 60 + r() * 30, (k % 2 ? 0.5 : Math.PI - 0.5) + (r() - 0.5) * 0.5, 14, k % 2 ? '#3d9a52' : '#2d8447', 'rgba(255,255,255,0.3)');
    });
  }
  c.globalAlpha = 0.65;
  for (let i = 0; i < 36; i++) { // bulles
    const x = r() * PER, y = 100 + r() * 620, rr = 4 + r() * 12;
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2;
    c.fillStyle = 'rgba(190,255,245,0.25)';
    c.beginPath(); c.arc(x, y, rr, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.8)';
    c.beginPath(); c.arc(x - rr * 0.35, y - rr * 0.35, rr * 0.22, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
}

export const w6 = {
  id: 'w6',
  palette: P,
  terrain: { border: 5, junction: 0, cellPath, paintCell, plank, grain: 0.55 },
  background: [
    { factor: 0.05, draw: layerGlass },
    { factor: 0.14, draw: layerFar },
    { factor: 0.3, draw: layerBench },
    { factor: 0.55, draw: layerNearLeaves },
  ],
};

// ======================= Thème micro-w6 : chloroplastes, cellules végétales, diatomées =======================
const microCell = roundCellPath(14);

function chloroplast(c, x, y, rx, ry, rot, a = 1) {
  c.save();
  c.translate(x, y); c.rotate(rot); c.globalAlpha = a;
  c.fillStyle = rad(c, -rx * 0.2, -ry * 0.3, 1, rx * 1.2, [[0, '#8be04a'], [1, '#2a8f2e']]);
  c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(10,70,25,0.8)'; c.lineWidth = Math.max(1, rx * 0.08); c.stroke();
  c.fillStyle = 'rgba(10,80,30,0.55)'; // grana : piles de disques
  for (let k = -1; k <= 1; k++) for (let j = 0; j < 3; j++) { c.beginPath(); c.ellipse(k * rx * 0.42, (j - 1) * ry * 0.34, rx * 0.13, ry * 0.1, 0, 0, Math.PI * 2); c.fill(); }
  c.restore();
}

function paintCellMicro(c, col, row, nb) {
  const h = (k) => hash2(col, row, k);
  c.fillStyle = rad(c, 32, 34, 6, 50, [[0, '#2f8a3a'], [0.7, '#1d6a30'], [1, '#124a2a']]);
  c.fillRect(-6, -6, 76, 76);
  // paroi cellulosique épaisse (anneau lime) et membrane
  c.strokeStyle = '#c8f06a'; c.lineWidth = 5;
  c.beginPath(); rrect(c, 4, 4, 56, 56, 12); c.stroke();
  c.strokeStyle = 'rgba(255,255,230,0.5)'; c.lineWidth = 1.5;
  c.beginPath(); rrect(c, 9, 9, 46, 46, 9); c.stroke();
  // vacuole claire et noyau
  c.fillStyle = 'rgba(210,255,225,0.28)';
  c.beginPath(); c.ellipse(32 + (h(1) - 0.5) * 6, 32, 15, 12, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(220,255,230,0.55)'; c.lineWidth = 1.4; c.stroke();
  for (let i = 0; i < 4; i++) {
    const a = h(10 + i) * Math.PI * 2, rr = 17 + h(20 + i) * 4;
    chloroplast(c, 32 + Math.cos(a) * rr, 32 + Math.sin(a) * rr * 0.85, 7.5, 4.4, a + 1.2);
  }
  c.fillStyle = 'rgba(255,215,120,0.9)';
  c.beginPath(); c.arc(32, 32, 3.8, 0, Math.PI * 2); c.fill();
  if (!nb.u) { // paroi du dessus : lime très claire, bien nette
    c.fillStyle = '#d9ff7a';
    c.beginPath(); rrect(c, -2, -3, 68, 11, 5); c.fill();
    c.fillStyle = '#f6ffd0'; c.fillRect(0, -1, 64, 3.5);
    c.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(9 + i * 15.5, 4.5, 1.8, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = 'rgba(10,60,20,0.85)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-2, 8.5); c.lineTo(66, 8.5); c.stroke();
  }
  if (!nb.d) { c.fillStyle = 'rgba(0,25,10,0.4)'; c.fillRect(-6, 56, 76, 10); }
}

// '=' : diatomée en coque de silice ambrée striée
function plankMicro(c, x, y, w, seed) {
  const top = y + 4, hh = 20, mid = top + hh / 2;
  const path = (k) => {
    k.moveTo(x - 2, mid);
    k.quadraticCurveTo(x + 10, top - 1, x + 24, top);
    k.lineTo(x + w - 24, top);
    k.quadraticCurveTo(x + w - 10, top - 1, x + w + 2, mid);
    k.quadraticCurveTo(x + w - 10, top + hh + 1, x + w - 24, top + hh);
    k.lineTo(x + 24, top + hh);
    k.quadraticCurveTo(x + 10, top + hh + 1, x - 2, mid);
    k.closePath();
  };
  cutGroup(c, [{ p: path, fill: '#e8b24a', line: '#6b4210', lw: 2 }], { b: 4.5, blur: 5, sx: 3, sy: 4 });
  c.save();
  c.beginPath(); path(c); c.clip();
  c.fillStyle = 'rgba(255,240,190,0.75)'; c.fillRect(x, top + 1, w, 4);
  c.fillStyle = 'rgba(110,60,10,0.4)'; c.fillRect(x, top + 14, w, 7);
  c.strokeStyle = 'rgba(110,60,10,0.7)'; c.lineWidth = 1.6;
  for (let px = 8; px < w - 4; px += 9) { c.beginPath(); c.moveTo(x + px, top + 3); c.lineTo(x + px, top + hh - 3); c.stroke(); }
  c.restore();
  c.strokeStyle = '#6b4210'; c.lineWidth = 1.8;
  c.beginPath(); c.moveTo(x + 10, mid); c.lineTo(x + w - 10, mid); c.stroke();
  c.fillStyle = '#fff3c8';
  c.beginPath(); c.ellipse(x + w / 2, mid, 6, 4.6, 0, 0, Math.PI * 2); c.fill(); c.stroke();
}

function diatom(c, x, y, len, wd, rot, a) {
  c.save();
  c.translate(x, y); c.rotate(rot); c.globalAlpha = a;
  c.fillStyle = 'rgba(240,190,80,0.35)'; c.strokeStyle = 'rgba(255,225,140,0.95)'; c.lineWidth = Math.max(2, wd * 0.12);
  c.beginPath(); c.moveTo(-len / 2, 0); c.quadraticCurveTo(-len * 0.35, -wd, 0, -wd); c.quadraticCurveTo(len * 0.35, -wd, len / 2, 0);
  c.quadraticCurveTo(len * 0.35, wd, 0, wd); c.quadraticCurveTo(-len * 0.35, wd, -len / 2, 0); c.closePath(); c.fill(); c.stroke();
  c.lineWidth = Math.max(1, wd * 0.07);
  for (let i = -6; i <= 6; i++) { if (!i) continue; c.beginPath(); c.moveTo(i * len * 0.07, -wd * 0.7); c.lineTo(i * len * 0.07, wd * 0.7); c.stroke(); }
  c.beginPath(); c.moveTo(-len * 0.42, 0); c.lineTo(len * 0.42, 0); c.stroke();
  c.restore();
}

function plantCell(c, x, y, r, a, seed, detail) {
  c.save(); c.globalAlpha = a;
  c.fillStyle = rad(c, x, y, r * 0.1, r * 1.2, [[0, 'rgba(120,230,110,0.35)'], [1, 'rgba(40,140,70,0.1)']]);
  c.beginPath(); rrect(c, x - r, y - r * 0.85, r * 2, r * 1.7, r * 0.35); c.fill();
  c.strokeStyle = 'rgba(200,245,110,0.85)'; c.lineWidth = Math.max(2.5, r * 0.08); c.stroke();
  if (detail) for (let i = 0; i < 5; i++) chloroplast(c, x + (hash2(seed, i, 1) - 0.5) * r * 1.3, y + (hash2(seed, i, 2) - 0.5) * r, r * 0.16, r * 0.1, hash2(seed, i, 3) * 3, 0.9);
  c.restore();
}

function mLayerBg(c, W, H) {
  c.fillStyle = lin(c, 0, 0, 0, H, [[0, '#06251f'], [0.6, '#0e4a38'], [1, '#0a3a2e']]);
  c.fillRect(0, 0, W, H);
  const glows = [[300, 260, 'rgba(160,255,120,0.20)'], [1100, 480, 'rgba(255,220,110,0.12)'], [1800, 240, 'rgba(100,255,200,0.14)']];
  for (const [x, y, col] of glows) {
    wrapX(c, x - 450, 900, PER, (ox) => {
      c.fillStyle = rad(c, ox + 450, y, 10, 450, [[0, col], [1, col.replace(/[\d.]+\)$/, '0)')]]);
      c.fillRect(ox, 0, 900, H);
    });
  }
  const r = mulberry32(65);
  for (let i = 0; i < 80; i++) {
    c.fillStyle = `rgba(${r() > 0.5 ? '170,255,150' : '255,235,150'},${0.08 + r() * 0.16})`;
    c.beginPath(); c.arc(r() * PER, r() * H, 1 + r() * 2.4, 0, Math.PI * 2); c.fill();
  }
}

function mLayerCells(c) {
  const r = mulberry32(66);
  for (let i = 0; i < 7; i++) {
    const x = (i + r() * 0.8) * 292, y = 120 + r() * 480, rr = 110 + r() * 80;
    wrapX(c, x - rr, rr * 2, PER, (ox) => plantCell(c, ox + rr, y, rr, 0.22, 30 + i, true));
  }
}

function mLayerMid(c) {
  const r = mulberry32(67);
  for (let i = 0; i < 8; i++) {
    const x = (i + r() * 0.8) * 256, y = 70 + r() * 580, rr = 50 + r() * 40;
    wrapX(c, x - rr, rr * 2, PER, (ox) => plantCell(c, ox + rr, y, rr, 0.4, 50 + i, true));
  }
  for (let i = 0; i < 6; i++) {
    const x = r() * PER, y = 80 + r() * 560, len = 70 + r() * 50;
    wrapX(c, x - len, len * 2, PER, (ox) => diatom(c, ox + len, y, len, len * 0.28, (r() - 0.5) * 1.2, 0.55));
  }
}

function mLayerNear(c) {
  const r = mulberry32(68);
  for (let i = 0; i < 5; i++) {
    const x = r() * PER, y = 60 + r() * 640, len = 90 + r() * 60;
    wrapX(c, x - len, len * 2, PER, (ox) => diatom(c, ox + len, y, len, len * 0.3, (r() - 0.5) * 1.4, 0.7));
  }
  for (let i = 0; i < 24; i++) {
    const x = r() * PER, y = r() * 720, rr = 8 + r() * 14;
    wrapX(c, x - rr * 2, rr * 4, PER, (ox) => chloroplast(c, ox + rr * 2, y, rr, rr * 0.6, r() * 3, 0.6));
  }
}

export const microW6 = {
  id: 'micro-w6',
  palette: P,
  terrain: { border: 5, junction: 9, cellPath: microCell, paintCell: paintCellMicro, plank: plankMicro, grain: 0.4, ghost: { fill: '#b6ff8a', edge: '#f0ffe0' } },
  background: [
    { factor: 0.05, draw: mLayerBg },
    { factor: 0.14, draw: mLayerCells },
    { factor: 0.3, draw: mLayerMid },
    { factor: 0.55, draw: mLayerNear },
  ],
};

export const themes = { w6, 'micro-w6': microW6 };

// ======================= Ennemis =======================
const PLUM = '#7a2d5a';

// Puceron : corps rond prune à pois crème, pattes, antennes et deux cornicules pointues (72x56, origine 0.5,1)
function puceronFrame(c, name) {
  const stun = name === 'stun';
  const w = name === 'walk-1' ? 1 : 0;
  c.translate(36, 52);
  c.scale(0.86, 0.86);
  const leg = (x0, y0, x1, y1, x2, y2) => (p) => { p.moveTo(x0, y0); p.lineTo(x1, y1); p.lineTo(x2, y2); };
  if (stun) {
    c.translate(0, -1);
    // pattes en l'air
    for (const [x, a] of [[-18, -0.5], [-8, -0.2], [6, 0.2], [18, 0.5]]) {
      c.strokeStyle = DARK; c.lineWidth = 2.6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, -14); c.lineTo(x + Math.sin(a) * 14, -14 - 13); c.lineTo(x + Math.sin(a) * 20, -14 - 10); c.stroke();
    }
    cutGroup(c, [{ p: (p) => ellipse(p, 0, -12, 28, 13), fill: '#a8607f', line: DARK, lw: 2 }], { b: 3, blur: 3 });
    xEyes(c, 0, -12, 9);
    dizzy(c, 0, -34);
    return;
  }
  const bob = w ? -1.5 : 0;
  // pattes (3 de chaque côté, alternées)
  c.strokeStyle = DARK; c.lineWidth = 3.4; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const lift = (i + w + (s > 0 ? 1 : 0)) % 2 ? -3 : 0;
    c.beginPath(); c.moveTo(s * 12, -14 + i * 0); c.lineTo(s * (24 + i * 2), -8 + i * 1 + lift); c.lineTo(s * (27 + i * 2), -1 + lift * 0.3); c.stroke();
  }
  c.translate(0, bob);
  // antennes
  for (const s of [-1, 1]) {
    c.strokeStyle = DARK; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(s * 6, -42); c.quadraticCurveTo(s * 14, -56, s * 24, -50); c.stroke();
    c.fillStyle = '#ffd23a'; c.beginPath(); c.arc(s * 24, -50, 2.6, 0, Math.PI * 2); c.fill();
  }
  // cornicules pointues sur le dos
  const horns = (p) => { for (const s of [-1, 1]) { p.moveTo(s * 10, -40); p.lineTo(s * 17, -54); p.lineTo(s * 19, -38); p.closePath(); } };
  const body = (p) => ellipse(p, 0, -24, 28, 21);
  cutGroup(c, [{ p: horns, fill: DARK }, { p: body, fill: PLUM, line: DARK, lw: 2 }], { b: 3, blur: 3 });
  c.save(); c.beginPath(); body(c); c.clip();
  c.fillStyle = '#f6e6c8';
  for (const [x, y, r0] of [[-20, -16, 3.6], [19, -18, 3.2], [-12, -38, 3], [14, -38, 3.6], [0, -12, 3]]) { c.beginPath(); c.arc(x, y, r0, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = rad(c, -8, -36, 2, 24, [[0, 'rgba(255,255,255,0.4)'], [1, 'rgba(255,255,255,0)']]);
  c.fillRect(-30, -46, 60, 44);
  c.restore();
  angryEyes(c, 0, -27, 9, 5.4, 1.4);
  c.strokeStyle = '#f6e6c8'; c.lineWidth = 2.4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-6, -13); c.lineTo(-3, -9); c.lineTo(0, -13); c.lineTo(3, -9); c.lineTo(6, -13); c.stroke();
}

// Poisson-bulle : poisson-globe orange hérissé dans une bulle (64x64, origine centre)
function poissonFrame(c, name) {
  c.translate(32, 32);
  if (name === 'pop') {
    popBurst(c, ['#2fb5b0', '#ffffff', '#f29a3a']);
    cutGroup(c, [{ p: (p) => ellipse(p, 0, 0, 8, 6), fill: '#f29a3a', line: DARK, lw: 1.4 }], { b: 1.6, blur: 2 });
    xEyes(c, 0, -1, 2.2);
    return;
  }
  const k = name === 'float-1' ? 1 : 0;
  const sx = k ? 1.03 : 0.98, sy = k ? 0.98 : 1.03;
  // bulle
  c.save();
  c.scale(sx, sy);
  cutGroup(c, [{ p: (p) => circle(p, 0, 0, 28.5), fill: 'rgba(170,240,236,0.55)', line: P.turqDeep, lw: 2.4 }], { b: 2.6, blur: 3 });
  c.restore();
  c.fillStyle = 'rgba(255,255,255,0.85)';
  c.beginPath(); c.ellipse(-14, -15, 6.5, 3.4, -0.7, 0, Math.PI * 2); c.fill();
  // poisson-globe : corps rond + épines
  c.save();
  c.translate(0, 2);
  const tail = k ? 3 : -3;
  cutGroup(c, [{ p: (p) => { p.moveTo(11, 0); p.lineTo(23, -9 + tail); p.lineTo(21, 0); p.lineTo(23, 9 + tail); p.closePath(); }, fill: '#f6c04a', line: DARK, lw: 1.6 }], { b: 2, blur: 2 });
  const spiny = (p) => {
    const n = 12;
    for (let i = 0; i < n * 2; i++) {
      const a = (i * Math.PI) / n, r = i % 2 ? 13 : 19;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      i ? p.lineTo(px, py) : p.moveTo(px, py);
    }
    p.closePath();
  };
  cutGroup(c, [{ p: spiny, fill: '#f29a3a', line: DARK, lw: 1.8 }], { b: 2.2, blur: 2 });
  c.fillStyle = 'rgba(255,240,200,0.8)';
  c.beginPath(); c.ellipse(-2, 7, 9, 4.6, 0, 0, Math.PI * 2); c.fill();
  angryEyes(c, -3, -3, 6, 4.4, 1.1);
  c.strokeStyle = DARK; c.lineWidth = 2; c.lineCap = 'round';
  c.beginPath(); c.arc(-3, 7, 3.4, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  // nageoire
  cutGroup(c, [{ p: (p) => { p.moveTo(-17, 2); p.lineTo(-27, 2 + (k ? -5 : 5)); p.lineTo(-17, 9); p.closePath(); }, fill: '#f6c04a', line: DARK, lw: 1.4 }], { b: 1.6, blur: 2 });
  c.restore();
}

// Escargot : coquille ronde à spirale et pointes, tête à pédoncules (72x72, origine centre ; rotation en code)
function escargotFrame(c, name) {
  const stun = name === 'stun';
  c.translate(36, 36);
  c.scale(0.84, 0.84);
  c.translate(-5, 0);
  // corps mou
  const bodyCol = stun ? '#d6d0a6' : '#f1d98a';
  if (stun) {
    cutGroup(c, [{ p: (p) => ellipse(p, 2, 20, 30, 9), fill: bodyCol, line: DARK, lw: 1.8 }], { b: 2.6, blur: 3 });
  } else {
    cutGroup(c, [{ p: (p) => { p.moveTo(-14, 20); p.quadraticCurveTo(10, 30, 34, 18); p.quadraticCurveTo(38, 8, 30, 4); p.lineTo(-10, 6); p.closePath(); }, fill: bodyCol, line: DARK, lw: 1.8 }], { b: 2.6, blur: 3 });
  }
  // coquille
  const spikes = (p) => {
    const n = 11;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.3;
      p.moveTo(Math.cos(a - 0.17) * 26, Math.sin(a - 0.17) * 26 - 2);
      p.lineTo(Math.cos(a) * 33, Math.sin(a) * 33 - 2);
      p.lineTo(Math.cos(a + 0.17) * 26, Math.sin(a + 0.17) * 26 - 2);
      p.closePath();
    }
  };
  cutGroup(c, [{ p: spikes, fill: DARK }, { p: (p) => circle(p, 0, -2, 27), fill: stun ? '#c9a58a' : '#d9692f', line: DARK, lw: 2 }], { b: 3, blur: 3 });
  c.strokeStyle = stun ? '#7d5a45' : '#7a2d10'; c.lineWidth = 3.4; c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i <= 40; i++) {
    const a = i * 0.28, rr = 2 + i * 0.55;
    const px = Math.cos(a) * rr, py = Math.sin(a) * rr - 2;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.stroke();
  c.strokeStyle = 'rgba(255,230,180,0.55)'; c.lineWidth = 1.6;
  c.beginPath(); c.arc(0, -2, 22, Math.PI * 1.05, Math.PI * 1.5); c.stroke();
  // pédoncules et yeux
  if (!stun) {
    for (const [x, y] of [[26, -2], [33, 1]]) {
      c.strokeStyle = DARK; c.lineWidth = 3.4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - 4, y + 8); c.lineTo(x + 3, y - 9); c.stroke();
    }
    angryEyes(c, 30, -8, 3.4, 3.4, 0.8);
  }
  if (stun) { xEyes(c, 0, 20, 6); dizzy(c, 0, -26); }
}

// ======================= Boss : la Plante non référencée (320x288, origine 0.5,1) =======================
function toothLeaf(c, x, y, ang, len, wid, col, edge) {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  const path = (p) => {
    const n = 8;
    p.moveTo(0, 0);
    for (let i = 0; i <= n; i++) { const t = i / n, ww = Math.sin(Math.PI * t) * wid + (i % 2 ? 5 : 0); p.lineTo(t * len, -ww * 0.5 - (i && i < n ? 3 : 0)); }
    for (let i = n; i >= 0; i--) { const t = i / n, ww = Math.sin(Math.PI * t) * wid + (i % 2 ? 5 : 0); p.lineTo(t * len, ww * 0.5 + (i && i < n ? 3 : 0)); }
    p.closePath();
  };
  cutGroup(c, [{ p: path, fill: col, line: edge, lw: 2 }], { b: 3, blur: 3 });
  c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(len * 0.06, 0); c.lineTo(len * 0.9, 0); c.stroke();
  c.restore();
}

function planteFrame(c, name) {
  const open = name === 'open', charge = name === 'charge', hurt = name === 'hurt', ko = name === 'ko';
  c.translate(160, 282);
  if (ko) { c.rotate(0.05); c.scale(1, 0.9); }
  if (hurt) { c.rotate(-0.05); c.translate(-4, 0); }
  const leafCol = ko ? '#8a9a5a' : charge ? '#4a9a3a' : P.leaf;
  const leafEdge = ko ? '#4a5a2a' : P.leafDeep;
  // halo
  if (open) {
    c.fillStyle = rad(c, 0, -226, 10, 140, [[0, 'rgba(255,250,170,0.75)'], [0.5, 'rgba(255,220,80,0.3)'], [1, 'rgba(255,220,80,0)']]);
    c.fillRect(-160, -288, 320, 200);
  } else if (charge) {
    c.fillStyle = rad(c, 0, -200, 10, 150, [[0, 'rgba(255,80,60,0.4)'], [1, 'rgba(255,80,60,0)']]);
    c.fillRect(-160, -288, 320, 288);
  }
  // tige
  const hx = ko ? -78 : hurt ? 10 : charge ? 4 : 0, hy = ko ? -116 : -222;
  const stem = (p) => {
    p.moveTo(0, -84);
    if (ko) p.bezierCurveTo(4, -190, -70, -196, hx, hy + 14);
    else p.bezierCurveTo(-34, -130, 34, -176, hx, hy + 34);
  };
  cutGroup(c, [{ p: stem, fill: leafEdge, stroke: 32 }, { p: stem, fill: leafCol, stroke: 22 }], { b: 3, blur: 4 });
  // feuilles à dents (pièges latéraux)
  const lift = ko ? 1.45 : charge ? -0.35 : open ? -0.1 : 0.15;
  toothLeaf(c, -14, -118, Math.PI - 0.7 + lift * (ko ? 0.5 : 1) , 92, 34, leafCol, leafEdge);
  toothLeaf(c, 14, -126, -0.5 - lift * (ko ? 0.5 : 1), 92, 34, leafCol, leafEdge);
  // tête
  c.save();
  c.translate(hx, hy);
  if (ko) c.rotate(-0.9);
  if (hurt) c.rotate(0.25);
  if (open) {
    const petals = 9;
    for (let ring = 0; ring < 2; ring++) {
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * Math.PI * 2 + ring * (Math.PI / petals) - Math.PI / 2;
        c.save();
        c.rotate(a);
        cutGroup(c, [{ p: (p) => { p.moveTo(10, 0); p.bezierCurveTo(22, -17 + ring * 2, 46, -17, 55 - ring * 8, 0); p.bezierCurveTo(46, 17, 22, 17 - ring * 2, 10, 0); p.closePath(); }, fill: ring ? '#ff7ab5' : '#d93f8f', line: '#8a1c5a', lw: 1.8 }], { b: 2.6, blur: 3 });
        c.restore();
      }
    }
    // gueule lumineuse au cœur de la fleur : zone vulnérable
    cutGroup(c, [{ p: (p) => circle(p, 0, 0, 28), fill: '#8a1c3a', line: '#fff', lw: 2 }], { b: 3, blur: 3 });
    c.fillStyle = rad(c, 0, 0, 2, 24, [[0, '#ffffff'], [0.4, '#fff07a'], [1, '#ff9a1a']]);
    c.beginPath(); c.arc(0, 0, 22, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.strokeStyle = DARK; c.lineWidth = 1.2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      c.save(); c.rotate(a);
      c.beginPath(); c.moveTo(21, -4.5); c.lineTo(12, 0); c.lineTo(21, 4.5); c.closePath(); c.fill(); c.stroke();
      c.restore();
    }
    c.fillStyle = '#ff6a1a'; c.beginPath(); c.arc(0, 0, 5, 0, Math.PI * 2); c.fill();
    hurtStars(c, [[-62, -30, 7], [60, -34, 6], [0, -56, 6]], '#fffbd0');
  } else {
    // bourgeon fermé : sépales verts à bout rose, dents qui dépassent
    const sw = charge ? 46 : 40, sh = charge ? 56 : 50;
    const bud = (p) => { p.moveTo(0, sh); p.bezierCurveTo(-sw * 1.2, sh * 0.2, -sw * 0.7, -sh, 0, -sh * 1.15); p.bezierCurveTo(sw * 0.7, -sh, sw * 1.2, sh * 0.2, 0, sh); p.closePath(); };
    cutGroup(c, [{ p: bud, fill: ko ? '#9a9a6a' : hurt ? '#6fb85a' : charge ? '#b0463a' : '#5aa84a', line: leafEdge, lw: 2.4 }], { b: 3.6, blur: 5 });
    c.save(); c.beginPath(); bud(c); c.clip();
    for (const s of [-1, 0, 1]) {
      c.strokeStyle = ko ? '#c7b894' : '#ff7ab5'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(s * 18, sh); c.bezierCurveTo(s * 44, 10, s * 30, -sh * 0.7, 0, -sh * 1.1); c.stroke();
    }
    c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(-sw * 0.5, -sh * 0.8, 8, sh * 1.2);
    c.restore();
    if (charge) { // la gueule s'entrouvre : lueur et dents
      c.fillStyle = '#ffdf5a'; c.beginPath(); c.moveTo(-3, -30); c.lineTo(3, -30); c.lineTo(8, 20); c.lineTo(-8, 20); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.strokeStyle = DARK; c.lineWidth = 1.2;
      for (let i = 0; i < 4; i++) {
        c.beginPath(); c.moveTo(-3.5 + 0, -22 + i * 11); c.lineTo(-12, -17 + i * 11); c.lineTo(-4, -12 + i * 11); c.closePath(); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(3.5, -22 + i * 11); c.lineTo(12, -17 + i * 11); c.lineTo(4, -12 + i * 11); c.closePath(); c.fill(); c.stroke();
      }
    }
  }
  c.restore();
  // pot en terre cuite (sans étiquette)
  const rimP = (p) => rrect(p, -92, -102, 184, 28, 10);
  const potP = (p) => { p.moveTo(-80, -76); p.lineTo(80, -76); p.lineTo(62, -4); p.quadraticCurveTo(0, 2, -62, -4); p.closePath(); };
  cutGroup(c, [{ p: potP, fill: ko ? '#b07a5a' : P.clay, line: DARK, lw: 2.4 }, { p: rimP, fill: ko ? '#c08a68' : P.clayLt, line: DARK, lw: 2.4 }], { b: 4.4, blur: 7, sx: 3, sy: 5 });
  c.save(); c.beginPath(); potP(c); c.clip();
  c.fillStyle = 'rgba(80,25,5,0.25)'; c.fillRect(30, -76, 60, 80);
  c.fillStyle = 'rgba(255,225,190,0.3)'; c.fillRect(-72, -76, 8, 80);
  c.restore();
  c.fillStyle = 'rgba(255,240,215,0.5)'; c.fillRect(-86, -98, 172, 4);
  // visage sur le pot
  bossEyes(c, 0, -50, 26, 12, ko || hurt ? 'x' : charge ? 'angry' : open ? 'smug' : 'angry', DARK, 0);
  c.fillStyle = 'rgba(255,120,90,0.5)';
  for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 46, -34, 6, 3.6, 0, 0, Math.PI * 2); c.fill(); }
  c.strokeStyle = DARK; c.lineWidth = 3; c.lineCap = 'round'; c.lineJoin = 'round';
  c.fillStyle = '#5a1a2a';
  c.beginPath();
  if (charge) { c.moveTo(-22, -26); c.quadraticCurveTo(0, 8, 22, -26); c.quadraticCurveTo(0, -20, -22, -26); }
  else if (ko || hurt) { c.moveTo(-14, -20); c.lineTo(-7, -26); c.lineTo(0, -20); c.lineTo(7, -26); c.lineTo(14, -20); }
  else { c.moveTo(-18, -27); c.quadraticCurveTo(0, -8, 18, -27); c.quadraticCurveTo(0, -22, -18, -27); }
  if (!(ko || hurt)) c.fill();
  c.stroke();
  if (!ko && !hurt) {
    c.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-12 + i * 8, -24 - (charge ? 0 : 0)); c.lineTo(-8 + i * 8, -19 + (charge ? 3 : 0)); c.lineTo(-4 + i * 8, -24); c.closePath(); c.fill(); }
  }
  // étiquette blanche vierge et son « ? » (la plante n'est pas référencée)
  c.save();
  c.translate(78, -62);
  c.rotate(0.22);
  c.strokeStyle = '#6a4a3a'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(-6, -22); c.quadraticCurveTo(-2, -34, -8, -40); c.stroke();
  cutGroup(c, [{ p: (p) => poly(p, [[-18, -22], [18, -22], [18, 24], [-18, 24]]), fill: '#fffdf4', line: '#d6483a', lw: 2 }], { b: 3, blur: 3 });
  c.fillStyle = '#d6483a'; c.beginPath(); c.arc(0, -15, 3.2, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#9aa7ad'; c.font = 'bold 28px "Trebuchet MS", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('?', 0, 6);
  c.restore();
  if (hurt) hurtStars(c, [[-96, -150, 8], [100, -170, 8], [-10, -280, 7]]);
  if (ko) puffs(c, [[-110, -30, 10], [100, -20, 9]], 'rgba(200,190,160,0.9)');
}

// ======================= Projectile et vague =======================
function projDraw(c) {
  c.translate(24, 24);
  c.rotate(-0.4);
  // ailes de graine (feuilles) et traînée
  for (const s of [-1, 1]) cutGroup(c, [{ p: (p) => { p.moveTo(0, -8); p.quadraticCurveTo(s * 20, -26, s * 16, -4); p.closePath(); }, fill: '#79cc54', line: P.leafDeep, lw: 1.6 }], { b: 2, blur: 2 });
  const burr = (p) => {
    const n = 14;
    for (let i = 0; i < n * 2; i++) {
      const a = (i * Math.PI) / n, r = i % 2 ? 10 : 17;
      const px = Math.cos(a) * r, py = Math.sin(a) * r + 4;
      i ? p.lineTo(px, py) : p.moveTo(px, py);
    }
    p.closePath();
  };
  cutGroup(c, [{ p: burr, fill: '#8a4a22', line: DARK, lw: 2 }], { b: 3, blur: 3 });
  c.fillStyle = '#c98a4a'; c.beginPath(); c.arc(0, 4, 9, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffe36a';
  c.beginPath(); c.arc(0, 4, 4.2, 0, Math.PI * 2); c.fill();
  c.strokeStyle = DARK; c.lineWidth = 1.4; c.stroke();
}

function waveDraw(c) {
  c.translate(48, 60);
  const root = (p) => {
    // trois racines pointues qui jaillissent
    p.moveTo(-46, 0);
    p.bezierCurveTo(-42, -10, -40, -22, -34, -34);
    p.bezierCurveTo(-30, -24, -26, -14, -22, -10);
    p.bezierCurveTo(-20, -30, -8, -46, -4, -56);
    p.bezierCurveTo(2, -42, 6, -24, 10, -12);
    p.bezierCurveTo(14, -24, 22, -34, 30, -42);
    p.bezierCurveTo(28, -28, 30, -14, 36, -8);
    p.bezierCurveTo(40, -6, 44, -4, 46, 0);
    p.closePath();
  };
  cutGroup(c, [{ p: root, fill: '#9a5a2a', line: DARK, lw: 2.2 }], { b: 3, blur: 4 });
  c.save();
  c.beginPath(); root(c); c.clip();
  c.fillStyle = lin(c, 0, -58, 0, 2, [[0, '#f3d79a'], [0.5, '#c98a4a'], [1, '#7a421c']]);
  c.fillRect(-48, -60, 96, 64);
  c.strokeStyle = 'rgba(70,35,10,0.45)'; c.lineWidth = 2;
  for (let y = -48; y < 0; y += 9) { c.beginPath(); c.moveTo(-46, y); c.quadraticCurveTo(0, y + 6, 46, y); c.stroke(); }
  c.restore();
  // pointes claires = danger
  c.fillStyle = '#fff6c8';
  for (const [x, y] of [[-34, -34], [-4, -56], [30, -42]]) { c.beginPath(); c.arc(x, y + 3, 3, 0, Math.PI * 2); c.fill(); c.strokeStyle = DARK; c.lineWidth = 1.2; c.stroke(); }
  c.fillStyle = '#79cc54';
  c.fillRect(-46, -2.4, 92, 3);
}

export function makeSprites(scene) {
  atlas(scene, 'puceron', 72, 56, ['walk-0', 'walk-1', 'stun'], puceronFrame, 0.4);
  atlas(scene, 'poisson', 64, 64, ['float-0', 'float-1', 'pop'], poissonFrame, 0.25);
  atlas(scene, 'escargot', 72, 72, ['roll', 'stun'], escargotFrame, 0.4);
  atlas(scene, 'plante', 320, 288, ['idle', 'charge', 'open', 'hurt', 'ko'], planteFrame, 0.4);
  single(scene, 'plante-proj', 48, 48, projDraw, 0.25);
  single(scene, 'plante-wave', 96, 64, waveDraw, 0.3);
}
