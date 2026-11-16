// Thème micro-w1 : vue au microscope. Cellules rondes, membranes translucides, noyaux, lumière transmise ambrée et verte.
// Les blocs '#' deviennent des amas de cellules, les '=' des filaments.
import { mulberry32, hash2, cutGroup, rrect, lin, rad, mix, wrapX, alpha } from './util.js';

const P = {
  amber: '#f0b84a', amberLight: '#ffe9a8', green: '#7cc65a', greenDeep: '#2f7d3c', lime: '#d8f27a', nucleus: '#3e8f6a',
};

// ---------- Terrain : amas de cellules ----------
function cellPath(c, col, row, nbx, nby) {
  const x = nbx, y = nby;
  const j = (k) => (hash2(col, row, k) - 0.5) * 3;
  rrect(c, x - 2 + j(1), y - 2 + j(2), 68 + j(3), 68 + j(4), 20 + hash2(col, row, 5) * 4);
}

const GREENS = ['#4fa955', '#43994f', '#5db55e', '#48a25e', '#6bbb5a'];

function paintCell(c, col, row, nb) {
  const h = (k) => hash2(col, row, k);
  const base = GREENS[Math.floor(h(1) * GREENS.length)];
  c.fillStyle = rad(c, 28 + h(2) * 8, 26 + h(3) * 8, 4, 52, [[0, mix(base, '#ffffff', 0.28)], [0.7, base], [1, mix(base, '#1f5a2c', 0.35)]]);
  c.fillRect(-6, -6, 76, 76);
  // membrane intérieure (anneau sombre) : motif de cellule bien lisible
  c.strokeStyle = 'rgba(30,100,50,0.75)';
  c.lineWidth = 3;
  c.beginPath();
  rrect(c, 4, 4, 56, 56, 19);
  c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.3)';
  c.lineWidth = 1.5;
  c.beginPath();
  rrect(c, 7.5, 7.5, 49, 49, 16);
  c.stroke();
  // noyau + nucléole
  const nx = 32 + (h(6) - 0.5) * 14, ny = 34 + (h(7) - 0.5) * 12;
  c.fillStyle = 'rgba(40,110,90,0.85)';
  c.beginPath();
  c.arc(nx, ny, 11 + h(8) * 3, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.45)';
  c.lineWidth = 1.5;
  c.stroke();
  c.fillStyle = '#1d5a45';
  c.beginPath();
  c.arc(nx + 2, ny - 1, 4, 0, Math.PI * 2);
  c.fill();
  // organites
  for (let i = 0; i < 3; i++) {
    const ox = 10 + h(10 + i) * 44, oy = 10 + h(20 + i) * 44;
    if (Math.hypot(ox - nx, oy - ny) < 16) continue;
    c.fillStyle = i === 1 ? 'rgba(240,184,74,0.85)' : i === 2 ? 'rgba(236,128,160,0.8)' : 'rgba(210,245,150,0.9)';
    c.beginPath();
    c.ellipse(ox, oy, 4.5, 3, h(30 + i) * 3, 0, Math.PI * 2);
    c.fill();
  }
  // surface praticable : bande de membrane lumineuse en haut (forme + contraste)
  if (!nb.u) {
    c.fillStyle = P.lime;
    c.beginPath();
    rrect(c, -2, -3, 68, 11, 5);
    c.fill();
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.arc(9 + i * 15.5, 2.5, 2.2, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = 'rgba(40,110,50,0.8)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-2, 8.5);
    c.lineTo(66, 8.5);
    c.stroke();
  }
  if (!nb.d) { c.fillStyle = 'rgba(20,70,30,0.3)'; c.fillRect(-6, 56, 76, 10); }
}

// Filament / fine membrane : tige ambrée perlée
function plank(c, x, y, w, seed) {
  const top = y + 5, hh = 18;
  const path = (k) => {
    for (let px = 0; px <= w; px += 12) {
      const yy = top + Math.sin((px + seed * 7) * 0.12) * 1.2;
      px ? k.lineTo(x + px, yy) : k.moveTo(x + px, yy);
    }
    for (let px = w; px >= 0; px -= 12) k.lineTo(x + px, top + hh + Math.sin((px + seed * 5) * 0.1) * 1.2);
    k.closePath();
  };
  cutGroup(c, [{ p: path, fill: '#f0b84a', line: '#9a6212', lw: 2 }], { b: 4.5, blur: 5, sx: 3, sy: 4 });
  c.save();
  c.beginPath();
  path(c);
  c.clip();
  c.fillStyle = 'rgba(255,245,200,0.7)';
  c.fillRect(x, top + 1, w, 4);
  c.fillStyle = 'rgba(150,90,10,0.4)';
  c.fillRect(x, top + 13, w, 6);
  c.restore();
  // perles régulières le long du filament (repère de plateforme)
  for (let px = 10; px < w; px += 20) {
    c.fillStyle = '#fff6cf';
    c.beginPath();
    c.arc(x + px, top + 9, 4.5, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#9a6212';
    c.lineWidth = 1.4;
    c.stroke();
  }
}

// ---------- Décor ----------
const PER = 2048;

function bgCell(c, x, y, r, a, seed, opt = {}) {
  const h = (k) => hash2(seed, 3, k);
  const cols = [['#fff1b0', '#f3c14e'], ['#e2f59a', '#8ccf5a'], ['#ffd98a', '#e9a43a'], ['#cdeea0', '#6fb45a']];
  const [c1, c2] = cols[Math.floor(h(1) * 4)];
  c.save();
  c.globalAlpha = a;
  c.fillStyle = rad(c, x - r * 0.25, y - r * 0.3, r * 0.1, r, [[0, alpha(c1.length === 7 ? c1 : '#ffffff', 0.9)], [1, alpha(c2, 0.55)]]);
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = opt.edge || 'rgba(255,255,255,0.7)';
  c.lineWidth = Math.max(2, r * 0.05);
  c.stroke();
  if (opt.detail) {
    c.strokeStyle = 'rgba(60,120,40,0.35)';
    c.lineWidth = Math.max(1.5, r * 0.03);
    c.beginPath();
    c.arc(x, y, r * 0.86, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = 'rgba(60,140,90,0.45)';
    c.beginPath();
    c.arc(x + (h(4) - 0.5) * r * 0.4, y + (h(5) - 0.5) * r * 0.4, r * 0.3, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(30,90,60,0.5)';
    c.beginPath();
    c.arc(x + (h(4) - 0.5) * r * 0.4 + r * 0.06, y + (h(5) - 0.5) * r * 0.4, r * 0.11, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? 'rgba(240,160,60,0.6)' : 'rgba(255,255,255,0.55)';
      c.beginPath();
      c.ellipse(x + (h(10 + i) - 0.5) * r * 1.3, y + (h(20 + i) - 0.5) * r * 1.3, r * 0.1, r * 0.06, h(30 + i) * 3, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
}

function layerLight(c, W, H) {
  c.fillStyle = lin(c, 0, 0, 0, H, [[0, '#fbe29a'], [0.55, '#f3cb72'], [1, '#e0a54e']]);
  c.fillRect(0, 0, W, H);
  // lumière transmise : halos et rayons
  for (const x of [256, 1024, 1792]) {
    wrapX(c, x - 400, 800, PER, (ox) => {
      c.fillStyle = rad(c, ox + 400, 260, 10, 400, [[0, 'rgba(255,250,215,0.75)'], [1, 'rgba(255,250,215,0)']]);
      c.fillRect(ox, 0, 800, H);
    });
  }
  c.fillStyle = 'rgba(255,255,230,0.14)';
  for (let k = 0; k < 8; k++) {
    const x = k * 256 + 40;
    c.beginPath();
    c.moveTo(x, 0); c.lineTo(x + 70, 0); c.lineTo(x + 230, H); c.lineTo(x + 90, H);
    c.closePath();
    c.fill();
  }
}

function layerBig(c, W) {
  const r = mulberry32(11);
  for (let i = 0; i < 9; i++) {
    const x = (i + r() * 0.8) * 230, y = 80 + r() * 520, rad0 = 90 + r() * 90, sd = i + 1;
    wrapX(c, x - rad0, rad0 * 2, PER, (ox) => bgCell(c, ox + rad0, y, rad0, 0.3, sd, { detail: true, edge: 'rgba(255,255,255,0.45)' }));
  }
}

function layerMid(c, W) {
  const r = mulberry32(22);
  for (let i = 0; i < 16; i++) {
    const x = (i + r() * 0.8) * 128, y = 40 + r() * 640, rad0 = 36 + r() * 48, sd = 40 + i;
    wrapX(c, x - rad0, rad0 * 2, PER, (ox) => bgCell(c, ox + rad0, y, rad0, 0.42, sd, { detail: true }));
  }
}

function layerNearM(c, W) {
  const r = mulberry32(33);
  // filaments ondulés
  for (let k = 0; k < 4; k++) {
    const y0 = 120 + r() * 480, amp = 20 + r() * 30, ph = r() * 6;
    c.strokeStyle = 'rgba(255,255,255,0.45)';
    c.lineWidth = 5;
    c.beginPath();
    for (let x = 0; x <= PER; x += 16) {
      const y = y0 + Math.sin((x / PER) * Math.PI * 4 + ph) * amp;
      x ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.stroke();
  }
  for (let i = 0; i < 30; i++) {
    const x = r() * PER, y = r() * 720, rad0 = 6 + r() * 20, sd = 100 + i;
    wrapX(c, x - rad0, rad0 * 2, PER, (ox) => bgCell(c, ox + rad0, y, rad0, 0.5, sd, { edge: 'rgba(255,255,255,0.8)' }));
  }
  for (let i = 0; i < 3; i++) {
    const x = 300 + i * 700, rad0 = 140;
    wrapX(c, x - rad0, rad0 * 2, PER, (ox) => bgCell(c, ox + rad0, 760, rad0, 0.16, 200 + i, {}));
  }
}

export const microW1 = {
  id: 'micro-w1',
  palette: P,
  terrain: { border: 5, junction: 9, cellPath, paintCell, plank, grain: 0.5 },
  background: [
    { factor: 0.05, draw: layerLight },
    { factor: 0.14, draw: layerBig },
    { factor: 0.3, draw: layerMid },
    { factor: 0.55, draw: layerNearM },
  ],
};
