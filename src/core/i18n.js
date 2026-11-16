// Textes du jeu (docs/decisions.md, D7). Aucune chaîne visible en dur dans les scènes.
const dicts = { fr: {}, en: {} };
let lang = 'fr';
const listeners = new Set();

export function initI18n(fr, en, initialLang) {
  dicts.fr = fr || {};
  dicts.en = en || {};
  lang = initialLang === 'en' ? 'en' : 'fr';
}

export function getLang() {
  return lang;
}

export function setLang(next) {
  const value = next === 'en' ? 'en' : 'fr';
  if (value === lang) return;
  lang = value;
  listeners.forEach((fn) => fn(lang));
}

/** Prévient quand la langue change ; renvoie la fonction de désabonnement. */
export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function t(key, params) {
  let text = dicts[lang][key];
  if (text === undefined) text = dicts.fr[key];
  if (text === undefined) {
    if (typeof console !== 'undefined') console.warn('[i18n] clé manquante :', key);
    return key;
  }
  if (params) {
    text = text.replace(/\{(\w+)\}/g, (m, name) => (params[name] !== undefined ? String(params[name]) : m));
  }
  return text;
}

/** Formate une durée en m:ss. */
export function formatTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
