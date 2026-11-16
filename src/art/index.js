// Point d'entrée de l'art « papier découpé » (contrat D4, D12). Tout est dessiné en code puis transformé en textures Phaser.
// Aucune logique de jeu ici.
import { makeLumi } from './lumi.js';
import { makeSprites } from './sprites.js';
import { makeTiles } from './tiles.js';
import { makeUi } from './ui.js';
import { registerThemes } from './themes.js';
export { renderTerrain } from './terrain.js';
export { renderBackground } from './background.js';
export { setArtScale } from './util.js';

/** Textures communes : Lumi, interface, carte, histoire, médaillons, effets, monde 1, tuiles spéciales, beam. */
export function generateTextures(scene) {
  makeLumi(scene);
  makeSprites(scene);
  makeTiles(scene);
  makeUi(scene);
}

const worldState = new Map(); // worldId -> Promise<boolean>

/**
 * Charge à la demande l'art d'un monde (`./world-<id>.js`) : enregistre ses thèmes (`themes`) puis crée une seule
 * fois ses textures (`makeSprites(scene)`). Idempotente (même promesse pour le même monde). Retourne true si le
 * monde est prêt, false si le module n'existe pas (aucune exception). `w1` est toujours prêt (art commun).
 */
export function ensureWorldArt(scene, worldId) {
  const id = String(worldId);
  if (id === 'w1') return Promise.resolve(true);
  if (!/^[a-z0-9-]+$/i.test(id)) return Promise.resolve(false);
  let p = worldState.get(id);
  if (!p) {
    p = (async () => {
      let mod;
      try {
        mod = await import(`./world-${id}.js`);
      } catch (e) {
        worldState.delete(id); // module absent : on pourra réessayer plus tard
        if (!/Failed to fetch|Cannot find|404|Importing a module script failed|error loading dynamically/i.test(String(e && e.message))) console.warn('ensureWorldArt(' + id + ')', e);
        return false;
      }
      if (mod.themes) registerThemes(mod.themes);
      if (typeof mod.makeSprites === 'function') mod.makeSprites(scene);
      return true;
    })();
    worldState.set(id, p);
  }
  return p;
}
