// Registre des thèmes. w1 est présent au démarrage ; les autres mondes enregistrent leurs thèmes à la demande
// (ensureWorldArt -> registerThemes). Un thème inconnu retombe sur w1.
import { w1 } from './theme-w1.js';
import { microW1 } from './theme-micro-w1.js';

export const THEMES = {
  w1,
  'micro-w1': microW1,
};

/** Ajoute (ou remplace) des thèmes : { w3: {...}, 'micro-w3': {...} }. Générique : aucun monde n'est cité ici. */
export function registerThemes(obj) {
  if (obj && typeof obj === 'object') Object.assign(THEMES, obj);
}

export function getTheme(id) {
  if (THEMES[id]) return THEMES[id];
  // micro-wN inconnu -> micro-w1 ; tout le reste -> w1
  if (typeof id === 'string' && id.startsWith('micro-')) return THEMES['micro-w1'];
  return THEMES.w1;
}
