// Monde 7 « QG du Grand Désordre » (montagnes de dossiers, post-it, écrans de tableurs, classeurs en vrac ; papier crème, encre,
// touches de toutes les couleurs des mondes précédents), chargé à la demande par ensureWorldArt (D12).
// Contenu : thèmes w7 et micro-w7, ennemis tableur / postit / classeur, boss desordre, desordre-proj, desordre-wave.
import {
  DARK, angryEyes, xEyes, dizzy, jitterCellPath, roundCellPath, popBurst,
  mulberry32, hash2, cutGroup, rrect, circle, ellipse, poly, lin, rad, star, alpha, mix,
} from './w567-common.js';
import { atlas, single, wrapX } from './util.js';
import { drawDesordreFrame } from './w567-desordre.js';

const INK = '#1e3440';
const P = {
  cream: '#f4ecd6', creamDeep: '#e3d6b4', ink: '#1e3440', manila: '#e8c98a', blue: '#6fa8d8', green: '#8fcf7e', pink: '#f2a0b8',
  yellow: '#ffe66d', orange: '#f29a3a', violet: '#b48ae0', red: '#e5483b', teal: '#2f9aa0', sepia: '#3a2d20',
};
const TABS = [P.blue, P.green, P.pink, P.yellow, P.orange, P.violet];

// ======================= Thème w7 : terrain =======================
const cellPath = jitterCellPath(1.8, 47);

function paintCell(c, col, row, nb) {
  const h = (k) => hash2(col, row, k);
  const t = Math.min(nb.depth, 3) / 3;
  // piles de dossiers : 4 bandes de 16 px de couleurs différentes
  const bands = ['#e0b862', '#8fb8dc', '#a8d48c', '#ecaabd', '#f0dc7a', '#d6c090'];
  for (let i = 0; i < 4; i++) {
    const bc = bands[Math.floor(h(10 + i + row * 3) * 6)];
    c.fillStyle = mix(bc, '#8a7650', t * 0.35);
    c.fillRect(-4, i * 16 - 1, 72, 17);
    c.fillStyle = 'rgba(30,52,64,0.7)';
    c.fillRect(-4, i * 16 + 13.5, 72, 2.6);
    c.fillStyle = 'rgba(255,255,255,0.4)';
    c.fillRect(-4, i * 16 + 1, 72, 1.5);
    // onglet coloré qui dépasse sur le côté
    if (h(30 + i) > 0.55) {
      c.fillStyle = TABS[Math.floor(h(40 + i) * 6)];
      c.beginPath(); rrect(c, 6 + h(50 + i) * 40, i * 16 + 4, 16, 6, 2); c.fill();
      c.strokeStyle = 'rgba(30,52,64,0.6)'; c.lineWidth = 1; c.stroke();
    }
    // lignes de texte de la feuille du dessus
    if (h(60 + i) > 0.5) {
      c.strokeStyle = 'rgba(30,52,64,0.25)'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(28, i * 16 + 8); c.lineTo(58, i * 16 + 8); c.stroke();
    }
  }
  if (nb.depth >= 1 && h(7) > 0.82) { // gommette ronde colorée
    c.fillStyle = TABS[Math.floor(h(8) * 6)];
    c.beginPath(); c.arc(12 + h(9) * 40, 20 + h(6) * 24, 5, 0, Math.PI * 2); c.fill();
    c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke();
  }
  if (!nb.l) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(-4, -4, 5, 72); }
  if (!nb.r) { c.fillStyle = 'rgba(30,20,10,0.22)'; c.fillRect(60, -4, 8, 72); }
  if (!nb.d) { c.fillStyle = 'rgba(30,20,10,0.25)'; c.fillRect(-4, 58, 72, 10); }
  // dessus praticable : feuille crème bordée d'encre, avec onglet coloré qui dépasse
  if (!nb.u) {
    c.fillStyle = '#fffaf0';
    c.fillRect(-4, -6, 72, 17);
    c.fillStyle = INK;
    c.fillRect(-4, 11, 72, 4.5);
    c.fillStyle = 'rgba(30,52,64,0.2)';
    for (let i = 0; i < 3; i++) c.fillRect(6 + i * 20 + h(70 + i) * 6, 2 + (i % 2) * 4, 12, 1.6);
    const tc = TABS[Math.floor(h(80) * 6)];
    c.fillStyle = tc;
    c.beginPath(); rrect(c, 8 + h(81) * 34, -6, 18, 7, 2); c.fill();
    c.strokeStyle = INK; c.lineWidth = 1.4; c.stroke();
  }
}

// '=' : règle graduée jaune, avec trombones aux extrémités
function plank(c, x, y, w, seed) {
  const top = y + 3, hh = 22;
  const path = (k) => {
    k.moveTo(x, top + (hash2(seed, 1) - 0.5) * 1.5);
    k.lineTo(x + w, top + (hash2(seed, 2) - 0.5) * 1.5);
    k.lineTo(x + w, top + hh);
    k.lineTo(x, top + hh);
    k.closePath();
  };
  cutGroup(c, [{ p: path, fill: '#f6dc7a', line: INK, lw: 2 }], { b: 4.5, blur: 5, sx: 3, sy: 4 });
  c.save();
  c.beginPath(); path(c); c.clip();
  c.fillStyle = '#e8b93a'; c.fillRect(x, top + 14, w, 10);
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(x, top + 1, w, 3);
  c.strokeStyle = INK; c.lineWidth = 1.6;
  for (let px = 6, i = 0; px < w; px += 8, i++) { c.beginPath(); c.moveTo(x + px, top + 4); c.lineTo(x + px, top + (i % 5 ? 9 : 14)); c.stroke(); }
  c.restore();
  // trombone à chaque bout
  for (const px of [10, w - 12]) {
    c.strokeStyle = '#8a97a0'; c.lineWidth = 2.4; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x + px, top + 20); c.lineTo(x + px, top + 4); c.arc(x + px + 4, top + 4, 4, Math.PI, 0); c.lineTo(x + px + 8, top + 16); c.stroke();
  }
}

// ======================= Thème w7 : décor =======================
const PER = 2048;

function folder(c, x, yb, w, h, col, tab, a = 1) {
  c.save();
  c.globalAlpha = a;
  cutGroup(c, [{ p: (p) => { p.moveTo(x, yb); p.lineTo(x, yb - h); p.lineTo(x + w * 0.35, yb - h); p.lineTo(x + w * 0.42, yb - h - 8); p.lineTo(x + w * 0.7, yb - h - 8); p.lineTo(x + w * 0.76, yb - h); p.lineTo(x + w, yb - h); p.lineTo(x + w, yb); p.closePath(); }, fill: col }], { b: 2.4, blur: 3, sx: 1.5, sy: 2 });
  c.fillStyle = tab;
  c.fillRect(x + w * 0.45, yb - h - 6, w * 0.22, 5);
  c.restore();
}

function layerWall(c, W, H) {
  c.fillStyle = lin(c, 0, 0, 0, H, [[0, '#efe4c8'], [0.6, '#f6eed8'], [1, '#e6d9b8']]);
  c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(120,95,50,0.08)';
  c.lineWidth = 3;
  for (let y = 120; y < H; y += 120) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  // fenêtres à store
  for (let k = 0; k < 4; k++) {
    const x = 130 + k * 512;
    cutGroup(c, [{ p: (p) => rrect(p, x, 60, 200, 210, 8), fill: '#d9ecf2' }], { b: 4, blur: 6, sx: 2, sy: 3 });
    c.strokeStyle = '#fff'; c.lineWidth = 6;
    c.beginPath(); c.moveTo(x + 100, 60); c.lineTo(x + 100, 270); c.moveTo(x, 165); c.lineTo(x + 200, 165); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.beginPath(); poly(c, [[x + 20, 270], [x + 200, 270], [x + 330, 700], [x + 110, 700]]); c.fill();
  }
  // grands post-it et calendrier pâles collés au mur
  const cols = [P.yellow, P.pink, P.green, P.blue, P.orange];
  const r = mulberry32(71);
  for (let i = 0; i < 12; i++) {
    const x = r() * PER, y = 300 + r() * 280, s = 50 + r() * 30;
    wrapX(c, x - s, s * 2, PER, (ox) => {
      c.save(); c.translate(ox + s, y); c.rotate((r() - 0.5) * 0.5); c.globalAlpha = 0.5;
      cutGroup(c, [{ p: (p) => rrect(p, -s / 2, -s / 2, s, s, 3), fill: cols[i % 5] }], { b: 2.6, blur: 3 });
      c.restore();
    });
  }
  c.fillStyle = '#cdbb95';
  c.fillRect(0, 650, W, 70);
}

function layerMountains(c) {
  // montagnes de dossiers lointaines : silhouettes empilées, pâles
  const r = mulberry32(72);
  const cols = ['#e5d3a8', '#dcc89a', '#e8dab4', '#d6c294'];
  for (let k = 0; k < 5; k++) {
    const x = k * 410 + r() * 60, w = 360 + r() * 100, hh = 200 + r() * 140;
    wrapX(c, x - 20, w + 40, PER, (ox) => {
      cutGroup(c, [{ p: (p) => { p.moveTo(ox, 640); p.lineTo(ox + w * 0.12, 640 - hh * 0.45); p.lineTo(ox + w * 0.3, 640 - hh * 0.8); p.lineTo(ox + w * 0.5, 640 - hh); p.lineTo(ox + w * 0.72, 640 - hh * 0.62); p.lineTo(ox + w * 0.88, 640 - hh * 0.3); p.lineTo(ox + w, 640); p.closePath(); }, fill: cols[k % 4] }], { b: 3, blur: 5, sx: 2, sy: 3 });
      // strates de dossiers
      c.strokeStyle = 'rgba(110,80,40,0.28)'; c.lineWidth = 2.2;
      for (let y = 640 - 26; y > 640 - hh * 0.9; y -= 26) { c.beginPath(); c.moveTo(ox + w * 0.1 + (640 - y) * 0.1, y); c.lineTo(ox + w * 0.9 - (640 - y) * 0.2, y); c.stroke(); }
      for (let i = 0; i < 8; i++) {
        c.fillStyle = TABS[(i + k) % 6]; c.globalAlpha = 0.7;
        c.fillRect(ox + w * (0.15 + 0.1 * i), 640 - 20 - ((i * 37 + k * 17) % 120), 14, 6);
      }
      c.globalAlpha = 1;
    });
  }
  // feuilles suspendues à des ficelles
  for (let i = 0; i < 10; i++) {
    const x = 60 + i * 200 + r() * 60, l = 70 + r() * 130;
    c.strokeStyle = 'rgba(100,80,50,0.45)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x, l); c.stroke();
    c.save(); c.translate(x, l + 20); c.rotate((r() - 0.5) * 0.4); c.globalAlpha = 0.6;
    cutGroup(c, [{ p: (p) => rrect(p, -18, -22, 36, 44, 2), fill: '#fffdf4' }], { b: 2.4, blur: 3 });
    c.restore();
  }
}

function monitor(c, x, yb, s) {
  cutGroup(c, [{ p: (p) => rrect(p, x - 70 * s, yb - 100 * s, 140 * s, 90 * s, 7), fill: '#3a4650' }, { p: (p) => rrect(p, x - 14 * s, yb - 10 * s, 28 * s, 10 * s, 2), fill: '#3a4650' }], { b: 2.8, blur: 3 });
  c.fillStyle = '#fbfdf7';
  c.fillRect(x - 62 * s, yb - 92 * s, 124 * s, 74 * s);
  c.fillStyle = '#3d8e5a';
  c.fillRect(x - 62 * s, yb - 92 * s, 124 * s, 10 * s);
  c.strokeStyle = 'rgba(30,95,116,0.4)'; c.lineWidth = 1;
  for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(x - 62 * s + i * 24.8 * s, yb - 92 * s); c.lineTo(x - 62 * s + i * 24.8 * s, yb - 18 * s); c.stroke(); }
  for (let j = 1; j < 6; j++) { c.beginPath(); c.moveTo(x - 62 * s, yb - 92 * s + j * 12 * s); c.lineTo(x + 62 * s, yb - 92 * s + j * 12 * s); c.stroke(); }
  c.fillStyle = 'rgba(229,72,59,0.6)'; c.fillRect(x - 37 * s, yb - 56 * s, 24.8 * s, 12 * s);
  c.fillStyle = 'rgba(242,182,50,0.6)'; c.fillRect(x + 12 * s, yb - 44 * s, 24.8 * s, 12 * s);
}

function cabinet(c, x, yb, s, col) {
  cutGroup(c, [{ p: (p) => rrect(p, x - 40 * s, yb - 150 * s, 80 * s, 150 * s, 5), fill: col }], { b: 2.6, blur: 3 });
  for (let i = 0; i < 3; i++) {
    c.fillStyle = 'rgba(255,255,255,0.28)';
    c.beginPath(); rrect(c, x - 34 * s, yb - 144 * s + i * 48 * s, 68 * s, 42 * s, 3); c.fill();
    c.fillStyle = '#fffdf4'; c.fillRect(x - 12 * s, yb - 128 * s + i * 48 * s, 24 * s, 10 * s);
    c.fillStyle = '#6a7680'; c.fillRect(x - 8 * s, yb - 112 * s + i * 48 * s, 16 * s, 4 * s);
  }
}

function layerMid(c, W) {
  const r = mulberry32(73);
  cutGroup(c, [{ p: (p) => rrect(p, -10, 596, W + 20, 140, 4), fill: '#cdb98d' }], { b: 3, blur: 6, sx: 0, sy: -2 });
  c.fillStyle = '#e8dcba';
  c.fillRect(0, 596, W, 12);
  for (let i = 0; i < 8; i++) {
    const x = 120 + i * 256 + (r() - 0.5) * 40;
    wrapX(c, x - 110, 220, PER, (ox) => {
      const cx = ox + 110;
      if (i % 4 === 0) monitor(c, cx, 596, 1);
      else if (i % 4 === 1) cabinet(c, cx, 596, 1, ['#9fc0d8', '#b8d6a8', '#e6b0c0'][Math.floor(r() * 3)]);
      else if (i % 4 === 2) { // tas de dossiers en vrac
        for (let k = 0; k < 6; k++) folder(c, cx - 70 + (k % 3) * 46 + (r() - 0.5) * 14, 596 - Math.floor(k / 3) * 22, 60, 20, [P.manila, '#a9cbe6', '#cfe6b8', '#f2c0cc'][k % 4], TABS[k % 6]);
        c.save(); c.translate(cx + 40, 520); c.rotate(0.3); cutGroup(c, [{ p: (p) => rrect(p, -22, -28, 44, 56, 2), fill: '#fffdf4' }], { b: 2.4, blur: 3 }); c.restore();
      } else cabinet(c, cx, 596, 0.9, ['#e6c070', '#a8d0c8', '#c8b0e0'][Math.floor(r() * 3)]);
    });
  }
}

function layerNearPapers(c) {
  const r = mulberry32(74);
  c.globalAlpha = 0.9;
  const cols = ['#fffdf4', P.yellow, P.pink, P.green, P.blue, P.orange, P.violet];
  for (let i = 0; i < 20; i++) {
    const x = r() * PER, y = r() * 720, s = 30 + r() * 36, a = r() * 6.28;
    wrapX(c, x - s, s * 2, PER, (ox) => {
      c.save(); c.translate(ox + s, y); c.rotate(a);
      const col = cols[i % 7];
      c.globalAlpha = i % 3 ? 0.55 : 0.85;
      cutGroup(c, [{ p: (p) => rrect(p, -s / 2, -s * 0.6, s, s * 1.2, 2), fill: col }], { b: 2.6, blur: 3 });
      c.strokeStyle = 'rgba(30,52,64,0.4)'; c.lineWidth = 1.5;
      for (let j = 0; j < 3; j++) { c.beginPath(); c.moveTo(-s * 0.35, -s * 0.35 + j * s * 0.3); c.lineTo(s * 0.3, -s * 0.35 + j * s * 0.3); c.stroke(); }
      c.restore();
    });
  }
  c.globalAlpha = 0.6;
  c.strokeStyle = '#8a97a0'; c.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const x = r() * PER, y = 100 + r() * 560;
    wrapX(c, x - 20, 40, PER, (ox) => { c.beginPath(); c.moveTo(ox + 6, y + 30); c.lineTo(ox + 6, y); c.arc(ox + 14, y, 8, Math.PI, 0); c.lineTo(ox + 22, y + 26); c.stroke(); });
  }
  c.globalAlpha = 1;
}

export const w7 = {
  id: 'w7',
  palette: P,
  terrain: { border: 5, junction: 0, cellPath, paintCell, plank, grain: 0.6 },
  background: [
    { factor: 0.05, draw: layerWall },
    { factor: 0.14, draw: layerMountains },
    { factor: 0.3, draw: layerMid },
    { factor: 0.55, draw: layerNearPapers },
  ],
};

// ======================= Thème micro-w7 : fibres de papier et encre qui diffuse =======================
const microCell = roundCellPath(12);

function fibers(c, n, seed, x0, y0, x1, y1, col, lw, len) {
  const r = mulberry32(seed);
  c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), a = r() * Math.PI * 2, l = len * (0.5 + r());
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.cos(a + 1) * l * 0.5, y + Math.sin(a + 1) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    c.stroke();
  }
}

function inkBloom(c, x, y, r, a, col = '#2a2f8f') {
  c.save();
  c.globalAlpha = a;
  c.fillStyle = rad(c, x, y, 0, r, [[0, alpha(col, 0.9)], [0.4, alpha(col, 0.45)], [1, alpha(col, 0)]]);
  c.fillRect(x - r, y - r, r * 2, r * 2);
  // capillaires : filaments qui s'écartent
  c.strokeStyle = alpha(col, 0.55); c.lineWidth = Math.max(1.5, r * 0.025); c.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const an = (i / 14) * Math.PI * 2 + hash2(Math.floor(x), i, 5) * 0.4, l = r * (0.7 + hash2(Math.floor(y), i, 6) * 0.5);
    c.beginPath(); c.moveTo(x + Math.cos(an) * r * 0.2, y + Math.sin(an) * r * 0.2);
    c.quadraticCurveTo(x + Math.cos(an + 0.4) * l * 0.6, y + Math.sin(an + 0.4) * l * 0.6, x + Math.cos(an + 0.2) * l, y + Math.sin(an + 0.2) * l);
    c.stroke();
  }
  c.restore();
}

function paintCellMicro(c, col, row, nb) {
  const h = (k) => hash2(col, row, k);
  c.fillStyle = rad(c, 32, 34, 6, 50, [[0, '#f1e3bb'], [0.7, '#e2cf9c'], [1, '#c9b27c']]);
  c.fillRect(-6, -6, 76, 76);
  // fibres de cellulose entrelacées
  c.save();
  c.beginPath(); rrect(c, -2, -2, 68, 68, 12); c.clip();
  fibers(c, 22, 100 + col * 7 + row * 13, 0, 0, 64, 64, 'rgba(120,85,40,0.5)', 1.6, 26);
  fibers(c, 14, 300 + col * 5 + row * 11, 0, 0, 64, 64, 'rgba(255,250,230,0.8)', 2, 22);
  c.restore();
  // goutte d'encre qui diffuse dans la fibre
  if (h(3) > 0.45 && nb.depth >= 1) inkBloom(c, 14 + h(4) * 36, 22 + h(5) * 30, 16 + h(6) * 8, 0.8);
  c.strokeStyle = 'rgba(120,85,40,0.6)'; c.lineWidth = 3;
  c.beginPath(); rrect(c, 4, 4, 56, 56, 12); c.stroke();
  // dessus praticable : ligne d'encre noire-bleue bien nette
  if (!nb.u) {
    c.fillStyle = '#1a2260';
    c.beginPath(); rrect(c, -2, -3, 68, 11, 5); c.fill();
    c.fillStyle = '#5a6ae0'; c.fillRect(0, -1, 64, 3);
    c.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(9 + i * 15.5, 4.5, 1.6, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = 'rgba(10,10,40,0.9)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-2, 8.5); c.lineTo(66, 8.5); c.stroke();
  }
  if (!nb.d) { c.fillStyle = 'rgba(40,25,5,0.35)'; c.fillRect(-6, 56, 76, 10); }
}

// '=' : mèche de fibres torsadées, perles d'encre
function plankMicro(c, x, y, w, seed) {
  const top = y + 5, hh = 18;
  const path = (k) => {
    for (let px = 0; px <= w; px += 10) { const yy = top + Math.sin((px + seed * 7) * 0.2) * 1.4; px ? k.lineTo(x + px, yy) : k.moveTo(x + px, yy); }
    for (let px = w; px >= 0; px -= 10) k.lineTo(x + px, top + hh + Math.sin((px + seed * 5) * 0.17) * 1.4);
    k.closePath();
  };
  cutGroup(c, [{ p: path, fill: '#d8bd84', line: '#4a3418', lw: 2 }], { b: 4.5, blur: 5, sx: 3, sy: 4 });
  c.save();
  c.beginPath(); path(c); c.clip();
  c.fillStyle = 'rgba(255,245,215,0.75)'; c.fillRect(x, top + 1, w, 4);
  c.strokeStyle = 'rgba(90,60,20,0.55)'; c.lineWidth = 2;
  for (let px = -10; px < w + 10; px += 12) { c.beginPath(); c.moveTo(x + px, top + hh); c.lineTo(x + px + 14, top); c.stroke(); }
  c.fillStyle = 'rgba(40,25,5,0.3)'; c.fillRect(x, top + 14, w, 6);
  c.restore();
  for (let px = 14; px < w; px += 26) {
    c.fillStyle = '#2a2f8f';
    c.beginPath(); c.arc(x + px, top + 9, 4.4, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 1.4; c.stroke();
  }
}

function mLayerBg(c, W, H) {
  c.fillStyle = lin(c, 0, 0, 0, H, [[0, '#2b2018'], [0.6, '#46361f'], [1, '#33271a']]);
  c.fillRect(0, 0, W, H);
  const r = mulberry32(75);
  const glows = [[300, 240, 'rgba(255,215,140,0.16)'], [1100, 470, 'rgba(255,190,110,0.12)'], [1800, 260, 'rgba(210,190,255,0.10)']];
  for (const [x, y, col] of glows) {
    wrapX(c, x - 450, 900, PER, (ox) => {
      c.fillStyle = rad(c, ox + 450, y, 10, 450, [[0, col], [1, col.replace(/[\d.]+\)$/, '0)')]]);
      c.fillRect(ox, 0, 900, H);
    });
  }
  fibers(c, 120, 11, 0, 0, PER, H, 'rgba(255,235,190,0.12)', 2.4, 120);
}

function mLayerBloom(c) {
  const r = mulberry32(76);
  for (let i = 0; i < 6; i++) {
    const x = (i + r() * 0.7) * 340, y = 120 + r() * 480, rr = 120 + r() * 80;
    wrapX(c, x - rr, rr * 2, PER, (ox) => inkBloom(c, ox + rr, y, rr, 0.35, i % 2 ? '#3a2f9a' : '#7a2f8a'));
  }
}

function mLayerFibMid(c) {
  fibers(c, 150, 21, 0, 0, PER, 720, 'rgba(255,240,205,0.3)', 3, 110);
  fibers(c, 70, 22, 0, 0, PER, 720, 'rgba(255,200,120,0.22)', 4, 150);
  const r = mulberry32(77);
  for (let i = 0; i < 6; i++) {
    const x = r() * PER, y = 80 + r() * 560, rr = 50 + r() * 40;
    wrapX(c, x - rr, rr * 2, PER, (ox) => inkBloom(c, ox + rr, y, rr, 0.5, '#2a2f8f'));
  }
}

function mLayerNear(c) {
  const r = mulberry32(78);
  fibers(c, 40, 31, 0, 0, PER, 720, 'rgba(255,250,230,0.55)', 5, 150);
  for (let i = 0; i < 18; i++) {
    const x = r() * PER, y = r() * 720, rr = 5 + r() * 14;
    c.fillStyle = rad(c, x, y, 0, rr * 1.6, [[0, 'rgba(70,80,220,0.75)'], [1, 'rgba(70,80,220,0)']]);
    c.fillRect(x - rr * 2, y - rr * 2, rr * 4, rr * 4);
  }
}

export const microW7 = {
  id: 'micro-w7',
  palette: P,
  terrain: { border: 5, junction: 9, cellPath: microCell, paintCell: paintCellMicro, plank: plankMicro, grain: 0.45, ghost: { fill: '#ffe9b0', edge: '#fffbea' } },
  background: [
    { factor: 0.05, draw: mLayerBg },
    { factor: 0.14, draw: mLayerBloom },
    { factor: 0.3, draw: mLayerFibMid },
    { factor: 0.55, draw: mLayerNear },
  ],
};

export const themes = { w7, 'micro-w7': microW7 };

// ======================= Ennemis =======================
// Tableur : feuille de calcul sur pattes, coin plié rouge et bord supérieur déchiré (72x56, origine 0.5,1)
function tableurFrame(c, name) {
  const stun = name === 'stun';
  const w = name === 'walk-1' ? 1 : 0;
  c.translate(36, 52);
  c.scale(0.94, 0.94);
  const sheetP = (x, y, ww, hh) => (k) => rrect(k, x, y, ww, hh, 3);
  if (stun) {
    c.translate(0, -1);
    c.save(); c.rotate(-0.1);
    cutGroup(c, [{ p: sheetP(-30, -22, 60, 20), fill: '#fbfdf7', line: DARK, lw: 2 }], { b: 3, blur: 3 });
    c.fillStyle = '#2e8b57'; c.fillRect(-29, -21, 12, 18);
    c.strokeStyle = 'rgba(30,95,116,0.45)'; c.lineWidth = 1;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-16 + i * 14, -21); c.lineTo(-16 + i * 14, -3); c.stroke(); }
    xEyes(c, 4, -12, 9);
    c.restore();
    dizzy(c, 0, -30);
    return;
  }
  // pattes en bandes de papier
  const fx = w ? [-12, 10] : [-9, 13];
  cutGroup(c, fx.map((px, i) => ({ p: (k) => ellipse(k, px, -3 - ((i + w) % 2 ? 3 : 0), 7, 3.8), fill: DARK })), { b: 2.2, blur: 2, sy: 2.5 });
  c.translate(0, w ? -1.5 : 0);
  // bord haut déchiré (silhouette hérissée)
  const body = (k) => {
    k.moveTo(-27, -8);
    k.lineTo(-27, -44);
    for (let i = 0; i < 7; i++) { k.lineTo(-27 + i * 7.7 + 3.85, -51 + (i % 2) * 2); k.lineTo(-27 + (i + 1) * 7.7, -44); }
    k.lineTo(27, -8);
    k.closePath();
  };
  cutGroup(c, [{ p: body, fill: '#fbfdf7', line: DARK, lw: 2 }], { b: 3, blur: 3 });
  c.save(); c.beginPath(); body(c); c.clip();
  c.fillStyle = '#2e8b57'; c.fillRect(-27, -46, 54, 9);
  c.strokeStyle = 'rgba(30,95,116,0.45)'; c.lineWidth = 1.1;
  for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(-27 + i * 13.5, -46); c.lineTo(-27 + i * 13.5, -8); c.stroke(); }
  for (let j = 0; j < 3; j++) { c.beginPath(); c.moveTo(-27, -37 + j * 10); c.lineTo(27, -37 + j * 10); c.stroke(); }
  c.fillStyle = 'rgba(229,72,59,0.75)'; c.fillRect(-27, -17, 13.5, 9);
  c.fillStyle = 'rgba(242,182,50,0.8)'; c.fillRect(13.5, -27, 13.5, 10);
  c.restore();
  // coin d'erreur rouge
  c.fillStyle = '#e5483b';
  c.beginPath(); c.moveTo(27, -44); c.lineTo(17, -44); c.lineTo(27, -35); c.closePath(); c.fill();
  angryEyes(c, 0, -26, 8, 4.8, 1.4);
  c.strokeStyle = DARK; c.lineWidth = 2; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-9, -13); c.lineTo(-4.5, -17); c.lineTo(0, -13); c.lineTo(4.5, -17); c.lineTo(9, -13); c.stroke();
  c.fillStyle = '#fff'; c.fillRect(-22, -33.4, 0, 0);
}

// Post-it volant : carré rose aux ailes de papier plié (64x64, origine centre)
function postitFrame(c, name) {
  c.translate(32, 32);
  if (name === 'pop') {
    popBurst(c, ['#ff5fa2', '#ffe66d', '#ffffff']);
    for (const [x, y, a] of [[-14, -10, 0.5], [12, 12, -0.7], [14, -14, 1.2]]) { c.save(); c.translate(x, y); c.rotate(a); cutGroup(c, [{ p: (k) => rrect(k, -5, -5, 10, 10, 1), fill: '#ff5fa2' }], { b: 1.6, blur: 1 }); c.restore(); }
    return;
  }
  const k = name === 'float-1' ? 1 : 0;
  c.scale(0.9, 0.9);
  c.translate(0, k ? -1.5 : 0);
  // ailes
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    const up = k ? -16 : 6;
    cutGroup(c, [{ p: (p) => { p.moveTo(16, -4); p.lineTo(30, -6 + up * 0.8); p.lineTo(26, 2 + up * 0.4); p.lineTo(31, 10 + up * 0.2); p.lineTo(16, 10); p.closePath(); }, fill: '#fff', line: DARK, lw: 1.6 }], { b: 2.2, blur: 2 });
    c.strokeStyle = 'rgba(30,52,64,0.4)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(18, 2); c.lineTo(27, 2 + up * 0.35); c.stroke();
    c.restore();
  }
  c.save();
  c.rotate(k ? 0.07 : -0.07);
  const sq = (p) => { p.moveTo(-20, -20); p.lineTo(20, -20); p.lineTo(20, 8); p.lineTo(8, 20); p.lineTo(-20, 20); p.closePath(); };
  cutGroup(c, [{ p: sq, fill: '#ff5fa2', line: DARK, lw: 2 }], { b: 3, blur: 3 });
  c.fillStyle = '#d63b82'; c.fillRect(-19, -19, 38, 6);
  // coin qui se décolle
  c.fillStyle = '#ffa6cb'; c.strokeStyle = DARK; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(20, 8); c.lineTo(8, 20); c.lineTo(8, 8); c.closePath(); c.fill(); c.stroke();
  angryEyes(c, 0, -3, 8, 4.6, 1.2);
  c.strokeStyle = DARK; c.lineWidth = 2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-8, 10); c.lineTo(-4, 7); c.lineTo(0, 10); c.lineTo(4, 7); c.stroke();
  c.restore();
}

// Classeur : roue de feuilles à pointes autour d'un disque bleu nuit (72x72, origine centre ; rotation faite en code)
function classeurFrame(c, name) {
  const stun = name === 'stun';
  c.translate(36, 36);
  const n = 12, L = stun ? 29 : 33;
  const blades = (p) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca;
      const r0 = 15, wd = stun ? 4.2 : 5.2;
      p.moveTo(ca * r0 + px * wd, sa * r0 + py * wd);
      p.lineTo(ca * L + px * 1.4, sa * L + py * 1.4);
      p.lineTo(ca * (L + 1.5), sa * (L + 1.5));
      p.lineTo(ca * L - px * 1.4, sa * L - py * 1.4);
      p.lineTo(ca * r0 - px * wd, sa * r0 - py * wd);
      p.closePath();
    }
  };
  cutGroup(c, [{ p: blades, fill: stun ? '#d8d2c0' : '#fff5dc', line: DARK, lw: 1.8 }], { b: 3, blur: 3 });
  c.fillStyle = stun ? '#b8b0a0' : '#e8693a';
  for (let i = 0; i < n; i += 2) {
    const a = (i / n) * Math.PI * 2;
    c.save(); c.rotate(a); c.beginPath(); c.moveTo(18, -3); c.lineTo(L - 4, -1); c.lineTo(L - 4, 1); c.lineTo(18, 3); c.closePath(); c.fill(); c.restore();
  }
  cutGroup(c, [{ p: (k) => circle(k, 0, 0, 19), fill: stun ? '#6a7690' : '#2a3f6a', line: DARK, lw: 2 }], { b: 2.4, blur: 2 });
  // levier métallique (dos du classeur)
  c.strokeStyle = '#c9d2da'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.arc(0, 0, 15.5, 0.3, 1.2); c.stroke();
  // étiquette blanche avec les yeux
  cutGroup(c, [{ p: (k) => rrect(k, -13, -10, 26, 20, 3), fill: '#fffdf4', line: DARK, lw: 1.4 }], { b: 1.6, blur: 1, shadow: false });
  if (stun) { xEyes(c, 0, 0, 6); return; }
  angryEyes(c, 0, 0.5, 6, 3.8, 1);
}

// ======================= Boss : le Grand Désordre (320x288, origine 0.5,0.5) =======================
// Dessin partagé avec la planche de fin : w567-desordre.js.

// ======================= Projectile et vague =======================
function projDraw(c) {
  c.translate(24, 24);
  c.rotate(0.5);
  // traînée de feuilles
  for (const [x, y, a] of [[-18, -14, 0.5], [-24, -4, -0.3], [-16, 8, 0.9]]) {
    c.save(); c.translate(x, y); c.rotate(a);
    cutGroup(c, [{ p: (k) => rrect(k, -5, -6, 10, 12, 1), fill: '#fffdf4', line: DARK, lw: 1.2 }], { b: 1.8, blur: 2 });
    c.restore();
  }
  // classeur lancé : couverture rouge, dos blanc, mécanisme argenté, pages qui dépassent
  cutGroup(c, [{ p: (k) => rrect(k, -15, -19, 32, 38, 3), fill: '#fffdf4', line: DARK, lw: 1.6 }], { b: 2.6, blur: 2 });
  cutGroup(c, [{ p: (k) => rrect(k, -17, -19, 29, 38, 3), fill: '#d6483a', line: DARK, lw: 2 }], { b: 3, blur: 3 });
  c.fillStyle = '#fffdf4'; c.fillRect(-12, -9, 20, 12);
  c.strokeStyle = 'rgba(30,52,64,0.5)'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(-9, -5); c.lineTo(5, -5); c.moveTo(-9, 0); c.lineTo(3, 0); c.stroke();
  c.fillStyle = '#c9d2da'; c.strokeStyle = DARK; c.lineWidth = 1.2;
  for (const y of [-12, 12]) { c.beginPath(); c.arc(-13, y, 2.6, 0, Math.PI * 2); c.fill(); c.stroke(); }
  c.fillStyle = '#ffe66d'; c.beginPath(); c.moveTo(8, 14); c.lineTo(8, 19); c.lineTo(3, 19); c.closePath(); c.fill();
}

function waveDraw(c) {
  c.translate(48, 60);
  // vague de feuilles : feuilles empilées en arc qui déferle
  const sheets = [
    [-38, -8, 0.35, '#fffdf4'], [-26, -22, 0.7, '#f4f1e6'], [-10, -36, 1.0, '#fffdf4'], [8, -44, 1.5, '#ffe66d'],
    [24, -38, 2.1, '#fffdf4'], [36, -22, 2.5, '#f28fad'], [42, -8, 2.9, '#f4f1e6'], [0, -14, 1.2, '#b8f08a'], [-18, -12, 0.5, '#9fd8f2'], [20, -14, 2.2, '#fffdf4'],
  ];
  for (const [x, y, a, col] of sheets) {
    c.save(); c.translate(x, y); c.rotate(a);
    cutGroup(c, [{ p: (k) => rrect(k, -13, -9, 26, 18, 1.5), fill: col, line: DARK, lw: 1.5 }], { b: 2.4, blur: 3 });
    c.strokeStyle = 'rgba(30,52,64,0.4)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(-8, -3); c.lineTo(8, -3); c.moveTo(-8, 3); c.lineTo(4, 3); c.stroke();
    c.restore();
  }
  // trait d'encre au sol (ligne de danger)
  c.fillStyle = DARK;
  c.fillRect(-46, -1.8, 92, 3.6);
}

export function makeSprites(scene) {
  atlas(scene, 'tableur', 72, 56, ['walk-0', 'walk-1', 'stun'], tableurFrame, 0.4);
  atlas(scene, 'postit', 64, 64, ['float-0', 'float-1', 'pop'], postitFrame, 0.35);
  atlas(scene, 'classeur', 72, 72, ['roll', 'stun'], classeurFrame, 0.4);
  atlas(scene, 'desordre', 320, 288, ['idle', 'charge', 'open', 'hurt', 'ko'], drawDesordreFrame, 0.4);
  single(scene, 'desordre-proj', 48, 48, projDraw, 0.3);
  single(scene, 'desordre-wave', 96, 64, waveDraw, 0.3);
}
