// Thème w2 : Imagerie & microscopie (salle d'imagerie et chambre noire).
// Paillasses sombres, microscopes, écrans d'images de cellules, lames porte-objet, lumière inactinique ambre-rouge,
// bleu nuit, touches de cyan. Les surfaces praticables restent claires pour rester lisibles quand le jeu assombrit.
import { mulberry32, hash2, cutGroup, rrect, circle, poly, lin, rad, mix, wrapX, fillPath, alpha } from './util.js';

const P = {
  night: '#0f1a33', navy: '#1c2d52', navyMid: '#2c4574', navyDeep: '#15233f', steel: '#c3d2e6', steelDark: '#6f86a6',
  cyan: '#4fd8e8', amber: '#ffb347', safe: '#e0503a', safeGlow: '#ff7a4a', glass: '#bfe9f4', green: '#8CC63F',
};

// ---------- Terrain ----------
const J = 2.0;
function vj(i, j, s) {
  return [(hash2(i, j, s) - 0.5) * 2 * J, (hash2(i, j, s + 7) - 0.5) * 2 * J];
}

function cellPath(c, col, row, x, y) {
  const v = (dx, dy) => {
    const [jx, jy] = vj(col + dx, row + dy, 3);
    return [x + dx * 64 + jx, y + dy * 64 + jy];
  };
  const mt = (dx, dy) => {
    const [, jy] = vj(col, row + dy, 11);
    return [x + 32, y + dy * 64 + jy];
  };
  const ml = (dx) => {
    const [jx] = vj(col + dx, row, 13);
    return [x + dx * 64 + jx, y + 32];
  };
  const pts = [v(0, 0), mt(0, 0), v(1, 0), ml(1), v(1, 1), mt(0, 1), v(0, 1), ml(0)];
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
  const base = mix(P.navyMid, P.navyDeep, t);
  // panneaux d'armoire de paillasse
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      const h = hash2(col * 2 + i, row * 2 + j, 5);
      c.fillStyle = mix(base, h > 0.5 ? '#6f8fc0' : '#08101f', 0.06 + h * 0.07);
      c.fillRect(-4 + i * 32, -4 + j * 32, 36, 36);
    }
  }
  c.strokeStyle = 'rgba(5,10,28,0.6)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(32, -4); c.lineTo(32, 68);
  c.moveTo(-4, 32); c.lineTo(68, 32);
  c.stroke();
  c.strokeStyle = 'rgba(150,190,255,0.16)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(3, 30); c.lineTo(3, 3); c.lineTo(30, 3);
  c.moveTo(35, 30); c.lineTo(35, 3); c.lineTo(62, 3);
  c.moveTo(3, 62); c.lineTo(3, 35); c.lineTo(30, 35);
  c.moveTo(35, 62); c.lineTo(35, 35); c.lineTo(62, 35);
  c.stroke();
  // tiroir à poignée ambrée
  if (nb.depth >= 1 && hash2(col, row, 9) > 0.7) {
    c.fillStyle = 'rgba(255,179,71,0.1)';
    rrect(c, 8, 12, 48, 38, 5);
    c.fill();
    c.strokeStyle = 'rgba(255,179,71,0.6)';
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = P.amber;
    c.fillRect(24, 28, 16, 4);
  }
  // voyant cyan / rouge (instruments sous la paillasse)
  if (nb.depth >= 1 && hash2(col, row, 21) > 0.88) {
    c.fillStyle = hash2(col, row, 22) > 0.5 ? P.cyan : P.safeGlow;
    c.beginPath();
    c.arc(50, 50, 4, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.7)';
    c.beginPath();
    c.arc(49, 49, 1.4, 0, Math.PI * 2);
    c.fill();
  }
  if (!nb.l) { c.fillStyle = 'rgba(160,200,255,0.18)'; c.fillRect(-4, -4, 5, 72); }
  if (!nb.r) { c.fillStyle = 'rgba(0,5,20,0.35)'; c.fillRect(60, -4, 8, 72); }
  if (!nb.d) { c.fillStyle = 'rgba(0,5,20,0.35)'; c.fillRect(-4, 58, 72, 10); }
  // plan de travail : dessus clair (acier), filet cyan : très lisible dans le noir
  if (!nb.u) {
    c.fillStyle = P.steel;
    c.fillRect(-4, -6, 72, 20);
    c.fillStyle = '#8ba3c4';
    c.fillRect(-4, 14, 72, 2.5);
    c.fillStyle = P.cyan;
    c.fillRect(-4, 16.5, 72, 3);
    c.fillStyle = 'rgba(30,60,110,0.22)';
    for (let i = 0; i < 3; i++) c.fillRect(8 + i * 22 + hash2(col, row, 30 + i) * 6, 5 + (i % 2) * 4, 8, 1.5);
    c.fillStyle = '#ffffff';
    c.fillRect(-4, -2, 72, 3);
  }
}

// Plateforme '=' : lame porte-objet en verre posée de chant, étiquette dépolie ambre à une extrémité
function plank(c, x, y, w, seed) {
  const top = y + 3, h = 22;
  const edge = (xx, yy, k) => [xx, yy + (hash2(Math.floor(xx / 16), seed, k) - 0.5) * 1.6];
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
  cutGroup(c, [{ p: path, fill: P.glass, line: '#1d4a78', lw: 2 }], { b: 4.5, blur: 5, sx: 3, sy: 4 });
  c.save();
  c.beginPath();
  path(c);
  c.clip();
  c.fillStyle = '#86c3dc';
  c.fillRect(x - 2, top + 13, w + 4, 12);
  c.fillStyle = '#ffffff';
  c.fillRect(x - 2, top + 1, w + 4, 4);
  // étiquette dépolie à gauche
  c.fillStyle = P.amber;
  c.fillRect(x - 2, top - 1, Math.min(34, w * 0.45), h + 2);
  c.fillStyle = 'rgba(255,255,255,0.55)';
  c.fillRect(x + 4, top + 5, Math.min(22, w * 0.3), 3);
  c.fillRect(x + 4, top + 11, Math.min(14, w * 0.2), 3);
  // lamelle couvre-objet
  const cx0 = x + Math.min(40, w * 0.5);
  if (w > 80) {
    c.fillStyle = 'rgba(255,255,255,0.45)';
    c.fillRect(cx0, top + 4, w - (cx0 - x) - 12, h - 8);
    c.strokeStyle = '#1d4a78';
    c.lineWidth = 1.4;
    c.strokeRect(cx0, top + 4, w - (cx0 - x) - 12, h - 8);
  }
  c.fillStyle = P.cyan;
  c.fillRect(x - 2, top + 18, w + 4, 2);
  c.restore();
}

// ---------- Décor (4 plans de 2048 x 720, répétables) ----------
const PER = 2048;

// Microscope de profil (vue de côté)
function scope(c, x, yb, s, col, accent) {
  const parts = [
    { p: (p) => rrect(p, x - 38 * s, yb - 12 * s, 76 * s, 12 * s, 4 * s), fill: col },
    { p: (p) => { p.moveTo(x - 30 * s, yb - 12 * s); p.lineTo(x - 14 * s, yb - 12 * s); p.bezierCurveTo(x - 4 * s, yb - 60 * s, x + 6 * s, yb - 100 * s, x + 24 * s, yb - 120 * s); p.lineTo(x + 38 * s, yb - 108 * s); p.bezierCurveTo(x + 20 * s, yb - 80 * s, x + 12 * s, yb - 40 * s, x + 14 * s, yb - 12 * s); p.closePath(); }, fill: col },
    { p: (p) => rrect(p, x - 22 * s, yb - 74 * s, 54 * s, 8 * s, 3 * s), fill: mix(col, '#0a1226', 0.35) },
    { p: (p) => rrect(p, x + 4 * s, yb - 128 * s, 36 * s, 16 * s, 5 * s), fill: mix(col, '#ffffff', 0.15) },
    { p: (p) => rrect(p, x + 12 * s, yb - 150 * s, 12 * s, 24 * s, 4 * s), fill: mix(col, '#0a1226', 0.2) },
    { p: (p) => rrect(p, x - 8 * s, yb - 108 * s, 14 * s, 38 * s, 5 * s), fill: mix(col, '#0a1226', 0.15) },
  ];
  cutGroup(c, parts, { b: 2.6 * Math.max(0.8, s), blur: 3, sx: 1.5, sy: 2 });
  c.fillStyle = accent;
  c.beginPath();
  c.arc(x + 26 * s, yb - 120 * s, 2.6 * s, 0, Math.PI * 2);
  c.fill();
  c.fillRect(x - 36 * s, yb - 8 * s, 8 * s, 2 * s);
}

// Écran montrant des cellules fluorescentes
function screen(c, x, y, w, h, seed) {
  cutGroup(c, [{ p: (p) => rrect(p, x, y, w, h, 7), fill: '#26334f' }], { b: 3, blur: 5, sx: 2, sy: 3 });
  const ix = x + 7, iy = y + 7, iw = w - 14, ih = h - 14;
  c.save();
  c.beginPath();
  rrect(c, ix, iy, iw, ih, 4);
  c.clip();
  c.fillStyle = '#050d22';
  c.fillRect(ix, iy, iw, ih);
  const r = mulberry32(seed);
  const n = 3 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const cx = ix + 14 + r() * (iw - 28), cy = iy + 14 + r() * (ih - 28), rr = Math.min(iw, ih) * (0.1 + r() * 0.1);
    c.fillStyle = rad(c, cx, cy, 1, rr * 1.7, [[0, 'rgba(110,255,150,0.55)'], [1, 'rgba(110,255,150,0)']]);
    c.fillRect(cx - rr * 2, cy - rr * 2, rr * 4, rr * 4);
    c.strokeStyle = r() > 0.5 ? 'rgba(255,100,120,0.8)' : 'rgba(110,255,150,0.8)';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(cx, cy, rr * 1.2, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#5d8cff';
    c.beginPath();
    c.arc(cx + rr * 0.1, cy, rr * 0.55, 0, Math.PI * 2);
    c.fill();
  }
  // lignes de balayage
  c.fillStyle = 'rgba(255,255,255,0.05)';
  for (let yy = iy; yy < iy + ih; yy += 5) c.fillRect(ix, yy, iw, 1.5);
  c.restore();
  c.fillStyle = P.cyan;
  c.beginPath();
  c.arc(x + w - 9, y + h - 4.5, 1.8, 0, Math.PI * 2);
  c.fill();
}

function layerWall(c, W, H) {
  c.fillStyle = lin(c, 0, 0, 0, H, [[0, '#0b1430'], [0.6, '#17284f'], [1, '#1f3560']]);
  c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(120,160,230,0.07)';
  c.lineWidth = 2;
  for (let x = 0; x <= W; x += 128) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  for (let y = 0; y <= H; y += 128) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  // lampes inactiniques au plafond : halos ambre-rouge
  for (let k = 0; k < 4; k++) {
    const x = 160 + k * 512;
    c.fillStyle = rad(c, x + 90, 20, 8, 340, [[0, 'rgba(255,110,70,0.42)'], [0.5, 'rgba(224,80,58,0.14)'], [1, 'rgba(224,80,58,0)']]);
    c.fillRect(x - 250, 0, 680, 420);
    c.fillStyle = 'rgba(255,120,80,0.1)';
    c.beginPath();
    poly(c, [[x + 60, 40], [x + 120, 40], [x + 250, 640], [x - 70, 640]]);
    c.fill();
    cutGroup(c, [{ p: (p) => rrect(p, x + 40, 20, 100, 22, 8), fill: '#3a2a3a' }], { b: 3, blur: 4, sx: 1, sy: 2 });
    c.fillStyle = '#ffb08a';
    c.fillRect(x + 56, 34, 68, 6);
    // petite fenêtre de la chambre noire
    cutGroup(c, [{ p: (p) => rrect(p, x + 160, 120, 150, 210, 8), fill: '#12203f' }], { b: 3, blur: 5, sx: 2, sy: 3 });
    c.strokeStyle = 'rgba(79,216,232,0.4)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x + 235, 120); c.lineTo(x + 235, 330);
    c.stroke();
  }
  c.fillStyle = '#0c1630';
  c.fillRect(0, 640, W, 80);
}

function layerShelves(c, W) {
  const r = mulberry32(111);
  for (const y of [310, 470]) {
    cutGroup(c, [{ p: (p) => rrect(p, -10, y, W + 20, 14, 3), fill: '#41578a' }], { b: 2, blur: 3, sx: 1, sy: 2 });
    for (let i = 0; i < 14; i++) {
      const x = 50 + i * 146 + r() * 60;
      const kind = Math.floor(r() * 3);
      wrapX(c, x - 50, 110, PER, (ox) => {
        const cx = ox + 50;
        if (kind === 0) { // boîte à lames
          cutGroup(c, [{ p: (p) => rrect(p, cx - 36, y - 38, 72, 38, 4), fill: '#5a74aa' }], { b: 2.4, blur: 3, sx: 1.5, sy: 2 });
          c.fillStyle = P.amber;
          c.fillRect(cx - 28, y - 28, 56, 6);
          c.fillStyle = 'rgba(255,255,255,0.4)';
          for (let k = 0; k < 6; k++) c.fillRect(cx - 28 + k * 10, y - 18, 3, 12);
        } else if (kind === 1) { // pile de lames
          for (let k = 0; k < 4; k++) cutGroup(c, [{ p: (p) => rrect(p, cx - 30 + (k % 2) * 3, y - 10 - k * 9, 60, 8, 2), fill: k % 2 ? '#a6d5e6' : '#8fc5da' }], { b: 1.8, blur: 2, sx: 1, sy: 1.5 });
        } else { // écran miniature
          screen(c, cx - 40, y - 62, 80, 62, Math.floor(r() * 9999));
        }
      });
    }
  }
}

function layerBench(c, W) {
  const r = mulberry32(222);
  cutGroup(c, [{ p: (p) => rrect(p, -10, 590, W + 20, 150, 4), fill: '#243a68' }], { b: 3, blur: 6, sx: 0, sy: -2 });
  c.fillStyle = '#7f9fd0';
  c.fillRect(0, 590, W, 12);
  c.fillStyle = 'rgba(79,216,232,0.55)';
  c.fillRect(0, 602, W, 2.5);
  c.fillStyle = 'rgba(150,190,255,0.14)';
  for (let x = 0; x < W; x += 128) c.fillRect(x, 618, 3, 100);
  const cols = ['#7a93c4', '#8fa6d0', '#6f89bd'];
  for (let i = 0; i < 7; i++) {
    const x = 130 + i * 292 + (r() - 0.5) * 40;
    const k = i % 4;
    const col = cols[Math.floor(r() * cols.length)];
    wrapX(c, x - 110, 220, PER, (ox) => {
      const cx = ox + 110;
      if (k === 0 || k === 2) {
        scope(c, cx, 590, 1.15, col, P.safeGlow);
      } else if (k === 1) {
        screen(c, cx - 78, 440, 156, 116, 700 + i);
        cutGroup(c, [{ p: (p) => rrect(p, cx - 14, 556, 28, 34, 3), fill: '#3a4f80' }], { b: 2.4, blur: 3, sx: 1.5, sy: 2 });
      } else { // lampe de chambre noire sur pied
        cutGroup(c, [
          { p: (p) => rrect(p, cx - 4, 470, 8, 120, 3), fill: '#52689c' },
          { p: (p) => rrect(p, cx - 32, 580, 64, 10, 3), fill: '#52689c' },
          { p: (p) => { p.moveTo(cx - 40, 460); p.lineTo(cx + 40, 460); p.lineTo(cx + 22, 430); p.lineTo(cx - 22, 430); p.closePath(); }, fill: '#c24a38' },
        ], { b: 2.6, blur: 3 });
        c.fillStyle = rad(c, cx, 466, 2, 110, [[0, 'rgba(255,120,80,0.5)'], [1, 'rgba(255,120,80,0)']]);
        c.fillRect(cx - 110, 440, 220, 150);
      }
    });
  }
}

// Premier plan : pellicules en séchage, bokeh ambre-rouge, câbles
function layerNear(c, W) {
  const r = mulberry32(333);
  c.globalAlpha = 0.5;
  for (let i = 0; i < 9; i++) {
    const x = r() * PER, y = 80 + r() * 560, rr = 14 + r() * 40;
    wrapX(c, x - rr, rr * 2, PER, (ox) => {
      c.fillStyle = rad(c, ox + rr, y, 1, rr, [[0, 'rgba(255,150,100,0.5)'], [0.8, 'rgba(255,110,70,0.22)'], [1, 'rgba(255,110,70,0)']]);
      c.beginPath();
      c.arc(ox + rr, y, rr, 0, Math.PI * 2);
      c.fill();
    });
  }
  c.globalAlpha = 0.9;
  // fil à linge de chambre noire + pellicules
  for (let i = 0; i < 4; i++) {
    const x = 120 + i * 512 + r() * 60;
    const len = 150 + r() * 150;
    wrapX(c, x - 30, 60, PER, (ox) => {
      const cx = ox + 30;
      c.strokeStyle = '#9fb3cc';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(cx, -10); c.lineTo(cx, 22);
      c.stroke();
      cutGroup(c, [{ p: (p) => rrect(p, cx - 4, 18, 8, 10, 2), fill: '#9fb3cc' }], { b: 1.6, blur: 2 });
      cutGroup(c, [{ p: (p) => rrect(p, cx - 16, 26, 32, len, 3), fill: '#1a2238' }], { b: 3, blur: 5, sx: 2, sy: 3 });
      const nfr = Math.floor((len - 12) / 34);
      for (let f = 0; f < nfr; f++) {
        const fy = 34 + f * 34;
        c.fillStyle = rad(c, cx, fy + 13, 1, 16, [[0, '#8fe8a8'], [0.6, '#3a7aa8'], [1, '#14295a']]);
        c.fillRect(cx - 10, fy, 20, 26);
        c.fillStyle = '#e8eef8';
        c.fillRect(cx - 14, fy + 2, 2.5, 4);
        c.fillRect(cx - 14, fy + 14, 2.5, 4);
        c.fillRect(cx + 11.5, fy + 2, 2.5, 4);
        c.fillRect(cx + 11.5, fy + 14, 2.5, 4);
      }
    });
  }
  c.globalAlpha = 1;
}

export const w2 = {
  id: 'w2',
  palette: P,
  terrain: { border: 5, junction: 0, cellPath, paintCell, plank, grain: 0.5, ghost: { fill: '#6fd6ef', edge: '#d8fbff' } },
  background: [
    { factor: 0.05, draw: layerWall },
    { factor: 0.14, draw: layerShelves },
    { factor: 0.28, draw: layerBench },
    { factor: 0.5, draw: layerNear },
  ],
};
