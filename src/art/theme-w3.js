// Thème w3 : Biobanque −80 °C. Congélateurs, racks de boîtes, azote liquide fumant, givre.
// Bleus glacés, blanc, touches d'orange (étiquettes et voyants d'alarme). Les ennemis (bleu cobalt et orange)
// se détachent de ce décor clair par la forme et le contraste.
import { mulberry32, hash2, cutGroup, rrect, circle, poly, lin, rad, mix, wrapX, alpha } from './util.js';

const P = {
  ice: '#d6eefa', iceMid: '#9ccbe6', blue: '#2c6fa8', navy: '#163a5e', deep: '#0f2a45', white: '#f4fbff',
  steel: '#aebfcc', steelDark: '#5f7788', panel: '#5f88ab', panelDeep: '#35597c', alarm: '#ff8a2a', alarmDark: '#c4560a',
};

// ---------- Terrain : parois de congélateur ----------
const J = 2.0;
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
  const base = mix(P.panel, P.panelDeep, t);
  const h = (k) => hash2(col, row, k);
  c.fillStyle = base;
  c.fillRect(-4, -4, 72, 72);
  // panneaux isolants : joints et boulons
  c.fillStyle = mix(base, '#ffffff', 0.1 + h(1) * 0.08);
  c.fillRect(-4, -4, 36, 36);
  c.fillRect(32, 32, 36, 36);
  c.strokeStyle = 'rgba(10,30,55,0.55)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(32, -4); c.lineTo(32, 68);
  c.moveTo(-4, 32); c.lineTo(68, 32);
  c.stroke();
  c.fillStyle = 'rgba(230,246,255,0.7)';
  for (const [bx, by] of [[8, 8], [56, 8], [8, 56], [56, 56]]) {
    c.beginPath();
    c.arc(bx, by, 2.2, 0, Math.PI * 2);
    c.fill();
  }
  // givre déposé sur les arêtes libres
  c.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 9; i++) {
    const px = h(20 + i) * 64, py = h(40 + i) * 64, r = 0.8 + h(60 + i) * 2;
    c.beginPath();
    c.arc(px, py, r, 0, Math.PI * 2);
    c.fill();
  }
  // étiquette d'alarme orange (rare)
  if (nb.depth >= 1 && h(9) > 0.88) {
    c.fillStyle = P.alarm;
    rrect(c, 12, 22, 28, 18, 3);
    c.fill();
    c.fillStyle = '#2a1608';
    c.fillRect(16, 26, 12, 3);
    c.fillRect(16, 32, 20, 3);
  }
  if (!nb.l) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(-4, -4, 5, 72); }
  if (!nb.r) { c.fillStyle = 'rgba(8,24,44,0.3)'; c.fillRect(60, -4, 8, 72); }
  if (!nb.d) { c.fillStyle = 'rgba(8,24,44,0.3)'; c.fillRect(-4, 58, 72, 10); }
  // dessus givré (très clair : la zone praticable se lit de loin)
  if (!nb.u) {
    c.beginPath();
    c.moveTo(-4, -6);
    c.lineTo(68, -6);
    c.lineTo(68, 12);
    for (let x = 64; x >= 0; x -= 8) {
      const k = hash2(col * 8 + x / 8, row, 33);
      c.lineTo(x + 3, 13 + k * 6);
      c.lineTo(x - 1, 11);
    }
    c.lineTo(-4, 12);
    c.closePath();
    c.fillStyle = P.white;
    c.fill();
    c.fillStyle = P.iceMid;
    c.fillRect(-4, 11, 72, 2);
    c.fillStyle = '#ffffff';
    c.fillRect(-4, -2, 72, 3);
  }
}

// Plateforme '=' : étagère d'acier inoxydable givrée, étiquette orange à une extrémité
function plank(c, x, y, w, seed) {
  const top = y + 3, h = 20;
  const path = (k) => {
    for (let px = 0; px <= w; px += 16) {
      const yy = top + (hash2(Math.floor(px / 16), seed, 1) - 0.5) * 1.4;
      px ? k.lineTo(x + px, yy) : k.moveTo(x + px, yy);
    }
    for (let px = w; px >= 0; px -= 16) k.lineTo(x + px, top + h + (hash2(Math.floor(px / 16), seed, 2) - 0.5) * 1.4);
    k.closePath();
  };
  cutGroup(c, [{ p: path, fill: P.steel, line: P.navy, lw: 2 }], { b: 4.5, blur: 5, sx: 3, sy: 4 });
  c.save();
  c.beginPath();
  path(c);
  c.clip();
  c.fillStyle = lin(c, 0, top, 0, top + h, [[0, '#ffffff'], [0.3, '#dcecf5'], [1, '#7f97a8']]);
  c.fillRect(x, top, w, h);
  c.fillStyle = P.white;
  c.fillRect(x, top - 1, w, 5);
  c.fillStyle = P.alarm;
  c.fillRect(x, top - 1, Math.min(32, w * 0.4), h + 2);
  c.fillStyle = '#2a1608';
  c.fillRect(x + 6, top + 6, Math.min(18, w * 0.25), 2.5);
  c.fillRect(x + 6, top + 12, Math.min(12, w * 0.18), 2.5);
  c.fillStyle = 'rgba(40,90,130,0.5)';
  c.fillRect(x, top + h - 4, w, 2);
  c.restore();
}

// ---------- Décor (4 plans de 2048 x 720, répétables) ----------
const PER = 2048;

function frostBloom(c, x, y, r, a) {
  c.fillStyle = rad(c, x, y, 2, r, [[0, `rgba(255,255,255,${a})`], [1, 'rgba(255,255,255,0)']]);
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

function layerWall(c, W, H) {
  c.fillStyle = lin(c, 0, 0, 0, H, [[0, '#b7d6ea'], [0.6, '#cfe6f3'], [1, '#e3f2fa']]);
  c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(70,120,160,0.16)';
  c.lineWidth = 2;
  for (let x = 0; x <= W; x += 128) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  for (let y = 0; y <= H; y += 128) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  // tuyaux d'azote au plafond + panneau « −80 °C »
  cutGroup(c, [{ p: (p) => rrect(p, -10, 36, W + 20, 18, 6), fill: '#9fb6c6' }], { b: 2, blur: 3, sx: 0, sy: 3 });
  for (let k = 0; k < 4; k++) {
    const x = 120 + k * 512;
    cutGroup(c, [{ p: (p) => rrect(p, x, 62, 150, 56, 7), fill: '#f4fbff', line: '#9fb6c6', lw: 2 }], { b: 3, blur: 4, sx: 2, sy: 3 });
    c.fillStyle = P.blue;
    c.font = 'bold 34px "Trebuchet MS", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('−80 °C', x + 75, 91);
    c.fillStyle = P.alarm;
    c.fillRect(x + 8, 68, 20, 5);
    // voyant d'alarme orange (halo statique)
    c.fillStyle = rad(c, x + 220, 76, 2, 70, [[0, 'rgba(255,138,42,0.55)'], [1, 'rgba(255,138,42,0)']]);
    c.fillRect(x + 150, 6, 140, 140);
    c.fillStyle = P.alarm;
    c.beginPath();
    c.arc(x + 220, 76, 9, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#fff';
    c.lineWidth = 2;
    c.stroke();
    frostBloom(c, x + 380, 640, 220, 0.5);
  }
  frostBloom(c, 0, 0, 260, 0.6);
  frostBloom(c, W, 0, 260, 0.6);
  c.fillStyle = '#9fc2da';
  c.fillRect(0, 648, W, 72);
}

function freezer(c, x, yb, w, h, col, seed, doorFrost) {
  const parts = [
    { p: (p) => rrect(p, x - w / 2, yb - h, w, h, 10), fill: col, line: '#12304f', lw: 2 },
    { p: (p) => rrect(p, x - w / 2 + 6, yb - 8, 14, 8, 2), fill: '#3b556b' },
    { p: (p) => rrect(p, x + w / 2 - 20, yb - 8, 14, 8, 2), fill: '#3b556b' },
  ];
  cutGroup(c, parts, { b: 2.8, blur: 4, sx: 2, sy: 3 });
  c.save();
  c.beginPath();
  rrect(c, x - w / 2, yb - h, w, h, 10);
  c.clip();
  c.fillStyle = 'rgba(255,255,255,0.28)';
  c.fillRect(x - w / 2, yb - h, w * 0.4, h);
  c.fillStyle = 'rgba(10,40,70,0.28)';
  c.fillRect(x + w * 0.2, yb - h, w * 0.3, h);
  // joint de porte et poignée
  c.strokeStyle = 'rgba(12,38,64,0.65)';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(x - w / 2 + 8, yb - h * 0.42); c.lineTo(x + w / 2 - 8, yb - h * 0.42);
  c.stroke();
  c.fillStyle = '#e8f3fa';
  c.fillRect(x + w / 2 - 22, yb - h * 0.7, 8, h * 0.4);
  c.fillStyle = '#12304f';
  c.fillRect(x + w / 2 - 22, yb - h * 0.7, 2, h * 0.4);
  // afficheur
  c.fillStyle = '#0c1e32';
  c.fillRect(x - w / 2 + 14, yb - h + 16, 46, 22);
  c.fillStyle = P.alarm;
  c.font = 'bold 15px monospace';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText('-80', x - w / 2 + 20, yb - h + 28);
  // givre sur la porte
  c.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < doorFrost; i++) {
    const px = x - w / 2 + hash2(i, seed, 5) * w, py = yb - h + hash2(i, seed, 6) * h * 0.9;
    c.beginPath();
    c.arc(px, py, 1 + hash2(i, seed, 7) * 3, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function layerFreezers(c, W) {
  const r = mulberry32(111);
  for (let i = 0; i < 6; i++) {
    const w = 130 + Math.floor(r() * 3) * 20, h = 300 + Math.floor(r() * 3) * 40;
    const x = 120 + i * 340 + r() * 50;
    const col = ['#7aa6c6', '#8db4d0', '#6f9bbd'][i % 3];
    wrapX(c, x - w / 2 - 8, w + 16, PER, (ox) => freezer(c, ox + w / 2 + 8, 600, w, h, col, i, 18));
    // fumée d'azote au pied
    wrapX(c, x - 90, 180, PER, (ox) => {
      c.fillStyle = rad(c, ox + 90, 590, 4, 90, [[0, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]);
      c.fillRect(ox, 500, 180, 100);
    });
  }
}

function dewar(c, x, yb, s) {
  const w = 54 * s, h = 120 * s;
  cutGroup(c, [
    { p: (p) => rrect(p, x - w / 2, yb - h, w, h, 16 * s), fill: '#c8d6e0', line: '#2a4a68', lw: 2 },
    { p: (p) => rrect(p, x - w * 0.36, yb - h - 12 * s, w * 0.72, 16 * s, 5), fill: '#6f8499' },
  ], { b: 2.6, blur: 4, sx: 2, sy: 3 });
  c.fillStyle = P.alarm;
  c.fillRect(x - w / 2 + 4, yb - h * 0.55, w - 8, 12 * s);
  c.fillStyle = 'rgba(255,255,255,0.6)';
  c.fillRect(x - w / 2 + 6, yb - h + 8, 6, h - 18);
  // azote liquide qui fume
  c.fillStyle = rad(c, x, yb - h - 20 * s, 2, 62 * s, [[0, 'rgba(255,255,255,0.8)'], [1, 'rgba(255,255,255,0)']]);
  c.fillRect(x - 70 * s, yb - h - 90 * s, 140 * s, 130 * s);
}

function cryoBoxes(c, x, y, r) {
  const cols = ['#ffffff', '#ff8a2a', '#5aa7e6', '#d8ecf8'];
  for (let k = 0; k < 3; k++) {
    const bw = 62 + Math.floor(r() * 3) * 8, bh = 26;
    const col = cols[Math.floor(r() * cols.length)];
    cutGroup(c, [{ p: (p) => rrect(p, x - bw / 2 + k * 4, y - 6 - (k + 1) * bh, bw, bh, 4), fill: col, line: '#2a4a68', lw: 1.6 }], { b: 2.2, blur: 3, sx: 1.5, sy: 2 });
    c.fillStyle = 'rgba(20,50,80,0.5)';
    for (let g = 0; g < 6; g++) c.fillRect(x - bw / 2 + 8 + k * 4 + g * 8, y - (k + 1) * bh + 2, 3, 12);
  }
}

function layerRacks(c, W) {
  const r = mulberry32(222);
  // montants de rack
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 230 + r() * 40;
    wrapX(c, x - 70, 140, PER, (ox) => {
      const cx = ox + 70;
      cutGroup(c, [
        { p: (p) => rrect(p, cx - 66, 300, 8, 340, 3), fill: '#7e97aa' },
        { p: (p) => rrect(p, cx + 58, 300, 8, 340, 3), fill: '#7e97aa' },
      ], { b: 2, blur: 3, sx: 1, sy: 2 });
      for (const y of [380, 500, 620]) {
        cutGroup(c, [{ p: (p) => rrect(p, cx - 70, y, 140, 9, 3), fill: '#a9bdcb' }], { b: 2, blur: 2, sx: 1, sy: 2 });
        if (r() > 0.25) cryoBoxes(c, cx, y, r);
      }
    });
  }
  // dewars d'azote
  for (let i = 0; i < 4; i++) {
    const x = 160 + i * 512 + r() * 80;
    wrapX(c, x - 70, 140, PER, (ox) => dewar(c, ox + 70, 650, 1.1));
  }
}

function layerNear(c) {
  const r = mulberry32(333);
  // volutes de brume d'azote
  for (let i = 0; i < 8; i++) {
    const x = r() * PER, y = 360 + r() * 330, rw = 90 + r() * 140, rh = 24 + r() * 34;
    wrapX(c, x - rw, rw * 2, PER, (ox) => {
      c.save();
      c.translate(ox + rw, y);
      c.scale(1, rh / rw);
      c.fillStyle = rad(c, 0, 0, 1, rw, [[0, 'rgba(255,255,255,0.4)'], [0.7, 'rgba(235,248,255,0.16)'], [1, 'rgba(235,248,255,0)']]);
      c.fillRect(-rw, -rw, rw * 2, rw * 2);
      c.restore();
    });
  }
  // stalactites de givre
  for (let i = 0; i < 12; i++) {
    const x = r() * PER, len = 36 + r() * 90, wd = 12 + r() * 14;
    wrapX(c, x - wd, wd * 2, PER, (ox) => {
      c.fillStyle = 'rgba(244,251,255,0.92)';
      c.strokeStyle = 'rgba(130,185,220,0.9)';
      c.lineWidth = 2;
      c.beginPath();
      poly(c, [[ox - wd, -4], [ox + wd, -4], [ox + 2, len]]);
      c.fill();
      c.stroke();
    });
  }
  // flocons en suspension
  c.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 36; i++) {
    const x = r() * PER, y = r() * 720, rr = 1.5 + r() * 3.2;
    c.beginPath();
    c.arc(x, y, rr, 0, Math.PI * 2);
    c.fill();
  }
}

export const w3 = {
  id: 'w3',
  palette: P,
  terrain: { border: 5, junction: 0, cellPath, paintCell, plank, grain: 0.5 },
  background: [
    { factor: 0.05, draw: layerWall },
    { factor: 0.14, draw: layerFreezers },
    { factor: 0.28, draw: layerRacks },
    { factor: 0.5, draw: layerNear },
  ],
};
