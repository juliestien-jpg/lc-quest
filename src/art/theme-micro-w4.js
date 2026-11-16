// Thème micro-w4 : gouttes de réactifs et cellules sanguines, rouge et ambre.
// Les blocs '#' sont de gros globules rouges sombres à membrane ambrée lumineuse (dessus clair), les '=' des brins de fibrine.
import { mulberry32, hash2, cutGroup, rrect, poly, lin, rad, wrapX, alpha } from './util.js';

const P = {
  bg: '#1c0610', red: '#d62f45', redDeep: '#6e0f26', amber: '#ffb347', amberLight: '#ffe0a0', pink: '#ff8fa6', white: '#fff4e6',
};
const PER = 2048;

// ---------- Terrain : globules rouges ----------
function cellPath(c, col, row, x, y) {
  const j = (k) => (hash2(col, row, k) - 0.5) * 3;
  rrect(c, x - 2 + j(1), y - 2 + j(2), 68 + j(3), 68 + j(4), 24 + hash2(col, row, 5) * 4);
}

function paintCell(c, col, row, nb) {
  const h = (k) => hash2(col, row, k);
  c.fillStyle = rad(c, 32, 34, 4, 52, [[0, '#4a0b1e'], [0.6, '#7a1229'], [1, '#a31c36']]);
  c.fillRect(-6, -6, 76, 76);
  // creux central du globule (biconcave)
  c.fillStyle = 'rgba(30,2,12,0.55)';
  c.beginPath();
  c.ellipse(32, 32, 20, 16, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(255,143,166,0.45)';
  c.lineWidth = 2;
  c.stroke();
  // goutte de réactif ambre incluse (rare)
  if (nb.depth >= 1 && h(9) > 0.82) {
    c.fillStyle = rad(c, 30, 32, 1, 12, [[0, '#fff1c8'], [1, '#e08a1a']]);
    c.beginPath();
    c.moveTo(32, 14);
    c.bezierCurveTo(48, 34, 46, 50, 32, 50);
    c.bezierCurveTo(18, 50, 16, 34, 32, 14);
    c.fill();
  }
  c.strokeStyle = alpha(P.amber, 0.85);
  c.lineWidth = 3.4;
  c.beginPath();
  rrect(c, 2.5, 2.5, 59, 59, 20);
  c.stroke();
  if (!nb.u) {
    c.fillStyle = P.amberLight;
    c.fillRect(-6, -6, 76, 12);
    c.fillStyle = P.amber;
    c.fillRect(-6, 6, 76, 3);
    c.fillStyle = 'rgba(255,179,71,0.3)';
    c.fillRect(-6, 9, 76, 7);
  }
}

// Plateforme '=' : brin de fibrine ambre, nœuds aux extrémités
function plank(c, x, y, w, seed) {
  const top = y + 6, h = 16;
  const path = (k) => rrect(k, x, top, w, h, 8);
  cutGroup(c, [{ p: path, fill: '#f2a43a', line: '#7a3a08', lw: 2 }], { b: 4.5, blur: 6, sx: 3, sy: 4 });
  c.save();
  c.beginPath();
  path(c);
  c.clip();
  c.fillStyle = lin(c, 0, top, 0, top + h, [[0, '#fff2cc'], [0.5, '#ffc766'], [1, '#d9801a']]);
  c.fillRect(x, top, w, h);
  c.strokeStyle = 'rgba(122,58,8,0.4)';
  c.lineWidth = 1.6;
  for (let px = x + 10; px < x + w; px += 14) {
    c.beginPath();
    c.moveTo(px, top); c.lineTo(px + 6 + hash2(Math.floor(px), seed, 3) * 4, top + h);
    c.stroke();
  }
  c.restore();
}

// ---------- Décor ----------
function rbc(c, x, y, r, rot, a) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.globalAlpha = a;
  c.fillStyle = rad(c, 0, 0, r * 0.2, r, [[0, '#ff6a80'], [0.7, '#c42c44'], [1, '#7a1229']]);
  c.beginPath();
  c.ellipse(0, 0, r, r * 0.82, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = alpha(P.pink, 0.8);
  c.lineWidth = Math.max(1.5, r * 0.07);
  c.stroke();
  c.fillStyle = 'rgba(70,5,25,0.6)';
  c.beginPath();
  c.ellipse(0, 0, r * 0.5, r * 0.36, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function droplet(c, x, y, r, a) {
  c.save();
  c.globalAlpha = a;
  c.fillStyle = rad(c, x - r * 0.3, y + r * 0.1, r * 0.1, r * 1.1, [[0, '#fff3cc'], [0.5, '#ffb347'], [1, '#c9650c']]);
  c.beginPath();
  c.moveTo(x, y - r * 1.5);
  c.bezierCurveTo(x + r * 1.1, y - r * 0.2, x + r, y + r, x, y + r);
  c.bezierCurveTo(x - r, y + r, x - r * 1.1, y - r * 0.2, x, y - r * 1.5);
  c.fill();
  c.strokeStyle = 'rgba(255,240,200,0.8)';
  c.lineWidth = Math.max(1.4, r * 0.1);
  c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.8)';
  c.beginPath();
  c.ellipse(x - r * 0.35, y - r * 0.1, r * 0.16, r * 0.34, 0.3, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function layerDark(c, W, H) {
  c.fillStyle = lin(c, 0, 0, W, H, [[0, '#14040c'], [0.5, '#2a0a14'], [1, '#3a1208']]);
  c.fillRect(0, 0, W, H);
  const r = mulberry32(51);
  for (let i = 0; i < 6; i++) {
    const x = r() * PER, y = 60 + r() * 600, rr = 110 + r() * 100;
    wrapX(c, x - rr, rr * 2, PER, (ox) => rbc(c, ox + rr, y, rr, r() * 3, 0.18));
  }
}

function layerBig(c) {
  const r = mulberry32(61);
  for (let i = 0; i < 7; i++) {
    const x = 80 + i * 290 + r() * 80, y = 100 + r() * 520, rr = 44 + r() * 50;
    wrapX(c, x - rr, rr * 2, PER, (ox) => rbc(c, ox + rr, y, rr, r() * 3, 0.55));
  }
}

function layerMid(c) {
  const r = mulberry32(71);
  for (let i = 0; i < 12; i++) {
    const x = r() * PER, y = r() * 720, rr = 20 + r() * 26;
    wrapX(c, x - rr, rr * 2, PER, (ox) => rbc(c, ox + rr, y, rr, r() * 3, 0.8));
  }
  for (let i = 0; i < 9; i++) {
    const x = r() * PER, y = 40 + r() * 640, rr = 10 + r() * 16;
    wrapX(c, x - rr * 1.5, rr * 3, PER, (ox) => droplet(c, ox + rr * 1.5, y, rr, 0.85));
  }
}

function layerNear(c) {
  const r = mulberry32(81);
  for (let i = 0; i < 40; i++) {
    const x = r() * PER, y = r() * 720, rr = 1.6 + r() * 3.4;
    wrapX(c, x - rr, rr * 2, PER, (ox) => {
      c.fillStyle = r() > 0.5 ? 'rgba(255,224,160,0.9)' : 'rgba(255,143,166,0.85)';
      c.beginPath();
      c.arc(ox + rr, y, rr, 0, Math.PI * 2);
      c.fill();
    });
  }
  for (let i = 0; i < 4; i++) {
    const x = r() * PER, rr = 22 + r() * 20;
    wrapX(c, x - rr * 1.5, rr * 3, PER, (ox) => droplet(c, ox + rr * 1.5, 100 + r() * 500, rr, 0.6));
  }
}

export const microW4 = {
  id: 'micro-w4',
  palette: P,
  terrain: { border: 5, junction: 9, cellPath, paintCell, plank, grain: 0.4, ghost: { fill: '#ffb347', edge: '#fff2d6' } },
  background: [
    { factor: 0.05, draw: layerDark },
    { factor: 0.14, draw: layerBig },
    { factor: 0.3, draw: layerMid },
    { factor: 0.55, draw: layerNear },
  ],
};
