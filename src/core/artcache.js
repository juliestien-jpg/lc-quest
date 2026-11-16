// Cache des textures dessinées à la demande (fonds et terrains) : on ne redessine pas
// en rejouant un niveau, et on évite les collisions de clés de texture.
import { G } from './state.js';
import { refreshAnims } from './anims.js';
import { ensureTextures } from './tex.js';

const worldsReady = new Set(['w1']);

/** Le monde a-t-il ses textures (ennemis, boss, thèmes) ? Le monde 1 est créé au démarrage. */
export function isWorldReady(worldId) {
  return worldsReady.has(worldId) || !G.art?.ensureWorldArt;
}

/** Crée à la demande les textures d'un monde (D12), puis remet les animations à jour. */
export async function ensureWorld(scene, worldId) {
  if (isWorldReady(worldId)) return;
  try {
    await G.art.ensureWorldArt(scene, worldId);
  } catch (err) {
    console.warn(`[art] monde ${worldId} indisponible, rectangles de remplacement`, err);
  }
  worldsReady.add(worldId);
  ensureTextures(scene); // rattrape une frame du contrat oubliée par l'art du monde
  refreshAnims(scene);
}

const bgCache = new Map();
const terrainCache = new Map();

function safe(fn) {
  try {
    return fn();
  } catch (err) {
    console.warn('[art]', err);
    return null;
  }
}

function allExist(scene, list) {
  return Array.isArray(list) && list.length > 0 && list.every((l) => scene.textures.exists(l.key));
}

/** Couches de fond d'un thème : [{ key, scrollFactor, y }] ou [] si l'art est indisponible. */
export function getBackground(scene, theme) {
  const cached = bgCache.get(theme);
  if (allExist(scene, cached)) return cached;
  const layers = G.art ? safe(() => G.art.renderBackground(scene, theme)) : null;
  const ok = Array.isArray(layers) ? layers : [];
  bgCache.set(theme, ok);
  return ok;
}

/**
 * Morceaux de terrain d'une couche : [{ key, x, y, width, height }] ou [] si l'art est indisponible.
 * Seul le terrain du niveau en cours reste en mémoire : changer de niveau libère les textures précédentes.
 */
export function getTerrain(scene, rows, theme, prefix, levelId) {
  for (const [key, entry] of terrainCache) {
    if (entry.levelId === levelId) continue;
    entry.chunks.forEach((c) => scene.textures.exists(c.key) && scene.textures.remove(c.key));
    terrainCache.delete(key);
  }
  const cached = terrainCache.get(prefix)?.chunks;
  if (allExist(scene, cached)) return cached;
  const chunks = G.art ? safe(() => G.art.renderTerrain(scene, rows, theme, prefix)) : null;
  const ok = Array.isArray(chunks) ? chunks : [];
  terrainCache.set(prefix, { levelId, chunks: ok });
  return ok;
}
