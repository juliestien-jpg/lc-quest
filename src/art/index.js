// Point d'entrée de l'art « papier découpé » (contrat D4). Tout est dessiné en code puis transformé en textures Phaser.
// Aucune logique de jeu ici.
import { makeLumi } from './lumi.js';
import { makeSprites } from './sprites.js';
import { makeSpritesW2 } from './sprites-w2.js';
import { makeUi } from './ui.js';
export { renderTerrain } from './terrain.js';
export { renderBackground } from './background.js';
export { setArtScale } from './util.js';

export function generateTextures(scene) {
  makeLumi(scene);
  makeSprites(scene);
  makeSpritesW2(scene);
  makeUi(scene);
}
