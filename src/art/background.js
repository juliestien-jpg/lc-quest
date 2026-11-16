// renderBackground : 4 plans de 2048 x 720 px répétables en x, du plus lointain au plus proche.
import { makeCanvas as makeArtCanvas, register, grainOver, getArtScale } from './util.js';
import { getTheme } from './themes.js';

const W = 2048, H = 720;
// Les fonds lointains restent volontairement un peu doux : résolution plafonnée à 1,25× (mémoire).
const makeCanvas = (w, h) => makeArtCanvas(w, h, Math.min(getArtScale(), 1.25));

export function renderBackground(scene, themeId) {
  const th = getTheme(themeId);
  return th.background.map((layer, i) => {
    const key = `bg-${th.id}-${i}`;
    if (!scene.textures.exists(key)) {
      const c = makeCanvas(W, H);
      const ctx = c.getContext('2d');
      layer.draw(ctx, W, H);
      grainOver(ctx, W, H, i === 0 ? 0.5 : 0.25);
      register(scene, key, c);
    }
    return { key, scrollFactor: layer.factor, y: 0 };
  });
}
