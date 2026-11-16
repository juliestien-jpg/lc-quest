// Ennemis, boss et projectiles du monde 3 (Biobanque −80 °C) : givron, flocon, tube-orphelin, congelo, congelo-proj, congelo-wave.
// Tailles, frames et origines : docs/decisions.md, D11 et D12.
// Ennemis cobalt, blancs et orange : ils se détachent du décor bleu glacé par la forme (pointes) et le contraste.
import {
  INK, hash2, cutGroup, rrect, circle, ellipse, poly, lin, rad, star, fillPath, atlas, single, alpha,
} from './util.js';
import { angryEyes, xEyes, dizzy } from './sprites.js';

const DARK = '#2a1630';
const COBALT = '#2f64d0';
const COBALT_D = '#1b3f95';
const FROST = '#f4fbff';
const ALARM = '#ff8a2a';

// ---------------- Givron (72x56, origine 0.5,1) : bloc de givre grincheux ----------------
function givronFrame(c, name) {
  const stun = name === 'stun';
  const w = name === 'walk-1' ? 1 : 0;
  c.translate(36, 52);
  const top = stun ? -26 : -46 + (w ? 1.5 : 0);
  const half = stun ? 31 : 27;
  const body = (x) => {
    x.moveTo(-half, -3);
    x.lineTo(-half, top + 10);
    x.lineTo(-half + 5, top + 8);
    x.lineTo(-half + 9, top);
    x.lineTo(-4, top + 9);
    x.lineTo(5, top - 2);
    x.lineTo(14, top + 9);
    x.lineTo(half - 6, top + 2);
    x.lineTo(half, top + 12);
    x.lineTo(half, -3);
    x.closePath();
  };
  if (!stun) {
    const fx = w ? [-13, 8] : [-9, 12];
    cutGroup(c, fx.map((px, i) => ({ p: (x) => ellipse(x, px, -3 - (i ^ w ? 3 : 0), 7, 3.8), fill: COBALT_D })), { b: 2.2, blur: 2, sy: 2.5 });
  }
  cutGroup(c, [{ p: body, fill: stun ? '#7f9bd6' : COBALT, line: INK, lw: 2.2 }], { b: 3, blur: 3 });
  c.save();
  c.beginPath();
  body(c);
  c.clip();
  c.fillStyle = lin(c, 0, top, 0, -2, [[0, 'rgba(255,255,255,0.35)'], [1, 'rgba(10,20,80,0.35)']]);
  c.fillRect(-40, top - 4, 80, 60);
  // croûte de givre blanche sur le dessus (pointes : forme de danger)
  c.fillStyle = FROST;
  c.beginPath();
  c.moveTo(-half, top + 3);
  c.lineTo(half, top + 3);
  c.lineTo(half, top + 12);
  for (let x = half; x >= -half; x -= 9) c.lineTo(x - 4.5, top + 12 + (x % 18 ? 8 : 3));
  c.closePath();
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 1.4;
  c.stroke();
  // étiquette d'alarme orange collée de travers
  c.save();
  c.translate(-18, top + 28);
  c.rotate(-0.2);
  c.fillStyle = ALARM;
  c.fillRect(-7, -5, 14, 10);
  c.fillStyle = DARK;
  c.fillRect(-4, -2, 8, 2);
  c.restore();
  c.restore();
  if (stun) {
    xEyes(c, 0, top + 22, 9);
    dizzy(c, 0, top - 4);
    return;
  }
  angryEyes(c, 0, top + 24, 9, 5.2, 1.5);
  c.strokeStyle = '#fff';
  c.lineWidth = 2.4;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-9, top + 38); c.lineTo(-4.5, top + 34); c.lineTo(0, top + 38); c.lineTo(4.5, top + 34); c.lineTo(9, top + 38);
  c.stroke();
}

// ---------------- Flocon (64x64, origine 0.5,0.5) : flocon à pointes, visage fâché ----------------
function floconFrame(c, name) {
  c.translate(32, 32);
  if (name === 'pop') {
    c.fillStyle = rad(c, 0, 0, 2, 30, [[0, 'rgba(255,255,255,0.95)'], [0.5, 'rgba(120,180,255,0.45)'], [1, 'rgba(120,180,255,0)']]);
    c.fillRect(-32, -32, 64, 64);
    c.fillStyle = FROST;
    c.strokeStyle = COBALT_D;
    c.lineWidth = 1.6;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + 0.2, r0 = 8, r1 = i % 2 ? 22 : 28;
      c.beginPath();
      poly(c, [[Math.cos(a - 0.18) * r0, Math.sin(a - 0.18) * r0], [Math.cos(a) * r1, Math.sin(a) * r1], [Math.cos(a + 0.18) * r0, Math.sin(a + 0.18) * r0]]);
      c.fill();
      c.stroke();
    }
    return;
  }
  const f1 = name === 'float-1';
  const rot = f1 ? Math.PI / 12 : 0;
  c.fillStyle = rad(c, 0, 0, 4, 32, [[0, 'rgba(190,225,255,0.55)'], [1, 'rgba(190,225,255,0)']]);
  c.fillRect(-32, -32, 64, 64);
  cutGroup(c, [
    { p: (x) => star(x, 0, 0, f1 ? 29 : 27, 9, 6, -Math.PI / 2 + rot), fill: COBALT, line: INK, lw: 1.8 },
    { p: (x) => star(x, 0, 0, 18, 8, 6, -Math.PI / 2 + rot + Math.PI / 6), fill: '#9fcaff', line: INK, lw: 1.2 },
  ], { b: 2.2, blur: 3 });
  // branches secondaires
  c.strokeStyle = '#ffffff';
  c.lineWidth = 2;
  c.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + rot + (i * Math.PI) / 3;
    c.beginPath();
    c.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
    c.lineTo(Math.cos(a) * 24, Math.sin(a) * 24);
    c.stroke();
  }
  c.fillStyle = FROST;
  c.beginPath();
  circle(c, 0, 0, 11);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 1.5;
  c.stroke();
  angryEyes(c, 0, 0.5, 4.4, 2.9, 0.6);
}

// ---------------- Tube orphelin (72x72, origine 0.5,0.5) : bouchon cranté orange, étiquette arrachée ----------------
function tubeFrame(c, name) {
  const stun = name === 'stun';
  c.translate(36, 36);
  const teeth = (x) => {
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      x.moveTo(Math.cos(a - 0.15) * 29, Math.sin(a - 0.15) * 29);
      x.lineTo(Math.cos(a) * 34.5, Math.sin(a) * 34.5);
      x.lineTo(Math.cos(a + 0.15) * 29, Math.sin(a + 0.15) * 29);
      x.closePath();
    }
  };
  const cap = stun ? '#c9b49c' : ALARM;
  cutGroup(c, [
    { p: teeth, fill: stun ? '#8a7b6c' : DARK },
    { p: (x) => circle(x, 0, 0, 30), fill: cap, line: DARK, lw: 2 },
  ], { b: 2.8, blur: 3 });
  // goulot du tube : verre pâle et givre
  c.fillStyle = rad(c, -5, -6, 2, 22, [[0, '#ffffff'], [0.6, '#cfe6f5'], [1, '#8fb8d6']]);
  c.beginPath();
  circle(c, 0, 0, 21);
  c.fill();
  c.strokeStyle = DARK;
  c.lineWidth = 1.8;
  c.stroke();
  c.strokeStyle = 'rgba(70,120,160,0.8)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.arc(0, 0, 14, 0, Math.PI * 2);
  c.stroke();
  // étiquette arrachée : bande blanche déchirée portant un point d'interrogation
  c.save();
  c.rotate(-0.4);
  c.fillStyle = '#fffaf0';
  c.strokeStyle = DARK;
  c.lineWidth = 1.4;
  c.beginPath();
  poly(c, [[-15, -6], [-6, -8], [2, -5], [10, -8], [16, -5], [15, 6], [8, 8], [0, 5], [-8, 8], [-16, 5]]);
  c.fill();
  c.stroke();
  c.fillStyle = DARK;
  c.font = 'bold 13px "Trebuchet MS", Arial, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('?', 0, 0.5);
  c.restore();
  if (stun) dizzy(c, 0, -20);
}

// ---------------- Boss : Congélateur en alarme (320x288, origine 0.5,1) ----------------
function congeloFrame(c, name) {
  const open = name === 'open', charge = name === 'charge', hurt = name === 'hurt', ko = name === 'ko';
  c.translate(160, 282);
  if (ko) {
    c.rotate(-0.1);
    c.scale(1, 0.88);
  }
  if (hurt) {
    c.rotate(0.05);
    c.translate(4, 0);
  }
  if (charge) c.rotate(-0.025);
  const BODY = ko ? '#9db4c4' : '#86aecb';
  // halo selon l'état
  if (charge) {
    c.fillStyle = rad(c, 0, -150, 40, 190, [[0, 'rgba(255,110,40,0.5)'], [1, 'rgba(255,110,40,0)']]);
    c.fillRect(-160, -282, 320, 288);
  }
  // brume d'azote au pied
  c.fillStyle = rad(c, 0, -6, 10, 150, [[0, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]);
  c.fillRect(-160, -60, 320, 66);
  const bodyP = (x) => rrect(x, -112, -236, 224, 208, 16);
  const parts = [
    ...[-88, 88].map((x0) => ({ p: (x) => rrect(x, x0 - 26, -30, 52, 24, 7), fill: '#2f4a63' })),
    // gyrophare
    { p: (x) => rrect(x, -26, -246, 52, 14, 4), fill: '#2f4a63' },
  ];
  if (open) parts.push({ p: (x) => poly(x, [[-104, -234], [104, -234], [88, -274], [-88, -274]]), fill: '#c9dfee', line: INK, lw: 2.4 });
  parts.push({ p: bodyP, fill: BODY, line: INK, lw: 2.5 });
  cutGroup(c, parts, { b: 4.4, blur: 7, sx: 3, sy: 5 });
  // volume : reflets et ombres
  c.save();
  c.beginPath();
  bodyP(c);
  c.clip();
  c.fillStyle = lin(c, -112, -236, 112, -28, [[0, 'rgba(255,255,255,0.4)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(10,40,70,0.25)']]);
  c.fillRect(-112, -236, 224, 208);
  c.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 34; i++) {
    c.beginPath();
    c.arc(-110 + hash2(i, 1, 33) * 220, -234 + hash2(i, 2, 33) * 204, 1 + hash2(i, 3, 33) * 3.4, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
  // gyrophare d'alarme
  const beacon = ko ? '#6f7f8c' : charge ? '#ff5a1c' : open ? '#ffb347' : ALARM;
  c.fillStyle = beacon;
  c.beginPath();
  c.arc(0, -246, 14, Math.PI, 0);
  c.closePath();
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.stroke();
  if (!ko) {
    c.fillStyle = rad(c, 0, -250, 2, charge ? 70 : 38, [[0, charge ? 'rgba(255,170,90,0.85)' : 'rgba(255,170,90,0.5)'], [1, 'rgba(255,170,90,0)']]);
    c.fillRect(-80, -320 + 60, 160, 120);
  }
  // porte du haut
  if (open) {
    // cavité ouverte : rack de boîtes et cœur du compresseur lumineux (zone vulnérable, les 110 px du haut)
    fillPath(c, (x) => rrect(x, -100, -226, 200, 88, 10), '#0b1c2e', '#fff', 3.4);
    c.fillStyle = rad(c, 0, -184, 6, 110, [[0, 'rgba(255,240,170,0.95)'], [0.45, 'rgba(255,170,60,0.55)'], [1, 'rgba(255,140,40,0)']]);
    c.fillRect(-110, -236, 220, 100);
    for (const [bx, col] of [[-72, '#5aa7e6'], [-44, '#ffffff'], [44, '#ffffff'], [72, '#5aa7e6']]) {
      fillPath(c, (x) => rrect(x, bx - 11, -176, 22, 30, 3), col, INK, 1.6);
    }
    c.fillStyle = '#fff6c8';
    c.beginPath();
    circle(c, 0, -184, 26);
    c.fill();
    c.strokeStyle = ALARM;
    c.lineWidth = 5;
    c.stroke();
    c.fillStyle = '#ff7a1c';
    c.beginPath();
    circle(c, 0, -184, 13);
    c.fill();
    c.strokeStyle = '#fff';
    c.lineWidth = 2;
    c.stroke();
    // marque « frappe ici » : étincelles dorées
    c.fillStyle = '#ffd23a';
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + 0.4;
      c.beginPath();
      star(c, Math.cos(a) * 44, -184 + Math.sin(a) * 38, 5, 2, 4);
      c.fill();
    }
  } else {
    fillPath(c, (x) => rrect(x, -100, -226, 200, 88, 10), '#1d3f66', '#fff', 3);
    // bande d'alarme orange à hachures et libellé
    c.save();
    c.beginPath();
    rrect(c, -98, -224, 196, 84, 9);
    c.clip();
    c.fillStyle = ALARM;
    c.fillRect(-100, -224, 200, 16);
    c.fillStyle = DARK;
    for (let x = -100; x < 100; x += 22) {
      c.beginPath();
      poly(c, [[x, -208], [x + 11, -208], [x + 22, -224], [x + 11, -224]]);
      c.fill();
    }
    c.restore();
    c.fillStyle = '#fff';
    c.font = 'bold 38px "Trebuchet MS", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('−80 °C', 0, -170);
  }
  // porte du bas : visage
  fillPath(c, (x) => rrect(x, -100, -132, 200, 98, 12), '#5d86a8', '#fff', 3);
  fillPath(c, (x) => rrect(x, -74, -122, 148, 46, 8), '#0c1e32', '#9fc3dc', 2);
  const eye = ko || hurt ? '#8fd6ff' : charge ? '#ff5a2a' : ALARM;
  c.save();
  c.shadowColor = eye;
  c.shadowBlur = 8;
  for (const s of [-1, 1]) {
    if (ko || hurt) {
      c.strokeStyle = eye;
      c.lineWidth = 5;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(s * 32 - 10, -108); c.lineTo(s * 32 + 10, -90);
      c.moveTo(s * 32 + 10, -108); c.lineTo(s * 32 - 10, -90);
      c.stroke();
    } else {
      c.fillStyle = eye;
      c.beginPath();
      circle(c, s * 32, -99, charge ? 14 : 12);
      c.fill();
      c.shadowBlur = 0;
      c.fillStyle = '#fff';
      c.beginPath();
      circle(c, s * 32 - s * 2, -98, charge ? 6 : 5);
      c.fill();
      c.shadowBlur = 8;
    }
  }
  c.restore();
  if (!ko && !hurt) {
    c.strokeStyle = '#fff';
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.beginPath();
    const k = charge ? 18 : 10;
    c.moveTo(-58, -122 - 4); c.lineTo(-14, -116 + k * 0.3);
    c.moveTo(58, -122 - 4); c.lineTo(14, -116 + k * 0.3);
    c.stroke();
  }
  // bouche : grille de dents de glace
  fillPath(c, (x) => rrect(x, -78, -68, 156, charge ? 30 : 22, 6), '#0c1e32', '#fff', 2.4);
  c.fillStyle = FROST;
  const mh = charge ? 30 : 22;
  for (let i = 0; i < 8; i++) {
    const x0 = -74 + i * 19;
    c.beginPath();
    poly(c, [[x0, -66], [x0 + 17, -66], [x0 + 8.5, -66 + mh * 0.6]]);
    c.fill();
    if (charge) {
      c.beginPath();
      poly(c, [[x0, -40 + 2], [x0 + 17, -40 + 2], [x0 + 8.5, -40 - 12]]);
      c.fill();
    }
  }
  // poignée
  fillPath(c, (x) => rrect(x, 80, -126, 10, 60, 4), '#e8f3fa', INK, 1.8);
  if (ko) {
    c.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      circle(c, -60 + i * 40, -250 - (i % 2) * 6, 11 + (i % 2) * 4);
      c.fill();
    }
  }
}

// ---------------- Glaçon lancé (48x48, centre) ----------------
function projDraw(c) {
  cutGroup(c, [
    { p: (x) => poly(x, [[24, 2], [36, 17], [31, 45], [17, 45], [12, 17]]), fill: '#e6f6ff', line: INK, lw: 2 },
  ], { b: 2.2, blur: 3 });
  c.fillStyle = COBALT;
  c.beginPath();
  poly(c, [[24, 2], [36, 17], [31, 45], [24, 45]]);
  c.fill();
  c.fillStyle = lin(c, 0, 0, 0, 48, [[0, 'rgba(255,255,255,0.8)'], [1, 'rgba(120,190,255,0.1)']]);
  c.beginPath();
  poly(c, [[24, 2], [14, 17], [19, 40], [24, 40]]);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  c.beginPath();
  poly(c, [[24, 2], [36, 17], [31, 45], [17, 45], [12, 17]]);
  c.stroke();
  c.beginPath();
  c.moveTo(24, 2); c.lineTo(24, 45);
  c.moveTo(12, 17); c.lineTo(36, 17);
  c.stroke();
}

// ---------------- Vague de givre (96x64, origine 0.5,1) : rangée de pointes qui jaillit du sol ----------------
function waveDraw(c) {
  const hs = [24, 42, 58, 44, 26];
  const spike = (i) => (x) => {
    const cx = 12 + i * 18;
    x.moveTo(cx - 12, 62);
    x.lineTo(cx - 2, 62 - hs[i] * 0.8);
    x.lineTo(cx + 1, 62 - hs[i]);
    x.lineTo(cx + 12, 62);
    x.closePath();
  };
  cutGroup(c, hs.map((h, i) => ({ p: spike(i), fill: i % 2 ? '#e6f6ff' : '#bfe0fa', line: INK, lw: 2 })), { b: 2, blur: 2, sx: 1, sy: 2 });
  hs.forEach((h, i) => {
    const cx = 12 + i * 18;
    c.fillStyle = COBALT;
    c.beginPath();
    poly(c, [[cx + 1, 62 - h], [cx + 12, 62], [cx + 2, 62]]);
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 1.6;
    c.beginPath();
    spike(i)(c);
    c.stroke();
  });
  c.fillStyle = FROST;
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  c.beginPath();
  rrect(c, 0, 56, 96, 8, 4);
  c.fill();
  c.stroke();
}

export function makeSprites(scene) {
  atlas(scene, 'givron', 72, 56, ['walk-0', 'walk-1', 'stun'], givronFrame, 0.4);
  atlas(scene, 'flocon', 64, 64, ['float-0', 'float-1', 'pop'], floconFrame, 0.2);
  atlas(scene, 'tube-orphelin', 72, 72, ['roll', 'stun'], tubeFrame, 0.35);
  atlas(scene, 'congelo', 320, 288, ['idle', 'charge', 'open', 'hurt', 'ko'], congeloFrame, 0.35);
  single(scene, 'congelo-proj', 48, 48, projDraw, 0.2);
  single(scene, 'congelo-wave', 96, 64, waveDraw, 0.25);
}
