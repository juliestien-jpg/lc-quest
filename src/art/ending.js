// Fin du jeu (D12) : planche `story-end` (960x440, frames 1 2 3) et Lumi doré `lumi-gold` (mêmes frames que `lumi`).
// Aucune logique de jeu : seulement du dessin. Les icônes d'add-ons et le logo doré viennent des textures SVG déjà chargées
// par la scène Boot (`addon-*`, `logo-gold`) ; sans elles, la planche se dessine quand même (disques et texte de repli).
import {
  INK, PAPER, G1, GOLD, mulberry32, makeCanvas, cutGroup, rrect, circle, poly, lin, rad, star, atlas,
} from './util.js';
import { drawLumi, LUMI_FRAMES, makeLumi } from './lumi.js';
import { drawDesordreFrame } from './w567-desordre.js';

const ADDON_COL = { eln: '#6fb7e6', photobank: '#f28fad', logger: '#7cc7c0', lsm: '#f2b632', scheduler: '#b48ae0', plants: '#8CC63F' };
const IDS = ['eln', 'photobank', 'logger', 'lsm', 'scheduler', 'plants'];
const FOLDER = ['#e5483b', '#f29a3a', '#ffd23a', '#8CC63F', '#2fb5b0', '#6fa8d8', '#b48ae0', '#f28fad'];

function texImage(scene, key) {
  try {
    return scene.textures.exists(key) ? scene.textures.get(key).getSourceImage() : null;
  } catch (e) {
    return null;
  }
}

function addonDisc(c, scene, id, x, y, r) {
  cutGroup(c, [{ p: (k) => circle(k, x, y, r), fill: ADDON_COL[id] }], { b: 4, blur: 5 });
  c.fillStyle = PAPER;
  c.beginPath(); c.arc(x, y, r * 0.8, 0, Math.PI * 2); c.fill();
  const img = texImage(scene, 'addon-' + id);
  if (img) c.drawImage(img, x - r * 0.58, y - r * 0.58, r * 1.16, r * 1.16);
}

function sparkle(c, x, y, r, col = '#fff3a8') {
  c.beginPath(); star(c, x, y, r, r * 0.38, 4); c.fillStyle = col; c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 1.4; c.stroke();
}

// Dossiers alignés dans un rayonnage, dans l'ordre des couleurs
function folderRow(c, x, y, n, w, h, off = 0) {
  for (let i = 0; i < n; i++) {
    cutGroup(c, [{ p: (k) => rrect(k, x + i * (w + 3), y - h, w, h, 3), fill: FOLDER[(i + off) % 8], line: 'rgba(30,52,64,0.5)', lw: 1.2 }], { b: 2.2, blur: 2, sx: 1, sy: 1.5 });
    c.fillStyle = '#fffdf4';
    c.fillRect(x + i * (w + 3) + 3, y - h + 8, w - 6, 8);
  }
}

function squareStack(c, x, y, w, n, col = '#fffdf4') {
  for (let i = 0; i < n; i++) {
    cutGroup(c, [{ p: (k) => rrect(k, x, y - (i + 1) * 5, w, 6, 1.5), fill: i % 3 === 2 ? '#fff2c4' : col, line: 'rgba(30,52,64,0.4)', lw: 1 }], { b: 1.8, blur: 2, sx: 1, sy: 1.5 });
  }
  cutGroup(c, [{ p: (k) => rrect(k, x + w * 0.42, y - n * 5 - 7, 12, 14, 2), fill: '#3a4650' }], { b: 1.6, blur: 1 });
}

// ---------- Planche 1 : le Grand Désordre vaincu, ses papiers bien classés ----------
function frame1(c, scene) {
  c.fillStyle = lin(c, 0, 0, 0, 440, [[0, '#fff7e0'], [1, '#d8ecf2']]);
  c.fillRect(0, 0, 960, 440);
  // fenêtre
  cutGroup(c, [{ p: (k) => rrect(k, 60, 36, 190, 150, 8), fill: '#bfe6f6' }], { b: 6, blur: 8 });
  c.strokeStyle = '#fff'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(155, 36); c.lineTo(155, 186); c.moveTo(60, 111); c.lineTo(250, 111); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(205, 72, 20, 0, Math.PI * 2); c.fill();
  // tableau de post-it parfaitement alignés
  cutGroup(c, [{ p: (k) => rrect(k, 290, 40, 190, 140, 8), fill: '#d9b98a' }], { b: 5, blur: 7 });
  const pcols = ['#ffe66d', '#f28fad', '#b8f08a', '#9fd8f2'];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
    cutGroup(c, [{ p: (k) => rrect(k, 304 + i * 44, 54 + j * 42, 36, 34, 2), fill: pcols[(i + j) % 4] }], { b: 2.2, blur: 2, sx: 1, sy: 1.5 });
    c.strokeStyle = 'rgba(30,52,64,0.45)'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(310 + i * 44, 68 + j * 42); c.lineTo(334 + i * 44, 68 + j * 42); c.moveTo(310 + i * 44, 75 + j * 42); c.lineTo(327 + i * 44, 75 + j * 42); c.stroke();
  }
  // rayonnage bien rangé
  cutGroup(c, [{ p: (k) => rrect(k, 540, 34, 370, 330, 6), fill: '#e6d3a8' }], { b: 5, blur: 8 });
  for (let r = 0; r < 3; r++) {
    const y = 130 + r * 110;
    c.fillStyle = '#c9a26a'; c.fillRect(548, y, 354, 8);
    folderRow(c, 560, y, 8, 18, 70 - (r % 2) * 10, r * 2);
    squareStack(c, 722, y, 46, 7 + r);
    cutGroup(c, [{ p: (k) => rrect(k, 788, y - 58, 52, 58, 4), fill: FOLDER[(r * 3 + 1) % 8] }], { b: 2.6, blur: 3 });
    c.fillStyle = '#fffdf4'; c.fillRect(798, y - 36, 32, 14);
    c.fillStyle = FOLDER[(r * 3 + 4) % 8]; c.beginPath(); c.arc(814, y - 29, 4, 0, Math.PI * 2); c.fill();
  }
  // sol
  cutGroup(c, [{ p: (k) => rrect(k, -20, 350, 1000, 120, 6), fill: '#efe2c0' }], { b: 5, blur: 8, sx: 0, sy: -3 });
  c.fillStyle = '#d8c79a';
  for (let x = 0; x < 960; x += 80) c.fillRect(x, 392, 2, 50);
  // le Grand Désordre, vaincu et penaud, à côté d'une pile bien carrée
  c.save();
  c.translate(8, 168);
  c.scale(0.82, 0.82);
  drawDesordreFrame(c, 'ko');
  c.restore();
  sparkle(c, 70, 190, 8, '#ffd23a');
  sparkle(c, 220, 170, 6, '#ffd23a');
  sparkle(c, 150, 160, 7, '#f28fad');
  squareStack(c, 300, 394, 70, 9);
  squareStack(c, 384, 394, 70, 6, '#fff2c4');
  // Lumi, content du résultat
  drawLumi(c, 480, 392, 1.6, { eyes: { dx: 2.4, mouth: 'big' }, tilt: 3 });
  const r = mulberry32(5);
  for (let i = 0; i < 10; i++) sparkle(c, 560 + r() * 330, 14 + r() * 18, 3 + r() * 3, ['#ffd23a', '#f28fad', '#8CC63F'][i % 3]);
}

// ---------- Planche 2 : Lumi brandit le logo LabCollector doré ----------
function frame2(c, scene) {
  c.fillStyle = lin(c, 0, 0, 0, 440, [[0, '#ffe08a'], [0.55, '#ffeab8'], [1, '#f6c860']]);
  c.fillRect(0, 0, 960, 440);
  // rayons de lumière (statiques, sans scintillement)
  c.save();
  c.translate(480, 130);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    c.fillStyle = i % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.07)';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 900, Math.sin(a) * 900); c.lineTo(Math.cos(a + 0.17) * 900, Math.sin(a + 0.17) * 900); c.closePath(); c.fill();
  }
  c.restore();
  c.fillStyle = rad(c, 480, 110, 20, 300, [[0, 'rgba(255,255,255,0.9)'], [0.5, 'rgba(255,245,190,0.45)'], [1, 'rgba(255,245,190,0)']]);
  c.fillRect(0, 0, 960, 440);
  // collines dorées
  const hill = (col, y, amp, ph) => cutGroup(c, [{ p: (k) => { k.moveTo(-20, 460); for (let i = 0; i <= 25; i++) k.lineTo(-20 + i * 40, y + Math.sin(i * 0.4 + ph) * amp); k.lineTo(980, 460); k.closePath(); }, fill: col }], { b: 4, blur: 6, sx: 0, sy: -3 });
  hill('#f2d27a', 350, 14, 0);
  hill('#e8b94a', 390, 12, 2);
  // confettis de papier (toutes les couleurs des mondes)
  const r = mulberry32(9);
  const cols = ['#e5483b', '#f29a3a', '#ffffff', '#8CC63F', '#2fb5b0', '#6fa8d8', '#b48ae0', '#f28fad'];
  for (let i = 0; i < 46; i++) {
    const x = r() * 960, y = r() * 380;
    if (Math.abs(x - 480) < 190 && y > 40 && y < 150) continue;
    c.save(); c.translate(x, y); c.rotate(r() * 6.28);
    cutGroup(c, [{ p: (k) => rrect(k, -7, -4, 14, 8, 1.5), fill: cols[i % 8] }], { b: 2, blur: 2, sx: 1, sy: 1.5 });
    c.restore();
  }
  // plaque et logo doré, tenus à bout de bras
  const px = 480, py = 108;
  cutGroup(c, [
    { p: (k) => rrect(k, px - 190, py - 52, 380, 104, 22), fill: INK },
  ], { b: 5, blur: 8, sx: 3, sy: 5 });
  c.strokeStyle = GOLD; c.lineWidth = 3;
  c.beginPath(); rrect(c, px - 182, py - 44, 364, 88, 16); c.stroke();
  const logo = texImage(scene, 'logo-gold');
  if (logo) c.drawImage(logo, px - 160, py - 36, 320, 75);
  else {
    c.fillStyle = GOLD; c.font = 'bold 46px "Trebuchet MS", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('LabCollector', px, py);
  }
  for (const [x, y, s] of [[px - 196, py - 52, 13], [px + 196, py - 58, 11], [px + 214, py + 20, 8], [px - 218, py + 24, 8]]) sparkle(c, x, y, s);
  // bras en bandes de papier et petites mains, qui tiennent la plaque
  for (const s of [-1, 1]) {
    cutGroup(c, [
      { p: (k) => { k.moveTo(480 + s * 72, 318); k.quadraticCurveTo(480 + s * 168, 290, 480 + s * 128, py + 56); }, fill: '#fff', stroke: 10 },
      { p: (k) => circle(k, 480 + s * 128, py + 60, 11), fill: '#ffe66d' },
    ], { b: 3.4, blur: 4 });
  }
  // Lumi qui saute de joie
  drawLumi(c, 480, 400, 1.72, { sx: 0.96, sy: 1.06, dy: -3, feet: 'tuck', tilt: -14, eyes: { mood: 'joy', mouth: 'big' } });
  sparkle(c, 380, 260, 10, '#ffffff');
  sparkle(c, 590, 250, 9, '#f28fad');
  sparkle(c, 330, 330, 7);
  sparkle(c, 640, 320, 8);
}

// ---------- Planche 3 : l'institut en ordre, chaque add-on à sa place ----------
function frame3(c, scene) {
  c.fillStyle = lin(c, 0, 0, 0, 440, [[0, '#ffd58a'], [0.55, '#ffe9b8'], [1, '#bfe3a0']]);
  c.fillRect(0, 0, 960, 440);
  c.fillStyle = 'rgba(255,255,255,0.7)';
  c.beginPath(); c.arc(860, 80, 44, 0, Math.PI * 2); c.fill();
  const hill = (col, y, amp, ph) => cutGroup(c, [{ p: (k) => { k.moveTo(-20, 460); for (let i = 0; i <= 25; i++) k.lineTo(-20 + i * 40, y + Math.sin(i * 0.4 + ph) * amp); k.lineTo(980, 460); k.closePath(); }, fill: col }], { b: 4, blur: 6, sx: 0, sy: -3 });
  hill('#a9d38a', 330, 20, 0);
  // l'institut : 6 salles en coupe (3 x 2), une par add-on
  const X0 = 150, Y0 = 62, RW = 220, RH = 130;
  cutGroup(c, [
    { p: (k) => poly(k, [[X0 - 20, Y0 + 2], [X0 + RW * 1.5, Y0 - 44], [X0 + RW * 3 + 20, Y0 + 2]]), fill: '#d6483a' },
    { p: (k) => rrect(k, X0 - 10, Y0, RW * 3 + 20, RH * 2 + 14, 8), fill: '#fffaf0' },
  ], { b: 5, blur: 9, sx: 3, sy: 5 });
  IDS.forEach((id, i) => {
    const cx = X0 + (i % 3) * RW, cy = Y0 + 8 + Math.floor(i / 3) * (RH + 2);
    c.save();
    c.beginPath(); rrect(c, cx, cy, RW - 4, RH - 6, 6); c.clip();
    c.fillStyle = lin(c, 0, cy, 0, cy + RH, [[0, ADDON_COL[id]], [1, '#fffaf0']]);
    c.globalAlpha = 0.45;
    c.fillRect(cx, cy, RW, RH);
    c.globalAlpha = 1;
    c.fillStyle = '#cfa56a';
    c.fillRect(cx, cy + RH - 26, RW, 6);
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.fillRect(cx, cy + RH - 20, RW, 14);
    c.restore();
    c.strokeStyle = '#fff'; c.lineWidth = 3;
    c.beginPath(); rrect(c, cx, cy, RW - 4, RH - 6, 6); c.stroke();
    // petites choses bien rangées dans la salle
    folderRow(c, cx + 12, cy + RH - 26, 4, 10, 34, i);
    squareStack(c, cx + RW - 62, cy + RH - 26, 40, 4);
    addonDisc(c, scene, id, cx + (RW - 4) / 2, cy + 52, 33);
  });
  // drapeau doré sur le toit
  c.strokeStyle = '#7a5a2a'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(X0 + RW * 1.5, Y0 - 44); c.lineTo(X0 + RW * 1.5, Y0 - 90); c.stroke();
  cutGroup(c, [{ p: (k) => poly(k, [[X0 + RW * 1.5, Y0 - 90], [X0 + RW * 1.5 + 52, Y0 - 78], [X0 + RW * 1.5, Y0 - 64]]), fill: GOLD }], { b: 3, blur: 4 });
  // porte, chemin et arbres
  cutGroup(c, [{ p: (k) => rrect(k, 450, 330, 60, 70, 8), fill: '#1e5f74' }], { b: 4, blur: 6 });
  cutGroup(c, [{ p: (k) => { k.moveTo(420, 460); k.lineTo(540, 460); k.lineTo(512, 398); k.lineTo(448, 398); k.closePath(); }, fill: '#f3e4bd' }], { b: 4, blur: 5 });
  for (const [x, s] of [[70, 1], [880, 0.9], [790, 0.7]]) {
    cutGroup(c, [{ p: (k) => rrect(k, x - 7 * s, 340, 14 * s, 70 * s, 3), fill: '#8a5a30' }, { p: (k) => circle(k, x, 320, 44 * s), fill: '#6fb85a' }, { p: (k) => circle(k, x - 20 * s, 340, 28 * s), fill: '#8CC63F' }], { b: 3.4, blur: 5 });
  }
  hill('#8CC63F', 400, 16, 2);
  // Lumi salue devant la porte
  drawLumi(c, 600, 420, 1.0, { rot: -3, tilt: -8, eyes: { mood: 'joy', mouth: 'big' } });
  const r = mulberry32(7);
  for (let i = 0; i < 12; i++) sparkle(c, 30 + r() * 900, 20 + r() * 40, 3 + r() * 4, ['#fff3a8', '#f28fad', '#ffffff'][i % 3]);
}

export function makeEnding(scene) {
  atlas(scene, 'story-end', 960, 440, ['1', '2', '3'], (c, name) => {
    if (name === '1') frame1(c, scene);
    else if (name === '2') frame2(c, scene);
    else frame3(c, scene);
  }, 0.4);
}

// Lumi doré : on reprend les frames de `lumi` (même dessin, mêmes tailles, même origine 0.5,1) et on les passe à l'or
// avec le mode de fusion « color » (teinte et saturation de l'or, luminosité du vert d'origine : ombres et reflets conservés),
// puis on rend le tout métallique. Pas de getImageData : tout reste en dessin de canvas, compatible HD.
export function makeLumiGold(scene) {
  if (!scene.textures.exists('lumi')) makeLumi(scene);
  const src = scene.textures.get('lumi').getSourceImage();
  const cols = Math.max(1, Math.min(LUMI_FRAMES.length, Math.floor(2048 / 128)));
  atlas(scene, 'lumi-gold', 128, 128, LUMI_FRAMES, (ctx, name, i) => {
    const sx = (i % cols) * 128, sy = Math.floor(i / cols) * 128;
    const t = makeCanvas(128, 128);
    const tc = t.getContext('2d');
    tc.drawImage(src, sx, sy, 128, 128, 0, 0, 128, 128);
    tc.globalCompositeOperation = 'color';
    tc.fillStyle = lin(tc, 0, 0, 0, 128, [[0, '#ffd34a'], [1, '#d9951a']]);
    tc.fillRect(0, 0, 128, 128);
    tc.globalCompositeOperation = 'destination-in';
    tc.drawImage(src, sx, sy, 128, 128, 0, 0, 128, 128);
    tc.globalCompositeOperation = 'source-atop';
    tc.fillStyle = lin(tc, 10, 10, 110, 120, [[0, 'rgba(255,255,255,0.40)'], [0.35, 'rgba(255,255,255,0)'], [0.65, 'rgba(255,255,255,0.18)'], [1, 'rgba(120,60,0,0.18)']]);
    tc.fillRect(0, 0, 128, 128);
    tc.globalCompositeOperation = 'source-over';
    ctx.drawImage(t, 0, 0);
    // petite étincelle sur les poses calmes
    if (name === 'idle-0' || name === 'win') sparkle(ctx, 104, 30, 6);
  }, 0);
}
