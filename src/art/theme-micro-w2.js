// Thème micro-w2 : microscopie de fluorescence. Fond sombre, noyaux bleus, cytoplasmes verts et rouges lumineux.
// Les blocs '#' sont des cellules sombres cerclées de membrane lumineuse (dessus très clair), les '=' des fibres d'actine.
import { mulberry32, hash2, cutGroup, rrect, lin, rad, mix, wrapX, alpha } from './util.js';

const P = {
  bg: '#060a1c', blue: '#4a7dff', blueDeep: '#1b2f8a', green: '#3dff8a', greenSoft: '#9bffc0', red: '#ff4d73', magenta: '#ff6ad5',
  lime: '#c9ff9a',
};

// ---------- Terrain : cellules fluorescentes ----------
function cellPath(c, col, row, x, y) {
  const j = (k) => (hash2(col, row, k) - 0.5) * 3;
  rrect(c, x - 2 + j(1), y - 2 + j(2), 68 + j(3), 68 + j(4), 20 + hash2(col, row, 5) * 4);
}

function paintCell(c, col, row, nb) {
  const h = (k) => hash2(col, row, k);
  // corps sombre bleu nuit avec lueur verte vers le bord (cytoplasme)
  c.fillStyle = rad(c, 32, 34, 6, 50, [[0, '#13205f'], [0.65, '#0d1848'], [1, '#0a3a3a']]);
  c.fillRect(-6, -6, 76, 76);
  // cytoplasme vert lumineux (anneau) et filaments rouges
  c.strokeStyle = alpha(P.green, 0.85);
  c.lineWidth = 4;
  c.beginPath();
  rrect(c, 5, 5, 54, 54, 18);
  c.stroke();
  c.strokeStyle = alpha(P.greenSoft, 0.4);
  c.lineWidth = 1.5;
  c.beginPath();
  rrect(c, 9.5, 9.5, 45, 45, 15);
  c.stroke();
  c.strokeStyle = alpha(P.red, 0.75);
  c.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const a = h(40 + i) * Math.PI * 2, r0 = 17;
    c.beginPath();
    c.moveTo(32 + Math.cos(a) * r0, 33 + Math.sin(a) * r0);
    c.quadraticCurveTo(32 + Math.cos(a + 0.5) * 26, 33 + Math.sin(a + 0.5) * 26, 32 + Math.cos(a + 0.9) * 28, 33 + Math.sin(a + 0.9) * 28);
    c.stroke();
  }
  // noyau bleu lumineux + nucléole
  const nx = 32 + (h(6) - 0.5) * 12, ny = 34 + (h(7) - 0.5) * 10;
  c.fillStyle = rad(c, nx, ny, 1, 17, [[0, '#a9c4ff'], [0.55, P.blue], [1, '#2a45c0']]);
  c.beginPath();
  c.arc(nx, ny, 13 + h(8) * 3, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(210,225,255,0.7)';
  c.lineWidth = 1.5;
  c.stroke();
  c.fillStyle = '#16257a';
  c.beginPath();
  c.arc(nx + 2, ny - 1, 4, 0, Math.PI * 2);
  c.fill();
  // points de marqueur magenta
  for (let i = 0; i < 2; i++) {
    const ox = 10 + h(10 + i) * 44, oy = 10 + h(20 + i) * 44;
    if (Math.hypot(ox - nx, oy - ny) < 19) continue;
    c.fillStyle = alpha(P.magenta, 0.9);
    c.beginPath();
    c.arc(ox, oy, 2.8, 0, Math.PI * 2);
    c.fill();
  }
  // surface praticable : bord lumineux bien net (forme + forte luminosité)
  if (!nb.u) {
    c.fillStyle = P.green;
    c.beginPath();
    rrect(c, -2, -3, 68, 11, 5);
    c.fill();
    c.fillStyle = '#e6ffd6';
    c.fillRect(0, -1, 64, 3.5);
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.arc(9 + i * 15.5, 4.5, 1.8, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = 'rgba(8,60,40,0.85)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-2, 8.5);
    c.lineTo(66, 8.5);
    c.stroke();
  }
  if (!nb.d) { c.fillStyle = 'rgba(0,0,20,0.4)'; c.fillRect(-6, 56, 76, 10); }
}

// Fibre d'actine / filament : tube rouge-magenta lumineux, perles claires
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
  cutGroup(c, [{ p: path, fill: '#e83a66', line: '#5a0e2c', lw: 2 }], { b: 4.5, blur: 5, sx: 3, sy: 4 });
  c.save();
  c.beginPath();
  path(c);
  c.clip();
  c.fillStyle = 'rgba(255,200,215,0.85)';
  c.fillRect(x, top + 1, w, 4);
  c.fillStyle = 'rgba(90,10,45,0.5)';
  c.fillRect(x, top + 13, w, 6);
  c.restore();
  for (let px = 10; px < w; px += 20) {
    c.fillStyle = '#fff2f6';
    c.beginPath();
    c.arc(x + px, top + 9, 4.5, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#5a0e2c';
    c.lineWidth = 1.4;
    c.stroke();
  }
}

// ---------- Décor ----------
const PER = 2048;

// Cellule de fond : noyau bleu, cytoplasme vert ou rouge, halo diffus
function fcell(c, x, y, r, a, seed, opt = {}) {
  const h = (k) => hash2(seed, 5, k);
  const red = h(1) > 0.62;
  const cyt = red ? P.red : P.green;
  c.save();
  c.globalAlpha = a;
  c.fillStyle = rad(c, x, y, r * 0.2, r * 1.5, [[0, alpha(cyt, 0.5)], [0.6, alpha(cyt, 0.2)], [1, alpha(cyt, 0)]]);
  c.beginPath();
  c.arc(x, y, r * 1.5, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = alpha(cyt, 0.8);
  c.lineWidth = Math.max(2, r * 0.07);
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = rad(c, x + (h(4) - 0.5) * r * 0.3, y + (h(5) - 0.5) * r * 0.3, 1, r * 0.5, [[0, '#cfdcff'], [0.5, P.blue], [1, '#2a45c0']]);
  c.beginPath();
  c.arc(x + (h(4) - 0.5) * r * 0.3, y + (h(5) - 0.5) * r * 0.3, r * 0.45, 0, Math.PI * 2);
  c.fill();
  if (opt.detail) {
    c.strokeStyle = alpha(red ? P.greenSoft : '#ff9bb3', 0.55);
    c.lineWidth = Math.max(1.5, r * 0.035);
    for (let i = 0; i < 4; i++) {
      const aa = h(10 + i) * Math.PI * 2;
      c.beginPath();
      c.moveTo(x + Math.cos(aa) * r * 0.55, y + Math.sin(aa) * r * 0.55);
      c.quadraticCurveTo(x + Math.cos(aa + 0.5) * r * 0.9, y + Math.sin(aa + 0.5) * r * 0.9, x + Math.cos(aa + 0.8) * r * 0.95, y + Math.sin(aa + 0.8) * r * 0.95);
      c.stroke();
    }
  }
  c.restore();
}

function layerDark(c, W, H) {
  c.fillStyle = lin(c, 0, 0, 0, H, [[0, '#050818'], [0.6, '#0a1236'], [1, '#07102c']]);
  c.fillRect(0, 0, W, H);
  // lueur diffuse de fluorescence lointaine
  const glows = [[256, 220, 'rgba(60,110,255,0.22)'], [1024, 460, 'rgba(60,255,150,0.14)'], [1792, 260, 'rgba(255,70,120,0.12)']];
  for (const [x, y, col] of glows) {
    wrapX(c, x - 450, 900, PER, (ox) => {
      c.fillStyle = rad(c, ox + 450, y, 10, 450, [[0, col], [1, col.replace(/[\d.]+\)$/, '0)')]]);
      c.fillRect(ox, 0, 900, H);
    });
  }
  // autofluorescence : fines poussières lumineuses
  const r = mulberry32(5);
  for (let i = 0; i < 90; i++) {
    c.fillStyle = `rgba(${r() > 0.5 ? '120,170,255' : '150,255,190'},${0.1 + r() * 0.2})`;
    c.beginPath();
    c.arc(r() * PER, r() * H, 1 + r() * 2.2, 0, Math.PI * 2);
    c.fill();
  }
}

function layerBig(c) {
  const r = mulberry32(61);
  for (let i = 0; i < 8; i++) {
    const x = (i + r() * 0.8) * 256, y = 90 + r() * 520, rr = 100 + r() * 90;
    wrapX(c, x - rr * 1.5, rr * 3, PER, (ox) => fcell(c, ox + rr * 1.5, y, rr, 0.22, 10 + i, { detail: true }));
  }
}

function layerMid(c) {
  const r = mulberry32(72);
  for (let i = 0; i < 14; i++) {
    const x = (i + r() * 0.8) * 146, y = 50 + r() * 620, rr = 38 + r() * 46;
    wrapX(c, x - rr * 1.5, rr * 3, PER, (ox) => fcell(c, ox + rr * 1.5, y, rr, 0.4, 40 + i, { detail: true }));
  }
}

function layerNearM(c) {
  const r = mulberry32(83);
  // fibres lumineuses ondulées
  for (let k = 0; k < 4; k++) {
    const y0 = 110 + r() * 500, amp = 20 + r() * 30, ph = r() * 6;
    c.strokeStyle = k % 2 ? 'rgba(255,90,140,0.4)' : 'rgba(90,255,170,0.38)';
    c.lineWidth = 4;
    c.beginPath();
    for (let x = 0; x <= PER; x += 16) {
      const y = y0 + Math.sin((x / PER) * Math.PI * 4 + ph) * amp;
      x ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.stroke();
  }
  for (let i = 0; i < 26; i++) {
    const x = r() * PER, y = r() * 720, rr = 6 + r() * 18;
    wrapX(c, x - rr * 1.5, rr * 3, PER, (ox) => fcell(c, ox + rr * 1.5, y, rr, 0.55, 100 + i, {}));
  }
  for (let i = 0; i < 3; i++) {
    const x = 300 + i * 700, rr = 150;
    wrapX(c, x - rr * 1.5, rr * 3, PER, (ox) => fcell(c, ox + rr * 1.5, 770, rr, 0.16, 200 + i, {}));
  }
}

export const microW2 = {
  id: 'micro-w2',
  palette: P,
  terrain: { border: 5, junction: 9, cellPath, paintCell, plank, grain: 0.4, ghost: { fill: '#8fffc0', edge: '#e9fff2' } },
  background: [
    { factor: 0.05, draw: layerDark },
    { factor: 0.14, draw: layerBig },
    { factor: 0.3, draw: layerMid },
    { factor: 0.55, draw: layerNearM },
  ],
};
