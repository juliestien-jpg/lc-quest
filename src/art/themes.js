// Registre des thèmes. Pour ajouter un monde : créer theme-wN.js (même forme que theme-w1.js) et l'inscrire ici,
// avec son pendant micro (micro-wN). Un thème inconnu retombe sur w1.
import { w1 } from './theme-w1.js';
import { microW1 } from './theme-micro-w1.js';
import { w2 } from './theme-w2.js';
import { microW2 } from './theme-micro-w2.js';

export const THEMES = {
  w1,
  'micro-w1': microW1,
  w2,
  'micro-w2': microW2,
};

export function getTheme(id) {
  if (THEMES[id]) return THEMES[id];
  // micro-wN inconnu -> micro-w1 ; tout le reste -> w1
  if (typeof id === 'string' && id.startsWith('micro-')) return THEMES['micro-w1'];
  return THEMES.w1;
}
