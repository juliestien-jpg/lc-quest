// Monde 2 « Imagerie & microscopie », chargé à la demande par ensureWorldArt (D12).
// Thèmes : w2 (theme-w2.js), micro-w2 (theme-micro-w2.js). Sprites : poussiere, reflet, lentille, objectif (sprites-w2.js).
import { w2 } from './theme-w2.js';
import { microW2 } from './theme-micro-w2.js';
import { makeSprites } from './sprites-w2.js';

export const themes = { w2, 'micro-w2': microW2 };
export { makeSprites };
