// Ennemis, boss et rayon du monde 2 (Imagerie & microscopie) : poussiere, reflet, lentille, objectif, beam.
// Tailles, frames et origines : docs/decisions.md, D11.
import {
  INK, GOLD, DANGER, hash2, cutGroup, rrect, circle, ellipse, poly, lin, rad, star, atlas, alpha, mix,
} from './util.js';
import { angryEyes, xEyes, dizzy } from './sprites.js';

const DARK = '#2a1630';

// ---------------- Mouton de poussière (72x56, origine 0.5,1) ----------------
function poussiereFrame(c, name) {
  const stun = name === 'stun';
  const w = name === 'walk-1' ? 1 : 0;
  c.translate(36, 52);
  const cy = stun ? -13 : -24 + (w ? -1.5 : 0);
  const rx = stun ? 31 : 27, ry = stun ? 12 : 22;
  // contour effiloché : pointes de bourre irrégulières (silhouette hérissée = danger)
  const fuzz = (x) => {
    const n = 22;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const k = 1.05 + (i % 2 ? 0.3 : 0.02) + (hash2(i, w, 7) - 0.5) * 0.14;
      const px = Math.cos(a) * rx * k, py = cy + Math.sin(a) * ry * k;
      i ? x.lineTo(px, py) : x.moveTo(px, py);
    }
    x.closePath();
  };
  if (!stun) {
    const fx = w ? [-12, 9] : [-8, 13];
    cutGroup(c, fx.map((px, i) => ({ p: (x) => ellipse(x, px, -3 - (i ^ w ? 3 : 0), 6.5, 3.6), fill: DARK })), { b: 2.2, blur: 2, sy: 2.5 });
  }
  cutGroup(c, [{ p: fuzz, fill: stun ? '#cfc7bb' : '#b9ad9d', line: DARK, lw: 2 }], { b: 3, blur: 3 });
  // touffes claires et sombres
  c.save();
  c.beginPath();
  fuzz(c);
  c.clip();
  c.fillStyle = rad(c, -8, cy - 9, 2, 26, [[0, 'rgba(255,255,255,0.6)'], [1, 'rgba(255,255,255,0)']]);
  c.fillRect(-40, cy - 30, 80, 60);
  c.strokeStyle = 'rgba(70,56,48,0.55)';
  c.lineWidth = 1.6;
  c.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const a = hash2(i, 3, 1) * Math.PI * 2, r0 = 6 + hash2(i, 3, 2) * 12;
    const px = Math.cos(a) * r0 * 1.2, py = cy + Math.sin(a) * r0 * 0.9;
    c.beginPath();
    c.moveTo(px, py);
    c.quadraticCurveTo(px + 5, py - 4, px + 9 * (i % 2 ? 1 : -1), py + 1);
    c.stroke();
  }
  c.restore();
  if (stun) {
    xEyes(c, 0, cy - 2, 9);
    dizzy(c, 0, cy - 20);
    return;
  }
  angryEyes(c, 0, cy - 3, 9, 5.2, 1.5);
  c.strokeStyle = DARK;
  c.lineWidth = 2.2;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-7, cy + 10);
  c.quadraticCurveTo(0, cy + 5, 7, cy + 10);
  c.stroke();
}

// ---------------- Reflet lumineux (64x64, origine 0.5,0.5) ----------------
function refletFrame(c, name) {
  c.translate(32, 32);
  if (name === 'pop') {
    c.fillStyle = rad(c, 0, 0, 2, 30, [[0, 'rgba(255,255,255,0.9)'], [0.5, 'rgba(126,232,255,0.4)'], [1, 'rgba(126,232,255,0)']]);
    c.fillRect(-32, -32, 64, 64);
    c.strokeStyle = '#fff';
    c.lineWidth = 3;
    c.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      c.beginPath();
      c.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
      c.lineTo(Math.cos(a) * (i % 2 ? 22 : 29), Math.sin(a) * (i % 2 ? 22 : 29));
      c.stroke();
    }
    c.beginPath();
    c.arc(0, 0, 9, 0, Math.PI * 2);
    c.strokeStyle = '#7ee8ff';
    c.lineWidth = 2.5;
    c.stroke();
    return;
  }
  const f1 = name === 'float-1';
  // halo (le reflet brille dans le noir)
  c.fillStyle = rad(c, 0, 0, 3, 32, [[0, 'rgba(255,246,190,0.85)'], [0.45, 'rgba(126,232,255,0.38)'], [1, 'rgba(126,232,255,0)']]);
  c.fillRect(-32, -32, 64, 64);
  const rot = f1 ? Math.PI / 10 : 0;
  const big = f1 ? 28 : 26;
  cutGroup(c, [
    { p: (x) => star(x, 0, 0, big, 6, 4, -Math.PI / 2 + rot), fill: '#fff3b0', line: INK, lw: 1.8 },
    { p: (x) => star(x, 0, 0, 17, 5, 4, -Math.PI / 4 + rot), fill: '#bff4ff', line: INK, lw: 1.4 },
  ], { b: 2.2, blur: 3, shadow: true });
  // coeur blanc fâché
  c.fillStyle = rad(c, 0, 0, 1, 11, [[0, '#ffffff'], [1, '#ffeaa0']]);
  c.beginPath();
  circle(c, 0, 0, 10);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 1.4;
  c.stroke();
  angryEyes(c, 0, 0.5, 4.2, 2.8, 0.6);
}

// ---------------- Lentille qui roule (72x72, origine 0.5,0.5) ----------------
function lentilleFrame(c, name) {
  const stun = name === 'stun';
  c.translate(36, 36);
  const teeth = (x) => {
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI * 2) / 14;
      x.moveTo(Math.cos(a - 0.12) * 29, Math.sin(a - 0.12) * 29);
      x.lineTo(Math.cos(a) * 34.5, Math.sin(a) * 34.5);
      x.lineTo(Math.cos(a + 0.12) * 29, Math.sin(a + 0.12) * 29);
      x.closePath();
    }
  };
  const ringCol = stun ? '#a9b4bf' : '#6d7f99';
  cutGroup(c, [
    { p: teeth, fill: stun ? '#8a96a2' : DARK },
    { p: (x) => circle(x, 0, 0, 30), fill: ringCol, line: DARK, lw: 2 },
  ], { b: 2.8, blur: 3 });
  // verre
  c.fillStyle = stun
    ? rad(c, -6, -6, 2, 24, [[0, '#e4eaee'], [1, '#98a6b2']])
    : rad(c, -6, -7, 2, 25, [[0, '#f2fdff'], [0.5, '#8fe0f4'], [1, '#3d93c4']]);
  c.beginPath();
  circle(c, 0, 0, 23);
  c.fill();
  c.strokeStyle = DARK;
  c.lineWidth = 1.8;
  c.stroke();
  // anneaux de lentille
  c.strokeStyle = 'rgba(255,255,255,0.6)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.arc(0, 0, 15, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.8)';
  c.lineWidth = 3.2;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(0, 0, 18, Math.PI * 1.1, Math.PI * 1.4);
  c.stroke();
  // repère de rotation : gros point rouge et chevron (asymétrique, pour voir qu'elle roule)
  c.beginPath();
  circle(c, 20, 0, 4.2);
  c.fillStyle = stun ? '#fff' : DANGER;
  c.fill();
  c.strokeStyle = '#fff';
  c.lineWidth = 1.6;
  c.stroke();
  c.beginPath();
  c.moveTo(0, -12);
  c.lineTo(-5, -17);
  c.lineTo(0, -22);
  c.closePath();
  c.fillStyle = '#ffd966';
  c.fill();
  c.strokeStyle = DARK;
  c.lineWidth = 1.2;
  c.stroke();
  if (stun) {
    c.fillStyle = INK;
    c.font = 'bold 20px sans-serif';
    c.textAlign = 'center';
    c.fillText('z', -2, 7);
  }
}

// ---------------- Objectif flou (boss, 320x288, origine 0.5,0.5) ----------------
// Repère local : centre de la frame en (0,0). Lentille (zone vulnérable) en bas : centre (0,66), les 140 px du bas = y >= 4.
const LENS_Y = 66;

function lensGlass(c, mode) {
  const g = {
    idle: [[0, '#b4c6d8'], [0.6, '#6c88a6'], [1, '#3c5674']],
    hurt: [[0, '#c8d4e0'], [0.6, '#8498b0'], [1, '#475d78']],
    ko: [[0, '#4a566a'], [0.7, '#2a3446'], [1, '#161c28']],
    charge: [[0, '#fff3b8'], [0.35, '#ffb347'], [0.75, '#ff5a3c'], [1, '#9a1e18']],
    focus: [[0, '#ffffff'], [0.3, '#dcfaff'], [0.65, '#46d8f4'], [1, '#1c70c4']],
  }[mode];
  c.fillStyle = rad(c, -10, LENS_Y - 12, 3, 52, g);
  c.beginPath();
  circle(c, 0, LENS_Y, 48);
  c.fill();
}

function drawObjective(c, mode) {
  const charge = mode === 'charge', focus = mode === 'focus', ko = mode === 'ko', hurt = mode === 'hurt';
  const barrel = charge ? mix('#d8e0ea', '#ff9a6a', 0.45) : ko ? '#9aa6b4' : '#d8e0ea';
  const darkMetal = charge ? '#7a3a3a' : '#44566c';
  const thread = (x) => rrect(x, -60, -132, 120, 22, 8);
  const barrelP = (x) => rrect(x, -88, -114, 176, 108, 22);
  const cone = (x) => poly(x, [[-88, -16], [88, -16], [72, 36], [-72, 36]]);
  const nose = (x) => circle(x, 0, LENS_Y, 62);
  cutGroup(c, [
    { p: thread, fill: darkMetal, line: DARK, lw: 2 },
    { p: cone, fill: mix(barrel, '#6f84a0', 0.35), line: DARK, lw: 2 },
    { p: nose, fill: darkMetal, line: DARK, lw: 2.4 },
    { p: barrelP, fill: barrel, line: DARK, lw: 2.5 },
  ], { b: 4.4, blur: 7, sx: 3, sy: 5 });
  // relief du barillet
  c.save();
  c.beginPath();
  barrelP(c);
  c.clip();
  c.fillStyle = lin(c, -88, 0, 88, 0, [[0, 'rgba(255,255,255,0.5)'], [0.35, 'rgba(255,255,255,0)'], [1, 'rgba(20,40,70,0.28)']]);
  c.fillRect(-88, -114, 176, 108);
  c.restore();
  // moletage du filetage
  c.strokeStyle = 'rgba(255,255,255,0.35)';
  c.lineWidth = 2;
  c.beginPath();
  for (let x = -52; x <= 52; x += 8) { c.moveTo(x, -128); c.lineTo(x, -114); }
  c.stroke();
  // bague de grossissement verte (clin d'œil LabCollector) et son texte
  c.fillStyle = charge ? '#ff7a3c' : '#8CC63F';
  c.fillRect(-88, -52, 176, 26);
  c.strokeStyle = DARK;
  c.lineWidth = 2;
  c.strokeRect(-88, -52, 176, 26);
  c.fillStyle = DARK;
  c.font = 'bold 18px "Trebuchet MS", Arial, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('40×  0.65', 0, -38);
  c.textBaseline = 'alphabetic';
  // yeux sur le barillet
  if (ko) {
    c.save();
    c.translate(0, -80);
    c.scale(2, 2);
    xEyes(c, 0, 0, 15);
    c.restore();
  } else if (hurt) {
    c.strokeStyle = DARK;
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-42, -92); c.lineTo(-24, -80); c.lineTo(-42, -68);
    c.moveTo(42, -92); c.lineTo(24, -80); c.lineTo(42, -68);
    c.stroke();
  } else {
    angryEyes(c, 0, -80, 30, 11, charge ? 0 : 2);
  }
  // anneau de la lentille + verre
  c.strokeStyle = DARK;
  c.lineWidth = 3;
  c.beginPath();
  c.arc(0, LENS_Y, 52, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = '#2a3446';
  c.beginPath();
  c.arc(0, LENS_Y, 51, 0, Math.PI * 2);
  c.fill();
  lensGlass(c, mode);
  c.strokeStyle = DARK;
  c.lineWidth = 2.5;
  c.beginPath();
  c.arc(0, LENS_Y, 48, 0, Math.PI * 2);
  c.stroke();
  // anneaux concentriques du verre
  c.lineWidth = 1.6;
  c.strokeStyle = focus ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.35)';
  for (const r of [34, 21]) {
    c.beginPath();
    c.arc(0, LENS_Y, r, 0, Math.PI * 2);
    c.stroke();
  }
  // reflet en croissant
  c.strokeStyle = 'rgba(255,255,255,0.75)';
  c.lineWidth = 4;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(0, LENS_Y, 40, Math.PI * 1.08, Math.PI * 1.38);
  c.stroke();
  if (ko) {
    c.strokeStyle = 'rgba(210,225,240,0.85)';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-6, LENS_Y - 44); c.lineTo(4, LENS_Y - 18); c.lineTo(-12, LENS_Y + 2); c.lineTo(8, LENS_Y + 22); c.lineTo(0, LENS_Y + 44);
    c.moveTo(4, LENS_Y - 18); c.lineTo(28, LENS_Y - 10);
    c.stroke();
  }
  if (hurt) {
    c.strokeStyle = 'rgba(40,52,70,0.8)';
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(-22, LENS_Y - 30); c.lineTo(-6, LENS_Y - 8); c.lineTo(-24, LENS_Y + 8);
    c.stroke();
  }
}

function objectifFrame(c, name) {
  c.translate(160, 144);
  const mode = name;
  if (name === 'ko') {
    c.rotate(-0.1);
    c.scale(1, 0.88);
    c.translate(0, 12);
  }
  if (name === 'hurt') {
    c.rotate(0.06);
    c.translate(3, 0);
  }
  if (name === 'charge') {
    c.fillStyle = rad(c, 0, 0, 40, 160, [[0, 'rgba(255,90,60,0.5)'], [1, 'rgba(255,90,60,0)']]);
    c.fillRect(-160, -144, 320, 288);
    // traits de vibration
    c.strokeStyle = 'rgba(255,170,90,0.8)';
    c.lineWidth = 3;
    c.lineCap = 'round';
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.moveTo(s * (112 + i * 10), -60 + i * 38);
        c.lineTo(s * (126 + i * 10), -66 + i * 38);
        c.stroke();
      }
    }
  }
  if (name === 'focus') {
    // halo net de la lentille (cible)
    c.fillStyle = rad(c, 0, LENS_Y, 30, 112, [[0, 'rgba(180,250,255,0.6)'], [1, 'rgba(120,230,255,0)']]);
    c.fillRect(-160, -90, 320, 234);
  }
  if (name === 'idle') {
    // image « floue » : contours doublés
    c.save();
    c.globalAlpha = 0.5;
    c.translate(-8, -2);
    drawObjective(c, 'idle');
    c.restore();
    c.save();
    c.globalAlpha = 0.5;
    c.translate(8, 2);
    drawObjective(c, 'idle');
    c.restore();
    c.save();
    c.globalAlpha = 0.55;
    drawObjective(c, 'idle');
    c.restore();
    return;
  }
  drawObjective(c, mode);
  if (name === 'focus') {
    // cible : anneau pointillé doré, éclat et chevrons qui pointent vers la lentille
    c.save();
    c.setLineDash([9, 7]);
    c.strokeStyle = GOLD;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(0, LENS_Y, 57, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    c.restore();
    c.strokeStyle = '#fff';
    c.lineWidth = 2.6;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-30, LENS_Y); c.lineTo(30, LENS_Y);
    c.moveTo(0, LENS_Y - 30); c.lineTo(0, LENS_Y + 30);
    c.stroke();
    c.fillStyle = '#fff';
    c.beginPath();
    star(c, -14, LENS_Y - 18, 14, 3, 4);
    c.fill();
    for (const s of [-1, 1]) {
      cutGroup(c, [{ p: (x) => poly(x, [[s * 104, LENS_Y - 14], [s * 78, LENS_Y], [s * 104, LENS_Y + 14]]), fill: GOLD, line: DARK, lw: 1.6 }], { b: 2, blur: 2 });
    }
  }
}

// ---------------- Rayon de lumière (96x720, origine 0.5,0) ----------------
function beamFrame(c, name) {
  const cx = 48;
  if (name === 'warn') {
    // emprise future : cadre très pâle pointillé + trait fin pointillé au centre
    c.setLineDash([12, 12]);
    c.strokeStyle = 'rgba(255,255,255,0.28)';
    c.lineWidth = 2;
    c.strokeRect(17, 1, 62, 718);
    c.strokeStyle = 'rgba(255,255,255,0.8)';
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(cx, 0); c.lineTo(cx, 720);
    c.stroke();
    c.strokeStyle = '#ff4a30';
    c.lineWidth = 3.6;
    c.beginPath();
    c.moveTo(cx, 0); c.lineTo(cx, 720);
    c.stroke();
    c.setLineDash([]);
    // flèches vers le bas le long du trait
    c.fillStyle = '#ff4a30';
    c.strokeStyle = '#fff';
    c.lineWidth = 1.4;
    for (let y = 60; y < 720; y += 150) {
      c.beginPath();
      poly(c, [[cx - 7, y], [cx + 7, y], [cx, y + 11]]);
      c.fill();
      c.stroke();
    }
    return;
  }
  // fire : colonne de lumière pleine, bords vifs et crénelés
  c.fillStyle = lin(c, 0, 0, 96, 0, [[0, 'rgba(255,170,60,0)'], [0.14, 'rgba(255,170,60,0.35)'], [0.5, 'rgba(255,170,60,0.15)'], [0.86, 'rgba(255,170,60,0.35)'], [1, 'rgba(255,170,60,0)']]);
  c.fillRect(0, 0, 96, 720);
  const col = lin(c, 16, 0, 80, 0, [[0, '#ff9a2e'], [0.22, '#ffe08a'], [0.5, '#ffffff'], [0.78, '#ffe08a'], [1, '#ff9a2e']]);
  c.fillStyle = col;
  c.fillRect(16, 0, 64, 720);
  // bords crénelés (forme de danger)
  c.fillStyle = '#ff7a1c';
  for (const [x0, dir] of [[16, -1], [80, 1]]) {
    for (let y = 8; y < 720; y += 22) {
      c.beginPath();
      poly(c, [[x0, y], [x0 + dir * 9, y + 5], [x0, y + 11]]);
      c.fill();
    }
    c.fillRect(x0 - 1.5, 0, 3, 720);
  }
  // cœur brûlant et stries
  c.fillStyle = 'rgba(255,255,255,0.9)';
  c.fillRect(cx - 7, 0, 14, 720);
  c.fillStyle = 'rgba(255,255,255,0.55)';
  for (let y = 20; y < 720; y += 64) c.fillRect(cx - 18, y, 36, 4);
  // flash de source en haut
  c.fillStyle = rad(c, cx, 0, 2, 56, [[0, 'rgba(255,255,255,0.95)'], [1, 'rgba(255,255,255,0)']]);
  c.fillRect(0, 0, 96, 60);
}

export function makeSpritesW2(scene) {
  atlas(scene, 'poussiere', 72, 56, ['walk-0', 'walk-1', 'stun'], poussiereFrame, 0.4);
  atlas(scene, 'reflet', 64, 64, ['float-0', 'float-1', 'pop'], refletFrame, 0.15);
  atlas(scene, 'lentille', 72, 72, ['roll', 'stun'], lentilleFrame, 0.35);
  atlas(scene, 'objectif', 320, 288, ['idle', 'charge', 'focus', 'hurt', 'ko'], objectifFrame, 0.35);
  atlas(scene, 'beam', 96, 720, ['warn', 'fire'], beamFrame, 0);
}
