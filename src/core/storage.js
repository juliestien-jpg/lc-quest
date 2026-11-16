// Accès à localStorage, toujours protégé : navigation privée, stockage plein ou désactivé
// ne doivent jamais faire planter le jeu (voir docs/decisions.md, D6).
const PREFIX = 'lcq.';
export const SLOT_COUNT = 3;

function read(key) {
  try {
    return window.localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    window.localStorage.setItem(PREFIX + key, value);
    return true;
  } catch {
    return false;
  }
}

function remove(key) {
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    /* rien à faire */
  }
}

function parse(text) {
  if (typeof text !== 'string') return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function storageAvailable() {
  const probe = '__probe__';
  if (!write(probe, '1')) return false;
  remove(probe);
  return true;
}

function defaultLang() {
  const nav = (typeof navigator !== 'undefined' && navigator.language) || 'fr';
  return nav.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

export function loadSettings() {
  const defaults = { lang: defaultLang(), muted: false, music: 0.5, sfx: 0.8, lastSlot: 1, skin: 'normal' };
  const raw = parse(read('settings'));
  if (!raw || typeof raw !== 'object') return defaults;
  return {
    lang: raw.lang === 'fr' || raw.lang === 'en' ? raw.lang : defaults.lang,
    muted: raw.muted === true,
    music: clamp01(raw.music, defaults.music),
    sfx: clamp01(raw.sfx, defaults.sfx),
    lastSlot: Number.isInteger(raw.lastSlot) && raw.lastSlot >= 1 && raw.lastSlot <= SLOT_COUNT ? raw.lastSlot : 1,
    skin: raw.skin === 'gold' ? 'gold' : 'normal',
  };
}

function clamp01(v, fallback) {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback;
}

export function saveSettings(settings) {
  return write('settings', JSON.stringify(settings));
}

/** Contenu brut d'un emplacement (objet ou null) ; la migration est faite par src/rules/save.js. */
export function readSlot(n) {
  return parse(read('slot.' + n));
}

export function writeSlot(n, save) {
  const stamped = { ...save, updatedAt: new Date().toISOString() };
  return write('slot.' + n, JSON.stringify(stamped)) ? stamped : null;
}

export function deleteSlot(n) {
  remove('slot.' + n);
}
