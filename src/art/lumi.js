// Lumi : le microscope vert du logo LabCollector, avec des yeux sur le bras.
import { G1, G2, GD, GDD, INK, GOLD, cutGroup, rrect, circle, ellipse, lin, star, atlas } from './util.js';

// Géométrie en « coordonnées de conception » : boîte 100 x 130, bas du socle (pieds compris) à y = 130.
const HEAD_C = [66, 40];

function rot(c, cx, cy, deg, fn) {
  c.save();
  c.translate(cx, cy);
  c.rotate((deg * Math.PI) / 180);
  fn(c);
  c.restore();
}

// Dessine le microscope seul (sans yeux). pose : { tilt, turret }
export function drawScopeBody(ctx, pose = {}) {
  const tilt = -40 + (pose.tilt || 0);
  const parts = [
    // bras en C (trait épais)
    {
      p: (c) => {
        c.moveTo(40, 112);
        c.bezierCurveTo(14, 108, 4, 86, 9, 64);
        c.bezierCurveTo(13, 40, 34, 26, 60, 30);
      },
      fill: G1,
      stroke: 27,
    },
    // socle
    { p: (c) => rrect(c, 7, 106, 86, 18, 8), fill: G1 },
    // tête (tube incliné)
    { p: (c) => rot(c, HEAD_C[0], HEAD_C[1], tilt, (k) => rrect(k, -13, -30, 26, 60, 7)), fill: G1 },
    // oculaire
    { p: (c) => rot(c, HEAD_C[0], HEAD_C[1], tilt, (k) => rrect(k, -6, -45, 12, 18, 2)), fill: G2 },
  ];
  cutGroup(ctx, parts, { b: 3.4, blur: 4, sx: 2, sy: 3 });

  // ombrages intérieurs (clipsés sur les formes)
  ctx.save();
  ctx.beginPath();
  rot(ctx, HEAD_C[0], HEAD_C[1], tilt, (k) => rrect(k, -13, -30, 26, 60, 7));
  ctx.clip();
  rot(ctx, HEAD_C[0], HEAD_C[1], tilt, (k) => {
    k.fillStyle = G2;
    k.fillRect(0, -32, 14, 66); // moitié claire (côté droit)
    k.fillStyle = 'rgba(255,255,255,0.28)';
    k.fillRect(3, -28, 3, 52);
  });
  ctx.restore();

  // reflet sur le bras
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(1.5, 80);
  ctx.bezierCurveTo(0.5, 60, 14, 38, 30, 31);
  ctx.stroke();
  // ombre sous la tête
  ctx.strokeStyle = 'rgba(78,128,28,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(18, 112);
  ctx.bezierCurveTo(34, 112, 36, 112, 60, 114);
  ctx.stroke();
  ctx.restore();

  // objectif(s)
  const lens = (k, ang) => {
    k.save();
    k.rotate(ang);
    rrect(k, -4.5, 5, 9, 13, 2);
    k.fillStyle = GDD;
    k.fill();
    k.fillStyle = '#bfeaf6';
    k.fillRect(-3, 15.5, 6, 2.5);
    k.restore();
  };
  rot(ctx, HEAD_C[0], HEAD_C[1], tilt, (k) => {
    k.translate(0, 28);
    if (pose.turret != null) {
      // tourelle d'objectifs tournante (plané)
      k.beginPath();
      circle(k, 0, 4, 9.5);
      k.fillStyle = GD;
      k.fill();
      k.strokeStyle = '#fff';
      k.lineWidth = 2;
      k.stroke();
      for (let i = 0; i < 3; i++) {
        k.save();
        k.translate(0, 4);
        lens(k, pose.turret + (i * 2 * Math.PI) / 3);
        k.restore();
      }
      k.beginPath();
      circle(k, 0, 4, 3);
      k.fillStyle = G2;
      k.fill();
    } else {
      k.beginPath();
      rrect(k, -6, 1, 12, 5, 1.5);
      k.fillStyle = GD;
      k.fill();
      k.save();
      k.translate(0, -2);
      lens(k, 0);
      k.restore();
    }
  });
}

function eyeOne(ctx, x, y, r, e) {
  ctx.save();
  const mood = e.mood || 'happy';
  if (mood === 'hurt' || mood === 'joy') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood === 'hurt') {
      ctx.moveTo(x - 4.5, y - 4.5);
      ctx.lineTo(x + 4.5, y + 4.5);
      ctx.moveTo(x + 4.5, y - 4.5);
      ctx.lineTo(x - 4.5, y + 4.5);
    } else {
      ctx.arc(x, y + 2, 5, Math.PI * 1.1, Math.PI * 1.9);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }
  const open = e.open ?? 1;
  ctx.beginPath();
  ctx.ellipse(x, y, r, Math.max(1.2, r * open), 0, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  if (open > 0.4) {
    const pr = mood === 'wide' ? 2.8 : 3.8;
    ctx.beginPath();
    ctx.arc(x + (e.dx ?? 2.4), y + (e.dy ?? 0.4), pr, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + (e.dx ?? 2.4) + 1.1, y + (e.dy ?? 0.4) - 1.2, 1.1, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
  }
  ctx.restore();
}

function eyes(ctx, e = {}) {
  const A = [20, 41], B = [38, 31];
  eyeOne(ctx, A[0], A[1], 8.3, e);
  eyeOne(ctx, B[0], B[1], 8.3, e);
  // sourcils
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  const br = e.brow || 0; // -1 inquiet, +1 déterminé
  if (e.mood !== 'hurt' && e.mood !== 'joy') {
    ctx.beginPath();
    ctx.moveTo(A[0] - 6, A[1] - 11 - br * 1.5);
    ctx.lineTo(A[0] + 4, A[1] - 12 + br * 2.5);
    ctx.moveTo(B[0] - 6, B[1] - 11 - br * 1.5);
    ctx.lineTo(B[0] + 4, B[1] - 12 + br * 2.5);
    ctx.stroke();
  }
  // joues
  ctx.fillStyle = 'rgba(242,143,173,0.55)';
  ctx.beginPath();
  ctx.ellipse(A[0] - 3, A[1] + 9.5, 3.4, 2, -0.5, 0, Math.PI * 2);
  ctx.fill();
  // bouche (petit arc) sur la jointure du bras
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (e.mouth === 'o') ctx.ellipse(29.5, 51, 2.6, 3.2, 0, 0, Math.PI * 2);
  else if (e.mouth === 'big') ctx.arc(29, 47, 5, 0.1 * Math.PI, 0.9 * Math.PI);
  else if (e.mouth === 'flat') {
    ctx.moveTo(26, 50);
    ctx.lineTo(33, 49);
  } else ctx.arc(29, 47.5, 3.8, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

function feet(ctx, kind, ph = 0) {
  const draw = (x, y, w) => {
    ctx.beginPath();
    ellipse(ctx, x, y, w, 4.2);
    ctx.fillStyle = GDD;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  };
  if (kind === 'tuck') {
    draw(36, 124, 8);
    draw(64, 124, 8);
  } else if (kind === 'run') {
    const s = Math.sin(ph);
    draw(50 + s * 14 - 6, 126.5 - Math.max(0, s) * 5, 9);
    draw(50 - s * 14 + 6, 126.5 - Math.max(0, -s) * 5, 9);
  } else {
    draw(30, 126, 10);
    draw(70, 126, 10);
  }
}

// pose : { rot, sx, sy, dy, tilt, turret, feet, ph, eyes:{...}, extra(ctx) }
export function drawLumi(ctx, ox, oy, s, pose = {}) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(s, s);
  ctx.translate(-50, -130);
  ctx.translate(50, 130 + (pose.dy || 0));
  ctx.rotate(((pose.rot || 0) * Math.PI) / 180);
  ctx.scale(pose.sx || 1, pose.sy || 1);
  ctx.translate(-50, -130);
  drawScopeBody(ctx, pose);
  feet(ctx, pose.feet || 'stand', pose.ph || 0);
  eyes(ctx, pose.eyes || {});
  if (pose.extra) pose.extra(ctx);
  ctx.restore();
}

function sparkle(c, x, y, r, col = GOLD) {
  c.beginPath();
  star(c, x, y, r, r * 0.38, 4);
  c.fillStyle = col;
  c.fill();
  c.strokeStyle = '#fff';
  c.lineWidth = 1.2;
  c.stroke();
}

const POSES = {
  'idle-0': { eyes: { dx: 2.4 } },
  'idle-1': { sy: 1.03, sx: 0.98, tilt: 3, eyes: { open: 0.15, dx: 2.4 } },
  'run-0': { rot: 6, dy: -1, feet: 'run', ph: 0.2, tilt: 4, eyes: { dx: 3, brow: 1 } },
  'run-1': { rot: 7, dy: -4, feet: 'run', ph: 1.7, tilt: 6, eyes: { dx: 3, brow: 1 } },
  'run-2': { rot: 6, dy: -1, feet: 'run', ph: 3.3, tilt: 4, eyes: { dx: 3, brow: 1 } },
  'run-3': { rot: 7, dy: -4, feet: 'run', ph: 4.9, tilt: 6, eyes: { dx: 3, brow: 1 } },
  jump: { sx: 0.93, sy: 1.08, feet: 'tuck', tilt: -6, eyes: { dx: 1.5, dy: -2, mood: 'wide', brow: -1 }, mouth: 'o' },
  fall: { sx: 1.04, sy: 0.95, feet: 'tuck', tilt: 8, eyes: { dx: 2, dy: 1.5, mood: 'wide', brow: -1 }, mouth: 'o' },
  'glide-0': { rot: -4, sx: 1.03, sy: 0.97, feet: 'tuck', turret: 0, tilt: -4, eyes: { dx: 2.5, brow: 1 }, mouth: 'big' },
  'glide-1': { rot: -4, sx: 1.03, sy: 0.97, feet: 'tuck', turret: 1.05, tilt: -4, eyes: { dx: 2.5, brow: 1 }, mouth: 'big' },
  'glide-2': { rot: -4, sx: 1.03, sy: 0.97, feet: 'tuck', turret: 2.1, tilt: -4, eyes: { dx: 2.5, brow: 1 }, mouth: 'big' },
  throw: {
    rot: -5, tilt: 10, eyes: { dx: 3.2, brow: 1 }, mouth: 'o',
    extra: (c) => {
      // éclat de lancer devant l'objectif
      c.save();
      c.translate(92, 76);
      sparkle(c, 0, 0, 7, '#fff');
      c.restore();
    },
  },
  hurt: {
    rot: -9, sx: 1.08, sy: 0.9, tilt: -10, eyes: { mood: 'hurt' }, mouth: 'flat',
    extra: (c) => {
      sparkle(c, 6, 14, 6);
      sparkle(c, 90, 22, 5, '#f28fad');
      c.fillStyle = '#9fdcf0';
      c.strokeStyle = INK;
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(56, 14);
      c.quadraticCurveTo(62, 22, 56, 26);
      c.quadraticCurveTo(50, 22, 56, 14);
      c.fill();
      c.stroke();
    },
  },
  zoom: {
    rot: 3, tilt: 14, eyes: { dx: 3.6, dy: 0.5, mood: 'wide', brow: 1 }, mouth: 'flat',
    extra: (c) => {
      // faisceau de lumière transmise et anneau de lentille
      c.save();
      const g = lin(c, 90, 66, 100, 112, [[0, 'rgba(255,240,150,0.9)'], [1, 'rgba(255,240,150,0)']]);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(85, 68);
      c.lineTo(100, 68);
      c.lineTo(106, 112);
      c.lineTo(80, 112);
      c.closePath();
      c.fill();
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(93, 104, 14, 4, 0, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = G2;
      c.lineWidth = 1.5;
      c.stroke();
      c.restore();
    },
  },
  win: {
    sx: 0.95, sy: 1.07, dy: -2, feet: 'tuck', tilt: -14, eyes: { mood: 'joy' }, mouth: 'big',
    extra: (c) => {
      sparkle(c, 4, 20, 7);
      sparkle(c, 95, 12, 6, '#f28fad');
      sparkle(c, 88, 100, 5, '#8fd0ee');
    },
  },
};

export const LUMI_FRAMES = Object.keys(POSES);

export function makeLumi(scene) {
  atlas(scene, 'lumi', 128, 128, LUMI_FRAMES, (ctx, name) => {
    const p = POSES[name];
    const pose = { ...p, eyes: { ...(p.eyes || {}), mouth: p.mouth } };
    drawLumi(ctx, 64, 120, 0.8, pose);
  }, 0.28);
}
