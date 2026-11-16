import { ENEMY_KEYS } from '../entities/enemies.js';

// Filet de sécurité graphique : toute texture ou frame du contrat D4 absente est remplacée
// par un rectangle coloré étiqueté, pour que le jeu reste jouable et que l'oubli se voie.
const SPEC = {
  lumi: { w: 128, h: 128, color: '#8CC63F', frames: ['idle-0', 'idle-1', 'run-0', 'run-1', 'run-2', 'run-3', 'jump', 'fall', 'glide-0', 'glide-1', 'glide-2', 'throw', 'hurt', 'zoom', 'win'] },
  coin: { w: 48, h: 48, color: '#f2b632', frames: ['coin-0', 'coin-1', 'coin-2', 'coin-3', 'coin-4', 'coin-5'] },
  sample: { w: 56, h: 72, color: '#5ad1e6', frames: ['sample-0', 'sample-1'] },
  zone: { w: 128, h: 48, color: '#9fe3ff', frames: ['zone-0', 'zone-1'] },
  checkpoint: { w: 64, h: 128, color: '#f28fad', frames: ['off', 'on'] },
  goal: { w: 128, h: 192, color: '#ffffff', frames: null },
  lamelle: { w: 40, h: 16, color: '#dff6ff', frames: null },
  heart: { w: 48, h: 48, color: '#ff6b81', frames: ['full', 'empty'] },
  amorce: { w: 72, h: 56, color: '#e86a5c', frames: ['walk-0', 'walk-1', 'stun'] },
  bacterie: { w: 72, h: 56, color: '#7bbf4a', frames: ['walk-0', 'walk-1', 'stun'] },
  bulle: { w: 64, h: 64, color: '#7fc8ff', frames: ['float-0', 'float-1', 'pop'] },
  virus: { w: 64, h: 64, color: '#c77dff', frames: ['float-0', 'float-1', 'pop'] },
  plasmide: { w: 72, h: 72, color: '#ff9f43', frames: ['roll', 'stun'] },
  poussiere: { w: 72, h: 56, color: '#9a8f86', frames: ['walk-0', 'walk-1', 'stun'] },
  reflet: { w: 64, h: 64, color: '#fff3b0', frames: ['float-0', 'float-1', 'pop'] },
  lentille: { w: 72, h: 72, color: '#9fe3ff', frames: ['roll', 'stun'] },
  objectif: { w: 320, h: 288, color: '#3c4a5c', frames: ['idle', 'charge', 'focus', 'hurt', 'ko'] },
  beam: { w: 96, h: 720, color: '#fff8d0', frames: ['warn', 'fire'] },
  band: { w: 128, h: 32, color: '#f28fad', frames: null },
  hotplate: { w: 64, h: 64, color: '#8a8f98', frames: ['cold', 'warm', 'hot'] },
  fragile: { w: 64, h: 64, color: '#d9a066', frames: null },
  spikes: { w: 64, h: 64, color: '#bfe9ff', frames: null },
  thermo: { w: 320, h: 288, color: '#6c7a89', frames: ['idle', 'heat', 'cold', 'open', 'hurt', 'ko'] },
  'thermo-tube': { w: 40, h: 56, color: '#ffd166', frames: null },
  fx: { w: 24, h: 24, color: '#ffffff', frames: ['confetti-0', 'confetti-1', 'confetti-2', 'confetti-3', 'dust', 'spark', 'steam'] },
  'ui-panel': { w: 96, h: 96, color: '#fffaf0', frames: null },
  'ui-button': { w: 320, h: 88, color: '#fffaf0', frames: ['idle', 'hover', 'down'] },
  'ui-round': { w: 112, h: 112, color: '#fffaf0', frames: ['idle', 'down'] },
  'ui-icon': { w: 64, h: 64, color: '#1e3440', frames: ['left', 'right', 'jump', 'throw', 'zoom', 'pause', 'sound-on', 'sound-off', 'lang', 'back', 'lock', 'check', 'star', 'clock', 'shield', 'book', 'play', 'restart'] },
  'ui-coin': { w: 40, h: 40, color: '#f2b632', frames: null },
  'ui-sample': { w: 40, h: 48, color: '#5ad1e6', frames: ['on', 'off'] },
  'ui-lamelle': { w: 28, h: 14, color: '#dff6ff', frames: ['on', 'off'] },
  'map-bg': { w: 1280, h: 720, color: '#c89f6a', frames: null },
  'map-node': { w: 120, h: 120, color: '#fffaf0', frames: ['locked', 'open', 'done'] },
  'world-icon': { w: 80, h: 80, color: '#1e5f74', frames: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7'] },
  'level-node': { w: 88, h: 88, color: '#fffaf0', frames: ['locked', 'open', 'done', 'boss', 'bonus'] },
  'title-bg': { w: 1280, h: 720, color: '#1e5f74', frames: null },
  story: { w: 960, h: 440, color: '#fffaf0', frames: ['1', '2', '3'] },
  desordre: { w: 256, h: 256, color: '#d8d2c4', frames: null },
  'badge-eln': { w: 160, h: 160, color: '#f39c3d', frames: null },
  'badge-photobank': { w: 160, h: 160, color: '#f39c3d', frames: null },
  'badge-logger': { w: 160, h: 160, color: '#f39c3d', frames: null },
  'badge-lsm': { w: 160, h: 160, color: '#f39c3d', frames: null },
  'badge-scheduler': { w: 160, h: 160, color: '#f39c3d', frames: null },
  'badge-plants': { w: 160, h: 160, color: '#f39c3d', frames: null },
  'badge-unknown': { w: 160, h: 160, color: '#b0b0b0', frames: null },
  grail: { w: 400, h: 240, color: '#f2b632', frames: null },
  'vignette-micro': { w: 1280, h: 720, color: null, frames: null },
  grain: { w: 256, h: 256, color: null, frames: null },
};

// D12 : ennemis de tous les mondes, boss génériques, tuiles spéciales, fin du jeu.
for (const k of ENEMY_KEYS.walker) SPEC[k] = SPEC[k] || { w: 72, h: 56, color: '#c97b63', frames: ['walk-0', 'walk-1', 'stun'] };
for (const k of ENEMY_KEYS.floater) SPEC[k] = SPEC[k] || { w: 64, h: 64, color: '#8ec5ff', frames: ['float-0', 'float-1', 'pop'] };
for (const k of ENEMY_KEYS.roller) SPEC[k] = SPEC[k] || { w: 72, h: 72, color: '#f0a35e', frames: ['roll', 'stun'] };
for (const k of ['congelo', 'automate', 'sequenceur', 'plante', 'desordre']) {
  SPEC[k] = { w: 320, h: 288, color: '#55657a', frames: ['idle', 'charge', 'open', 'hurt', 'ko'] };
  SPEC[`${k}-proj`] = { w: 48, h: 48, color: '#ffd166', frames: null };
  SPEC[`${k}-wave`] = { w: 96, h: 64, color: '#bfe9ff', frames: null };
}
Object.assign(SPEC, {
  vent: { w: 64, h: 64, color: '#cfefff', frames: ['vent-0', 'vent-1'] },
  conveyor: { w: 64, h: 64, color: '#8a8f98', frames: ['run-0', 'run-1', 'run-2'] },
  rotor: { w: 128, h: 32, color: '#b8c4d0', frames: null },
  door: { w: 64, h: 64, color: '#7a8a99', frames: ['closed', 'open'] },
  reader: { w: 64, h: 64, color: '#2f3b45', frames: ['off', 'on'] },
  agenda: { w: 64, h: 64, color: '#ffd166', frames: ['slot1', 'slot2'] },
  water: { w: 64, h: 64, color: '#4fa3d1', frames: ['surface-0', 'surface-1', 'body'] },
  tramp: { w: 64, h: 64, color: '#7bbf4a', frames: ['idle', 'squash'] },
  crumble: { w: 64, h: 64, color: '#e8dcc0', frames: ['idle', 'shake'] },
  'story-end': { w: 960, h: 440, color: '#fffaf0', frames: ['1', '2', '3'] },
});

/** Liste des éléments remplacés (pour le rapport en console). */
export const missing = [];

function placeholderCanvas(w, h, color, label) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (color) {
    ctx.fillStyle = color;
    ctx.fillRect(2, 2, w - 4, h - 4);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = '#1e3440';
    ctx.font = `bold ${Math.max(9, Math.min(16, Math.floor(w / 8)))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h / 2, w - 6);
  }
  return c;
}

export function ensureTextures(scene) {
  for (const [key, spec] of Object.entries(SPEC)) {
    const tm = scene.textures;
    if (!tm.exists(key)) {
      const frames = spec.frames || [null];
      const sheet = document.createElement('canvas');
      sheet.width = spec.w * frames.length;
      sheet.height = spec.h;
      const ctx = sheet.getContext('2d');
      frames.forEach((f, i) => ctx.drawImage(placeholderCanvas(spec.w, spec.h, spec.color, f ? `${key}:${f}` : key), i * spec.w, 0));
      const tex = tm.addCanvas(key, sheet);
      if (spec.frames) spec.frames.forEach((f, i) => tex.add(f, 0, i * spec.w, 0, spec.w, spec.h));
      missing.push(key);
      continue;
    }
    if (spec.frames) {
      const tex = tm.get(key);
      for (const f of spec.frames) {
        if (!tex.has(f)) {
          const base = tex.get(tex.getFrameNames()[0] || '__BASE');
          tex.add(f, 0, base.cutX, base.cutY, base.cutWidth, base.cutHeight);
          missing.push(`${key}:${f}`);
        }
      }
    }
  }
  if (missing.length) console.warn('[art] remplacé par des rectangles :', missing.join(', '));
}
