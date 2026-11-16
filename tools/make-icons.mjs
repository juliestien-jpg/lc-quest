// Génère assets/icons/icon-192.png et icon-512.png (icônes d'écran d'accueil du manifeste web).
// Lumi stylisé en formes simples, sans dépendance : rastérisation maison + encodage PNG (zlib de Node).
// Usage : node tools/make-icons.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'icons');

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const BG_TOP = hex('#2a5568');
const BG_BOTTOM = hex('#1e3440');
const GREEN = hex('#8CC63F');
const GREEN_LIGHT = hex('#A8D84E');
const WHITE = hex('#fffaf0');
const INK = hex('#1e3440');

// Formes en coordonnées normalisées (0..1). Chaque forme : test d'appartenance + couleur, dans l'ordre de dessin.
function rotRect(cx, cy, w, h, angle) {
  const c = Math.cos(-angle);
  const s = Math.sin(-angle);
  return (x, y) => {
    const dx = x - cx;
    const dy = y - cy;
    const u = dx * c - dy * s;
    const v = dx * s + dy * c;
    return Math.abs(u) <= w / 2 && Math.abs(v) <= h / 2;
  };
}
const circle = (cx, cy, r) => (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
const ring = (cx, cy, r0, r1, a0, a1) => (x, y) => {
  const d = Math.hypot(x - cx, y - cy);
  if (d < r0 || d > r1) return false;
  let a = Math.atan2(y - cy, x - cx);
  if (a < 0) a += Math.PI * 2;
  return a >= a0 && a <= a1;
};
const roundRect = (x0, y0, x1, y1, r) => (x, y) => {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = Math.min(Math.max(x, x0 + r), x1 - r);
  const cy = Math.min(Math.max(y, y0 + r), y1 - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
};

const deg = (d) => (d * Math.PI) / 180;
const SHAPES = [
  { test: circle(0.5, 0.55, 0.38), color: GREEN, alpha: 0.16 }, // halo
  { test: roundRect(0.26, 0.74, 0.74, 0.83, 0.03), color: GREEN }, // socle
  { test: ring(0.47, 0.5, 0.11, 0.2, deg(95), deg(265)), color: GREEN }, // bras en C
  { test: roundRect(0.42, 0.66, 0.5, 0.76, 0.02), color: GREEN }, // pied du bras
  { test: rotRect(0.56, 0.33, 0.12, 0.36, deg(40)), color: GREEN_LIGHT }, // tube
  { test: rotRect(0.66, 0.21, 0.08, 0.1, deg(40)), color: GREEN }, // oculaire
  { test: roundRect(0.5, 0.58, 0.7, 0.62, 0.01), color: GREEN }, // platine
  { test: circle(0.335, 0.47, 0.045), color: WHITE }, // yeux
  { test: circle(0.335, 0.58, 0.045), color: WHITE },
  { test: circle(0.348, 0.47, 0.022), color: INK },
  { test: circle(0.348, 0.58, 0.022), color: INK },
];

function render(size) {
  const px = new Uint8Array(size * size * 4);
  const SS = 4; // sur-échantillonnage pour lisser les bords
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const t = y / (size - 1);
      let col = BG_TOP.map((v, i) => v + (BG_BOTTOM[i] - v) * t);
      for (const sh of SHAPES) {
        let hits = 0;
        for (let sy = 0; sy < SS; sy++) {
          for (let sx = 0; sx < SS; sx++) {
            if (sh.test((x + (sx + 0.5) / SS) / size, (y + (sy + 0.5) / SS) / size)) hits++;
          }
        }
        const cover = (hits / (SS * SS)) * (sh.alpha ?? 1);
        if (cover > 0) col = col.map((v, i) => v + (sh.color[i] - v) * cover);
      }
      const o = (y * size + x) * 4;
      px[o] = Math.round(col[0]);
      px[o + 1] = Math.round(col[1]);
      px[o + 2] = Math.round(col[2]);
      px[o + 3] = 255;
    }
  }
  return encodePng(size, size, px);
}

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePng(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    Buffer.from(rgba.buffer, y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // profondeur
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const size of [192, 512]) {
  const file = join(out, `icon-${size}.png`);
  writeFileSync(file, render(size));
  console.log('écrit', file);
}
