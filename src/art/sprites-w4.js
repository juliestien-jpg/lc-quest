// Ennemis, boss et projectiles du monde 4 (Laboratoire d'analyses) : bouchon, codebarre, rack, automate, automate-proj, automate-wave.
// Tailles, frames et origines : docs/decisions.md, D11 et D12.
// Ennemis violet, noir et rouge sur contour sombre : ils se détachent du décor blanc et gris par la forme et le contraste.
import {
  INK, GOLD, hash2, cutGroup, rrect, circle, ellipse, poly, lin, rad, star, fillPath, atlas, single,
} from './util.js';
import { angryEyes, xEyes, dizzy } from './sprites.js';

const DARK = '#2a1630';
const VIOLET = '#7a4fc8';
const VIOLET_D = '#4a2b8a';
const GREEN = '#2fb67c';
const RED = '#e0483c';
const GRAPHITE = '#2c3640';

// ---------------- Bouchon (72x56, origine 0.5,1) : bouchon de tube à couronne de pointes ----------------
function bouchonFrame(c, name) {
  const stun = name === 'stun';
  const w = name === 'walk-1' ? 1 : 0;
  c.translate(36, 52);
  const cy = stun ? 14 : 0;
  if (!stun) {
    const fx = w ? [-12, 9] : [-8, 13];
    cutGroup(c, fx.map((px, i) => ({ p: (x) => ellipse(x, px, -3 - (i ^ w ? 3 : 0), 6.5, 3.6), fill: DARK })), { b: 2.2, blur: 2, sy: 2.5 });
  }
  const domeH = stun ? 26 : 40;
  const col = stun ? '#a894d4' : VIOLET;
  const parts = [
    { p: (x) => rrect(x, -22, -domeH - 6 + (stun ? 4 : 0), 44, domeH, stun ? 12 : 16), fill: col, line: DARK, lw: 2 },
    { p: (x) => rrect(x, -27, -14 + (stun ? 4 : 0), 54, 12, 4), fill: stun ? '#8f7cc0' : VIOLET_D, line: DARK, lw: 2 },
  ];
  if (!stun) {
    // couronne de pointes sur le dessus (forme de danger)
    for (const px of [-14, 0, 14]) parts.unshift({ p: (x) => poly(x, [[px - 6, -44], [px, -56 - (px === 0 ? 4 : 0)], [px + 6, -44]]), fill: GRAPHITE, line: DARK, lw: 1.6 });
  }
  cutGroup(c, parts, { b: 3, blur: 3 });
  // stries de préhension
  c.strokeStyle = stun ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.38)';
  c.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    c.beginPath();
    c.moveTo(i * 6, -14 + (stun ? 4 : 0)); c.lineTo(i * 6, -22 + (stun ? 4 : 0));
    c.stroke();
  }
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.beginPath();
  c.ellipse(-12, -34 + (stun ? 8 : 0), 4, 7, 0.4, 0, Math.PI * 2);
  c.fill();
  if (stun) {
    xEyes(c, 0, -24 + 6, 9);
    dizzy(c, 0, -38 + 6);
    return;
  }
  angryEyes(c, 0, -27, 9, 5.2, 1.5);
  c.strokeStyle = '#fff';
  c.lineWidth = 2.4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-8, -15 - 2); c.lineTo(8, -15 - 2);
  c.stroke();
}

// ---------------- Code-barres illisible (64x64, origine 0.5,0.5) ----------------
function codebarreFrame(c, name) {
  c.translate(32, 32);
  if (name === 'pop') {
    c.fillStyle = rad(c, 0, 0, 2, 30, [[0, 'rgba(255,255,255,0.9)'], [0.5, 'rgba(224,72,60,0.35)'], [1, 'rgba(224,72,60,0)']]);
    c.fillRect(-32, -32, 64, 64);
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10 + 0.3, r0 = 9 + (i % 3) * 4;
      c.save();
      c.translate(Math.cos(a) * r0, Math.sin(a) * r0);
      c.rotate(a);
      c.fillStyle = i % 3 === 0 ? RED : DARK;
      c.strokeStyle = '#fff';
      c.lineWidth = 1.2;
      c.beginPath();
      c.rect(-9 + (i % 2) * 3, -1.6, 14, 3.2);
      c.fill();
      c.stroke();
      c.restore();
    }
    return;
  }
  const f1 = name === 'float-1';
  // ailerons violets qui battent
  for (const s of [-1, 1]) {
    cutGroup(c, [{ p: (x) => poly(x, [[s * 24, -4], [s * 34, f1 ? -16 : -6], [s * 33, f1 ? 0 : 8], [s * 24, 6]]), fill: VIOLET, line: DARK, lw: 1.6 }], { b: 2, blur: 2 });
  }
  cutGroup(c, [{ p: (x) => rrect(x, -26, -20, 52, 40, 5), fill: '#ffffff', line: DARK, lw: 2 }], { b: 2.6, blur: 3 });
  // barres : certaines tordues, d'autres coupées (code illisible)
  c.fillStyle = DARK;
  const xs = [-22, -19, -15, -12, -8, 8, 12, 15, 19, 22];
  xs.forEach((bx, i) => {
    const wob = (i % 3 === 1 ? (f1 ? 1.6 : -1.6) : 0);
    const bw = i % 3 === 0 ? 2.8 : 1.5;
    c.fillRect(bx + wob, -17, bw, 9);
    c.fillRect(bx - wob, 11, bw, 6);
  });
  // bande-visage sombre
  c.fillStyle = GRAPHITE;
  c.beginPath();
  rrect(c, -22, -8, 44, 18, 4);
  c.fill();
  angryEyes(c, 0, 1.5, 8, 4.6, 1.2);
  // repères d'erreur rouges aux coins
  c.strokeStyle = RED;
  c.lineWidth = 2.6;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-22, -16); c.lineTo(-17, -16);
  c.moveTo(-22, -16); c.lineTo(-22, -11);
  c.moveTo(22, 16); c.lineTo(17, 16);
  c.moveTo(22, 16); c.lineTo(22, 11);
  c.stroke();
}

// ---------------- Portoir à roulettes (72x72, origine 0.5,0.5) : carrousel de tubes ----------------
function rackFrame(c, name) {
  const stun = name === 'stun';
  c.translate(36, 36);
  const n = 10;
  const caps = (x) => {
    for (let i = 0; i < n; i++) {
      const a = (i * Math.PI * 2) / n;
      circle(x, Math.cos(a) * 29, Math.sin(a) * 29, 6.6);
    }
  };
  cutGroup(c, [
    { p: caps, fill: stun ? '#b6aad0' : VIOLET, line: DARK, lw: 1.6 },
    { p: (x) => circle(x, 0, 0, 27), fill: stun ? '#8e9aa5' : '#56626d', line: DARK, lw: 2 },
  ], { b: 2.6, blur: 3 });
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI * 2) / n;
    c.fillStyle = stun ? '#d0c8e0' : i % 2 ? GREEN : '#c9b3f2';
    c.beginPath();
    c.arc(Math.cos(a) * 29, Math.sin(a) * 29, 3.2, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = stun ? '#dfe5ea' : '#eef2f5';
  c.beginPath();
  circle(c, 0, 0, 20);
  c.fill();
  c.strokeStyle = DARK;
  c.lineWidth = 1.6;
  c.stroke();
  // alvéoles de tubes
  c.fillStyle = '#56626d';
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI * 2) / n + 0.3;
    c.beginPath();
    c.arc(Math.cos(a) * 13, Math.sin(a) * 13, 3, 0, Math.PI * 2);
    c.fill();
  }
  // moyeu à rayons
  c.strokeStyle = DARK;
  c.lineWidth = 2.4;
  c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    c.moveTo(0, 0); c.lineTo(Math.cos(a) * 20, Math.sin(a) * 20);
  }
  c.stroke();
  c.fillStyle = stun ? '#a0a8b0' : RED;
  c.beginPath();
  circle(c, 0, 0, 6);
  c.fill();
  c.strokeStyle = '#fff';
  c.lineWidth = 1.6;
  c.stroke();
  if (stun) dizzy(c, 0, -22);
}

// ---------------- Boss : l'Automate emballé (320x288, origine 0.5,1) ----------------
function tubeIcon(c, x, y, rot, liquid, cap) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  fillPath(c, (k) => rrect(k, -5, -14, 10, 28, 4), 'rgba(235,246,250,0.95)', INK, 1.4);
  c.fillStyle = liquid;
  c.beginPath();
  rrect(c, -3.6, -2, 7.2, 14, 3);
  c.fill();
  fillPath(c, (k) => rrect(k, -6, -18, 12, 8, 3), cap, INK, 1.4);
  c.restore();
}

function automateFrame(c, name) {
  const open = name === 'open', charge = name === 'charge', hurt = name === 'hurt', ko = name === 'ko';
  c.translate(160, 282);
  if (ko) {
    c.rotate(-0.08);
    c.scale(1, 0.9);
  }
  if (hurt) {
    c.rotate(0.05);
    c.translate(4, 0);
  }
  if (charge) c.rotate(0.03);
  // lignes de vitesse (la charge part vers la droite ; le code retourne l'image)
  if (charge) {
    c.strokeStyle = 'rgba(255,255,255,0.9)';
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.beginPath();
    for (const [y, l] of [[-170, 40], [-120, 52], [-70, 36], [-30, 28]]) {
      c.moveTo(-132, y); c.lineTo(-132 - l * 0.6, y);
    }
    c.stroke();
    c.fillStyle = rad(c, 0, -130, 40, 190, [[0, 'rgba(224,72,60,0.35)'], [1, 'rgba(224,72,60,0)']]);
    c.fillRect(-160, -282, 320, 288);
  }
  // bras robotisés (derrière le corps)
  const arms = ko
    ? [[-140, -90, -138, -46], [140, -90, 138, -46]]
    : charge ? [[-146, -150, -140, -200], [146, -150, 140, -200]]
      : open ? [[-146, -140, -142, -192], [146, -140, 142, -192]]
        : hurt ? [[-150, -150, -152, -196], [150, -150, 152, -196]]
          : [[-142, -108, -150, -62], [142, -108, 150, -62]];
  const armParts = [];
  for (const [ex, ey, hx, hy] of arms) {
    const sx = ex < 0 ? -108 : 108;
    armParts.push({ p: (x) => { x.moveTo(sx, -150); x.lineTo(ex, ey); x.lineTo(hx, hy); }, fill: '#6e7d89', stroke: 15 });
  }
  cutGroup(c, armParts, { b: 3, blur: 5, sx: 3, sy: 4 });
  for (const [ex, ey, hx, hy] of arms) {
    c.fillStyle = '#c9d3da';
    c.beginPath();
    circle(c, ex, ey, 9);
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.stroke();
    // pince
    c.fillStyle = GRAPHITE;
    c.beginPath();
    poly(c, [[hx - 10, hy], [hx - 3, hy + 16], [hx - 1, hy]]);
    c.fill();
    c.beginPath();
    poly(c, [[hx + 10, hy], [hx + 3, hy + 16], [hx + 1, hy]]);
    c.fill();
    if (!ko) tubeIcon(c, hx, hy - 10, ex < 0 ? -0.35 : 0.35, ex < 0 ? '#2fb67c' : '#e0483c', VIOLET);
  }
  // chenilles
  cutGroup(c, [{ p: (x) => rrect(x, -116, -48, 232, 44, 22), fill: GRAPHITE, line: INK, lw: 2.4 }], { b: 4, blur: 6, sx: 3, sy: 4 });
  c.fillStyle = '#8c9aa5';
  for (const wx of [-86, -30, 30, 86]) {
    c.beginPath();
    circle(c, wx, -26, 14);
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = GREEN;
    c.beginPath();
    circle(c, wx, -26, 4.2);
    c.fill();
    c.fillStyle = '#8c9aa5';
  }
  // capot (fermé : plaque bombée ; ouvert : relevé sur deux vérins)
  const bodyP = (x) => rrect(x, -112, -216, 224, 172, 16);
  const hoodClosed = (x) => rrect(x, -106, -248, 212, 40, 16);
  const parts = [];
  if (open) parts.push({ p: (x) => poly(x, [[-104, -216], [104, -216], [86, -270], [-86, -270]]), fill: '#d8c9f6', line: INK, lw: 2.4 });
  else parts.push({ p: hoodClosed, fill: '#d8c9f6', line: INK, lw: 2.4 });
  parts.push({ p: bodyP, fill: '#eef2f5', line: INK, lw: 2.5 });
  cutGroup(c, parts, { b: 4.4, blur: 7, sx: 3, sy: 5 });
  c.save();
  c.beginPath();
  bodyP(c);
  c.clip();
  c.fillStyle = lin(c, -112, -216, 112, -44, [[0, 'rgba(255,255,255,0.5)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(40,60,80,0.22)']]);
  c.fillRect(-112, -216, 224, 172);
  c.fillStyle = VIOLET;
  c.fillRect(-112, -62, 224, 10);
  c.fillStyle = GREEN;
  c.fillRect(-112, -52, 224, 5);
  c.restore();
  if (!open) {
    // poignée et voyant du capot
    fillPath(c, (x) => rrect(x, -26, -258, 52, 12, 6), '#8c9aa5', INK, 2);
    c.fillStyle = ko ? '#6f7f8c' : GREEN;
    c.beginPath();
    circle(c, 84, -229, 6);
    c.fill();
    c.strokeStyle = '#fff';
    c.lineWidth = 2;
    c.stroke();
    // inscription « automate » : ligne de codes
    c.fillStyle = INK;
    for (let i = 0; i < 20; i++) c.fillRect(-90 + i * 8, -202, i % 3 === 0 ? 4 : 2, 16);
    c.fillStyle = '#fff';
    c.fillRect(-92, -204, 188, 1.6);
  } else {
    // vérins
    c.strokeStyle = '#6e7d89';
    c.lineWidth = 8;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-96, -216); c.lineTo(-80, -262);
    c.moveTo(96, -216); c.lineTo(80, -262);
    c.stroke();
    // cavité : carrousel de tubes et noyau lumineux (zone vulnérable, les 110 px du haut)
    fillPath(c, (x) => rrect(x, -100, -210, 200, 80, 10), '#171132', '#fff', 3.4);
    c.fillStyle = rad(c, 0, -170, 6, 112, [[0, 'rgba(201,255,230,0.95)'], [0.4, 'rgba(120,255,190,0.55)'], [1, 'rgba(122,79,200,0)']]);
    c.fillRect(-112, -222, 224, 100);
    c.fillStyle = '#e8f0f4';
    c.beginPath();
    circle(c, 0, -170, 34);
    c.fill();
    c.strokeStyle = GREEN;
    c.lineWidth = 5;
    c.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      c.fillStyle = i % 2 ? VIOLET : GREEN;
      c.beginPath();
      circle(c, Math.cos(a) * 22, -170 + Math.sin(a) * 22, 5.4);
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.4;
      c.stroke();
    }
    c.fillStyle = '#fff';
    c.beginPath();
    circle(c, 0, -170, 9);
    c.fill();
    c.strokeStyle = VIOLET;
    c.lineWidth = 3;
    c.stroke();
    // anneaux de ciblage
    c.strokeStyle = 'rgba(255,255,255,0.85)';
    c.lineWidth = 2.4;
    c.setLineDash([6, 5]);
    c.beginPath();
    c.arc(0, -170, 46, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = GOLD;
    for (const [ax, ay] of [[-64, -184], [64, -184], [-64, -156], [64, -156]]) {
      c.beginPath();
      star(c, ax, ay, 5, 2, 4);
      c.fill();
    }
  }
  // visage : visière-lecteur à balayage rouge
  const faceY = open ? -122 : -156;
  fillPath(c, (x) => rrect(x, -92, faceY, 184, 62, 12), '#262b3a', '#fff', 3);
  fillPath(c, (x) => rrect(x, -78, faceY + 10, 156, 28, 14), '#0a0c14', '#aab4c0', 1.6);
  if (ko || hurt) {
    c.strokeStyle = ko ? '#aab4c0' : '#ffb0a8';
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.beginPath();
    for (const s of [-1, 1]) {
      c.moveTo(s * 34 - 12, faceY + 16); c.lineTo(s * 34 + 12, faceY + 32);
      c.moveTo(s * 34 + 12, faceY + 16); c.lineTo(s * 34 - 12, faceY + 32);
    }
    c.stroke();
  } else {
    c.save();
    c.shadowColor = RED;
    c.shadowBlur = 10;
    c.fillStyle = RED;
    c.beginPath();
    rrect(c, -70, faceY + 18, 140, charge ? 14 : 10, 6);
    c.fill();
    c.restore();
    c.fillStyle = '#fff';
    c.beginPath();
    rrect(c, -22, faceY + 20, 44, charge ? 10 : 6, 4);
    c.fill();
    // sourcils fâchés (barres violettes)
    c.strokeStyle = VIOLET;
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    const k = charge ? 14 : 8;
    c.moveTo(-72, faceY + 2 - 2); c.lineTo(-14, faceY + 6 + k * 0.4);
    c.moveTo(72, faceY + 2 - 2); c.lineTo(14, faceY + 6 + k * 0.4);
    c.stroke();
  }
  // bouche : distributeur de tubes en guise de dents
  const my = faceY + 44;
  const tubes = ko ? [0, 2, 5] : [0, 1, 2, 3, 4, 5];
  c.fillStyle = '#0a0c14';
  c.beginPath();
  rrect(c, -80, my - 4, 160, 24, 6);
  c.fill();
  tubes.forEach((i) => {
    const tx = -66 + i * 26.4;
    const up = charge ? (i % 2 ? -4 : 0) : 0;
    fillPath(c, (k) => rrect(k, tx - 7, my - 2 + up, 14, 20, 4), 'rgba(240,248,252,0.95)', INK, 1.4);
    c.fillStyle = [GREEN, '#c9b3f2', RED][i % 3];
    c.beginPath();
    rrect(c, tx - 5.2, my + 6 + up, 10.4, 10, 3);
    c.fill();
  });
  if (ko) {
    c.fillStyle = 'rgba(70,80,90,0.7)';
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      circle(c, -50 + i * 34, -264 - (i % 2) * 6, 11 + (i % 2) * 4);
      c.fill();
    }
  }
}

// ---------------- Tube lancé (48x48, centre) ----------------
function projDraw(c) {
  c.translate(24, 24);
  c.rotate(-0.75);
  cutGroup(c, [
    { p: (x) => rrect(x, -7, -17, 14, 36, 6), fill: 'rgba(240,248,252,0.97)', line: INK, lw: 2 },
    { p: (x) => rrect(x, -8.5, -22, 17, 11, 4), fill: VIOLET, line: INK, lw: 2 },
  ], { b: 2.2, blur: 3 });
  c.fillStyle = GREEN;
  c.beginPath();
  rrect(c, -5, -3, 10, 20, 4);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.8)';
  c.fillRect(-4.6, -14, 2.2, 14);
  c.fillStyle = 'rgba(255,255,255,0.45)';
  c.fillRect(-8, -19, 16, 2);
  // étiquette code-barres
  c.fillStyle = '#fff';
  c.fillRect(-5, 6, 10, 8);
  c.fillStyle = INK;
  for (let i = 0; i < 4; i++) c.fillRect(-4 + i * 2.4, 7, 1.2, 6);
}

// ---------------- Vague au sol (96x64, origine 0.5,1) : crête qui déferle, tubes emportés ----------------
function waveDraw(c) {
  const wave = (x) => {
    x.moveTo(0, 62);
    x.bezierCurveTo(16, 56, 28, 36, 40, 18);
    x.bezierCurveTo(50, 4, 72, 2, 82, 14);
    x.bezierCurveTo(78, 12, 72, 14, 70, 22);
    x.bezierCurveTo(78, 34, 90, 50, 96, 62);
    x.closePath();
  };
  cutGroup(c, [{ p: wave, fill: VIOLET, line: INK, lw: 2.2 }], { b: 2.4, blur: 3, sx: 1.5, sy: 2.5 });
  c.save();
  c.beginPath();
  wave(c);
  c.clip();
  c.fillStyle = lin(c, 0, 0, 0, 64, [[0, '#a98be6'], [0.55, VIOLET], [1, VIOLET_D]]);
  c.fillRect(0, 0, 96, 64);
  // bande verte du réactif
  c.fillStyle = GREEN;
  c.beginPath();
  c.moveTo(0, 62); c.bezierCurveTo(22, 52, 36, 40, 52, 36); c.lineTo(60, 62);
  c.closePath();
  c.fill();
  c.restore();
  // écume : pointes blanches le long de la crête
  c.fillStyle = '#fff';
  c.strokeStyle = INK;
  c.lineWidth = 1.4;
  for (const [x, y] of [[26, 38], [38, 22], [50, 10], [64, 8], [78, 14]]) {
    c.beginPath();
    poly(c, [[x - 5, y + 5], [x + 1, y - 5], [x + 6, y + 4]]);
    c.fill();
    c.stroke();
  }
  // tubes emportés dans la vague
  tubeIcon(c, 36, 50, 0.9, '#e0483c', GREEN);
  tubeIcon(c, 62, 40, -0.6, '#ffffff', VIOLET);
  c.fillStyle = '#fff';
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  c.beginPath();
  rrect(c, 0, 58, 96, 6, 3);
  c.fill();
  c.stroke();
}

export function makeSprites(scene) {
  atlas(scene, 'bouchon', 72, 56, ['walk-0', 'walk-1', 'stun'], bouchonFrame, 0.4);
  atlas(scene, 'codebarre', 64, 64, ['float-0', 'float-1', 'pop'], codebarreFrame, 0.2);
  atlas(scene, 'rack', 72, 72, ['roll', 'stun'], rackFrame, 0.35);
  atlas(scene, 'automate', 320, 288, ['idle', 'charge', 'open', 'hurt', 'ko'], automateFrame, 0.35);
  single(scene, 'automate-proj', 48, 48, projDraw, 0.2);
  single(scene, 'automate-wave', 96, 64, waveDraw, 0.25);
}
