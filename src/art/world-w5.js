// Monde 5 « Plateforme d'instruments » (séquenceurs, spectromètres, plannings muraux, câbles ; anthracite, bleu électrique,
// jaune signalétique), chargé à la demande par ensureWorldArt (D12).
// Contenu : thèmes w5 et micro-w5, ennemis doublon / notif / horloge, boss sequenceur, sequenceur-proj, sequenceur-wave.
import {
  DARK, angryEyes, xEyes, dizzy, jitterCellPath, roundCellPath, stripes, popBurst, hurtStars, puffs, bossEyes,
  mulberry32, hash2, cutGroup, rrect, circle, ellipse, poly, lin, rad, star, alpha, mix,
} from './w567-common.js';
import { atlas, single, wrapX, fillPath } from './util.js';

const P = {
  coal: '#2b323c', coalMid: '#3b4552', coalDeep: '#1d232b', steel: '#8997a9', steelLt: '#c3ceda', ink: '#0e131a',
  blue: '#2f6bff', blueLt: '#7fa8ff', yellow: '#ffd21f', white: '#f4f6fa', red: '#ff5a3c', orange: '#ff8a2a', green: '#4dd18a',
  navy: '#0a1642', glowB: '#4aa3ff', glowY: '#ffe14a',
};

// ======================= Thème w5 : terrain =======================
const cellPath = jitterCellPath(2.0, 21);

function paintCell(c, col, row, nb) {
  const h = (k) => hash2(col, row, k);
  const t = Math.min(nb.depth, 3) / 3;
  const base = mix(P.coalMid, P.coalDeep, t * 0.8);
  c.fillStyle = base;
  c.fillRect(-4, -4, 72, 72);
  // unités de rack : joints horizontaux
  c.fillStyle = 'rgba(255,255,255,0.07)';
  for (let y = 16; y < 64; y += 16) c.fillRect(-4, y, 72, 1.5);
  c.fillStyle = 'rgba(0,0,0,0.35)';
  for (let y = 17.5; y < 64; y += 16) c.fillRect(-4, y, 72, 2);
  if (nb.depth >= 1) {
    const k = h(3);
    if (k < 0.3) { // grille d'aération
      c.fillStyle = 'rgba(8,12,18,0.85)';
      for (let i = 0; i < 5; i++) { c.beginPath(); rrect(c, 12, 14 + i * 7, 40, 3.6, 1.8); c.fill(); }
    } else if (k < 0.55) { // mini-écran de planning
      c.fillStyle = '#0c1a3a';
      c.beginPath(); rrect(c, 9, 12, 46, 36, 4); c.fill();
      c.strokeStyle = P.blueLt; c.lineWidth = 1.6; c.stroke();
      const cols = [P.glowB, P.yellow, P.green, P.orange];
      for (let i = 0; i < 4; i++) {
        c.fillStyle = cols[(i + Math.floor(h(5) * 4)) % 4];
        c.fillRect(13 + (i % 2) * 20, 17 + i * 7.4, 12 + h(6 + i) * 8, 4.6);
      }
    } else if (k < 0.75) { // câble bleu vertical avec étiquette jaune
      c.strokeStyle = '#0b1220'; c.lineWidth = 9; c.lineCap = 'round';
      c.beginPath(); c.moveTo(20 + h(8) * 24, -4); c.lineTo(20 + h(8) * 24, 68); c.stroke();
      c.strokeStyle = P.blue; c.lineWidth = 5;
      c.beginPath(); c.moveTo(20 + h(8) * 24, -4); c.lineTo(20 + h(8) * 24, 68); c.stroke();
      c.fillStyle = P.yellow; c.fillRect(14 + h(8) * 24, 24, 12, 8);
    }
  }
  // voyants
  if (nb.depth >= 1 && h(11) > 0.5) {
    const lc = [P.green, P.glowB, P.red];
    for (let i = 0; i < 3; i++) {
      c.fillStyle = lc[i];
      c.beginPath(); c.arc(50 + i * 0 , 14 + i * 9, 2.6, 0, Math.PI * 2); c.fill();
    }
  }
  // vis aux coins
  c.fillStyle = 'rgba(200,215,235,0.45)';
  for (const [x, y] of [[6, 6], [58, 6], [6, 58], [58, 58]]) { c.beginPath(); c.arc(x, y, 1.8, 0, Math.PI * 2); c.fill(); }
  if (!nb.l) { c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(-4, -4, 5, 72); }
  if (!nb.r) { c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(60, -4, 8, 72); }
  if (!nb.d) { c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(-4, 58, 72, 10); }
  // dessus praticable : bande jaune signalétique à hachures, très lisible
  if (!nb.u) {
    stripes(c, -4, -6, 72, 17, P.yellow, P.ink, 8);
    c.fillStyle = '#fff6b0';
    c.fillRect(-4, -6, 72, 3);
    c.fillStyle = P.ink;
    c.fillRect(-4, 11, 72, 2.4);
    c.fillStyle = P.blue;
    c.fillRect(-4, 13.4, 72, 2.6);
  }
}

// '=' : chemin de câbles en caillebotis métallique, bords jaunes, câble bleu dessous
function plank(c, x, y, w, seed) {
  const top = y + 3, hh = 22;
  const edge = (xx, yy, k) => [xx, yy + (hash2(Math.floor(xx / 16), seed, k) - 0.5) * 1.6];
  const path = (k) => {
    for (let px = 0; px <= w; px += 16) { const p = edge(x + px, top, 1); px ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1]); }
    for (let px = w; px >= 0; px -= 16) { const p = edge(x + px, top + hh, 2); k.lineTo(p[0], p[1]); }
    k.closePath();
  };
  cutGroup(c, [{ p: path, fill: '#9eacbd', line: P.ink, lw: 2 }], { b: 4.5, blur: 5, sx: 3, sy: 4 });
  c.save();
  c.beginPath();
  path(c);
  c.clip();
  c.fillStyle = '#6f7e91';
  c.fillRect(x - 2, top + 12, w + 4, 14);
  c.fillStyle = P.ink;
  for (let px = 6; px < w - 2; px += 12) { c.beginPath(); rrect(c, x + px, top + 5, 7, 5, 2); c.fill(); }
  stripes(c, x - 2, top, w + 4, 5, P.yellow, P.ink, 6);
  c.fillStyle = P.blue;
  c.fillRect(x - 2, top + 17, w + 4, 3.4);
  c.restore();
}

// ======================= Thème w5 : décor =======================
const PER = 2048;

function layerWall(c, W, H) {
  c.fillStyle = lin(c, 0, 0, 0, H, [[0, '#1c2b44'], [0.55, '#2e4a74'], [1, '#233a5c']]);
  c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,0.05)';
  for (let x = 0; x < W; x += 256) c.fillRect(x, 0, 3, H);
  c.fillStyle = 'rgba(0,0,0,0.12)';
  for (let x = 0; x < W; x += 256) c.fillRect(x + 3, 0, 5, H);
  // plafonniers
  for (let k = 0; k < 8; k++) {
    const x = 64 + k * 256;
    c.fillStyle = rad(c, x + 64, 40, 4, 160, [[0, 'rgba(190,220,255,0.35)'], [1, 'rgba(190,220,255,0)']]);
    c.fillRect(x - 100, 0, 330, 220);
    cutGroup(c, [{ p: (p) => rrect(p, x, 14, 128, 14, 5), fill: '#dfeaff' }], { b: 2, blur: 3, sx: 0, sy: 2 });
  }
  c.fillStyle = '#16233a';
  c.fillRect(0, 640, W, 80);
  stripes(c, 0, 636, W, 6, P.yellow, '#16233a', 10);
}

function planningBoard(c, x, y, w, h, seed, a) {
  c.save();
  c.globalAlpha = a;
  cutGroup(c, [{ p: (p) => rrect(p, x, y, w, h, 6), fill: '#dbe7f8' }], { b: 3, blur: 5, sx: 2, sy: 3 });
  c.fillStyle = P.blue;
  c.fillRect(x, y, w, 20);
  c.fillStyle = '#fff';
  for (let i = 0; i < 5; i++) c.fillRect(x + 10 + i * ((w - 20) / 5), y + 7, 14, 5);
  c.strokeStyle = 'rgba(30,60,110,0.35)';
  c.lineWidth = 1.5;
  const cw = (w - 16) / 5, rh = (h - 36) / 4;
  for (let i = 0; i <= 5; i++) { c.beginPath(); c.moveTo(x + 8 + i * cw, y + 26); c.lineTo(x + 8 + i * cw, y + h - 8); c.stroke(); }
  for (let j = 0; j <= 4; j++) { c.beginPath(); c.moveTo(x + 8, y + 26 + j * rh); c.lineTo(x + w - 8, y + 26 + j * rh); c.stroke(); }
  const cols = [P.blue, P.yellow, P.orange, P.green, '#c15bff'];
  for (let i = 0; i < 9; i++) {
    const cx = Math.floor(hash2(seed, i, 1) * 5), cy = Math.floor(hash2(seed, i, 2) * 4);
    const span = 1 + Math.floor(hash2(seed, i, 3) * 2);
    c.fillStyle = cols[Math.floor(hash2(seed, i, 4) * 5)];
    c.beginPath();
    rrect(c, x + 10 + cx * cw, y + 28 + cy * rh, Math.min(span, 5 - cx) * cw - 4, rh - 4, 3);
    c.fill();
  }
  c.restore();
}

function layerBoards(c) {
  for (let k = 0; k < 4; k++) {
    const x = 90 + k * 512;
    wrapX(c, x - 10, 340, PER, (ox) => planningBoard(c, ox, 150 + (k % 2) * 40, 300, 200, 11 + k, 0.5));
    // horloge murale
    wrapX(c, x + 330, 80, PER, (ox) => {
      cutGroup(c, [{ p: (p) => circle(p, ox + 40, 130 + (k % 2) * 40, 36), fill: '#e8f0fb' }], { b: 3, blur: 4 });
      c.strokeStyle = '#26324a'; c.lineWidth = 3; c.lineCap = 'round';
      c.beginPath(); c.moveTo(ox + 40, 130 + (k % 2) * 40); c.lineTo(ox + 40, 108 + (k % 2) * 40); c.moveTo(ox + 40, 130 + (k % 2) * 40); c.lineTo(ox + 54, 138 + (k % 2) * 40); c.stroke();
    });
  }
  c.fillStyle = 'rgba(20,30,50,0.22)';
  c.fillRect(0, 560, PER, 160);
}

function instrument(c, x, yb, kind, s, col) {
  const b = (p, fill) => cutGroup(c, [{ p, fill }], { b: 2.6, blur: 3, sx: 1.5, sy: 2 });
  if (kind === 'seq') { // séquenceur : caisson, écran, fente de lame
    b((p) => rrect(p, x - 70 * s, yb - 170 * s, 140 * s, 170 * s, 10), col);
    fillPath(c, (p) => rrect(p, x - 52 * s, yb - 150 * s, 104 * s, 62 * s, 6), '#0d1d44', P.blueLt, 2);
    c.fillStyle = P.glowB;
    for (let i = 0; i < 5; i++) c.fillRect(x - 44 * s + i * 18 * s, yb - 100 * s - (i % 3) * 8 * s, 10 * s, (14 + (i % 3) * 8) * s);
    c.fillStyle = '#0c1220';
    c.fillRect(x - 40 * s, yb - 70 * s, 80 * s, 10 * s);
    stripes(c, x - 70 * s + 4, yb - 20 * s, 132 * s, 10 * s, P.yellow, P.ink, 7);
  } else if (kind === 'spec') { // spectromètre : long banc avec tube
    b((p) => rrect(p, x - 100 * s, yb - 60 * s, 200 * s, 60 * s, 8), col);
    b((p) => rrect(p, x - 80 * s, yb - 100 * s, 120 * s, 40 * s, 14), mix(col, '#ffffff', 0.18));
    fillPath(c, (p) => circle(p, x + 62 * s, yb - 90 * s, 16 * s), '#dcebff', P.ink, 2);
    c.fillStyle = rad(c, x + 62 * s, yb - 90 * s, 2, 12 * s, [[0, '#ffffff'], [1, P.glowB]]);
    c.beginPath(); c.arc(x + 62 * s, yb - 90 * s, 11 * s, 0, Math.PI * 2); c.fill();
    c.fillStyle = P.yellow;
    c.fillRect(x - 90 * s, yb - 26 * s, 24 * s, 6 * s);
  } else { // baie de serveurs
    b((p) => rrect(p, x - 44 * s, yb - 210 * s, 88 * s, 210 * s, 8), col);
    for (let i = 0; i < 9; i++) {
      c.fillStyle = 'rgba(8,12,18,0.7)';
      c.fillRect(x - 36 * s, yb - 198 * s + i * 22 * s, 72 * s, 14 * s);
      c.fillStyle = [P.green, P.glowB, P.yellow][i % 3];
      c.beginPath(); c.arc(x + 28 * s, yb - 191 * s + i * 22 * s, 2.6 * s, 0, Math.PI * 2); c.fill();
    }
  }
}

function layerInstruments(c, W) {
  const r = mulberry32(502);
  cutGroup(c, [{ p: (p) => rrect(p, -10, 596, W + 20, 140, 4), fill: '#3a4c69' }], { b: 3, blur: 6, sx: 0, sy: -2 });
  c.fillStyle = '#51668a';
  c.fillRect(0, 596, W, 12);
  const kinds = ['seq', 'spec', 'rack', 'seq', 'spec', 'rack', 'seq', 'spec'];
  for (let i = 0; i < 8; i++) {
    const x = 120 + i * 256 + (r() - 0.5) * 36;
    const col = ['#5b6f8c', '#67809f', '#53668a', '#6d7f9a'][i % 4];
    wrapX(c, x - 110, 220, PER, (ox) => instrument(c, ox + 110, 596, kinds[i], 0.95 + r() * 0.1, col));
  }
}

function cableLoop(c, x0, x1, ytop, sag, w, col) {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x0, ytop);
  c.bezierCurveTo(x0 + (x1 - x0) * 0.2, ytop + sag * 1.3, x0 + (x1 - x0) * 0.8, ytop + sag * 1.3, x1, ytop);
  c.stroke();
}

function layerNearCables(c) {
  const r = mulberry32(503);
  c.globalAlpha = 0.9;
  for (let i = 0; i < 6; i++) {
    const x = i * 360 + r() * 100, len = 260 + r() * 160, sag = 90 + r() * 140;
    wrapX(c, x - 20, len + 40, PER, (ox) => {
      cableLoop(c, ox, ox + len, -10, sag, 11, '#0c111a');
      cableLoop(c, ox, ox + len, -10, sag, 5, i % 2 ? P.blue : '#3a465a');
      const tx = ox + len / 2, ty = -10 + sag * 0.98;
      c.fillStyle = P.yellow; c.strokeStyle = '#fff'; c.lineWidth = 2;
      c.beginPath(); rrect(c, tx - 14, ty - 4, 28, 14, 3); c.fill(); c.stroke();
    });
  }
  // blocs d'agenda flottants (clin d'œil à la mécanique du monde)
  c.globalAlpha = 0.55;
  const cols = [P.blue, P.yellow, P.orange, P.green];
  for (let i = 0; i < 6; i++) {
    const x = 120 + i * 340 + r() * 60, y = 420 + r() * 220;
    wrapX(c, x - 30, 80, PER, (ox) => cutGroup(c, [{ p: (p) => rrect(p, ox, y, 56 + (i % 2) * 24, 34, 5), fill: cols[i % 4] }], { b: 3, blur: 4 }));
  }
  c.globalAlpha = 1;
}

export const w5 = {
  id: 'w5',
  palette: P,
  terrain: { border: 5, junction: 0, cellPath, paintCell, plank, grain: 0.5 },
  background: [
    { factor: 0.05, draw: layerWall },
    { factor: 0.14, draw: layerBoards },
    { factor: 0.3, draw: layerInstruments },
    { factor: 0.55, draw: layerNearCables },
  ],
};

// ======================= Thème micro-w5 : séquençage d'ADN =======================
const microCell = roundCellPath(20);

function paintCellMicro(c, col, row, nb) {
  const h = (k) => hash2(col, row, k);
  c.fillStyle = rad(c, 32, 34, 6, 50, [[0, '#14307a'], [0.65, '#0c1d56'], [1, '#08123a']]);
  c.fillRect(-6, -6, 76, 76);
  c.strokeStyle = alpha(P.glowB, 0.85);
  c.lineWidth = 4;
  c.beginPath(); rrect(c, 5, 5, 54, 54, 18); c.stroke();
  c.strokeStyle = alpha('#bfe0ff', 0.4);
  c.lineWidth = 1.5;
  c.beginPath(); rrect(c, 9.5, 9.5, 45, 45, 15); c.stroke();
  // brin d'ADN séquencé : échelle ondulée jaune et bleue
  const ph = h(2) * 6;
  c.lineCap = 'round';
  for (const [col2, sgn] of [[P.glowY, 1], [P.glowB, -1]]) {
    c.strokeStyle = alpha(col2, 0.9);
    c.lineWidth = 3;
    c.beginPath();
    for (let i = 0; i <= 12; i++) { const px = 8 + i * 4.0, py = 33 + Math.sin(i * 0.9 + ph) * 11 * sgn; i ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.stroke();
  }
  c.strokeStyle = 'rgba(255,255,255,0.45)';
  c.lineWidth = 1.4;
  for (let i = 0; i <= 12; i += 2) { const px = 8 + i * 4.0, a = Math.sin(i * 0.9 + ph) * 11; c.beginPath(); c.moveTo(px, 33 + a); c.lineTo(px, 33 - a); c.stroke(); }
  // bases colorées
  const bc = ['#4dd18a', '#ff5a8a', P.glowY, P.glowB];
  for (let i = 0; i < 4; i++) { c.fillStyle = bc[(i + Math.floor(h(4) * 4)) % 4]; c.beginPath(); c.arc(14 + i * 12, 52, 2.8, 0, Math.PI * 2); c.fill(); }
  if (!nb.u) {
    c.fillStyle = P.glowY;
    c.beginPath(); rrect(c, -2, -3, 68, 11, 5); c.fill();
    c.fillStyle = '#fff6c0'; c.fillRect(0, -1, 64, 3.5);
    c.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(9 + i * 15.5, 4.5, 1.8, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = 'rgba(60,40,0,0.85)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-2, 8.5); c.lineTo(66, 8.5); c.stroke();
  }
  if (!nb.d) { c.fillStyle = 'rgba(0,0,20,0.4)'; c.fillRect(-6, 56, 76, 10); }
}

function plankMicro(c, x, y, w, seed) {
  const top = y + 5, hh = 18;
  const path = (k) => {
    for (let px = 0; px <= w; px += 12) { const yy = top + Math.sin((px + seed * 7) * 0.12) * 1.2; px ? k.lineTo(x + px, yy) : k.moveTo(x + px, yy); }
    for (let px = w; px >= 0; px -= 12) k.lineTo(x + px, top + hh + Math.sin((px + seed * 5) * 0.1) * 1.2);
    k.closePath();
  };
  cutGroup(c, [{ p: path, fill: '#2a64ff', line: '#07143a', lw: 2 }], { b: 4.5, blur: 5, sx: 3, sy: 4 });
  c.save();
  c.beginPath(); path(c); c.clip();
  c.fillStyle = 'rgba(190,220,255,0.85)'; c.fillRect(x, top + 1, w, 4);
  c.fillStyle = 'rgba(5,15,70,0.5)'; c.fillRect(x, top + 13, w, 6);
  c.restore();
  const bc = ['#4dd18a', '#ff5a8a', P.glowY, '#ffffff'];
  for (let px = 10, i = 0; px < w; px += 20, i++) {
    c.fillStyle = bc[(i + seed) % 4];
    c.beginPath(); c.arc(x + px, top + 9, 4.5, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#07143a'; c.lineWidth = 1.4; c.stroke();
  }
}

function helix(c, x, y0, len, amp, ph, a) {
  const step = 9;
  c.save();
  c.globalAlpha = a;
  c.lineCap = 'round';
  for (let i = 0; i <= len / step; i += 2) {
    const y = y0 + i * step, dx = Math.sin(i * 0.5 + ph) * amp;
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x + dx, y); c.lineTo(x - dx, y); c.stroke();
  }
  for (const [col, sgn] of [[P.glowY, 1], [P.glowB, -1]]) {
    c.strokeStyle = col; c.lineWidth = 5;
    c.beginPath();
    for (let i = 0; i <= len / step; i++) { const xx = x + Math.sin(i * 0.5 + ph) * amp * sgn, yy = y0 + i * step; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }
    c.stroke();
  }
  c.restore();
}

function mLayerDark(c, W, H) {
  c.fillStyle = lin(c, 0, 0, 0, H, [[0, '#030720'], [0.6, '#08164a'], [1, '#060f33']]);
  c.fillRect(0, 0, W, H);
  const glows = [[256, 220, 'rgba(60,120,255,0.24)'], [1024, 470, 'rgba(255,225,70,0.10)'], [1792, 260, 'rgba(60,160,255,0.16)']];
  for (const [x, y, col] of glows) {
    wrapX(c, x - 450, 900, PER, (ox) => {
      c.fillStyle = rad(c, ox + 450, y, 10, 450, [[0, col], [1, col.replace(/[\d.]+\)$/, '0)')]]);
      c.fillRect(ox, 0, 900, H);
    });
  }
  const r = mulberry32(51);
  for (let i = 0; i < 90; i++) {
    c.fillStyle = `rgba(${r() > 0.5 ? '130,180,255' : '255,230,120'},${0.1 + r() * 0.2})`;
    c.beginPath(); c.arc(r() * PER, r() * H, 1 + r() * 2.2, 0, Math.PI * 2); c.fill();
  }
}

function mLayerHelix(c) {
  const r = mulberry32(52);
  for (let i = 0; i < 5; i++) {
    const x = 120 + i * 410 + r() * 60;
    wrapX(c, x - 90, 180, PER, (ox) => helix(c, ox + 90, -20, 780, 54, r() * 6, 0.22));
  }
}

function chromatogram(c, y0, amp, col, seed, a) {
  c.save();
  c.globalAlpha = a;
  c.strokeStyle = col; c.lineWidth = 3; c.lineJoin = 'round';
  c.beginPath();
  for (let x = 0; x <= PER; x += 8) {
    const k = Math.floor(x / 64);
    const pk = hash2(k, seed, 1) > 0.55 ? hash2(k, seed, 2) : 0.08;
    const t = (x % 64) / 64 - 0.5;
    const y = y0 - amp * pk * Math.exp(-t * t * 18);
    x ? c.lineTo(x, y) : c.moveTo(x, y);
  }
  c.stroke();
  c.restore();
}

function mLayerTraces(c) {
  chromatogram(c, 300, 130, '#4dd18a', 1, 0.5);
  chromatogram(c, 420, 150, P.glowB, 2, 0.55);
  chromatogram(c, 540, 120, P.glowY, 3, 0.5);
  chromatogram(c, 640, 100, '#ff5a8a', 4, 0.4);
  const r = mulberry32(53);
  const bc = ['#4dd18a', P.glowB, P.glowY, '#ff5a8a'];
  for (let i = 0; i < 32; i++) {
    c.fillStyle = bc[Math.floor(r() * 4)];
    c.globalAlpha = 0.5;
    c.beginPath(); c.arc(32 + i * 64, 90 + (i % 3) * 14, 9, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
}

function mLayerNear(c) {
  const r = mulberry32(54);
  for (let i = 0; i < 4; i++) {
    const x = 200 + i * 520 + r() * 60, y0 = r() * 400;
    wrapX(c, x - 60, 120, PER, (ox) => helix(c, ox + 60, y0, 260 + r() * 120, 30, r() * 6, 0.55));
  }
  for (let i = 0; i < 30; i++) {
    const x = r() * PER, y = r() * 720, rr = 5 + r() * 14;
    const col = r() > 0.5 ? P.glowB : P.glowY;
    c.fillStyle = rad(c, x, y, 0, rr * 1.6, [[0, alpha(col, 0.6)], [1, alpha(col, 0)]]);
    c.fillRect(x - rr * 2, y - rr * 2, rr * 4, rr * 4);
  }
}

export const microW5 = {
  id: 'micro-w5',
  palette: P,
  terrain: { border: 5, junction: 9, cellPath: microCell, paintCell: paintCellMicro, plank: plankMicro, grain: 0.4, ghost: { fill: '#8fc0ff', edge: '#eaf4ff' } },
  background: [
    { factor: 0.05, draw: mLayerDark },
    { factor: 0.14, draw: mLayerHelix },
    { factor: 0.3, draw: mLayerTraces },
    { factor: 0.55, draw: mLayerNear },
  ],
};

export const themes = { w5, 'micro-w5': microW5 };

// ======================= Ennemis =======================
// Doublon : deux cartes de réservation identiques, la copie orange en dents de scie derrière (72x56, origine 0.5,1)
function doublonFrame(c, name) {
  const stun = name === 'stun';
  const w = name === 'walk-1' ? 1 : 0;
  c.translate(36, 52);
  const card = (x, y, ww, hh, fill) => (k) => rrect(k, x, y, ww, hh, 4);
  if (stun) {
    c.translate(0, -1);
    c.save(); c.translate(-6, -8); c.rotate(-0.14);
    cutGroup(c, [{ p: card(-22, -9, 44, 18), fill: '#ff6a3d', line: DARK, lw: 2 }], { b: 2.8, blur: 3 });
    c.restore();
    c.save(); c.translate(5, -13); c.rotate(0.1);
    cutGroup(c, [{ p: card(-24, -9, 46, 18), fill: '#fff6e0', line: DARK, lw: 2 }], { b: 2.8, blur: 3 });
    c.fillStyle = P.blue; c.fillRect(-22, -7, 42, 4);
    xEyes(c, 0, 2, 8);
    c.restore();
    dizzy(c, 0, -30);
    return;
  }
  const bob = w ? -1.5 : 0;
  const fx = w ? [-18, -2, 8, 22] : [-14, 2, 12, 26];
  cutGroup(c, fx.map((px, i) => ({ p: (x) => ellipse(x, px - 1, -3 - ((i + w) % 2 ? 3 : 0), 5.5, 3.2), fill: DARK })), { b: 2, blur: 2, sy: 2.5 });
  c.translate(0, bob);
  // copie fantôme : dents de scie en haut (silhouette hérissée)
  const back = (k) => {
    k.moveTo(-8, -8);
    k.lineTo(-8, -42);
    for (let i = 0; i < 5; i++) { k.lineTo(-8 + i * 7.2 + 3.6, -50); k.lineTo(-8 + (i + 1) * 7.2, -42); }
    k.lineTo(28, -8);
    k.closePath();
  };
  cutGroup(c, [{ p: back, fill: '#ff6a3d', line: DARK, lw: 2 }], { b: 3, blur: 3 });
  c.fillStyle = 'rgba(255,255,255,0.4)';
  c.fillRect(14, -40, 10, 3);
  cutGroup(c, [{ p: card(-31, -42, 41, 36), fill: '#fff6e0', line: DARK, lw: 2 }], { b: 3, blur: 3 });
  c.fillStyle = P.blue;
  c.fillRect(-30, -41, 39, 8);
  c.fillStyle = '#fff';
  for (const px of [-23, 1]) { c.beginPath(); c.arc(px, -37, 1.8, 0, Math.PI * 2); c.fill(); }
  c.strokeStyle = 'rgba(47,107,255,0.35)'; c.lineWidth = 1;
  for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(-29, -9 - i * 5); c.lineTo(9, -9 - i * 5); c.stroke(); }
  angryEyes(c, -10.5, -24, 7.6, 4.6, 1.4);
  c.strokeStyle = DARK; c.lineWidth = 2; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-20, -12); c.lineTo(-15, -16); c.lineTo(-10, -12); c.lineTo(-5, -16); c.lineTo(0, -12);
  c.stroke();
  // pastille x2
  cutGroup(c, [{ p: (k) => circle(k, 23, -47, 8.4), fill: '#e5392b' }], { b: 2, blur: 2 });
  c.fillStyle = '#fff'; c.font = 'bold 10px "Trebuchet MS", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('x2', 23, -47);
}

// Notification : badge rouge en étoile dentelée avec une cloche jaune furieuse (64x64, origine centre)
function notifFrame(c, name) {
  c.translate(32, 32);
  if (name === 'pop') {
    popBurst(c, ['#e5392b', P.yellow, '#ffffff']);
    return;
  }
  const k = name === 'float-1' ? 1 : 0;
  const tilt = k ? 0.16 : -0.16;
  const bob = k ? -1.5 : 0;
  c.translate(0, bob);
  // ondes sonores jaunes, du côté où la cloche penche
  c.lineCap = 'round';
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      c.strokeStyle = '#fff'; c.lineWidth = 5.4;
      c.beginPath(); c.arc(s * 6, 0, 25 + i * 5.5, s > 0 ? -0.55 : Math.PI - 0.55, s > 0 ? 0.55 : Math.PI + 0.55); c.stroke();
      c.strokeStyle = i ? '#ffd21f' : '#ff8a2a'; c.lineWidth = 2.6; c.stroke();
    }
  }
  const spiky = (p) => {
    const n = 14;
    for (let i = 0; i < n * 2; i++) {
      const a = (i * Math.PI) / n - Math.PI / 2, r = i % 2 ? 19 : 24;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      i ? p.lineTo(px, py) : p.moveTo(px, py);
    }
    p.closePath();
  };
  cutGroup(c, [{ p: spiky, fill: '#e5392b', line: DARK, lw: 2 }], { b: 3, blur: 3 });
  c.save();
  c.rotate(tilt);
  const bell = (p) => {
    p.moveTo(-14, 11);
    p.bezierCurveTo(-14, 2, -12, -14, 0, -14);
    p.bezierCurveTo(12, -14, 14, 2, 14, 11);
    p.closePath();
  };
  cutGroup(c, [{ p: (p) => circle(p, 0, 15, 4), fill: DARK }, { p: (p) => circle(p, 0, -15, 3.2), fill: '#ffb21f' }, { p: bell, fill: '#ffd21f', line: DARK, lw: 2 }], { b: 2.2, blur: 2 });
  c.fillStyle = 'rgba(255,255,255,0.55)';
  c.fillRect(-9, -8, 3, 12);
  c.fillStyle = '#ff9d1a';
  c.fillRect(-15, 8, 30, 3.4);
  angryEyes(c, 0, -1, 5.4, 3.4, 0.8);
  c.restore();
}

// Horloge : réveil roulant à dents, deux cloches (72x72, origine centre ; rotation faite en code)
function horlogeFrame(c, name) {
  const stun = name === 'stun';
  c.translate(36, 36);
  const rim = stun ? '#9aa3ad' : '#e8452c';
  // cloches
  if (stun) c.rotate(0.12);
  for (const s of [-1, 1]) cutGroup(c, [{ p: (p) => { p.moveTo(s * 5, -29); p.quadraticCurveTo(s * 20, -42, s * 25, -22); p.closePath(); }, fill: stun ? '#b8b1a0' : '#ffd21f', line: DARK, lw: 1.8 }], { b: 2.4, blur: 2 });
  c.fillStyle = DARK;
  c.fillRect(-1.8, -35, 3.6, 8);
  if (stun) c.rotate(-0.12);
  // couronne dentée (silhouette dangereuse)
  const gear = (p) => {
    const n = 14;
    for (let i = 0; i < n * 2; i++) {
      const a = (i * Math.PI) / n, r = i % 2 ? 28.5 : 33;
      const a2 = a + (i % 2 ? 0 : 0);
      const px = Math.cos(a2) * r, py = Math.sin(a2) * r;
      i ? p.lineTo(px, py) : p.moveTo(px, py);
    }
    p.closePath();
  };
  cutGroup(c, [{ p: gear, fill: rim, line: DARK, lw: 2 }], { b: 3, blur: 3 });
  cutGroup(c, [{ p: (p) => circle(p, 0, 0, 24), fill: '#fff6e0', line: DARK, lw: 1.8 }], { b: 1.6, blur: 1, shadow: false });
  c.strokeStyle = DARK; c.lineCap = 'round'; c.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6, r0 = i % 3 ? 20 : 17.5;
    c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * 22.5, Math.sin(a) * 22.5); c.stroke();
  }
  if (stun) {
    xEyes(c, 0, -2, 8);
    c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(-9, 10); c.moveTo(0, 0); c.lineTo(11, 7); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 2.4, 0, Math.PI * 2); c.fill(); c.stroke();
    return;
  }
  angryEyes(c, 0, -4, 8, 4.6, 1.2);
  c.lineWidth = 2.8;
  c.beginPath(); c.moveTo(0, 8); c.lineTo(0, 17); c.moveTo(0, 8); c.lineTo(8, 12); c.stroke();
  c.fillStyle = '#e5392b'; c.beginPath(); c.arc(0, 8, 2.6, 0, Math.PI * 2); c.fill();
}

// ======================= Boss : le Séquenceur surbooké (320x288, origine 0.5,1) =======================
function sequenceurFrame(c, name) {
  const open = name === 'open', charge = name === 'charge', hurt = name === 'hurt', ko = name === 'ko';
  c.translate(160, 282);
  if (ko) { c.rotate(-0.06); c.scale(1, 0.86); }
  if (hurt) { c.rotate(0.05); c.translate(5, 0); }
  if (charge) c.translate(0, 0);
  const body = ko ? '#2b323c' : charge ? '#4a3b42' : hurt ? '#4c5664' : '#3a424e';
  // halo de charge
  if (charge) {
    c.fillStyle = rad(c, 0, -120, 40, 190, [[0, 'rgba(255,90,60,0.5)'], [1, 'rgba(255,90,60,0)']]);
    c.fillRect(-160, -282, 320, 288);
  }
  // câbles latéraux
  for (const s of [-1, 1]) {
    cutGroup(c, [{ p: (p) => { p.moveTo(s * 112, -70); p.bezierCurveTo(s * 150, -66, s * 150, -30, s * 138, -4); }, fill: '#10161e', stroke: 12 }, { p: (p) => { p.moveTo(s * 112, -70); p.bezierCurveTo(s * 150, -66, s * 150, -30, s * 138, -4); }, fill: P.blue, stroke: 5 }], { b: 2.6, blur: 3 });
    cutGroup(c, [{ p: (p) => rrect(p, s * 138 - 11, -14, 22, 16, 4), fill: P.yellow, line: DARK, lw: 1.8 }], { b: 2, blur: 2 });
  }
  // pieds
  cutGroup(c, [-96, 96].map((x0) => ({ p: (p) => rrect(p, x0 - 26, -22, 52, 20, 7), fill: '#181d25' })), { b: 3.6 });
  // caisson principal
  const bodyP = (p) => rrect(p, -120, -178, 240, 158, 18);
  cutGroup(c, [{ p: bodyP, fill: body, line: DARK, lw: 2.6 }], { b: 4.4, blur: 7, sx: 3, sy: 5 });
  c.save();
  c.beginPath(); bodyP(c); c.clip();
  c.fillStyle = lin(c, -120, -178, 120, -20, [[0, 'rgba(255,255,255,0.22)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,0.25)']]);
  c.fillRect(-120, -178, 240, 158);
  // aérations latérales
  c.fillStyle = 'rgba(8,12,18,0.8)';
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { c.beginPath(); rrect(c, s * 98 - 10, -138 + i * 10, 20, 5, 2.5); c.fill(); }
  stripes(c, -120, -42, 240, 16, P.yellow, P.ink, 9);
  c.fillStyle = P.blue; c.fillRect(-120, -26, 240, 5);
  c.restore();
  // lamelles de planning collées sur le flanc (post-it d'agenda)
  for (const [x, y, col, a] of [[-104, -98, P.orange, -0.2], [100, -118, P.green, 0.25]]) {
    c.save(); c.translate(x, y); c.rotate(a);
    cutGroup(c, [{ p: (p) => rrect(p, -10, -10, 20, 20, 2), fill: col }], { b: 2, blur: 2 });
    c.restore();
  }
  // écran-visage
  const scr = (p) => rrect(p, -88, -164, 176, 100, 12);
  cutGroup(c, [{ p: scr, fill: ko ? '#10151c' : '#0b1736', line: ko ? '#5a6678' : P.blueLt, lw: 3 }], { b: 3, blur: 4, sx: 2, sy: 3 });
  c.save();
  c.beginPath(); scr(c); c.clip();
  if (!ko) {
    c.fillStyle = rad(c, 0, -112, 4, 100, [[0, alpha(charge ? '#ff7a5a' : P.blue, 0.4)], [1, 'rgba(0,0,0,0)']]);
    c.fillRect(-90, -166, 180, 104);
  }
  c.strokeStyle = 'rgba(127,168,255,0.18)'; c.lineWidth = 1;
  for (let i = -80; i <= 80; i += 20) { c.beginPath(); c.moveTo(i, -164); c.lineTo(i, -64); c.stroke(); }
  c.restore();
  bossEyes(c, 0, -134, 34, 14, ko || hurt ? 'x' : charge ? 'angry' : open ? 'smug' : 'angry', DARK, 0);
  if (charge) { c.fillStyle = 'rgba(229,57,43,0.55)'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 34, -134, 6, 0, Math.PI * 2); c.fill(); } }
  // bouche : barres d'agenda qui se chevauchent (surbookage)
  const bars = [[-62, P.glowB], [-42, P.yellow], [-22, '#ff5a3c'], [-2, P.green], [18, P.glowB], [38, P.yellow]];
  const mh = charge ? 22 : ko || hurt ? 8 : open ? 15 : 14;
  bars.forEach(([bx, col], i) => {
    const off = (i % 2) * 6;
    c.fillStyle = ko ? '#3c4655' : col;
    c.beginPath(); rrect(c, bx, -102 + off - (charge ? 4 : 0), 20, mh, 3); c.fill();
    c.strokeStyle = DARK; c.lineWidth = 1.6; c.stroke();
  });
  // logement du haut
  const frameP = (p) => rrect(p, -104, -262, 208, 92, 12);
  cutGroup(c, [{ p: frameP, fill: ko ? '#262d36' : '#4b5666', line: DARK, lw: 2.4 }], { b: 4.2, blur: 6, sx: 3, sy: 4 });
  const cav = (p) => rrect(p, -80, -252, 160, 66, 8);
  if (open) {
    // cavité lumineuse : zone vulnérable (les 110 px du haut)
    c.fillStyle = rad(c, 0, -226, 6, 170, [[0, 'rgba(255,240,150,0.85)'], [0.45, 'rgba(255,210,31,0.35)'], [1, 'rgba(255,210,31,0)']]);
    c.fillRect(-160, -282, 320, 100);
    fillPath(c, cav, '#0a1230', '#fff', 3.4);
    c.save(); c.beginPath(); cav(c); c.clip();
    c.fillStyle = lin(c, 0, -252, 0, -186, [[0, '#fff7c0'], [0.5, '#ffd21f'], [1, '#ff8a2a']]);
    c.fillRect(-80, -252, 160, 66);
    // puce de séquençage (flow cell) et brins
    c.fillStyle = '#0b1c4a';
    c.beginPath(); rrect(c, -58, -240, 116, 44, 5); c.fill();
    c.strokeStyle = P.glowB; c.lineWidth = 2; c.stroke();
    for (let i = 0; i < 4; i++) {
      c.strokeStyle = [P.glowY, P.glowB, '#ff5a8a', P.green][i]; c.lineWidth = 3;
      c.beginPath();
      for (let k = 0; k <= 14; k++) { const px = -52 + k * 8, py = -229 + i * 9 + Math.sin(k * 0.9 + i) * 3; k ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.stroke();
    }
    c.restore();
    // couvercle relevé en arrière (tranche hachurée)
    cutGroup(c, [{ p: (p) => poly(p, [[-86, -262], [86, -262], [70, -282], [-70, -282]]), fill: P.yellow, line: DARK, lw: 2 }], { b: 3, blur: 3 });
    stripes(c, -68, -280, 136, 16, P.yellow, P.ink, 8);
    // étincelles
    hurtStars(c, [[-96, -250, 7], [98, -246, 6], [70, -274, 5]], '#fff6b0');
  } else {
    // couvercle fermé à hachures de chantier
    const lid = (p) => rrect(p, -90, -258, 180, 70, 9);
    cutGroup(c, [{ p: lid, fill: P.yellow, line: DARK, lw: 2.4 }], { b: 3.4, blur: 4 });
    stripes(c, -88, -256, 176, 66, ko ? '#8a8061' : charge ? '#ff9a2a' : P.yellow, P.ink, 12);
    c.fillStyle = '#10161e';
    c.beginPath(); rrect(c, -22, -234, 44, 18, 6); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
    if (charge) { // lueur rouge qui filtre sous le couvercle
      c.fillStyle = 'rgba(255,70,50,0.7)';
      c.fillRect(-84, -190, 168, 4);
    }
  }
  // voyants du logement
  for (const s of [-1, 1]) {
    c.beginPath(); circle(c, s * 94, -178, 4.4);
    c.fillStyle = ko ? '#4a5260' : open ? P.yellow : charge ? '#ff3a2a' : P.green;
    c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.4; c.stroke();
  }
  // blocs d'agenda en lévitation (annonce de la pluie) ou étoiles / fumée
  if (charge) {
    const bl = [[-132, -226, P.orange], [-142, -190, P.blue], [128, -218, P.glowY], [140, -184, '#ff5a3c']];
    for (const [x, y, col] of bl) cutGroup(c, [{ p: (p) => rrect(p, x - 11, y - 11, 22, 22, 3), fill: col, line: DARK, lw: 1.6 }], { b: 2.4, blur: 3 });
  }
  if (hurt) hurtStars(c, [[-110, -250, 9], [112, -236, 8], [0, -278, 7]]);
  if (ko) puffs(c, [[-60, -270, 14], [-40, -290 + 14, 11], [70, -266, 12]]);
}

// ======================= Projectile et vague =======================
function projDraw(c) {
  c.translate(24, 24);
  // traînée vers le haut (le bloc tombe)
  c.lineCap = 'round';
  for (const [x, l, col] of [[-9, 14, '#ffd21f'], [0, 18, '#ff8a2a'], [9, 12, '#ffd21f']]) {
    c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, -8); c.lineTo(x, -8 - l * 0.6); c.stroke();
    c.strokeStyle = col; c.lineWidth = 2.4; c.stroke();
  }
  c.rotate(0.14);
  cutGroup(c, [{ p: (p) => rrect(p, -17, -10, 34, 34, 5), fill: '#ff5a3c', line: DARK, lw: 2 }], { b: 3, blur: 3 });
  c.fillStyle = '#fff6e0';
  c.fillRect(-15, -8, 30, 9);
  c.fillStyle = DARK;
  for (const x of [-9, 9]) { c.beginPath(); c.arc(x, -3.5, 2.2, 0, Math.PI * 2); c.fill(); }
  c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 1.4;
  for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(-15, 8 + i * 8); c.lineTo(15, 8 + i * 8); c.stroke(); }
  c.beginPath(); c.moveTo(0, 2); c.lineTo(0, 22); c.stroke();
  // petite horloge d'alerte
  c.fillStyle = '#fff'; c.strokeStyle = DARK; c.lineWidth = 1.6;
  c.beginPath(); c.arc(8, 15, 5.6, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(8, 11.5); c.lineTo(8, 15); c.lineTo(11, 16.5); c.stroke();
}

function waveDraw(c) {
  c.translate(48, 60);
  const crest = (p) => {
    const pts = [[-45, 0], [-37, -24], [-28, -9], [-14, -51], [-3, -17], [10, -39], [21, -13], [33, -30], [45, 0]];
    pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    p.closePath();
  };
  cutGroup(c, [{ p: crest, fill: P.yellow, line: DARK, lw: 2.2 }], { b: 3, blur: 4 });
  c.save();
  c.beginPath(); crest(c); c.clip();
  c.fillStyle = lin(c, 0, -52, 0, 0, [[0, '#fff8c4'], [1, '#ff8a2a']]);
  c.fillRect(-46, -54, 92, 56);
  c.restore();
  // arc électrique bleu le long du sol
  c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineCap = 'round'; c.lineJoin = 'round';
  const arc = () => { c.beginPath(); c.moveTo(-42, -4); for (let i = 1; i <= 8; i++) c.lineTo(-42 + i * 10.5, -4 + (i % 2 ? -7 : 5)); c.stroke(); };
  arc();
  c.strokeStyle = P.blue; c.lineWidth = 3; arc();
  c.fillStyle = DARK;
  c.fillRect(-45, -1.6, 90, 3.4);
}

export function makeSprites(scene) {
  atlas(scene, 'doublon', 72, 56, ['walk-0', 'walk-1', 'stun'], doublonFrame, 0.4);
  atlas(scene, 'notif', 64, 64, ['float-0', 'float-1', 'pop'], notifFrame, 0.25);
  atlas(scene, 'horloge', 72, 72, ['roll', 'stun'], horlogeFrame, 0.4);
  atlas(scene, 'sequenceur', 320, 288, ['idle', 'charge', 'open', 'hurt', 'ko'], sequenceurFrame, 0.4);
  single(scene, 'sequenceur-proj', 48, 48, projDraw, 0.25);
  single(scene, 'sequenceur-wave', 96, 64, waveDraw, 0.3);
}
