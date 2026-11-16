// Thème w1 : Biologie moléculaire (paillasses blanches, carrelage, gels roses et bleus, bleu pétrole).
import { mulberry32, hash2, cutGroup, rrect, circle, poly, lin, rad, mix, wrapX, fillPath } from './util.js';

const P = {
  petrol: '#1e5f74', petrolMid: '#2f86a0', petrolDeep: '#17495b', white: '#f6f3ea', pink: '#f28fad', gelBlue: '#6fb7e6',
  green: '#8CC63F', pale: '#cfe6ee',
};

// ---------- Terrain ----------
const J = 2.2;
function vj(i, j, s) {
  return [(hash2(i, j, s) - 0.5) * 2 * J, (hash2(i, j, s + 7) - 0.5) * 2 * J];
}

function cellPath(c, col, row, x, y) {
  const v = (dx, dy) => {
    const [jx, jy] = vj(col + dx, row + dy, 3);
    return [x + dx * 64 + jx, y + dy * 64 + jy];
  };
  const mt = (dx, dy) => { // milieu d'une arête horizontale (y varie)
    const [, jy] = vj(col, row + dy, 11);
    return [x + 32, y + dy * 64 + jy];
  };
  const ml = (dx) => { // milieu d'une arête verticale (x varie)
    const [jx] = vj(col + dx, row, 13);
    return [x + dx * 64 + jx, y + 32];
  };
  const pts = [v(0, 0), mt(0, 0), v(1, 0), ml(1), v(1, 1), mt(0, 1), v(0, 1), ml(0)];
  // léger débordement pour que les cases voisines se recouvrent sans couture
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
  const base = mix(P.petrolMid, P.petrolDeep, t);
  // carrelage 2x2
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      const h = hash2(col * 2 + i, row * 2 + j, 5);
      c.fillStyle = mix(base, h > 0.5 ? '#ffffff' : '#0b2a36', 0.05 + h * 0.06);
      c.fillRect(-4 + i * 32, -4 + j * 32, 36, 36);
    }
  }
  c.strokeStyle = 'rgba(8,36,48,0.45)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(32, -4); c.lineTo(32, 68);
  c.moveTo(-4, 32); c.lineTo(68, 32);
  c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.14)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(3, 30); c.lineTo(3, 3); c.lineTo(30, 3);
  c.moveTo(35, 30); c.lineTo(35, 3); c.lineTo(62, 3);
  c.moveTo(3, 62); c.lineTo(3, 35); c.lineTo(30, 35);
  c.moveTo(35, 62); c.lineTo(35, 35); c.lineTo(62, 35);
  c.stroke();
  // tiroirs de paillasse (cases du dessous)
  if (nb.depth >= 1 && hash2(col, row, 9) > 0.72) {
    c.fillStyle = 'rgba(246,243,234,0.18)';
    rrect(c, 8, 12, 48, 38, 5);
    c.fill();
    c.strokeStyle = 'rgba(246,243,234,0.55)';
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = P.white;
    c.fillRect(24, 28, 16, 4);
  }
  // pastilles vertes (clin d'œil LabCollector)
  if (nb.depth >= 1 && hash2(col, row, 21) > 0.9) {
    c.fillStyle = P.green;
    c.beginPath();
    c.arc(50, 50, 4, 0, Math.PI * 2);
    c.fill();
  }
  if (!nb.l) { c.fillStyle = 'rgba(255,255,255,0.2)'; c.fillRect(-4, -4, 5, 72); }
  if (!nb.r) { c.fillStyle = 'rgba(0,20,30,0.25)'; c.fillRect(60, -4, 8, 72); }
  if (!nb.d) { c.fillStyle = 'rgba(0,20,30,0.25)'; c.fillRect(-4, 58, 72, 10); }
  // plan de travail : dessus clair, très lisible
  if (!nb.u) {
    c.fillStyle = P.white;
    c.fillRect(-4, -6, 72, 20);
    c.fillStyle = '#c9dbe1';
    c.fillRect(-4, 14, 72, 2.5);
    c.fillStyle = P.green;
    c.fillRect(-4, 16.5, 72, 3);
    c.fillStyle = 'rgba(30,95,116,0.18)';
    for (let i = 0; i < 3; i++) c.fillRect(8 + i * 22 + hash2(col, row, 30 + i) * 6, 5 + (i % 2) * 4, 8, 1.5);
    c.fillStyle = '#ffffff';
    c.fillRect(-4, -2, 72, 3);
  }
}

// Plateforme '=' : étagère de portoir en acrylique clair avec trous de tubes
function plank(c, x, y, w, seed) {
  const top = y + 3, h = 22;
  const edge = (xx, yy, k) => [xx, yy + (hash2(Math.floor(xx / 16), seed, k) - 0.5) * 2];
  const path = (k) => {
    for (let px = 0; px <= w; px += 16) {
      const p = edge(x + px, top, 1);
      px ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1]);
    }
    for (let px = w; px >= 0; px -= 16) {
      const p = edge(x + px, top + h, 2);
      k.lineTo(p[0], p[1]);
    }
    k.closePath();
  };
  cutGroup(c, [{ p: path, fill: '#bfe6ef', line: P.petrol, lw: 2 }], { b: 4.5, blur: 5, sx: 3, sy: 4 });
  c.save();
  c.beginPath();
  path(c);
  c.clip();
  c.fillStyle = '#8fc4d3';
  c.fillRect(x - 2, top + 13, w + 4, 12);
  c.fillStyle = '#ffffff';
  c.fillRect(x - 2, top + 1, w + 4, 4);
  c.fillStyle = P.petrol;
  for (let px = 10; px < w - 4; px += 16) {
    c.beginPath();
    c.ellipse(x + px, top + 10, 4.2, 3, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = P.green;
  c.fillRect(x - 2, top + 18, w + 4, 2);
  c.restore();
}

// ---------- Décor (4 plans de 2048 x 720, répétables) ----------
const PER = 2048;

function flask(c, x, yb, w, h, col, liq, kind) {
  const p = (k) => {
    if (kind === 'erlen') { k.moveTo(x - w * 0.18, yb - h); k.lineTo(x + w * 0.18, yb - h); k.lineTo(x + w * 0.18, yb - h * 0.6); k.lineTo(x + w * 0.5, yb); k.lineTo(x - w * 0.5, yb); k.lineTo(x - w * 0.18, yb - h * 0.6); k.closePath(); }
    else if (kind === 'tube') rrect(k, x - w * 0.25, yb - h, w * 0.5, h, w * 0.25);
    else rrect(k, x - w / 2, yb - h, w, h, 4);
  };
  cutGroup(c, [{ p, fill: col }], { b: 2.4, blur: 3, sx: 1.5, sy: 2 });
  if (liq) {
    c.save();
    c.beginPath();
    p(c);
    c.clip();
    c.fillStyle = liq;
    c.fillRect(x - w, yb - h * 0.5, w * 2, h);
    c.restore();
  }
}

function layerWall(c, W, H) {
  c.fillStyle = lin(c, 0, 0, 0, H, [[0, '#cfe3ea'], [0.7, '#e6f0f1'], [1, '#d6e6ea']]);
  c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(30,95,116,0.07)';
  c.lineWidth = 2;
  for (let x = 0; x <= W; x += 128) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  for (let y = 0; y <= H; y += 128) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  for (let k = 0; k < 4; k++) {
    const x = 160 + k * 512;
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.beginPath();
    poly(c, [[x + 20, 150], [x + 200, 150], [x + 330, 700], [x + 110, 700]]);
    c.fill();
    cutGroup(c, [{ p: (p) => rrect(p, x, 70, 220, 180, 8), fill: '#c4e7f5' }], { b: 4, blur: 6, sx: 2, sy: 3 });
    c.strokeStyle = '#fff';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(x + 110, 70); c.lineTo(x + 110, 250);
    c.moveTo(x, 160); c.lineTo(x + 220, 160);
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.7)';
    c.beginPath();
    c.arc(x + 160, 110, 14, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#b9d4dd';
  c.fillRect(0, 640, W, 80);
}

function layerShelves(c, W) {
  const r = mulberry32(101);
  for (const y of [300, 460]) {
    cutGroup(c, [{ p: (p) => rrect(p, -10, y, W + 20, 14, 3), fill: '#b7d3dc' }], { b: 2, blur: 3, sx: 1, sy: 2 });
    for (let i = 0; i < 16; i++) {
      const x = 40 + i * 128 + r() * 50;
      const cols = ['#a9cfdb', '#f4c2d1', '#cfe8a8', '#c9dcf4'];
      const col = cols[Math.floor(r() * 4)];
      const kind = ['erlen', 'tube', 'box'][Math.floor(r() * 3)];
      const h = 50 + r() * 60, fw = 44 + r() * 14;
      wrapX(c, x - 40, 80, PER, (ox) => flask(c, ox + 40, y, fw, h, col, 'rgba(255,255,255,0.4)', kind));
    }
  }
  for (let k = 0; k < 4; k++) {
    const x = 120 + k * 512;
    c.strokeStyle = '#a9c3cc';
    c.lineWidth = 3;
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 70); c.stroke();
    cutGroup(c, [{ p: (p) => { p.moveTo(x - 36, 118); p.lineTo(x + 36, 118); p.lineTo(x + 14, 70); p.lineTo(x - 14, 70); p.closePath(); }, fill: '#e9f4f4' }], { b: 3, blur: 5 });
    c.fillStyle = 'rgba(255,245,180,0.55)';
    c.fillRect(x - 36, 118, 72, 5);
  }
}

function thermo(c, x, yb, s, col) {
  cutGroup(c, [
    { p: (p) => rrect(p, x - 52 * s, yb - 56 * s, 104 * s, 56 * s, 8 * s), fill: col },
    { p: (p) => rrect(p, x - 56 * s, yb - 78 * s, 112 * s, 26 * s, 9 * s), fill: mix(col, P.petrol, 0.4) },
  ], { b: 3, blur: 4, sx: 2, sy: 3 });
  c.fillStyle = '#fff';
  c.fillRect(x - 30 * s, yb - 40 * s, 40 * s, 18 * s);
  c.fillStyle = P.green;
  c.beginPath(); c.arc(x + 28 * s, yb - 30 * s, 5 * s, 0, Math.PI * 2); c.fill();
}

function rack(c, x, yb, s, col) {
  cutGroup(c, [{ p: (p) => rrect(p, x - 44 * s, yb - 20 * s, 88 * s, 20 * s, 4), fill: col }], { b: 2.6, blur: 3, sx: 1.5, sy: 2 });
  const cols = [P.pink, P.gelBlue, P.green, '#f5d36b', P.pink];
  for (let i = 0; i < 5; i++) {
    cutGroup(c, [{ p: (p) => rrect(p, x - 36 * s + i * 17 * s, yb - 58 * s, 11 * s, 40 * s, 5 * s), fill: cols[i] }], { b: 2, blur: 2, sx: 1, sy: 1.5 });
  }
}

function gelTank(c, x, yb, s) {
  cutGroup(c, [{ p: (p) => rrect(p, x - 60 * s, yb - 40 * s, 120 * s, 40 * s, 6), fill: '#dcebf0' }], { b: 3, blur: 4, sx: 2, sy: 3 });
  fillPath(c, (p) => rrect(p, x - 50 * s, yb - 30 * s, 100 * s, 22 * s, 4), lin(c, x, yb - 30 * s, x, yb - 8 * s, [[0, '#f9b0c8'], [1, '#c3d9f3']]));
  c.fillStyle = 'rgba(130,40,80,0.4)';
  for (let i = 0; i < 6; i++) c.fillRect(x - 44 * s + i * 16 * s, yb - 26 * s, 10 * s, 3 * s);
}

function pipetteStand(c, x, yb, s) {
  cutGroup(c, [
    { p: (p) => rrect(p, x - 3 * s, yb - 110 * s, 6 * s, 110 * s, 3), fill: '#9fbcc6' },
    { p: (p) => rrect(p, x - 30 * s, yb - 8 * s, 60 * s, 8 * s, 3), fill: '#9fbcc6' },
    { p: (p) => rrect(p, x - 22 * s, yb - 100 * s, 14 * s, 80 * s, 6), fill: '#f4c2d1' },
    { p: (p) => rrect(p, x + 8 * s, yb - 96 * s, 14 * s, 76 * s, 6), fill: '#cfe8a8' },
  ], { b: 2.4, blur: 3 });
}

function layerBench(c, W) {
  const r = mulberry32(202);
  cutGroup(c, [{ p: (p) => rrect(p, -10, 590, W + 20, 150, 4), fill: '#a7c9d5' }], { b: 3, blur: 6, sx: 0, sy: -2 });
  c.fillStyle = '#e6f1f3';
  c.fillRect(0, 590, W, 14);
  c.fillStyle = 'rgba(30,95,116,0.12)';
  for (let x = 0; x < W; x += 128) c.fillRect(x, 610, 3, 110);
  for (let i = 0; i < 8; i++) {
    const x = 120 + i * 256 + (r() - 0.5) * 40;
    const k = i % 4;
    const col = ['#8fb9c9', '#b6d4de', '#9cc4d2', '#c3dbe3'][Math.floor(r() * 4)];
    wrapX(c, x - 70, 140, PER, (ox) => {
      const cx = ox + 70;
      if (k === 0) thermo(c, cx, 590, 1.1, col);
      else if (k === 1) rack(c, cx, 590, 1.1, col);
      else if (k === 2) gelTank(c, cx, 590, 1);
      else pipetteStand(c, cx, 590, 1);
    });
  }
}

function dna(c, x, y0, len, s) {
  const A = (k) => { for (let i = 0; i <= len / 10; i++) { const y = y0 + i * 10, xx = x + Math.sin(i * 0.55) * 22 * s; i ? k.lineTo(xx, y) : k.moveTo(xx, y); } };
  const B = (k) => { for (let i = 0; i <= len / 10; i++) { const y = y0 + i * 10, xx = x - Math.sin(i * 0.55) * 22 * s; i ? k.lineTo(xx, y) : k.moveTo(xx, y); } };
  c.strokeStyle = '#ffffff';
  c.lineWidth = 3;
  for (let i = 0; i < len / 10; i += 2) {
    const y = y0 + i * 10, xx = Math.sin(i * 0.55) * 22 * s;
    c.beginPath(); c.moveTo(x + xx, y); c.lineTo(x - xx, y); c.stroke();
  }
  cutGroup(c, [{ p: A, fill: 'rgba(242,143,173,0.95)', stroke: 7 }, { p: B, fill: 'rgba(111,183,230,0.95)', stroke: 7 }], { b: 2.2, blur: 4, sx: 2, sy: 3 });
}

function layerNear(c, W) {
  const r = mulberry32(303);
  c.globalAlpha = 0.85;
  for (let i = 0; i < 5; i++) {
    const x = 160 + i * 410 + r() * 60;
    const dl = 170 + r() * 150;
    wrapX(c, x - 40, 80, PER, (ox) => dna(c, ox + 40, -10, dl, 1));
  }
  c.globalAlpha = 0.5;
  for (let i = 0; i < 4; i++) {
    const x = 260 + i * 512 + r() * 60;
    wrapX(c, x - 90, 180, PER, (ox) => flask(c, ox + 90, 760, 150, 200, 'rgba(210,235,242,0.85)', 'rgba(242,143,173,0.5)', 'erlen'));
  }
  c.globalAlpha = 1;
}

export const w1 = {
  id: 'w1',
  palette: P,
  terrain: { border: 5, junction: 0, cellPath, paintCell, plank, grain: 0.55 },
  background: [
    { factor: 0.05, draw: layerWall },
    { factor: 0.14, draw: layerShelves },
    { factor: 0.28, draw: layerBench },
    { factor: 0.5, draw: layerNear },
  ],
};
