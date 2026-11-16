// Validation des niveaux de data/levels/ (format D2 de docs/decisions.md).
// Usage : node tools/validate-levels.mjs [fichier.json ...]
// Code de sortie 1 si au moins une erreur ; les avertissements ne bloquent pas.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const levelsDir = join(root, 'data', 'levels');
const balance = JSON.parse(readFileSync(join(root, 'data', 'balance.json'), 'utf8'));

const LEGEND = new Set('.#=^oSZCPFKabpMHhx+'.split(''));
const SOLID = new Set('#xh'.split(''));
const SUPPORT = new Set('#=hx'.split(''));
const MICRO_FORBIDDEN = ['C', 'P', 'F', 'K'];
const COINS = { level: 100, boss: 20, bonus: 50 };
const REQUIRED = ['id', 'world', 'type', 'theme', 'microTheme', 'music', 'parTimeSec', 'normal', 'micro'];

function count(rows, ch) {
  let n = 0;
  for (const r of rows) for (const c of r) if (c === ch) n++;
  return n;
}
function find(rows, ch) {
  const out = [];
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === ch) out.push([x, y]); });
  return out;
}
const at = (rows, x, y) => (y >= 0 && y < rows.length && x >= 0 && x < rows[y].length ? rows[y][x] : '#');

function validate(file) {
  const errors = [];
  const warnings = [];
  const err = (m) => errors.push(m);
  const warn = (m) => warnings.push(m);
  let lv;
  try {
    lv = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    return { errors: [`JSON invalide : ${e.message}`], warnings, info: null };
  }
  for (const k of REQUIRED) if (lv[k] === undefined) err(`champ obligatoire manquant : ${k}`);
  if (!['level', 'boss', 'bonus'].includes(lv.type)) err(`type inconnu : ${lv.type}`);
  if (lv.id !== undefined && lv.id !== basename(file, '.json')) err(`id "${lv.id}" different du nom de fichier`);
  if (typeof lv.parTimeSec !== 'number' || !(lv.parTimeSec > 0)) err('parTimeSec doit etre un nombre > 0');
  const isArr = (a) => Array.isArray(a) && a.every((s) => typeof s === 'string');
  if (!isArr(lv.normal) || !isArr(lv.micro)) {
    err('normal et micro doivent etre des tableaux de chaines');
    return { errors, warnings, info: null };
  }
  const { normal, micro } = lv;
  const H = normal.length;
  const W = normal[0] ? normal[0].length : 0;
  for (const [name, rows] of [['normal', normal], ['micro', micro]]) {
    rows.forEach((r, i) => { if (r.length !== W) err(`${name} ligne ${i} : longueur ${r.length} au lieu de ${W}`); });
  }
  if (micro.length !== H) err(`normal a ${H} lignes, micro en a ${micro.length}`);
  for (const [name, rows] of [['normal', normal], ['micro', micro]]) {
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (!LEGEND.has(r[x])) err(`${name} (${x},${y}) : caractere hors legende "${r[x]}"`); });
  }
  if (errors.length) return { errors, warnings, info: null };

  if (lv.type === 'boss') {
    if (W !== 20 || H !== 11) err(`arene de boss : ${W}x${H} au lieu de 20x11`);
  } else {
    if (H !== 12) err(`hauteur ${H} au lieu de 12`);
    if (W < 150 || W > 220) err(`largeur ${W} hors de 150-220`);
  }

  const coins = { normal: count(normal, 'o'), micro: count(micro, 'o') };
  const coinTotal = coins.normal + coins.micro;
  if (COINS[lv.type] !== undefined && coinTotal !== COINS[lv.type]) err(`pieces : ${coinTotal} au lieu de ${COINS[lv.type]}`);
  const S = { normal: count(normal, 'S'), micro: count(micro, 'S') };
  if (lv.type === 'level') {
    if (S.normal + S.micro !== 3) err(`echantillons : ${S.normal + S.micro} au lieu de 3`);
    if (S.micro < 1) err('au moins 1 echantillon doit etre en couche micro');
  } else if (S.normal + S.micro !== 0) err(`echantillons interdits en ${lv.type}`);

  const P = find(normal, 'P'), F = find(normal, 'F'), K = find(normal, 'K');
  if (P.length !== 1) err(`P : ${P.length} au lieu de 1 (couche normale)`);
  if (lv.type === 'boss') {
    if (F.length) err('F interdit en arene de boss');
    if (K.length !== 1) err(`K : ${K.length} au lieu de 1`);
    if (micro.some((r) => /[^.]/.test(r))) err('micro doit etre entierement vide (.) en boss');
    if (find(normal, 'Z').length) err('Z interdit en boss');
  } else {
    if (F.length !== 1) err(`F : ${F.length} au lieu de 1 (couche normale)`);
    if (K.length) err("K reserve a l'arene de boss");
  }
  for (const ch of MICRO_FORBIDDEN) if (count(micro, ch)) err(`${ch} interdit en couche micro`);

  // Zones d'observation
  const zN = find(normal, 'Z'), zM = find(micro, 'Z');
  if (zN.length && !zM.length) err('Z en normal mais aucune Z en micro : impossible de revenir');
  const check = (list, otherRows, label) => {
    for (const [x, y] of list) {
      const a = at(otherRows, x, y), b = at(otherRows, x, y - 1), u = at(otherRows, x, y + 1);
      if (SOLID.has(a) || SOLID.has(b)) err(`Z ${label} (${x},${y}) : case d'arrivee ou du dessus bloquee dans l'autre couche`);
      else if (!SUPPORT.has(u)) warn(`Z ${label} (${x},${y}) : pas d'appui sous la case d'arrivee dans l'autre couche`);
    }
  };
  check(zN, micro, 'normal->micro');
  check(zM, normal, 'micro->normal');
  for (const [x, y] of zN) {
    if (zM.length && !zM.some(([mx]) => Math.abs(mx - x) <= 12)) warn(`Z normal (${x},${y}) : aucune Z micro a moins de 12 colonnes`);
    if (!SUPPORT.has(at(normal, x, y + 1))) warn(`Z normal (${x},${y}) : pas d'appui sous la Z`);
  }
  for (const [x, y] of find(normal, 'C')) {
    const u = at(normal, x, y + 1);
    if (!SUPPORT.has(u) || u === 'h') warn(`C (${x},${y}) : pas posee sur un sol stable`);
  }

  // Plateformes mobiles
  const platforms = lv.platforms || {};
  for (const [name, rows] of [['normal', normal], ['micro', micro]]) {
    for (const t of ['M', 'H']) {
      for (const [x, y] of find(rows, t)) {
        const cfg = { ...(balance.platforms[t]), ...(platforms[`${x},${y}`] || {}) };
        const range = cfg.rangeTiles;
        const right = at(rows, x + 1, y);
        if (SOLID.has(right) || right === 'M' || right === 'H' || right === '=') err(`${t} ${name} (${x},${y}) : la case de droite doit etre libre (trouve "${right}")`);
        let blocked = null;
        for (let k = 0; k <= range && !blocked; k++) {
          const cells = t === 'M' ? [[x, y - k], [x + 1, y - k]] : [[x + k, y], [x + k + 1, y]];
          for (const [cx, cy] of cells) if (SOLID.has(at(rows, cx, cy))) { blocked = [cx, cy]; break; }
        }
        if (blocked) err(`${t} ${name} (${x},${y}) : course bloquee en (${blocked[0]},${blocked[1]})`);
        // 2 cases libres au-dessus de la plateforme en position haute
        const top = t === 'M' ? [[x, y - range - 1], [x, y - range - 2]] : [[x, y - 1], [x, y - 2]];
        if (top.some(([cx, cy]) => SOLID.has(at(rows, cx, cy)))) warn(`${t} ${name} (${x},${y}) : moins de 2 cases libres au-dessus de la plateforme`);
      }
    }
  }
  for (const key of Object.keys(platforms)) {
    const m = /^(\d+),(\d+)$/.exec(key);
    if (!m) { err(`platforms : cle invalide "${key}"`); continue; }
    const ch = at(normal, +m[1], +m[2]), ch2 = at(micro, +m[1], +m[2]);
    if (!'MH'.includes(ch) && !'MH'.includes(ch2)) err(`platforms : "${key}" ne pointe pas sur un M/H`);
  }

  const enemies = {};
  for (const ch of 'abp') enemies[ch] = count(normal, ch) + count(micro, ch);
  const info = {
    W, H, coins, S, enemies, Z: [zN.length, zM.length],
    C: count(normal, 'C'), hearts: count(normal, '+') + count(micro, '+'), par: lv.parTimeSec,
  };
  return { errors, warnings, info };
}

const args = process.argv.slice(2);
const files = args.length
  ? args
  : readdirSync(levelsDir).filter((f) => f.endsWith('.json')).sort().map((f) => join(levelsDir, f));
let failed = 0;
if (!files.length) console.log('Aucun niveau dans data/levels/');
for (const f of files) {
  const { errors, warnings, info } = validate(f);
  const name = basename(f);
  if (info) {
    console.log(`${name} : ${info.W}x${info.H} | pieces ${info.coins.normal}+${info.coins.micro}=${info.coins.normal + info.coins.micro} | S ${info.S.normal}n/${info.S.micro}m | ennemis a${info.enemies.a} b${info.enemies.b} p${info.enemies.p} | Z ${info.Z[0]}n/${info.Z[1]}m | C ${info.C} | coeurs ${info.hearts} | temps cible ${info.par}s`);
  } else console.log(`${name} :`);
  for (const w of warnings) console.log(`  AVERTISSEMENT ${w}`);
  for (const e of errors) console.log(`  ERREUR ${e}`);
  if (errors.length) failed++;
}
console.log(failed ? `${failed} niveau(x) en erreur` : 'Tous les niveaux sont valides');
process.exit(failed ? 1 : 0);
