// Monde 3 « Biobanque −80 °C », chargé à la demande par ensureWorldArt (D12).
// Thèmes : w3, micro-w3. Sprites : givron, flocon, tube-orphelin, congelo, congelo-proj, congelo-wave.
import { w3 } from './theme-w3.js';
import { microW3 } from './theme-micro-w3.js';
import { makeSprites } from './sprites-w3.js';

export const themes = { w3, 'micro-w3': microW3 };
export { makeSprites };
