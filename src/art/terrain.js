// renderTerrain : dessine uniquement '#' (blocs fusionnés) et '=' (planches) d'une couche, en morceaux <= 2048 px de large.
import { makeCanvas as makeArtCanvas, register, grainOver, getArtScale } from './util.js';

// Le terrain des grands niveaux est plafonné à 1,5× pour limiter la mémoire graphique.
const makeCanvas = (w, h) => makeArtCanvas(w, h, Math.min(getArtScale(), 1.5));
import { getTheme } from './themes.js';

const TILE = 64;
const CHUNK_COLS = 32; // 32 * 64 = 2048 px
const DIRS = 8; // 8 directions suffisent pour une bordure de quelques pixels (moitié moins de copies que 16)

export function renderTerrain(scene, rows, themeId, keyPrefix) {
  const th = getTheme(themeId).terrain;
  const H = rows.length;
  const W = rows.reduce((m, r) => Math.max(m, r.length), 0);
  const out = [];
  if (!H || !W) return out;
  const hPx = Math.min(2048, H * TILE);

  const at = (col, row) => {
    if (col < 0 || col >= W || row < 0) return '.';
    const r = rows[Math.min(row, H - 1)]; // le sol se prolonge sous la dernière ligne
    const ch = r && r[col];
    if (row >= H) return ch === '#' ? '#' : '.';
    return ch || '.';
  };
  const solid = (c, r) => at(c, r) === '#';

  let idx = 0;
  for (let c0 = 0; c0 < W; c0 += CHUNK_COLS) {
    const c1 = Math.min(W, c0 + CHUNK_COLS);
    const wPx = (c1 - c0) * TILE;
    // chunk vide ?
    let any = false;
    for (let r = 0; r < H && !any; r++) for (let c = c0; c < c1; c++) if (at(c, r) === '#' || at(c, r) === '=') { any = true; break; }
    if (!any) { idx++; continue; }

    const ox = c0 * TILE;
    const cellsLo = Math.max(0, c0 - 1), cellsHi = Math.min(W, c1 + 1);
    const info = (c, r) => {
      let d = 0;
      while (d < 6 && solid(c, r - d - 1)) d++;
      return { u: solid(c, r - 1), d: solid(c, r + 1), l: solid(c - 1, r), r: solid(c + 1, r), depth: d };
    };

    // 1. masque de la silhouette fusionnée
    const M = makeCanvas(wPx, hPx);
    const mc = M.getContext('2d');
    mc.fillStyle = '#000';
    for (let r = 0; r <= H; r++) {
      for (let c = cellsLo; c < cellsHi; c++) {
        if (!solid(c, r)) continue;
        mc.beginPath();
        th.cellPath(mc, c, r, c * TILE - ox, r * TILE, info(c, r));
        mc.fill();
      }
    }
    if (th.junction) {
      for (let r = 0; r <= H; r++) {
        for (let c = cellsLo; c <= cellsHi; c++) {
          if (solid(c - 1, r - 1) && solid(c, r - 1) && solid(c - 1, r) && solid(c, r)) {
            mc.beginPath();
            mc.arc(c * TILE - ox, r * TILE, th.junction, 0, Math.PI * 2);
            mc.fill();
          }
        }
      }
    }

    // 2. contenu (décor des cases) découpé par le masque
    const C = makeCanvas(wPx, hPx);
    const cc = C.getContext('2d');
    for (let r = 0; r <= H; r++) {
      for (let c = cellsLo; c < cellsHi; c++) {
        if (!solid(c, r)) continue;
        cc.save();
        cc.translate(c * TILE - ox, r * TILE);
        th.paintCell(cc, c, r, info(c, r));
        cc.restore();
      }
    }
    cc.globalCompositeOperation = 'destination-in';
    cc.drawImage(M, 0, 0);
    cc.globalCompositeOperation = 'source-over';

    // 3. bordure blanche (silhouette dilatée) + ombre portée
    const Wt = makeCanvas(wPx, hPx);
    const wc = Wt.getContext('2d');
    wc.drawImage(M, 0, 0);
    wc.globalCompositeOperation = 'source-in';
    wc.fillStyle = '#fff';
    wc.fillRect(0, 0, wPx, hPx);
    const B = makeCanvas(wPx, hPx);
    const bc = B.getContext('2d');
    const rb = th.border;
    bc.drawImage(Wt, 0, 0);
    for (let i = 0; i < DIRS; i++) {
      const a = (i / DIRS) * Math.PI * 2;
      bc.drawImage(Wt, Math.cos(a) * rb, Math.sin(a) * rb);
      bc.drawImage(Wt, Math.cos(a) * rb * 0.5, Math.sin(a) * rb * 0.5);
    }

    const T = makeCanvas(wPx, hPx);
    const tc = T.getContext('2d');
    tc.save();
    tc.shadowColor = 'rgba(15,40,55,0.38)';
    tc.shadowBlur = 8;
    tc.shadowOffsetX = 4;
    tc.shadowOffsetY = 6;
    tc.drawImage(B, 0, 0);
    tc.restore();
    tc.drawImage(B, 0, 0);
    tc.drawImage(C, 0, 0);

    // 4. planches '=' (suites horizontales fusionnées)
    for (let r = 0; r < H; r++) {
      let c = 0;
      while (c < W) {
        if (at(c, r) !== '=') { c++; continue; }
        let e = c;
        while (e + 1 < W && at(e + 1, r) === '=') e++;
        if (e >= c0 - 1 && c < c1 + 1) {
          tc.save();
          th.plank(tc, c * TILE - ox, r * TILE, (e - c + 1) * TILE, c * 31 + r);
          tc.restore();
        }
        c = e + 1;
      }
    }
    grainOver(tc, wPx, hPx, th.grain ?? 0.55);

    const key = `${keyPrefix}-${idx}`;
    register(scene, key, T);
    out.push({ key, x: ox, y: 0, width: wPx, height: hPx });
    idx++;
  }
  return out;
}
