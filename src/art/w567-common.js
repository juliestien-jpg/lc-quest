// Aides partagées par les mondes 5, 6 et 7 (world-w5.js, world-w6.js, world-w7.js) et la fin du jeu (ending.js).
// Rien d'autre que du dessin : aucune logique de jeu.
import { hash2, cutGroup, rrect, circle, ellipse, poly, lin, rad, star, alpha, mix, mulberry32 } from './util.js';

export { angryEyes, xEyes, dizzy } from './sprites.js';

export const DARK = '#2a1630';

// Contour de case légèrement irrégulier (même principe que theme-w1) : les cases voisines se recouvrent sans couture.
export function jitterCellPath(J = 2.2, seed = 3) {
  const vj = (i, j, s) => [(hash2(i, j, s) - 0.5) * 2 * J, (hash2(i, j, s + 7) - 0.5) * 2 * J];
  return function cellPath(c, col, row, x, y) {
    const v = (dx, dy) => {
      const [jx, jy] = vj(col + dx, row + dy, seed);
      return [x + dx * 64 + jx, y + dy * 64 + jy];
    };
    const mt = (dy) => [x + 32, y + dy * 64 + vj(col, row + dy, seed + 8)[1]];
    const ml = (dx) => [x + dx * 64 + vj(col + dx, row, seed + 10)[0], y + 32];
    const pts = [v(0, 0), mt(0), v(1, 0), ml(1), v(1, 1), mt(1), v(0, 1), ml(0)];
    const cx = x + 32, cy = y + 32;
    pts.forEach((p, i) => {
      const dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy) || 1;
      const qx = p[0] + (dx / l) * 0.8, qy = p[1] + (dy / l) * 0.8;
      i ? c.lineTo(qx, qy) : c.moveTo(qx, qy);
    });
    c.closePath();
  };
}

// Bloc arrondi « cellule » pour les thèmes micro.
export function roundCellPath(rad0 = 20) {
  return function cellPath(c, col, row, x, y) {
    const j = (k) => (hash2(col, row, k) - 0.5) * 3;
    rrect(c, x - 2 + j(1), y - 2 + j(2), 68 + j(3), 68 + j(4), rad0 + hash2(col, row, 5) * 4);
  };
}

// Bandes diagonales (signalétique) dans un rectangle.
export function stripes(c, x, y, w, h, c1, c2, step = 10) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = c1;
  c.fillRect(x, y, w, h);
  c.fillStyle = c2;
  for (let i = -h; i < w + h; i += step * 2) {
    c.beginPath();
    c.moveTo(x + i, y + h);
    c.lineTo(x + i + step, y + h);
    c.lineTo(x + i + step + h, y);
    c.lineTo(x + i + h, y);
    c.closePath();
    c.fill();
  }
  c.restore();
}

// Éclat de « pop » d'un flotteur : halo + éclats rayonnants + gouttelettes.
export function popBurst(c, cols, core = 'rgba(255,255,255,0.9)') {
  c.fillStyle = rad(c, 0, 0, 2, 30, [[0, core], [0.5, alpha(cols[0], 0.4)], [1, alpha(cols[0], 0)]]);
  c.fillRect(-32, -32, 64, 64);
  c.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.2;
    c.strokeStyle = '#fff';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
    c.lineTo(Math.cos(a) * (i % 2 ? 22 : 29), Math.sin(a) * (i % 2 ? 22 : 29));
    c.stroke();
    c.strokeStyle = cols[i % cols.length];
    c.lineWidth = 2.6;
    c.stroke();
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.5, r = 18 + (i % 2) * 5;
    c.beginPath();
    c.arc(Math.cos(a) * r, Math.sin(a) * r, 2.6, 0, Math.PI * 2);
    c.fillStyle = cols[(i + 1) % cols.length];
    c.fill();
    c.strokeStyle = '#fff';
    c.lineWidth = 1.2;
    c.stroke();
  }
}

// Petites étoiles de « touché » pour les boss.
export function hurtStars(c, pts, col = '#ffd23a') {
  for (const [x, y, r] of pts) {
    c.beginPath();
    star(c, x, y, r, r * 0.4, 4);
    c.fillStyle = col;
    c.fill();
    c.strokeStyle = '#fff';
    c.lineWidth = 1.6;
    c.stroke();
  }
}

// Bouffées de fumée ou de poussière (KO).
export function puffs(c, pts, col = 'rgba(235,235,240,0.92)') {
  for (const [x, y, r] of pts) {
    cutGroup(c, [{ p: (k) => circle(k, x, y, r), fill: col }], { b: 2.4, blur: 3, sx: 1, sy: 2 });
  }
}

// Yeux ronds de boss (blanc, pupille, sourcil) : mood = 'angry' | 'wide' | 'x' | 'smug' | 'closed'
export function bossEyes(c, x, y, gap, r, mood, pupil = DARK, dx = 0) {
  c.save();
  c.lineCap = 'round';
  for (const s of [-1, 1]) {
    const ex = x + s * gap;
    if (mood === 'x') {
      c.strokeStyle = pupil;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(ex - r * 0.6, y - r * 0.6);
      c.lineTo(ex + r * 0.6, y + r * 0.6);
      c.moveTo(ex + r * 0.6, y - r * 0.6);
      c.lineTo(ex - r * 0.6, y + r * 0.6);
      c.stroke();
      continue;
    }
    if (mood === 'closed') {
      c.strokeStyle = pupil;
      c.lineWidth = 3.6;
      c.beginPath();
      c.arc(ex, y - 2, r * 0.8, 0.15 * Math.PI, 0.85 * Math.PI);
      c.stroke();
      continue;
    }
    c.beginPath();
    c.ellipse(ex, y, r, r * (mood === 'smug' ? 0.7 : 1.05), 0, 0, Math.PI * 2);
    c.fillStyle = '#fff';
    c.fill();
    c.strokeStyle = DARK;
    c.lineWidth = 2.2;
    c.stroke();
    c.beginPath();
    c.arc(ex + dx + s * (mood === 'angry' ? -1.5 : 0), y + 1, r * (mood === 'wide' ? 0.36 : 0.5), 0, Math.PI * 2);
    c.fillStyle = pupil;
    c.fill();
    if (mood === 'angry' || mood === 'smug') {
      c.strokeStyle = DARK;
      c.lineWidth = 4.4;
      c.beginPath();
      if (mood === 'angry') {
        c.moveTo(ex - s * (r + 5), y - r - 8);
        c.lineTo(ex + s * (r - 1), y - r + 2);
      } else {
        c.moveTo(ex - s * (r + 2), y - r - 2);
        c.lineTo(ex + s * (r + 2), y - r - 6);
      }
      c.stroke();
    }
  }
  c.restore();
}

export { mulberry32, hash2, cutGroup, rrect, circle, ellipse, poly, lin, rad, star, alpha, mix };
