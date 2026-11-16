// Outils de dessin « papier découpé » partagés par tous les fichiers de src/art/.
// Aucun hasard hors générateur à graine : le rendu est identique à chaque chargement.

export const INK = '#1e3440';
export const PAPER = '#fffaf0';
export const G1 = '#8CC63F';
export const G2 = '#A8D84E';
export const GD = '#6EA82A';
export const GDD = '#4B7F1F';
export const GOLD = '#f2b632';
export const DANGER = '#e5483b';

export function mulberry32(seed) {
  let a = seed | 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Hachage déterministe d'une position de grille -> [0,1)
export function hash2(x, y, s = 0) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// ---------- Résolution de dessin (HD) ----------
// Les dessins sont décrits en pixels logiques. Avec une échelle s > 1, le canvas est s fois plus grand
// et son contexte est pré-mis à l'échelle : le code de dessin ne change pas. Les ombres (non affectées
// par la transformation du canvas) et drawImage d'un autre canvas HD sont corrigés automatiquement.
let artScale = 1;
export function setArtScale(s) {
  artScale = s > 0 ? s : 1;
}
export function getArtScale() {
  return artScale;
}

const CTX = typeof CanvasRenderingContext2D !== 'undefined' ? CanvasRenderingContext2D.prototype : null;

function hdContext(ctx, s) {
  ctx.setTransform(s, 0, 0, s, 0, 0);
  for (const prop of ['shadowBlur', 'shadowOffsetX', 'shadowOffsetY']) {
    const desc = Object.getOwnPropertyDescriptor(CTX, prop);
    Object.defineProperty(ctx, prop, {
      configurable: true,
      get() {
        return desc.get.call(this) / s;
      },
      set(v) {
        desc.set.call(this, v * s);
      },
    });
  }
  const draw = CTX.drawImage;
  ctx.drawImage = function drawImageHD(img, ...a) {
    const k = img && img.hdScale;
    if (k && a.length === 2) return draw.call(this, img, a[0], a[1], img.width / k, img.height / k);
    if (k && a.length === 8) return draw.call(this, img, a[0] * k, a[1] * k, a[2] * k, a[3] * k, a[4], a[5], a[6], a[7]);
    return draw.call(this, img, ...a);
  };
  return ctx;
}

export function makeCanvas(w, h, s = artScale) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * s));
  c.height = Math.max(1, Math.round(h * s));
  c.hdScale = s;
  if (s !== 1 && CTX) {
    const get = c.getContext.bind(c);
    let ctx = null;
    c.getContext = (type, opts) => {
      if (type !== '2d') return get(type, opts);
      if (!ctx) ctx = hdContext(get('2d', opts), s);
      return ctx;
    };
  }
  return c;
}

/** Après enregistrement d'un canvas HD : les frames s'affichent à la taille logique. */
function logicalize(tex, s) {
  if (!tex || s === 1) return;
  for (const name of [...tex.getFrameNames(), '__BASE']) {
    const f = tex.get(name);
    if (!f || f.logicalScale) continue;
    const d = f.data;
    f.cutWidth /= s;
    f.cutHeight /= s;
    f.x /= s;
    f.y /= s;
    f.width /= s;
    f.height /= s;
    f.halfWidth = f.width / 2;
    f.halfHeight = f.height / 2;
    f.centerX = Math.floor(f.width / 2);
    f.centerY = Math.floor(f.height / 2);
    d.sourceSize.w /= s;
    d.sourceSize.h /= s;
    d.spriteSourceSize.x /= s;
    d.spriteSourceSize.y /= s;
    d.spriteSourceSize.w /= s;
    d.spriteSourceSize.h /= s;
    d.radius = 0.5 * Math.sqrt(f.width * f.width + f.height * f.height);
    f.logicalScale = s;
  }
}

export function rrect(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.arcTo(x + w, y, x + w, y + r, r);
  c.lineTo(x + w, y + h - r);
  c.arcTo(x + w, y + h, x + w - r, y + h, r);
  c.lineTo(x + r, y + h);
  c.arcTo(x, y + h, x, y + h - r, r);
  c.lineTo(x, y + r);
  c.arcTo(x, y, x + r, y, r);
  c.closePath();
}

export function circle(c, x, y, r) {
  c.moveTo(x + r, y);
  c.arc(x, y, r, 0, Math.PI * 2);
  c.closePath();
}

export function ellipse(c, x, y, rx, ry, rot = 0) {
  c.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot));
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  c.closePath();
}

export function poly(c, pts) {
  pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
  c.closePath();
}

export function lin(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  return g;
}

export function rad(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  return g;
}

// Mélange d'une couleur #rrggbb avec une autre (t de 0 à 1)
export function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}

export function alpha(hex, a) {
  const p = parseInt(hex.slice(1), 16);
  return `rgba(${(p >> 16) & 255},${(p >> 8) & 255},${p & 255},${a})`;
}

// ---------- Grain de papier ----------
let _grain = null;
export function grainCanvas() {
  if (_grain) return _grain;
  const c = makeCanvas(256, 256, 1); // grain en pixels réels (manipulation d'ImageData)
  const x = c.getContext('2d');
  const img = x.createImageData(256, 256);
  const r = mulberry32(4242);
  for (let i = 0; i < 256 * 256; i++) {
    const v = r();
    const light = r() > 0.5;
    const o = i * 4;
    img.data[o] = img.data[o + 1] = img.data[o + 2] = light ? 255 : 20;
    img.data[o + 3] = Math.floor(v * v * 70);
  }
  x.putImageData(img, 0, 0);
  // quelques fibres
  x.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const px = r() * 256, py = r() * 256, a = r() * Math.PI * 2, l = 4 + r() * 9;
    x.strokeStyle = r() > 0.5 ? 'rgba(255,255,255,0.20)' : 'rgba(30,52,64,0.10)';
    x.lineWidth = 0.8;
    x.beginPath();
    x.moveTo(px, py);
    x.quadraticCurveTo(px + Math.cos(a) * l * 0.5 + 2, py + Math.sin(a) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l);
    x.stroke();
  }
  _grain = c;
  return c;
}

let _pat = null;
export function grainOver(ctx, w, h, a = 0.55) {
  if (!_pat || _pat.ctx !== ctx) _pat = { ctx, p: ctx.createPattern(grainCanvas(), 'repeat') };
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = a;
  ctx.fillStyle = _pat.p;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

// ---------- Découpe papier ----------
// parts : [{ p: (ctx)=>void construit le chemin, fill, stroke?: largeur (trait au lieu de remplissage) }]
export function cutGroup(ctx, parts, o = {}) {
  const b = o.b ?? 4;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = o.cap || 'round';
  // passe 1 : bordure blanche + ombre portée douce vers le bas à droite
  const sh = o.shadow !== false;
  for (const part of parts) {
    ctx.save();
    ctx.beginPath();
    part.p(ctx);
    if (sh) {
      ctx.shadowColor = 'rgba(15,40,55,0.36)';
      ctx.shadowBlur = o.blur ?? 5;
      ctx.shadowOffsetX = o.sx ?? 2.5;
      ctx.shadowOffsetY = o.sy ?? 3.5;
    }
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = (part.stroke || 0) + b * 2;
    ctx.stroke();
    if (!part.stroke) ctx.fill();
    ctx.restore();
  }
  // passe 2 : couleurs
  for (const part of parts) {
    ctx.save();
    ctx.beginPath();
    part.p(ctx);
    if (part.stroke) {
      ctx.strokeStyle = part.fill;
      ctx.lineWidth = part.stroke;
      ctx.stroke();
    } else {
      ctx.fillStyle = part.fill;
      ctx.fill();
      if (part.line) {
        ctx.strokeStyle = part.line;
        ctx.lineWidth = part.lw || 1.5;
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

export function cut(ctx, p, fill, o = {}) {
  cutGroup(ctx, [{ p, fill, line: o.line, lw: o.lw }], o);
}

export function fillPath(ctx, p, fill, line, lw = 1.5) {
  ctx.beginPath();
  p(ctx);
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) {
    ctx.strokeStyle = line;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

export function strokePath(ctx, p, color, lw, cap = 'round') {
  ctx.save();
  ctx.beginPath();
  p(ctx);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = cap;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

export function star(c, x, y, r1, r2, n, rot = -Math.PI / 2) {
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1;
    const a = rot + (i * Math.PI) / n;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath();
}

export function heartPath(c, x, y, s) {
  c.moveTo(x, y + s * 0.9);
  c.bezierCurveTo(x - s * 1.5, y - s * 0.05, x - s * 0.9, y - s * 1.1, x, y - s * 0.4);
  c.bezierCurveTo(x + s * 0.9, y - s * 1.1, x + s * 1.5, y - s * 0.05, x, y + s * 0.9);
  c.closePath();
}

// Dessine un motif aux positions x et x±period pour obtenir une texture répétable en x.
export function wrapX(ctx, x, w, period, fn) {
  for (const k of [-1, 0, 1]) {
    const ox = x + k * period;
    if (ox + w > 0 && ox < period) fn(ox);
  }
}

// ---------- Textures Phaser ----------
export function register(scene, key, canvas) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.addCanvas(key, canvas);
  logicalize(tex, canvas.hdScale || 1);
  return tex;
}

// Atlas en grille : names = noms de frames ; draw(ctx, name, index, fw, fh)
export function atlas(scene, key, fw, fh, names, draw, grain = 0.5) {
  const cols = Math.max(1, Math.min(names.length, Math.floor(2048 / fw)));
  const rows = Math.ceil(names.length / cols);
  const c = makeCanvas(cols * fw, rows * fh);
  const s = c.hdScale;
  const ctx = c.getContext('2d');
  names.forEach((n, i) => {
    ctx.save();
    ctx.translate((i % cols) * fw, Math.floor(i / cols) * fh);
    ctx.beginPath();
    ctx.rect(0, 0, fw, fh);
    ctx.clip();
    draw(ctx, n, i, fw, fh);
    ctx.restore();
  });
  if (grain) grainOver(ctx, cols * fw, rows * fh, grain);
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.addCanvas(key, c);
  // Coordonnées arrondies : à une échelle fractionnaire (1,25…), une frame ne déborde pas sur sa voisine.
  const px = (v) => Math.round(v * s);
  names.forEach((n, i) => {
    const x0 = px((i % cols) * fw);
    const y0 = px(Math.floor(i / cols) * fh);
    tex.add(n, 0, x0, y0, px((i % cols) * fw + fw) - x0, px(Math.floor(i / cols) * fh + fh) - y0);
  });
  logicalize(tex, s);
  return tex;
}

export function single(scene, key, w, h, draw, grain = 0.5) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  if (grain) grainOver(ctx, w, h, grain);
  return register(scene, key, c);
}
