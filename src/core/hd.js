// Rendu HD : le jeu garde ses coordonnées logiques 1280×720 (niveaux, physique, interface),
// mais le canvas et les textures dessinées en code sont produits à la résolution réelle de l'écran.
//
// - RENDER_SCALE (R) : facteur entre pixels logiques et pixels du canvas (1 à 2, ou ?hd=1.5 dans l'URL).
// - Chaque scène zoome sa caméra de R (setupCamera) : on continue d'écrire en coordonnées logiques.
// - Les textures HD sont dessinées R fois plus grandes, puis leurs frames sont « logicalisées » :
//   elles échantillonnent toute la zone HD mais s'affichent à la taille logique.
//
// Sans WebGL (fréquent sous Linux quand Chrome bloque le pilote graphique), Phaser dessine en Canvas : ce rendu
// découpe les images d'après la taille de leurs frames et ignore la logicalisation, qui affichait alors un coin
// agrandi de chaque dessin. On reste donc en échelle 1. ?canvas force ce rendu pour le tester.
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';

const params = new URLSearchParams(window.location.search);

/** Même test que Phaser en mode AUTO (Device.Features.webGL) : c'est lui qui décide du rendu. */
function detectWebGL() {
  if (params.has('canvas') || !window.WebGLRenderingContext) return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl') || document.createElement('canvas').getContext('experimental-webgl');
    gl?.getExtension('WEBGL_lose_context')?.loseContext(); // libère le contexte de test
    return !!gl;
  } catch {
    return false;
  }
}

/** true : rendu WebGL ; false : rendu Canvas (voir plus haut). */
export const WEBGL = detectWebGL();

function computeScale() {
  const forced = parseFloat(params.get('hd'));
  if (Number.isFinite(forced)) return clamp(forced, 1, 2); // réglage de test, y compris en Canvas
  if (!WEBGL) return 1;
  const dpr = window.devicePixelRatio || 1;
  // Téléphones et tablettes : plafond à 1,5 (mémoire graphique et autonomie limitées), et calcul fait
  // pour l'écran en paysage même si la page s'ouvre en portrait (le jeu se joue en paysage).
  const handheld = (navigator.maxTouchPoints || 0) > 0 && Math.min(window.screen.width, window.screen.height) < 900;
  const w = handheld ? Math.max(window.innerWidth, window.innerHeight) : window.innerWidth;
  const h = handheld ? Math.min(window.innerWidth, window.innerHeight) : window.innerHeight;
  const fit = Math.min(w / GAME_WIDTH, h / GAME_HEIGHT);
  return clamp(Math.ceil(dpr * fit * 4) / 4, 1, handheld ? 1.5 : 2);
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

export const RENDER_SCALE = computeScale();

/** Résolution des dessins de terrain : plafonnée pour limiter la mémoire des grands niveaux. */
export const TERRAIN_SCALE = Math.min(RENDER_SCALE, 1.5);

/** Fait afficher une frame HD (s fois plus grande) à sa taille logique, sans toucher à ses UV. */
export function logicalizeFrame(frame, s) {
  if (!frame || s === 1 || frame.logicalScale) return;
  const d = frame.data;
  frame.cutWidth /= s;
  frame.cutHeight /= s;
  frame.x /= s;
  frame.y /= s;
  frame.width /= s;
  frame.height /= s;
  frame.halfWidth = frame.width / 2;
  frame.halfHeight = frame.height / 2;
  frame.centerX = Math.floor(frame.width / 2);
  frame.centerY = Math.floor(frame.height / 2);
  d.sourceSize.w /= s;
  d.sourceSize.h /= s;
  d.spriteSourceSize.x /= s;
  d.spriteSourceSize.y /= s;
  d.spriteSourceSize.w /= s;
  d.spriteSourceSize.h /= s;
  d.radius = 0.5 * Math.sqrt(frame.width * frame.width + frame.height * frame.height);
  frame.logicalScale = s;
}

export function logicalizeTexture(texture, s) {
  if (!texture || s === 1) return;
  for (const name of [...texture.getFrameNames(), '__BASE']) logicalizeFrame(texture.get(name), s);
}

/** Caméra principale d'une scène d'interface : coordonnées logiques 1280×720 sur tout le canvas. */
export function setupCamera(scene) {
  const cam = scene.cameras.main;
  cam.setZoom(RENDER_SCALE);
  cam.centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);
  return cam;
}

/**
 * Position à donner à un objet `scrollFactor 0` pour qu'il apparaisse en (x, y) logiques
 * malgré le zoom de la caméra (zoom appliqué autour du centre du canvas).
 */
export function fixedX(x) {
  return x + (GAME_WIDTH / 2) * (RENDER_SCALE - 1);
}

export function fixedY(y) {
  return y + (GAME_HEIGHT / 2) * (RENDER_SCALE - 1);
}

/** Taille de rendu des textes Phaser (nets malgré le zoom). */
export const TEXT_RESOLUTION = RENDER_SCALE;
