// Registre des thèmes. Pour ajouter un monde : créer theme-w2.js (même forme que theme-w1.js) et l'inscrire ici,
// avec son pendant micro (micro-w2). Un thème inconnu retombe sur w1.
import { w1 } from './theme-w1.js';
import { microW1 } from './theme-micro-w1.js';

export const THEMES = {
  w1,
  'micro-w1': microW1,
};

export function getTheme(id) {
  if (THEMES[id]) return THEMES[id];
  // micro-wN inconnu -> micro-w1 ; tout le reste -> w1
  if (typeof id === 'string' && id.startsWith('micro-')) return THEMES['micro-w1'];
  return THEMES.w1;
}
