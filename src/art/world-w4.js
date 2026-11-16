// Monde 4 « Laboratoire d'analyses », chargé à la demande par ensureWorldArt (D12).
// Thèmes : w4, micro-w4. Sprites : bouchon, codebarre, rack, automate, automate-proj, automate-wave.
import { w4 } from './theme-w4.js';
import { microW4 } from './theme-micro-w4.js';
import { makeSprites } from './sprites-w4.js';

export const themes = { w4, 'micro-w4': microW4 };
export { makeSprites };
