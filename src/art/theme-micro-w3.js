// Thème micro-w3 : cryo-microscopie. Cristaux de glace et cellules cryoprotégées sur fond bleu-violet nuit.
// Les blocs '#' sont des cristaux facettés sombres à arêtes lumineuses (dessus blanc-cyan), les '=' des éclats de glace.
import { mulberry32, hash2, cutGroup, rrect, poly, lin, rad, mix, wrapX, alpha } from './util.js';

const P = {
  bg: '#0a0c2e', violet: '#6a4bff', violetDeep: '#241a6e', blue: '#47b9ff', cyan: '#8ff1ff', pink: '#d58bff', white: '#f2fbff',
};
const PER = 2048;

// ---------- Terrain : cristaux ----------
function cellPath(c, col, row, x, y) {
  const j = (k) => (hash2(col, row, k) - 0.5) * 3;
  const cut = 11 + hash2(col, row, 6) * 4;
  const x0 = x - 2 + j(1), y0 = y - 2 + j(2), x1 = x + 66 + j(3), y1 = y + 66 + j(4);
  poly(c, [[x0 + cut, y0], [x1 - cut, y0], [x1, y0 + cut], [x1, y1 - cut], [x1 - cut, y1], [x0 + cut, y1], [x0, y1 - cut], [x0, y0 + cut]]);
}

function paintCell(c, col, row, nb) {
  const h = (k) => hash2(col, row, k);
  c.fillStyle = lin(c, 0, 0, 64, 64, [[0, '#2b2192'], [0.5, '#1a1470'], [1, '#0e0a45']]);
  c.fillRect(-6, -6, 76, 76);
  // facettes de cristal
  const fa = h(1) * 20, fb = h(2) * 20;
  const facets = [
    [[-6, -6], [32 + fa, -6], [18, 32 + fb]],
    [[70, -6], [70, 40], [40, 20]],
    [[-6, 70], [24, 70], [10, 44]],
    [[70, 70], [44 + fb, 70], [58, 36]],
  ];
  facets.forEach((f, i) => {
    c.fillStyle = i % 2 ? 'rgba(143,241,255,0.14)' : 'rgba(213,139,255,0.16)';
    c.beginPath();
    poly(c, f);
    c.fill();
  });
  c.strokeStyle = alpha(P.cyan, 0.55);
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(18, 32 + fb); c.lineTo(32 + fa, -6);
  c.moveTo(40, 20); c.lineTo(70, 40);
  c.moveTo(10, 44); c.lineTo(24, 70);
  c.stroke();
  // cellule cryoprotégée prise dans la glace (rare)
  if (nb.depth >= 1 && h(9) > 0.8) {
    c.fillStyle = rad(c, 32, 34, 2, 18, [[0, 'rgba(213,139,255,0.8)'], [1, 'rgba(106,75,255,0.25)']]);
    c.beginPath();
    c.arc(32, 34, 16, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = alpha(P.pink, 0.9);
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = '#ffe8ff';
    c.beginPath();
    c.arc(30, 33, 5, 0, Math.PI * 2);
    c.fill();
  }
  // lueur de bord
  c.strokeStyle = alpha(P.blue, 0.75);
  c.lineWidth = 3.4;
  c.beginPath();
  rrect(c, 2, 2, 60, 60, 12);
  c.stroke();
  if (!nb.u) {
    c.fillStyle = P.white;
    c.fillRect(-6, -6, 76, 13);
    c.fillStyle = P.cyan;
    c.fillRect(-6, 7, 76, 3);
    c.fillStyle = 'rgba(143,241,255,0.35)';
    c.fillRect(-6, 10, 76, 7);
  }
}

// Plateforme '=' : éclat de glace translucide, arête vive très claire
function plank(c, x, y, w, seed) {
  const top = y + 4, h = 20;
  const path = (k) => {
    k.moveTo(x + 8, top);
    k.lineTo(x + w - 8, top);
    k.lineTo(x + w, top + h * 0.5);
    k.lineTo(x + w - 8, top + h);
    k.lineTo(x + 8, top + h);
    k.lineTo(x, top + h * 0.5);
    k.closePath();
  };
  cutGroup(c, [{ p: path, fill: '#7fd6ff', line: '#1f4db0', lw: 2 }], { b: 4.5, blur: 6, sx: 3, sy: 4 });
  c.save();
  c.beginPath();
  path(c);
  c.clip();
  c.fillStyle = lin(c, 0, top, 0, top + h, [[0, '#ffffff'], [0.45, '#a8e8ff'], [1, '#5aa0f0']]);
  c.fillRect(x, top, w, h);
  c.strokeStyle = 'rgba(255,255,255,0.8)';
  c.lineWidth = 2;
  for (let px = x + 18 + hash2(seed, 2, 3) * 10; px < x + w - 10; px += 34) {
    c.beginPath();
    c.moveTo(px, top + h); c.lineTo(px + 10, top);
    c.stroke();
  }
  c.restore();
}

// ---------- Décor ----------
function snowflake(c, x, y, r, rot, col, lw, alphaV) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.lineCap = 'round';
  c.globalAlpha = alphaV;
  for (let i = 0; i < 6; i++) {
    c.save();
    c.rotate((i * Math.PI) / 3);
    c.beginPath();
    c.moveTo(0, 0); c.lineTo(r, 0);
    for (const k of [0.45, 0.72]) {
      c.moveTo(r * k, 0); c.lineTo(r * (k + 0.2), r * 0.2);
      c.moveTo(r * k, 0); c.lineTo(r * (k + 0.2), -r * 0.2);
    }
    c.stroke();
    c.restore();
  }
  c.restore();
}

function cryoCell(c, x, y, r, a, seed) {
  c.save();
  c.globalAlpha = a;
  c.fillStyle = rad(c, x, y, 2, r * 1.5, [[0, 'rgba(213,139,255,0.55)'], [1, 'rgba(213,139,255,0)']]);
  c.fillRect(x - r * 1.5, y - r * 1.5, r * 3, r * 3);
  c.strokeStyle = alpha(P.pink, 0.9);
  c.lineWidth = Math.max(2, r * 0.12);
  c.fillStyle = 'rgba(70,40,170,0.55)';
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = alpha(P.cyan, 0.85);
  c.beginPath();
  c.arc(x + r * 0.1, y, r * 0.38, 0, Math.PI * 2);
  c.fill();
  // aiguilles de glace autour (la cellule est protégée de leur piqûre)
  c.strokeStyle = alpha(P.cyan, 0.7);
  c.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const an = hash2(seed, i, 4) * 6.28;
    c.beginPath();
    c.moveTo(x + Math.cos(an) * r * 1.1, y + Math.sin(an) * r * 1.1);
    c.lineTo(x + Math.cos(an) * r * 1.6, y + Math.sin(an) * r * 1.6);
    c.stroke();
  }
  c.restore();
}

function layerDark(c, W, H) {
  c.fillStyle = lin(c, 0, 0, W, H, [[0, '#07082a'], [0.5, '#171060'], [1, '#0a1250']]);
  c.fillRect(0, 0, W, H);
  const r = mulberry32(51);
  for (let i = 0; i < 5; i++) {
    const x = r() * PER, y = 80 + r() * 560, rr = 120 + r() * 110;
    wrapX(c, x - rr, rr * 2, PER, (ox) => snowflake(c, ox + rr, y, rr, r() * 3, P.violet, 8, 0.2));
  }
}

function layerBig(c) {
  const r = mulberry32(61);
  for (let i = 0; i < 5; i++) {
    const x = 120 + i * 400 + r() * 100, y = 100 + r() * 520, rr = 40 + r() * 60;
    wrapX(c, x - rr * 1.5, rr * 3, PER, (ox) => cryoCell(c, ox + rr * 1.5, y, rr, 0.55, 10 + i));
  }
}

function layerMid(c) {
  const r = mulberry32(71);
  for (let i = 0; i < 12; i++) {
    const x = r() * PER, y = r() * 720, rr = 28 + r() * 50;
    wrapX(c, x - rr, rr * 2, PER, (ox) => snowflake(c, ox + rr, y, rr, r() * 3, P.cyan, 3.4, 0.6));
  }
  for (let i = 0; i < 9; i++) {
    const x = r() * PER, y = r() * 720, rr = 14 + r() * 20;
    wrapX(c, x - rr * 1.5, rr * 3, PER, (ox) => cryoCell(c, ox + rr * 1.5, y, rr, 0.8, 30 + i));
  }
}

function layerNear(c) {
  const r = mulberry32(81);
  c.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 46; i++) {
    const x = r() * PER, y = r() * 720, rr = 1.4 + r() * 3.2;
    wrapX(c, x - rr, rr * 2, PER, (ox) => {
      c.beginPath();
      poly(c, [[ox + rr, y - rr * 2.4], [ox + rr * 2, y], [ox + rr, y + rr * 2.4], [ox, y]]);
      c.fill();
    });
  }
  for (let i = 0; i < 3; i++) {
    const x = r() * PER, rr = 26 + r() * 20;
    wrapX(c, x - rr, rr * 2, PER, (ox) => snowflake(c, ox + rr, 100 + r() * 500, rr, r() * 3, '#ffffff', 2.6, 0.7));
  }
}

export const microW3 = {
  id: 'micro-w3',
  palette: P,
  terrain: { border: 5, junction: 10, cellPath, paintCell, plank, grain: 0.4, ghost: { fill: '#8fd6ff', edge: '#eafaff' } },
  background: [
    { factor: 0.05, draw: layerDark },
    { factor: 0.14, draw: layerBig },
    { factor: 0.3, draw: layerMid },
    { factor: 0.55, draw: layerNear },
  ],
};
