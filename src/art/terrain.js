// renderTerrain : dessine '#' (blocs fusionnés), '=' (planches) et '~' (plateforme floue décorative) d'une couche,
// en morceaux <= 2048 px de large.
import { makeCanvas as makeArtCanvas, register, grainOver, getArtScale, rrect, alpha, hash2, lin } from './util.js';

// Le terrain des grands niveaux est plafonné à 1,5× pour limiter la mémoire graphique.
const makeCanvas = (w, h) => makeArtCanvas(w, h, Math.min(getArtScale(), 1.5));
import { getTheme } from './themes.js';

const TILE = 64;
const CHUNK_COLS = 32; // 32 * 64 = 2048 px
const DIRS = 8; // 8 directions suffisent pour une bordure de quelques pixels (moitié moins de copies que 16)
const GHOST_DEFAULT = { fill: '#9fd8ea', edge: '#e9fbff' };
const GHOST_DEFAULT_MICRO = { fill: '#d8f27a', edge: '#fbffd8' };

// Plateforme floue '~' : planche translucide aux bords doux, contour pointillé et écho décalé (hors mise au point).
// Couleurs : th.ghost = { fill, edge } ; sinon repli selon le style du thème (normal ou micro).
function ghostPlank(c, x, y, w, seed, g) {
  const top = y + 6, h = 20;
  c.save();
  for (let k = 0; k < 6; k++) { // bords flous : couches concentriques
    const e = (5 - k) * 1.7;
    c.fillStyle = alpha(g.fill, 0.06);
    c.beginPath();
    rrect(c, x - e, top - e, w + e * 2, h + e * 2, 8 + e);
    c.fill();
  }
  c.fillStyle = alpha(g.fill, 0.2);
  c.beginPath();
  rrect(c, x, top, w, h, 8);
  c.fill();
  c.fillStyle = alpha(g.edge, 0.22);
  c.beginPath();
  rrect(c, x + 3, top + 2, w - 6, 5, 3);
  c.fill();
  // écho décalé (image dédoublée)
  c.setLineDash([5, 7]);
  c.lineWidth = 1.6;
  c.strokeStyle = alpha(g.edge, 0.4);
  c.beginPath();
  rrect(c, x + 4, top + 4, w, h, 8);
  c.stroke();
  // contour pointillé principal
  c.setLineDash([8, 6]);
  c.lineDashOffset = hash2(seed, 5) * 14;
  c.lineWidth = 2.4;
  c.strokeStyle = alpha(g.edge, 0.9);
  c.beginPath();
  rrect(c, x, top, w, h, 8);
  c.stroke();
  c.setLineDash([]);
  c.restore();
}

// Glace 'i' : bloc plein (celui du thème) givré par-dessus, dans tous les thèmes. Teinte bleu glacé sur toute la case,
// dessus blanc-bleu épais à bord de cristaux (très visible), éclats diagonaux et petites stalactites sous le dessus.
function frostCell(c, col, row, exposed, nb) {
  const h = (k) => hash2(col, row, 400 + k);
  c.fillStyle = 'rgba(150,215,245,0.5)';
  c.fillRect(-4, -4, 72, 72);
  // chaque case de glace se lit comme un cube : liseré blanc, ombre bleue à l'intérieur
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(40,110,180,0.55)';
  c.lineWidth = 2;
  c.beginPath();
  rrect(c, 6, 6, 52, 52, 7);
  c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.9)';
  c.lineWidth = 2.4;
  c.beginPath();
  rrect(c, 3, 3, 58, 58, 8);
  c.stroke();
  c.fillStyle = lin(c, 0, 0, 64, 64, [[0, 'rgba(255,255,255,0.45)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(120,190,235,0.3)']]);
  c.fillRect(-4, -4, 72, 72);
  // éclats diagonaux
  c.strokeStyle = 'rgba(255,255,255,0.6)';
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.beginPath();
  const a = 6 + h(1) * 18, b = 30 + h(2) * 20;
  c.moveTo(a, 24); c.lineTo(a + 14, 10 + 24);
  c.moveTo(b, 44); c.lineTo(b + 9, 36);
  c.stroke();
  c.strokeStyle = 'rgba(70,150,210,0.45)';
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(a + 3, 30); c.lineTo(a + 8, 36);
  c.stroke();
  if (exposed) {
    // couche de givre épaisse en haut, bord denté
    c.beginPath();
    c.moveTo(-4, -6);
    c.lineTo(68, -6);
    c.lineTo(68, 12);
    for (let x = 64; x >= 0; x -= 8) {
      const k = hash2(col * 8 + x / 8, row, 410);
      c.lineTo(x + 2, 14 + (x % 16 ? 3 : 0) + k * 7);
      c.lineTo(x - 2, 11 + k * 3);
    }
    c.lineTo(-4, 12);
    c.closePath();
    c.fillStyle = '#eefaff';
    c.fill();
    c.strokeStyle = '#7fc4ea';
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = '#ffffff';
    c.fillRect(-4, -4, 72, 4);
    c.fillStyle = 'rgba(100,180,230,0.35)';
    c.fillRect(-4, 8, 72, 2);
    // paillettes de cristal
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) {
      const x = 6 + i * 16 + h(10 + i) * 6, y = 3 + h(20 + i) * 5;
      c.beginPath();
      c.moveTo(x, y - 3); c.lineTo(x + 1.6, y); c.lineTo(x, y + 3); c.lineTo(x - 1.6, y);
      c.closePath();
      c.fill();
    }
  }
}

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
    if (row >= H) return ch === '#' || ch === 'i' ? ch : '.';
    return ch || '.';
  };
  const solid = (c, r) => at(c, r) === '#' || at(c, r) === 'i'; // 'i' (glace) fusionne avec '#'
  const isIce = (c, r) => at(c, r) === 'i';

  let idx = 0;
  for (let c0 = 0; c0 < W; c0 += CHUNK_COLS) {
    const c1 = Math.min(W, c0 + CHUNK_COLS);
    const wPx = (c1 - c0) * TILE;
    // chunk vide ?
    let any = false;
    for (let r = 0; r < H && !any; r++) for (let c = c0; c < c1; c++) if (at(c, r) === '#' || at(c, r) === 'i' || at(c, r) === '=' || at(c, r) === '~') { any = true; break; }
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
        const nb = info(c, r);
        th.paintCell(cc, c, r, nb);
        if (isIce(c, r)) frostCell(cc, c, r, !isIce(c, r - 1) && !solid(c, r - 1), nb);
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
    // 5. plateformes floues '~' (par-dessus, translucides, sans bordure blanche)
    const gc = th.ghost || (String(themeId).startsWith('micro') ? GHOST_DEFAULT_MICRO : GHOST_DEFAULT);
    for (let r = 0; r < H; r++) {
      let c = 0;
      while (c < W) {
        if (at(c, r) !== '~') { c++; continue; }
        let e = c;
        while (e + 1 < W && at(e + 1, r) === '~') e++;
        if (e >= c0 - 1 && c < c1 + 1) ghostPlank(tc, c * TILE - ox, r * TILE, (e - c + 1) * TILE, c * 17 + r, gc);
        c = e + 1;
      }
    }
    grainOver(tc, wPx, hPx, th.grain ?? 0.55);

    const key = `${keyPrefix}-${idx}`;
    register(scene, key, T);
    // Libère tout de suite la mémoire des canvas intermédiaires (seul T est gardé par la texture).
    for (const tmp of [M, C, Wt, B]) {
      tmp.width = 0;
      tmp.height = 0;
    }
    out.push({ key, x: ox, y: 0, width: wPx, height: hPx });
    idx++;
  }
  return out;
}
