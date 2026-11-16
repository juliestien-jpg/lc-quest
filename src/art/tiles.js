// Tuiles spéciales communes (D12), créées au démarrage dans un style « papier » neutre qui va avec tous les thèmes :
// vent, conveyor, rotor, door, reader, agenda, water, tramp, crumble ; plus le rayon `beam` (commun depuis D12).
// Chaque élément a sa forme ET sa couleur propres (jamais la couleur seule). Aucune logique de jeu ici.
import { INK, G1, GOLD, hash2, cutGroup, rrect, circle, poly, lin, rad, mix, alpha, atlas, single } from './util.js';

const STEEL = '#8d9fae';
const BLUE = '#2f7fd1';     // créneau A
const ORANGE = '#f08a24';   // créneau B
const TEAL = '#1fa593';

// Bloc plein de 64×64 (bordure blanche comprise dans la case : les blocs voisins se touchent sans trou)
function block(c, fill, line = INK) {
  cutGroup(c, [{ p: (x) => rrect(x, 2, 2, 60, 60, 9), fill, line, lw: 2 }], { b: 2, blur: 2.5, sx: 1, sy: 1.5 });
}

function clipBlock(c) {
  c.beginPath();
  rrect(c, 2, 2, 60, 60, 9);
  c.clip();
}

// ---------------- Évent d'azote (vent-0, vent-1) ----------------
// Boîtier à lamelles posé au sol + colonnes de rubans d'air qui montent (chevrons blancs).
function ventFrame(c, name) {
  const ph = name === 'vent-1' ? 1 : 0;
  for (let i = 0; i < 3; i++) {
    const x = 14 + i * 18;
    c.fillStyle = lin(c, 0, 44, 0, 0, [[0, 'rgba(170,230,255,0.55)'], [1, 'rgba(170,230,255,0)']]);
    c.fillRect(x - 5, 0, 10, 46);
  }
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (let i = 0; i < 3; i++) {
    const x = 14 + i * 18;
    for (let k = 0; k < 2; k++) {
      const yy = 44 - (((k * 22 + ph * 11 + i * 7) % 44) + 0);
      const a = Math.min(1, yy / 14) * 0.95;
      c.strokeStyle = `rgba(255,255,255,${a})`;
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(x - 6, yy + 5);
      c.lineTo(x, yy - 2);
      c.lineTo(x + 6, yy + 5);
      c.stroke();
      c.strokeStyle = `rgba(47,127,209,${a * 0.8})`;
      c.lineWidth = 1.2;
      c.stroke();
    }
  }
  c.restore();
  cutGroup(c, [{ p: (x) => rrect(x, 4, 46, 56, 16, 5), fill: STEEL, line: INK, lw: 2 }], { b: 2, blur: 2, sx: 1, sy: 1.5 });
  c.fillStyle = '#1b2a33';
  for (let i = 0; i < 5; i++) {
    c.beginPath();
    rrect(c, 11 + i * 9.5, 50, 6, 8, 2);
    c.fill();
  }
  c.fillStyle = 'rgba(255,255,255,0.55)';
  c.fillRect(8, 48, 48, 1.8);
}

// ---------------- Tapis convoyeur (run-0..2) : bloc plein, flèche vers la droite ----------------
function conveyorFrame(c, name) {
  const k = +name.slice(-1);
  const shift = (k * 32) / 3;
  block(c, '#3b4a55');
  c.save();
  clipBlock(c);
  c.fillStyle = '#26323b';
  c.fillRect(2, 14, 60, 36);
  // chevrons jaunes vers la droite (période 32 : la boucle des 3 frames est sans couture)
  for (let x = -32 + shift; x < 70; x += 32) {
    c.beginPath();
    poly(c, [[x, 20], [x + 14, 20], [x + 26, 32], [x + 14, 44], [x, 44], [x + 12, 32]]);
    c.fillStyle = GOLD;
    c.fill();
    c.strokeStyle = '#7a5300';
    c.lineWidth = 1.4;
    c.stroke();
  }
  c.fillStyle = '#5d717e';
  c.fillRect(2, 8, 60, 6);
  c.fillRect(2, 50, 60, 6);
  c.fillStyle = 'rgba(255,255,255,0.4)';
  c.fillRect(2, 9, 60, 1.8);
  c.restore();
  for (const x of [11, 53]) {
    c.beginPath();
    circle(c, x, 32, 5.5);
    c.fillStyle = STEEL;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 1.6;
    c.stroke();
    c.fillStyle = INK;
    c.beginPath();
    circle(c, x, 32, 1.6);
    c.fill();
  }
}

// ---------------- Centrifugeuse : plateau tournant (128×32) ----------------
function rotorDraw(c) {
  cutGroup(c, [{ p: (x) => rrect(x, 4, 7, 120, 18, 8), fill: TEAL, line: INK, lw: 2 }], { b: 3, blur: 3, sx: 1.5, sy: 2 });
  c.save();
  c.beginPath();
  rrect(c, 4, 7, 120, 18, 8);
  c.clip();
  c.fillStyle = '#ffffff';
  c.fillRect(4, 8, 120, 3);
  c.fillStyle = '#e9fff9';
  for (const x0 of [8, 98]) {
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      poly(c, [[x0 + i * 7, 25], [x0 + i * 7 + 5, 25], [x0 + i * 7 + 11, 7], [x0 + i * 7 + 6, 7]]);
      c.fill();
    }
  }
  c.restore();
  cutGroup(c, [{ p: (x) => circle(x, 64, 16, 11), fill: STEEL, line: INK, lw: 2 }], { b: 2, blur: 2, sx: 1, sy: 1.5 });
  c.fillStyle = INK;
  c.beginPath();
  circle(c, 64, 16, 3.4);
  c.fill();
  c.fillStyle = '#fff';
  c.beginPath();
  circle(c, 62.6, 14.6, 1.1);
  c.fill();
}

// ---------------- Porte (closed / open) ----------------
function doorFrame(c, name) {
  if (name === 'open') {
    // la porte s'efface : fantôme pointillé + voyant vert, le passage reste lisible
    c.save();
    c.setLineDash([6, 5]);
    c.strokeStyle = 'rgba(255,255,255,0.8)';
    c.lineWidth = 2.4;
    c.beginPath();
    rrect(c, 3, 3, 58, 58, 9);
    c.stroke();
    c.setLineDash([]);
    c.restore();
    c.fillStyle = 'rgba(140,198,63,0.22)';
    c.beginPath();
    rrect(c, 3, 3, 58, 58, 9);
    c.fill();
    c.fillStyle = G1;
    c.beginPath();
    circle(c, 32, 32, 7);
    c.fill();
    c.strokeStyle = '#fff';
    c.lineWidth = 2;
    c.stroke();
    return;
  }
  block(c, '#cf5a4c');
  c.save();
  clipBlock(c);
  c.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 4; i++) c.fillRect(10 + i * 15, 4, 5, 56);
  c.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 4; i++) c.fillRect(10 + i * 15, 4, 1.8, 56);
  c.restore();
  cutGroup(c, [{ p: (x) => rrect(x, 17, 22, 30, 28, 6), fill: '#ffd35a', line: INK, lw: 2 }], { b: 2, blur: 2, sx: 1, sy: 1 });
  c.strokeStyle = INK;
  c.lineWidth = 4.5;
  c.beginPath();
  c.arc(32, 22, 8, Math.PI, 0);
  c.stroke();
  c.strokeStyle = '#ffd35a';
  c.lineWidth = 2;
  c.stroke();
  c.fillStyle = INK;
  c.beginPath();
  circle(c, 32, 33, 3.4);
  c.fill();
  c.fillRect(30.8, 33, 2.4, 9);
  c.fillStyle = '#ff2f1f';
  c.beginPath();
  circle(c, 52, 12, 3.2);
  c.fill();
  c.strokeStyle = '#fff';
  c.lineWidth = 1.2;
  c.stroke();
}

// ---------------- Lecteur de code-barres (off / on) : cible à toucher ----------------
function readerFrame(c, name) {
  const on = name === 'on';
  cutGroup(c, [{ p: (x) => rrect(x, 8, 6, 48, 52, 8), fill: '#2b3a45', line: INK, lw: 2 }], { b: 2.4, blur: 3, sx: 1.5, sy: 2 });
  c.fillStyle = '#f6f6f2';
  c.beginPath();
  rrect(c, 14, 11, 36, 14, 3);
  c.fill();
  c.fillStyle = INK;
  for (let i = 0; i < 9; i++) c.fillRect(16 + i * 3.8, 13, i % 3 === 0 ? 2.4 : 1.2, 10);
  // cible : anneaux concentriques (reconnaissable de loin)
  const col = on ? '#3fcf5a' : '#ff3b2a';
  const ring = (r, f) => {
    c.beginPath();
    circle(c, 32, 42, r);
    c.fillStyle = f;
    c.fill();
  };
  ring(13, '#fff');
  ring(10, col);
  ring(6, '#fff');
  ring(3.4, col);
  if (on) {
    c.fillStyle = rad(c, 32, 42, 4, 30, [[0, 'rgba(120,255,150,0.5)'], [1, 'rgba(120,255,150,0)']]);
    c.fillRect(2, 12, 60, 52);
    c.strokeStyle = '#fff';
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(26, 42);
    c.lineTo(31, 47);
    c.lineTo(39, 37);
    c.stroke();
    c.strokeStyle = '#1a8a35';
    c.lineWidth = 1.2;
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.6)';
    c.fillRect(14, 17.4, 36, 1.8);
  } else {
    c.strokeStyle = '#ff3b2a';
    c.lineWidth = 2;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(32, 26); c.lineTo(32, 30);
    c.moveTo(32, 54); c.lineTo(32, 56);
    c.moveTo(16, 42); c.lineTo(20, 42);
    c.moveTo(44, 42); c.lineTo(48, 42);
    c.stroke();
  }
}

// ---------------- Blocs d'agenda : slot1 bleu à disque « A », slot2 orange à losange « B » ----------------
function agendaFrame(c, name) {
  const s1 = name === 'slot1';
  const col = s1 ? BLUE : ORANGE;
  block(c, col);
  c.save();
  clipBlock(c);
  c.fillStyle = s1 ? '#1d5ea6' : '#c76a0f';
  c.fillRect(2, 2, 60, 14);
  c.fillStyle = '#fff';
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    rrect(c, 9 + i * 14, 5, 6, 10, 3);
    c.fill();
  }
  c.strokeStyle = 'rgba(255,255,255,0.28)';
  c.lineWidth = 1.5;
  if (s1) {
    for (let y = 24; y < 62; y += 9) { c.beginPath(); c.moveTo(4, y); c.lineTo(60, y); c.stroke(); }
  } else {
    for (let x = -40; x < 70; x += 10) { c.beginPath(); c.moveTo(x, 62); c.lineTo(x + 40, 22); c.stroke(); }
  }
  c.restore();
  c.fillStyle = '#fff';
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.beginPath();
  if (s1) circle(c, 32, 38, 12);
  else poly(c, [[32, 24], [47, 38], [32, 52], [17, 38]]);
  c.fill();
  c.stroke();
  c.fillStyle = s1 ? '#1d5ea6' : '#b25a08';
  c.font = 'bold 15px "Trebuchet MS", Arial, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(s1 ? 'A' : 'B', 32, 39);
}

// ---------------- Eau (surface-0, surface-1, body) : translucide ----------------
function waterFrame(c, name) {
  const WATER = '#3aa6e0';
  if (name === 'body') {
    c.fillStyle = alpha(WATER, 0.34);
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = 'rgba(255,255,255,0.12)';
    for (let i = 0; i < 3; i++) c.fillRect(0, 12 + i * 20, 64, 2);
    for (let i = 0; i < 4; i++) {
      const x = 8 + hash2(i, 1, 90) * 48, y = 8 + hash2(i, 2, 90) * 48, r = 1.6 + hash2(i, 3, 90) * 2.4;
      c.strokeStyle = 'rgba(255,255,255,0.65)';
      c.lineWidth = 1.3;
      c.beginPath();
      circle(c, x, y, r);
      c.stroke();
    }
    return;
  }
  const ph = name === 'surface-1' ? Math.PI : 0;
  const wave = (x) => 14 + Math.sin((x / 64) * Math.PI * 2 + ph) * 2.8;
  c.beginPath();
  c.moveTo(0, wave(0));
  for (let x = 4; x <= 64; x += 4) c.lineTo(x, wave(x));
  c.lineTo(64, 64);
  c.lineTo(0, 64);
  c.closePath();
  c.fillStyle = alpha(WATER, 0.34);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.12)';
  c.fillRect(0, 32, 64, 2);
  c.fillRect(0, 52, 64, 2);
  // ligne de surface claire (période 64 : raccord sans couture entre cases)
  c.lineJoin = 'round';
  for (const [col, lw, dy] of [['rgba(255,255,255,0.95)', 3.2, 0], ['rgba(30,110,170,0.75)', 1.2, 2.2]]) {
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.beginPath();
    for (let x = 0; x <= 64; x += 4) {
      if (x) c.lineTo(x, wave(x) + dy);
      else c.moveTo(x, wave(x) + dy);
    }
    c.stroke();
  }
  c.fillStyle = 'rgba(255,255,255,0.5)';
  c.beginPath();
  c.ellipse(20 + ph * 2, 26, 8, 1.6, 0, 0, Math.PI * 2);
  c.ellipse(46 - ph * 1.5, 38, 5, 1.4, 0, 0, Math.PI * 2);
  c.fill();
}

// ---------------- Plante-tremplin (idle / squash) : bloc plein ----------------
function trampFrame(c, name) {
  const sq = name === 'squash';
  block(c, '#c8693d');
  c.save();
  clipBlock(c);
  c.fillStyle = 'rgba(0,0,0,0.14)';
  c.fillRect(2, 44, 60, 18);
  c.fillStyle = 'rgba(255,255,255,0.3)';
  c.fillRect(2, 30, 60, 3);
  c.restore();
  const top = sq ? 18 : 8, bot = 34;
  const leaf = (x) => {
    x.moveTo(6, bot);
    x.bezierCurveTo(2, top + 4, 20, top - 2, 32, top);
    x.bezierCurveTo(44, top - 2, 62, top + 4, 58, bot);
    x.closePath();
  };
  cutGroup(c, [{ p: leaf, fill: '#4fb84a', line: INK, lw: 2 }], { b: 2.4, blur: 2, sx: 1, sy: 1.5 });
  c.strokeStyle = 'rgba(255,255,255,0.55)';
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(14, bot - 6);
  c.quadraticCurveTo(32, top + 2, 50, bot - 6);
  c.stroke();
  // disque clair à chevron haut : indique le rebond
  const my = (top + bot) / 2 + 3;
  c.fillStyle = '#fff';
  c.beginPath();
  circle(c, 32, my, 7);
  c.fill();
  c.strokeStyle = '#2c8a2a';
  c.lineWidth = 2.6;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(27, my + 2); c.lineTo(32, my - 3.5); c.lineTo(37, my + 2);
  c.stroke();
  if (!sq) {
    c.fillStyle = '#ff6fa0';
    c.beginPath();
    circle(c, 10, 14, 3.2);
    c.fill();
    c.beginPath();
    circle(c, 55, 15, 3);
    c.fill();
  }
}

// ---------------- Pile de dossiers (idle / shake) : bloc plein ----------------
function crumbleFrame(c, name) {
  const sh = name === 'shake';
  const cols = ['#e8c872', '#dcb55a', '#ecd28a', '#d4a94e'];
  block(c, '#b98f3e');
  c.save();
  clipBlock(c);
  for (let i = 0; i < 4; i++) {
    const y = 4 + i * 14;
    const jx = sh ? (hash2(i, 5, 71) - 0.5) * 6 : 0;
    const rot = sh ? (hash2(i, 6, 71) - 0.5) * 0.07 : 0;
    c.save();
    c.translate(32 + jx, y + 7);
    c.rotate(rot);
    c.fillStyle = cols[i];
    c.strokeStyle = '#6e5320';
    c.lineWidth = 1.6;
    c.beginPath();
    rrect(c, -34, -6.5, 68, 13, 2);
    c.fill();
    c.stroke();
    c.fillStyle = mix(cols[i], '#ffffff', 0.25);
    c.beginPath();
    rrect(c, -30 + ((i * 17) % 40), -9.5, 20, 6, 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#fffdf6';
    c.fillRect(-26, 2.5, 52, 2.4);
    c.restore();
  }
  c.restore();
  // fissures : la pile tient mal
  c.strokeStyle = '#5a431a';
  c.lineWidth = 1.8;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(20, 8); c.lineTo(25, 18); c.lineTo(21, 28);
  c.moveTo(46, 36); c.lineTo(41, 46); c.lineTo(45, 56);
  c.stroke();
  if (sh) {
    c.strokeStyle = '#fff';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(0, 20); c.lineTo(-4, 20);
    c.moveTo(64, 36); c.lineTo(68, 36);
    c.stroke();
  }
}

// ---------------- Rayon vertical (beam, 96×720, origine 0.5,0) ----------------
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
  c.fillStyle = lin(c, 16, 0, 80, 0, [[0, '#ff9a2e'], [0.22, '#ffe08a'], [0.5, '#ffffff'], [0.78, '#ffe08a'], [1, '#ff9a2e']]);
  c.fillRect(16, 0, 64, 720);
  c.fillStyle = '#ff7a1c';
  for (const [x0, dir] of [[16, -1], [80, 1]]) {
    for (let y = 8; y < 720; y += 22) {
      c.beginPath();
      poly(c, [[x0, y], [x0 + dir * 9, y + 5], [x0, y + 11]]);
      c.fill();
    }
    c.fillRect(x0 - 1.5, 0, 3, 720);
  }
  c.fillStyle = 'rgba(255,255,255,0.9)';
  c.fillRect(cx - 7, 0, 14, 720);
  c.fillStyle = 'rgba(255,255,255,0.55)';
  for (let y = 20; y < 720; y += 64) c.fillRect(cx - 18, y, 36, 4);
  c.fillStyle = rad(c, cx, 0, 2, 56, [[0, 'rgba(255,255,255,0.95)'], [1, 'rgba(255,255,255,0)']]);
  c.fillRect(0, 0, 96, 60);
}

export function makeTiles(scene) {
  atlas(scene, 'vent', 64, 64, ['vent-0', 'vent-1'], ventFrame, 0.15);
  atlas(scene, 'conveyor', 64, 64, ['run-0', 'run-1', 'run-2'], conveyorFrame, 0.4);
  single(scene, 'rotor', 128, 32, rotorDraw, 0.35);
  atlas(scene, 'door', 64, 64, ['closed', 'open'], doorFrame, 0.35);
  atlas(scene, 'reader', 64, 64, ['off', 'on'], readerFrame, 0.2);
  atlas(scene, 'agenda', 64, 64, ['slot1', 'slot2'], agendaFrame, 0.4);
  atlas(scene, 'water', 64, 64, ['surface-0', 'surface-1', 'body'], waterFrame, 0);
  atlas(scene, 'tramp', 64, 64, ['idle', 'squash'], trampFrame, 0.4);
  atlas(scene, 'crumble', 64, 64, ['idle', 'shake'], crumbleFrame, 0.5);
  atlas(scene, 'beam', 96, 720, ['warn', 'fire'], beamFrame, 0);
}
